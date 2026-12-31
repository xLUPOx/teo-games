// The story of a finished game in Italian, from its written record.
import { NOMI_FAZIONI, NOME_GIOCO } from './partite.mjs';

export function racconto(d) {
  const data = new Date(d.creata).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' });
  const minuti = d.inizio && d.fine ? Math.max(1, Math.round((Date.parse(d.fine) - Date.parse(d.inizio)) / 60000)) : null;
  const righe = [`${NOME_GIOCO} — Scenario ${d.scenario}`, data, ''];
  d.posti.forEach((p, i) => righe.push(`Player ${i + 1}: ${p.nome} (${NOMI_FAZIONI[p.fazione] ?? '—'})${p.bot ? ', bot' : ''}`));
  if (d.spettatori.length) righe.push(`A guardare: ${d.spettatori.join(', ')}`);
  if (minuti) righe.push(`Durata: ${minuti} ${minuti === 1 ? 'minuto' : 'minuti'}`);
  if (d.regole) righe.push(`Regole cambiate: ${d.regole}`);
  if (d.obiettivo) righe.push(`Obiettivo della sessione: ${d.obiettivo}`);
  righe.push(`Versione del gioco: ${d.versione}`);
  for (const v of d.registro) {
    if (v.t === 'round') righe.push('', v.x.toUpperCase());
    else if (v.t === 'turno') righe.push('', v.x);
    else righe.push((v.t === 'azione' ? '- ' : '  ') + v.x);
  }
  if (d.moduli.length) {
    righe.push('', 'IMPRESSIONI');
    for (const m of d.moduli) {
      righe.push('', m.nome);
      for (const [c, t] of [['osservazioni', 'Osservazioni'], ['strategia', 'Strategia vincente'], ['piaciuto', 'Cosa è piaciuto'], ['migliorare', 'Da migliorare']]) if (m[c]) righe.push(`  ${t}: ${m[c]}`);
    }
  }
  return righe.join('\n') + '\n';
}
