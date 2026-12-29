import Foundation
import UIKit
import StoreKit
import Capacitor

/**
 Capacitor bridge to Apple StoreKit 2 (iOS 15+). Same JS contract as the Android plugin (plugins/politicando-billing/src/definitions.ts), so the game has ONE service for both stores.
 - It only talks to the App Store. It never decides what a purchase gives: the Cloudflare Worker verifies the signed transaction (JWS: signature and certificate chain, bundle id, product, environment, account) and
   asks Apple (App Store Server API) before granting anything (worker-billing-apple.js).
 - A transaction that StoreKit reports as unverified is NEVER returned as a purchase. `purchaseToken` is the signed transaction (JWS): sensitive, it goes to the Worker only and is never logged.
 - A transaction is finished (`consume`) ONLY when the game asks, after the Worker has durably recorded the credit or the entitlement. `acknowledge` has no meaning on Apple and answers ok.
 - The account is tied to the purchase with `appAccountToken` (a UUID derived by the Worker from the account, not reversible). Ask to Buy / deferred payments are reported as PENDING and grant nothing.
 - Prices are `displayPrice` of the Product (localized by the App Store); nothing is computed or written here.
 */
@objc(PoliticandoBillingPlugin)
public class PoliticandoBillingPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PoliticandoBillingPlugin"
    public let jsName = "PoliticandoBilling"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "connect", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "queryProducts", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "queryPurchases", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "acknowledge", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "consume", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sync", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSubscriptions", returnType: CAPPluginReturnPromise)
    ]

    private var products: [String: Product] = [:]
    private var updatesTask: Task<Void, Never>?

    override public func load() {
        // Transactions that arrive outside a purchase flow (renewals, Ask to Buy approved, another device): reported to the game, never finished here.
        updatesTask = Task.detached { [weak self] in
            for await result in Transaction.updates {
                guard let self = self, case .verified(let transaction) = result else { continue }
                let purchase = self.describe(transaction, jws: result.jwsRepresentation)
                self.notifyListeners("purchasesUpdated", data: ["state": "PURCHASED", "purchases": [purchase]])
            }
        }
    }

    deinit { updatesTask?.cancel() }

    // MARK: helpers

    private func describe(_ transaction: Transaction, jws: String) -> JSObject {
        var out = JSObject()
        out["productId"] = transaction.productID
        out["purchaseToken"] = jws
        out["transactionId"] = String(transaction.id)
        out["originalTransactionId"] = String(transaction.originalID)
        out["orderId"] = String(transaction.id)
        out["state"] = "PURCHASED"
        out["acknowledged"] = true
        out["store"] = "apple"
        if let expires = transaction.expirationDate { out["expiresAt"] = Int(expires.timeIntervalSince1970 * 1000) }
        return out
    }

    private func isoPeriod(_ period: Product.SubscriptionPeriod) -> String {
        let letter: String
        switch period.unit {
        case .day: letter = "D"
        case .week: letter = "W"
        case .month: letter = "M"
        case .year: letter = "Y"
        @unknown default: letter = "M"
        }
        return "P\(period.value)\(letter)"
    }

    private func describe(_ product: Product) -> JSObject {
        var out = JSObject()
        out["id"] = product.id
        out["type"] = product.type == .autoRenewable ? "subs" : "inapp"
        out["title"] = product.displayName
        out["description"] = product.description
        out["formattedPrice"] = product.displayPrice
        out["priceMicros"] = Int(truncating: NSDecimalNumber(decimal: product.price * 1_000_000))
        out["currency"] = product.priceFormatStyle.currencyCode
        if let period = product.subscription?.subscriptionPeriod {
            out["billingPeriod"] = isoPeriod(period)
            out["autoRenewing"] = true
        }
        return out
    }

    private func fail(_ call: CAPPluginCall, _ code: String, extra: JSObject = [:]) {
        var out = extra
        out["code"] = code
        call.resolve(out)
    }

    // MARK: plugin methods

    @objc func connect(_ call: CAPPluginCall) {
        if AppStore.canMakePayments { call.resolve(["ok": true]) } else { call.resolve(["ok": false, "code": "billing-unavailable"]) }
    }

    @objc func queryProducts(_ call: CAPPluginCall) {
        let wanted = (call.getArray("products") as? [[String: Any]] ?? []).compactMap { $0["id"] as? String }
        if wanted.isEmpty { call.resolve(["products": [], "unavailable": []]); return }
        Task {
            do {
                let found = try await Product.products(for: wanted)
                for product in found { self.products[product.id] = product }
                let seen = Set(found.map { $0.id })
                call.resolve(["products": found.map { self.describe($0) }, "unavailable": wanted.filter { !seen.contains($0) }])
            } catch {
                call.resolve(["products": [], "unavailable": wanted, "code": "service-unavailable"])
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = call.getString("productId"), let product = products[id] else { call.resolve(["state": "ERROR", "purchases": [], "code": "item-unavailable"]); return }
        Task {
            do {
                var options: Set<Product.PurchaseOption> = []
                if let ref = call.getString("accountRef"), let token = UUID(uuidString: ref) { options.insert(.appAccountToken(token)) }
                let result = try await product.purchase(options: options)
                switch result {
                case .success(let verification):
                    switch verification {
                    case .verified(let transaction):
                        // NOT finished here: the Worker must verify and record it first.
                        call.resolve(["state": "PURCHASED", "purchases": [self.describe(transaction, jws: verification.jwsRepresentation)]])
                    case .unverified:
                        call.resolve(["state": "ERROR", "purchases": [], "code": "unverified"])   // never granted
                    }
                case .pending:
                    call.resolve(["state": "PENDING", "purchases": []])
                case .userCancelled:
                    call.resolve(["state": "CANCELED", "purchases": [], "code": "canceled"])
                @unknown default:
                    call.resolve(["state": "ERROR", "purchases": [], "code": "error"])
                }
            } catch {
                call.resolve(["state": "ERROR", "purchases": [], "code": "error"])
            }
        }
    }

    /// What the account owns now (non-consumables, active subscriptions) plus the transactions StoreKit has not seen finished yet (a consumable the app stopped before finishing).
    @objc func queryPurchases(_ call: CAPPluginCall) {
        Task {
            var out: [JSObject] = []
            var seen = Set<UInt64>()
            for await result in Transaction.currentEntitlements {
                if case .verified(let transaction) = result, transaction.revocationDate == nil, seen.insert(transaction.id).inserted { out.append(self.describe(transaction, jws: result.jwsRepresentation)) }
            }
            for await result in Transaction.unfinished {
                if case .verified(let transaction) = result, transaction.revocationDate == nil, seen.insert(transaction.id).inserted { out.append(self.describe(transaction, jws: result.jwsRepresentation)) }
            }
            call.resolve(["purchases": out])
        }
    }

    @objc func acknowledge(_ call: CAPPluginCall) { call.resolve(["ok": true]) }   // (Apple has no acknowledgement)

    /// Finishes a transaction. The game calls it only after the Worker recorded the credit or the entitlement.
    @objc func consume(_ call: CAPPluginCall) {
        guard let raw = call.getString("transactionId"), let wanted = UInt64(raw) else { fail(call, "invalid", extra: ["ok": false]); return }
        Task {
            for await result in Transaction.unfinished {
                if case .verified(let transaction) = result, transaction.id == wanted { await transaction.finish(); call.resolve(["ok": true]); return }
            }
            for await result in Transaction.currentEntitlements {
                if case .verified(let transaction) = result, transaction.id == wanted { await transaction.finish(); call.resolve(["ok": true]); return }
            }
            call.resolve(["ok": true, "code": "already-finished"])   // nothing left to finish
        }
    }

    /// «Ripristina acquisti»: asks the App Store to refresh the entitlements of this Apple ID, then queryPurchases reads them.
    @objc func sync(_ call: CAPPluginCall) {
        Task {
            do { try await AppStore.sync(); call.resolve(["ok": true]) } catch { call.resolve(["ok": false, "code": "service-unavailable"]) }
        }
    }

    @objc func openSubscriptions(_ call: CAPPluginCall) {
        Task { @MainActor in
            if let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene {
                do { try await AppStore.showManageSubscriptions(in: scene); call.resolve(["ok": true]); return } catch { /* falls back to the system page */ }
            }
            if let url = URL(string: "https://apps.apple.com/account/subscriptions") { await UIApplication.shared.open(url); call.resolve(["ok": true]) } else { call.resolve(["ok": false]) }
        }
    }
}
