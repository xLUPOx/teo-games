// Light, dark and colour blind (on top of either), and sounds on or off. Kept for each viewer in the browser.
import { suoniAccesi, cambiaSuoni } from './suoni.js';
const leggi = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };

export function applicaModi() {
  const tema = leggi('tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'scuro' : 'chiaro');
  document.documentElement.dataset.tema = tema;
  document.documentElement.dataset.daltonici = leggi('daltonici') === 'si' ? 'si' : 'no';
}
export const modi = () => ({ tema: document.documentElement.dataset.tema, daltonici: document.documentElement.dataset.daltonici === 'si' });
export function cambiaTema() { scrivi('tema', modi().tema === 'scuro' ? 'chiaro' : 'scuro'); applicaModi(); }
export function cambiaDaltonici() { scrivi('daltonici', modi().daltonici ? 'no' : 'si'); applicaModi(); }

/** The two switches, as buttons. */
export function interruttori() {  // light or dark, colour blind, sounds
  const box = document.createElement('div');
  box.style.cssText = 'display:flex;gap:.5rem;flex-wrap:wrap';
  const disegna = () => {
    box.innerHTML = '';
    for (const [testo, fai, attivo] of [[modi().tema === 'scuro' ? 'Chiaro' : 'Scuro', cambiaTema, false], ['Daltonici', cambiaDaltonici, modi().daltonici], ['Suoni', cambiaSuoni, suoniAccesi()]]) {
      const b = document.createElement('button');
      b.className = 'g-bottone g-bottone-2 g-bottone-piccolo';
      b.textContent = testo + (attivo ? ' ✓' : '');
      b.setAttribute('aria-pressed', String(attivo));
      b.addEventListener('click', () => { fai(); disegna(); });
      box.append(b);
    }
  };
  disegna();
  return box;
}
