// swift-tools-version: 5.9
import PackageDescription

// Capacitor plugin `PoliticandoSecureSession` (iOS): the account session in the Keychain (Security framework, part of iOS, no third-party dependency). Android: android/.
let package = Package(
    name: "PoliticandoSecureSession",
    platforms: [.iOS(.v15)],
    products: [
        .library(name: "PoliticandoSecureSession", targets: ["PoliticandoSecureSessionPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "8.0.0")
    ],
    targets: [
        .target(
            name: "PoliticandoSecureSessionPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm")
            ],
            path: "ios/Sources/PoliticandoSecureSessionPlugin")
    ]
)
