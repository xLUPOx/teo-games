// A line between the browser and the program that can be broken on purpose, for the tests: cut, gone silent without
// closing (a phone that changes network), slowed down, or closed to WebSockets only.
import { createServer, connect } from 'node:net';

export async function filo(portaVera) {
  const stato = { tagliato: false, muto: false, senzaWs: false, ritardo: { su: 0, giu: 0 }, collegamenti: 0 };
  const vivi = new Set();
  const server = createServer((da) => {
    if (stato.tagliato) return da.destroy();
    stato.collegamenti++;
    const a = connect(portaVera, '127.0.0.1');
    // a dead pair carries nothing any more, and neither end hears of the other closing: like a phone that changed network
    const coppia = { da, a, morta: stato.muto };
    vivi.add(coppia);
    const fine = () => { vivi.delete(coppia); da.destroy(); a.destroy(); };
    let primo = true;
    const passa = (x, y, verso) => {
      // one queue and one timer: later data never overtakes earlier data, also when the delay changes on the way (a
      // timer for each piece let a later piece pass by a millisecond, which a real line never does)
      const coda = [];
      let ultimo = 0, timer = null;
      const svuota = () => {
        timer = null;
        while (coda.length && coda[0].quando <= Date.now()) { const { d } = coda.shift(); if (!y.destroyed) y.write(d); }
        if (coda.length) timer = setTimeout(svuota, Math.max(1, coda[0].quando - Date.now()));
      };
      x.on('data', (d) => {
        if (coppia.morta) return;
        if (verso === 'su' && primo) { primo = false; if (stato.senzaWs && d.toString('latin1').startsWith('GET /ws')) return fine(); }
        const ms = stato.ritardo[verso];
        ultimo = Math.max(ultimo, Date.now() + ms);
        coda.push({ d, quando: ultimo });
        if (!timer) svuota();
      });
      x.on('error', () => (coppia.morta ? x.destroy() : fine()));
      const chiudi = () => (coda.length ? setTimeout(chiudi, 5) : y.destroy());
      x.on('close', () => { if (coppia.morta) return; vivi.delete(coppia); chiudi(); });
    };
    passa(da, a, 'su');
    passa(a, da, 'giu');
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const porta = server.address().port;
  const chiudiTutto = () => { for (const c of [...vivi]) { c.da.destroy(); c.a.destroy(); } vivi.clear(); };
  return {
    porta,
    url: `http://localhost:${porta}`,
    collegamenti: () => stato.collegamenti,
    taglia() { stato.tagliato = true; chiudiTutto(); },
    muto() { stato.muto = true; for (const c of vivi) c.morta = true; },
    ritardo(su, giu = su) { stato.ritardo = { su, giu }; },
    senzaWs(v = true) { stato.senzaWs = v; },
    torna() { stato.tagliato = false; stato.muto = false; },
    chiudi() { chiudiTutto(); server.close(); },
  };
}
