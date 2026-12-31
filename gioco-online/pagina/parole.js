// How each action is clicked, and the words of the instruction line. The action names stay as printed on the cards.

export const MOVIMENTO = ['Move', 'Scout', 'Stalk', 'Guide', 'Lead', 'Jump', 'Group Move', 'Teleport', 'Ride Through'];
export const ATTACCO_PEDINA = ['Attack', 'Suppress', 'Pierce', 'Demo', 'Melee Attack', 'Flame', 'Push Attack', 'Pull Attack'];
export const ATTACCO_CASELLA = ['Grenade', 'Blast', 'Bomb', 'Area Suppress', 'Tile Suppress'];
export const CARICA = ['Charge', 'Breach', 'Push Charge'];

/**
 * What must be clicked for an option, in order. Each key: { tipo: 'pezzo'|'casella'|'carta', id, lato?, u?, t?, k?, chi: 'attore'|... }
 * lato: the side of the player; stato: the engine's picture; x: one option.
 */
export function chiavi(x, lato, stato) {
  const nemico = 1 - lato;
  const nome = x.nome;
  const mio = (u) => ({ tipo: 'pezzo', id: `p${lato}:${u}`, lato, u });
  const suo = (u) => ({ tipo: 'pezzo', id: `p${nemico}:${u}`, lato: nemico, u });
  const casella = (t, chi = 'arrivo') => ({ tipo: 'casella', id: 't' + t, t, chi });
  const out = [];
  if (nome === 'Inspire' || nome === 'Force') {
    for (const k of [x.tu, x.tt]) if (k >= 0) out.push({ tipo: 'carta', id: `c${k}:${out.length}`, k, chi: 'ripeti' });
    return out;
  }
  const attore = nome === 'Guide' || nome === 'Teleport' ? x.tu : x.u;
  if (attore >= 0) out.push({ ...mio(attore), chi: 'attore' });
  const arrivo = x.via.length ? x.via[x.via.length - 1] : -1;
  const qui = stato.lati[lato].pedine.find((p) => p.u === attore)?.t ?? -1;
  if (nome === 'Ready') {
    const chi = x.maschera ? [...Array(32).keys()].filter((u) => (x.maschera >> u) & 1) : [x.tu];
    for (const u of chi) out.push({ ...mio(u), chi: 'rialza' });
  } else if (nome === 'Oath') out.push({ ...suo(x.tu), chi: 'oath' });
  else if (nome === 'Teleport') out.push(casella(x.tt));
  else if (nome === 'Assault' || nome === 'Backstep') {
    out.push(casella(arrivo >= 0 ? arrivo : qui, 'arrivo'));
    if (x.tu >= 0) out.push({ ...suo(x.tu), chi: 'bersaglio' }); else if (x.tt >= 0) out.push(casella(x.tt, 'bersaglio'));
  } else if (nome === 'Reposition') {
    if (x.tu >= 0) out.push({ ...suo(x.tu), chi: 'bersaglio' }); else if (x.tt >= 0) out.push(casella(x.tt, 'bersaglio'));
    out.push(casella(arrivo >= 0 ? arrivo : qui, 'arrivo'));
  } else if (CARICA.includes(nome)) {
    if (x.tu >= 0) out.push({ ...suo(x.tu), chi: 'bersaglio' }); else if (x.ct >= 0) out.push(casella(x.ct, 'arrivo'));
  } else if (ATTACCO_CASELLA.includes(nome)) out.push(casella(x.tt >= 0 ? x.tt : qui, 'bersaglio'));
  else if (ATTACCO_PEDINA.includes(nome)) {
    if (x.tu >= 0) out.push({ ...suo(x.tu), chi: 'bersaglio' }); else if (x.tt >= 0) out.push(casella(x.tt, 'bersaglio'));
  } else if (arrivo >= 0) out.push(casella(arrivo));
  else if (x.tt >= 0) out.push(casella(x.tt, 'bersaglio'));
  return out;
}

/** The instruction for the next click. */
export function chiedi(chiave, nome) {
  if (chiave.tipo === 'carta') return 'Tocca la carta già giocata di cui ripetere un’azione.';
  if (chiave.chi === 'attore') return `${nome}: chi agisce? Tocca una pedina accesa.`;
  if (chiave.chi === 'rialza') return `${nome}: tocca la pedina da rialzare.`;
  if (chiave.chi === 'oath') return 'Oath of Moment: tocca il nemico da marcare.';
  if (chiave.tipo === 'pezzo') return `${nome}: tocca il nemico da colpire.`;
  if (chiave.chi === 'bersaglio') return `${nome}: tocca la casella bersaglio.`;
  return `${nome}: tocca la casella di arrivo.`;
}

/** Why a printed action cannot be used now (the engine offers no move for it). */
export function perche(nome, azione, { pedina, fuori }) {
  if (pedina?.rotta) return 'La pedina è in rotta: torna solo quando recluti una sua carta.';
  if (pedina?.soppressa) return 'La pedina è soppressa: questa carta può solo rialzarla, o fare Hunker down.';
  const portata = azione && azione.lo !== undefined && (ATTACCO_PEDINA.includes(nome) || ATTACCO_CASELLA.includes(nome)) && azione.hi < 9 ? ` Portata ${azione.lo}–${azione.hi}.` : '';
  if (nome === 'Move' || nome === 'Lead') return 'Nessuna casella raggiungibile: con Move si entra solo in caselle scoperte o controllate, e al massimo 5 pedine per casella.';
  if (nome === 'Scout' || nome === 'Stalk' || nome === 'Guide' || nome === 'Jump') return 'Nessuna casella di arrivo possibile.';
  if (ATTACCO_PEDINA.includes(nome)) return (nome === 'Melee Attack' ? 'Nessun nemico nella stessa casella.' : 'Nessun nemico a tiro: troppo lontano, non in vista, o in rotta.') + portata;
  if (ATTACCO_CASELLA.includes(nome)) return 'Nessuna casella con un nemico da colpire.' + portata;
  if (CARICA.includes(nome) || nome === 'Assault') return 'Nessun nemico raggiungibile con un passo.';
  if (nome === 'Control') return fuori ? 'La pedina non è sul tabellone.' : 'La casella è già tua, o non l’hai ancora scoperta.';
  if (nome === 'Bolster' || nome === 'Support') return 'Nella riserva non ci sono carte da prendere.';
  if (nome === 'Command') return 'Non ci sono carte da pescare.';
  if (nome === 'Inspire' || nome === 'Force') return 'Non hai ancora giocato in questo turno una carta che si possa ripetere.';
  if (nome === 'Ready') return 'Non ci sono pedine soppresse da rialzare.';
  if (nome === 'Recon') return 'Serve una carta Fog of War in mano.';
  if (nome === 'Conceal') return 'Il nemico non ha più carte Fog of War da prendere.';
  if (nome === 'Oath' || nome === 'Oath of Moment') return 'Nessun nemico da marcare.';
  if (nome === 'Smoke' || nome === 'Overwatch') return 'Ora non si può.';
  return 'Ora questa azione non è possibile.';
}

export const ZONA = ['dalla mano', 'dagli scarti', 'dal mazzo'];
export const DADO = ['Wrath', 'Stratagem', 'Warp'];
export const ordinale = (n) => n + 'º';
export const percento = (p) => Math.round(p * 100) + '%';
export const nDadi = (n) => (n === 1 ? 'un dado' : n === 2 ? 'due dadi' : n === 3 ? 'tre dadi' : n + ' dadi');
// a die hits at the needed value or more, and a 10 always hits: above 10 only a 10 will do
export const serve = (t) => (t > 10 ? 'un 10' : t <= 1 ? 'qualsiasi numero' : `${t} o più`);
export const dadoColpisce = (v, t) => v >= t || v === 10;
export const fino = (n) => (n === 1 ? 'una carta' : `fino a ${n} carte`);
// the name printed on the card (the engine's own names also tell the variants apart, which no card does)
export const nomeCarta = (c) => (c.nome === 'FOG' ? 'Fog of War' : c.unita || c.nome.replace(/ \([^)]*\)$/, ''));
