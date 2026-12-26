import { registerPlugin } from '@capacitor/core';
const PoliticandoBilling = registerPlugin('PoliticandoBilling', { web: () => import('./web').then(m => new m.PoliticandoBillingWeb()) });
export * from './definitions';
export { PoliticandoBilling };
