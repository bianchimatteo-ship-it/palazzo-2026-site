/** The full-screen formats of the game. The banner has its own calls. */
export type AdFormat = 'rewarded' | 'interstitial';
export interface ConsentResult {
    /** `true` only when Appodeal's consent manager says ads may be requested: consent obtained, or not required. */
    canRequestAds: boolean;
    /** Appodeal consent status: UNKNOWN | REQUIRED | NOT_REQUIRED | OBTAINED. */
    status: string;
    /** `true` when the user must be offered a way to change the choice (privacy options form). */
    privacyOptionsRequired: boolean;
}
/** Where the MREC goes: the rectangle (CSS px = dp/pt, relative to the page's viewport) of the space the page opened for it. `visible: false` while that space is not completely on screen. */
export interface MrecRect {
    x: number;
    y: number;
    width: number;
    height: number;
    visible?: boolean;
}
export interface AppodealAdsPlugin {
    /** Consent first (no ad request happens before it): updates the consent information and shows Appodeal's form only when it is required. */
    requestConsent(options: {
        appKey: string;
        testMode?: boolean;
    }): Promise<ConsentResult>;
    /** Initialises the Appodeal SDK with the Android app key. Fails when there is no consent. `testMode` is `Appodeal.setTesting`. */
    initialize(options: {
        appKey: string;
        testMode?: boolean;
    }): Promise<{
        ok: boolean;
        code?: string;
    }>;
    /** Loads (caches) a full-screen ad. `ready` is true only when the SDK reported the ad as loaded. */
    loadAd(options: {
        format: AdFormat;
    }): Promise<{
        ready: boolean;
        code?: string;
    }>;
    /** Shows the loaded ad (placement `default`) and resolves when it is closed. `rewarded` is true ONLY when the SDK reported `onRewardedVideoFinished` (viewed to the end); `completionId` is made natively, once for each video. */
    showAd(options: {
        format: AdFormat;
    }): Promise<{
        shown: boolean;
        rewarded?: boolean;
        completionId?: string;
        code?: string;
    }>;
    showBanner(options: {
        margin?: number;
    }): Promise<{
        shown: boolean;
        code?: string;
    }>;
    /** MREC (300 x 250): asks the provider for one and resolves `ready` only when it has an ad (nothing is shown yet). */
    prepareMrec(): Promise<{
        ready: boolean;
        code?: string;
    }>;
    /** Puts the loaded MREC exactly on `rect`, above the page, over nothing else. */
    showMrec(rect: MrecRect): Promise<{
        shown: boolean;
        code?: string;
    }>;
    /** Follows the page (scroll, resize, orientation). */
    moveMrec(rect: MrecRect): Promise<void>;
    hideMrec(): Promise<void>;
    hideBanner(): Promise<void>;
    /** The privacy options form, when `privacyOptionsRequired`. */
    showPrivacyOptions(): Promise<ConsentResult | void>;
    /** Not used on Android (no ATT): always `unavailable`. */
    /** A line for logcat (tag PolitAppodeal): why the game does or does not ask for an ad. */
    diagnostic(options: {
        message: string;
    }): Promise<void>;
    requestTracking(): Promise<{
        status: string;
    }>;
    /** Debug-only: clears Appodeal's CMP/consent state to re-test the GDPR form; never touches game saves. No-op (code `not-debug`) outside a Debug build. */
    resetConsentDebug(): Promise<{
        ok: boolean;
        code?: string;
    }>;
}
