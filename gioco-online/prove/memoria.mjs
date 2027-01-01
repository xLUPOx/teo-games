// The memory of the games, in real browsers: the list of saved games with who won, the report and the summary (on the
// screen and as files), going through a game (step by step, jumps, play, keys), from the list, from the end of a game
// and from a downloaded file, on a computer and on a phone. Nothing in the console.
//   node prove/memoria.mjs [cartella per le schermate]
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';

const foto = process.argv[2];
if (foto) mkdirSync(foto, { recursive: true });
const qui = (p) => new URL(p, import.meta.url);
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(qui('../motore/' + f), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(qui('../motore/motore.wasm')));
const controlli = [], errori = [];
const controlla = (ok, che) => { controlli.push(ok); if (!ok) console.log('NON PASSA:', che); };

// ---------------------------------------------------------------- three finished games and one half way, saved
const dir = mkdtempSync(join(tmpdir(), 'mem-'));
let stato = 7;
const caso = (n) => { stato = (Math.imul(stato, 1103515245) + 12345) >>> 0; return (stato >>> 16) % n; };
async function salvata(i, scenario, f0, f1, fino = Infinity) {
  const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario, lato: 0, contro: 'bot', nome: ['Anna', 'Bruno', 'Carla', 'Dino'][i], fazione: f0, fazioneBot: f1, livello: 1 }, 'prova' + i, 500 + i);
  let mosse = 0;
  while ((p.d.fase !== 'fine' || p.tiroAperto()) && mosse < fino) {
    if (p.d.fase === 'preparazione') { const q = p.domandaPrep; p.comando(q.chi, { t: 'prep', valore: q.opzioni[caso(q.opzioni.length)] }); continue; }
    if (p.tiroAperto()) { p.rivelaTiro(); continue; }
    const s = p.d.sospesa;
    if (s) { p.esegui(s.lato, s.mossa, { risposte: [...s.risposte, s.domanda.predefinita], visti: s.visti, loggati: s.loggati, bot: s.bot, primaVolta: false }); continue; }
    const q = p.motore.stato(2), l = q.fase === 'puntata' ? (q.lati[0].haPuntato ? 1 : 0) : q.tocca;
    p.esegui(l, p.motore.bot(l, 1).mossa, { bot: p.d.posti[l].bot });
    mosse++;
  }
  if (p.d.fase === 'fine') p.modulo(0, { nome: p.d.posti[0].nome, strategia: `tenere il centro <${i}>`, piaciuto: i === 1 ? 'i dadi' : '' });
  const d = p.dati();
  d.codici = { 0: `codice-a-${i}`, 1: `codice-b-${i}`, s: `codice-s-${i}` };
  d.inizio = new Date(Date.now() - 3600000 * (i + 1)).toISOString(); d.creata = d.inizio;
  if (d.fase === 'fine') d.fine = new Date(Date.parse(d.inizio) + (12 + i) * 60000).toISOString();
  writeFileSync(join(dir, `partita-${d.id}.json`), JSON.stringify(d));
  return d;
}
const partite = [await salvata(0, 1, 'SM', 'NEC'), await salvata(1, 3, 'ORK', 'TYR'), await salvata(2, 6, 'TAU', 'CHA')];
await salvata(3, 2, 'AM', 'AEL', 20);
controlla(partite.every((d) => d.fase === 'fine'), 'le tre partite salvate sono finite');

const S = await avvia({ porta: 0, salvataggi: dir, silenzioso: true });
const browser = await apriBrowser();
async function apri(viewport = { width: 1280, height: 800 }, url = `${S.locale}/?chiave=${S.chiave}`, opzioni = {}) {
  const c = await browser.newContext({ viewport, reducedMotion: 'reduce', acceptDownloads: true, ...opzioni });
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errori.push(e.stack || e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.text()); });
  await p.goto(url);
  return p;
}
const scatta = async (p, n) => { if (foto) { await p.waitForFunction(() => !document.documentElement.dataset.dipinge); await p.screenshot({ path: join(foto, n + '.png') }); } };
const passo = (p) => p.locator('.g-rivista-passo').textContent().then((t) => Number(t.split(' ')[0]));
const totale = (p) => p.locator('.g-rivista-passo').textContent().then((t) => Number(t.split(' ').at(-1)));
const premi = (p, x) => p.locator(`.g-rivista [data-x="${x}"]`).click();
const scaricato = async (p, fai) => { const [d] = await Promise.all([p.waitForEvent('download'), fai()]); return { nome: d.suggestedFilename(), testo: readFileSync(await d.path(), 'utf8') }; };

// ---------------------------------------------------------------- the list
const p = await apri();
await p.getByRole('button', { name: 'Partite salvate' }).click();
await p.locator('.g-salvata').first().waitFor();
const schede = await p.locator('.g-salvata').allTextContents();
controlla(schede.length === 4, `quattro partite in elenco: ${schede.length}`);
controlla(schede.filter((t) => /finita: (vince (Anna|Bruno|Carla|Bot \w+)|senza vincitore)/.test(t)).length === 3, `di ogni partita finita si dice chi ha vinto: ${schede.join(' | ')}`);
controlla(schede.filter((t) => t.includes('in corso')).length === 1, 'una è in corso');
await scatta(p, 'm-1-elenco');

// ---------------------------------------------------------------- the summary of all of them
await p.getByRole('button', { name: 'Riepilogo di tutte' }).click();
const riep = p.locator('.g-finestra-fine');
await riep.waitFor();
const testoRiep = await riep.textContent();
controlla(testoRiep.includes('4 partite salvate, 3 finite') && testoRiep.includes('Fazioni') && testoRiep.includes('tenere il centro <1>') && !/NaN|undefined/.test(testoRiep), 'il riepilogo conta e raccoglie i moduli: ' + testoRiep.slice(0, 200));
await scatta(p, 'm-2-riepilogo');
const fileRiep = await scaricato(p, () => p.getByRole('button', { name: 'Scarica il riepilogo' }).click());
controlla(/^undaunted40k-riepilogo-[\d-]+\.txt$/.test(fileRiep.nome) && fileRiep.testo.includes('IMPRESSIONI') && fileRiep.testo.includes('i dadi'), 'il riepilogo si scarica');
await p.keyboard.press('Escape');

// ---------------------------------------------------------------- the report of one game
const scheda = (nome) => p.locator('.g-salvata', { hasText: nome });
await scheda('Bruno').getByRole('button', { name: 'Rapporto' }).click();
const rapp = p.locator('.g-finestra-fine');
await rapp.locator('.g-rapporto').waitFor();
const testoRapp = await rapp.textContent();
const perse = (i) => partite[1].registro.filter((x) => x.l === i && x.t === 'persa').length;
const rigaPerse = await rapp.locator('tr', { hasText: 'Carte perse' }).first().locator('td').allTextContents();
controlla(rigaPerse[1] === String(perse(0)) && rigaPerse[2] === String(perse(1)), `il rapporto conta le carte perse come il registro: ${rigaPerse} e ${perse(0)}, ${perse(1)}`);
controlla(testoRapp.includes('Punti a fine round') && testoRapp.includes('Unità') && testoRapp.includes('tenere il centro <1>') && testoRapp.includes('13 minuti') && !/NaN|undefined/.test(testoRapp), 'il rapporto ha numeri, unità, impressioni e durata');
await scatta(p, 'm-3-rapporto');
const fileRapp = await scaricato(p, () => p.getByRole('button', { name: 'Scarica il rapporto' }).click());
controlla(/^undaunted40k-rapporto-s3-.*\.txt$/.test(fileRapp.nome) && fileRapp.testo.includes('Rapporto di sessione') && fileRapp.testo.includes('PUNTI A FINE ROUND'), 'il rapporto si scarica: ' + fileRapp.nome);
await p.keyboard.press('Escape');

// ---------------------------------------------------------------- going through a game
await scheda('Anna').getByRole('button', { name: 'Rivedi' }).click();
await p.locator('.g-rivista').waitFor();
const N = await totale(p);
controlla(await passo(p) === 1 && N > 30, `si parte dal primo passo: 1 di ${N}`);
controlla(await p.locator('.g-rivista [data-x="indietro"]').isDisabled() && await p.locator('.g-riga').isHidden(), 'all’inizio non si va indietro; la riga delle istruzioni lascia il posto alla barra');
await scatta(p, 'm-4-rivedi-inizio');
// quick clicks count each one (the guard against double clicks does not eat them)
const avanti = p.locator('.g-rivista [data-x="avanti"]');
await avanti.click({ clickCount: 3, delay: 20 });
controlla(await passo(p) === 4, `tre clic veloci, tre passi: ${await passo(p)}`);
await premi(p, 'indietro');
controlla(await passo(p) === 3, 'un passo indietro');
// the slider, the round, the ends
const tempo = async (fai) => { const t0 = Date.now(); await fai(); return Date.now() - t0; };
const t1 = await tempo(() => p.locator('.g-rivista-scorri').fill(String(Math.floor(N / 2))));
controlla(await passo(p) === Math.floor(N / 2) + 1, 'la barra porta a metà');
await scatta(p, 'm-5-rivedi-meta');
const t2 = await tempo(() => p.locator('.g-rivista-round').selectOption('3'));
const cosa = await p.locator('.g-rivista-cosa').textContent();
controlla(cosa.includes('Round 3') && await p.locator('.g-round .g-stencil').first().textContent() === 'Round 3', `si salta al round 3: ${cosa.slice(0, 60)}`);
// a round starts with both hands drawn: both are face up
const mani = await p.evaluate(() => [document.querySelectorAll('.g-mano .g-carta-mano').length, document.querySelectorAll('.g-mano-sua .g-carta-mini').length, document.querySelectorAll('.g-mano-sua .g-dorso-mini').length]);
controlla(mani[0] > 0 && mani[1] > 0 && mani[2] === 0, `si vedono tutte e due le mani: ${mani}`);
await scatta(p, 'm-5b-rivedi-round');
const t3 = await tempo(() => premi(p, 'fine'));
controlla(await passo(p) === N && (await p.locator('.g-rivista-cosa').textContent()).includes('Fine della partita') && await p.locator('.g-finestra').count() === 0, 'in fondo c’è la fine, senza finestre sopra');
controlla(await p.locator('.g-rivista [data-x="avanti"]').isDisabled(), 'in fondo non si va avanti');
await scatta(p, 'm-6-rivedi-fine');
const t4 = await tempo(() => premi(p, 'inizio'));
console.log(`tempi dei salti: ${t1} ${t2} ${t3} ${t4} ms`);
controlla(Math.max(t1, t2, t3, t4) < 600, 'i salti sono rapidi');
// play and stop
await premi(p, 'via');
await p.waitForTimeout(3600);
const dopo = await passo(p);
controlla(dopo >= 3 && dopo <= 6, `da solo va avanti: ${dopo}`);
await premi(p, 'via');
await p.waitForTimeout(1500);
controlla(await passo(p) === dopo, 'e si ferma');
// the keys
await p.locator('body').click({ position: { x: 640, y: 4 } });
await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowLeft');
controlla(await passo(p) === dopo + 1, `le frecce: ${await passo(p)} dopo ${dopo}`);
await p.keyboard.press('End');
controlla(await passo(p) === N, 'Fine va in fondo');
// quick steps leave nothing piled up over the table
await p.keyboard.press('Home');
for (let i = 0; i < 40; i++) await premi(p, 'avanti');
const sopra = await p.evaluate(() => ['.g-striscia', '.g-velo-leggero', '.g-giocata', '.g-tiro'].map((s) => document.querySelectorAll(s).length));
controlla(sopra.every((n) => n <= 1), `andando in fretta non si accavalla niente: ${sopra}`);
// dice: stepping forward to a roll shows it rolled on the table
await p.keyboard.press('Home');
let tiri = 0;
for (let i = 0; i < 400 && !tiri; i++) { await premi(p, 'avanti'); if (await p.locator('.g-tiro').count()) { await p.waitForTimeout(100); await scatta(p, 'm-7-rivedi-tiro'); tiri++; } }
controlla(tiri === 1, 'un tiro si vede sul tavolo');
await premi(p, 'avanti');
await p.waitForTimeout(1200);
// the report from inside, the rules, and out
await p.getByRole('button', { name: 'Rapporto' }).click();
await p.locator('.g-rapporto').waitFor();
controlla(await p.locator('.g-finestra-fine').getByRole('button', { name: 'Rivedi la partita' }).count() === 0, 'dalla revisione il rapporto non offre di rivederla di nuovo');
const dove = await passo(p);
await p.keyboard.press('ArrowRight');
controlla(await passo(p) === dove, 'con una finestra aperta le frecce non muovono la partita');
await p.keyboard.press('Escape');
await p.getByRole('button', { name: 'Regolamento' }).click();
await p.locator('.g-finestra-documenti').waitFor();
controlla(await p.locator('.g-finestra-documenti').count() === 1, 'il regolamento si apre');
await p.keyboard.press('Escape');
await p.locator('.g-finestra-documenti').waitFor({ state: 'detached' });
await premi(p, 'chiudi');
await p.locator('.g-salvata').first().waitFor();
controlla(await p.locator('.g-rivista').count() === 0, 'si torna all’elenco');

// ---------------------------------------------------------------- from the end of a game, and back
await scheda('Carla').getByRole('button', { name: 'Guarda la fine' }).click();
const fine = p.locator('.g-finestra-fine');
await fine.waitFor();
await fine.locator('textarea[name="osservazioni"]').fill('scritto a metà');
await fine.getByRole('button', { name: 'Rivedi la partita' }).click();
await p.locator('.g-rivista').waitFor();
await premi(p, 'avanti');
await premi(p, 'chiudi');
await fine.waitFor();
controlla(await p.locator('.g-rivista').count() === 0 && await p.locator('.g-tavolo').count() === 1, 'si torna al tavolo finito, con la sua finestra');
controlla(await fine.locator('textarea[name="osservazioni"]').inputValue() === 'scritto a metà', 'quello che si era scritto nel modulo resta');
await fine.getByRole('button', { name: 'Rapporto' }).click();
await p.locator('.g-rapporto').waitFor();
await p.keyboard.press('Escape');
await p.getByRole('button', { name: 'Risultato e modulo' }).click();
controlla(await fine.locator('textarea[name="osservazioni"]').inputValue() === 'scritto a metà', 'anche dopo il rapporto');
await fine.getByRole('button', { name: 'Salva le note' }).click();
controlla((await fine.textContent()).includes('Grazie'), 'il modulo si salva');
// the download from the end window is the file that opens again
const partita = await scaricato(p, () => fine.getByRole('link', { name: 'Scarica la partita (JSON)' }).click());
await p.close();

// ---------------------------------------------------------------- from a file, also without the key
const q = await apri({ width: 390, height: 844 }, S.locale + '/', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const campo = q.locator('.g-file input');
await campo.waitFor({ state: 'attached' });
const metti = (testo, nome = 'partita.json') => campo.setInputFiles({ name: nome, mimeType: 'application/json', buffer: Buffer.from(testo) });
const avviso = async () => { const t = q.locator('.g-toast', { hasNotText: 'Preparo' }).last(); await t.waitFor(); const x = await t.textContent(); await t.click(); return x; };
await metti('non è json');
controlla((await avviso()).includes('non si legge'), 'un file che non è una partita lo dice');
await metti(JSON.stringify({ ...JSON.parse(partita.testo), fase: 'gioco' }));
controlla((await avviso()).includes('partite finite'), 'una partita non finita non si apre');
await metti(JSON.stringify({ ...JSON.parse(partita.testo), comandi: JSON.parse(partita.testo).comandi.map((c, i) => (i === 2 ? { ...c, mossa: 'm 999' } : c)) }));
controlla((await avviso()).includes('non si può rifare'), 'un file rovinato lo dice');
await metti(partita.testo, partita.nome);
await q.locator('.g-rivista').waitFor();
controlla(await passo(q) === 1, 'dal file si rivede');
await q.locator('.g-rivista-scorri').fill('40');
await q.waitForTimeout(400);
const misure = await q.evaluate(() => {
  const r = (s) => document.querySelector(s)?.getBoundingClientRect();
  const barra = r('.g-rivista'), mappa = r('.g-mappa'), mano = r('.g-mano');
  return { largo: document.documentElement.scrollWidth, barra: [barra.left, barra.right, barra.top, barra.bottom], mappa: [mappa.width, mappa.height], mano: mano.bottom, alto: innerHeight };
});
controlla(misure.largo <= 390 && misure.barra[0] >= 0 && misure.barra[1] <= 390, `sul telefono la barra sta nello schermo: ${JSON.stringify(misure)}`);
controlla(misure.mappa[1] > 250 && misure.mano <= misure.alto + 1, `mappa e mano si vedono: ${JSON.stringify(misure)}`);
const tasti = await q.locator('.g-rivista .g-bottone').evaluateAll((l) => l.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.right)]; }));
// the round is read in full
const taglio = () => q.evaluate(() => { const s = document.querySelector('.g-rivista-round'), c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(s).font; return Math.round(s.clientWidth - c.measureText('Round 88').width); });
controlla(await taglio() > 14, `il menu dei round si legge: avanzano ${await taglio()} punti`);
controlla(tasti.every(([w, h, d]) => w >= 32 && h >= 32 && d <= 390), `tasti grandi abbastanza per un dito: ${JSON.stringify(tasti)}`);
await scatta(q, 'm-8-telefono');
await q.locator('.g-rivista [data-x="avanti"]').tap();
controlla(await passo(q) === 42, `sul telefono un tocco, un passo: ${await passo(q)}`);
await q.locator('.g-cassetto-apri').tap();
await q.locator('.g-lato').getByRole('button', { name: 'Rapporto' }).tap();
await q.locator('.g-rapporto').waitFor();
await scatta(q, 'm-9-telefono-rapporto');
controlla(await q.evaluate(() => document.documentElement.scrollWidth <= 390 && document.querySelector('.g-finestra-corpo').scrollWidth <= document.querySelector('.g-finestra-corpo').clientWidth + 1), 'il rapporto non esce di lato sul telefono');
await q.locator('.g-chiudi').tap();
await premi(q, 'chiudi');
await campo.waitFor({ state: 'attached' });
controlla(await q.locator('.g-rivista').count() === 0, 'si torna alla prima schermata');
// a small phone
await q.setViewportSize({ width: 360, height: 640 });
await metti(partita.testo);
await q.locator('.g-rivista').waitFor();
await q.locator('.g-rivista-scorri').fill('40');
await q.waitForTimeout(400);
const piccolo = await q.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { largo: document.documentElement.scrollWidth, mappa: r('.g-mappa').height, barra: r('.g-rivista').height }; });
controlla(piccolo.largo <= 360 && piccolo.mappa > 170, `telefono piccolo: ${JSON.stringify(piccolo)}`);
controlla(await taglio() > 14, `anche sul telefono piccolo: ${await taglio()}`);
await scatta(q, 'm-10-telefono-piccolo');
// the summary of all the games on the small phone: every table is seen whole, without sliding it sideways
const r = await apri({ width: 360, height: 640 }, `${S.locale}/?chiave=${S.chiave}`, { hasTouch: true, isMobile: true });
await r.getByRole('button', { name: 'Partite salvate' }).tap();
await r.getByRole('button', { name: 'Riepilogo di tutte' }).tap();
await r.locator('.g-rapporto .g-numeri').first().waitFor();
const larghe = await r.locator('.g-numeri > div').evaluateAll((l) => l.map((d) => d.scrollWidth - d.clientWidth));
controlla(larghe.length >= 3 && larghe.every((x) => x <= 1), `sul telefono piccolo le tabelle del riepilogo stanno intere: ${larghe.join(', ')}`);
await scatta(r, 'm-11-telefono-piccolo-riepilogo');
await r.context().close();

controlla(errori.filter((e) => !/Preparo|non si può rifare|partite finite/.test(e)).length === 0, `niente in console: ${errori.slice(0, 3).join(' | ')}`);
await browser.close();
await S.chiudi();
console.log(`${controlli.filter(Boolean).length}/${controlli.length} controlli di memoria`);
process.exit(controlli.every(Boolean) ? 0 : 1);
