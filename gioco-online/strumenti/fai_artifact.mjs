// The version to open in a browser with nothing to install: the same page, with the server's work done inside it
// (artifact/rete-locale.js takes the place of rete.js). Only the game against the bot. Nothing is bundled: the folder
// holds the same files as the game, with .mjs renamed to .js and the fonts beside them.
//   node strumenti/fai_artifact.mjs [cartella]
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join, resolve, relative } from 'node:path';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const esce = resolve(process.argv[2] || join(tmpdir(), 'undaunted40k-artifact'));
rmSync(esce, { recursive: true, force: true });
mkdirSync(join(esce, 'font'), { recursive: true });
const copia = (da, a) => cpSync(join(RADICE, da), join(esce, a));
const leggi = (f) => readFileSync(join(RADICE, f), 'utf8');
const scrivi = (f, testo) => writeFileSync(join(esce, f), testo);
const cambia = (testo, da, a, dove) => { if (!testo.includes(da)) throw new Error(`in ${dove} manca «${da}»`); return testo.replace(da, a); };

// the page, without the server's line and the /stile page
cpSync(join(RADICE, 'pagina'), esce, { recursive: true, filter: (f) => !/[\\/](rete\.js|stile\.html|stile\.js|font\.css|index\.html)$/.test(f) });
copia('artifact/rete-locale.js', 'rete.js');
copia('artifact/bot-lavoratore.js', 'bot-lavoratore.js');
// the engine and the game, as in the server
copia('motore/motore.mjs', 'motore.js');
for (const f of ['motore.wasm', 'mazzi_approvati.txt', 'correzioni_dalle_carte.txt']) copia('motore/' + f, f);
scrivi('partite.js', leggi('server/partite.mjs'));
scrivi('racconto.js', cambia(leggi('server/racconto.mjs'), "'./partite.mjs'", "'./partite.js'", 'racconto.mjs'));
scrivi('rivista.js', cambia(leggi('server/rivista.mjs'), "'./partite.mjs'", "'./partite.js'", 'rivista.mjs'));
// going through a finished game: the same modules, found beside the page
let memoria = leggi('pagina/memoria.js');
memoria = cambia(memoria, "'/comune/rivista.mjs'", "'./rivista.js'", 'memoria.js');
memoria = cambia(memoria, "'/motore/motore.mjs'", "'./motore.js'", 'memoria.js');
memoria = cambia(memoria, "new URL('/motore/' + f, import.meta.url)", "new URL('./' + f, import.meta.url)", 'memoria.js');
scrivi('memoria.js', memoria);
// the fonts, beside the page
const css = leggi('pagina/font.css').replace(/url\(\/font\/([^)]+)\)/g, (_, f) => { const nome = f.split('/').at(-1); copia('node_modules/@fontsource/' + f, 'font/' + nome); return `url(font/${nome})`; });
scrivi('font.css', css);
let pagina = leggi('pagina/index.html');
pagina = cambia(pagina, '<title>Undaunted 40K</title>', '<title>Undaunted 40K</title>\n<meta name="claude:search" content="Prototipo non ufficiale di un gioco da tavolo di carte e mappa a caselle, contro un bot: si sceglie scenario e fazione, si giocano le carte per muovere le pedine e si tirano dadi a dieci facce. In italiano, stile Undaunted con fazioni Warhammer 40,000.">', 'index.html');
scrivi('index.html', pagina);

// nothing may point outside the folder
const tutti = (d) => readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? tutti(join(d, x.name)) : [join(d, x.name)]));
const fuori = tutti(esce).filter((f) => /\.(js|css|html)$/.test(f)).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/(?:from |import\(|fetch\(|url\(|(?:src|href)=)['"]?\/(?!\/)[\w-]/g)].map((m) => `${relative(esce, f)}: ${m[0]}`));
const elenco = tutti(esce).map((f) => relative(esce, f)).sort();
console.log(`${esce}: ${elenco.length} file, ${(tutti(esce).reduce((n, f) => n + statSync(f).size, 0) / 1024).toFixed(0)} KB`);
console.log(elenco.join(' '));
if (fuori.length) { console.log('percorsi assoluti:', fuori.join(' | ')); process.exit(1); }
