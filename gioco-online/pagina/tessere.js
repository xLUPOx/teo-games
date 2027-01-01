// Square tiles seen from above, painted by pittura.js (a landscape for each scenario; more Cover, more is built on them;
// hills and impassable tiles recognisable at a glance), with the Cover shield and the tile name drawn sharp on top.
import { tela } from './pittura.js';

const SCUDO = 'M0-9l8.500 2.700v6.600C8.500 5 4.800 8.200 0 10.300-4.800 8.200-8.500 5-8.500.3v-6.600z';

/**
 * tipo: {cop 0..3, collina, invalicabile, nome, seme, bioma, disegno, luogo}. Returns SVG (viewBox 0 0 100 100).
 * Once it is in the page, call riempi() of pittura.js on it (or on what holds it).
 */
export function tessera({ cop = 0, collina = false, invalicabile = false, nome = '', seme = 1, bioma = 'rovine', disegno = 0, luogo = null, etichetta = true }) {
  const p = tela({ bioma, cop, collina, invalicabile, disegno, luogo, seme });
  let s = (p.pronta ? '' : `<rect width="100" height="100" fill="${p.fondo}"/>`)
    + `<image ${p.pronta ? `href="${p.pronta}"` : `data-tela="${p.chiave}"`} width="100" height="100" preserveAspectRatio="none"/>`;
  if (etichetta) {
    const testo = `<text class="g-stencil" x="${invalicabile ? 0 : 5}" y="5.200" font-size="13" text-anchor="${invalicabile ? 'middle' : 'start'}" fill="#f6f0de" stroke="#14100a" stroke-width="3.200" paint-order="stroke" stroke-linejoin="round">${nome}</text>`;
    const scudo = invalicabile ? '' : `<path d="${SCUDO}" transform="translate(-7 0)" fill="#1e211c" stroke="#f1ead6" stroke-width="1.400"/><text class="g-stencil" x="-7" y="4.600" font-size="12.500" text-anchor="middle" fill="#fff">${cop}</text>`;
    // a hill is marked beside its name, where no token ever covers it
    const monte = collina ? '<g transform="translate(-23 1)"><circle r="7.600" fill="#1e211c" stroke="#f1ead6" stroke-width="1.100"/><path d="M-5.200 3.400L-1.200-3.800 1.200.4 2.800-2 5.600 3.400z" fill="#f1ead6"/></g>' : '';
    s += `<g transform="translate(50 87.500)">${monte}${scudo}${testo}</g>`;
  }
  return `<svg class="g-tessera" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="tessera ${nome}, copertura ${cop}${collina ? ', collina' : ''}${invalicabile ? ', invalicabile' : ''}">${s}</svg>`;
}
