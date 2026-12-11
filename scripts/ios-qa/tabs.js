// the bottom navigation buttons: where they are on screen and what the game says about the banner
const tabs = [...document.querySelectorAll('.mobile-tabbar .mobile-tab')].map(b => { const r = b.getBoundingClientRect(); return { label: b.innerText.trim(), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
return { hash: location.hash, hasBanner: document.documentElement.classList.contains('has-ad-banner'), bannerVar: getComputedStyle(document.documentElement).getPropertyValue('--appodeal-banner-height').trim(), tabs };
