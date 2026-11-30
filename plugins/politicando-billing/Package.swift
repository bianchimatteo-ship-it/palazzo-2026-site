// swift-tools-version: 5.9
import PackageDescription

// Capacitor plugin `PoliticandoBilling` (iOS): Apple StoreKit 2 (part of iOS 15+, no third-party dependency). The Android side (Google Play Billing, Kotlin) is in android/.
// The plugin only talks to the App Store: purchases are verified and granted by the Cloudflare Worker (worker-billing-apple.js).
let package = Package(
    name: "PoliticandoBilling",
    platforms: [.iOS(.v15)],
    products: [
        .library(name: "PoliticandoBilling", targets: ["PoliticandoBillingPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "8.0.0")
    ],
    targets: [
        .target(
            name: "PoliticandoBillingPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm")
            ],
            path: "ios/Sources/PoliticandoBillingPlugin")
    ]
)
