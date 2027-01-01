// The controls that random games in the browser rarely reach: a game is played on the server until one of them is
// offered, then a real browser does it as a person would, and the server must accept it.
//   node prove/controlli_mirati.mjs [cartella per le schermate] [solo i casi con queste parole nel nome]
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita, PRONTI, SIGLE } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { passo as passoPilota, avviso } from '../strumenti/pilota.mjs';
import { mossaACaso, generatore } from '../strumenti/finto.mjs';
import * as C from '../pagina/scelte.js';
import { chiavi, etichetta } from '../pagina/parole.js';

const R = new URL('..', import.meta.url);
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('motore/' + f, R), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(new URL('motore/motore.wasm', R)));
const [foto, solo] = process.argv.slice(2);
if (foto) mkdirSync(foto, { recursive: true });

// ---------------------------------------------------------------- looking for the position
function cartaDi(p, v, io, k) {
  const fz = p.statici().carte.fazioni[io], c = fz.carte[k];
  const ascesa = v.stato.lati[io].pedine.some((pd) => pd.ascesa && pd.u === c.u);
  return (ascesa ? fz.nere?.[k] : null) ?? c;
}
const inCampo = (v, k) => v.stato.lati[k.lato].pedine.some((pd) => pd.u === k.u);
const bit = (x) => (x >>> 0).toString(2).split('1').length - 1;

/** Every entry of every card in hand, as the dock offers it: { k, def, azione, cand, clic }, with the clicks that open it. */
function* voci(p, v, io) {
  const l = v.stato.lati[io], sigla = p.statici().carte.fazioni[io].sigla;
  for (const k of new Set(v.opzioni.opz.map((o) => o.carta))) {
    if (!l.mano.includes(k)) continue;
    const def = cartaDi(p, v, io, k);
    const e = C.entrate(def, v.opzioni.opz.filter((o) => o.carta === k), l.dado);
    const azioni = [...e.righe.keys()].map((riga) => ({ riga, su: false }));
    if (e.qualsiasi) for (const riga of e.conDado.keys()) azioni.push({ riga, su: true });
    else if (e.dado.length) azioni.push({ su: true });
    for (const base of azioni) {
      const clic = [];
      if (base.su) clic.push({ dado: true });
      if (base.riga !== undefined) clic.push({ riga: def.azioni[base.riga].nome });
      const vs = C.varianti(C.candidati(e, base));
      for (const o of vs.length > 1 ? vs : [null]) {
        const azione = o ? { ...base, variante: C.variante(o) } : base;
        const nome = (base.riga !== undefined ? def.azioni[base.riga].nome : C.candidati(e, base)[0].nome);
        yield { k, def, nome, azione, cand: C.candidati(e, azione), clic: o ? [...clic, { variante: etichetta(o, p.statici().carte.tipi, sigla) + (base.su ? ' (dado)' : '') }] : clic };
      }
    }
  }
}

/** The clicks on the board (or on the cards to repeat) that lead to a point of the entry where `trova` holds, or null. */
function cammina(x, v, io, trova) {
  const keys = (o) => chiavi(o, io, v.stato);
  const coda = [{ fatte: [], clic: [] }];
  while (coda.length) {
    const { fatte, clic } = coda.shift();
    const st = C.passo(x.cand, fatte, keys);
    if (st.fine) continue;
    if (trova(st)) return clic;
    if (clic.length < 2) for (const c of st.chiedi) if (c.tipo !== 'pezzo' || inCampo(v, c)) coda.push({ fatte: [...st.fatte, C.idBase(c)], clic: [...clic, { id: C.idBase(c) }] });
  }
  return null;
}

const cercaBasta = (p, v, io) => {
  for (const x of voci(p, v, io)) {
    const clic = cammina(x, v, io, (st) => st.completi.length > 0);
    if (clic) return { k: x.k, nome: x.nome, clic: [...x.clic, ...clic, { bottone: '.g-riga [data-x="basta"]' }] };
  }
  return null;
};

const CASI = [
  { nome: 'Fate Die del Chaos: prima la riga del dado, poi l’azione', fazione: 'CHA', nemica: 'SM',
    cerca(p, v, io) {
      for (const x of voci(p, v, io)) if (x.azione.su && x.azione.riga !== undefined) return { k: x.k, nome: x.nome, clic: x.clic };
      return null;
    },
    dopo: (v, io) => v.stato.lati[io].dadoUsato ? null : 'il dado non risulta usato' },
  // found by prove/scelte.mjs (game 143): a Dark Pact whose target unit is not on the board yet
  { nome: 'bersaglio che non è in campo: bottone sotto la carta', fazione: 'CHA', nemica: 'AM', partita: 143,
    cerca(p, v, io) {
      for (const x of voci(p, v, io)) {
        const clic = cammina(x, v, io, (st) => st.chiedi.some((c) => c.tipo === 'pezzo' && !inCampo(v, c)));
        if (clic) return { k: x.k, nome: x.nome, clic: [...x.clic, ...clic, { bottone: '.g-dock [data-x="fuori-campo"]' }] };
      }
      return null;
    } },
  // the only choice asked in the middle of a card that random games almost never reach
  { nome: 'Exarch con Wrath: si tocca l’unità che prende il +1', fazione: 'AEL', nemica: 'SM', tante: 300, scenari: [3, 9, 15],      // these start with Banshees and Reapers cards
    cerca(p, v, io) {
      const carte = p.statici().carte.fazioni[io].carte;
      for (const x of voci(p, v, io)) {
        if (!x.azione.su || x.def.nome !== 'Exarch') continue;
        // two cards of two different units played this turn: the clicks that give this move, one for each card
        const o = x.cand.find((q) => q.tt >= 0 && carte[q.tu].u >= 0 && carte[q.tt].u >= 0 && carte[q.tu].u !== carte[q.tt].u);
        if (o) return { k: x.k, nome: x.nome, clic: [...x.clic, ...chiavi(o, io, v.stato).map((c) => ({ id: C.idBase(c) }))] };
      }
      return null;
    },
    // it does not come by itself: the Aeldari side recruits the Exarch, plays its squad's cards first and keeps it back
    guida(p, v, io, r) {
      const o = v.opzioni;
      if (o?.fase !== 'turno' || v.tiro || v.domanda || v.dadoCoperto[io]) return null;
      const carte = p.statici().carte.fazioni[io].carte, squadra = ['Howling Banshees', 'Dark Reapers', 'Warp Spiders'];
      const ex = carte.findIndex((c) => c.nome === 'Exarch');
      const arruola = o.opz.find((x) => x.reclute?.carte.some(([k]) => k === ex));
      if (arruola) return { t: 'mossa', i: arruola.i, reclute: [ex] };
      const giocate = new Set(v.stato.lati[io].giocate.map((k) => carte[k].unita));
      const nuove = o.opz.filter((x) => squadra.includes(carte[x.carta]?.unita) && !giocate.has(carte[x.carta].unita) && !x.su);
      const opz = squadra.filter((u) => giocate.has(u)).length < 2 && nuove.length ? nuove : o.opz.filter((x) => x.carta !== ex);
      return mossaACaso({ ...v, opzioni: { ...o, opz } }, p.statici(), io, r);
    },
    async dopo(v, io, pagina) {
      if (v.domanda?.tipo !== 'esarca' || v.domanda.chi !== io) return 'la domanda dell’Exarch non è arrivata: ' + JSON.stringify(v.domanda ?? null);
      const riga = await pagina.locator('.g-riga').innerText();
      if (!riga.includes('Exarch')) return `la riga non dice la domanda: ${riga}`;
      const b = await pagina.locator(`.g-mappa [data-pezzo="${io}:${v.domanda.opzioni[1]}"]`).first().boundingBox();
      await pagina.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await pagina.waitForFunction((seq) => window.g.vista().seq !== seq, v.seq);
      const poi = await pagina.evaluate(() => window.g.vista());
      return poi.domanda ? 'dopo il clic la domanda è ancora lì' : await avviso(pagina);
    } },
  { nome: '«Basta così» con gli Orks (Mine, una sola)', fazione: 'ORK', nemica: 'SM', cerca: cercaBasta },
  { nome: '«Basta così» con gli Aeldari (Portal)', fazione: 'AEL', nemica: 'SM', cerca: cercaBasta },
  { nome: 'Order: risponde un’altra carta della mano', fazione: 'AM', nemica: 'ORK', tante: 400,
    cerca(p, v, io) {
      const pend = v.opzioni.opz.filter((o) => o.pendente && o.nome !== 'Skip');
      const carte = [...new Set(pend.map((o) => o.carta))].filter((k) => v.stato.lati[io].mano.includes(k));
      if (carte.length < 2) return null;
      for (const x of voci(p, v, io)) if (x.k === carte[1]) return { k: x.k, prima: carte[0], nome: x.nome, clic: x.clic };
      return null;
    } },
  // found by prove/contro_bot.mjs (Astra Militarum, scenario 12): a group move into a tile with room for fewer pieces than could come
  { nome: 'compagni con la tessera piena: accese solo le pedine che ci stanno', fazione: 'AM', nemica: 'ORK', tante: 600,
    cerca(p, v, io) {
      const o = v.opzioni.opz.find((x) => x.nome === 'Lead' && !x.su && x.posti >= 1 && bit(x.compagni) > x.posti && v.stato.lati[io].mano.includes(x.carta));
      if (!o) return null;
      for (const x of voci(p, v, io)) if (x.k === o.carta && x.nome === 'Lead' && !x.azione.su) return { k: x.k, nome: x.nome, clic: x.clic, casella: o.via.at(-1), compagni: o.compagni, posti: o.posti };
      return null;
    },
    // the group is chosen by hand: at every moment a lit piece can be touched, and a piece left out says why
    async intanto(io, pagina, piano) {
      const centro = async (s) => { const b = await pagina.locator(s).first().boundingBox(); await pagina.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pagina.waitForTimeout(80); };
      if (await pagina.locator(`.g-mappa .g-casella.g-valida[data-t="${piano.casella}"]`).count()) await centro(`.g-mappa .g-casella[data-t="${piano.casella}"]`);
      await pagina.locator('.g-dock [data-x="muovi"]').waitFor();
      const lette = (classe) => pagina.locator(`.g-mappa .g-pezzo.${classe}`).evaluateAll((l) => l.map((e) => e.dataset.pezzo));
      const tocca = (chiave) => centro(`.g-mappa .g-pezzo[data-pezzo="${chiave}"]`);
      const tutte = [...Array(32).keys()].filter((u) => (piano.compagni >>> u) & 1).map((u) => `${io}:${u}`);
      const prima = await lette('g-attore');
      if (prima.length !== tutte.length) return `all’inizio sono accese ${prima.length} pedine su ${tutte.length}`;
      for (let n = 0; n < piano.posti; n++) await tocca((await lette('g-attore'))[0]);
      const rimaste = await lette('g-attore');
      if (rimaste.length) return `con la tessera piena restano accese ${rimaste}`;
      const nota = await pagina.locator('.g-dock .g-nota').innerText();
      if (!nota.includes('La tessera è piena')) return `la nota non dice che la tessera è piena: ${nota}`;
      const scelte = await lette('g-scelto'), fuori = tutte.find((k) => !scelte.includes(k));
      await tocca(fuori);
      const detto = await avviso(pagina);
      if (!detto?.includes('piena')) return `toccare una pedina spenta non dice perché: ${detto}`;
      await pagina.waitForTimeout(3400);      // the message goes by itself
      await tocca(scelte[0]);
      if (!(await lette('g-attore')).includes(fuori)) return 'tolta una scelta, le altre non si riaccendono';
      await tocca(fuori);
      await pagina.locator('.g-dock [data-x="muovi"]').click();
      return null;
    } },
];

async function posizione(caso) {
  const da = caso.partita ?? 0, a = caso.partita !== undefined ? caso.partita + 1 : caso.tante ?? 60;
  for (let n = da; n < a; n++) {
    // the same games as prove/scelte.mjs when a number is given: same factions, seeds and order of the random moves
    const stessa = caso.partita !== undefined;
    const io = n % 2;
    const f = stessa ? [SIGLE[n % 9], SIGLE[(Math.floor(n / 9) + n) % 9]] : (io ? [caso.nemica, caso.fazione] : [caso.fazione, caso.nemica]);
    const scenari = caso.scenari ?? PRONTI.scenari, scenario = scenari[n % scenari.length];
    const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario, lato: io, contro: 'amico', nome: 'Uno', fazione: f[io] }, (stessa ? 'x' : 'mirata') + n, (stessa ? 7000 : 4000) + n);
    for (const i of [0, 1]) { p.entra(i, 'x'); p.comando(i, { t: 'fazione', fazione: f[i] }); p.comando(i, { t: 'pronto' }); }
    const r = generatore((stessa ? 5000 : 900) + n);
    const lato = f.indexOf(caso.fazione);
    for (let k = 0; k < 20000; k++) {
      const viste = [p.vista(0), p.vista(1)], mia = viste[lato];
      if (mia.opzioni?.fase === 'turno' && !mia.tiro) {
        const piano = caso.cerca(p, mia, lato);
        if (piano) return { p, io: lato, piano, scenario };
      }
      let fatto = false;
      for (const i of [0, 1]) {
        const vista = i === 0 ? viste[0] : p.vista(1);
        const m = (i === lato && caso.guida?.(p, vista, i, r)) || mossaACaso(vista, p.statici(), i, r);
        if (!m) continue;
        if (p.comando(i, m)?.errore) throw new Error('mossa rifiutata mentre si cercava la posizione');
        fatto = true; break;
      }
      if (!fatto) break;
    }
  }
  return null;
}

// ---------------------------------------------------------------- doing it in the browser
const browser = await apriBrowser();
let passati = 0;
const scelti = CASI.filter((c) => !solo || c.nome.includes(solo));
for (const [i, caso] of scelti.entries()) {
  const trovata = await posizione(caso);
  if (!trovata) { console.log(`✗ ${caso.nome}: nessuna posizione in ${caso.tante ?? 60} partite`); continue; }
  const { p, io, piano, scenario } = trovata;
  const codici = { 0: `provaUno${i}`, 1: `provaDue${i}`, s: `provaSta${i}` };
  p.dati().codici = codici;
  const cartella = mkdtempSync(join(tmpdir(), 'mirata-'));
  writeFileSync(join(cartella, `partita-${p.dati().id}.json`), JSON.stringify(p.dati()));
  const S = await avvia({ porta: 0, salvataggi: cartella, silenzioso: true });
  const contesto = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const pagina = await contesto.newPage();
  pagina.setDefaultTimeout(6000);
  const errori = [];
  pagina.on('pageerror', (e) => errori.push(e.stack));
  pagina.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  let perche = null;
  try {
    await pagina.goto(`${S.locale}/?c=${codici[io]}`);
    await pagina.getByRole('button', { name: 'Entra' }).click();
    await pagina.locator('.g-tavolo').waitFor();
    const velo = async () => { for (let j = 0; j < 6 && await pagina.locator('.g-velo-leggero').count(); j++) { await pagina.locator('.g-velo-leggero').click().catch(() => {}); await pagina.waitForTimeout(60); } };
    await pagina.waitForTimeout(250);
    await velo();
    const seq = await pagina.evaluate(() => window.g.vista().seq);
    const carta = async (k) => { await pagina.locator(`.g-carta-mano[data-k="${k}"]`).first().click(); await pagina.waitForTimeout(40); };
    if (piano.prima !== undefined) await carta(piano.prima);
    await carta(piano.k);
    for (const c of piano.clic) {
      if (c.dado) await pagina.locator('.g-dock p.die.g-cella-viva').first().click();
      else if (c.riga) {
        const nomi = await pagina.locator('.g-dock .low .a').evaluateAll((l) => l.map((a) => a.firstElementChild.firstChild?.textContent.trim() ?? ''));
        const n = c.riga, sulla = n === 'Oath' ? 'Oath of Moment' : (n === 'Move' || n === 'Group Move') && nomi.includes('Group Move') ? 'Group Move' : n === 'Bomb' && !nomi.includes('Bomb') ? 'Blast' : n;
        if (!nomi.includes(sulla)) throw new Error(`la riga ${sulla} non è sulla carta (${nomi.join(', ')})`);
        await pagina.locator('.g-dock .low .a').nth(nomi.indexOf(sulla)).click();
      } else if (c.variante) await pagina.locator('.g-dock [data-x="variante"]').getByText(c.variante, { exact: true }).click();
      else if (c.id?.startsWith('c')) await pagina.locator(`.g-dock [data-x="ripeti"][data-k="${c.id.slice(1)}"]`).first().click();
      else if (c.id) {
        // where the mouse would go, as a person does: a piece standing on the tile takes the click for it
        const b = await pagina.locator(c.id.startsWith('p') ? `.g-mappa [data-pezzo="${c.id.slice(1)}"]` : `.g-mappa .g-casella[data-t="${c.id.slice(1)}"]`).first().boundingBox();
        await pagina.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      }
      else await pagina.locator(c.bottone).first().click();
      await pagina.waitForTimeout(60);
      if (foto) await pagina.screenshot({ path: join(foto, `mirata-${i}.png`) });
      const a = await avviso(pagina);
      if (a) throw new Error(`rifiutato: ${a}`);
    }
    if (caso.intanto) { const male = await caso.intanto(io, pagina, piano); if (male) throw new Error(male); }
    // what is left (a path, a target, recruits) is clicked like in the random games, until the server takes the move
    for (let j = 0; j < 30 && await pagina.evaluate(() => window.g.vista().seq) === seq; j++) {
      const a = await avviso(pagina);
      if (a) throw new Error(`rifiutato: ${a}`);
      if ((await passoPilota(pagina, 17 + j)) === 'chiudi') throw new Error('il pilota ha dovuto chiudere la carta: non c’era niente da cliccare');
      await pagina.waitForTimeout(60);
    }
    await pagina.waitForTimeout(150);
    const v = await pagina.evaluate(() => window.g.vista());
    if (v.seq === seq) perche = 'la mossa non è partita';
    else if (await avviso(pagina)) perche = `rifiutato: ${await avviso(pagina)}`;
    else perche = (await caso.dopo?.(v, io, pagina)) ?? (errori.length ? errori[0] : null);
  } catch (e) {
    perche = e.message.split('\n')[0];
    if (foto) await pagina.screenshot({ path: join(foto, `mirata-${i}-errore.png`) });
  }
  if (perche) console.log(`✗ ${caso.nome} (scenario ${scenario}): ${perche}`);
  else { passati++; console.log(`✓ ${caso.nome} (scenario ${scenario}, ${piano.nome})`); }
  await contesto.close();
  await S.chiudi();
}
console.log(`${passati}/${scelti.length} controlli passati`);
await browser.close();
process.exit(passati === scelti.length ? 0 : 1);
