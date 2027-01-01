// Sounds made by the program itself, with no files: short noises and tones, like cardboard, dice and a field radio.
// The browser lets them start only after the player has touched the page. One switch turns them off, and it is kept.

const leggi = () => { try { return localStorage.getItem('suoni'); } catch { return null; } };
export const suoniAccesi = () => leggi() !== 'no';
export function cambiaSuoni() { try { localStorage.setItem('suoni', suoniAccesi() ? 'no' : 'si'); } catch { /* private window */ } }

let ctx = null, uscita = null, bianco = null;
function apri() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const A = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!A) return;
  ctx = new A();
  uscita = ctx.createGain(); uscita.gain.value = .7; uscita.connect(ctx.destination);
  bianco = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = bianco.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
for (const gesto of ['pointerdown', 'keydown']) globalThis.addEventListener?.(gesto, () => { if (suoniAccesi()) apri(); }, { capture: true, passive: true });

// an envelope that rises fast and dies away
function inviluppo(t, durata, vol, attacco = .004) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attacco);
  g.gain.exponentialRampToValueAtTime(.0001, t + durata);
  g.connect(uscita);
  return g;
}
function rumore(t, durata, { da = 2000, a = null, q = 1, tipo = 'bandpass', vol = .3, attacco = .004 } = {}) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = bianco; s.loop = true;
  f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(da, t);
  if (a) f.frequency.exponentialRampToValueAtTime(a, t + durata);
  s.connect(f).connect(inviluppo(t, durata, vol, attacco));
  s.start(t, Math.random() * .5); s.stop(t + durata + .05);
}
function nota(t, freq, durata, { tipo = 'sine', vol = .2, a = null, attacco = .004 } = {}) {
  const o = ctx.createOscillator();
  o.type = tipo; o.frequency.setValueAtTime(freq, t);
  if (a) o.frequency.exponentialRampToValueAtTime(a, t + durata);
  o.connect(inviluppo(t, durata, vol, attacco));
  o.start(t); o.stop(t + durata + .05);
}

const SUONI = {
  carta: (t) => { rumore(t, .17, { da: 2600, a: 800, q: .7, vol: .2, attacco: .03 }); rumore(t + .1, .05, { da: 1400, q: 2, vol: .12 }); },
  carte: (t, n) => { for (let i = 0; i < Math.min(n, 5); i++) SUONI.carta(t + i * .085); },
  dadi: (t) => { for (let i = 0; i < 8; i++) { const q = t + i * .07 + Math.random() * .035; rumore(q, .03, { da: 2600 + Math.random() * 1800, q: 7, vol: .34 }); nota(q, 380 + Math.random() * 240, .035, { tipo: 'triangle', vol: .07 }); } },
  colpito: (t) => { nota(t, 160, .26, { vol: .5, a: 42 }); rumore(t, .22, { da: 2200, a: 180, tipo: 'lowpass', vol: .4 }); },
  mancato: (t) => { rumore(t, .32, { da: 500, a: 2200, q: 1.2, vol: .3, attacco: .1 }); },
  pedina: (t) => { rumore(t, .08, { da: 850, q: 1.4, vol: .24 }); nota(t, 200, .09, { vol: .2, a: 110 }); },
  segnalino: (t) => { nota(t, 950, .05, { tipo: 'triangle', vol: .11, a: 620 }); rumore(t, .03, { da: 4200, q: 3, vol: .12 }); },
  turno: (t) => { nota(t, 587, .4, { tipo: 'triangle', vol: .13, attacco: .01 }); nota(t + .15, 880, .5, { tipo: 'triangle', vol: .1, attacco: .01 }); },
  vittoria: (t) => { [523, 659, 784, 1047].forEach((f, i) => nota(t + i * .13, f, .55, { tipo: 'triangle', vol: .14, attacco: .01 })); },
  sconfitta: (t) => { [392, 330, 262].forEach((f, i) => nota(t + i * .22, f, .65, { tipo: 'triangle', vol: .14, attacco: .02 })); },
};

/** Plays a sound by name, if sounds are on and the page may play them. */
export function suona(nome, n = 1) {
  if (!ctx || ctx.state !== 'running' || !suoniAccesi()) return;
  SUONI[nome]?.(ctx.currentTime + .01, n);
}
