// Giro 5: online that does not break. Real games in real browsers, with the program as the host runs it and a line that
// can be broken on purpose. After each accident the game must go on from the same point.
//   node prove/rotture.mjs [parte ...]     parts: linea muta scheda due lenta doppio riavvio bot senzaws
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo } from '../strumenti/pilota.mjs';
import { filo } from '../strumenti/filo.mjs';
import { Partita } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';

const chieste = process.argv.slice(2);
const parte = (n) => !chieste.length || chieste.includes(n);
const controlli = [], errori = [];
const controlla = (ok, che) => { controlli.push([!!ok, che]); console.log(ok ? '  passa    ' : '  NON PASSA', che); };
const COMANDI = ['mossa', 'scelta', 'punta', 'tira', 'fato', 'fine-turno', 'annulla', 'prep'];
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('../motore/' + f, import.meta.url), 'utf8')).join('\n');

const browser = await apriBrowser();

// ---------------------------------------------------------------- the program, as the host runs it
const portaLibera = () => new Promise((ok) => { const s = createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
// also a test that stops half way must not leave its programs running
const accesi = new Set();
process.on('exit', () => { for (const f of accesi) f.kill('SIGKILL'); });
async function programma(dir, porta) {
  const figlio = spawn(process.execPath, [new URL('../server/server.mjs', import.meta.url).pathname, '--porta', String(porta), '--salvataggi', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
  accesi.add(figlio);
  figlio.once('exit', () => accesi.delete(figlio));
  let detto = '';
  figlio.stdout.on('data', (d) => (detto += d));
  figlio.stderr.on('data', (d) => { detto += d; errori.push('programma: ' + d); });
  for (let i = 0; i < 200 && !/acceso/.test(detto); i++) await new Promise((ok) => setTimeout(ok, 50));
  if (!/acceso/.test(detto)) throw new Error('il programma non parte: ' + detto);
  const uccidi = () => new Promise((ok) => { if (figlio.exitCode !== null || figlio.signalCode) return ok(); figlio.once('exit', ok); figlio.kill('SIGKILL'); });
  return { chiave: readFileSync(join(dir, 'chiave-ospite.txt'), 'utf8').trim(), uccidi };
}

// ---------------------------------------------------------------- windows
async function contesto(misura = { width: 1280, height: 800 }) {
  const c = await browser.newContext({ viewport: misura, reducedMotion: 'reduce' });
  // what each window sends, to see that a double click never asks for two things
  await c.addInitScript((comandi) => {
    window.mandati = [];
    const segna = (d) => { try { const m = JSON.parse(d); if (comandi.includes(m.t)) window.mandati.push(m.t); } catch { /* not ours */ } };
    const s = WebSocket.prototype.send;
    WebSocket.prototype.send = function (d) { segna(d); return s.call(this, d); };
    const f = window.fetch;
    window.fetch = (u, o) => { if (String(u).includes('/api/invia')) segna(o.body); return f(u, o); };
  }, COMANDI);
  return c;
}
async function finestra(c, nome, url) {
  const p = await c.newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror', (e) => errori.push(`${nome}: ${e.stack}`));
  await p.goto(url);
  return p;
}
const vista = (p) => p.evaluate(() => window.g?.vista() ?? null);
// what must be the same after an accident: the table, the question asked, the roll waiting, the record, the moves offered
const punto = (p) => p.evaluate(() => { const v = window.g.vista(); return v && JSON.stringify([v.fase, v.stato, v.domanda, v.tiro, v.dadoCoperto, v.opzioni, v.registro]); });
const aspetta = async (cond, ms = 10000) => { const fine = Date.now() + ms; for (;;) { try { if (await cond()) return true; } catch { /* the page is changing */ } if (Date.now() > fine) return false; await new Promise((ok) => setTimeout(ok, 100)); } };
const uguale = (p, prima, ms) => aspetta(async () => (await punto(p)) === prima, ms);
const linea = (p) => p.locator('.g-linea').count();
const persa = (p, ms) => aspetta(async () => (await linea(p)) === 1, ms);
const tornata = (p, ms) => aspetta(async () => (await linea(p)) === 0, ms);
const avvisi = (p) => p.evaluate(() => [...document.querySelectorAll('.g-riga.g-avviso p, .g-toast')].map((e) => e.textContent).join(' | '));

const salvata = (dir) => JSON.parse(readFileSync(join(dir, readdirSync(dir).find((f) => /^partita-[\w-]+\.json$/.test(f))), 'utf8'));
const mosse = (dir) => salvata(dir).comandi.length;

// ---------------------------------------------------------------- a game
async function nuova({ contro = 'amico', prepara = true, doppio = false, senzaWs = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'rotture-'));
  const porta = await portaLibera();
  const t = { dir, porta, prog: await programma(dir, porta), fa: await filo(porta), fb: await filo(porta) };
  t.fb.senzaWs(senzaWs);
  t.ca = await contesto(); t.cb = await contesto({ width: 390, height: 844 });
  const clic = (loc) => (doppio ? loc.dblclick() : loc.click());
  t.urlOspite = `${t.fa.url}/?chiave=${t.prog.chiave}`;
  t.a = await finestra(t.ca, 'uno', t.urlOspite);
  await clic(t.a.getByRole('button', { name: 'Nuova partita' }));
  await t.a.locator('.g-voce-scenario').first().click();
  await t.a.getByRole('button', { name: contro === 'bot' ? 'Il bot' : 'Un amico' }).click();
  await t.a.getByLabel('Il tuo nome').fill('Matteo');
  await clic(t.a.getByRole('button', { name: 'Crea la partita' }));
  if (contro === 'bot') { t.giocatori = [t.a]; }
  else {
    await t.a.locator('.g-inviti input').first().waitFor();
    const link = await t.a.locator('.g-inviti input').first().inputValue();
    t.urlAmico = link.replace(/^https?:\/\/[^/]+/, t.fb.url);
    t.b = await finestra(t.cb, 'due', t.urlAmico);
    await t.b.locator('#g-nome').fill('Amico');
    await clic(t.b.getByRole('button', { name: 'Entra' }));
    await t.b.locator('.g-attesa').waitFor();
    t.giocatori = [t.a, t.b];
  }
  t.riavvia = async () => { await t.prog.uccidi(); t.prog = await programma(dir, porta); };
  t.chiudi = async () => { await t.ca.close(); await t.cb.close(); t.fa.chiudi(); t.fb.chiudi(); await t.prog.uccidi(); };
  if (prepara) await pronti(t, doppio);
  return t;
}
async function pronti(t, doppio = false) {
  const clic = (loc) => (doppio ? loc.dblclick() : loc.click());
  if (t.giocatori.length > 1) for (const [p, fazione] of [[t.a, 'Space Marines'], [t.b, 'Necrons']]) {
    await clic(p.locator('.g-posto .g-scelta-b', { hasText: fazione }));
    await p.getByRole('button', { name: 'Sono pronto' }).waitFor();
    await clic(p.getByRole('button', { name: 'Sono pronto' }));
  }
  await preparazione(t, doppio);
}
async function preparazione(t, doppio = false) {
  for (let i = 0; i < 40; i++) {
    if ((await Promise.all(t.giocatori.map((p) => p.locator('.g-tavolo').count()))).every(Boolean)) return;
    for (const p of t.giocatori) {
      const k = p.locator('.g-preparazione .g-carta-scelta, .g-preparazione .g-scelta-caselle button');
      if (await k.count()) await (doppio ? k.first().dblclick({ timeout: 2000 }) : k.first().click({ timeout: 2000 })).catch(() => {});
    }
    await t.a.waitForTimeout(250);
  }
  throw new Error('la preparazione non finisce');
}

let semi = 0;
/** The players click until `finche` is true. */
async function gioca(t, finche, { max = 600, doppio = false, dopo = null } = {}) {
  for (let i = 0; i < max; i++) {
    if (await finche()) return true;
    for (const p of t.giocatori) {
      if (p.isClosed()) continue;
      const prima = doppio ? await p.evaluate(() => window.mandati.length) : 0;
      const fatto = await passo(p, ++semi * 7919, null, doppio);
      await p.waitForTimeout(25);
      if (fatto && dopo) await dopo(p, fatto, prima);
    }
  }
  return finche();
}
/** The page whose player is free to act in their turn, if any. */
async function diTurno(t) {
  for (const p of t.giocatori) {
    const v = await vista(p);
    if (v?.fase === 'gioco' && !v.tiro && !v.domanda && v.stato.fase === 'turno' && v.stato.tocca === v.ruolo && !v.dadoCoperto[v.ruolo]) return p;
  }
  return null;
}
// a turn with something useful left: there «Fine turno» asks to be confirmed
const conMosse = async (p) => !!p && (await vista(p)).opzioni?.opz.some((o) => o.nome !== 'Hunker');
const fineturno = (p) => p.locator('[data-x="fine-turno"]');
/** Waits until nothing is moving: no command in flight on any window. */
const calmo = (t) => aspetta(async () => (await Promise.all(t.giocatori.map((p) => p.evaluate(() => !document.querySelector('.g-in-attesa') && !document.querySelector('[data-animazione]'))))).every(Boolean));
async function aTurno(t) {
  let p = null;
  await gioca(t, async () => { p = await diTurno(t); return !!p && (await conMosse(p)) && (await fineturno(p).count()) === 1; });
  await calmo(t);
  return p;
}
const altroDi = (t, p) => t.giocatori.find((x) => x !== p);

// ================================================================ the line is cut
if (parte('linea')) {
  console.log('linea tagliata');
  const t = await nuova();
  const p = await aTurno(t), q = altroDi(t, p);
  const prima = await punto(p), altra = await punto(q);
  t.fa.taglia(); t.fb.taglia();
  controlla(await persa(p, 6000) && await persa(q, 6000), 'linea tagliata: tutti e due i tavoli lo dicono');
  await p.waitForTimeout(3000);
  t.fa.torna(); t.fb.torna();
  controlla(await tornata(p, 12000) && await tornata(q, 12000), 'linea tornata: la scritta se ne va da sola');
  controlla(await uguale(p, prima) && await uguale(q, altra), 'linea tornata: stesso punto per tutti e due');
  // a click made while the line is down waits, and is done once when the line is back
  const n = mosse(t.dir), miaLinea = p === t.a ? t.fa : t.fb;
  miaLinea.taglia();
  await persa(p, 6000);
  await fineturno(p).click(); await p.waitForTimeout(700); await fineturno(p).click();
  await p.waitForTimeout(1500);
  miaLinea.torna();
  await tornata(p, 12000);
  await p.waitForTimeout(1500);
  controlla(mosse(t.dir) === n + 1, `un clic a linea caduta si esegue una volta al ritorno (mosse ${n} → ${mosse(t.dir)})`);
  controlla(!/Prima entra/.test(await avvisi(p)), 'e non risponde «Prima entra in una partita»');
  // while one is away the other plays on: on the way back it is all there
  const r = await aTurno(t), s = altroDi(t, r), suaLinea = s === t.a ? t.fa : t.fb;
  suaLinea.taglia();
  await persa(s, 6000);
  const m = mosse(t.dir);
  await fineturno(r).click(); await r.waitForTimeout(700); await fineturno(r).click();
  await aspetta(async () => mosse(t.dir) === m + 1);
  suaLinea.torna();
  await tornata(s, 12000);
  const pubblico = (x) => x.evaluate(() => { const v = window.g.vista(); return JSON.stringify([v.stato.fase, v.stato.tocca, v.stato.lati.map((l) => [l.pedine.map((u) => [u.u, u.t]), l.segni]), v.registro]); });
  controlla(await aspetta(async () => (await pubblico(s)) === (await pubblico(r))), 'chi era via ritrova ciò che l’altro ha fatto nel frattempo');
  await t.chiudi();
}

// ================================================================ the line dies in silence
if (parte('muta')) {
  console.log('linea muta (non si chiude, non risponde)');
  const t = await nuova();
  const p = await aTurno(t), q = altroDi(t, p), suo = q === t.a ? t.fa : t.fb;
  const prima = await punto(q);
  suo.muto();
  controlla(await persa(q, 25000), 'linea muta: la pagina se ne accorge entro 25 secondi');
  suo.torna();
  controlla(await tornata(q, 20000), 'linea muta: poi si ricollega da sola');
  controlla(await uguale(q, prima), 'linea muta: stesso punto');
  // the click of the player whose line has just died: it must not leave the table stuck
  const mia = p === t.a ? t.fa : t.fb, n = mosse(t.dir);
  mia.muto();
  await fineturno(p).click(); await p.waitForTimeout(700); await fineturno(p).click();
  await persa(p, 25000);
  mia.torna();
  await tornata(p, 20000);
  await p.waitForTimeout(1500);
  controlla(await aspetta(() => p.evaluate(() => !document.querySelector('.g-in-attesa'))), 'clic finito in una linea muta: il tavolo non resta bloccato');
  controlla(mosse(t.dir) === n || mosse(t.dir) === n + 1, `e la mossa è fatta al più una volta (${n} → ${mosse(t.dir)})`);
  const r = await aTurno(t);
  controlla(!!r, 'la partita va avanti');
  await t.chiudi();
}

// ================================================================ the tab closed and opened again
if (parte('scheda')) {
  console.log('scheda chiusa e riaperta');
  const t = await nuova();
  await aTurno(t);
  // the friend goes during their own turn: whoever stays is told why nothing moves
  await gioca(t, async () => (await diTurno(t)) === t.b);
  await calmo(t);
  const prima = await punto(t.b), primaOspite = await punto(t.a);
  const riga = () => t.a.locator('.g-riga p').textContent();
  await t.b.close();
  controlla(await aspetta(async () => /Non è collegato/.test(await riga())), 'chi resta legge che l’altro non è collegato');
  const b2 = await finestra(t.cb, 'due-riaperta', t.urlAmico);
  controlla(await aspetta(async () => !/Non è collegato/.test(await riga())), 'e la scritta se ne va quando torna');
  controlla(await aspetta(async () => (await b2.locator('.g-tavolo').count()) === 1), 'l’amico riapre il suo link: è di nuovo al tavolo senza rifare niente');
  controlla(await uguale(b2, prima), 'allo stesso punto');
  await b2.close();
  const altrove = await contesto({ width: 390, height: 844 });
  const c = await finestra(altrove, 'due-altro-apparecchio', t.urlAmico);
  await c.locator('#g-nome').fill('Amico');
  await c.getByRole('button', { name: 'Entra' }).click();
  await c.locator('.g-tavolo').waitFor();
  controlla(await uguale(c, prima), 'da un altro apparecchio, col link: stesso posto, stesso punto');
  await t.a.close();
  t.a = await finestra(t.ca, 'uno-riaperta', `${t.fa.url}/`);
  await t.a.getByRole('button', { name: 'Riprendi l’ultima partita' }).click();
  await t.a.locator('.g-tavolo').waitFor();
  controlla(await uguale(t.a, primaOspite), 'chi ospita riapre la pagina e riprende l’ultima partita: stesso punto');
  await altrove.close();
  await t.chiudi();
}

// ================================================================ two tabs on the same seat
if (parte('due')) {
  console.log('due schede con lo stesso posto');
  const t = await nuova();
  const lenta = await filo(t.porta);
  let p = await aTurno(t);
  const ctx = p === t.a ? t.ca : t.cb, url = p === t.a ? t.urlOspite : t.urlAmico;
  const seconda = await finestra(ctx, 'seconda', (p === t.a ? `${lenta.url}/?c=${await t.a.evaluate(() => JSON.parse(sessionStorage.getItem('sessione')).codice)}` : url.replace(/^https?:\/\/[^/]+/, lenta.url)));
  await seconda.locator('#g-nome, .g-tavolo').first().waitFor();
  if (await seconda.locator('#g-nome').count()) { await seconda.locator('#g-nome').fill('Matteo'); await seconda.getByRole('button', { name: 'Entra' }).click(); }
  await seconda.locator('.g-tavolo').waitFor();
  controlla(await aspetta(async () => (await punto(seconda)) === (await punto(p))), 'la seconda scheda vede lo stesso tavolo');
  // the second tab falls behind: what it sends was decided on an old picture
  await fineturno(seconda).click();
  lenta.ritardo(0, 6000);
  const n = mosse(t.dir);
  await gioca({ giocatori: [p] }, async () => mosse(t.dir) > n, { max: 80 });
  await calmo({ giocatori: [p] });
  const dopo = mosse(t.dir), ancora = (await vista(p)).stato.tocca === (await vista(p)).ruolo;
  await fineturno(seconda).click();
  await seconda.waitForTimeout(1000);
  controlla(mosse(t.dir) === dopo, `il «Confermi?» della scheda rimasta indietro non fa niente (mosse ${dopo} → ${mosse(t.dir)})`);
  controlla(!ancora || (await vista(p)).stato.tocca === (await vista(p)).ruolo, 'il turno non finisce senza che nessuno l’abbia chiesto');
  lenta.ritardo(0, 0);
  controlla(await aspetta(async () => (await punto(seconda)) === (await punto(p)), 15000), 'poi la seconda scheda torna pari');
  // and the other way round: a move from the second tab shows in the first
  if (await diTurno({ giocatori: [seconda] })) {
    const k = mosse(t.dir);
    await gioca({ giocatori: [seconda] }, async () => mosse(t.dir) > k, { max: 80 });
    controlla(await aspetta(async () => (await punto(seconda)) === (await punto(p)), 15000), 'una mossa dalla seconda scheda si vede nella prima');
  }
  lenta.chiudi();
  await t.chiudi();
}

// ================================================================ a slow line
if (parte('lenta')) {
  console.log('rete lenta (1,5 secondi in ogni direzione)');
  const t = await nuova();
  await aTurno(t);
  t.fa.ritardo(1500); t.fb.ritardo(1500);
  let inViaggio = 0, rifiuti = [];
  const n = mosse(t.dir);
  await gioca(t, async () => mosse(t.dir) >= n + 8, { max: 500, dopo: async (p) => {
    await p.waitForTimeout(1100);
    if (await p.locator('.g-riga p', { hasText: 'in viaggio' }).count()) inViaggio++;
    const a = await avvisi(p); if (/andata avanti|Prima entra/.test(a)) rifiuti.push(a);
  } });
  controlla(mosse(t.dir) >= n + 8, `la partita va avanti (${mosse(t.dir) - n} mosse)`);
  controlla(inViaggio > 0, 'mentre una mossa è in viaggio il tavolo lo dice');
  controlla(!rifiuti.length, 'nessun clic rifiutato per colpa del ritardo' + (rifiuti.length ? ': ' + rifiuti[0] : ''));
  controlla((await linea(t.a)) + (await linea(t.b)) === 0, 'la linea lenta non viene presa per caduta');
  t.fa.ritardo(0); t.fb.ritardo(0);
  await t.chiudi();
}

// ================================================================ double clicks
if (parte('doppio')) {
  console.log('ogni clic è un doppio clic');
  const t = await nuova({ doppio: true });
  controlla(readdirSync(t.dir).filter((f) => /^partita-[\w-]+\.json$/.test(f)).length === 1, 'doppio clic su «Crea la partita»: una partita sola');
  const prep = salvata(t.dir);
  const sceltePrima = prep.risposte.split(';').filter(Boolean).length;
  const singola = await nuova({ doppio: false });
  const singole = salvata(singola.dir).risposte.split(';').filter(Boolean).length;
  await singola.chiudi();
  controlla(sceltePrima === singole && (await t.b.evaluate(() => window.g.vista().fase)) === 'gioco', `in preparazione il doppio clic non sceglie una seconda volta (${sceltePrima} scelte)`);
  // «Fine turno» with useful moves left asks first: a double click must not answer for the player
  let p = null;
  await gioca(t, async () => { p = await diTurno(t); return !!p && (await conMosse(p)) && (await fineturno(p).count()) === 1; });
  await calmo(t);
  const n = mosse(t.dir);
  await fineturno(p).dblclick();
  await p.waitForTimeout(600);
  controlla(mosse(t.dir) === n && (await fineturno(p).textContent()) === 'Confermi?', 'doppio clic su «Fine turno»: chiede conferma, non finisce il turno');
  // a whole stretch of game with every click doubled: never two commands from one double click
  let doppie = 0, guai = [];
  const m = mosse(t.dir);
  await gioca(t, async () => mosse(t.dir) >= m + 40 || (await vista(t.a)).fase === 'fine', { max: 1200, doppio: true, dopo: async (q, fatto, prima) => {
    await q.waitForTimeout(150);
    const nuovi = await q.evaluate((k) => window.mandati.slice(k), prima);
    if (nuovi.length > 1) doppie++, guai.push(`${fatto}: ${nuovi.join(' + ')}`);
    const a = await avvisi(q); if (/andata avanti/.test(a)) guai.push(`${fatto}: ${a}`);
  } });
  controlla(mosse(t.dir) >= m + 40 || (await vista(t.a)).fase === 'fine', `la partita va avanti a doppi clic (${mosse(t.dir) - m} mosse)`);
  controlla(!doppie && !guai.length, 'nessun doppio clic chiede due cose' + (guai.length ? ': ' + [...new Set(guai)].slice(0, 5).join(' / ') : ''));
  await t.chiudi();
}

// ================================================================ the program is killed and started again
if (parte('riavvio')) {
  console.log('programma chiuso di colpo e riavviato');
  const dopoRiavvio = async (t, che) => {
    const prima = [];
    for (const p of t.giocatori) prima.push(await punto(p) ?? await p.locator('.g-radice, #g-radice').innerText());
    await t.riavvia();
    let ok = true;
    for (const p of t.giocatori) ok = (await tornata(p, 20000)) && ok;
    for (const [i, p] of t.giocatori.entries()) ok = (await aspetta(async () => (await punto(p) ?? await p.locator('.g-radice, #g-radice').innerText()) === prima[i], 10000)) && ok;
    controlla(ok, `riavvio ${che}: stesso punto`);
  };
  const t = await nuova({ prepara: false });
  await t.a.locator('.g-posto .g-scelta-b', { hasText: 'Space Marines' }).click();
  await t.b.waitForTimeout(500);
  await dopoRiavvio(t, 'in sala d’attesa');
  // one ready, the other not yet
  await t.a.getByRole('button', { name: 'Sono pronto' }).click();
  await t.b.locator('.g-posto .g-scelta-b', { hasText: 'Necrons' }).click();
  await t.b.getByRole('button', { name: 'Sono pronto' }).click();
  await t.a.locator('.g-preparazione, .g-tavolo').first().waitFor();
  if (await t.a.locator('.g-preparazione').count()) await dopoRiavvio(t, 'in preparazione');
  await preparazione(t);
  await aTurno(t);
  await dopoRiavvio(t, 'a metà turno');
  // with a roll waiting for its click
  const conTiro = async () => { for (const p of t.giocatori) { const v = await vista(p); if (v.tiro && v.tiro.chi === v.ruolo) return p; } return null; };
  let chi = null;
  await gioca(t, async () => !!(chi = await conTiro()), { max: 1500 });
  if (chi) {
    await dopoRiavvio(t, 'con un tiro in attesa');
    chi = await conTiro();
    await chi.locator('.g-tiro .g-tira').click();
    controlla(await aspetta(async () => (await chi.locator('.g-tiro .g-esito').count()) === 1, 4000), 'dopo il riavvio il tiro si vede');
    // the next roll too: rolls must not be numbered again from one
    await calmo(t);
    chi = null;
    await gioca(t, async () => !!(chi = await conTiro()), { max: 1500 });
    if (chi) {
      await chi.locator('.g-tiro .g-tira').click();
      await aspetta(async () => (await chi.locator('.g-tiro').count()) === 0, 6000);
      await calmo(t);
      await t.riavvia();
      for (const p of t.giocatori) { await persa(p, 5000); await tornata(p, 20000); }
      chi = null;
      await gioca(t, async () => !!(chi = await conTiro()), { max: 1500 });
      if (chi) {
        await chi.locator('.g-tiro .g-tira').click();
        controlla(await aspetta(async () => (await chi.locator('.g-tiro .g-esito').count()) === 1, 4000), 'anche il primo tiro dopo un secondo riavvio si vede');
      }
    }
  } else controlla(false, 'si arriva a un tiro');
  // and then to the end, killed every so often
  let giri = 0, riavvii = 0;
  await gioca(t, async () => { if (++giri % 60 === 0 && riavvii < 6) { await calmo(t); await dopoRiavvio(t, `numero ${++riavvii} durante la partita`); } return (await Promise.all(t.a.isClosed() ? [] : t.giocatori.map(vista))).every((v) => v.fase === 'fine' && !v.tiro); }, { max: 4000 });
  const fine = (await vista(t.a)).fase === 'fine';
  controlla(fine, `la partita arriva in fondo (${riavvii} riavvii lungo la strada)`);
  if (fine) {
    const d = salvata(t.dir);
    const wasm = await WebAssembly.compile(readFileSync(new URL('../motore/motore.wasm', import.meta.url)));
    const r = new Partita(await caricaMotore(wasm), mazzi, d);
    controlla(r.vista('s').stato.vincitore === (await vista(t.a)).stato.vincitore, 'il salvataggio, rigiocato, finisce allo stesso modo');
  }
  await t.chiudi();
}

// ================================================================ against the bot, which must wait
if (parte('bot')) {
  console.log('contro il bot');
  const t = await nuova({ contro: 'bot' });
  const suBot = async () => { const v = await vista(t.a); return v?.fase === 'gioco' && v.stato.fase === 'turno' && v.stato.tocca !== v.ruolo && !v.tiro && !v.domanda; };
  await gioca(t, suBot, { max: 800 });
  await t.a.close();
  await new Promise((ok) => setTimeout(ok, 500));
  const n = mosse(t.dir);
  await new Promise((ok) => setTimeout(ok, 4000));
  controlla(mosse(t.dir) === n, `il bot non gioca mentre chi gioca è via (mosse ${n} → ${mosse(t.dir)})`);
  t.a = await finestra(t.ca, 'uno-di-nuovo', `${t.fa.url}/`);
  t.giocatori = [t.a];
  await t.a.getByRole('button', { name: 'Riprendi l’ultima partita' }).click();
  await t.a.locator('.g-tavolo').waitFor();
  controlla(await aspetta(async () => mosse(t.dir) > n, 10000), 'quando torna, il bot riprende');
  await gioca(t, suBot, { max: 800 });
  await t.riavvia();
  await persa(t.a, 5000);
  const m = mosse(t.dir);
  controlla(await tornata(t.a, 20000) && await aspetta(async () => mosse(t.dir) > m, 10000), 'dopo un riavvio durante il turno del bot, il bot va avanti');
  controlla(!!(await aTurno(t)), 'e la mano torna a chi gioca');
  await t.chiudi();
}

// ================================================================ a network that stops WebSockets
if (parte('senzaws')) {
  console.log('rete che blocca i WebSocket (richieste semplici)');
  const t = await nuova({ senzaWs: true });
  const p = await aTurno(t);
  controlla(!!p, 'si gioca anche senza WebSocket');
  const prima = await punto(t.b);
  t.fb.taglia();
  controlla(await persa(t.b, 8000), 'senza WebSocket, linea tagliata: il tavolo lo dice');
  await t.b.waitForTimeout(2000);
  t.fb.torna();
  controlla(await tornata(t.b, 20000), 'senza WebSocket: torna e la scritta se ne va');
  controlla(await uguale(t.b, prima), 'senza WebSocket: stesso punto');
  await t.riavvia();
  await persa(t.b, 8000);
  controlla(await tornata(t.b, 25000) && await uguale(t.b, prima), 'senza WebSocket, dopo un riavvio: stesso punto');
  controlla(!!(await aTurno(t)), 'e si va avanti');
  await t.chiudi();
}

await browser.close();
const gravi = errori.filter((e) => !/programma: .*ExperimentalWarning/.test(e));
controlla(!gravi.length, 'nessun errore nelle pagine e nel programma' + (gravi.length ? ': ' + gravi.slice(0, 3).join(' / ') : ''));
const passati = controlli.filter(([ok]) => ok).length;
console.log(`rotture: ${passati}/${controlli.length} controlli passati`);
process.exit(passati === controlli.length ? 0 : 1);
