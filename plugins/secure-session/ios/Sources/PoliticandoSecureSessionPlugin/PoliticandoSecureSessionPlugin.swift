import Foundation
import Security
import Capacitor

/**
 Vault of the account session (contract: src/data/repositories/session-vault.js).
 - Items are generic passwords of the service "it.politicando.session", accessible after the first unlock and ONLY on this device
   (kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly): they are not in iCloud Keychain and are not restored on another iPhone from a backup.
 - Only two keys are accepted: "session" and "revoke". Values are never logged.
 */
@objc(PoliticandoSecureSessionPlugin)
public class PoliticandoSecureSessionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PoliticandoSecureSessionPlugin"
    public let jsName = "PoliticandoSecureSession"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise)
    ]
    private let service = "it.politicando.session"
    private let allowed: Set<String> = ["session", "revoke"]

    private func key(_ call: CAPPluginCall) -> String? {
        guard let key = call.getString("key"), allowed.contains(key) else { call.reject("Chiave non ammessa"); return nil }
        return key
    }
    private func base(_ key: String) -> [String: Any] {
        return [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: key]
    }

    @objc func get(_ call: CAPPluginCall) {
        guard let key = key(call) else { return }
        var query = base(key)
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        if status == errSecSuccess, let data = item as? Data, let value = String(data: data, encoding: .utf8) { call.resolve(["value": value]); return }
        if status == errSecItemNotFound { call.resolve(["value": NSNull()]); return }
        call.reject("Keychain non leggibile (\(status))")
    }

    @objc func set(_ call: CAPPluginCall) {
        guard let key = key(call) else { return }
        guard let value = call.getString("value"), let data = value.data(using: .utf8), data.count <= 16384 else { call.reject("Valore non valido"); return }
        SecItemDelete(base(key) as CFDictionary)
        var item = base(key)
        item[kSecValueData as String] = data
        item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(item as CFDictionary, nil)
        if status == errSecSuccess { call.resolve() } else { call.reject("Keychain non scrivibile (\(status))") }
    }

    @objc func remove(_ call: CAPPluginCall) {
        guard let key = key(call) else { return }
        let status = SecItemDelete(base(key) as CFDictionary)
        if status == errSecSuccess || status == errSecItemNotFound { call.resolve() } else { call.reject("Keychain non modificabile (\(status))") }
    }
}
