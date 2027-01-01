// Every marker of the game must be seen on the board. Random games are played until each one is on the board; the real
// map of the page then draws that position twice, with and without the marker: the two drawings must differ.
//   node prove/gettoni.mjs [cartella per le schermate]
import { mkdtempSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita, PRONTI, SIGLE } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';
import { mossaACaso, generatore } from '../strumenti/finto.mjs';

const R = new URL('..', import.meta.url);
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('motore/' + f, R), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(new URL('motore/motore.wasm', R)));
const [foto] = process.argv.slice(2);
if (foto) mkdirSync(foto, { recursive: true });

// each marker: where it is in a state (tile to look at, or null) and how to take it away
const pezzo = (campo, ce, via) => ({
  nome: campo,
  trova: (s) => { for (const [i, l] of s.lati.entries()) for (const p of l.pedine) if (ce(p)) return { lato: i, u: p.u, t: p.t }; return null; },
  togli: (s, dove) => { const p = s.lati[dove.lato].pedine.find((x) => x.u === dove.u); p[campo] = via; },
});
const diLato = (nome, campo, vuoto = []) => ({
  nome,
  trova: (s) => { for (const [i, l] of s.lati.entries()) if (l[campo].length) return { lato: i, t: [l[campo][0]].flat()[0] }; return null; },
  togli: (s, dove) => { s.lati[dove.lato][campo] = vuoto; },
});
const GETTONI = [
  pezzo('soppressa', (p) => p.soppressa, false), pezzo('rotta', (p) => p.rotta, false), pezzo('armatura', (p) => p.armatura > 0, 0),
  pezzo('intruglio', (p) => p.intruglio > 0, 0), pezzo('marchi', (p) => p.marchi > 0, 0), pezzo('marcata', (p) => p.marcata, 0),
  pezzo('overwatch', (p) => p.overwatch >= 0, -1), pezzo('trincea', (p) => p.trincea > 0, 0), pezzo('ascesa', (p) => p.ascesa, false),
  pezzo('veleno', (p) => p.veleno > 0, 0), pezzo('portale', (p) => p.portale, false),
  diLato('portali', 'portali'), diLato('fumo', 'fumo'), diLato('mine', 'mine'),
  { nome: 'scoperta', trova: (s) => { for (const [i, l] of s.lati.entries()) { const t = l.segni.indexOf(1); if (t >= 0) return { lato: i, t }; } return null; }, togli: (s, d) => { s.lati[d.lato].segni[d.t] = 0; } },
  { nome: 'controllata', trova: (s) => { for (const [i, l] of s.lati.entries()) { const t = l.segni.indexOf(2); if (t >= 0) return { lato: i, t }; } return null; }, togli: (s, d) => { s.lati[d.lato].segni[d.t] = 0; } },
  { nome: 'Oath of Moment', trova: (s) => { for (const [i, l] of s.lati.entries()) { const p = s.lati[1 - i].pedine.find((x) => x.u === l.oath); if (p) return { lato: i, t: p.t }; } return null; }, togli: (s, d) => { s.lati[d.lato].oath = -1; } },
  { nome: 'stelle del faro', trova: (s, m) => (s.faroStelle > 0 && m.faro >= 0 ? { t: m.faro } : null), togli: (s) => { s.faroStelle = 0; } },
];

const trovati = new Map();
let partite = 0;
for (let n = 0; n < 400 && trovati.size < GETTONI.length; n++) {
  // beacon scenarios and every faction pair come round soon
  const f = [SIGLE[n % 9], SIGLE[(n % 9 + 1 + Math.floor(n / 9)) % 9]];
  const scenario = PRONTI.scenari[n % PRONTI.scenari.length];
  const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario, lato: 0, contro: 'amico', nome: 'Uno', fazione: f[0] }, 'g' + n, 100 + n);
  for (const i of [0, 1]) { p.entra(i, 'x'); p.comando(i, { t: 'fazione', fazione: f[i] }); p.comando(i, { t: 'pronto' }); }
  const r = generatore(300 + n);
  partite++;
  for (let k = 0; k < 20000; k++) {
    let fatto = false;
    for (const i of [0, 1]) {
      const m = mossaACaso(p.vista(i), p.statici(), i, r);
      if (!m) continue;
      if (p.comando(i, m)?.errore) throw new Error(`partita ${n}: mossa rifiutata`);
      fatto = true; break;
    }
    if (!fatto) break;
    if (p.d.fase !== 'gioco') continue;
    const s = p.quadro(), st = p.statici();
    for (const g of GETTONI) {
      if (trovati.has(g.nome)) continue;
      const dove = g.trova(s, st.mappa);
      if (!dove) continue;
      const senza = structuredClone(s);
      g.togli(senza, dove);
      trovati.set(g.nome, { nome: g.nome, dove, con: structuredClone(s), senza, carte: st.carte, mappa: st.mappa, sigle: f, scenario });
    }
  }
}

const S = await avvia({ porta: 0, salvataggi: mkdtempSync(join(tmpdir(), 'gettoni-')), silenzioso: true });
const browser = await apriBrowser();
const pagina = await browser.newPage({ viewport: { width: 900, height: 900 } });
const errori = [];
pagina.on('pageerror', (e) => errori.push(e.stack));
await pagina.goto(S.locale);
await pagina.evaluate(async () => {
  const [c, s, m] = await Promise.all([import('/carte.js'), import('/segnalini.js'), import('/mappa.js')]);
  await Promise.all([c.preparaCarte(), s.preparaSegnalini()]);
  // the tiles get their picture a moment after the map is drawn: wait for it, so what is compared is what is seen
  window.disegna = async (caso, stato) => {
    document.querySelector('#prova-mappa')?.remove();
    const box = document.createElement('div');
    box.id = 'prova-mappa';
    box.style.cssText = 'position:fixed;inset:0;z-index:100;background:var(--g-carta)';
    document.body.append(box);
    const mappa = m.creaMappa(box, caso.mappa, { carte: caso.carte, sigle: caso.sigle, seme: caso.scenario });
    mappa.aggiorna(stato);
    while (document.documentElement.dataset.dipinge) await new Promise((ok) => setTimeout(ok, 10));
    // what the eye sees: without the words for the screen reader and the classes of the entrance animation
    return box.querySelector('svg').innerHTML.replace(/<title>[\s\S]*?<\/title>/g, '').replace(/ g-nuovo/g, '').replace(/aria-label="[^"]*"/g, '');
  };
});
let passati = 0;
for (const g of GETTONI) {
  const caso = trovati.get(g.nome);
  if (!caso) { console.log(`✗ ${g.nome}: mai visto in ${partite} partite`); continue; }
  const [a, b, c] = await pagina.evaluate(async ([caso]) => [await window.disegna(caso, caso.senza), await window.disegna(caso, caso.con), await window.disegna(caso, caso.con)], [caso]);
  const chi = `${caso.sigle.join('-')}, scenario ${caso.scenario}`;
  if (b !== c) console.log(`✗ ${g.nome}: la stessa posizione si disegna in due modi (la prova non vale) — ${chi}`);
  else if (a === b) console.log(`✗ ${g.nome}: sulla mappa non si vede — ${chi}`);
  else { passati++; console.log(`✓ ${g.nome} (${chi})`); }
  if (foto) {
    await pagina.waitForTimeout(600);     // pieces fade in when they first appear
    const box = await pagina.locator(`#prova-mappa .g-casella[data-t="${caso.dove.t}"]`).boundingBox();
    const clip = { x: Math.max(0, box.x - 12), y: Math.max(0, box.y - 12), width: box.width + 24, height: box.height + 24 };
    await pagina.screenshot({ path: join(foto, `${g.nome.replace(/ /g, '-')}.png`), clip });
  }
}
if (errori.length) console.log(errori.slice(0, 4).join('\n'));
console.log(`${passati}/${GETTONI.length} segnalini visibili, ${partite} partite giocate per trovarli`);
await browser.close();
await S.chiudi();
process.exit(passati === GETTONI.length && !errori.length ? 0 : 1);
