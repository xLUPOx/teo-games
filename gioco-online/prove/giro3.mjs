// Giro 3: fluidity and clarity.
//  clic      At most 4 clicks for each normal action, dice included, counted with the page's own functions on the moves
//            offered in many random games. The clicks that answer a further choice (a second weapon or a paid effect,
//            which entry, which path, one die for each target) come on top and are listed. With a finger the three
//            move-and-shoot actions may take one more: the printed cells of a card in hand are too small to be touched.
//  mouse     The same in a real browser: card and action in one click on the card in hand, then the tile or the target,
//            then the dice; the first change on screen within 100 ms of a click.
//  telefono  At 390 × 844 with a finger: whole games and every screen with nothing to scroll sideways.
//  rifiuti   A click on the game that changes nothing must say why.
//   node prove/giro3.mjs [clic|mouse|telefono|rifiuti ...]
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita, SIGLE, PRONTI } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo } from '../strumenti/pilota.mjs';
import { mossaACaso, generatore } from '../strumenti/finto.mjs';
import { mossaColClic } from '../strumenti/clicchi.mjs';
import { clic as clicPer, inPiu } from '../strumenti/conta_clic.mjs';

const quali = process.argv.slice(2).length ? process.argv.slice(2) : ['clic', 'mouse', 'telefono', 'rifiuti'];
const R = new URL('..', import.meta.url);
let passati = 0, totale = 0;
const prova = (ok, che) => { totale++; if (ok) passati++; console.log(`${ok ? '✓' : '✗'} ${che}`); };
const COMPOSTE = ['Assault', 'Backstep', 'Reposition'];          // move and shoot: two things to point at
const NOMI = { SM: 'Space Marines', ORK: 'Orks', NEC: 'Necrons', DRU: 'Drukhari', TAU: /T.au/, CHA: 'Chaos', AEL: 'Aeldari', TYR: 'Tyranids', AM: 'Astra Militarum' };

// ------------------------------------------------------------------ clicks, counted on the moves offered
async function contaClic() {
  const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('motore/' + f, R), 'utf8')).join('\n');
  const modulo = await WebAssembly.compile(readFileSync(new URL('motore/motore.wasm', R)));
  const conti = { mouse: { n: 0, oltre: 0, motivi: {}, male: [] }, dito: { n: 0, oltre: 0, motivi: {}, male: [] } };
  for (let n = 0; n < 72; n++) {
    const scenario = PRONTI.scenari[n % PRONTI.scenari.length];
    const f = [SIGLE[n % 9], SIGLE[(Math.floor(n / 9) + n) % 9]];
    const r = generatore(5000 + n);
    const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario, lato: n % 2, contro: 'amico', nome: 'Uno', fazione: f[n % 2] }, 'c' + n, 7000 + n);
    for (const i of [0, 1]) { p.entra(i, 'x'); p.comando(i, { t: 'fazione', fazione: f[i] }); p.comando(i, { t: 'pronto' }); }
    let scelte = 0;
    for (let k = 0; k < 20000; k++) {
      let fatto = false;
      for (const i of [0, 1]) {
        const v = p.vista(i);
        // every fourth position is enough: the moves on offer change slowly
        if (v.opzioni?.fase === 'turno' && !v.tiro && !v.domanda && !v.dadoCoperto[i] && scelte++ % 4 === 0) {
          const carte = new Map();
          for (const m of v.opzioni.opz) (carte.get(m.carta) ?? carte.set(m.carta, []).get(m.carta)).push(m);
          for (const [, mosse] of carte) for (const x of mosse) for (const modo of ['mouse', 'dito']) {
            const passi = clicPer(p, v, i, x, mosse, modo === 'mouse'), c = conti[modo];
            c.n++;
            if (passi.length <= 4) continue;
            c.oltre++;
            const extra = inPiu(passi);
            for (const [perche, quanti] of Object.entries(extra)) if (quanti) c.motivi[perche] = (c.motivi[perche] ?? 0) + 1;
            const base = passi.length - Object.values(extra).reduce((a, b) => a + b, 0);
            if (base > (modo === 'dito' && COMPOSTE.includes(x.nome) ? 5 : 4) && c.male.length < 8) c.male.push(`${x.nome} ${f[i]}: ${passi.join('+')}`);
          }
        }
        const m = mossaColClic(p, v, i, r) ?? mossaACaso(v, p.statici(), i, r);
        if (!m) continue;
        if (p.comando(i, m).errore) throw new Error('mossa rifiutata');
        fatto = true; break;
      }
      if (!fatto) break;
    }
  }
  for (const [modo, c] of Object.entries(conti)) {
    const chi = modo === 'mouse' ? 'col mouse' : 'col dito';
    prova(!c.male.length, `${chi}: ogni azione normale in non più di 4 clic${modo === 'dito' ? ' (muovi e spara: 5)' : ''}, su ${c.n} mosse offerte`);
    for (const m of c.male) console.log('    ' + m);
    console.log(`    oltre i 4 clic: ${(100 * c.oltre / c.n).toFixed(1)}% · ${Object.entries(c.motivi).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'nessuna'}`);
  }
}

// ------------------------------------------------------------------ in the browser
const errori = [];
async function partita(browser, opzioni, seme, fazione, nemica, scenario) {
  const S = await avvia({ porta: 0, salvataggi: mkdtempSync(join(tmpdir(), 'g3-')), silenzioso: true, seme });
  const contesto = await browser.newContext(opzioni);
  const p = await contesto.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errori.push(e.stack));
  p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  // from each click to the first frame that shows something new
  await p.addInitScript(() => {
    window.__tempi = [];
    let da = null;
    addEventListener('click', (e) => { da = { t: performance.now(), che: e.target.closest('[class]')?.getAttribute('class') }; }, true);
    addEventListener('mousemove', () => { da = null; }, true);
    new MutationObserver(() => {
      if (!da) return;
      const q = da; da = null;
      requestAnimationFrame(() => window.__tempi.push({ ms: performance.now() - q.t, che: q.che }));
    }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  });
  await p.goto(`${S.locale}/?chiave=${S.chiave}`);
  const crea = async (controlla = async () => {}) => {
    await controlla('casa');
    await p.getByRole('button', { name: 'Nuova partita' }).click();
    await p.locator('.g-voce-scenario', { has: p.locator(`.g-numero:text-is("${scenario}")`) }).click();
    for (const [legenda, sigla] of [['La tua fazione', fazione], ['La fazione del bot', nemica]]) {
      await p.locator('fieldset', { has: p.locator(`legend:text-is("${legenda}")`) }).locator('.g-scelta-b', { hasText: NOMI[sigla] }).click();
    }
    await p.getByLabel('Il tuo nome').fill('Prova');
    await controlla('nuova partita');
    await p.getByRole('button', { name: 'Crea la partita' }).click();
    for (let i = 0; i < 40 && !(await p.locator('.g-tavolo').count()); i++) {
      await p.waitForTimeout(150);
      await controlla('preparazione');
      const pronto = p.getByRole('button', { name: 'Sono pronto' });
      if (await pronto.count()) await pronto.click().catch(() => {});
      const k = p.locator('.g-preparazione .g-carta-scelta, .g-preparazione .g-scelta-caselle button');
      if (await k.count()) await k.first().click().catch(() => {});
    }
    await p.locator('.g-tavolo').waitFor();
    await p.locator('.g-velocita select').selectOption('subito', { force: true });
  };
  return { S, p, crea, chiudi: async () => { await contesto.close(); await S.chiudi(); } };
}

// what is on the screen right now, and the next thing to click to finish the action just started
const situazione = (p) => p.evaluate(() => {
  const vedi = (s) => [...document.querySelectorAll(s)].filter((e) => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const v = window.g.tavolo()?.vista() ?? window.g.vista();
  const s = {
    seq: v?.seq, mio: v?.fase === 'gioco' && v.stato.fase === 'turno' && v.stato.tocca === v.ruolo, dado: v?.tiro?.chi === v?.ruolo, domanda: !!v?.domanda?.opzioni,
    velo: !!document.querySelector('.g-velo-leggero'), anima: !!document.querySelector('.g-sopra-mappa[data-animazione]'), fine: !!document.querySelector('.g-finestra-fine'), attesa: !!document.querySelector('.g-tavolo.g-in-attesa'),
    riga: document.querySelector('.g-riga p')?.textContent ?? '', scelta: vedi('.g-dock').length > 0, vieni: null,
  };
  for (const x of document.querySelectorAll('[data-g3]')) delete x.dataset.g3;
  const candidati = [['strada', '.g-dock [data-x="via"]'], ['prendi', '.g-dock [data-x="prendi"]'], ['muovi', '.g-dock [data-x="muovi"]'], ['ripeti', '.g-dock [data-x="ripeti"].g-valida'],
    ['variante', /Scegli quale/.test(s.riga) ? '.g-dock [data-x="variante"]' : 'nessuno'], ['bersaglio', '.g-mappa .g-pezzo.g-bersaglio'], ['subito', '.g-mappa .g-casella.g-poi'],
    ['casella', '.g-mappa .g-casella.g-valida'], ['pedina', '.g-mappa .g-pezzo.g-attore'], ['fuori', '.g-dock [data-x="fuori-campo"]'], ['cella dopo il dado', '.g-dock .low .a.g-cella-viva']];
  for (const [che, sel] of candidati) {
    for (const e of vedi(sel === 'nessuno' ? 'nessuno-niente' : sel)) {
      const b = e.getBoundingClientRect();
      for (const [fx, fy] of [[.5, .5], [.5, .15], [.5, .85], [.15, .5], [.85, .5], [.25, .25], [.75, .75], [.75, .25], [.25, .75]]) {
        const x = b.left + b.width * fx, y = b.top + b.height * fy, h = document.elementFromPoint(x, y);
        if (h && (e === h || e.contains(h) || (e.matches('.g-casella') && h.closest(`[data-pezzo][data-t="${e.dataset.t}"]`)))) { s.vieni = { che, x, y }; break; }
      }
      if (s.vieni) break;
    }
    if (s.vieni) break;
  }
  return s;
});

// after the click on the card: tiles, targets, buttons and dice, until the action is done
async function finisci(p, seqPrima) {
  const conto = { passi: ['cella in mano'], inPiu: 0, tiri: 0, ok: false, usati: new Set() };
  let fermo = 0;
  for (let n = 0; n < 200 && fermo < 60; n++) {
    const s = await situazione(p);
    // cards being shown to both players: closed with a click, as always (not a choice)
    if (s.velo) { await p.locator('.g-velo-leggero').click({ timeout: 300 }).catch(() => {}); await p.waitForTimeout(30); continue; }
    if (s.anima) { await p.locator('.g-tiro.g-mostrato .g-esito').click({ timeout: 300 }).catch(() => {}); await p.waitForTimeout(30); continue; }
    if (s.dado && !s.attesa) {
      await p.locator('.g-tiro .g-tira').click({ timeout: 1500 }).catch(() => {});
      conto.passi.push('tira'); if (conto.tiri++) conto.inPiu++;
      await p.waitForTimeout(40); continue;
    }
    // done: the move went through and no dice of it are left (a new question of the game is a new decision)
    if (s.seq !== seqPrima && !s.attesa && !s.dado) { conto.ok = true; return conto; }
    if (s.domanda || s.fine) { conto.ok = true; return conto; }
    if (s.vieni && s.scelta && !s.attesa) {
      const { che, x, y } = s.vieni;
      // a piece or tile that only says where the unit already is (a compound action standing still) still counts
      await p.mouse.click(x, y);
      conto.passi.push(che); conto.usati.add(che);
      if (che === 'strada' || (che === 'casella' && /entra in gioco/.test(s.riga)) || (che === 'variante')) conto.inPiu++;
      fermo = 0;
    } else fermo++;
    await p.waitForTimeout(40);
  }
  return conto;
}

async function conMouse(browser) {
  const tutte = [], tempi = [], usati = {};
  let sottintese = 0, mute = 0;
  // three games; if by chance no cell with two effects was clicked in them, more games until one is
  const partite = [['AM', 'SM', 2, 3], ['TAU', 'ORK', 5, 7], ['DRU', 'NEC', 1, 11], ['TAU', 'SM', 1, 13], ['DRU', 'ORK', 2, 17], ['TAU', 'NEC', 2, 19]];
  for (const [quale, [fazione, nemica, scenario, seme]] of partite.entries()) {
    if (quale >= 3 && sottintese) break;
    const g = await partita(browser, { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }, seme, fazione, nemica, scenario);
    await g.crea();
    const p = g.p, r = generatore(900 + seme);
    const inizio = Date.now();
    for (let k = 0; Date.now() - inizio < 60_000; k++) {
      const s = await situazione(p);
      if (s.fine) break;
      if (s.velo) { await passo(p, k); continue; }
      const celle = p.locator('.g-carta-mano.g-giocabile .g-cella-mano');
      const n = s.mio && !s.scelta && !s.domanda && !s.anima && !s.attesa ? await celle.count() : 0;
      if (n) {
        // a person waits for the cards to settle before pointing at a cell
        await p.waitForTimeout(470);
        if (await celle.count() !== n) continue;
        // the cells that move are picked more often: they are the ones with a second effect
        const testi = await celle.allTextContents();
        const mosse = testi.map((t, i) => (/Move|Reposition/.test(t) ? i : -1)).filter((i) => i >= 0);
        const cella = celle.nth(mosse.length && r() < 0.4 ? mosse[Math.floor(r() * mosse.length)] : Math.floor(r() * n));
        const nome = (await cella.textContent()).replace(/[0-9]+/g, '').trim();
        const seq = s.seq;
        await cella.click({ timeout: 3000 }).catch(() => {});
        await p.waitForTimeout(40);
        const dopo = await situazione(p);
        const agito = dopo.seq !== seq || dopo.attesa || await p.locator('.g-dock .g-cella-scelta, .g-dock [data-x="variante"], .g-dock [data-x="prendi"]').count() > 0;
        if (!agito) { mute++; console.log(`    il clic sulla cella in mano «${nome}» non sceglie l’azione: ${dopo.riga}`); }
        if (await p.locator('.g-dock [data-x="variante"].g-premuto').count() && /Move|Reposition/.test(nome)) sottintese++;
        const c = await finisci(p, seq);
        tutte.push({ nome, fazione, ...c });
        for (const u of c.usati) usati[u] = (usati[u] ?? 0) + 1;
        continue;
      }
      await passo(p, seme * 100003 + k);
      await p.waitForTimeout(30);
    }
    tempi.push(...await p.evaluate(() => window.__tempi));
    await g.chiudi();
  }
  const ferme = tutte.filter((c) => !c.ok);
  const lunghe = tutte.filter((c) => c.ok && c.passi.length - c.inPiu > 4);
  prova(tutte.length >= 40 && !mute, `clic sulla cella della carta in mano: ${tutte.length} azioni, tutte scelte al primo clic`);
  prova(!ferme.length, `ogni azione cominciata dalla mano si finisce (${ferme.length} rimaste a metà)`);
  for (const c of ferme.slice(0, 5)) console.log(`    ${c.fazione} ${c.nome}: ${c.passi.join('+')}`);
  prova(!lunghe.length, `nel browser: mai più di 4 clic, dadi compresi, oltre a quelli di una scelta in più (media ${(tutte.reduce((a, c) => a + c.passi.length, 0) / tutte.length).toFixed(2)})`);
  for (const c of lunghe.slice(0, 5)) console.log(`    ${c.fazione} ${c.nome}: ${c.passi.join('+')}`);
  prova((usati.bersaglio ?? 0) > 0 && (usati.subito ?? 0) + (usati.casella ?? 0) > 0, `bersagli e caselle toccati subito (${Object.entries(usati).map(([k, v]) => `${k} ${v}`).join(', ')})`);
  prova(sottintese > 0, `«Move» e «Reposition» già scelti quando la cella ha due effetti (${sottintese} volte)`);
  tempi.sort((a, b) => b.ms - a.ms);
  const p99 = tempi[Math.floor(tempi.length / 100)]?.ms ?? 0;
  prova(tempi.length > 100 && tempi[0].ms < 100, `risposta al clic sotto 100 ms: ${tempi.length} clic, il più lento ${tempi[0]?.ms.toFixed(0)} ms, il 99° percento ${p99.toFixed(0)} ms`);
  if (tempi[0]?.ms >= 100) console.log('    ', tempi.slice(0, 5).map((t) => `${t.ms.toFixed(0)} ms ${t.che}`).join(' · '));
}

// ------------------------------------------------------------------ the phone
const larghi = (p) => p.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth) out.push(`la pagina è larga ${document.documentElement.scrollWidth}`);
  for (const e of document.querySelectorAll('body *')) {
    if (!e.getClientRects().length || e.closest('.g-tavolo:not(.g-cassetto-aperto) .g-lato') || getComputedStyle(e).visibility === 'hidden') continue;
    const s = getComputedStyle(e), chi = `${e.tagName.toLowerCase()}.${(e.getAttribute('class') ?? '').split(' ')[0]}`;
    if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1) out.push(`${chi} scorre di lato (${e.scrollWidth} su ${e.clientWidth})`);
    // something to touch that ends outside the screen
    if (e.matches('button, a, input, select, textarea, summary, .g-casella, .g-pezzo')) {
      const b = e.getBoundingClientRect();
      if (b.width && (b.right > innerWidth + 1 || b.left < -1)) out.push(`${chi} esce dallo schermo (${Math.round(b.left)}–${Math.round(b.right)})`);
    }
  }
  return out;
});

async function colTelefono(browser) {
  const visti = new Set(), male = new Map();
  const guarda = (p) => async (dove) => {
    visti.add(dove);
    for (const m of await larghi(p)) if (!male.has(`${dove}: ${m}`)) male.set(`${dove}: ${m}`, 1);
  };
  const telefono = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' };
  let finite = 0, clic = 0;
  for (const [fazione, nemica, scenario, seme] of [['SM', 'NEC', 1, 5], ['ORK', 'AEL', 14, 9]]) {
    const g = await partita(browser, telefono, seme, fazione, nemica, scenario);
    const p = g.p, controlla = guarda(p);
    await g.crea(controlla);
    // the drawer, the documents, a pile
    await p.locator('.g-cassetto-apri').click(); await p.waitForTimeout(400); await controlla('cassetto');
    await p.getByRole('button', { name: 'Regolamento' }).click(); await p.waitForTimeout(300); await controlla('documenti, rulebook');
    for (const scheda of ['Scenario book', 'Carte', 'Quick reference']) {
      await p.locator('.g-finestra').getByRole('button', { name: scheda }).click(); await p.waitForTimeout(250); await controlla('documenti, ' + scheda.toLowerCase());
    }
    await p.locator('.g-finestra .g-chiudi').last().click();
    if (await p.locator('.g-cassetto-sfondo').isVisible()) await p.locator('.g-cassetto-sfondo').click({ position: { x: 5, y: 400 } });
    await p.waitForTimeout(400);
    await p.locator('.g-mie-pile .g-pila').first().click(); await controlla('mazzo'); await p.locator('.g-finestra .g-chiudi').last().click();
    const inizio = Date.now();
    for (let k = 0; Date.now() - inizio < 90_000; k++) {
      if (await p.locator('.g-finestra-fine').count()) { finite++; break; }
      if (await passo(p, seme * 100003 + k)) { clic++; await p.waitForTimeout(15); await controlla('tavolo'); }
      else await p.waitForTimeout(25);
    }
    await controlla('fine');
    // out of the game: the end window closed, «Esci» from the drawer, the form, then the saved games
    await p.locator('.g-finestra-fine .g-chiudi').click(); await p.locator('.g-cassetto-apri').click(); await p.waitForTimeout(300);
    await p.getByRole('button', { name: 'Esci' }).click(); await p.waitForTimeout(300);
    if (await p.locator('.g-finestra').count()) { await controlla('modulo'); await p.locator('.g-finestra').getByRole('button', { name: /Salva ed esci|Esci/ }).last().click(); }
    await p.getByRole('button', { name: 'Partite salvate' }).click(); await p.locator('.g-salvata').first().waitFor(); await controlla('partite salvate');
    await p.goto(`${g.S.locale}/stile`); await p.waitForTimeout(1200); await controlla('/stile');
    await g.chiudi();
  }
  prova(finite === 2, `due partite intere col dito a 390 × 844 (${finite} finite, ${clic} tocchi)`);
  prova(!male.size && visti.size >= 14, `niente da scorrere di lato in ${visti.size} schermate (${[...visti].join(' · ')})`);
  for (const m of [...male.keys()].slice(0, 10)) console.log('    ' + m);
}

// ------------------------------------------------------------------ every click answers
const firma = (p) => p.evaluate(() => JSON.stringify([
  document.querySelector('.g-riga p')?.textContent, document.querySelector('.g-riga')?.className, window.__scosse,
  document.querySelector('.g-dock')?.hidden ? '' : [document.querySelector('.g-dock')?.innerHTML.length, document.querySelector('.g-dock')?.className],
  [...document.querySelectorAll('.g-cella-scelta, .g-cella-viva')].length, [...document.querySelectorAll('.g-mappa .g-casella, .g-mappa .g-pezzo')].map((e) => e.getAttribute('class')).join(),
  [...document.querySelectorAll('.g-carta-mano')].map((e) => e.getAttribute('class')).join(), document.querySelectorAll('.g-velo').length,
  window.g.vista()?.seq, document.querySelector('.g-tavolo')?.className, document.querySelector('.g-sopra-mappa')?.innerHTML.length,
]));

async function ogniRifiuto(browser) {
  const GENERI = ['.g-mappa .g-casella', '.g-mappa .g-pezzo', '.g-carta-mano', '.g-carta-mano .low .a', '.g-carta-mano .over p.die', '.g-dock .low .a', '.g-dock .over p.die', '.g-dock-carta', '.g-pila', '.g-dorso-mini', '.g-fato-suo'];
  const muti = new Map(), provati = {};
  const pc = { viewport: { width: 1280, height: 800 } }, dito = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
  // the first two games are always played; a game can end early, so more follow until the sample is large enough
  for (const [n, [opzioni, fazione, nemica, scenario, seme]] of [[pc, 'CHA', 'TYR', 3, 13], [dito, 'AM', 'DRU', 9, 17], [pc, 'ORK', 'AEL', 2, 19], [dito, 'TYR', 'SM', 12, 23], [pc, 'TAU', 'CHA', 13, 29]].entries()) {
    if (n >= 2 && Object.values(provati).reduce((a, b) => a + b, 0) > 170) break;
    const g = await partita(browser, { ...opzioni, reducedMotion: 'reduce' }, seme, fazione, nemica, scenario);
    await g.crea();
    const p = g.p, r = generatore(seme);
    // a warning that is shown again shakes again
    await p.evaluate(() => { window.__scosse = 0; new MutationObserver((m) => { if (m.some((x) => x.target.matches?.('.g-riga p') && x.target.classList.contains('g-scuoti'))) window.__scosse++; }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] }); });
    const inizio = Date.now();
    for (let k = 0; Date.now() - inizio < 100_000; k++) {
      if (await p.locator('.g-finestra-fine').count()) break;
      if (k % 3 === 2) {
        const genere = GENERI[Math.floor(r() * GENERI.length)];
        const tutti = p.locator(genere);
        const n = await tutti.count();
        if (n) {
          const e = tutti.nth(Math.floor(r() * n));
          // let the cards and the banners settle first: the point is taken just before the click
          await p.waitForTimeout(470);
          // only what the mouse can really reach: a point of the element that nothing covers
          const punto = await e.evaluate((el) => {
            const b = el.getBoundingClientRect();
            for (const [fx, fy] of [[.5, el.matches('.g-carta-mano, .g-dock-carta') ? .2 : .5], [.5, .15], [.2, .5], [.8, .5]]) {
              const x = b.left + b.width * fx, y = b.top + b.height * fy, h = document.elementFromPoint(x, y);
              if (b.width && h && (el === h || el.contains(h))) return { x, y };
            }
            return null;
          }).catch(() => null);
          if (punto) {
            const prima = await firma(p);
            // if the click turns out to do nothing, say where it landed
            await p.evaluate(() => { window.__dove = 'nessun clic arrivato'; addEventListener('click', (e) => { window.__dove = `arrivato a ${e.target.tagName.toLowerCase()}.${(e.target.getAttribute('class') || '').split(' ').join('.')} di ${e.target.closest('button')?.className ?? 'nessun bottone'}`; }, { capture: true, once: true }); });
            await p.mouse.click(punto.x, punto.y);
            await p.waitForTimeout(120);
            provati[genere] = (provati[genere] ?? 0) + 1;
            if (prima === await firma(p)) muti.set(`${genere} · ${await p.evaluate(({ x, y }) => `${document.querySelector('.g-riga p')?.textContent} · sotto il puntatore ${document.elementFromPoint(x, y)?.closest('[class]')?.getAttribute('class')} · ${window.__dove}`, punto)}`, 1);
            await p.keyboard.press('Escape');
          }
        }
        continue;
      }
      await passo(p, seme * 100003 + k);
      await p.waitForTimeout(20);
    }
    await g.chiudi();
  }
  const tot = Object.values(provati).reduce((a, b) => a + b, 0);
  prova(tot > 150 && !muti.size, `${tot} clic a caso su caselle, pedine, carte, mazzi e dadi: ognuno fa qualcosa o dice perché`);
  console.log('    ' + Object.entries(provati).map(([k, v]) => `${k} ${v}`).join(' · '));
  for (const m of [...muti.keys()].slice(0, 10)) console.log('    MUTO: ' + m);
}

if (quali.includes('clic')) await contaClic();
if (quali.some((q) => q !== 'clic')) {
  const browser = await apriBrowser();
  if (quali.includes('mouse')) await conMouse(browser);
  if (quali.includes('telefono')) await colTelefono(browser);
  if (quali.includes('rifiuti')) await ogniRifiuto(browser);
  await browser.close();
  prova(!errori.length, 'nessun errore nella pagina');
  for (const e of errori.slice(0, 5)) console.log('    ' + e.slice(0, 300));
}
console.log(`${passati}/${totale} controlli passati`);
process.exit(passati === totale ? 0 : 1);
