// TESTS ONLY. The catalogue keeps CHEST_SALE_AUTHORIZED and MEGA_SALE_AUTHORIZED false, and the game has no switch, variable or hook that opens them: to try what happens once the owner has authorised a sale, the test reads the catalogue
// as if those lines said true. It must be imported BEFORE anything that imports the catalogue. Nothing on disk changes.
import { registerHooks } from 'node:module';
export function openSale(...names) {
  registerHooks({ load(url, context, next) {
    const out = next(url, context); if (!/\/src\/data\/billing-catalog\.js/.test(url)) return out;
    let text = Buffer.from(out.source).toString('utf8');
    for (const name of names) { const closed = `export const ${name} = false;`; if (!text.includes(closed)) throw new Error(`${name}: riga non trovata nel catalogo`); text = text.replace(closed, `export const ${name} = true;`); }
    return { ...out, source: text };
  } });
}
