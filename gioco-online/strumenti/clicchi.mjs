// A turn move made the way a person makes it, with the functions of the page: a card, an entry of that card (printed
// cell, die line or button), then clicks on the board or on cards to repeat, all chosen at random.
// Used by the tests. A click sequence that leads nowhere is a block, and it throws.
import * as C from '../pagina/scelte.js';
import { chiavi } from '../pagina/parole.js';

/** The card as the dock shows it: ascended Chaos units play their black card. */
export function cartaDi(p, v, io, k) {
  const fz = p.statici().carte.fazioni[io], c = fz.carte[k];
  const ascesa = v.stato.lati[io].pedine.some((pd) => pd.ascesa && pd.u === c.u);
  return (ascesa ? fz.nere?.[k] : null) ?? c;
}

/** The entries of one card, as the dock offers them: { nome, cand }. A move without a card (WAAAGH!, Pain) is a button. */
export function voci(p, v, io, k, mosse) {
  if (k < 0) return mosse.map((o) => ({ nome: o.nome, cand: [o] }));
  const e = C.entrate(cartaDi(p, v, io, k), mosse, v.stato.lati[io].dado);
  const out = [...e.generiche].map(([nome, cand]) => ({ nome, cand }));
  const azioni = [...e.righe.keys()].map((riga) => ({ riga, su: false }));
  if (e.qualsiasi) for (const riga of e.conDado.keys()) azioni.push({ riga, su: true });
  else if (e.dado.length) azioni.push({ su: true });
  if (e.fuori.length) azioni.push({ fuori: true });
  for (const base of azioni) {
    const tutte = C.candidati(e, base), vs = C.varianti(tutte);
    for (const o of vs.length > 1 || base.fuori ? vs : [null]) {
      // as on the page: two identical pieces of a squad are one choice; all their moves keep their place on the card
      const tutte = C.candidati(e, o ? { ...base, variante: C.variante(o) } : base), cand = C.senzaGemelle(tutte, v.stato.lati[io].pedine).mosse;
      if (cand.length) out.push({ nome: cand[0].nome, cand, tutte });
    }
  }
  return out;
}

const forte = (voce) => voce.cand.some((o) => o.colpi || o.nome === 'Control');

/** The command the page would send after this random player's clicks, or null if it is not this player's turn. */
export function mossaColClic(p, v, io, r) {
  const o = v.opzioni;
  if (v.fase !== 'gioco' || v.tiro || v.domanda || v.dadoCoperto[io] || o?.fase !== 'turno') return null;
  const scegli = (a) => a[Math.floor(r() * a.length)];
  if (!o.opz.length || r() < 0.08) return { t: 'fine-turno' };
  const carte = new Map();
  for (const m of o.opz) (carte.get(m.carta) ?? carte.set(m.carta, []).get(m.carta)).push(m);
  const tutte = [...carte].flatMap(([k, mosse]) => voci(p, v, io, k, mosse));
  const coperte = new Set(tutte.flatMap((x) => (x.tutte ?? x.cand).map((m) => m.i)));
  const perse = o.opz.filter((m) => !coperte.has(m.i));
  if (perse.length) throw new Error(`mosse senza un posto sulla carta: ${perse.map((m) => m.nome).join(', ')}`);
  const attacchi = tutte.filter(forte);
  const voce = attacchi.length && r() < 0.7 ? scegli(attacchi) : scegli(tutte);
  let fatte = [];
  for (let n = 0; ; n++) {
    if (n > 12) throw new Error(`clic senza fine: ${voce.nome}`);
    const st = C.passo(voce.cand, fatte, (m) => chiavi(m, io, v.stato));
    if (st.fine) { if (!st.completi.length) throw new Error(`clic che non portano a niente: ${voce.nome} ${fatte.join(' ')}`); return comando(scegli(st.completi), r); }
    if (st.completi.length && r() < 0.3) return comando(scegli(st.completi), r);      // «basta così»
    fatte = [...st.fatte, C.idBase(scegli(st.chiedi))];
  }
}

/** What is picked after the board: recruits, the path, the units that come along. */
function comando(x, r) {
  const m = { t: 'mossa', i: x.i };
  if (x.reclute) {
    const libere = x.reclute.carte.flatMap(([k, n]) => Array(n).fill(k));
    m.reclute = [];
    while (m.reclute.length < x.reclute.max && libere.length) m.reclute.push(libere.splice(Math.floor(r() * libere.length), 1)[0]);
  }
  if (x.vie && r() < 0.5) m.via = x.vie[Math.floor(r() * x.vie.length)].via;
  // as on the page: no more companions than the tile has room for
  let posti = x.posti ?? 32;
  if (x.compagni) m.compagni = [...Array(32).keys()].filter((u) => (x.compagni >>> u & 1) && r() < 0.6 && posti-- > 0).reduce((t, u) => t + 2 ** u, 0);
  return m;
}
