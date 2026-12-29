package it.matteobianchi.politicando.billing

import android.content.Intent
import android.net.Uri
import android.util.Log
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.ConsumeParams
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Capacitor bridge to Google Play Billing Library 9.1.0. Contract with the game: src/data/repositories/billing-service.js and plugins/politicando-billing/src/definitions.ts.
 *
 *  - This plugin only talks to Google Play. It never decides what a purchase gives: the Cloudflare Worker verifies the token with the Google Play Developer API and grants it (worker-billing.js).
 *  - Prices come from ProductDetails (localized by Google Play); nothing is computed or written here.
 *  - A PENDING purchase is reported as PENDING and is never acknowledged or consumed here. Acknowledge and consume are explicit calls of the game (consume only after the funds credit is delivered).
 *  - Tokens are returned to the game only (they go to the Worker); they are never logged. The log carries the product id and the response code only.
 *  - Every call answers: an exception, a missing activity or a refused request resolves with an error code and never crashes the app.
 */
@CapacitorPlugin(name = "PoliticandoBilling")
class PoliticandoBillingPlugin : Plugin() {
    private companion object {
        const val TAG = "PolitBilling"
    }

    private var client: BillingClient? = null
    private val details = HashMap<String, ProductDetails>()
    private var purchaseCallId: String? = null

    override fun load() {
        try {
            client = BillingClient.newBuilder(context)
                .setListener { result, purchases -> onPurchasesUpdated(result, purchases) }
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build()
        } catch (error: Throwable) {
            Log.w(TAG, "BillingClient not created: ${error.javaClass.simpleName}")
        }
    }

    override fun handleOnDestroy() {
        try { client?.endConnection() } catch (_: Throwable) { /* nothing to release */ }
        client = null
        super.handleOnDestroy()
    }

    private fun answer(call: PluginCall, vararg pairs: Pair<String, Any?>) {
        val out = JSObject()
        for ((key, value) in pairs) if (value != null) out.put(key, value)
        call.resolve(out)
    }

    private fun codeOf(result: BillingResult): String = when (result.responseCode) {
        BillingClient.BillingResponseCode.OK -> "ok"
        BillingClient.BillingResponseCode.USER_CANCELED -> "canceled"
        BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> "already-owned"
        BillingClient.BillingResponseCode.ITEM_UNAVAILABLE -> "item-unavailable"
        BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE, BillingClient.BillingResponseCode.NETWORK_ERROR -> "service-unavailable"
        BillingClient.BillingResponseCode.BILLING_UNAVAILABLE, BillingClient.BillingResponseCode.FEATURE_NOT_SUPPORTED -> "billing-unavailable"
        BillingClient.BillingResponseCode.DEVELOPER_ERROR -> "developer-error"
        else -> "error-${result.responseCode}"
    }

    private fun ready(call: PluginCall): BillingClient? {
        val c = client
        if (c == null || !c.isReady) { answer(call, "ok" to false, "code" to "not-connected"); return null }
        return c
    }

    @PluginMethod
    fun connect(call: PluginCall) {
        val c = client
        if (c == null) { answer(call, "ok" to false, "code" to "unavailable"); return }
        if (c.isReady) { answer(call, "ok" to true); return }
        var answered = false
        try {
            c.startConnection(object : BillingClientStateListener {
                override fun onBillingSetupFinished(result: BillingResult) {
                    if (answered) return
                    answered = true
                    if (result.responseCode == BillingClient.BillingResponseCode.OK) answer(call, "ok" to true)
                    else answer(call, "ok" to false, "code" to codeOf(result))
                }
                override fun onBillingServiceDisconnected() { /* auto reconnection is enabled */ }
            })
        } catch (error: Throwable) {
            if (!answered) { answered = true; answer(call, "ok" to false, "code" to "unavailable") }
        }
    }

    private fun typeOf(type: String) = if (type == "subs") BillingClient.ProductType.SUBS else BillingClient.ProductType.INAPP

    @PluginMethod
    fun queryProducts(call: PluginCall) {
        val c = client
        if (c == null || !c.isReady) { answer(call, "products" to JSArray(), "unavailable" to JSArray(), "code" to "not-connected"); return }
        try {
            val wanted = call.getArray("products") ?: JSArray()
            val byType = HashMap<String, MutableList<QueryProductDetailsParams.Product>>()
            val ids = ArrayList<String>()
            for (i in 0 until wanted.length()) {
                val item = wanted.getJSONObject(i)
                val id = item.optString("id"); val type = if (item.optString("type") == "subs") "subs" else "inapp"
                if (id.isEmpty()) continue
                ids.add(id)
                byType.getOrPut(type) { ArrayList() }.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(typeOf(type)).build())
            }
            if (byType.isEmpty()) { answer(call, "products" to JSArray(), "unavailable" to JSArray()); return }
            val found = JSArray()
            val seen = HashSet<String>()
            var pending = byType.size
            var failure: String? = null
            for ((_, list) in byType) {
                c.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(list).build()) { result, response ->
                    if (result.responseCode != BillingClient.BillingResponseCode.OK) failure = codeOf(result)
                    else for (product in response.productDetailsList) {
                        details[product.productId] = product
                        seen.add(product.productId)
                        found.put(describe(product))
                    }
                    pending -= 1
                    if (pending == 0) {
                        val missing = JSArray()
                        for (id in ids) if (!seen.contains(id)) missing.put(id)
                        answer(call, "products" to found, "unavailable" to missing, "code" to failure)
                    }
                }
            }
        } catch (error: Throwable) {
            Log.w(TAG, "queryProducts failed: ${error.javaClass.simpleName}")
            answer(call, "products" to JSArray(), "unavailable" to JSArray(), "code" to "error")
        }
    }

    private fun describe(product: ProductDetails): JSObject {
        val out = JSObject()
        out.put("id", product.productId)
        out.put("type", if (product.productType == BillingClient.ProductType.SUBS) "subs" else "inapp")
        out.put("title", product.title)
        out.put("description", product.description)
        // (a one-time product created with purchase options may have no «legacy» offer: the first of its offers carries the price)
        val one = product.oneTimePurchaseOfferDetails ?: product.oneTimePurchaseOfferDetailsList?.firstOrNull()
        if (one != null) {
            out.put("formattedPrice", one.formattedPrice)
            out.put("priceMicros", one.priceAmountMicros)
            out.put("currency", one.priceCurrencyCode)
        }
        val offers = JSArray()
        for (offer in product.subscriptionOfferDetails ?: emptyList()) {
            // only the plain base plans (no free trial, no introductory offer: the game does not sell offers)
            if (offer.offerId != null) continue
            val phase = offer.pricingPhases.pricingPhaseList.lastOrNull() ?: continue
            val item = JSObject()
            item.put("basePlanId", offer.basePlanId)
            item.put("offerToken", offer.offerToken)
            item.put("formattedPrice", phase.formattedPrice)
            item.put("priceMicros", phase.priceAmountMicros)
            item.put("currency", phase.priceCurrencyCode)
            item.put("billingPeriod", phase.billingPeriod)
            item.put("autoRenewing", phase.recurrenceMode == ProductDetails.RecurrenceMode.INFINITE_RECURRING)
            offers.put(item)
        }
        if (product.productType == BillingClient.ProductType.SUBS) out.put("offers", offers)
        return out
    }

    private fun stateOf(purchase: Purchase) = when (purchase.purchaseState) {
        Purchase.PurchaseState.PURCHASED -> "PURCHASED"
        Purchase.PurchaseState.PENDING -> "PENDING"
        else -> "ERROR"
    }

    private fun describe(purchase: Purchase, productId: String): JSObject {
        val out = JSObject()
        out.put("productId", productId)
        out.put("purchaseToken", purchase.purchaseToken)
        out.put("orderId", purchase.orderId ?: "")
        out.put("state", stateOf(purchase))
        out.put("acknowledged", purchase.isAcknowledged)
        out.put("autoRenewing", purchase.isAutoRenewing)
        return out
    }

    private fun describeAll(purchases: List<Purchase>?): JSArray {
        val list = JSArray()
        for (purchase in purchases ?: emptyList()) for (id in purchase.products) list.put(describe(purchase, id))
        return list
    }

    @PluginMethod
    fun purchase(call: PluginCall) {
        val c = client
        if (c == null || !c.isReady) { answer(call, "state" to "ERROR", "purchases" to JSArray(), "code" to "not-connected"); return }
        try {
            val id = call.getString("productId") ?: ""
            val product = details[id]
            val act = activity
            if (product == null || act == null) { answer(call, "state" to "ERROR", "purchases" to JSArray(), "code" to if (product == null) "item-unavailable" else "no-activity"); return }
            if (purchaseCallId != null) { answer(call, "state" to "ERROR", "purchases" to JSArray(), "code" to "busy"); return }
            val part = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product)
            if (product.productType == BillingClient.ProductType.SUBS) {
                val token = call.getString("offerToken")
                if (token.isNullOrEmpty()) { answer(call, "state" to "ERROR", "purchases" to JSArray(), "code" to "no-offer"); return }
                part.setOfferToken(token)
            } else if (product.oneTimePurchaseOfferDetails == null) {
                product.oneTimePurchaseOfferDetailsList?.firstOrNull()?.offerToken?.let { part.setOfferToken(it) }
            }
            val params = BillingFlowParams.newBuilder().setProductDetailsParamsList(listOf(part.build()))
            val ref = call.getString("accountRef")
            if (!ref.isNullOrEmpty()) params.setObfuscatedAccountId(ref)
            bridge.saveCall(call)
            purchaseCallId = call.callbackId
            val launched = c.launchBillingFlow(act, params.build())
            if (launched.responseCode != BillingClient.BillingResponseCode.OK) finishPurchase(if (launched.responseCode == BillingClient.BillingResponseCode.USER_CANCELED) "CANCELED" else "ERROR", JSArray(), codeOf(launched))
        } catch (error: Throwable) {
            Log.w(TAG, "purchase failed: ${error.javaClass.simpleName}")
            if (purchaseCallId != null) finishPurchase("ERROR", JSArray(), "error") else answer(call, "state" to "ERROR", "purchases" to JSArray(), "code" to "error")
        }
    }

    private fun finishPurchase(state: String, purchases: JSArray, code: String?) {
        val out = JSObject()
        out.put("state", state)
        out.put("purchases", purchases)
        if (code != null) out.put("code", code)
        val id = purchaseCallId
        purchaseCallId = null
        val saved = if (id != null) bridge.getSavedCall(id) else null
        if (saved != null) { saved.resolve(out); bridge.releaseCall(saved) }
        notifyListeners("purchasesUpdated", out)
    }

    private fun onPurchasesUpdated(result: BillingResult, purchases: List<Purchase>?) {
        val list = describeAll(purchases)
        when (result.responseCode) {
            BillingClient.BillingResponseCode.OK -> {
                val states = (purchases ?: emptyList()).map { stateOf(it) }
                finishPurchase(if (states.contains("PURCHASED")) "PURCHASED" else if (states.contains("PENDING")) "PENDING" else "ERROR", list, null)
            }
            BillingClient.BillingResponseCode.USER_CANCELED -> finishPurchase("CANCELED", list, "canceled")
            else -> finishPurchase("ERROR", list, codeOf(result))
        }
    }

    @PluginMethod
    fun queryPurchases(call: PluginCall) {
        val c = client
        if (c == null || !c.isReady) { answer(call, "purchases" to JSArray(), "code" to "not-connected"); return }
        try {
            val all = JSArray()
            var pending = 2
            var failure: String? = null
            for (type in listOf(BillingClient.ProductType.INAPP, BillingClient.ProductType.SUBS)) {
                c.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(type).build()) { result, purchases ->
                    if (result.responseCode != BillingClient.BillingResponseCode.OK) failure = codeOf(result)
                    else { val part = describeAll(purchases); for (i in 0 until part.length()) all.put(part.get(i)) }
                    pending -= 1
                    if (pending == 0) answer(call, "purchases" to all, "code" to failure)
                }
            }
        } catch (error: Throwable) {
            Log.w(TAG, "queryPurchases failed: ${error.javaClass.simpleName}")
            answer(call, "purchases" to JSArray(), "code" to "error")
        }
    }

    @PluginMethod
    fun acknowledge(call: PluginCall) {
        val c = ready(call) ?: return
        val token = call.getString("purchaseToken") ?: ""
        if (token.isEmpty()) { answer(call, "ok" to false, "code" to "invalid"); return }
        try {
            c.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build()) { result ->
                answer(call, "ok" to (result.responseCode == BillingClient.BillingResponseCode.OK), "code" to codeOf(result))
            }
        } catch (error: Throwable) { answer(call, "ok" to false, "code" to "error") }
    }

    @PluginMethod
    fun consume(call: PluginCall) {
        val c = ready(call) ?: return
        val token = call.getString("purchaseToken") ?: ""
        if (token.isEmpty()) { answer(call, "ok" to false, "code" to "invalid"); return }
        try {
            c.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build()) { result, _ ->
                answer(call, "ok" to (result.responseCode == BillingClient.BillingResponseCode.OK), "code" to codeOf(result))
            }
        } catch (error: Throwable) { answer(call, "ok" to false, "code" to "error") }
    }

    @PluginMethod
    fun openSubscriptions(call: PluginCall) {
        try {
            val sku = call.getString("productId")
            val uri = Uri.parse("https://play.google.com/store/account/subscriptions?package=${context.packageName}" + if (sku.isNullOrEmpty()) "" else "&sku=$sku")
            val intent = Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            answer(call, "ok" to true)
        } catch (error: Throwable) { answer(call, "ok" to false) }
    }
}
