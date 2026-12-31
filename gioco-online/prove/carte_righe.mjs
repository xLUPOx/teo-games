// Every card of every faction, as the page draws it: each action of the engine has its printed cell (and only one),
// each printed cell has its action, each Fate Die line matches, and the printed numbers are the engine's numbers.
//   node prove/carte_righe.mjs
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avvia } from '../server/server.mjs';
import { Partita, SIGLE } from '../server/partite.mjs';
import { caricaMotore } from '../motore/motore.mjs';
import { apriBrowser } from '../strumenti/browser.mjs';

const R = new URL('..', import.meta.url);
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('motore/' + f, R), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(new URL('motore/motore.wasm', R)));

const fazioni = [];
for (let a = 0; a < 9; a += 2) {
  const f = [SIGLE[a], SIGLE[(a + 1) % 9]];
  const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario: 1, lato: 0, contro: 'amico', nome: 'U', fazione: f[0] }, 'carte' + a, 1);
  for (const i of [0, 1]) { p.entra(i, 'x'); p.comando(i, { t: 'fazione', fazione: f[i] }); p.comando(i, { t: 'pronto' }); }
  const st = p.statici();
  for (const i of [0, 1]) if (!fazioni.some((z) => z.sigla === f[i])) fazioni.push({ sigla: f[i], carte: st.carte.fazioni[i].carte, nere: st.carte.fazioni[i].nere ?? null, tipi: st.carte.tipi });
}

const S = await avvia({ porta: 0, salvataggi: mkdtempSync(join(tmpdir(), 'carte-')), silenzioso: true });
const browser = await apriBrowser();
const pagina = await browser.newPage();
const errori = [];
pagina.on('pageerror', (e) => errori.push(e.stack));
await pagina.goto(S.locale);
const esito = await pagina.evaluate(async (fazioni) => {
  const m = await import('/carte.js');
  await m.preparaCarte();
  const difetti = [];
  let carte = 0, righeViste = 0, dadiVisti = 0;
  const SIM = ['wrath', 'strat', 'warp'];
  for (const fz of fazioni) {
    const liste = [['', fz.carte], ...(fz.nere ? [[' (nera)', fz.nere]] : [])];
    for (const [quale, lista] of liste) for (const [k, def] of lista.entries()) {
      // a black card is only ever shown for a unit that can ascend; leaders have none
      if (!def || (quale && def.u < 0)) continue;
      const el = m.carta(fz.sigla, k, { nera: !!quale });
      const { righe, dado } = m.celle(el);
      const chi = `${fz.sigla} ${def.nome}${quale}`;
      carte++;
      righeViste += righe.length;
      dadiVisti += dado.length;
      const nomi = righe.map((r) => r.nome);
      const prese = new Map();
      for (const [i, a] of def.azioni.entries()) {
        const n = m.nomeSullaCarta(a.nome, el);
        const riga = nomi.indexOf(n);
        if (riga < 0) { difetti.push(`${chi}: l’azione ${a.nome} non è stampata (${nomi.join(', ')})`); continue; }
        if (prese.has(riga)) difetti.push(`${chi}: ${a.nome} e ${def.azioni[prese.get(riga)].nome} sulla stessa cella`);
        prese.set(riga, i);
        const testo = righe[riga].el.firstElementChild.textContent.replace(/\s+/g, ' ').trim();
        const numero = testo.match(/\d+/)?.[0];
        if (numero !== undefined && a.x > 0 && Number(numero) !== a.x) difetti.push(`${chi}: ${a.nome} stampata con ${numero}, il gioco usa ${a.x}`);
        if (numero === undefined && a.x > 0) difetti.push(`${chi}: ${a.nome} senza numero sulla carta, il gioco usa ${a.x} («${testo}»)`);
      }
      for (const [j, n] of nomi.entries()) if (!prese.has(j)) difetti.push(`${chi}: la cella ${n} non ha un’azione nel gioco`);
      // a die line on an action the card does not have never applies (the approved decks switch one off this way)
      const su = def.su.filter((s) => s.idx < def.azioni.length);
      for (const s of su) if (!dado.some((d) => d.simbolo.includes(SIM[s.sym]))) difetti.push(`${chi}: la riga del dado ${SIM[s.sym]} (${s.nome}) non è stampata`);
      for (const d of dado) if (!su.some((s) => d.simbolo.includes(SIM[s.sym]))) difetti.push(`${chi}: la riga del dado ${d.simbolo} non ha un effetto nel gioco`);
    }
  }
  return { difetti, carte, righeViste, dadiVisti };
}, fazioni);
console.log(`${fazioni.length} fazioni, ${esito.carte} carte, ${esito.righeViste} celle, ${esito.dadiVisti} righe del dado`);
for (const d of esito.difetti) console.log('✗', d);
if (errori.length) console.log(errori.slice(0, 4).join('\n'));
console.log(`${esito.difetti.length + errori.length} difetti`);
await browser.close();
await S.chiudi();
process.exit(esito.difetti.length + errori.length ? 1 : 0);
