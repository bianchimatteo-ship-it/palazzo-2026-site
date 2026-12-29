import Foundation
import UIKit
import Capacitor
import WebKit

// SIMULATOR + DEBUG ONLY (compiled out of every device build, Release included): lets the QA scripts of the repository run a piece of JavaScript in the game's web view and read the answer, because the iOS
// simulator offers no remote debugging to a script. The script is read from `Documents/qa-script.js`, run once (the file is deleted), and its result (or error) is written to `Documents/qa-result.json`.
#if DEBUG && targetEnvironment(simulator)
extension AppodealAdsPlugin {
    func startQARunner() {
        let docs = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        let input = docs.appendingPathComponent("qa-script.js"), output = docs.appendingPathComponent("qa-result.json")
        let widthFile = docs.appendingPathComponent("qa-width.txt")
        Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
            // `Documents/qa-width.txt` holding a number: the banner is told the window is that wide (Split View / Stage Manager cannot be driven from a script): the same code path as a real resize
            if let self = self, let text = try? String(contentsOf: widthFile, encoding: .utf8), let width = Double(text.trimmingCharacters(in: .whitespacesAndNewlines)) {
                try? FileManager.default.removeItem(at: widthFile)
                self.bannerLayoutChanged(width: CGFloat(width))
            }
            guard let self = self, let web = self.bridge?.webView, let code = try? String(contentsOf: input, encoding: .utf8) else { return }
            try? FileManager.default.removeItem(at: input)   // run once: the file is consumed (a leftover would run again every half second)
            web.callAsyncJavaScript(code, arguments: [:], in: nil, in: .page) { result in
                var payload: [String: Any] = [:]
                switch result {
                case .success(let value): payload["ok"] = true; payload["value"] = value ?? NSNull()
                case .failure(let error): payload["ok"] = false; payload["error"] = "\(error)"
                }
                if JSONSerialization.isValidJSONObject(payload), let data = try? JSONSerialization.data(withJSONObject: payload) { try? data.write(to: output) }
                else { try? "{\"ok\":true,\"value\":\"(not serialisable)\"}".data(using: .utf8)?.write(to: output) }
            }
        }
    }
}
#endif
