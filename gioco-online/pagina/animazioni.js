// What moves between two pictures of the table: cards drawn slide from the deck, cards that leave the hand fly to their
// pile, the card the other player plays is shown turning up. Only decoration: nothing waits for it, nothing of it can be
// clicked, and «reduce motion» stills it.

const fermo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const centro = (r) => [r.left + r.width / 2, r.top + r.height / 2];
const chiavi = (bottoni) => { const conta = new Map(); return bottoni.map((b) => { const k = b.dataset.k, n = conta.get(k) ?? 0; conta.set(k, n + 1); return [`${k}#${n}`, b]; }); };
const mie = (tavolo) => [...tavolo.querySelectorAll('.g-mano .g-carta-mano')];
const pila = (tavolo, quale, nome) => [...tavolo.querySelectorAll(`${quale} .g-pila`)].find((x) => x.textContent.includes(nome))?.getBoundingClientRect() ?? null;

/** Where the cards are now: to be called before the table is drawn again. */
export function fotografa(tavolo) {
  return {
    carte: new Map(chiavi(mie(tavolo)).map(([k, b]) => [k, { rect: b.getBoundingClientRect(), nodo: b.firstElementChild }])),
    dorsi: tavolo.querySelectorAll('.g-mano-sua .g-dorso-mini').length,
  };
}

// a card that is no longer anywhere flies away as a picture of itself
function fantasma(nodo, da, a) {
  const f = document.createElement('div');
  f.className = 'g-fantasma';
  f.style.cssText = `left:${da.left}px;top:${da.top}px;width:${da.width}px;height:${da.height}px`;
  f.append(nodo.cloneNode(true));
  document.body.append(f);
  const [x0, y0] = centro(da), [x1, y1] = centro(a);
  f.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(x1 - x0) * .6}px, ${(y1 - y0) * .6 - 30}px) scale(.6) rotate(6deg)`, opacity: .9, offset: .6 }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(.15) rotate(12deg)`, opacity: 0 }], { duration: 460, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
  setTimeout(() => f.remove(), 520);
}

/** Moves what changed since the picture; returns how many cards arrived and how many left. */
export function muovi(tavolo, prima) {
  const ora = chiavi(mie(tavolo)), restano = new Set();
  let arrivate = 0;
  const mazzo = pila(tavolo, '.g-mie-pile', 'Mazzo');
  for (const [chiave, b] of ora) {
    const vecchia = prima.carte.get(chiave), r = b.getBoundingClientRect();
    if (vecchia) {
      restano.add(chiave);
      const dx = vecchia.rect.left - r.left;
      if (!fermo() && Math.abs(dx) > 6) b.animate([{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], { duration: 240, easing: 'cubic-bezier(.3,.7,.3,1)', composite: 'add' });
    } else if (mazzo) {
      const [x0, y0] = centro(mazzo), [x1, y1] = centro(r);
      if (!fermo()) b.animate([{ transform: `translate(${x0 - x1}px, ${y0 - y1}px) scale(.3) rotate(-9deg)` }, { transform: 'translate(0, 0) scale(1) rotate(0)' }], { duration: 360, delay: arrivate * 70, easing: 'cubic-bezier(.2,.75,.25,1)', composite: 'add', fill: 'backwards' });
      arrivate++;
    }
  }
  const lasciate = [...prima.carte].filter(([chiave]) => !restano.has(chiave));
  const arrivo = pila(tavolo, '.g-mie-pile', 'Giocate') ?? pila(tavolo, '.g-mie-pile', 'Scarti');
  if (arrivo && !fermo()) for (const [, v] of lasciate.slice(0, 5)) fantasma(v.nodo, v.rect, arrivo);
  // the other player's new cards come from their deck
  const sue = [...tavolo.querySelectorAll('.g-mano-sua .g-dorso-mini')];
  const suoMazzo = pila(tavolo, '.g-pile-sue', 'Mazzo');
  if (suoMazzo && !fermo()) sue.slice(prima.dorsi).forEach((d, i) => { const [x0, y0] = centro(suoMazzo), [x1, y1] = centro(d.getBoundingClientRect()); d.animate([{ transform: `translate(${x0 - x1}px, ${y0 - y1}px) scale(.5)` }, { transform: 'none' }], { duration: 340, delay: i * 70, easing: 'ease-out', fill: 'backwards' }); });
  return { arrivate, lasciate: lasciate.length };
}

/** The card the other player has just played: it turns up from their hand and stays a moment beside the map. */
export function giocata(scatola, carta, da) {
  scatola.closest('.g-tavolo').querySelector('.g-giocata')?.remove();
  const g = document.createElement('div');
  g.className = 'g-giocata';
  g.append(carta);
  scatola.append(g);
  if (!fermo() && da) {
    const [x0, y0] = centro(da), [x1, y1] = centro(g.getBoundingClientRect());
    g.animate([{ transform: `translate(${x0 - x1}px, ${y0 - y1}px) scale(.35) rotateY(90deg)`, opacity: .4 }, { transform: 'translate(0, 0) scale(1) rotateY(0)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.75,.25,1)' });
  }
  setTimeout(() => {
    if (fermo()) return g.remove();
    g.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(12px) scale(.92)' }], { duration: 320, fill: 'forwards' });
    setTimeout(() => g.remove(), 340);
  }, 1700);
}

/** Two cards turned face up together, when the bids are revealed. */
export function gira(carte) {
  if (!fermo()) carte.forEach((c) => c.animate([{ transform: 'rotateY(90deg) translateY(-14px)' }, { transform: 'rotateY(0) translateY(0)' }], { duration: 380, delay: 120, easing: 'cubic-bezier(.2,.7,.3,1.1)', fill: 'backwards' }));
}
