// The short form asked when someone leaves: everything is optional. Date, players and version are filled in by itself.
import { da, testo, finestra } from './finestre.js';

const CAMPI = [['osservazioni', 'Osservazioni'], ['strategia', 'La strategia di chi ha vinto'], ['piaciuto', 'Cosa ti è piaciuto'], ['migliorare', 'Cosa migliorare']];

/** The form itself; fatto(valori) with the values, or nothing when skipped. */
export function modulo(vista, ruolo, { fatto, salta = null, invio = 'Salva' }) {
  const minuti = vista.durata ?? null;
  const f = da(`<form class="g-modulo">
    <p class="g-tenue">${testo(vista.posti.map((p, i) => p.nome || 'Player ' + (i + 1)).join(' contro '))}${vista.spettatori.length ? ', guardano ' + testo(vista.spettatori.join(', ')) : ''} · ${new Date().toLocaleDateString('it-IT', { dateStyle: 'long' })} · versione ${testo(vista.versione)}${minuti ? ` · ${minuti} ${minuti === 1 ? 'minuto' : 'minuti'}` : ''}</p>
    ${ruolo === vista.ospite ? `<label class="g-etichetta">Regole cambiate<textarea class="g-campo" name="regole" maxlength="2000">${testo(vista.regole)}</textarea></label><label class="g-etichetta">Obiettivo della sessione<textarea class="g-campo" name="obiettivo" maxlength="500">${testo(vista.obiettivo)}</textarea></label>` : ''}
    ${CAMPI.map(([n, t]) => `<label class="g-etichetta">${t}<textarea class="g-campo" name="${n}" maxlength="4000"></textarea></label>`).join('')}
    <p class="g-modulo-bottoni"><button class="g-bottone" type="submit">${invio}</button></p></form>`);
  if (salta) { const s = da('<button type="button" class="g-bottone g-bottone-2">Salta</button>'); s.onclick = salta; f.querySelector('.g-modulo-bottoni').append(s); }
  f.onsubmit = (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); fatto(v); };
  return f;
}

/** When someone leaves: the form in a window, then out. */
export function uscita(vista, ruolo, nome, { manda, esci }) {
  const corpo = da('<div></div>');
  corpo.append(da('<p>Prima di uscire: due righe sulla partita? Restano salvate con lei. La partita non finita si può riprendere.</p>'));
  const w = finestra('Esci dalla partita', corpo);
  corpo.append(modulo(vista, ruolo, {
    invio: 'Salva ed esci',
    fatto: (v) => { manda({ t: 'modulo', nome, ...v }); w.chiudi(); esci(); },
    salta: () => { w.chiudi(); esci(); },
  }));
}
