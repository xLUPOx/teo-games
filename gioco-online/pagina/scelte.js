// The clicks of a card: the entries it offers (a printed cell, the Fate Die line, a button) and, for each entry,
// which clicks lead to which move. Pure functions: the table and the tests use the same ones.

export const GENERICHE = ['Ready self', 'Hunker', 'Skip'];

/** What tells apart two moves of the same entry that no click on the board can tell: it is chosen on a button. */
export const variante = (o) => [o.nome, o.k2, o.k2 >= 0 ? o.x2 : '', o.x, o.sq, o.costo].join('|');
export const varianti = (mosse) => [...new Map(mosse.map((o) => [variante(o), o])).values()];

/**
 * The variant taken for granted when a cell gives more than one: moving one unit rather than the whole group,
 * repositioning with the first of the card's two attacks. The others stay one click away, on their buttons.
 * Never where the choice costs Waaagh! or Pain points, or where there is nothing to click on the board after it.
 */
export function sottintesa(mosse) {
  const vs = varianti(mosse);
  if (vs.length < 2 || vs.some((o) => o.costo || !['Move', 'Group Move', 'Reposition'].includes(o.nome))) return null;
  return variante(vs.find((o) => o.nome !== 'Group Move'));
}

/**
 * The entries of one card with its possible moves.
 * def: the card as printed; sim: the symbol the player's Fate Die shows.
 */
export function entrate(def, mosse, sim) {
  // the die line that upgrades any action of the card (Dark Gods): the player taps it, then the action
  const qualsiasi = def.su.some((u) => u.sym === sim && u.idx < 0);
  const righe = new Map(), conDado = new Map(), dado = [], generiche = new Map(), fuori = [];
  const metti = (m, k, o) => (m.get(k) ?? m.set(k, []).get(k)).push(o);
  for (const o of mosse) {
    if (GENERICHE.includes(o.nome)) metti(generiche, o.nome, o);
    else if (o.riga < 0) fuori.push(o);
    else if (!o.su) metti(righe, o.riga, o);
    else if (qualsiasi) metti(conDado, o.riga, o);
    else dado.push(o);
  }
  return { righe, conDado, dado, generiche, fuori, qualsiasi };
}

/** A move without what tells which of two pieces makes it (and who of the two may follow). */
export const senzaNome = (o, due) => ({ ...o, i: 0, u: 0, compagni: o.compagni > 0 ? o.compagni & ~due : o.compagni });

/**
 * Two pieces of the same squad on the same tile and in the same state, offered the very same moves, are one choice:
 * the first stands for both, so nobody is asked to pick between them. Returns the moves and who stands for whom.
 */
export function senzaGemelle(mosse, pedine) {
  const unita = [...new Set(mosse.map((o) => o.u))].filter((u) => u >= 0).sort((a, b) => a - b);
  const al = new Map();                       // twin -> the piece that stands for it
  if (unita.length < 2) return { mosse, al };
  const stato = (u) => { const p = pedine.find((z) => z.u === u); if (!p) return 'fuori'; const { u: _, nome, ...resto } = p; return JSON.stringify(resto); };
  const firma = (u, due) => mosse.filter((o) => o.u === u).map((o) => JSON.stringify(senzaNome(o, due))).sort().join();
  for (let n = 0; n < unita.length; n++) for (let m = n + 1; m < unita.length; m++) {
    const [a, b] = [unita[n], unita[m]];
    const due = (1 << a) | (1 << b);
    if (!al.has(a) && !al.has(b) && stato(a) === stato(b) && firma(a, due) === firma(b, due)) al.set(b, a);
  }
  return { mosse: al.size ? mosse.filter((o) => !al.has(o.u)) : mosse, al };
}

/** The moves of the chosen entry: { riga, su } or { generica } or { fuori: true }, with `variante` once a button has picked one. */
export function candidati(e, azione) {
  if (!azione) return [];
  const c = azione.generica ? e.generiche.get(azione.generica) ?? []
    : azione.fuori ? e.fuori
      : !azione.su ? e.righe.get(azione.riga) ?? []
        : e.qualsiasi ? e.conDado.get(azione.riga) ?? [] : e.dado;
  return azione.variante ? c.filter((o) => variante(o) === azione.variante) : c;
}

export const idBase = (k) => (k.tipo === 'carta' ? 'c' + k.k : k.id);

/** The clicks a move still needs after those already made, or null if they are not its clicks. */
export function restanti(lista, fatte) {
  const r = [...lista];
  for (const f of fatte) {
    let i = 0;
    // clicks marked free may come in any order (two mines, the units to stand up)
    if (r[0]?.libera) while (i < r.length - 1 && r[i + 1].libera && idBase(r[i]) !== f) i++;
    if (!r[i] || idBase(r[i]) !== f) return null;
    r.splice(i, 1);
  }
  return r;
}

// which piece acts, and by which tile it enters: these clicks can be left to a later one that settles them
const SALTABILI = ['attore', 'ingresso'];

/** Later clicks that can be made at once, because only one piece and one entry tile lead to them; the others say why not. */
function scorciatoie(rimaste, prossime) {
  const avanti = new Map();
  for (const r of rimaste) {
    let n = 0;
    while (n < r.length && SALTABILI.includes(r[n].chi)) n++;
    if (!n || n === r.length) continue;
    const id = idBase(r[n]), prima = r.slice(0, n).map(idBase);
    if (prossime.has(id)) continue;                          // a click of this step keeps its meaning
    const gia = avanti.get(id);
    if (gia === undefined) avanti.set(id, { k: r[n], fatte: prima });
    else if (!gia.contesa && gia.fatte.join() !== prima.join()) {              // two ways to it: ask which
      const pezzi = (f) => f.filter((x) => x.startsWith('p')).join();
      avanti.set(id, { contesa: pezzi(gia.fatte) !== pezzi(prima) ? 'attore' : 'ingresso' });
    }
  }
  return avanti;
}

/**
 * What the player must click next among the moves, after the clicks already made; keys(x) gives the clicks of a move.
 * { fine: true, completi } when nothing more can be clicked, or { chiedi, mosse, completi, fatte, avanti, contese }.
 * completi: the moves that the clicks made so far are enough for. avanti: later clicks that can be made at once, each
 * with the clicks it stands for. contese: later clicks that need the piece ('attore') or the entry tile first.
 */
export function passo(mosse, fatte, keys) {
  for (;;) {
    const c = mosse.map((x) => ({ x, r: restanti(keys(x), fatte) })).filter((z) => z.r);
    const completi = c.filter((z) => !z.r.length).map((z) => z.x);
    const prossime = new Map();
    for (const { r } of c) {
      if (!r.length) continue;
      if (!r[0].libera) prossime.set(idBase(r[0]), r[0]);
      else for (const k of r) { if (!k.libera) break; prossime.set(idBase(k), k); }
    }
    if (!prossime.size) return { fine: true, completi, fatte };
    const [primo] = prossime.values();
    // the piece that acts, and the tile it enters, are taken by themselves when there is only one
    if (prossime.size === 1 && !completi.length && (primo.chi === 'attore' || primo.chi === 'ingresso')) { fatte = [...fatte, idBase(primo)]; continue; }
    const avanti = scorciatoie(c.map((z) => z.r), prossime);
    return {
      chiedi: [...prossime.values()], mosse: c.map((z) => z.x), completi, fatte,
      avanti: [...avanti.values()].filter((v) => !v.contesa), contese: new Map([...avanti].filter(([, v]) => v.contesa).map(([id, v]) => [id, v.contesa])),
    };
  }
}

/** The different paths among moves that the same clicks lead to: they cross and scout different tiles. */
export function strade(mosse) {
  const out = new Map();
  for (const x of mosse) for (const v of x.vie ?? [{ via: x.via }]) {
    const k = v.via.join(',');
    if (!out.has(k)) out.set(k, { x, via: v.via, alternativa: !!x.vie, mine: v.mine, overwatch: v.overwatch, portale: v.portale });
  }
  return [...out.values()];
}
