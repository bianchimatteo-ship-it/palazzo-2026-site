import { registerPlugin } from '@capacitor/core';
import type { PoliticandoBillingPlugin } from './definitions';

const PoliticandoBilling = registerPlugin<PoliticandoBillingPlugin>('PoliticandoBilling', { web: () => import('./web').then(m => new m.PoliticandoBillingWeb()) });
export * from './definitions';
export { PoliticandoBilling };
