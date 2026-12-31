// Every move the engine offers must be reachable by clicks: card, printed cell (or die line, or button), board.
// It plays random games and, at every turn, walks every click sequence with the same functions as the page.
// node prove/scelte.mjs [da] [a]
import { readFileSync } from 'node:fs';
import { caricaMotore } from '../motore/motore.mjs';
import { Partita, SIGLE, PRONTI } from '../server/partite.mjs';
import { mossaACaso, generatore } from '../strumenti/finto.mjs';
import { chiavi, SENZA_ATTORE } from '../pagina/parole.js';
import { entrate, candidati, variante, varianti, passo, strade, idBase } from '../pagina/scelte.js';

const R = new URL('..', import.meta.url);
const mazzi = ['mazzi_approvati.txt', 'correzioni_dalle_carte.txt'].map((f) => readFileSync(new URL('motore/' + f, R), 'utf8')).join('\n');
const modulo = await WebAssembly.compile(readFileSync(new URL('motore/motore.wasm', R)));
const [da = 0, a = 200] = process.argv.slice(2).map(Number);

// what a move does, without what the player is not asked to choose
function firma(o, via) {
  const coppia = ['Mine', 'Spawn', 'Markerlight'].includes(o.nome);
  const due = o.nome === 'Mine' || o.nome === 'Spawn' ? [o.tt, o.ct] : o.nome === 'Markerlight' ? [o.tu, o.tt] : null;
  return JSON.stringify([o.nome, o.riga, o.su, o.x, o.k2, o.k2 >= 0 ? o.x2 : 0, o.sq, o.costo, o.posto, SENZA_ATTORE.includes(o.nome) ? 0 : o.u,
    o.nome === 'Ready' ? o.maschera || 1 << o.tu : 0, coppia ? [...due].sort((p, q) => p - q) : [o.nome === 'Ready' ? 0 : o.tu, o.tt, o.ct], via]);
}

const difetti = new Map(), fuoriMappa = new Map();
const difetto = (che, dove) => { if (!difetti.has(che)) difetti.set(che, dove); };
let turni = 0, mosseViste = 0, clic = 0;
const piuClic = new Map();

function controlla(n, p, lato, v) {
  const fz = p.statici().carte.fazioni[lato];
  const l = v.stato.lati[lato];
  const opz = v.opzioni.opz;
  turni++;
  for (const k of new Set(opz.map((o) => o.carta))) {
    const ascesa = l.pedine.some((pd) => pd.ascesa && pd.u === fz.carte[k].u);
    const def = (ascesa ? fz.nere?.[k] : null) ?? fz.carte[k];
    const mosse = opz.filter((o) => o.carta === k);
    mosseViste += mosse.length;
    const e = entrate(def, mosse, l.dado);
    const azioni = [...Array(def.azioni.length).keys()].filter((i) => e.righe.has(i)).map((riga) => ({ riga, su: false }));
    for (const riga of e.righe.keys()) if (!(riga < def.azioni.length)) difetto(`${fz.sigla} ${def.nome}: riga ${riga} che la carta non ha`, `partita ${n}`);
    if (e.qualsiasi) for (const riga of e.conDado.keys()) azioni.push({ riga, su: true });
    else if (e.dado.length) {
      azioni.push({ su: true });
      for (const o of e.dado) if (!def.su.some((u) => u.sym === l.dado && u.idx === o.riga)) difetto(`${fz.sigla} ${def.nome}: ${o.nome} col dado senza riga del dado`, `partita ${n}`);
    }
    for (const nome of e.generiche.keys()) azioni.push({ generica: nome });
    if (e.fuori.length) azioni.push({ fuori: true });

    const raggiunte = new Set();
    for (const azione of azioni) {
      const tutte = candidati(e, azione);
      const vs = varianti(tutte);
      for (const una of vs.length > 1 ? vs.map((o) => ({ ...azione, variante: variante(o) })) : [azione]) {
        const cand = candidati(e, una);
        const viste = new Set();
        const segna = (completi, quanti) => {
          for (const s of strade(completi)) {
            const f = firma(s.x, s.via);
            raggiunte.add(f);
            // the click of the card and of the cell, then the board, then the path if asked
            const tot = 2 + quanti + (strade(completi).length > 1 ? 1 : 0) + (s.x.reclute ? 1 : 0) + (s.x.compagni > 0 ? 1 : 0) + (s.x.colpi?.length ? 1 : 0);
            const nome = `${fz.sigla} ${s.x.nome}`;
            if (tot > (piuClic.get(nome)?.tot ?? 0)) piuClic.set(nome, { tot, n });
          }
        };
        const esplora = (fatte, quanti) => {
          if (++clic > 5e7) throw new Error('troppi clic');
          const chiave = [...fatte].join(' ');
          if (viste.has(chiave)) return;
          viste.add(chiave);
          const st = passo(cand, fatte, (x) => chiavi(x, lato, v.stato));
          // clicks the page takes by itself are not counted
          if (st.completi.length) segna(st.completi, quanti);
          if (st.fine) return;
          for (const c of st.chiedi) {
            if (c.tipo === 'carta' && !l.giocate.includes(c.k)) difetto(`${fz.sigla} ${def.nome}: carta da ripetere che non è tra le giocate`, `partita ${n}`);
            // a piece that is not on the board cannot be touched: it needs a button
            if (c.tipo === 'pezzo' && !v.stato.lati[c.lato].pedine.some((pd) => pd.u === c.u)) fuoriMappa.set(`${fz.sigla} ${def.nome} ${c.chi}`, `partita ${n}, unità ${c.u}`);
            esplora([...st.fatte, idBase(c)], quanti + 1);
          }
        };
        esplora([], 0);
      }
    }
    for (const o of mosse) for (const via of o.vie ? o.vie.map((w) => w.via) : [o.via]) {
      if (!raggiunte.has(firma(o, via))) difetto(`${fz.sigla} ${o.nome} (riga ${o.riga}${o.su ? ' col dado' : ''}) non si può scegliere`, `partita ${n}, carta ${def.nome}, ${JSON.stringify({ u: o.u, posto: o.posto, tu: o.tu, tt: o.tt, ct: o.ct, x: o.x, k2: o.k2, via })}`);
    }
  }
}

for (let n = da; n < a; n++) {
  const scenario = PRONTI.scenari[n % PRONTI.scenari.length], f = [SIGLE[n % 9], SIGLE[(Math.floor(n / 9) + n) % 9]];
  const r = generatore(5000 + n);
  const p = Partita.nuova(await caricaMotore(modulo), mazzi, { scenario, lato: n % 2, contro: 'amico', nome: 'Uno', fazione: f[n % 2] }, 'x' + n, 7000 + n);
  for (const i of [0, 1]) { p.entra(i, 'x'); p.comando(i, { t: 'fazione', fazione: f[i] }); p.comando(i, { t: 'pronto' }); }
  for (let k = 0; k < 20000; k++) {
    let fatto = false;
    for (const i of [0, 1]) {
      const v = p.vista(i);
      if (v.opzioni?.fase === 'turno' && v.opzioni.opz.length) controlla(n, p, i, v);
      const m = mossaACaso(v, p.statici(), i, r);
      if (!m) continue;
      const esito = p.comando(i, m);
      if (esito?.errore) throw new Error(`partita ${n}: mossa rifiutata: ${esito.errore}`);
      fatto = true; break;
    }
    if (!fatto) break;
  }
}

console.log(`${a - da} partite, ${turni} momenti di scelta, ${mosseViste} mosse controllate`);
console.log('mosse che chiedono più di 4 clic, dadi compresi:', [...piuClic].filter(([, x]) => x.tot > 4).map(([nome, x]) => `${nome} ${x.tot}`).join(', ') || 'nessuna');
console.log('pedine fuori mappa da scegliere con un bottone:', fuoriMappa.size, [...fuoriMappa].slice(0, 8).map((x) => x.join(' (') + ')').join('; '));
for (const [che, dove] of [...difetti].sort()) console.log('✗', che, '—', dove);
console.log(`${difetti.size} difetti`);
process.exit(difetti.size ? 1 : 0);
