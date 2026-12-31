// Dice: the black ten-sided die (0 counts as 10) and the Fate Die with the three card symbols.
// A die waits still, showing what it needs; it rolls only when the player clicks it.

const FACCIA = '0 -46 44 -12 30 36 -30 36 -44 -12';

/** A ten-sided die showing a face (1..10, 10 written as 0), or "?" before the roll. */
export function d10(valore = null, { esito = '' } = {}) {
  const n = valore === null ? '?' : valore === 10 ? '0' : String(valore);
  return `<svg class="g-d10 ${esito}" viewBox="-50 -52 100 104" role="img" aria-label="${valore === null ? 'dado da tirare' : 'dado: ' + valore}">
<polygon points="${FACCIA}" transform="translate(0 4)" fill="#000" opacity=".35"/>
<polygon class="g-d10-corpo" points="${FACCIA}" fill="#1a1b1f"/>
<polygon points="0 -46 44 -12 18 6" fill="#2c2e34"/><polygon points="0 -46 -44 -12 -18 6" fill="#24262c"/><polygon points="-18 6 18 6 30 36 -30 36" fill="#14151a"/>
<polygon points="0 -40 24 4 -24 4" fill="#31343b"/>
<text class="g-stencil" y="0" font-size="31" text-anchor="middle" fill="#fff">${n}</text></svg>`;
}

/** The Fate Die: 0 Wrath, 1 Stratagem, 2 Warp; each symbol is on two faces. */
export function fato(simbolo = null) {
  const id = simbolo === null ? null : ['wrath', 'strat', 'warp'][simbolo];
  const nome = simbolo === null ? 'Fate Die da tirare' : 'Fate Die: ' + ['Wrath', 'Stratagem', 'Warp'][simbolo];
  return `<svg class="g-fato${id ? ' g-fato-' + id : ''}" viewBox="0 0 100 104" role="img" aria-label="${nome}">
<rect x="6" y="10" width="88" height="90" rx="20" fill="#000" opacity=".32"/>
<rect x="6" y="5" width="88" height="88" rx="20" class="g-fato-faccia"/>
${id ? `<use href="#${id}" x="23" y="22" width="54" height="54"/>` : '<text class="g-stencil" x="50" y="68" font-size="54" text-anchor="middle" fill="currentColor">?</text>'}</svg>`;
}

/** The six faces of the Fate Die. */
export const facceFato = () => [0, 0, 1, 1, 2, 2];

/** The roll animation: the face changes quickly, then stops on the result. Returns a promise. */
export function tira(elemento, disegna, facce, risultato, durata = 520) {
  return new Promise((fine) => {
    const ferma = () => { clearInterval(giro); elemento.innerHTML = disegna(risultato); elemento.classList.remove('g-gira'); fine(); };
    elemento.classList.add('g-gira');
    let n = 0;
    const giro = setInterval(() => { elemento.innerHTML = disegna(facce[(n++ * 7 + 3) % facce.length]); }, 70);
    const attesa = setTimeout(ferma, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : durata);
    elemento.addEventListener('click', () => { clearTimeout(attesa); ferma(); }, { once: true });
  });
}
