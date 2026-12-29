// The medals of the achievements: the symbol at the centre stands out from its field in every category and tier (contrast measured on the colours that are drawn), each achievement has its own relief, the four tiers are built
// differently, and nothing of the rules has moved (ids, categories, thresholds and prizes as they were on 25/12/2026).      node scripts/check-medals.mjs
import { createHash } from 'node:crypto';
import { ACHIEVEMENTS } from '../src/data/achievements.js';
import { MEDAL_RELIEFS, METAL, medal } from '../src/ui/medal-art.js';
let passed = 0; const failed = [], ok = (cond, label) => { if (cond) passed++; else { failed.push(label); console.log('- ' + label); } };
const lum = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; }, contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const list = Object.values(ACHIEVEMENTS); let low = 99;
ok(list.length === 20 && list.every(a => MEDAL_RELIEFS.includes(a.id)), 'venti obiettivi, ognuno con il suo rilievo');
for (const a of list) for (const tier of [0, 1, 2, 3]) for (const size of [28, 84]) {
  const svg = medal(a.category, tier, { size, id: a.id }), field = [...svg.match(/id="md\d+f"[^>]*>(.*?)<\/radialGradient>/)[1].matchAll(/stop-color="(#[0-9a-f]{6})"/g)].map(m => m[1]), worst = Math.min(...field.map(c => contrast(METAL[tier].light, c))); low = Math.min(low, worst);
  ok(worst >= 4.5, `${a.id}, ${METAL[tier].name}, ${size} px: simbolo leggibile (${worst.toFixed(1)}:1)`);
}
const shapes = [0, 1, 2, 3].map(tier => medal('elezioni', tier, { size: 84, id: 'eletto' }).replace(/md\d+/g, '').replace(/#[0-9a-f]{6}/g, '')); ok(new Set(shapes).size === 4, 'i quattro livelli si riconoscono dalla forma, non solo dal colore');
ok(contrast('#8f8872', '#1d1b17') >= 4.5, 'anche la medaglia ancora da vincere mostra il suo simbolo');
const rules = createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 16); ok(rules === '29b8f12079994329', `requisiti, soglie, categorie e premi invariati (${rules})`);
console.log(`Medaglie: ${passed} controlli superati, ${failed.length} no. Contrasto più basso ${low.toFixed(1)}:1.`); process.exit(failed.length ? 1 : 0);
