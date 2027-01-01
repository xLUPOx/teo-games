// Makes the zip to download: the game, the pieces it needs to run and the start files; nothing else (no saved games,
// no test tools, and not the tunnel program, which is fetched on the player's computer for its own system).
//   node strumenti/fai_zip.mjs [file.zip]
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, statSync, existsSync, chmodSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const esce = resolve(process.argv[2] || join(tmpdir(), 'undaunted40k.zip'));
const lavoro = mkdtempSync(join(tmpdir(), 'zip-'));
const dentro = join(lavoro, 'undaunted40k');
const copia = (da, filtro) => { const a = join(dentro, da); mkdirSync(dirname(a), { recursive: true }); cpSync(join(RADICE, da), a, { recursive: true, filter: filtro }); };

for (const f of ['motore/motore.mjs', 'motore/motore.wasm', 'motore/mazzi_approvati.txt', 'motore/correzioni_dalle_carte.txt']) copia(f);
for (const f of ['server/server.mjs', 'server/partite.mjs', 'server/racconto.mjs', 'server/rivista.mjs', 'server/tunnel.mjs']) copia(f);
copia('pagina');
for (const f of ['LEGGIMI.txt', 'avvia.bat', 'avvia.sh', 'avvia.command']) copia(f);
for (const f of ['avvia.sh', 'avvia.command']) chmodSync(join(dentro, f), 0o755);
copia('node_modules/ws');
copia('node_modules/cloudflared', (f) => !/node_modules[\\/]cloudflared[\\/]bin([\\/]|$)/.test(f));
// only the font files the style asks for, with their licences
const usati = [...readFileSync(join(RADICE, 'pagina', 'font.css'), 'utf8').matchAll(/url\(\/font\/([^)]+)\)/g)].map((m) => m[1]);
for (const f of usati) copia('node_modules/@fontsource/' + f);
for (const pacco of new Set(usati.map((f) => f.split('/')[0]))) if (existsSync(join(RADICE, 'node_modules', '@fontsource', pacco, 'LICENSE'))) copia(`node_modules/@fontsource/${pacco}/LICENSE`);
const pacchetto = JSON.parse(readFileSync(join(RADICE, 'package.json'), 'utf8'));
delete pacchetto.devDependencies;
writeFileSync(join(dentro, 'package.json'), JSON.stringify(pacchetto, null, 2) + '\n');

rmSync(esce, { force: true });
execFileSync('zip', ['-rqX', esce, 'undaunted40k'], { cwd: lavoro });
rmSync(lavoro, { recursive: true, force: true });
console.log(`${esce}  ${(statSync(esce).size / 1024).toFixed(0)} KB`);
