// Loads motore.wasm. The same code runs in the server (Node) and in the browser. Each call of caricaMotore() gives an
// independent copy of the engine, with its own memory: one for each game.
export async function caricaMotore(wasm) {
  const dec = new TextDecoder(), enc = new TextEncoder();
  let mem, scritto = '';
  const vista = () => new DataView(mem.buffer);
  // the few calls of the system the engine asks for: it only ever writes error messages
  const wasi = {
    fd_close: () => 0, fd_seek: () => 0, environ_get: () => 0,
    environ_sizes_get: (n, s) => { vista().setUint32(n, 0, true); vista().setUint32(s, 0, true); return 0; },
    fd_write: (fd, iov, cnt, out) => {
      let tot = 0;
      for (let i = 0; i < cnt; i++) {
        const p = vista().getUint32(iov + 8 * i, true), l = vista().getUint32(iov + 8 * i + 4, true);
        scritto = (scritto + dec.decode(new Uint8Array(mem.buffer, p, l))).slice(-2000); tot += l;
      }
      vista().setUint32(out, tot, true); return 0;
    },
    proc_exit: (c) => { throw new Error(`il motore si è fermato (${c}): ${scritto}`); },
  };
  const modulo = wasm instanceof WebAssembly.Module ? wasm : await WebAssembly.compile(wasm);
  const { exports: x } = await WebAssembly.instantiate(modulo, { wasi_snapshot_preview1: wasi });
  mem = x.memory; x._initialize();

  const scrivi = (s) => { const b = enc.encode(s), p = x.prendi(b.length + 1), u = new Uint8Array(mem.buffer, p, b.length + 1); u.set(b); u[b.length] = 0; return p; };
  const chiama = (nome, ...args) => {
    const miei = [];
    const a = args.map((v) => { if (typeof v !== 'string') return v; const p = scrivi(v); miei.push(p); return p; });
    try {
      const p = x[nome](...a), u = new Uint8Array(mem.buffer);
      let e = p; while (u[e]) e++;
      return JSON.parse(dec.decode(u.slice(p, e)));
    } finally { for (const q of miei) x.libera(q); }
  };

  return {
    // seme, scenario 0..14, factions 0..8, which sides are people (bits), text of the approved decks, answers to the set-up questions
    nuova: (seme, mappa, f0, f1, umani, mazzi, risposte = '') => chiama('nuova', seme, mappa, f0, f1, umani, mazzi, risposte),
    carte: () => chiama('carte'),
    catalogo: (mazzi) => chiama('catalogo', mazzi),
    mappa: () => chiama('mappa'),
    stato: (chi, istantanea = -1) => chiama('stato', chi, istantanea),
    opzioni: (lato) => chiama('opzioni', lato),
    scegli: (lato, mossa, risposte = []) => chiama('scegli', lato, mossa, risposte.join(',')),
    // livello 0 facile, 1 normale, 2 difficile. The hand of a person on the other side is always hidden from the bot;
    // coperto hides it also in games without people, to play the levels as against a person
    bot: (lato, livello = 1, coperto = false) => chiama('bot', lato, livello, coperto ? 1 : 0),
    prova_coperte: (lato, livello, volte, seme) => chiama('prova_coperte', lato, livello, volte, seme),
    impronta: () => chiama('impronta'),
    impronta_pg: (seme, mappa, f0, f1, mazzi) => chiama('impronta_pg', seme, mappa, f0, f1, mazzi),
  };
}

export const FAZIONI = ['SM', 'ORK', 'NEC', 'DRU', 'TAU', 'CHA', 'AEL', 'TYR', 'AM'];
// the scenario number of the book for each map of the simulator
export const SCENARI = [1, 2, 4, 6, 12, 3, 5, 7, 8, 9, 10, 11, 13, 14, 15];
