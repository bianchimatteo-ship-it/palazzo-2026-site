// The build stamp (?v=AAAAMMGG-N on the stylesheets and on every module) must move whenever a stamped file changes: the service worker serves a stamped file from its
// cache without asking the network, so a new stylesheet under an old stamp never reaches a returning player (the Homes of the alternative careers came out unstyled for that).
// Compares the working tree with the commit that set the current stamp: if anything stamped changed since then, the stamp must be new. Run before every deploy.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const stamp = readFileSync('index.html', 'utf8').match(/main\.js\?v=([^"']+)/)?.[1];
if (!stamp) throw new Error('Timbro di versione non trovato in index.html.');
const head = git('show', 'HEAD:index.html').match(/main\.js\?v=([^"']+)/)?.[1];
if (head !== stamp) { console.log(`Timbro ${stamp} nuovo rispetto al commit (${head}): gli asset modificati arrivano ai giocatori.`); process.exit(0); }
// the commit that introduced the current stamp
const since = git('log', '-1', '--format=%H', `-S?v=${stamp}`, '--', 'index.html');
const changed = git('diff', '--name-only', since, '--', 'src', 'sw.js', 'index.html').split('\n').filter(path => /\.(js|css)$/.test(path) && !path.startsWith('src/data/real/'));
if (changed.length) {
  console.error(`Il timbro ${stamp} è fermo dal commit ${since.slice(0, 8)}, ma ${changed.length} file timbrati sono cambiati (${changed.slice(0, 6).join(', ')}${changed.length > 6 ? '…' : ''}).\nEsegui npm run version:build prima del deploy: il service worker servirebbe le copie vecchie.`);
  process.exit(1);
}
console.log(`Timbro ${stamp}: nessun file timbrato cambiato da quando è stato applicato.`);
