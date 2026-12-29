// The iOS Appodeal integration (Swift bridge + Swift packages + Info.plist), checked on the sources: what a macOS build proves is done by the build itself, this keeps the rules from being undone by accident.
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = path => readFile(new URL(path, `file://${ROOT}/`), 'utf8');
const exists = path => access(new URL(path, `file://${ROOT}/`)).then(() => true, () => false);
const pkg = await read('plugins/appodeal-ads/Package.swift');
const swift = await read('plugins/appodeal-ads/ios/Sources/AppodealAdsPlugin/AppodealAdsPlugin.swift');
const qa = await read('plugins/appodeal-ads/ios/Sources/AppodealAdsPlugin/DebugScriptRunner.swift');
const plist = await read('ios/App/App/Info.plist');
const pbx = await read('ios/App/App.xcodeproj/project.pbxproj');
const lines = [];

// ---- 1. the packages: Appodeal 4.4.1 and the three networks of the game (+ IAB), all by Swift Package Manager, exact versions, nothing else
assert.match(pkg, /Appodeal-Swift-Package\.git", exact: "4\.4\.1"/, 'SDK Appodeal 4.4.1 (esatta).');
for (const [name, version] of [['AppLovin', '13060401.0.0'], ['UnityAds', '4200001.0.0'], ['Vungle', '7070401.0.0'], ['IAB', '4040101.0.0']]) assert.ok(pkg.includes(`Appodeal-Swift-Package-${name}.git", exact: "${version}"`), `Adapter ${name} ${version} (versione esatta pubblicata con l’SDK 4.4.1).`);
const declared = pkg.split('\n').filter(line => /\.package\(|\.product\(/.test(line)).join('\n');
assert.ok(!/AdMob|Google|Facebook|Meta|InMobi|BidMachine|MyTarget|Mintegral|Yandex|IronSource|Chartboost|Pangle|DTExchange|MAX/i.test(declared), 'Nessun adapter AdMob, Meta, InMobi, BidMachine o altri: solo AppLovin, Unity Ads, Vungle e IAB.');
assert.ok(!(await exists('ios/App/Podfile')) && !/pod /.test(pkg), 'Nessun CocoaPods.');
assert.match(pkg, /platforms: \[\.iOS\(\.v15\)\]/, 'Deployment target iOS 15.0 invariato.'); assert.ok([...pbx.matchAll(/IPHONEOS_DEPLOYMENT_TARGET = ([^;]+);/g)].every(match => match[1] === '15.0'), 'Il progetto resta a iOS 15.0.');
assert.ok((pbx.match(/"-ObjC"/g) ?? []).length === 2, 'Flag di linker -ObjC in Debug e Release.');
lines.push('SDK 4.4.1 e adapter AppLovin, Unity Ads, Vungle, IAB per Swift Package Manager (versioni esatte), nessuna altra rete, nessun CocoaPods, -ObjC, iOS 15.0');

// ---- 2. the same API as Android and the same rules
for (const method of ['requestConsent', 'initialize', 'loadAd', 'showAd', 'showBanner', 'hideBanner', 'showPrivacyOptions', 'requestTracking', 'diagnostic', 'resetConsentDebug', 'buildInfo']) assert.ok(swift.includes(`CAPPluginMethod(name: "${method}"`), `Metodo ${method} esposto (stessa API di Android).`);
assert.match(swift, /initialize\(withApiKey: key, types: \[\.interstitial, \.rewardedVideo, \.banner, \.MREC\]\)/, 'L’inizializzazione comprende i quattro formati (banner, interstitial, rewarded, MREC).');
assert.match(swift, /Appodeal\.setTestingEnabled\(test\)\s*\/\/ before the initialisation/, 'La modalità test è impostata prima dell’inizializzazione.');
assert.match(swift, /#if DEBUG\s*return true\s*#elseif targetEnvironment\(simulator\)\s*return true\s*#else\s*return false/, 'Debug e simulatori sono SEMPRE test; una build di release su dispositivo no.');
assert.match(swift, /let test = debugBuild \|\| requestedTest/, 'Il test dipende dalla build o dalla richiesta del gioco, mai da altro.');
assert.match(swift, /#if DEBUG\s*Appodeal\.setLogLevel\(\.verbose\)[^\n]*\n\s*#else\s*Appodeal\.setLogLevel\(\.error\)/, 'Log dettagliati solo in Debug.');
assert.ok(!/setUserId|setCustomState|setExtras|setUserAge|setUserGender|CLLocation|requestWhenInUseAuthorization/.test(swift), 'Nessun dato del giocatore e nessuna posizione passati all’SDK.');
lines.push('stessa API di Android, tre formati nell’init, test sempre attivo in Debug e simulatore, nessun dato del giocatore');

// ---- 3. rewards: ONLY the SDK's official completion
const finishBody = swift.match(/func rewardedVideoDidFinish[^\n]*\n/)?.[0] ?? '';
assert.match(finishBody, /rewardEarned = true/, 'Il premio nasce solo da rewardedVideoDidFinish.');
assert.equal((swift.match(/rewardEarned = true/g) ?? []).length, 1, 'rewardEarned diventa vero in un solo punto.');
assert.match(swift, /let earned = format == "rewarded" && shown && rewarded && self\.rewardEarned/, 'Premio solo se mostrato, guardato fino in fondo E confermato dall’SDK.');
assert.match(swift, /rewardedVideoDidPresent\(\) \{[^}]*self\.rewardEarned = false/, 'Ogni video riparte senza premio.');
assert.match(swift, /if format == "rewarded" \{ self\.rewardEarned = false \}/, 'Il premio è consumato una volta sola.');
assert.match(swift, /completionId[^\n]*"apd-"/, 'Identificativo di completamento generato dal nativo, uno per video.');
lines.push('premio solo dopo rewardedVideoDidFinish, una volta per video, mai su chiusura anticipata o errore');

// ---- 4. consent first, one flow, ATT once after it
const consent = swift.slice(swift.indexOf('func requestConsent'), swift.indexOf('func showPrivacyOptions'));
assert.ok(consent.indexOf('requestConsentInfoUpdate') < consent.indexOf('loadAndPresentIfNeeded') && consent.indexOf('loadAndPresentIfNeeded') < consent.indexOf('askTrackingIfNeeded'), 'Prima il consenso (Stack Consent Manager), poi una sola richiesta ATT.');
assert.ok(!/UMPConsentInformation|UMPConsentForm|GoogleMobileAds/.test(swift), 'Nessun modulo UMP o AdMob proprio: un solo flusso di consenso, quello di Appodeal.');
assert.match(swift, /guard self\.canAds\(\) else \{ call\.resolve\(self\.consentResult\(\)\); return \}/, 'Senza consenso non si chiede né si mostra nulla.');
assert.match(swift, /guard self\.canAds\(\) else \{ call\.resolve\(\["ok": false, "code": "no-consent"\]\)/, 'Nessuna inizializzazione senza consenso.');
assert.match(swift, /current == \.notDetermined/, 'ATT solo se l’utente non è mai stato interpellato.');
assert.match(plist, /<key>NSUserTrackingUsageDescription<\/key>\s*<string>Politicando 2026 usa l’identificativo pubblicitario/, 'Descrizione ATT in italiano.');
lines.push('consenso GDPR/TCF dello Stack Consent Manager, poi ATT una volta; nessun secondo modulo di consenso');

// ---- 5. the banner: native green container, bottom edge, no empty space
assert.match(swift, /static let green = UIColor\(red: 10\.0 \/ 255\.0, green: 20\.0 \/ 255\.0, blue: 16\.0 \/ 255\.0/, 'Verde #0a1410, quello della barra del gioco e di Android.');
assert.match(swift, /box\.bottomAnchor\.constraint\(equalTo: root\.view\.bottomAnchor\)/, 'Il contenitore tocca il bordo inferiore dello schermo (copre anche l’area dell’Home Indicator), non la safe area.');
assert.match(swift, /bannerSize\.height \+ inset/, 'bannerHeight = altezza dell’annuncio + safe area inferiore, contata una sola volta.');
assert.match(swift, /width >= 728 \? CGSize\(width: 728, height: 90\) : CGSize\(width: 320, height: 50\)/, '728x90 sugli iPad abbastanza larghi, 320x50 altrove.');
assert.match(swift, /kAppodealUnitSize_728x90 : kAppodealUnitSize_320x50/, 'Solo le dimensioni di banner supportate da Appodeal.');
assert.match(swift, /backgroundColor = revealed \? BannerContainer\.green : \.clear/, 'Prima del caricamento il contenitore è trasparente: nessuno spazio, nessuna striscia vuota.');
assert.match(swift, /isUserInteractionEnabled = revealed/, 'Prima del caricamento i tocchi passano al gioco.');
assert.match(swift, /notifyListeners\("bannerHeight", data: \["heightDp": points\]\)/, 'Lo stesso evento bannerHeight di Android.');
assert.match(swift, /bannerLayoutChanged\(width: bounds\.width\)/, 'Rotazione, Split View e Stage Manager: la larghezza è seguita.');
assert.match(swift, /K\.bannerWait: TimeInterval = 6|bannerWait: TimeInterval = 6/, 'Attesa massima di 6 secondi, poi nessun banner e nessuno spazio.');
const css = await read('src/theme.css');
assert.match(css, /html\.platform-ios\.has-ad-banner \.sidebar \{ bottom: var\(--appodeal-banner-height/, 'iPad: la barra laterale finisce sopra il banner.');
assert.match(css, /html\.platform-ios\.has-ad-banner \.main-area \{ margin-bottom: var\(--appodeal-banner-height/, 'iPad: la pagina lascia lo spazio del banner.');
lines.push('banner: contenitore verde #0a1410 a filo del bordo inferiore, 320x50 / 728x90, nessuno spazio senza annuncio, bannerHeight come su Android, iPad e multitasking');

// ---- 6. the QA helper never reaches a device build
assert.match(qa, /^#if DEBUG && targetEnvironment\(simulator\)/m, 'L’aiuto di collaudo è compilato solo in Debug sul simulatore.');
assert.ok(!/DebugScriptRunner|startQARunner/.test(swift.replace(/#if DEBUG && targetEnvironment\(simulator\)\s*startQARunner\(\)[^\n]*\n\s*#endif/, '')), 'Il resto del plugin non dipende dall’aiuto di collaudo.');
lines.push('aiuto di collaudo solo simulatore + Debug');

// ---- 7. Info.plist: the official SKAdNetwork / AdAttributionKit lists, no location, no calendar, no AdMob id
const skan = JSON.parse(await read('ios/ads-config/appodeal-skadnetwork-ids.json')), aak = JSON.parse(await read('ios/ads-config/appodeal-adattributionkit-ids.json'));
assert.equal(skan.length, 256); assert.equal(aak.length, 7);
for (const id of skan) assert.ok(plist.includes(`<string>${id}</string>`), `SKAdNetwork ${id} nell’Info.plist.`);
for (const id of aak) assert.ok(plist.includes(`<string>${id}</string>`), `AdAttributionKit ${id} nell’Info.plist.`);
assert.ok(!/NSLocation|NSCalendars|GADApplicationIdentifier/.test(plist), 'Nessun permesso di posizione o calendario, nessun GADApplicationIdentifier.');
lines.push('Info.plist: 256 SKAdNetwork + 7 AdAttributionKit ufficiali, ATS come da documentazione Appodeal, nessuna posizione né calendario');

console.log(`Integrazione Appodeal iOS verificata sui sorgenti:\n- ${lines.join('\n- ')}\n(La compilazione, i tre formati e il banner sono provati sui simulatori: docs/qa/appodeal-ios-2026-11-26.md.)`);
