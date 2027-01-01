// The version that runs in the browser alone (the artifact): built into a folder, served as plain files under rules as
// strict as an artifact's (nothing from outside), and played to the end against the bot. Reload, saved games, the two
// downloads (and the replay of the record), and what happens when the page cannot save files.
//   node prove/artifact.mjs [cartella per le schermate]
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdtempSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Partita } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo } from '../strumenti/pilota.mjs';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const foto = process.argv[2];
if (foto) mkdirSync(foto, { recursive: true });
const dir = join(mkdtempSync(join(tmpdir(), 'art-')), 'sito');
execFileSync('node', [join(RADICE, 'strumenti', 'fai_artifact.mjs'), dir], { stdio: 'pipe' });
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const REGOLE = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'";
const mancanti = [];
const sito = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname, f = join(dir, p === '/pagina/' ? 'index.html' : p.replace(/^\/pagina\//, ''));
  if (!p.startsWith('/pagina/') || !existsSync(f)) { mancanti.push(p); res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TIPI[extname(f)] ?? 'application/octet-stream', 'content-security-policy': REGOLE + (req.url.includes('senza-filo') ? "; worker-src 'none'" : '') });
  res.end(readFileSync(f));
});
await new Promise((ok) => sito.listen(0, ok));
// in a folder, as an artifact's files are: an absolute path would be a miss
const URL_PAGINA = `http://localhost:${sito.address().port}/pagina/`;

const browser = await apriBrowser();
const errori = [], controlli = [];
const controlla = (ok, che) => { controlli.push(ok); if (!ok) console.log('NON PASSA:', che); };
async function apri({ salvataggio }) {
  const contesto = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  // the artifact's "save this file" prompt, when asked for: it keeps what it is given
  if (salvataggio) await contesto.addInitScript(() => { window.__salvati = []; window.claude = { use: async (n) => (n === 'downloads' ? { save: async (x) => { window.__salvati.push(x); return { status: 'saved' }; } } : null) }; });
  const p = await contesto.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errori.push(e.stack));
  p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  await p.goto(URL_PAGINA);
  return p;
}
const vista = (p) => p.evaluate(() => window.g.vista());
const scatta = async (p, n) => { if (foto) await p.screenshot({ path: join(foto, n + '.png') }); };
const prepara = async (p) => { for (let i = 0; i < 12; i++) { await p.waitForTimeout(300); if (await p.locator('.g-tavolo').count()) return; const k = p.locator('.g-carta-scelta, .g-scelta-caselle button'); if (await k.count()) await k.first().click(); } };
let n = 0;
const gioca = async (p, quando, secondi = 40) => { const t0 = Date.now(); while (Date.now() - t0 < secondi * 1000) { if (await quando()) return true; if (await passo(p, 5_000_000 + n)) n++; await p.waitForTimeout(25); } return false; };

const p = await apri({ salvataggio: true });
await p.getByRole('button', { name: 'Nuova partita' }).click();
controlla(await p.getByRole('button', { name: 'Un amico' }).count() === 0, 'si può solo contro il bot');
await p.locator('.g-voce-scenario', { has: p.locator('.g-numero:text-is("2")') }).click();
await scatta(p, 'a-1-crea');
await p.getByRole('button', { name: 'Crea la partita' }).click();
await prepara(p);
await p.locator('.g-tavolo').waitFor();
await p.selectOption('.g-velocita select', 'subito');
// a few moves, then reload at a moment when it is the player's turn: the game is still there, identical
await gioca(p, async () => n > 25 && !!(await vista(p))?.opzioni);
await p.waitForTimeout(200);
controlla(p.workers().length === 1, 'il bot pensa in un secondo filo');
const prima = JSON.stringify((await vista(p)).stato);
await p.reload();
await p.locator('.g-tavolo').waitFor();
await p.waitForTimeout(300);
const dopoRicarica = (await vista(p)).stato;
const primaDiversa = (x, y, dove) => {
  if (JSON.stringify(x) === JSON.stringify(y)) return '';
  if (x && y && typeof x === 'object' && typeof y === 'object') for (const c of new Set([...Object.keys(x), ...Object.keys(y)])) { const d = primaDiversa(x[c], y[c], `${dove}.${c}`); if (d) return d; }
  return `${dove}: ${JSON.stringify(x)?.slice(0, 80)} → ${JSON.stringify(y)?.slice(0, 80)}`;
};
const differenza = primaDiversa(JSON.parse(prima), dopoRicarica, 'stato');
controlla(!differenza, 'ricaricando la pagina la partita è la stessa ' + differenza);
await scatta(p, 'a-2-tavolo');
controlla(await gioca(p, async () => await p.locator('.g-finestra-fine').count() > 0), 'la partita arriva in fondo');
const fine = await vista(p);
await scatta(p, 'a-3-fine');
await p.locator('.g-finestra-fine').getByRole('link', { name: 'Scarica la partita (JSON)' }).click();
await p.locator('.g-finestra-fine').getByRole('link', { name: 'Scarica il racconto' }).click();
await p.waitForTimeout(300);
const salvati = await p.evaluate(() => window.__salvati);
controlla(salvati.length === 2 && salvati[0].filename.endsWith('.json') && salvati[1].filename.endsWith('.txt') && salvati[1].data.length > 200, 'alla fine si scaricano la partita e il racconto');
if (salvati[0]) {
  const d = JSON.parse(salvati[0].data);
  const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(join(RADICE, 'motore', f), 'utf8')).join('\n');
  const rigiocata = new Partita(await caricaMotore(readFileSync(join(RADICE, 'motore', 'motore.wasm'))), mazzi, d);
  controlla(JSON.stringify(rigiocata.vista(d.ospite).stato) === JSON.stringify(fine.stato), 'la partita scaricata, rigiocata qui, finisce uguale');
}
// going through the finished game, and its report, here too (the same engine, no program behind)
await p.locator('.g-finestra-fine').getByRole('button', { name: 'Rivedi la partita' }).click();
await p.locator('.g-rivista').waitFor();
for (let i = 0; i < 5; i++) await p.locator('.g-rivista [data-x="avanti"]').click();
controlla((await p.locator('.g-rivista-passo').textContent()).startsWith('6 di '), 'si rivede passo per passo');
await p.locator('.g-rivista [data-x="fine"]').click();
controlla((await p.locator('.g-rivista-cosa').textContent()).includes('Fine della partita'), 'e fino in fondo');
await scatta(p, 'a-3b-rivedi');
await p.getByRole('button', { name: 'Rapporto' }).click();
await p.locator('.g-rapporto').waitFor();
await p.getByRole('button', { name: 'Scarica il rapporto' }).click();
await p.waitForTimeout(300);
const rapporto = (await p.evaluate(() => window.__salvati)).at(-1);
controlla(/rapporto.*\.txt$/.test(rapporto.filename) && rapporto.data.includes('Rapporto di sessione'), 'il rapporto si scarica: ' + rapporto.filename);
await p.keyboard.press('Escape');
await p.locator('.g-rivista [data-x="chiudi"]').click();
await p.locator('.g-finestra-fine').waitFor();
// the list of saved games, and a game left half way
await p.reload();
await p.locator('.g-tavolo').waitFor();
await p.locator('.g-finestra .g-chiudi').last().click().catch(() => {});
await p.getByRole('button', { name: 'Esci' }).click();
await p.locator('.g-finestra').getByRole('button', { name: /ed esci|^Esci$/ }).last().click();
await p.getByRole('button', { name: 'Nuova partita' }).click();
await p.getByRole('button', { name: 'Crea la partita' }).click();
await prepara(p);
await p.getByRole('button', { name: 'Esci' }).click();
await p.locator('.g-finestra').getByRole('button', { name: 'Salva ed esci' }).click();
await p.getByRole('button', { name: 'Partite salvate' }).click();
await p.locator('.g-salvata').nth(1).waitFor();
const voci = await p.locator('.g-salvata').allInnerTexts();
controlla(voci.length === 2 && voci[0].includes('in corso') && voci[1].includes('finita') && !voci.join().includes('Link'), 'partite salvate: quella a metà e quella finita, senza link da mandare');
await scatta(p, 'a-4-salvate');
controlla(await p.locator('.g-salvata', { hasText: 'finita' }).getByRole('button', { name: 'Rivedi' }).count() === 1, 'la partita finita si può rivedere dall’elenco');
await p.getByRole('button', { name: 'Riepilogo di tutte' }).click();
await p.locator('.g-rapporto').waitFor();
controlla((await p.locator('.g-rapporto').textContent()).includes('2 partite salvate, 1 finita'), 'il riepilogo le conta');
await p.keyboard.press('Escape');
await p.locator('.g-salvata').first().getByRole('button', { name: 'Riprendi' }).click();
await p.locator('.g-tavolo').waitFor();
await p.getByRole('button', { name: 'Regolamento' }).click();
await p.locator('.g-finestra .g-scheda').first().waitFor();
controlla(await p.locator('.g-finestra .g-scheda').count() === 4, 'i documenti si aprono');
await p.context().close();

// where the page cannot save a file (opened outside claude.ai): the text is shown, to copy
const q = await apri({ salvataggio: false });
await q.getByRole('button', { name: 'Nuova partita' }).click();
await q.getByRole('button', { name: 'Crea la partita' }).click();
await prepara(q);
await q.selectOption('.g-velocita select', 'subito');
controlla(await gioca(q, async () => await q.locator('.g-finestra-fine').count() > 0), 'seconda partita in fondo');
await q.locator('.g-finestra-fine').getByRole('link', { name: 'Scarica il racconto' }).click();
const testo = await q.locator('.g-finestra textarea[readonly]').last().inputValue();
controlla(testo.includes('Scenario'), 'senza salvataggio dei file il racconto si copia');
await scatta(q, 'a-5-copia');
await q.context().close();

// where a page may not start a second thread the bot thinks in the page, and the game goes on
const contesto = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
const s = await contesto.newPage();
s.setDefaultTimeout(8000);
s.on('pageerror', (e) => errori.push(e.stack));
s.on('console', (m) => { if (m.type() === 'error' && !/worker/i.test(m.text())) errori.push(m.text()); });
await s.goto(URL_PAGINA + '?senza-filo');
await s.getByRole('button', { name: 'Nuova partita' }).click();
await s.getByRole('button', { name: 'Crea la partita' }).click();
await prepara(s);
await s.selectOption('.g-velocita select', 'subito');
const da = n;
controlla(await gioca(s, async () => n > da + 30, 60), 'senza secondo filo il bot gioca lo stesso');
controlla(s.workers().length === 0, 'e davvero senza secondo filo');
await contesto.close();

// the same game in two tabs of one browser: they stay in step, and the one left behind cannot rewrite the other
const r = await apri({ salvataggio: true });
await r.getByRole('button', { name: 'Nuova partita' }).click();
await r.getByRole('button', { name: 'Crea la partita' }).click();
await prepara(r);
await r.selectOption('.g-velocita select', 'subito');
await gioca(r, async () => !!(await vista(r))?.opzioni);
const r2 = await r.context().newPage();
r2.setDefaultTimeout(8000);
r2.on('pageerror', (e) => errori.push(e.stack));
r2.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
await r2.goto(URL_PAGINA);
await r2.getByRole('button', { name: 'Riprendi l’ultima partita' }).click();
await r2.locator('.g-tavolo').waitFor();
const stesso = async () => { for (let i = 0; i < 40; i++) { const [x, y] = [await vista(r), await vista(r2)]; if (JSON.stringify(x.stato) === JSON.stringify(y.stato) && x.passo === y.passo) return true; await r.waitForTimeout(150); } return false; };
controlla(await stesso(), 'due schede: la seconda vede la stessa partita');
const daQui = (await vista(r2)).passo;
controlla(await gioca(r2, async () => (await vista(r2)).passo > daQui + 12 || await r2.locator('.g-finestra-fine').count() > 0), 'due schede: si gioca dalla seconda');
await r2.waitForTimeout(800);
controlla(await stesso(), 'due schede: la prima la segue');
const poi = (await vista(r)).passo;
controlla(await gioca(r, async () => (await vista(r)).passo > poi + 6 || await r.locator('.g-finestra-fine').count() > 0), 'due schede: si torna a giocare dalla prima');
await r.waitForTimeout(800);
controlla(await stesso(), 'due schede: la seconda la segue');
await r.context().close();

controlla(mancanti.filter((x) => x !== '/favicon.ico').length === 0, 'nessun file mancante: ' + mancanti.join(' '));
controlla(errori.length === 0, 'nessun errore');
if (errori.length) console.log(errori.slice(0, 8).join('\n'));
const ok = controlli.filter(Boolean).length;
console.log(`${ok}/${controlli.length} controlli passati`);
await browser.close();
sito.close();
process.exit(ok === controlli.length ? 0 : 1);
