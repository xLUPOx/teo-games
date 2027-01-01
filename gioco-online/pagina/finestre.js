// Windows over the game (one at a time), with the title band of the style. Esc or a click outside closes them.
let aperta = null;

export function finestra(titolo, contenuto, { chiudibile = true, alla_chiusura, classe = '' } = {}) {
  chiudi();
  const velo = document.createElement('div');
  velo.className = 'g-velo';
  velo.innerHTML = `<div class="g-finestra ${classe}" role="dialog" aria-modal="true" aria-label="${titolo}"><h2 class="g-banda">${titolo}${chiudibile ? '<button class="g-chiudi" aria-label="chiudi">✕</button>' : ''}</h2><div class="g-finestra-corpo"></div></div>`;
  velo.querySelector('.g-finestra-corpo').append(contenuto);
  const chiusura = () => { if (aperta !== velo) return; velo.remove(); aperta = null; removeEventListener('keydown', tasto); alla_chiusura?.(); };
  const tasto = (e) => { if (e.key === 'Escape' && chiudibile) chiusura(); };
  if (chiudibile) {
    // (not at once: the second press of the double click that opened the window would close it)
    const aperto = performance.now();
    velo.addEventListener('pointerdown', (e) => { if (e.target === velo && performance.now() - aperto > 450) chiusura(); });
    velo.querySelector('.g-chiudi').addEventListener('click', chiusura);
    addEventListener('keydown', tasto);
  }
  document.body.append(velo);
  aperta = velo;
  velo.chiudi = chiusura;
  return velo;
}
export function chiudi() { aperta?.chiudi?.(); }

/** A short element from HTML. */
export function da(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export const testo = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
