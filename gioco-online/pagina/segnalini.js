// Tokens of the game, drawn from scratch in the style of the Undaunted pieces (thick cardboard discs, stencil names,
// shields and squad letters). The only art is that of the user's cards: each piece carries the drawing of its card.
// Colours, shadows and the colour-blind palette come from the variables of stile.css.
import { fonte } from './carte/fonte.js';
import { carica } from './dati.js';

const F = fonte();
let mappa = null, misura = null;
const scatole = new Map();

export async function preparaSegnalini() {
  if (misura) return;
  mappa = await carica('carte/mappa');
  const d = document.createElement('div');
  d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <clipPath id="g-disco"><circle r="47"/></clipPath>
    <radialGradient id="g-ombra-disco"><stop offset=".72" stop-color="#140f08" stop-opacity=".55"/><stop offset="1" stop-color="#140f08" stop-opacity="0"/></radialGradient>
    <radialGradient id="g-lucido" cx=".32" cy=".24" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></radialGradient>
    <radialGradient id="g-nube"><stop offset="0" stop-color="#8b929a"/><stop offset=".55" stop-color="#4b5159"/><stop offset="1" stop-color="#2a2d33"/></radialGradient>
  </defs></svg>`;
  document.body.prepend(d.firstElementChild);
  misura = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  misura.setAttribute('width', '360'); misura.setAttribute('height', '230');
  misura.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden';
  document.body.append(misura);
}

const PAGINA = (sigla) => F.factions.find((f) => f.id === mappa[sigla].pagina);
export const tema = (sigla) => { const t = PAGINA(sigla).th; return `--f:${t[0]};--g:${t[1]};--d:${t[3]};--m:${t[4]};--b:${t[5]}`; };
export const coloreFazione = (sigla) => PAGINA(sigla).th[0];

// the box of a drawing, to centre it
function scatola(chiave, contenuto) {
  let b = scatole.get(chiave);
  if (!b) {
    misura.innerHTML = `<g>${contenuto}</g>`;
    const r = misura.firstElementChild.getBBox();
    b = { x: r.x, y: r.y, w: r.width || 1, h: r.height || 1 };
    scatole.set(chiave, b);
    misura.innerHTML = '';
  }
  return b;
}
function disegno(chiave, contenuto, cx, cy, largo, alto) {
  const b = scatola(chiave, contenuto);
  const z = Math.min(largo / b.w, alto / b.h);
  return `<g transform="translate(${(cx - z * (b.x + b.w / 2)).toFixed(2)} ${(cy - z * (b.y + b.h / 2)).toFixed(2)}) scale(${z.toFixed(4)})">${contenuto}</g>`;
}

/** The page card whose drawing a unit uses: among the cards of the unit, the one with most copies. */
export function cartaDellUnita(sigla, carteMotore, slot, nera = false) {
  const m = mappa[sigla];
  const elenco = carteMotore.filter((c) => c.u === slot && (!nera || m.nere[c.id] !== undefined));
  elenco.sort((a, b) => b.n - a.n || a.id - b.id);
  const c = elenco[0];
  return c ? PAGINA(sigla).cards[nera ? m.nere[c.id] : m.carte[c.id]] : null;
}

function nomeSuPedina(nome) {
  const n = nome.replace(/ #\d+$/, '').replace(/ [AB]$/, '').toUpperCase();
  if (n.length <= 9) return [{ t: n, s: 13.5 }];
  const parole = n.split(' ');
  if (parole.length === 1) return [{ t: n, s: Math.max(9, 13.5 * 9 / n.length) }];
  // two lines, split where the two halves are closest in length
  let meglio = null;
  for (let i = 1; i < parole.length; i++) { const a = parole.slice(0, i).join(' '), b = parole.slice(i).join(' '); const d = Math.max(a.length, b.length); if (!meglio || d < meglio.d) meglio = { d, a, b }; }
  const s = Math.min(10.5, 10.5 * 10 / meglio.d);
  return [{ t: meglio.a, s }, { t: meglio.b, s }];
}

const SCUDO = 'M0-9l8 2.6v6.400C8 5 4.500 8 0 10-4.500 8-8 5-8 0v-6.400z';
function lettera(x, y, sq, r = 10) {
  const l = { 1: 'A', 2: 'B', 4: 'C' }[sq];
  return l ? `<g transform="translate(${x} ${y})"><circle r="${r}" style="fill:var(--g-sq${l})" stroke="#fff" stroke-width="1.500"/><text class="g-stencil" y="${(r * .53).toFixed(1)}" font-size="${(r * 1.47).toFixed(1)}" text-anchor="middle" fill="#fff">${l}</text></g>` : '';
}

/**
 * A unit piece. lato 0 (Player 1) prints in faction colour on paper; lato 1 (Player 2) prints white on the faction colour.
 * sq: 1 A, 2 B, 4 C, 3 both A and B, 0 none.
 */
export function pedina({ sigla, nome, sq = 0, df = 0, carta, lato = 0, soppressa = false, rotta = false, ascesa = false }) {
  const pieno = lato === 1;
  const fondo = pieno ? 'color-mix(in srgb, var(--f) 90%, #000)' : 'var(--g-pedina-carta)';
  const inchiostro = pieno ? '#fff' : 'color-mix(in srgb, var(--f) 72%, #000)';
  const arte = carta ? `${ascesa && F.back[carta.t] ? F.back[carta.t] : ''}<g class="pic">${F.pic[carta.p]}</g>` : '';
  const righe = nomeSuPedina(nome);
  const yNome = righe.length === 1 ? [18] : [13, 23];
  const lettere = sq === 3 ? lettera(8, 35, 1, 9.4) + lettera(26, 31, 2, 9.4) : sq ? lettera(14, 34, sq) : '';
  const xScudo = sq === 3 ? -15 : sq ? -12 : 0;
  return `<svg class="g-pedina${soppressa ? ' g-soppressa' : ''}${rotta ? ' g-rotta' : ''}" viewBox="-52 -52 104 112" role="img" aria-label="${nome}${soppressa ? ', soppressa' : ''}${rotta ? ', in rotta' : ''}" style="${tema(sigla)}">
<circle r="53" cx="2" cy="7" fill="url(#g-ombra-disco)"/><circle r="48" cy="7" fill="#6d5b40"/><circle r="48" cy="5" fill="#8c7753"/><circle r="48" style="fill:${ascesa ? '#1c0b0c' : 'var(--g-pedina-carta)'}"/>
<g clip-path="url(#g-disco)">
<ellipse cx="3" cy="-17" rx="37" ry="23" style="fill:var(--m)" opacity=".42"/><ellipse cx="-13" cy="-8" rx="25" ry="15" style="fill:var(--m)" opacity=".30"/>
${carta ? `<g class="g-pedina-arte">${disegno(`u:${sigla}:${carta.p}:${ascesa}`, arte, 0, -20, 64, 38)}</g>` : ''}
<g class="g-pedina-fascia"><rect x="-50" y="1.500" width="100" height="53" style="fill:${fondo}"/><rect x="-50" y="0" width="100" height="2" style="fill:var(--f)"/></g>
</g>
${soppressa ? righeSoppressa(lato) : ''}
${righe.map((r, i) => `<text class="g-stencil g-pedina-nome" y="${yNome[i]}" font-size="${r.s.toFixed(1)}" text-anchor="middle" style="fill:${inchiostro}">${r.t}</text>`).join('')}
<g class="g-pedina-bassi">${df ? `<g transform="translate(${xScudo} 34) scale(1.2)"><path d="${SCUDO}" style="fill:${pieno ? '#fff' : 'color-mix(in srgb, var(--f) 80%, #000)'}"/><text class="g-stencil" y="4.600" font-size="13.500" text-anchor="middle" style="fill:${pieno ? 'color-mix(in srgb, var(--f) 72%, #000)' : '#fff'}">${df}</text></g>` : ''}
${lettere}</g>
<circle r="47" fill="url(#g-lucido)" pointer-events="none"/><path d="M-45.500 10A46.500 46.500 0 0 1 10-45.500" fill="none" stroke="#fffdf2" stroke-opacity=".75" stroke-width="2"/><path d="M45.500-10A46.500 46.500 0 0 1-10 45.500" fill="none" stroke="#1a1208" stroke-opacity=".35" stroke-width="2"/>
${rotta ? rottaSegno() : ''}
</svg>`;
}
const righeSoppressa = (lato) => `<g clip-path="url(#g-disco)" class="g-righe-${lato + 1}" transform="rotate(45)">${Array.from({ length: 11 }, (_, i) => `<rect x="${-62 + i * 12}" y="-70" width="4.500" height="140"/>`).join('')}</g><circle r="46.500" fill="none" stroke="${lato ? '#fff' : 'var(--f)'}" stroke-width="2.500" stroke-dasharray="7 5"/>`;
const rottaSegno = () => `<g transform="translate(14 -34)"><path d="M0-12V30" stroke="#3b3326" stroke-width="3.600" stroke-linecap="round"/><path d="M2-11c9-5 15 4 27 0 0 7-1 13 0 20-12 4-18-5-27 0z" fill="#fbf8ef" stroke="#3b3326" stroke-width="2"/></g>`;

/** One-colour emblem of a faction, made from the drawing of its hero card. */
export function emblema(sigla, colore, fondo, cx = 0, cy = 0, largo = 56) {
  const eroe = PAGINA(sigla).cards.find((k) => k.h && !k.z);
  return `<g class="g-emblema" style="--g-emblema:${colore};--g-emblema-fondo:${fondo}">${disegno(`e:${sigla}`, `<g class="pic">${F.pic[eroe.p]}</g>`, cx, cy, largo, largo)}</g>`;
}
const BINOCOLO = '<path d="M-23-14h14l3 8h12l3-8h14l6 25a13 13 0 01-25 5l-1-7H-1l-1 7a13 13 0 01-25-5zm2-9h10v7h-10zm32 0h10v7h-10z"/><circle cx="-15" cy="12" r="6.500" style="fill:var(--g-fondo-segno)"/><circle cx="15" cy="12" r="6.500" style="fill:var(--g-fondo-segno)"/>';

const disco = (sigla, lato, dentro, etichetta, r = 46) => {
  const pieno = lato === 1;
  return `<svg class="g-segnalino" viewBox="-52 -52 104 107" role="img" aria-label="${etichetta}" style="${tema(sigla)};--g-fondo-segno:${pieno ? 'var(--f)' : 'var(--g-pedina-carta)'}"><circle r="${r}" cy="6" fill="#6d5b40"/><circle r="${r}" cy="4" style="fill:var(--g-bordo-cartone)"/><circle r="${r}" style="fill:${pieno ? 'var(--f)' : 'var(--g-pedina-carta)'}"/><circle r="${r - 4}" fill="none" stroke="${pieno ? '#fff' : 'var(--f)'}" stroke-opacity=".35" stroke-width="1.500"/>${dentro}</svg>`;
};

/** Control marker: binoculars on the explored side, the faction emblem on the controlled side. */
export function controllo(sigla, lato, controllato) {
  const c = lato === 1 ? '#fff' : 'var(--f)';
  const fondo = lato === 1 ? 'var(--f)' : 'var(--g-pedina-carta)';
  return disco(sigla, lato, controllato ? emblema(sigla, c, fondo, 0, 0, 60) : `<g style="fill:${c}">${BINOCOLO}</g>`, controllato ? 'controllata' : 'scoperta');
}

/** Initiative: a larger disc with laurel round the emblem, one face for each side. */
export function iniziativa(sigla, lato) {
  const c = lato === 1 ? '#fff' : 'var(--f)', fondo = lato === 1 ? 'var(--f)' : 'var(--g-pedina-carta)';
  const foglie = [];
  for (const verso of [-1, 1]) for (let i = 0; i < 7; i++) {
    const gradi = 162 - i * 21, a = gradi * Math.PI / 180;
    for (const [r, fuori] of [[39, 34], [31, -34]]) {
      const x = verso * r * Math.sin(a), y = -r * Math.cos(a);
      foglie.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.600" ry="6" transform="rotate(${(verso * (gradi - 90 + fuori)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`);
    }
  }
  return disco(sigla, lato, `<g style="fill:${c}">${foglie.join('')}</g><path d="M-10 33q10 8 20 0" fill="none" stroke-width="3.500" stroke-linecap="round" style="stroke:${c}"/>${emblema(sigla, c, fondo, 0, -1, 34)}`, 'iniziativa', 49);
}

/** Where recruits enter: a rounded square with an arrow coming in, and under it ALL or the letter of the squad. */
export function entrata(sigla, lato, squadre) {
  const pieno = lato === 1, c = pieno ? '#fff' : 'var(--f)';
  const chi = !squadre || squadre === 3 ? `<text class="g-stencil" y="33" font-size="33" text-anchor="middle" style="fill:${c}">ALL</text>` : lettera(0, 21, squadre, 19);
  const freccia = `<path d="M-10-36H10V-19H23L0 3-23-19H-10z" style="fill:${c}"/>`;
  const titolo = !squadre || squadre === 3 ? 'Da qui entrano le reclute' : `Da qui entrano le reclute della squadra ${{ 1: 'A', 2: 'B', 4: 'C' }[squadre] ?? ''}`;
  return `<svg class="g-segnalino g-entrata" viewBox="-52 -52 104 107" role="img" aria-label="entrata" style="${tema(sigla)}"><title>${titolo}</title><rect x="-43" y="-40" width="86" height="87" rx="14" style="fill:var(--g-bordo-cartone)"/><rect x="-43" y="-43" width="86" height="87" rx="14" style="fill:${pieno ? 'var(--f)' : 'var(--g-pedina-carta)'}"/>${freccia}${chi}</svg>`;
}

/** Objective: swallow-tailed flag, the number in a circle with as many rings as points. */
export function obiettivo(punti) {
  const anelli = Array.from({ length: Math.min(punti, 3) }, (_, i) => `<circle cx="-7" cy="0" r="${20 + i * 5}" fill="none" stroke="#fffaf0" stroke-width="2.200"/>`).join('');
  return `<svg class="g-obiettivo" viewBox="-52 -40 104 83" role="img" aria-label="obiettivo ${punti}"><path d="M-48-34H48L30 0l18 34h-96z" transform="translate(0 4)" style="fill:var(--g-bordo-cartone)"/><path d="M-48-34H48L30 0l18 34h-96z" style="fill:var(--g-bandiera)"/>${anelli}<text class="g-stencil" x="-7" y="11" font-size="31" text-anchor="middle" fill="#fffaf0">${punti}</text></svg>`;
}

/** The white rout flag alone (the same for a Fallen Necron). */
export const rotta = () => `<svg class="g-segnalino" viewBox="-30 -50 104 107" role="img" aria-label="in rotta">${rottaSegno()}</svg>`;

/** Overwatch: a crosshair disc with four knobs, 3 in the middle, the squad letter. */
export function overwatch(sigla, lato, sq = 0) {
  const pieno = lato === 1, c = pieno ? '#fff' : 'var(--f)', fondo = pieno ? 'var(--f)' : 'var(--g-pedina-carta)';
  const bottoni = [[0, -43], [43, 0], [0, 43], [-43, 0]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" style="fill:${fondo}"/>`).join('');
  return `<svg class="g-segnalino" viewBox="-54 -54 108 111" role="img" aria-label="overwatch" style="${tema(sigla)}"><circle r="42" cy="3" style="fill:var(--g-bordo-cartone)"/><circle r="42" style="fill:${fondo}"/>${bottoni}<circle r="30" fill="none" stroke-width="4" style="stroke:${c}"/><path d="M0-49V-18M0 18V49M-49 0H-18M18 0H49" stroke-width="4" style="stroke:${c}"/><circle r="15" fill="#1b1d22"/><text class="g-stencil" y="7" font-size="20" text-anchor="middle" fill="#fff">3</text>${lettera(22, 22, sq)}</svg>`;
}

/** Mine: a hexagon with concentric circles, 1 in the middle, the squad letter. It sits on the edge of a tile. */
export function mina(sigla, lato, sq = 0) {
  const pieno = lato === 1, c = pieno ? '#fff' : 'var(--f)', fondo = pieno ? 'var(--f)' : 'var(--g-pedina-carta)';
  const esa = 'M0-46L40-23V23L0 46-40 23V-23z';
  return `<svg class="g-segnalino" viewBox="-50 -50 100 106" role="img" aria-label="mina" style="${tema(sigla)}"><path d="${esa}" transform="translate(0 3)" style="fill:var(--g-bordo-cartone)"/><path d="${esa}" style="fill:${fondo}"/><circle r="31" fill="none" stroke-width="3" style="stroke:${c}" stroke-opacity=".5"/><circle r="23" fill="none" stroke-width="3" style="stroke:${c}"/><circle r="14" fill="#1b1d22"/><text class="g-stencil" y="7" font-size="20" text-anchor="middle" fill="#fff">1</text>${lettera(22, -18, sq)}</svg>`;
}

export const fumo = () => `<svg class="g-segnalino" viewBox="-52 -52 104 107" role="img" aria-label="fumo, Difesa +2"><circle r="44" cy="3" style="fill:var(--g-bordo-cartone)"/><circle r="44" fill="url(#g-nube)"/><g fill="#c9ced4" opacity=".35"><circle cx="-17" cy="-10" r="17"/><circle cx="12" cy="-18" r="14"/><circle cx="18" cy="12" r="18"/><circle cx="-10" cy="17" r="13"/></g><circle r="22" fill="#23262c" opacity=".92"/><text class="g-stencil" y="10" font-size="29" text-anchor="middle" fill="#fff">+2</text></svg>`;

/** Beacon or generator: a square with an antenna; the stars on a beacon are written on it. */
export function faro(stelle = 0) {
  return `<svg class="g-segnalino" viewBox="-52 -52 104 107" role="img" aria-label="faro"><rect x="-40" y="-39" width="80" height="84" rx="12" style="fill:var(--g-bordo-cartone)"/><rect x="-40" y="-42" width="80" height="84" rx="12" style="fill:var(--g-pedina-carta)"/><g stroke="#2e4a38" stroke-width="4.500" fill="none" stroke-linecap="round"><path d="M-14 31L0-16 14 31M-9 14h18M-5 1h10M-11 21l15-20M11 21L-4 1"/><path d="M-12-27a17 17 0 000 22M12-27a17 17 0 010 22M-21-33a28 28 0 000 34M21-33a28 28 0 010 34" stroke-width="3.500"/></g><circle cy="-16" r="5" fill="#2e4a38"/>${stelle ? `<circle cx="24" cy="26" r="13" fill="#1b1d22"/><text class="g-stencil" x="24" y="32" font-size="17" text-anchor="middle" fill="#ffd257">+${stelle}</text>` : ''}</svg>`;
}

export const reliquia = () => `<svg class="g-segnalino" viewBox="-52 -52 104 107" role="img" aria-label="reliquia"><path d="M0-48L12-12 48 0 12 12 0 48-12 12-48 0-12-12z" transform="translate(0 3)" style="fill:var(--g-bordo-cartone)"/><path d="M0-48L12-12 48 0 12 12 0 48-12 12-48 0-12-12z" fill="#e8a425"/><circle r="17" fill="#f7c35a"/><path d="M0-10L3-3 10 0 3 3 0 10-3 3-10 0-3-3z" fill="#8a5a0c"/></svg>`;

/** Victory stars: a small one is 1 point, a large one is 6. */
export function stella(punti) {
  const punte = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 34 : 47, a = i * Math.PI / 8; return `${(r * Math.sin(a)).toFixed(1)},${(-r * Math.cos(a)).toFixed(1)}`; }).join(' ');
  const s = punti >= 6 ? 1 : .72;
  return `<svg class="g-segnalino" viewBox="-52 -52 104 107" role="img" aria-label="${punti} punti vittoria"><g transform="scale(${s})"><polygon points="${punte}" transform="translate(0 3)" style="fill:var(--g-bordo-cartone)"/><polygon points="${punte}" fill="#f0a81f"/><circle r="24" fill="#f9c04a"/><text class="g-stencil" y="12" font-size="34" text-anchor="middle" fill="#5a3603">${punti}</text></g></svg>`;
}

export function markerlight(lato = 0, sigla = 'TAU') {
  const c = lato === 1 ? '#fff' : 'var(--f)';
  return disco(sigla, lato, `<g fill="none" style="stroke:${c}" stroke-width="4.500"><circle r="25"/><circle r="11"/><path d="M0-37V-19M0 19V37M-37 0H-19M19 0H37"/></g><circle r="4.500" fill="#d8361f"/>`, 'markerlight', 42);
}

// ---- the faction tokens, with the symbol of the cards page
// some blocks of the page hold two tokens, each followed by its name
const gettone = (html, i = 0) => html.match(/<svg[\s\S]*?<\/svg>/g)[i].replace('class="tk"', 'class="g-segnalino"');
export const tokenWaaagh = () => gettone(F.tok);
export const tokenPain = () => gettone(F.ptok);
export const tokenPortaleAssalto = () => gettone(F.ptok, 1);
export const tokenOath = () => gettone(F.otok);
export const tokenFavor = () => gettone(F.ftok);
export const tokenMarchio = () => gettone(F.ftok, 1);
export const tokenTrench = () => gettone(F.gtok);
export const tokenPortale = () => gettone(F.atok);

/** Back of the cards of a faction: solid colour with its emblem. */
export function dorso(sigla) {
  const t = PAGINA(sigla).th;
  return `<svg class="g-dorso" viewBox="0 0 63 88" role="img" aria-label="carta coperta" style="${tema(sigla)}"><rect width="63" height="88" rx="4" fill="${t[0]}"/><rect x="3.500" y="3.500" width="56" height="81" rx="2.500" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/><g transform="translate(31.500 44)">${emblema(sigla, '#f8f6f1', t[0], 0, 0, 38)}</g></svg>`;
}
