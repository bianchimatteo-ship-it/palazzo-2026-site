const p = Capacitor.Plugins.AppodealAds;
const load = await p.loadAd({ format: 'interstitial' });
const out = await p.showAd({ format: 'interstitial' });
return { load, out };
