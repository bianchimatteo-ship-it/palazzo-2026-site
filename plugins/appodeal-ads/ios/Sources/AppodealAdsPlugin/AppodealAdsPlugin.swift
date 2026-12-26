import Foundation
import UIKit
import Capacitor
import Appodeal
import StackConsentManager
import AppTrackingTransparency

/// Capacitor bridge to the Appodeal SDK 4.4.1 (iOS). Same contract as the Android plugin: src/data/repositories/appodeal-adapter.js and plugins/appodeal-ads/src/definitions.ts.
///
///  - Consent first: Appodeal's Stack Consent Manager (GDPR, IAB TCF v2). No ad request is made until the consent allows it; the form is shown only when the user is in a region that requires it. Then, only when the
///    consent allows ads and the user has never been asked, ONE App Tracking Transparency request. Appodeal's own automatic consent step is not used on top: there is a single consent flow, so no duplicate form.
///  - Appodeal's automatic network connection is kept: only the app key is given, never a network id. No AdMob, Meta, InMobi or BidMachine.
///  - Placement `default` for every show; which reward a video gives is decided by the game, never by the placement.
///  - Nothing about the player (position, birth date, gender, simulated political choices) is ever passed to the SDK.
///  - A rewarded video is "rewarded" ONLY after `rewardedVideoDidFinish` (the SDK's official completion), once for each show; a video closed early, failed or expired is never rewarded.
///  - Every SDK call is on the main thread and wrapped: a missing controller or a refused request answers "not shown / not ready" and never blocks the game; every load has a timeout.
///  - Banner: a native UIView (background #0a1410, the green of the game's tab bar) pinned to the bottom edge of the screen, under the game's navigation. The creative is Appodeal's own AppodealBannerView, untouched.
@objc(AppodealAdsPlugin)
public class AppodealAdsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppodealAdsPlugin"
    public let jsName = "AppodealAds"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "requestConsent", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "initialize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "loadAd", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showAd", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showBanner", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hideBanner", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "preload", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "prepareMrec", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showMrec", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "moveMrec", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hideMrec", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showPrivacyOptions", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestTracking", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "diagnostic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "resetConsentDebug", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buildInfo", returnType: CAPPluginReturnPromise)
    ]

    private enum K {
        static let tag = "[PolitAppodeal]"
        static let loadTimeout: TimeInterval = 20
        static let bannerWait: TimeInterval = 6
    }

    public override func load() {
        #if DEBUG && targetEnvironment(simulator)
        startQARunner()   // QA helper of the simulator only (DebugScriptRunner.swift): not in any device build
        #endif
    }

    private func log(_ message: String) { NSLog("%@ %@", K.tag, message) }

    // The state is touched on the main thread only (every entry point hops there first).
    private var sdkReady = false
    private var initializing = false
    private var delegatesSet = false
    private var consentChecked = false
    private var loadCalls: [String: CAPPluginCall] = [:]
    private var loadTimers: [String: DispatchWorkItem] = [:]
    private var showCalls: [String: CAPPluginCall] = [:]
    private var presented: [String: Bool] = [:]
    private var rewardEarned = false
    private var seenLoaded: [String: Bool] = [:]   // the SDK's own «loaded» callback seen and not yet used up (diagnostics)

    private func onMain(_ work: @escaping () -> Void) { if Thread.isMainThread { work() } else { DispatchQueue.main.async(execute: work) } }
    private func type(_ format: String) -> AppodealAdType? { format == "interstitial" ? .interstitial : (format == "rewarded" ? .rewardedVideo : nil) }
    private func style(_ format: String) -> AppodealShowStyle? { format == "interstitial" ? .interstitial : (format == "rewarded" ? .rewardedVideo : nil) }

    /// DEBUG builds and simulators are ALWAYS test: no code path from them reaches a real ad request. The Release build on a device is test only if the game asks for it.
    private func isDebugBuild() -> Bool {
        #if DEBUG
        return true
        #elseif targetEnvironment(simulator)
        return true
        #else
        return false
        #endif
    }

    // ---------------------------------------------------------------- the controller on top
    /// The view controller to present from: the one of the window scene that is active, then whatever it already presents.
    private func topController() -> UIViewController? {
        var root: UIViewController? = bridge?.viewController
        if root?.view.window == nil {
            let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            let scene = scenes.first(where: { $0.activationState == .foregroundActive }) ?? scenes.first
            root = scene?.windows.first(where: { $0.isKeyWindow })?.rootViewController ?? scene?.windows.first?.rootViewController
        }
        while let next = root?.presentedViewController, !next.isBeingDismissed { root = next }
        return root
    }

    // ---------------------------------------------------------------- consent (Stack Consent Manager)
    private func statusName() -> String {
        switch ConsentManager.shared.status {
        case .required: return "REQUIRED"
        case .notRequired: return "NOT_REQUIRED"
        case .obtained: return "OBTAINED"
        default: return "UNKNOWN"
        }
    }
    private func canAds() -> Bool { consentChecked && ConsentManager.shared.status != .required && ConsentManager.shared.status != .unknown }
    private func privacyRequired() -> Bool { ConsentManager.shared.privacyOptionsRequirementStatus == .required }
    private func consentResult() -> [String: Any] { ["canRequestAds": canAds(), "status": statusName(), "privacyOptionsRequired": privacyRequired()] }
    private let failedConsent: [String: Any] = ["canRequestAds": false, "status": "UNKNOWN", "privacyOptionsRequired": false]

    @objc func requestConsent(_ call: CAPPluginCall) {
        onMain {
            guard let key = call.getString("appKey"), !key.isEmpty, let host = self.topController() else { call.resolve(self.failedConsent); return }
            // The consent information is refreshed at EVERY launch; the form appears only when it is required (GDPR / EEA, Italy). The audience is 14+: no under-age tag.
            let parameters = ConsentUpdateRequestParameters(appKey: key, mediationSdkName: "Appodeal", mediationSdkVersion: Appodeal.getVersion(), COPPA: false)
            ConsentManager.shared.requestConsentInfoUpdate(parameters: parameters) { error in
                self.onMain {
                    if let error = error { self.log("consent update failed: \(error)"); self.consentChecked = true; call.resolve(self.consentResult()); return }
                    guard let controller = self.topController() ?? Optional(host) else { call.resolve(self.failedConsent); return }
                    ConsentManager.shared.loadAndPresentIfNeeded(rootViewController: controller) { error in
                        self.onMain {
                            if let error = error, !"\(error)".contains("not required") { self.log("consent form: \(error)") }   // «not required» is the normal answer when the user already chose or lives outside the GDPR regions
                            self.consentChecked = true
                            guard self.canAds() else { call.resolve(self.consentResult()); return }
                            // ATT: once, after the consent, only when the user was never asked; the answer never blocks the ads (without it they are just less targeted).
                            self.askTrackingIfNeeded { _ in self.onMain { call.resolve(self.consentResult()) } }
                        }
                    }
                }
            }
        }
    }

    @objc func showPrivacyOptions(_ call: CAPPluginCall) {
        onMain {
            guard let controller = self.topController() else { call.resolve(self.failedConsent); return }
            ConsentManager.shared.showPrivacyOptionsForm(rootViewController: controller) { error in
                self.onMain {
                    if let error = error { self.log("privacy options: \(error)") }
                    call.resolve(self.consentResult())
                }
            }
        }
    }

    /// Debug-only: clears Appodeal's consent state so the GDPR form can be tried again. Never touches the saves of the game.
    @objc func resetConsentDebug(_ call: CAPPluginCall) {
        #if DEBUG
        onMain {
            ConsentManager.shared.revoke()
            self.consentChecked = false
            call.resolve(["ok": true])
        }
        #else
        call.resolve(["ok": false, "code": "not-debug"])
        #endif
    }

    // ---------------------------------------------------------------- App Tracking Transparency
    private func trackingName(_ status: ATTrackingManager.AuthorizationStatus) -> String {
        switch status {
        case .authorized: return "authorized"
        case .denied: return "denied"
        case .restricted: return "restricted"
        default: return "notDetermined"
        }
    }

    private func askTrackingIfNeeded(_ done: @escaping (String) -> Void) {
        guard #available(iOS 14, *) else { done("unavailable"); return }
        let current = ATTrackingManager.trackingAuthorizationStatus
        guard current == .notDetermined else { done(trackingName(current)); return }
        // The prompt only works while the app is active; if it is not yet, wait for it (a prompt shown at the wrong time is silently ignored by iOS).
        func ask() {
            ATTrackingManager.requestTrackingAuthorization { status in
                DispatchQueue.main.async { self.log("ATT: \(self.trackingName(status))"); done(self.trackingName(status)) }
            }
        }
        if UIApplication.shared.applicationState == .active { ask(); return }
        var token: NSObjectProtocol?
        token = NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
            if let token = token { NotificationCenter.default.removeObserver(token) }
            ask()
        }
    }

    @objc func requestTracking(_ call: CAPPluginCall) {
        onMain { self.askTrackingIfNeeded { status in call.resolve(["status": status]) } }
    }

    // ---------------------------------------------------------------- SDK
    @objc func initialize(_ call: CAPPluginCall) {
        onMain {
            guard let key = call.getString("appKey"), !key.isEmpty else { call.resolve(["ok": false, "code": "not-configured"]); return }
            guard self.canAds() else { call.resolve(["ok": false, "code": "no-consent"]); return }
            if self.sdkReady { call.resolve(["ok": true]); return }
            if self.initializing { call.resolve(["ok": false, "code": "busy"]); return }
            self.initializing = true
            let requestedTest = call.getBool("testMode") ?? true   // TEST is the default
            let debugBuild = self.isDebugBuild()
            let test = debugBuild || requestedTest
            if debugBuild && !requestedTest { self.log("production requested in a DEBUG build or a simulator: refused, test ads forced") }
            Appodeal.setTestingEnabled(test)   // before the initialisation, as the SDK requires
            #if DEBUG
            Appodeal.setLogLevel(.verbose)     // detailed logging in Debug builds and simulators only
            #else
            Appodeal.setLogLevel(.error)       // a published build logs only the SDK's errors
            #endif
            Appodeal.setAutocache(false, types: .banner)   // the banner view loads itself (loadAd); the full-screen formats keep the automatic cache
            Appodeal.setAutocache(false, types: .MREC)     // the MREC view loads itself (prepareMrec), only when a reading page asks for it
            self.setDelegates()
            Appodeal.setInitializationDelegate(self)
            self.initCall = call
            self.initTest = test
            self.initDebug = debugBuild
            self.initRefused = debugBuild && !requestedTest
            Appodeal.initialize(withApiKey: key, types: [.interstitial, .rewardedVideo, .banner, .MREC])
        }
    }
    private var initCall: CAPPluginCall?
    private var initTest = true
    private var initDebug = false
    private var initRefused = false

    fileprivate func sdkDidInitialize() {
        onMain {
            self.initializing = false
            self.sdkReady = true
            if self.initDebug { Appodeal.setTestingEnabled(true) }   // re-asserted once started: nothing can leave a Debug build in production
            self.log("initialised: testing=\(self.initTest) debugBuild=\(self.initDebug) version=\(Appodeal.getVersion()) interstitial=\(Appodeal.isInitialized(for: .interstitial)) rewarded=\(Appodeal.isInitialized(for: .rewardedVideo)) banner=\(Appodeal.isInitialized(for: .banner))")
            let call = self.initCall; self.initCall = nil
            call?.resolve(["ok": true, "testing": self.initTest, "debugBuild": self.initDebug, "productionRefused": self.initRefused])
        }
    }

    private func setDelegates() {
        guard !delegatesSet else { return }
        delegatesSet = true
        Appodeal.setInterstitialDelegate(self)
        Appodeal.setRewardedVideoDelegate(self)
    }

    private func finishLoad(_ format: String, ready: Bool, code: String? = nil) {
        onMain {
            self.loadTimers.removeValue(forKey: format)?.cancel()
            guard let call = self.loadCalls.removeValue(forKey: format) else { return }
            var out: [String: Any] = ["ready": ready]
            if let code = code { out["code"] = code }
            call.resolve(out)
        }
    }

    private func finishShow(_ format: String, shown: Bool, rewarded: Bool, code: String? = nil) {
        onMain {
            guard let call = self.showCalls.removeValue(forKey: format) else { return }
            self.presented[format] = nil
            let earned = format == "rewarded" && shown && rewarded && self.rewardEarned
            if format == "rewarded" { self.rewardEarned = false }
            var out: [String: Any] = ["shown": shown]
            if format == "rewarded" { out["rewarded"] = earned }
            if earned { out["completionId"] = "apd-" + UUID().uuidString.replacingOccurrences(of: "-", with: "").lowercased() }
            if let code = code { out["code"] = code }
            call.resolve(out)
        }
    }

    @objc func loadAd(_ call: CAPPluginCall) {
        onMain {
            let format = call.getString("format") ?? ""
            guard self.sdkReady, let t = self.type(format) else { call.resolve(["ready": false, "code": self.sdkReady ? "bad-request" : "not-initialized"]); return }
            self.log("loadAd(\(format)): ready=\(Appodeal.isReadyForShow(with: self.style(format)!)) canShow=\(Appodeal.canShow(t, forPlacement: "default")) autocache=\(Appodeal.isAutocacheEnabled(t)) initialised=\(Appodeal.isInitialized(for: t)) seenLoaded=\(self.seenLoaded[format] == true)")
            if Appodeal.isReadyForShow(with: self.style(format)!) { call.resolve(["ready": true]); return }
            if self.loadCalls[format] != nil { call.resolve(["ready": false, "code": "loading"]); return }
            self.loadCalls[format] = call
            let timeout = DispatchWorkItem { [weak self] in self?.finishLoad(format, ready: false, code: "timeout") }
            self.loadTimers[format] = timeout
            DispatchQueue.main.asyncAfter(deadline: .now() + K.loadTimeout, execute: timeout)
            self.adEvent(format, "request")
            Appodeal.cacheAd(t)
        }
    }

    @objc func showAd(_ call: CAPPluginCall) {
        onMain {
            let format = call.getString("format") ?? ""
            guard self.sdkReady, let s = self.style(format), self.showCalls[format] == nil, let controller = self.topController() else { call.resolve(["shown": false, "rewarded": false, "code": "not-ready"]); return }
            guard Appodeal.isReadyForShow(with: s) else { call.resolve(["shown": false, "rewarded": false, "code": "not-ready"]); return }
            self.showCalls[format] = call
            self.rewardEarned = false
            self.presented[format] = false
            if !Appodeal.showAd(s, forPlacement: "default", rootViewController: controller) { self.finishShow(format, shown: false, rewarded: false, code: "refused") }
        }
    }

    // ---------------------------------------------------------------- banner
    // A native UIView (the container) on top of the game's view, pinned to the left, right and BOTTOM EDGE of the screen (not of the safe area): its green covers the strip under the Home Indicator too. Inside it,
    // Appodeal's own banner view (320x50 on a phone, 728x90 on a tablet wide enough for it) sits at the top, centred, so the creative is flush under the game's navigation and above the Home Indicator. The container is
    // shown only when an ad has loaded (nothing, not even a green strip, before that or after a failure) and the game is told how much room it takes (adHeight + the bottom safe area) with the same `bannerHeight`
    // event as on Android, 0 the moment there is nothing.
    private var bannerCall: CAPPluginCall?
    private var bannerWait: DispatchWorkItem?
    private var container: BannerContainer?
    private var bannerView: AppodealBannerView?
    private var bannerWanted = false
    private var bannerLoaded = false
    private var bannerSize = CGSize.zero

    private func desiredBannerSize(for width: CGFloat) -> CGSize {
        UIDevice.current.userInterfaceIdiom == .pad && width >= 728 ? CGSize(width: 728, height: 90) : CGSize(width: 320, height: 50)
    }

    private func notifyBannerHeight() {
        let inset = bridge?.viewController?.view.safeAreaInsets.bottom ?? 0
        let points = bannerWanted && bannerLoaded && bannerSize.height > 0 ? Int((bannerSize.height + inset).rounded(.up)) : 0
        notifyListeners("bannerHeight", data: ["heightDp": points])
    }

    private func finishBannerWait(_ shown: Bool, code: String? = nil) {
        bannerWait?.cancel(); bannerWait = nil
        guard let call = bannerCall else { return }
        bannerCall = nil
        var out: [String: Any] = ["shown": shown]
        if let code = code { out["code"] = code }
        call.resolve(out)
    }

    private func teardownBanner() {
        bannerWanted = false; bannerLoaded = false
        bannerView?.delegate = nil
        bannerView?.removeFromSuperview(); bannerView = nil
        container?.removeFromSuperview(); container = nil
        bannerSize = .zero
        notifyBannerHeight()
    }

    private func buildBannerView(width: CGFloat, in box: BannerContainer, root: UIViewController) {
        bannerView?.delegate = nil
        bannerView?.removeFromSuperview()
        let size = desiredBannerSize(for: width)
        bannerSize = size
        bannerLoaded = false
        let view = AppodealBannerView(size: size.width >= 728 ? kAppodealUnitSize_728x90 : kAppodealUnitSize_320x50, rootViewController: root)
        view.delegate = self
        view.translatesAutoresizingMaskIntoConstraints = false
        box.addSubview(view)
        NSLayoutConstraint.activate([
            view.topAnchor.constraint(equalTo: box.topAnchor),
            view.centerXAnchor.constraint(equalTo: box.centerXAnchor),
            view.widthAnchor.constraint(equalToConstant: size.width),
            view.heightAnchor.constraint(equalToConstant: size.height)
        ])
        box.setBannerHeight(size.height)
        bannerView = view
        log("banner view built \(Int(size.width))x\(Int(size.height)), loadAd")
        view.loadAd()
    }

    /// The container asks for this when its width changes (rotation, Split View, Stage Manager) or when the safe area does.
    func bannerLayoutChanged(width: CGFloat) {
        guard bannerWanted, let box = container, let root = bridge?.viewController else { return }
        if width > 0, desiredBannerSize(for: width) != bannerSize {
            log("banner resized for width \(Int(width))")
            box.setRevealed(false)
            buildBannerView(width: width, in: box, root: root)
            notifyBannerHeight()
        } else if bannerLoaded {
            notifyBannerHeight()
        }
    }

    // ---------------------------------------------------------------- MREC (300 x 250)
    // Appodeal's rectangle view (AppodealMRECView: the same delegate as the banner). The SDK loads a view only while it is on screen and visible, so prepareMrec puts it on screen nearly clear (alpha .01, no touches)
    // just to load it, and answers `ready` only when an ad arrived. showMrec then moves it EXACTLY onto the space the page opened (a rect in points relative to the web view), with its own size and no more: it can
    // intercept a touch only where the ad is. moveMrec follows the page while it scrolls (`visible` false hides it while the space is not completely on screen); hideMrec removes it. Nothing is shown without an ad.
    private var mrecView: AppodealMRECView?
    private var mrecCall: CAPPluginCall?
    private var mrecWait: DispatchWorkItem?
    private var mrecLoaded = false

    private func finishMrecWait(_ ready: Bool, code: String? = nil) {
        mrecWait?.cancel(); mrecWait = nil
        guard let call = mrecCall else { return }
        mrecCall = nil
        if ready { call.resolve(["ready": true]) } else { call.resolve(["ready": false, "code": code ?? "no-fill"]) }
    }

    private func teardownMrec() {
        mrecLoaded = false
        mrecView?.delegate = nil
        mrecView?.removeFromSuperview(); mrecView = nil
    }

    fileprivate func mrecEvent(loaded: Bool, failed: Bool = false) {
        onMain {
            if loaded {
                let late = self.mrecCall == nil
                self.mrecLoaded = true; self.finishMrecWait(true)
                // an ad that arrives after the timeout: the game is told and asks again at once (same event as Android), the view stays where it is, nearly clear, until the page asks for it or leaves
                if late { self.notifyListeners("adLoaded", data: ["format": "mrec"]) }
            }
            else if failed { self.mrecLoaded = false; self.finishMrecWait(false, code: "no-fill") }
        }
    }

    /// The rect the page sent (CSS px = points, relative to the web view), in the coordinates of the controller's view; always 300 x 250.
    private func mrecFrame(_ call: CAPPluginCall, root: UIViewController) -> CGRect {
        let x = CGFloat(call.getDouble("x") ?? 0), y = CGFloat(call.getDouble("y") ?? 0)
        let local = CGRect(x: x, y: y, width: 300, height: 250)
        guard let web = bridge?.webView else { return local }
        return web.convert(local, to: root.view)
    }

    /// Early loading (parity with Android): the MREC is asked right after consent and start-up, so the first reading page already finds it. One request at a time; answers at once. The banner is loaded by its own
    /// show (the iOS banner view loads only while it is on screen), so for it nothing is requested here.
    @objc func preload(_ call: CAPPluginCall) {
        onMain {
            guard self.sdkReady else { call.resolve(["requested": false, "loaded": false, "code": "not-initialized"]); return }
            guard (call.getString("format") ?? "") == "mrec" else { call.resolve(["requested": false, "loaded": false, "code": "unsupported"]); return }
            if self.mrecLoaded, self.mrecView != nil { call.resolve(["requested": false, "loaded": true]); return }
            if self.mrecView != nil { call.resolve(["requested": false, "loaded": false]); return }
            guard let root = self.bridge?.viewController, let view = AppodealMRECView() else { call.resolve(["requested": false, "loaded": false, "code": "no-view"]); return }
            view.delegate = self
            view.rootViewController = root
            view.alpha = 0.01
            view.isUserInteractionEnabled = false
            view.frame = CGRect(x: 0, y: root.view.bounds.height - 250 - 40, width: 300, height: 250)
            root.view.addSubview(view)
            self.mrecView = view
            self.mrecLoaded = false
            self.log("mrec: preload")
            view.loadAd()
            call.resolve(["requested": true, "loaded": false])
        }
    }

    @objc func prepareMrec(_ call: CAPPluginCall) {
        onMain {
            guard self.sdkReady, let root = self.bridge?.viewController else { call.resolve(["ready": false, "code": self.sdkReady ? "no-controller" : "not-initialized"]); return }
            if self.mrecLoaded, self.mrecView != nil { call.resolve(["ready": true]); return }
            if self.mrecCall != nil { call.resolve(["ready": false, "code": "loading"]); return }
            // a request of an earlier try is still open (the answer came after the timeout): it is waited for again, never restarted
            if self.mrecView != nil, !self.mrecLoaded {
                self.mrecCall = call
                let again = DispatchWorkItem { [weak self] in self?.log("mrec: still nothing loaded"); self?.finishMrecWait(false, code: "timeout") }
                self.mrecWait = again
                DispatchQueue.main.asyncAfter(deadline: .now() + K.bannerWait, execute: again)
                return
            }
            self.teardownMrec()
            guard let view = AppodealMRECView() else { call.resolve(["ready": false, "code": "no-view"]); return }
            view.delegate = self
            view.rootViewController = root
            view.alpha = 0.01
            view.isUserInteractionEnabled = false
            view.frame = CGRect(x: 0, y: root.view.bounds.height - 250 - 40, width: 300, height: 250)
            root.view.addSubview(view)
            self.mrecView = view
            self.mrecLoaded = false
            self.mrecCall = call
            let work = DispatchWorkItem { [weak self] in self?.log("mrec: nothing loaded in time (the request stays open)"); self?.finishMrecWait(false, code: "timeout") }
            self.mrecWait = work
            DispatchQueue.main.asyncAfter(deadline: .now() + K.bannerWait, execute: work)
            self.log("mrec: loadAd")
            view.loadAd()
        }
    }

    @objc func showMrec(_ call: CAPPluginCall) {
        onMain {
            guard let root = self.bridge?.viewController, let view = self.mrecView, self.mrecLoaded else { call.resolve(["shown": false, "code": "not-ready"]); return }
            view.frame = self.mrecFrame(call, root: root)
            view.alpha = 1
            view.isUserInteractionEnabled = true
            root.view.bringSubviewToFront(view)
            self.log("mrec: shown")
            call.resolve(["shown": true])
        }
    }

    @objc func moveMrec(_ call: CAPPluginCall) {
        onMain {
            guard let root = self.bridge?.viewController, let view = self.mrecView, self.mrecLoaded else { call.resolve(["gone": true]); return }
            view.frame = self.mrecFrame(call, root: root)
            let visible = call.getBool("visible") ?? true
            view.alpha = visible ? 1 : 0
            view.isUserInteractionEnabled = visible
            call.resolve()
        }
    }

    @objc func hideMrec(_ call: CAPPluginCall) {
        onMain { self.finishMrecWait(false, code: "hidden"); self.teardownMrec(); call.resolve() }
    }

    @objc func showBanner(_ call: CAPPluginCall) {
        onMain {
            guard self.sdkReady, let root = self.bridge?.viewController else { call.resolve(["shown": false, "code": self.sdkReady ? "no-controller" : "not-initialized"]); return }
            self.log("showBanner: requested (wanted=\(self.bannerWanted) loaded=\(self.bannerLoaded))")
            if self.bannerWanted && self.bannerLoaded { self.notifyBannerHeight(); call.resolve(["shown": true]); return }
            if self.bannerCall != nil { call.resolve(["shown": false, "code": "busy"]); return }
            self.bannerWanted = true
            self.bannerCall = call
            if self.container == nil {
                let box = BannerContainer(owner: self)
                box.setRevealed(false)   // while the ad loads the strip is on screen but CLEAR and untouchable (the SDK loads a banner only while its view is on screen and visible): no colour, no space taken from the game, every touch goes through to it
                box.translatesAutoresizingMaskIntoConstraints = false
                root.view.addSubview(box)
                NSLayoutConstraint.activate([
                    box.leadingAnchor.constraint(equalTo: root.view.leadingAnchor),
                    box.trailingAnchor.constraint(equalTo: root.view.trailingAnchor),
                    box.bottomAnchor.constraint(equalTo: root.view.bottomAnchor)
                ])
                self.container = box
            }
            if let box = self.container {
                root.view.bringSubviewToFront(box)
                if self.bannerView == nil { self.buildBannerView(width: root.view.bounds.width, in: box, root: root) }
            }
            let timeout = DispatchWorkItem { [weak self] in
                guard let self = self, self.bannerCall != nil else { return }
                self.log("banner: no ad within \(Int(K.bannerWait)) s, giving up for now")
                self.finishBannerWait(false, code: "timeout")
                self.teardownBanner()
            }
            self.bannerWait = timeout
            DispatchQueue.main.asyncAfter(deadline: .now() + K.bannerWait, execute: timeout)
        }
    }

    @objc func hideBanner(_ call: CAPPluginCall) {
        onMain {
            self.log("banner hidden")
            self.finishBannerWait(false, code: "hidden")
            self.teardownBanner()
            call.resolve()
        }
    }

    @objc func diagnostic(_ call: CAPPluginCall) { log("js: \(call.getString("message") ?? "")"); call.resolve() }

    /// The installed build: version and build number from the bundle (the game uses them for the thank-you reward of one exact release; nothing is sent anywhere).
    @objc func buildInfo(_ call: CAPPluginCall) {
        let info = Bundle.main.infoDictionary ?? [:]
        call.resolve(["platform": "ios", "version": info["CFBundleShortVersionString"] as? String ?? "", "build": info["CFBundleVersion"] as? String ?? "", "debug": isDebugBuild()])
    }

    // the SDK's callbacks (all on the main thread) are forwarded here
    fileprivate func bannerEvent(loaded: Bool, failed: Bool = false, shown: Bool = false) {
        onMain {
            if loaded {
                self.log("banner LOADED (\(Int(self.bannerSize.height)) pt, wanted=\(self.bannerWanted))")
                guard self.bannerWanted, let box = self.container else { return }
                self.bannerLoaded = true
                box.setRevealed(true)
                box.setNeedsLayout(); box.layoutIfNeeded()
                self.notifyBannerHeight()
                self.finishBannerWait(true)
            } else if failed {
                self.log("banner LOAD FAILED")
                if self.bannerCall != nil { self.finishBannerWait(false, code: "no-fill"); self.teardownBanner() }
                else if !self.bannerLoaded { self.container?.setRevealed(false); self.notifyBannerHeight() }
            } else if shown {
                self.log("banner SHOWN (Banner [Notify Shown])")
                // the SDK shows the creative before (up to a second) it calls «loaded»: the strip and the game's room follow the creative at once
                if self.bannerWanted, !self.bannerLoaded, let box = self.container {
                    self.bannerLoaded = true
                    box.setRevealed(true)
                    box.setNeedsLayout(); box.layoutIfNeeded()
                    self.notifyBannerHeight()
                    self.finishBannerWait(true)
                }
            }
        }
    }
}

// ---------------------------------------------------------------- the green container
/// The native strip under the game: green, edge to edge, its height is the ad's plus the Home Indicator's safe area.
final class BannerContainer: UIView {
    private weak var owner: AppodealAdsPlugin?
    private var heightConstraint: NSLayoutConstraint?
    private var adHeight: CGFloat = 0
    private var lastWidth: CGFloat = 0

    init(owner: AppodealAdsPlugin) {
        self.owner = owner
        super.init(frame: .zero)
        isAccessibilityElement = false
        clipsToBounds = true
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    func setBannerHeight(_ height: CGFloat) { adHeight = height; updateHeight() }

    /// Revealed (an ad is there): the green strip, touchable. Not revealed (loading): the same view, on screen at the bottom edge but CLEAR and not touchable, so nothing is seen and no touch is taken from the game.
    func setRevealed(_ revealed: Bool) {
        backgroundColor = revealed ? BannerContainer.green : .clear
        isUserInteractionEnabled = revealed
    }
    static let green = UIColor(red: 10.0 / 255.0, green: 20.0 / 255.0, blue: 16.0 / 255.0, alpha: 1)   // #0a1410, the tab bar of the game

    private func updateHeight() {
        let inset = superview?.safeAreaInsets.bottom ?? 0
        let total = adHeight + inset
        if let constraint = heightConstraint { if constraint.constant != total { constraint.constant = total } }
        else { let constraint = heightAnchor.constraint(equalToConstant: total); constraint.isActive = true; heightConstraint = constraint }
    }

    override func didMoveToSuperview() { super.didMoveToSuperview(); updateHeight() }
    override func safeAreaInsetsDidChange() { super.safeAreaInsetsDidChange(); updateHeight(); owner?.bannerLayoutChanged(width: bounds.width) }
    override func layoutSubviews() {
        super.layoutSubviews()
        updateHeight()
        if bounds.width != lastWidth { lastWidth = bounds.width; owner?.bannerLayoutChanged(width: bounds.width) }
    }
}

// ---------------------------------------------------------------- Appodeal's delegates
// What the SDK itself reports, told to the game for its local counters (appodeal-adapter.js), the same words as on Android: request, fill, noFill, impression (the SDK's own «shown» callback), showFailed, closed,
// expired. Nothing about the player, nothing sent anywhere.
extension AppodealAdsPlugin {
    func adEvent(_ format: String, _ event: String) { onMain { self.notifyListeners("adEvent", data: ["format": format, "event": event]) } }
}

extension AppodealAdsPlugin: AppodealInitializationDelegate {
    public func appodealSDKDidInitialize() { sdkDidInitialize() }
}

extension AppodealAdsPlugin: AppodealBannerViewDelegate {
    public func bannerViewDidLoadAd(_ bannerView: APDBannerView, isPrecache precache: Bool) { adEvent(bannerView === mrecView ? "mrec" : "banner", "fill"); if bannerView === mrecView { mrecEvent(loaded: true); return }; bannerEvent(loaded: true) }
    public func bannerView(_ bannerView: APDBannerView, didFailToLoadAdWithError error: Error) { adEvent(bannerView === mrecView ? "mrec" : "banner", "noFill"); if bannerView === mrecView { log("mrec error: \(error.localizedDescription)"); mrecEvent(loaded: false, failed: true); return }; log("banner error: \(error.localizedDescription)"); bannerEvent(loaded: false, failed: true) }
    public func bannerViewDidInteract(_ bannerView: APDBannerView) {}
    public func bannerViewDidShow(_ bannerView: APDBannerView) { adEvent(bannerView === mrecView ? "mrec" : "banner", "impression"); if bannerView === mrecView { return }; bannerEvent(loaded: false, shown: true) }
    public func bannerViewExpired(_ bannerView: APDBannerView) { log("banner expired"); adEvent(bannerView === mrecView ? "mrec" : "banner", "expired") }
}

extension AppodealAdsPlugin: AppodealInterstitialDelegate {
    public func interstitialDidLoadAdIsPrecache(_ precache: Bool) { log("interstitial loaded (precache=\(precache))"); adEvent("interstitial", "fill"); onMain { self.seenLoaded["interstitial"] = true }; finishLoad("interstitial", ready: true) }
    public func interstitialDidFailToLoadAd() { log("interstitial failed to load"); adEvent("interstitial", "noFill"); finishLoad("interstitial", ready: false, code: "no-fill") }
    public func interstitialDidFailToPresentWithError(_ error: Error) { log("interstitial show failed: \(error.localizedDescription)"); adEvent("interstitial", "showFailed"); finishShow("interstitial", shown: false, rewarded: false, code: "show-failed") }
    public func interstitialDidPresent() { log("interstitial shown"); adEvent("interstitial", "impression"); onMain { self.presented["interstitial"] = true } }
    public func interstitialWillPresent() {}
    public func interstitialDidDismiss() { log("interstitial closed"); adEvent("interstitial", "closed"); finishShow("interstitial", shown: true, rewarded: false) }
    public func interstitialDidClick() {}
    public func interstitialDidExpired() { adEvent("interstitial", "expired") }
}

extension AppodealAdsPlugin: AppodealRewardedVideoDelegate {
    public func rewardedVideoDidLoadAdIsPrecache(_ precache: Bool) { log("rewarded loaded (precache=\(precache))"); adEvent("rewarded", "fill"); onMain { self.seenLoaded["rewarded"] = true }; finishLoad("rewarded", ready: true) }
    public func rewardedVideoDidFailToLoadAd() { log("rewarded failed to load"); adEvent("rewarded", "noFill"); finishLoad("rewarded", ready: false, code: "no-fill") }
    public func rewardedVideoDidFailToPresentWithError(_ error: Error) { log("rewarded show failed: \(error.localizedDescription)"); adEvent("rewarded", "showFailed"); finishShow("rewarded", shown: false, rewarded: false, code: "show-failed") }
    public func rewardedVideoDidPresent() { log("rewarded shown"); adEvent("rewarded", "impression"); onMain { self.rewardEarned = false; self.presented["rewarded"] = true } }
    public func rewardedVideoWillDismissAndWasFullyWatched(_ wasFullyWatched: Bool) { log("rewarded closed, fullyWatched=\(wasFullyWatched)"); adEvent("rewarded", wasFullyWatched ? "completed" : "closedEarly"); finishShow("rewarded", shown: true, rewarded: wasFullyWatched) }
    /// The ONE place that rewards: the SDK's official completion. `finishShow` pays only when this fired for this very show.
    public func rewardedVideoDidFinish(_ rewardAmount: Float, name rewardName: String?) { log("rewarded FINISHED (official completion)"); onMain { self.rewardEarned = true } }
    public func rewardedVideoDidClick() {}
    public func rewardedVideoDidExpired() { adEvent("rewarded", "expired") }
}
