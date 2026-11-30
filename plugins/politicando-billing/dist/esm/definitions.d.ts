/** `inapp` = one-time products (the funds packs, consumable; the permanent ones), `subs` = subscriptions (Ad-Free). */
export type ProductType = 'inapp' | 'subs';
export type PurchaseState = 'PURCHASED' | 'PENDING' | 'CANCELED' | 'ERROR';
export interface ProductQuery {
    id: string;
    type: ProductType;
}
export interface PlanOffer {
    basePlanId: string;
    /** Needed to buy this plan. */
    offerToken: string;
    /** The price as Google Play shows it, localized (never computed by the game). */
    formattedPrice: string;
    priceMicros: number;
    currency: string;
    /** ISO 8601 billing period (P1W, P1M, P6M, P1Y). */
    billingPeriod: string;
    autoRenewing: boolean;
}
export interface StoreProduct {
    id: string;
    type: ProductType;
    title: string;
    description: string;
    /** One-time products only. */
    formattedPrice?: string;
    priceMicros?: number;
    currency?: string;
    /** Subscriptions only: one entry for each base plan that Google Play returns. */
    offers?: PlanOffer[];
}
export interface PurchaseInfo {
    productId: string;
    /** Sensitive: it goes to the Worker only, never to a log. */
    purchaseToken: string;
    orderId?: string;
    state: PurchaseState;
    acknowledged: boolean;
    autoRenewing?: boolean;
    /** Apple only: the id of this transaction (finishes it) and of the original one. `purchaseToken` is then the signed transaction (JWS). */
    transactionId?: string;
    originalTransactionId?: string;
    store?: 'apple';
}
export interface PurchaseResult {
    state: PurchaseState;
    purchases: PurchaseInfo[];
    code?: string;
}
export interface PoliticandoBillingPlugin {
    /** Connects to Google Play (and reconnects on its own). `ok` false means Play Billing is not available on this device. */
    connect(): Promise<{
        ok: boolean;
        code?: string;
    }>;
    /** Prices and availability, from Google Play. A product that Play does not return is in `unavailable`. */
    queryProducts(options: {
        products: ProductQuery[];
    }): Promise<{
        products: StoreProduct[];
        unavailable: string[];
        code?: string;
    }>;
    /** Starts the purchase flow. `accountRef` is the obfuscated account id (Google) or the appAccountToken UUID (Apple), from the Worker. Resolves when the flow ends: PURCHASED, PENDING (not granted), CANCELED or ERROR. */
    purchase(options: {
        productId: string;
        type: ProductType;
        offerToken?: string;
        accountRef: string;
    }): Promise<PurchaseResult>;
    /** The purchases Google Play still lists for this account (to restore and reconcile). */
    queryPurchases(): Promise<{
        purchases: PurchaseInfo[];
        code?: string;
    }>;
    acknowledge(options: {
        purchaseToken: string;
    }): Promise<{
        ok: boolean;
        code?: string;
    }>;
    /** Consumes a funds purchase so that it can be bought again: only after the credit is delivered. */
    consume(options: {
        purchaseToken?: string;
        transactionId?: string;
    }): Promise<{
        ok: boolean;
        code?: string;
    }>;
    /** Apple: refreshes the entitlements from the App Store (AppStore.sync) before queryPurchases. */
    sync?(): Promise<{
        ok: boolean;
        code?: string;
    }>;
    /** Opens the subscription management page of Google Play. */
    openSubscriptions(options?: {
        productId?: string;
    }): Promise<{
        ok: boolean;
    }>;
    addListener(event: 'purchasesUpdated', listener: (result: PurchaseResult) => void): Promise<{
        remove: () => Promise<void>;
    }>;
}
