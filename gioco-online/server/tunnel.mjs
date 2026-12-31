// The public link: a temporary https address on trycloudflare.com that leads to this computer. No account, nothing
// to pay; it changes at every start and closes with the program. The program that does it (cloudflared, by
// Cloudflare) is downloaded once, the first time.
import { existsSync } from 'node:fs';

// cloudflared's own address, which also appears in its error messages, is not the link of this game
const eDelGioco = (u) => /^https:\/\/[a-z0-9]+(-[a-z0-9]+)+\.trycloudflare\.com$/.test(u);

export async function apriTunnel(locale, { scrivi = console.log, attesa = 45000, cf = null } = {}) {
  if (!cf) try { cf = await import('cloudflared'); } catch { scrivi('  Manca il pezzo per il link pubblico: avvia di nuovo con internet acceso.'); return null; }
  const { Tunnel, bin, install } = cf;
  let t = null, ultimo = '';
  try {
    if (!existsSync(bin)) { scrivi('  La prima volta scarico il programma del link pubblico (Cloudflare)…'); await install(bin); }
    scrivi('  Apro il link pubblico…');
    t = Tunnel.quick(locale);
    t.on('stderr', (x) => { const m = x.match(/(?:ERR|error)[ =]+(.{0,160})/i); if (m) ultimo = m[1].trim(); });
    let url = '', collegato = false;
    await new Promise((ok, no) => {
      const tempo = setTimeout(() => (url ? ok() : no(new Error(`nessuna risposta entro ${attesa / 1000} secondi`))), attesa);
      const finito = () => { if (url && collegato) { clearTimeout(tempo); ok(); } };
      t.on('url', (u) => { if (eDelGioco(u)) { url = u; finito(); } });
      t.on('connected', () => { collegato = true; finito(); });
      t.on('error', (e) => { clearTimeout(tempo); no(e); });
      t.on('exit', (c) => { clearTimeout(tempo); no(new Error(`il programma del link si è chiuso (${c})`)); });
    });
    if (!collegato) scrivi('  Il collegamento non risulta ancora attivo: se il link non si apre, riprova fra un minuto.');
    return { url, chiudi: () => t.stop() };
  } catch (e) {
    t?.stop?.();
    scrivi(`  Il link pubblico non si è aperto: ${e.message}${ultimo ? ` (${ultimo})` : ''}.\n  Il gioco funziona lo stesso su questo computer e sulla tua rete.`);
    return null;
  }
}
