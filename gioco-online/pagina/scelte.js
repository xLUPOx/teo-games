// The clicks of a card: the entries it offers (a printed cell, the Fate Die line, a button) and, for each entry,
// which clicks lead to which move. Pure functions: the table and the tests use the same ones.

export const GENERICHE = ['Ready self', 'Hunker', 'Skip'];

/** What tells apart two moves of the same entry that no click on the board can tell: it is chosen on a button. */
export const variante = (o) => [o.nome, o.k2, o.k2 >= 0 ? o.x2 : '', o.x, o.sq, o.costo].join('|');
export const varianti = (mosse) => [...new Map(mosse.map((o) => [variante(o), o])).values()];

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

/**
 * What the player must click next among the moves, after the clicks already made; keys(x) gives the clicks of a move.
 * { fine: true, completi } when nothing more can be clicked, or { chiedi, mosse, completi, fatte }.
 * completi: the moves that the clicks made so far are enough for.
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
    return { chiedi: [...prossime.values()], mosse: c.map((z) => z.x), completi, fatte };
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
