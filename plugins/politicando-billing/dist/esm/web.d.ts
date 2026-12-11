import { WebPlugin } from '@capacitor/core';
import type { PoliticandoBillingPlugin } from './definitions';
/** The website sells nothing: every call answers "not available". */
export declare class PoliticandoBillingWeb extends WebPlugin implements PoliticandoBillingPlugin {
    connect(): Promise<{
        ok: boolean;
        code: string;
    }>;
    queryProducts(): Promise<{
        products: never[];
        unavailable: never[];
        code: string;
    }>;
    purchase(): Promise<{
        state: 'ERROR';
        purchases: never[];
        code: string;
    }>;
    queryPurchases(): Promise<{
        purchases: never[];
        code: string;
    }>;
    acknowledge(): Promise<{
        ok: boolean;
        code: string;
    }>;
    consume(): Promise<{
        ok: boolean;
        code: string;
    }>;
    sync(): Promise<{
        ok: boolean;
        code: string;
    }>;
    openSubscriptions(): Promise<{
        ok: boolean;
    }>;
}
