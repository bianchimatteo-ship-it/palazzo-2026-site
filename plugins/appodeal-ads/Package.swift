// swift-tools-version: 5.9
import PackageDescription

// Capacitor plugin `AppodealAds` (iOS). Appodeal SDK 4.4.1 through its official Swift packages, with the adapters of the three networks the game uses (AppLovin, Unity Ads, Vungle) and the IAB (MRAID/VAST) adapter
// Appodeal asks for with them. Versions are the ones Appodeal published together with SDK 4.4.1 (21/10/2026): the adapter tags encode the network SDK (13060401 = AppLovin 13.6.4 adapter build 1,
// 4200001 = Unity Ads 4.20.0 build 1, 7070401 = Vungle 7.7.4 build 1, 4040101 = IAB 4.4.1 build 1). No CocoaPods, no AdMob, Meta, InMobi or BidMachine. The consent form is Appodeal's Stack Consent Manager (inside AppodealSDK).
let package = Package(
    name: "PoliticandoAppodealAds",
    platforms: [.iOS(.v15)],
    products: [
        .library(name: "PoliticandoAppodealAds", targets: ["AppodealAdsPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "8.0.0"),
        .package(url: "https://github.com/appodeal/Appodeal-Swift-Package.git", exact: "4.4.1"),
        .package(url: "https://github.com/appodeal/Appodeal-Swift-Package-AppLovin.git", exact: "13060401.0.0"),
        .package(url: "https://github.com/appodeal/Appodeal-Swift-Package-UnityAds.git", exact: "4200001.0.0"),
        .package(url: "https://github.com/appodeal/Appodeal-Swift-Package-Vungle.git", exact: "7070401.0.0"),
        .package(url: "https://github.com/appodeal/Appodeal-Swift-Package-IAB.git", exact: "4040101.0.0")
    ],
    targets: [
        .target(
            name: "AppodealAdsPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm"),
                .product(name: "AppodealSDK", package: "Appodeal-Swift-Package"),
                .product(name: "AppodealAppLovinAdapter", package: "Appodeal-Swift-Package-AppLovin"),
                .product(name: "AppodealUnityAdapter", package: "Appodeal-Swift-Package-UnityAds"),
                .product(name: "AppodealVungleAdapter", package: "Appodeal-Swift-Package-Vungle"),
                .product(name: "AppodealIABAdapter", package: "Appodeal-Swift-Package-IAB")
            ],
            path: "ios/Sources/AppodealAdsPlugin")
    ]
)
