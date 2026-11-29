import { WebPlugin } from '@capacitor/core';
/** The website and iOS sell nothing through Google Play: every call answers "not available". */
export class PoliticandoBillingWeb extends WebPlugin {
    async connect() { return { ok: false, code: 'unavailable' }; }
    async queryProducts() { return { products: [], unavailable: [], code: 'unavailable' }; }
    async purchase() { return { state: 'ERROR', purchases: [], code: 'unavailable' }; }
    async queryPurchases() { return { purchases: [], code: 'unavailable' }; }
    async acknowledge() { return { ok: false, code: 'unavailable' }; }
    async consume() { return { ok: false, code: 'unavailable' }; }
    async openSubscriptions() { return { ok: false }; }
}
