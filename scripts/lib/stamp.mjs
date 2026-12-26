// The build stamp of this checkout (`?v=…`), read from index.html: a check that imports a module of the game must ask for the very instance the other modules import, or it would test a second copy.
import { readFileSync } from 'node:fs';
export const STAMP = `?v=${/main\.js\?v=([^"']+)/.exec(readFileSync(new URL('../../index.html', import.meta.url), 'utf8'))[1]}`;
