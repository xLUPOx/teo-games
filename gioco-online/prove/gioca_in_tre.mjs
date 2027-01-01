// A whole game in three real browser windows: the player who creates it, the friend with the invite link, a spectator.
// The two players click only what their screen offers. Checks: nobody sees the other hand, the spectator sees both,
// a reload brings the player back, the game ends for everybody, the form is saved and the download replays.
//   node prove/gioca_in_tre.mjs [scenario] [seme] [cartella per le schermate]     (one scenario takes under a minute)
import { mkdtempSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo, avviso } from '../strumenti/pilota.mjs';

// the game's dice and the players' choices both come from `seme`: the same command plays the same game
const scenario = Number(process.argv[2] || 1), seme = Number(process.argv[3] || { 1: 7, 2: 3, 4: 7 }[scenario] || 7), foto = process.argv[4];
if (foto) mkdirSync(foto, { recursive: true });
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('../motore/' + f, import.meta.url), 'utf8')).join('\n');
const errori = [], controlli = [];
const controlla = (ok, che) => { controlli.push([ok, che]); if (!ok) console.log('NON PASSA:', che); };
const S = await avvia({ porta: 0, salvataggi: mkdtempSync(join(tmpdir(), 'tre-')), silenzioso: true, seme });
const browser = await apriBrowser();

async function finestra(nome, url, misura) {
  const contesto = await browser.newContext({ viewport: misura, reducedMotion: 'reduce', acceptDownloads: true });
  const p = await contesto.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errori.push(`${nome}: ${e.stack}`));
  p.on('console', (m) => { if (m.type() === 'error') errori.push(`${nome}: ${m.text()}`); });
  await p.goto(url);
  return p;
}
const scatta = async (p, n) => { if (foto) await p.screenshot({ path: join(foto, `s${scenario}-${n}.png`) }); };

const tappa = (t) => { if (process.env.TAPPE) console.log(((Date.now() - t0) / 1000).toFixed(1), t); };
const t0 = Date.now();
const uno = await finestra('uno', `${S.locale}/?chiave=${S.chiave}`, { width: 1280, height: 800 });
await uno.getByRole('button', { name: 'Nuova partita' }).click();
await uno.locator('.g-voce-scenario', { has: uno.locator(`.g-numero:text-is("${scenario}")`) }).click();
await uno.getByRole('button', { name: 'Un amico' }).click();
await uno.getByLabel('Il tuo nome').fill('Matteo');
await uno.getByRole('button', { name: 'Crea la partita' }).click();
await uno.locator('.g-inviti input').first().waitFor();
tappa('partita creata');
const [linkAmico, linkGuarda] = await uno.locator('.g-inviti input').evaluateAll((e) => e.map((x) => x.value));

async function entra(nome, link, chi, misura) {
  const p = await finestra(nome, link.replace(/^https?:\/\/[^/]+/, S.locale), misura);
  await p.locator('#g-nome').fill(chi);
  await p.getByRole('button', { name: 'Entra' }).click();
  return p;
}
const due = await entra('due', linkAmico, 'Amico', { width: 390, height: 844 });
await due.locator('.g-attesa').waitFor();
const terzo = await entra('spettatore', linkGuarda, 'Guardone', { width: 1280, height: 800 });
await terzo.locator('.g-attesa').waitFor();
tappa('entrati');
await scatta(uno, '1-attesa');
for (const [p, fazione] of [[uno, 'Space Marines'], [due, 'Necrons']]) {
  await p.locator('.g-posto .g-scelta-b', { hasText: fazione }).click();
  await p.getByRole('button', { name: 'Sono pronto' }).click();
}
for (let i = 0; i < 12; i++) {
  await uno.waitForTimeout(300);
  if (await uno.locator('.g-tavolo').count() && await due.locator('.g-tavolo').count()) break;
  for (const p of [uno, due]) { const k = p.locator('.g-preparazione .g-carta-scelta, .g-preparazione .g-scelta-caselle button'); if (await k.count()) await k.first().click(); }
}
await terzo.locator('.g-tavolo').waitFor();
tappa('al tavolo');

const vista = (p) => p.evaluate(() => window.g.vista());
// what is drawn face up in the opponent's and own hand of each window
const carteViste = (p) => p.evaluate(() => ({ sua: document.querySelectorAll('.g-avversario .g-card, .g-avversario .card').length, mie: document.querySelectorAll('.g-mano .g-carta-mano, .g-mano .card').length }));
const suoi = [0, 0];
let clic = 0, fermo = 0, ultimo = '', spiate = 0, spettatoreVede = 0, ricaricato = false;
const fatti = new Map(), avvisi = new Map(), mancati = [];
const inizio = Date.now();
while (Date.now() - inizio < 280_000) {
  if (await uno.locator('.g-finestra-fine').count() && await due.locator('.g-finestra-fine').count()) break;
  for (const [i, p] of [uno, due].entries()) {
    const prima = await avviso(p);
    const fatto = await passo(p, (seme * 100 + i) * 100003 + suoi[i], mancati);
    if (!fatto) continue;
    suoi[i]++; clic++; fatti.set(fatto, (fatti.get(fatto) || 0) + 1);
    await p.waitForTimeout(15);
    const a = await avviso(p);
    if (a && a !== prima && process.env.TAPPE) console.log('rifiuto:', a, '←', await p.evaluate(() => window.__ultima));
    if (a && a !== prima) avvisi.set(`${a} [dopo: ${fatto}]`, (avvisi.get(`${a} [dopo: ${fatto}]`) || 0) + 1);
  }
  await passo(terzo, 0);      // the spectator only closes what would make its window lag: a reveal, a dice result
  if (process.env.TAPPE && clic % 25 < 2) tappa(`clic ${clic} round ${(await uno.evaluate(() => window.g.vista()?.stato?.round))}`);
  if (clic && clic % 20 < 2) {
    for (const [i, p] of [uno, due].entries()) {
      const v = await vista(p);
      // the data of the window: the other hand and both decks are never there
      if (v?.stato && (v.stato.lati[1 - i].mano !== null || v.stato.lati[0].mazzo !== (i === 0 ? v.stato.lati[0].mazzo : null) || v.stato.lati[1 - i].mazzo !== null)) spiate++;
      if ((await carteViste(p)).sua) spiate++;
    }
    const v3 = await vista(terzo);
    if (v3?.stato && v3.stato.lati[0].mano && v3.stato.lati[1].mano) spettatoreVede++;
  }
  if (!ricaricato && clic > 45) {
    ricaricato = true;
    await due.reload();
    await due.locator('.g-tavolo').waitFor({ timeout: 10_000 }).catch(() => {});
    controlla(await due.locator('.g-tavolo').count() === 1 && (await vista(due))?.ruolo === 1, 'chi ricarica la pagina torna al suo posto');
  }
  if (clic === 30 || clic === 31) { await scatta(uno, '2-uno'); await scatta(due, '3-due'); await scatta(terzo, '4-spettatore'); }
  const ora = `${(await vista(uno))?.seq}`;
  if (ora === ultimo) fermo++; else { fermo = 0; ultimo = ora; }
  if (fermo > 150) { controlla(false, 'la partita va avanti (bloccata)'); for (const [n, p] of [['uno', uno], ['due', due]]) { console.log(n, await p.evaluate(() => { const v = window.g.vista(); return JSON.stringify({ f: v.stato.fase, tocca: v.stato.tocca, dom: v.domanda, tiro: v.tiro, puntata: v.stato.lati.map((l) => l.haPuntato), riga: document.querySelector('.g-riga p')?.textContent }); })); await p.screenshot({ path: `/tmp/bloccato-${n}.png` }); } break; }
  await uno.waitForTimeout(15);
}
tappa('fine del ciclo');
if (mancati.length) console.log('non presi:', JSON.stringify([...new Set(mancati)].slice(0, 8)));
const [v1, v2, v3] = [await vista(uno), await vista(due), await vista(terzo)];
controlla(v1.fase === 'fine' && v2.fase === 'fine' && v3.fase === 'fine', 'la partita finisce per tutti e tre');
controlla(v1.stato.vincitore === v2.stato.vincitore && v1.stato.vincitore === v3.stato.vincitore, 'stesso vincitore per tutti');
controlla(spiate === 0, 'nessuna finestra di un giocatore riceve o mostra la mano dell’altro');
controlla(spettatoreVede > 0, 'lo spettatore riceve le due mani');
await scatta(uno, '5-fine');
await terzo.locator('.g-finestra-fine').waitFor({ timeout: 5000 }).catch(() => {});
await scatta(terzo, '6-fine-spettatore');

// the form at the end, and the files
await uno.locator('.g-finestra-fine textarea[name="osservazioni"]').fill('Prova: tutto liscio.');
await uno.locator('.g-finestra-fine').getByRole('button', { name: 'Salva le note' }).click();
await uno.waitForTimeout(500);
const codice = v1.id;
const scaricata = await uno.evaluate(async () => { const a = [...document.querySelectorAll('.g-finestra-fine a[href^="/scarica"]')].map((x) => x.getAttribute('href')); const out = []; for (const u of a) { const x = await fetch(u); out.push({ u, ok: x.ok, testo: await x.text() }); } return out; });
let json = null;
for (const f of scaricata) if (f.ok && f.testo.startsWith('{')) json = JSON.parse(f.testo);
controlla(!!json?.comandi?.length, 'alla fine si scarica la partita in JSON');
if (json) {
  const rigiocata = new Partita(await caricaMotore(readFileSync(new URL('../motore/motore.wasm', import.meta.url))), mazzi, json);
  controlla(JSON.stringify(rigiocata.motore.stato(2)) === JSON.stringify(v3.stato), 'la partita scaricata, rigiocata, finisce uguale');
}
controlla(scaricata.some((f) => f.ok && !f.testo.startsWith('{') && f.testo.length > 200), 'alla fine si scarica il racconto');
controlla(JSON.stringify(json?.moduli ?? '').includes('Prova: tutto liscio.'), 'le risposte del modulo restano con la partita');

console.log(JSON.stringify({ scenario, clic, secondi: Math.round((Date.now() - inizio) / 1000), round: v1.stato.round, vincitore: v1.stato.vincitore, motivo: v1.stato.motivo, punti: v1.stato.lati.map((l) => l.punti), fatti: Object.fromEntries(fatti) }));
if (avvisi.size) console.log('clic rifiutati con spiegazione:', JSON.stringify(Object.fromEntries(avvisi)));
if (mancati.length) console.log(`clic non presi: ${mancati.length}`, JSON.stringify([...new Set(mancati)].slice(0, 6), null, 1));
controlla(mancati.length < 3, 'quello che è offerto si lascia cliccare');
controlla(errori.length === 0, 'nessun errore nelle tre finestre');
if (errori.length) console.log(errori.slice(0, 10).join('\n'));
const falliti = controlli.filter(([ok]) => !ok).length;
console.log(`${controlli.length - falliti}/${controlli.length} controlli passati`);
await browser.close();
await S.chiudi();
process.exit(falliti ? 1 : 0);
