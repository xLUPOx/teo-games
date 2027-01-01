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
      let ultimo = 0;
      x.on('data', (d) => {
        if (coppia.morta) return;
        if (verso === 'su' && primo) { primo = false; if (stato.senzaWs && d.toString('latin1').startsWith('GET /ws')) return fine(); }
        const ms = stato.ritardo[verso];
        // later data never overtakes earlier data, also when the delay changes on the way
        const quando = Math.max(ultimo, Date.now() + ms);
        ultimo = quando;
        if (quando <= Date.now()) y.write(d); else setTimeout(() => { if (!y.destroyed) y.write(d); }, quando - Date.now());
      });
      x.on('error', () => (coppia.morta ? x.destroy() : fine()));
      x.on('close', () => { if (coppia.morta) return; vivi.delete(coppia); setTimeout(() => y.destroy(), Math.max(0, ultimo - Date.now())); });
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
