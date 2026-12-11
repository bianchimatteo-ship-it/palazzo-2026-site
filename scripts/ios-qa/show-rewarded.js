const p = Capacitor.Plugins.AppodealAds;
const load = await p.loadAd({ format: 'rewarded' });
const out = await p.showAd({ format: 'rewarded' });
return { load, out };
