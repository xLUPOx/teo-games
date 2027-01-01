// The general rehearsal (giro 8): whole games in real browsers, with different maps and factions, from every role
// (Player 1, Player 2, spectator, against the bot), on PC, tablet and phone, in light, dark and colour blind.
// The players click only what their screen offers. While they play, every screen is looked over: text cut off or
// running out of its box, sideways scrolling, buttons on top of each other or too small for a finger, words that
// cannot be right («undefined», «1 punti», a word twice). At the end: the form of everybody, the files, the replay
// and the report. With a folder it saves pictures of the screens, to be looked at by a person.
//   node prove/prova_generale.mjs <numero di partita> [cartella per le schermate]      (node prove/prova_generale.mjs elenco)
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita, SIGLE } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo, avviso } from '../strumenti/pilota.mjs';

const NOMI = { SM: 'Space Marines', ORK: 'Orks', NEC: 'Necrons', DRU: 'Drukhari', TAU: /T.au/, CHA: 'Chaos', AEL: 'Aeldari', TYR: 'Tyranids', AM: 'Astra Militarum' };
const SCHERMI = {
  pc: { width: 1280, height: 800 }, basso: { width: 1366, height: 650 }, grande: { width: 1920, height: 960 },
  tavoletta: { width: 820, height: 1180, tocco: true }, tel: { width: 390, height: 844, tocco: true }, piccolo: { width: 360, height: 640, tocco: true },
};
// scenario, factions (who creates the game first), how, seat of who creates it, screens (creator, friend, spectator), look
export const PARTITE = [
  { sc: 1, a: 'SM', b: 'NEC', modo: 'tre', posto: 0, schermi: ['pc', 'tel', 'basso'], tema: 'chiaro' },
  { sc: 2, a: 'ORK', b: 'TAU', modo: 'bot', posto: 0, schermi: ['tel'], tema: 'scuro', livello: 1 },
  { sc: 3, a: 'DRU', b: 'AM', modo: 'tre', posto: 1, schermi: ['basso', 'piccolo', 'tel'], tema: 'scuro' },
  { sc: 4, a: 'AEL', b: 'TYR', modo: 'bot', posto: 1, schermi: ['pc'], tema: 'chiaro', daltonici: true, livello: 2 },
  { sc: 5, a: 'CHA', b: 'SM', modo: 'tre', posto: 0, schermi: ['grande', 'tel', 'tavoletta'], tema: 'scuro', daltonici: true },
  { sc: 6, a: 'NEC', b: 'ORK', modo: 'bot', posto: 0, schermi: ['piccolo'], tema: 'chiaro', livello: 0 },
  { sc: 7, a: 'TAU', b: 'CHA', modo: 'tre', posto: 1, schermi: ['tel', 'pc', 'basso'], tema: 'chiaro' },
  { sc: 8, a: 'AM', b: 'AEL', modo: 'bot', posto: 1, schermi: ['tel'], tema: 'chiaro', daltonici: true, livello: 1 },
  { sc: 9, a: 'TYR', b: 'DRU', modo: 'tre', posto: 0, schermi: ['pc', 'tavoletta', 'tel'], tema: 'scuro' },
  { sc: 10, a: 'SM', b: 'AM', modo: 'bot', posto: 0, schermi: ['basso'], tema: 'scuro', livello: 2 },
  { sc: 11, a: 'ORK', b: 'AEL', modo: 'tre', posto: 1, schermi: ['pc', 'tel', 'pc'], tema: 'chiaro' },
  { sc: 12, a: 'NEC', b: 'TYR', modo: 'bot', posto: 1, schermi: ['tel'], tema: 'scuro', livello: 1 },
  { sc: 13, a: 'TAU', b: 'DRU', modo: 'tre', posto: 0, schermi: ['pc', 'tel', 'tel'], tema: 'chiaro', daltonici: true },
  { sc: 14, a: 'CHA', b: 'TYR', modo: 'tre', posto: 0, schermi: ['tavoletta', 'pc', 'tel'], tema: 'chiaro' },
  { sc: 15, a: 'AM', b: 'CHA', modo: 'bot', posto: 0, schermi: ['pc'], tema: 'chiaro', livello: 1, lento: true },
];

if (process.argv[2] === 'elenco' || !process.argv[2]) {
  PARTITE.forEach((p, i) => console.log(i + 1, JSON.stringify(p)));
  process.exit(0);
}
const numero = Number(process.argv[2]), foto = process.argv[3];
const conf = PARTITE[numero - 1];
const seme = Number(process.env.SEME || 100 + numero);
if (foto) mkdirSync(foto, { recursive: true });
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('../motore/' + f, import.meta.url), 'utf8')).join('\n');
const errori = [], controlli = [], difetti = new Map(), strani = new Map();
const controlla = (ok, che) => { controlli.push([ok, che]); if (!ok) console.log('NON PASSA:', che); };
const S = await avvia({ porta: 0, salvataggi: mkdtempSync(join(tmpdir(), 'generale-')), silenzioso: true, seme });
const browser = await apriBrowser();

const finestre = [];
async function finestra(nome, url, schermo) {
  const { tocco, ...misura } = SCHERMI[schermo];
  const contesto = await browser.newContext({ viewport: misura, hasTouch: !!tocco, isMobile: !!tocco, reducedMotion: conf.lento ? 'no-preference' : 'reduce', acceptDownloads: true });
  await contesto.addInitScript(([tema, daltonici]) => { try { localStorage.setItem('tema', tema); localStorage.setItem('daltonici', daltonici ? 'si' : 'no'); localStorage.setItem('suoni', 'no'); } catch { /* about:blank */ } }, [conf.tema, !!conf.daltonici]);
  const p = await contesto.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errori.push(`${nome}: ${e.stack}`));
  p.on('console', (m) => { if (m.type() === 'error') errori.push(`${nome}: ${m.text()}`); });
  await p.goto(url);
  const f = { nome, p, schermo, tocco: !!tocco };
  finestre.push(f);
  return f;
}

// ---------------------------------------------------------------- what is wrong on a screen
function guarda(piccolo) {
  const difetti = [], strani = [];
  const W = innerWidth;
  if (document.documentElement.scrollWidth > W + 1) difetti.push(`la pagina scorre di lato: ${document.documentElement.scrollWidth} su ${W}`);
  const visto = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false; } const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const come = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''} «${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}»`;
  const altrui = (e) => e.closest('.tue, svg, .g-documento, iframe');   // the user's cards and pages keep their own style
  for (const e of document.querySelectorAll('body *')) {
    if (altrui(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !visto(e)) continue;
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    // the words themselves, line by line, against the box that holds them (a scrolling box may hold more)
    if (s.display !== 'inline' && !/auto|scroll/.test(s.overflowX)) {
      const pezzo = document.createRange();
      let largo = 0, basso = 0;
      for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { pezzo.selectNodeContents(n); for (const q of pezzo.getClientRects()) { largo = Math.max(largo, q.right - r.right, r.left - q.left); basso = Math.max(basso, q.bottom - r.bottom); } }
      if (largo > 1.5) difetti.push(`testo più largo del suo posto (di ${Math.round(largo)}): ${come(e)}`);
      if (s.overflowY === 'hidden' && s.webkitLineClamp === 'none' && (basso > 2 || (e.clientHeight && e.scrollHeight > e.clientHeight + 2))) difetti.push(`testo tagliato in basso: ${come(e)}`);
    }
    // a word that sticks out of the screen with no way to scroll to it
    if ((r.right > W + 1 || r.left < -1) && !e.closest('.g-registro, [style*="overflow"]')) {
      let scorre = false; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowX)) scorre = true;
      if (!scorre) difetti.push(`fuori dallo schermo di lato: ${come(e)}`);
    }
  }
  // buttons: on top of each other, or too small for a finger
  const sopra = document.querySelector('.g-velo, .g-velo-leggero');
  const pulsanti = [...(sopra || document).querySelectorAll('button, a[href], select, input:not([type=range])')].filter((e) => !altrui(e) && !e.closest('.g-mappa') && visto(e));
  // only those a finger can reach: what an action sheet or a window covers is not there to be touched
  const dentro = (e, x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h)); };
  const tutto = (r) => r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1;   // what is half off the screen is scrolled to
  const rett = pulsanti.map((e) => [e, e.getBoundingClientRect()]).filter(([e, r]) => tutto(r) && dentro(e, r.left + r.width / 2, r.top + r.height / 2));
  // how far from its middle a button still answers, in each direction
  const arriva = (e, r, dx, dy) => { let n = 0; while (n < 30 && dentro(e, r.left + r.width / 2 + dx * (n + 1), r.top + r.height / 2 + dy * (n + 1))) n++; return n; };
  for (let i = 0; i < rett.length; i++) {
    const [a, x] = rett[i];
    if (piccolo && !a.matches('.g-recluta')) {
      const alto = arriva(a, x, 0, -1) + arriva(a, x, 0, 1), largo = arriva(a, x, -1, 0) + arriva(a, x, 1, 0);
      if (alto < 24 || largo < 24) difetti.push(`pulsante piccolo per un dito (risponde su ${largo}×${alto}, si vede ${Math.round(x.width)}×${Math.round(x.height)}): ${come(a)}`);
    }
    for (let j = i + 1; j < rett.length; j++) {
      const [b, y] = rett[j];
      if (a.contains(b) || b.contains(a) || a.matches('.g-recluta') || b.matches('.g-recluta')) continue;   // (cards of a picker scroll under its buttons)
      const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
      if (w > 4 && h > 4 && w * h > 0.2 * Math.min(x.width * x.height, y.width * y.height)) difetti.push(`pulsanti uno sull’altro: ${come(a)} e ${come(b)}`);
    }
  }
  // words that cannot be right
  const parole = [];
  const giro = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = giro.nextNode(); n; n = giro.nextNode()) { const e = n.parentElement; if (e && !altrui(e) && e.closest('script, style') === null && n.textContent.trim() && visto(e)) parole.push([e, n.textContent.replace(/\s+/g, ' ').trim()]); }
  const blocchi = new Set(parole.map(([e]) => e.closest('li, p, h1, h2, h3, h4, button, a, td, th, label, legend, summary, small, b, span, div') || e));
  for (const b of blocchi) {
    const t = (b.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t || t.length > 600 || altrui(b) || b.querySelector('.tue, svg')) continue;
    const male = [
      [/\b(undefined|null|NaN)\b|\[object/, 'valore mancante'],
      [/(^|[^\d.,])1 (punti|carte|tiri|dadi|perdite|caselle|volte|turni|segnalini|minuti)\b/, 'plurale con 1'],
      [/(^|[^\d.,/×])(?:[02-9]|[1-9]\d+) (punto|carta|tiro|dado|perdita|minuto)\b/, 'singolare con più di 1'],
      [/(?<![\p{L}])(\p{L}{4,}) \1(?![\p{L}])/u, 'parola ripetuta'],
      [/(?<!\.)\.\.(?!\.)/, 'due punti di fila'],
      [/\(\s*\)|,\s*,|«\s*»| ,| \./, 'segni fuori posto'],
    ];
    for (const [re, che] of male) if (re.test(t)) strani.push(`${che}: «${t.slice(0, 160)}»`);
  }
  // the same line of the record twice in a row
  const righe = [...document.querySelectorAll('.g-registro li')].map((li) => li.textContent.trim());
  for (let i = 1; i < righe.length; i++) if (righe[i] === righe[i - 1] && righe[i]) strani.push(`riga del registro doppia: «${righe[i]}»`);
  return { difetti, strani };
}
let scatti = 0;
const conNumero = (nome) => join(foto, `${String(numero).padStart(2, '0')}-${nome}.png`);
async function esamina(f, dove, scatta = false) {
  const r = await f.p.evaluate(guarda, f.tocco).catch((e) => ({ difetti: [`esame non riuscito: ${e.message.split('\n')[0]}`], strani: [] }));
  let nuovi = 0;
  for (const d of r.difetti) { const k = `${d} [${f.nome} ${f.schermo}, ${dove}]`; const chiave = d.replace(/\d+/g, '#').replace(/«.*?»/g, '') + f.schermo; if (!difetti.has(chiave)) { difetti.set(chiave, k); nuovi++; } }
  for (const d of r.strani) { const chiave = d.replace(/\d+/g, '#'); if (!strani.has(chiave)) { strani.set(chiave, `${d} [${f.nome}, ${dove}]`); nuovi++; } }
  // a picture of each new thing found, to see what it is
  if (nuovi && foto) await f.p.screenshot({ path: conNumero(`difetto-${String(++scatti).padStart(2, '0')}-${f.nome}-${dove}`) }).catch(() => {});
  if (scatta && foto) await f.p.screenshot({ path: conNumero(`${String(++scatti).padStart(2, '0')}-${f.nome}-${dove}`) }).catch(() => {});
}
const vista = (f) => f.p.evaluate(() => window.g.vista());
// on a phone the buttons of the side are in a drawer: it is opened as a person would
const premi = async (f, nome) => {
  const b = f.p.getByRole('button', { name: nome, exact: true }).first();
  if (!(await b.isVisible().catch(() => false)) || !(await b.evaluate((e) => { const r = e.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth; }))) {
    const cassetto = f.p.locator('.g-cassetto-apri');
    if (await cassetto.isVisible().catch(() => false)) { await cassetto.click(); await f.p.waitForTimeout(450); await esamina(f, 'cassetto', true); }
  }
  await b.click();
};

// ---------------------------------------------------------------- the game is created from the menu
const inizio = Date.now();
const primo = await finestra('primo', `${S.locale}/?chiave=${S.chiave}`, conf.schermi[0]);
await primo.p.getByRole('button', { name: 'Nuova partita' }).click();
await primo.p.locator('.g-voce-scenario', { has: primo.p.locator(`.g-numero:text-is("${conf.sc}")`) }).click();
await primo.p.getByRole('button', { name: conf.modo === 'tre' ? 'Un amico' : 'Il bot' }).click();
await primo.p.locator('fieldset', { has: primo.p.locator('legend:text-is("Il tuo posto")') }).locator('.g-scelta-b', { hasText: `Player ${conf.posto + 1}` }).click();
if (conf.modo === 'bot') {
  for (const [legenda, sigla] of [['La tua fazione', conf.a], ['La fazione del bot', conf.b]]) await primo.p.locator('fieldset', { has: primo.p.locator(`legend:text-is("${legenda}")`) }).locator('.g-scelta-b', { hasText: NOMI[sigla] }).click();
  await primo.p.locator('fieldset', { has: primo.p.locator('legend:text-is("Quanto è bravo il bot")') }).locator('.g-scelta-b').nth(conf.livello).click();
}
await primo.p.getByLabel('Il tuo nome').fill('Matteo');
await primo.p.locator('.g-altro summary').click();
await primo.p.locator('.g-altro textarea').nth(1).fill(`Prova generale, partita ${numero}`);
await esamina(primo, 'crea', true);
await primo.p.getByRole('button', { name: 'Crea la partita' }).click();

let secondo = null, terzo = null;
if (conf.modo === 'tre') {
  await primo.p.locator('.g-inviti input').first().waitFor();
  const [linkAmico, linkGuarda] = await primo.p.locator('.g-inviti input').evaluateAll((e) => e.map((x) => x.value));
  const entra = async (nome, link, chi, schermo) => {
    const f = await finestra(nome, link.replace(/^https?:\/\/[^/]+/, S.locale), schermo);
    await f.p.locator('#g-nome').fill(chi);
    await esamina(f, 'invito', nome === 'secondo');
    await f.p.getByRole('button', { name: 'Entra' }).click();
    await f.p.locator('.g-attesa').waitFor();
    return f;
  };
  secondo = await entra('secondo', linkAmico, 'Anna Maria Giovanna', conf.schermi[1]);
  terzo = await entra('guarda', linkGuarda, 'Nonna Pina', conf.schermi[2]);
  for (const [f, fazione] of [[primo, conf.a], [secondo, conf.b]]) {
    await f.p.locator('.g-posto .g-scelta-b', { hasText: NOMI[fazione] }).click();
    await esamina(f, 'attesa', true);
    await f.p.getByRole('button', { name: 'Sono pronto' }).click();
  }
  await esamina(terzo, 'attesa', true);
}
const giocatori = conf.modo === 'tre' ? [primo, secondo] : [primo];
let preparazioni = 0;
for (let i = 0; i < 60; i++) {
  await primo.p.waitForTimeout(200);
  if ((await Promise.all(giocatori.map((f) => f.p.locator('.g-tavolo').count()))).every(Boolean)) break;
  for (const f of giocatori) {
    const pronto = f.p.getByRole('button', { name: 'Sono pronto' });
    if (conf.modo === 'bot' && await pronto.count()) await pronto.click().catch(() => {});
    const k = f.p.locator('.g-preparazione .g-carta-scelta, .g-preparazione .g-scelta-caselle button');
    if (await k.count()) {
      if (!preparazioni) await esamina(f, 'preparazione', true);
      preparazioni++;
      await k.nth(seme % await k.count()).click().catch(() => {});
    }
  }
}
await primo.p.locator('.g-tavolo').waitFor();
if (terzo) await terzo.p.locator('.g-tavolo').waitFor();
if (conf.modo === 'bot' && !conf.lento) await primo.p.locator('.g-velocita select').selectOption('subito', { force: true });
for (const f of finestre) await esamina(f, 'tavolo', true);

// ---------------------------------------------------------------- the game
const suoi = [0, 0];
let clic = 0, fermo = 0, ultimo = '', ricaricato = false, uscito = false, spiate = 0, dueMani = 0;
const fatti = new Map(), avvisi = new Map(), mancati = [], visti = new Set();
// a game of the relics played at random can go past sixty rounds: LIMITE (seconds) gives it the time to end
const limite = Number(process.env.LIMITE || 0) * 1000 || (conf.lento ? 480_000 : 240_000);
const partenza = Date.now();
while (Date.now() - partenza < limite) {
  if ((await Promise.all(giocatori.map((f) => f.p.locator('.g-finestra-fine').count()))).every(Boolean)) break;
  for (const [i, f] of giocatori.entries()) {
    // the first time each kind of thing shows up, it is looked at
    const nuovo = await f.p.evaluate(() => {
      if (document.querySelector('.g-tiro.g-mostrato .g-esito')) return 'esito-dadi';
      if (document.querySelector('.g-tiro .g-tira')) return 'tiro';
      if (document.querySelector('.g-velo-leggero')) return 'rivelazione';
      if (document.querySelector('.g-velo:not(.g-finestra-fine)')) return 'finestra';
      if (window.g.vista()?.domanda?.opzioni) return 'domanda';
      if (document.querySelector('.g-dock:not([hidden])')) return 'scheda-azione';
      if (window.g.vista()?.stato?.fase === 'puntata') return 'puntata';
      return null;
    }).catch(() => null);
    if (nuovo && !visti.has(`${f.nome}-${nuovo}`)) { visti.add(`${f.nome}-${nuovo}`); await esamina(f, nuovo, true); }
    const prima = await avviso(f.p);
    const fatto = await passo(f.p, (seme * 100 + i) * 100003 + suoi[i], mancati);
    if (!fatto) continue;
    suoi[i]++; clic++; fatti.set(fatto, (fatti.get(fatto) || 0) + 1);
    await f.p.waitForTimeout(15);
    const a = await avviso(f.p);
    if (a && a !== prima && !a.startsWith('Al massimo')) { if (!avvisi.size) await esamina(f, 'rifiuto', true); avvisi.set(`${a} [dopo: ${fatto}]`, (avvisi.get(`${a} [dopo: ${fatto}]`) || 0) + 1); }
    if (clic % 10 === 0) await esamina(f, 'gioco');
    if (clic % 40 === 0) { await esamina(f, `clic${clic}`, true); if (terzo) await esamina(terzo, `clic${clic}`, true); }
  }
  if (terzo) await passo(terzo.p, 0);
  if (conf.modo === 'tre' && clic % 20 < 2 && clic > 0) {
    for (const [i, f] of giocatori.entries()) {
      const v = await vista(f);
      const altro = 1 - (i === 0 ? conf.posto : 1 - conf.posto);
      if (v?.stato && (v.stato.lati[altro].mano !== null || v.stato.lati[altro].mazzo !== null)) spiate++;
    }
    const v3 = await vista(terzo);
    if (v3?.stato?.lati[0].mano && v3.stato.lati[1].mano) dueMani++;
  }
  // the friend reloads the page; the spectator leaves with two lines and comes back with the same link
  if (conf.modo === 'tre' && !ricaricato && clic > 35) {
    ricaricato = true;
    await secondo.p.reload();
    await secondo.p.locator('.g-tavolo').waitFor({ timeout: 10_000 }).catch(() => {});
    controlla(await secondo.p.locator('.g-tavolo').count() === 1, 'chi ricarica la pagina torna al tavolo');
    await esamina(secondo, 'ricaricata', true);
  }
  if (conf.modo === 'tre' && !uscito && clic > 60 && numero % 2) {
    uscito = true;
    const link = terzo.p.url();
    await premi(terzo, 'Esci');
    await terzo.p.locator('.g-modulo').waitFor();
    await terzo.p.locator('.g-modulo textarea[name="osservazioni"]').fill('Esco a metà e torno.');
    await esamina(terzo, 'uscita', true);
    await terzo.p.getByRole('button', { name: 'Salva ed esci' }).click();
    await terzo.p.waitForTimeout(400);
    await esamina(terzo, 'dopo-uscita', true);
    await terzo.p.goto(link.includes('?c=') ? link : `${S.locale}/`);
    const entra = terzo.p.getByRole('button', { name: 'Entra' });
    await terzo.p.waitForTimeout(700);
    if (await entra.count()) await entra.click();
    await terzo.p.locator('.g-tavolo').waitFor({ timeout: 8000 }).catch(() => {});
    controlla(await terzo.p.locator('.g-tavolo').count() === 1, 'chi guarda esce, lascia due righe e rientra con il link');
  }
  const ora = `${(await vista(primo))?.seq}`;
  if (ora === ultimo) fermo++; else { fermo = 0; ultimo = ora; }
  if (fermo > (conf.lento ? 1200 : 200)) {
    controlla(false, 'la partita va avanti (bloccata)');
    for (const f of finestre) { console.log(f.nome, await f.p.evaluate(() => { const v = window.g.vista(); return JSON.stringify({ f: v.stato?.fase, tocca: v.stato?.tocca, dom: v.domanda, tiro: v.tiro, riga: document.querySelector('.g-riga p')?.textContent, ultima: window.__ultima }); })); await esamina(f, 'bloccata', true); }
    break;
  }
  await primo.p.waitForTimeout(conf.lento ? 100 : 15);
}
const fine = (await Promise.all(giocatori.map((f) => f.p.locator('.g-finestra-fine').count()))).every(Boolean);
controlla(fine, 'la partita finisce');
for (const f of finestre) { await f.p.locator('.g-finestra-fine').waitFor({ timeout: 6000 }).catch(() => {}); await esamina(f, 'fine', true); }
const vf = await vista(primo);
if (terzo) {
  const altri = [await vista(secondo), await vista(terzo)];
  controlla(altri.every((v) => v.stato.vincitore === vf.stato.vincitore), 'stesso vincitore per tutti');
  controlla(spiate === 0, 'a un giocatore non arriva la mano dell’altro');
  controlla(dueMani > 0, 'chi guarda riceve le due mani');
}

// ---------------------------------------------------------------- the forms, the files, the replay, the report
const testi = ['Il giocatore uno scrive: bella mappa.', 'Il giocatore due scrive: dadi crudeli.', 'Chi guarda scrive: non ho capito il Fate Die.'];
for (const [i, f] of finestre.entries()) {
  const form = f.p.locator('.g-finestra-fine .g-modulo');
  if (!(await form.count())) { controlla(false, `il modulo c’è anche per ${f.nome}`); continue; }
  await form.locator('textarea[name="osservazioni"]').fill(testi[i]);
  await form.locator('textarea[name="migliorare"]').fill('Niente da dire: «tutto» è a posto, anche con le <parentesi> & le virgolette.');
  await form.locator('button[type="submit"]').click();
  await f.p.waitForTimeout(350);
  await esamina(f, 'modulo-salvato', true);
}
const pezziA = (p) => p.evaluate(() => [...document.querySelectorAll('.g-mappa .g-pezzo[data-pezzo]')].map((e) => `${e.dataset.pezzo}@${e.dataset.t}`).sort().join(' '));
const chiRivede = terzo || primo;
const pezziFine = await pezziA(chiRivede.p);
const scaricata = await primo.p.evaluate(async () => { const a = [...document.querySelectorAll('.g-finestra-fine a[href^="/scarica"]')].map((x) => x.getAttribute('href')); const out = []; for (const u of a) { const x = await fetch(u); out.push({ ok: x.ok, testo: await x.text() }); } return out; });
let json = null, racconto = '';
for (const f of scaricata) { if (f.ok && f.testo.startsWith('{')) json = JSON.parse(f.testo); else if (f.ok) racconto = f.testo; }
controlla(!!json?.comandi?.length, 'si scarica la partita in JSON');
controlla(racconto.length > 500, 'si scarica il racconto');
for (const r of racconto.split('\n')) if (/\b(undefined|null|NaN)\b|\[object|(^|[^\d.,])1 (punti|carte|tiri|dadi|perdite)\b/.test(r)) strani.set('racconto ' + r.replace(/\d+/g, '#'), `nel racconto: «${r.slice(0, 160)}»`);
if (foto) writeFileSync(conNumero('racconto').replace('.png', '.txt'), racconto);
if (json) {
  const rigiocata = new Partita(await caricaMotore(readFileSync(new URL('../motore/motore.wasm', import.meta.url))), mazzi, json);
  const v3 = terzo ? await vista(terzo) : null;
  controlla(rigiocata.motore.stato(2).vincitore === vf.stato.vincitore && (!v3 || JSON.stringify(rigiocata.motore.stato(2)) === JSON.stringify(v3.stato)), 'la partita scaricata, rigiocata, finisce uguale');
  const mod = JSON.stringify(json.moduli ?? '');
  controlla(finestre.every((_, i) => mod.includes(testi[i])), 'i moduli di tutti restano con la partita');
  controlla(mod.includes(`Prova generale, partita ${numero}`) || JSON.stringify(json).includes(`Prova generale, partita ${numero}`), 'l’obiettivo della sessione resta con la partita');
}
await chiRivede.p.locator('.g-finestra-fine').getByRole('button', { name: 'Rivedi la partita' }).click();
await chiRivede.p.locator('.g-rivista').waitFor();
await esamina(chiRivede, 'rivedi-inizio', true);
const avanti = chiRivede.p.locator('.g-rivista [data-x="avanti"]');
for (let i = 0; i < 12; i++) { await avanti.click(); await chiRivede.p.waitForTimeout(60); }
await chiRivede.p.waitForTimeout(1500);
await esamina(chiRivede, 'rivedi-passo12', true);
const giri = await chiRivede.p.locator('.g-rivista-round option').count();
if (giri > 2) { await chiRivede.p.locator('.g-rivista-round').selectOption({ index: giri - 2 }, { force: true }); await chiRivede.p.waitForTimeout(800); await esamina(chiRivede, 'rivedi-round', true); }
await chiRivede.p.locator('.g-rivista [data-x="fine"]').click();
await chiRivede.p.waitForTimeout(1500);
await esamina(chiRivede, 'rivedi-fine', true);
controlla(await pezziA(chiRivede.p) === pezziFine, 'l’ultimo passo della revisione mostra il tavolo di fine partita');
await premi(chiRivede, 'Rapporto');
await chiRivede.p.locator('.g-rapporto').waitFor();
await esamina(chiRivede, 'rapporto', true);
await chiRivede.p.locator('.g-velo .g-finestra-corpo').evaluate((e) => { e.scrollTop = e.scrollHeight; }).catch(() => {});
await esamina(chiRivede, 'rapporto-fondo', true);
await chiRivede.p.locator('.g-velo .g-chiudi').click();
await chiRivede.p.locator('.g-rivista [data-x="chiudi"]').click();
await chiRivede.p.locator('.g-finestra-fine').waitFor({ timeout: 6000 }).catch(() => {});
controlla(await chiRivede.p.locator('.g-finestra-fine').count() === 1, 'chiusa la revisione si torna alla fine partita');
// the creator closes the end window, leaves the table and finds the game among the saved ones, with its summary
if (await primo.p.locator('.g-finestra-fine').count()) await primo.p.locator('.g-finestra-fine .g-chiudi').click();
await esamina(primo, 'tavolo-finito', true);
await premi(primo, 'Esci');
await primo.p.getByRole('button', { name: 'Partite salvate' }).click();
await primo.p.locator('.g-salvata').first().waitFor();
await esamina(primo, 'salvate', true);
await primo.p.getByRole('button', { name: 'Riepilogo di tutte' }).click();
await primo.p.locator('.g-rapporto').waitFor();
await esamina(primo, 'riepilogo', true);

console.log(JSON.stringify({ partita: numero, ...conf, schermi: conf.schermi.join('+'), clic, secondi: Math.round((Date.now() - inizio) / 1000), round: vf.stato.round, vincitore: vf.stato.vincitore, motivo: vf.stato.motivo, punti: vf.stato.lati.map((l) => l.punti), preparazioni, visti: [...visti].join(' ') }));
console.log('usati:', JSON.stringify(Object.fromEntries(fatti)));
if (avvisi.size) console.log('clic rifiutati con spiegazione:', JSON.stringify(Object.fromEntries(avvisi)));
if (mancati.length) console.log(`clic non presi: ${mancati.length}`, JSON.stringify([...new Set(mancati)].slice(0, 6)));
controlla(mancati.length < 3, 'quello che è offerto si lascia cliccare');
controlla(errori.length === 0, 'nessun errore nelle finestre');
if (errori.length) console.log([...new Set(errori)].slice(0, 10).join('\n'));
console.log(`DA GUARDARE sullo schermo (${difetti.size}):`); for (const d of difetti.values()) console.log('  -', d);
console.log(`DA GUARDARE nelle parole (${strani.size}):`); for (const d of strani.values()) console.log('  -', d);
const falliti = controlli.filter(([ok]) => !ok).length;
console.log(`${controlli.length - falliti}/${controlli.length} controlli passati`);
await browser.close();
await S.chiudi();
process.exit(falliti ? 1 : 0);
