// The user's cards in the game: built by the functions of the cards page itself (carte/fonte.js), with its styles
// (carte/carte.css). The game only adds highlights on top. Every card is laid out once at 360 px and then copied: all
// its sizes are relative to its width, so a copy is the same card at any size.
import { fonte, DEFS } from './carte/fonte.js';
import { carica } from './dati.js';

const F = fonte();
const modelli = new Map();
let mappa = null, banco = null;

export async function preparaCarte() {
  if (banco) return;
  mappa = await carica('carte/mappa');
  const disegni = document.createElement('div');
  disegni.innerHTML = DEFS;
  document.body.prepend(disegni.firstElementChild);
  banco = document.createElement('div');
  banco.setAttribute('aria-hidden', 'true');
  banco.style.cssText = 'position:absolute;left:-10000px;top:0;width:360px;visibility:hidden';
  document.body.append(banco);
  // the layout measures the words: the fonts must be there first
  await Promise.all(['400 20px "Saira Stencil One"', '400 20px "Zilla Slab"', '500 20px "Zilla Slab"', '600 20px "Zilla Slab"', '700 20px "Zilla Slab"', 'italic 500 20px "Zilla Slab"'].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
}

const fazione = (sigla) => F.factions.find((f) => f.id === mappa[sigla].pagina);
/** Faction colours, the same CSS variables the cards page sets on each faction. */
export const colori = (sigla) => F.vars(fazione(sigla).th);
export const temaFazione = (sigla) => fazione(sigla).th;
export const nomeFazione = (sigla) => fazione(sigla).name;

function htmlCarta(sigla, id, nera) {
  const fz = fazione(sigla), m = mappa[sigla];
  let quale = m.carte[id];
  if (nera && m.nere[id] !== undefined) quale = m.nere[id];
  if (quale === 'fog') return F.card(F.fog(fz.id), fz.cards.length).replace('class="card', 'class="fogc card');
  if (quale === 'lowm') return F.card(F.lowm[fz.id], fz.cards.length + 1).replace('class="card', 'class="fogc card');
  return F.card(fz.cards[quale], quale);
}

function scatola(sigla, html) {
  const d = document.createElement('div');
  d.className = 'tue';
  d.style.cssText = colori(sigla);
  d.innerHTML = html;
  return d;
}

function modello(chiave, sigla, html) {
  let m = modelli.get(chiave);
  if (!m) {
    m = scatola(sigla, html());
    banco.append(m);
    F.fit(m);
    m.remove();
    modelli.set(chiave, m);
  }
  return m.cloneNode(true);
}

/** A card of the engine (faction, number, black side of an ascended unit) as a new element: div.tue > div.slot > article.card */
export function carta(sigla, id, { nera = false } = {}) {
  return modello(`${sigla}:${id}:${nera && mappa[sigla].nere[id] !== undefined}`, sigla, () => htmlCarta(sigla, id, nera));
}

/** The first card of a faction as the cards page lists them, its hero: for the title screen. */
export function primaCarta(sigla) {
  const fz = fazione(sigla);
  return modello(`raccolta:${sigla}:0`, sigla, () => F.card(fz.cards[0], 0));
}

/** Every card of a faction as the cards page lists them, plus Fog of War and Low Morale: for the documents panel. */
export function raccolta(sigla) {
  const fz = fazione(sigla);
  const lista = fz.cards.map((c, i) => () => F.card(c, i));
  lista.push(() => F.card(F.fog(fz.id), fz.cards.length).replace('class="card', 'class="fogc card'));
  if (F.lowm[fz.id]) lista.push(() => F.card(F.lowm[fz.id], fz.cards.length + 1).replace('class="card', 'class="fogc card'));
  return lista.map((html, i) => modello(`raccolta:${sigla}:${i}`, sigla, html));
}
export const SIGLE = ['SM', 'ORK', 'NEC', 'DRU', 'TAU', 'CHA', 'AEL', 'TYR', 'AM'];

/** The faction sheet outside the deck (WAAAGH!, Pain, Dark Gods), or null. */
export function scheda(sigla) {
  const html = { ORK: F.aid, DRU: F.pain, CHA: F.favor }[sigla];
  return html ? scatola(sigla, html) : null;
}

/**
 * The printed cells of a card, for clicking: each action row of the card by its name, and each Fate Die line by its symbol.
 * The card decides the order of the rows, so they are found by name, never by position.
 */
export function celle(elemento) {
  const righe = [...elemento.querySelectorAll('.low .a')].map((a) => ({
    el: a,
    nome: a.firstElementChild.firstChild?.textContent.trim() ?? '',
  }));
  const dado = [...elemento.querySelectorAll('.over p.die')].map((p) => ({
    el: p,
    simbolo: p.querySelector('svg')?.getAttribute('class') ?? '',
  }));
  return { righe, dado };
}

/** The rows of the card that stand for an action of the engine. */
export function nomeSullaCarta(nomeMotore, elemento) {
  const nomi = celle(elemento).righe.map((r) => r.nome);
  if (nomeMotore === 'Oath') return 'Oath of Moment';
  if ((nomeMotore === 'Move' || nomeMotore === 'Group Move') && nomi.includes('Group Move')) return 'Group Move';
  if (nomeMotore === 'Bomb' && !nomi.includes('Bomb')) return 'Blast';
  return nomeMotore;
}
