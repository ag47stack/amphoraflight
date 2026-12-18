import Foundation
import Capacitor
import StoreKit

// Amphora Flight's in-app purchases, over Apple StoreKit 2. JavaScript name: Purchases.
//
// The rule that keeps laurels safe: a transaction is finished only when the game asks, and the game asks
// only after it has saved the laurels and the transaction's id together (js/store.js). If the app is closed
// in between, StoreKit hands the same transaction back as unfinished on the next launch; the game sees the
// saved id, credits nothing twice and just finishes it. Unverified transactions are reported, never credited.
//
// Methods (all return promises):
//   canMakePayments() -> { allowed }
//   getProducts({ productIds: [String] }) -> { products: [{ productId, title, description, price, priceValue, currency, type }], invalid: [String] }
//   purchase({ productId }) -> { status: 'success' | 'pending' | 'cancelled' | 'failed', transaction?, error? }
//   unfinishedTransactions() -> { transactions: [transaction] }
//   finishTransaction({ transactionId }) -> { finished }
//   restorePurchases() -> { transactions: [transaction] }   (non-consumables the player owns, after syncing with the App Store)
// Event: 'transaction' (a transaction that arrived outside purchase(): Ask to Buy approval, an interrupted purchase,
// a purchase made on another device), with the same shape plus source: 'update'.
// A transaction: { transactionId, originalTransactionId, productId, productType, purchaseDate, quantity, verified, revoked, verificationError? }

@objc(StoreKitPurchasesPlugin)
public class StoreKitPurchasesPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StoreKitPurchasesPlugin"
    public let jsName = "Purchases"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "canMakePayments", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getProducts", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unfinishedTransactions", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finishTransaction", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restorePurchases", returnType: CAPPluginReturnPromise)
    ]

    private var products: [String: Product] = [:]
    private var waiting: [UInt64: Transaction] = [:]   // verified and not yet finished
    private var updatesTask: Task<Void, Never>?
    private let lock = NSLock()

    override public func load() {
        // Listen from launch, as Apple asks, so no transaction is missed.
        updatesTask = Task.detached { [weak self] in
            for await result in Transaction.updates {
                guard let self = self else { return }
                var info = self.describe(result)
                info["source"] = "update"
                self.notifyListeners("transaction", data: info, retainUntilConsumed: true)
            }
        }
    }

    deinit { updatesTask?.cancel() }

    // MARK: - Methods

    @objc func canMakePayments(_ call: CAPPluginCall) {
        call.resolve(["allowed": AppStore.canMakePayments])
    }

    @objc func getProducts(_ call: CAPPluginCall) {
        let ids = (call.getArray("productIds") ?? []).compactMap { $0 as? String }
        if ids.isEmpty { call.reject("productIds is required"); return }
        Task {
            do {
                let found = try await Product.products(for: ids)
                self.lock.lock(); for p in found { self.products[p.id] = p }; self.lock.unlock()
                let list: [[String: Any]] = found.map { p in
                    [
                        "productId": p.id,
                        "title": p.displayName,
                        "description": p.description,
                        "price": p.displayPrice,                       // already localised by StoreKit, e.g. "£0.99"
                        "priceValue": NSDecimalNumber(decimal: p.price).doubleValue,
                        "currency": p.priceFormatStyle.currencyCode,
                        "type": self.typeName(p.type)
                    ]
                }
                let invalid = ids.filter { id in !found.contains { $0.id == id } }
                call.resolve(["products": list, "invalid": invalid])
            } catch {
                call.reject("Could not load products: \(error.localizedDescription)")
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = call.getString("productId") else { call.reject("productId is required"); return }
        Task {
            do {
                guard let product = try await self.product(id) else {
                    call.resolve(["status": "failed", "error": "This item is not available."]); return
                }
                let result = try await product.purchase()
                switch result {
                case .success(let verification):
                    call.resolve(["status": "success", "transaction": self.describe(verification)])
                case .pending:
                    call.resolve(["status": "pending"])           // Ask to Buy or a payment check: arrives later as an event
                case .userCancelled:
                    call.resolve(["status": "cancelled"])
                @unknown default:
                    call.resolve(["status": "failed", "error": "Unknown purchase result."])
                }
            } catch {
                call.resolve(["status": "failed", "error": error.localizedDescription])
            }
        }
    }

    @objc func unfinishedTransactions(_ call: CAPPluginCall) {
        Task {
            var list: [[String: Any]] = []
            for await result in Transaction.unfinished { list.append(self.describe(result)) }
            call.resolve(["transactions": list])
        }
    }

    @objc func finishTransaction(_ call: CAPPluginCall) {
        guard let text = call.getString("transactionId"), let id = UInt64(text) else {
            call.reject("transactionId is required"); return
        }
        Task {
            if let t = self.takeWaiting(id) { await t.finish(); call.resolve(["finished": true]); return }
            for await result in Transaction.unfinished {
                if case .verified(let t) = result, t.id == id { await t.finish(); call.resolve(["finished": true]); return }
            }
            call.resolve(["finished": false])
        }
    }

    @objc func restorePurchases(_ call: CAPPluginCall) {
        Task {
            do { try await AppStore.sync() } catch {
                // The player may cancel the App Store sign-in; still report what this device already knows.
            }
            var list: [[String: Any]] = []
            for await result in Transaction.currentEntitlements { list.append(self.describe(result)) }
            call.resolve(["transactions": list])
        }
    }

    // MARK: - Helpers

    private func product(_ id: String) async throws -> Product? {
        lock.lock(); let cached = products[id]; lock.unlock()
        if let p = cached { return p }
        let p = try await Product.products(for: [id]).first
        if let p = p { lock.lock(); products[id] = p; lock.unlock() }
        return p
    }

    private func takeWaiting(_ id: UInt64) -> Transaction? {
        lock.lock(); defer { lock.unlock() }
        return waiting.removeValue(forKey: id)
    }

    private func describe(_ result: VerificationResult<Transaction>) -> [String: Any] {
        switch result {
        case .verified(let t):
            lock.lock(); waiting[t.id] = t; lock.unlock()
            return info(t, verified: true, error: nil)
        case .unverified(let t, let error):
            return info(t, verified: false, error: error.localizedDescription)
        }
    }

    private func info(_ t: Transaction, verified: Bool, error: String?) -> [String: Any] {
        var d: [String: Any] = [
            "transactionId": String(t.id),
            "originalTransactionId": String(t.originalID),
            "productId": t.productID,
            "productType": typeName(t.productType),
            "purchaseDate": t.purchaseDate.timeIntervalSince1970 * 1000,
            "quantity": t.purchasedQuantity,
            "verified": verified,
            "revoked": t.revocationDate != nil
        ]
        if let e = error { d["verificationError"] = e }
        return d
    }

    private func typeName(_ t: Product.ProductType) -> String {
        if t == .consumable { return "consumable" }
        if t == .nonConsumable { return "nonConsumable" }
        if t == .autoRenewable { return "autoRenewable" }
        if t == .nonRenewable { return "nonRenewable" }
        return "other"
    }
}
