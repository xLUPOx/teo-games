// Combat (rulebook «Combat actions», «Two actions in one», «Combat»).
#pragma once
#include "comune.hpp"

/** The tile of a counter. */
static int sta(Campo& c, int i, int u) { return c.g.s[i].u[u].t; }
/** The enemy counters that a move can attack. */
static std::set<int> bersagli(const std::vector<Opt>& v, int k) { std::set<int> s; for (auto& o : v) if (o.k == k && o.tu >= 0) s.insert(o.tu); return s; }
/** The tiles that a move on a whole tile can choose. */
static std::set<int> caselle(const std::vector<Opt>& v, int k) { std::set<int> s; for (auto& o : v) if (o.k == k && o.tt >= 0) s.insert(o.tt); return s; }

// ---------------------------------------------------------------- the dice
REGOLA(numero_bersaglio, "Combattimento", "Numero bersaglio: Defense + Cover della tessera + Distance", "L’esempio del rulebook: 4 + 1 + 1 = 6.") {
  Campo c(2, SM, ORK); c.presidio(); c.metti(0, "Tactical Marines", "B2"); const int sh = c.metti(1, "Shoota Boyz A", "B1");
  const Opt o = cerca(c.opz(0, "Tactical (Assault)"), ATTACK, [&](const Opt& q) { return q.tu == sh; }); const Hit h = c.colpo(0, o, sh); OK(h.tn == 6); OK(h.dice == 2);
  c.g.s[0].u[c.U(0, "Tactical Marines")].t = c.T("B1"); const Opt p = cerca(c.opz(0, "Tactical (Assault)"), ATTACK, [&](const Opt& q) { return q.tu == sh; }); OK(c.colpo(0, p, sh).tn == 5);      // same tile: Distance 0
}
REGOLA(distanza, "Combattimento", "Distance: il numero di tessere da chi attacca al bersaglio attraverso i lati, senza contare la sua; stessa tessera 0", "") {
  Campo c(2, SM, NEC); OK(c.g.dist(c.T("B2"), c.T("B2")) == 0); OK(c.g.dist(c.T("B2"), c.T("B1")) == 1); OK(c.g.dist(c.T("A2"), c.T("C3")) == 2); OK(c.g.dist(c.T("A2"), c.T("E2")) == 4);
}
REGOLA(gittata, "Combattimento", "Si sceglie un’unità nemica a qualunque Distance, salvo il simbolo di gittata (≤ X massima, ≥ X minima)", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "B2"); const int vicino = c.metti(1, "Deathmarks", "B1"), lontano = c.metti(1, "Immortals", "D2"), qui = c.metti(1, "Lychguard", "B2"), fondo = c.metti(1, "Wraiths", "F2");
  auto t = c.opz(0, "Tactical (Pierce)"); OK(bersagli(t, ATTACK) == std::set<int>{vicino, lontano, qui, fondo}); OK(bersagli(t, PIERCE).count(vicino) && bersagli(t, PIERCE).count(qui) && !bersagli(t, PIERCE).count(lontano));      // ≤ 1
  c.metti(0, "Scouts A", "B2"); auto m = c.opz(0, "Scouts A (marksman)"); OK(bersagli(m, ATTACK).count(lontano) && !bersagli(m, ATTACK).count(vicino) && !bersagli(m, ATTACK).count(qui));      // ≥ 2
}
REGOLA(probabilita, "Combattimento", "Si tirano tanti dadi a dieci facce quanto il valore; basta un dado pari o superiore, e il 10 colpisce sempre (tabella «Chance to hit»)", "") {
  const int attese[8][4] = {{80, 96, 99, 100}, {70, 91, 97, 99}, {60, 84, 94, 97}, {50, 75, 88, 94}, {40, 64, 78, 87}, {30, 51, 66, 76}, {20, 36, 49, 59}, {10, 19, 27, 34}};
  for (int t = 3; t <= 10; t++) for (int d = 1; d <= 4; d++) { const double p = 100 * Game::pHit(t, d); OK(std::abs(p - attese[t - 3][d - 1]) < 0.75); }
  OK(std::abs(Game::pHit(13, 1) - 0.1) < 1e-9);
  Campo c(2, SM, NEC); Rng r(5); c.g.rng = &r; c.g.force = nullptr; int colpi = 0; for (int z = 0; z < 20000; z++) colpi += c.g.roll(1, 0, 13, 1); OK(colpi > 1800 && colpi < 2200);      // only a 10 can hit: 1 in 10
  colpi = 0; for (int z = 0; z < 20000; z++) colpi += c.g.roll(1, 0, 6, 2); OK(colpi > 14700 && colpi < 15300);      // 75 %
}
REGOLA(un_colpo_solo, "Combattimento", "Un attacco causa al massimo una perdita, anche se più dadi colpiscono", "") {
  int zero = 0, una = 0; for (int s = 1; s <= 40; s++) { Campo c(2, NEC, ORK, s); c.presidio(); c.metti(0, "Immortals", "D3"); const int sh = c.metti(1, "Shoota Boyz A", "D3"); c.carta(1, "scarti", "Shoota Boyz A", 2); c.carta(1, "scarti", "Shoota Boyz A (Assault)");
      c.tira(0, cerca(c.opz(0, "Immortals"), ATTACK, [&](const Opt& o) { return o.tu == sh; })); const int perse = c.totale(1, "rimosse"); OK(perse <= 1); (perse ? una : zero)++; } OK(una > 30);      // Defense 4, three dice: almost always a hit
}

// ---------------------------------------------------------------- attacks on a tile
REGOLA(tessera_senza_protezioni, "Combattimento", "Area Suppress, Tile Suppress, Grenade, Blast e Bomb non scelgono un’unità: ciò che impedisce di essere bersaglio (come Stealth) non vale", "") {
  Campo c(2, SM, TAU); c.presidio(); c.metti(0, "Devastators", "B2"); const int st = c.metti(1, "Stealth Team", "C3"); auto v = c.opz(0, "Devastators");
  OK(!bersagli(v, ATTACK).count(st) && !bersagli(v, SUPPRESS).count(st)); const Opt o = cerca(v, AREAS, [&](const Opt& q) { return q.tt == c.T("C3"); }); OK(c.colpo(0, o, st).tn < 99);
}
REGOLA(area_suppress, "Azioni di combattimento", "Area Suppress X: un Suppress X separato contro ogni unità nemica nella tessera scelta", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Devastators", "B2"); const int tm = c.metti(0, "Tactical Marines", "C3"), de = c.metti(1, "Deathmarks", "C3"), im = c.metti(1, "Immortals", "C3");
  const Opt o = cerca(c.opz(0, "Devastators"), AREAS, [&](const Opt& q) { return q.tt == c.T("C3"); }); OK(c.quanti(0, o) == 2); OK(c.colpo(0, o, de).dice == 3 && c.colpo(0, o, im).dice == 3);
  c.fai(0, o, bit(1, de) | bit(1, im)); OK(c.g.s[1].u[de].sup && c.g.s[1].u[im].sup); OK(!c.g.s[0].u[tm].sup); OK(c.totale(1, "rimosse") == 0);
}
REGOLA(grenade, "Azioni di combattimento", "Grenade X: un Attack X separato contro ogni unità nemica nella tessera scelta", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "B2"); const int sc = c.metti(0, "Scouts A", "B2"), de = c.metti(1, "Deathmarks", "B2"), im = c.metti(1, "Immortals", "B2"), lon = c.metti(1, "Wraiths", "B3"); c.carta(1, "scarti", "Deathmarks"); c.carta(1, "scarti", "Immortals"); c.carta(1, "scarti", "Wraiths"); c.carta(0, "scarti", "Scouts A");
  const Opt o = cerca(c.opz(0, "Tactical (Grenade)"), GRENADE, [&](const Opt& q) { return q.tt == c.T("B2"); }); OK(c.quanti(0, o) == 2);
  c.fai(0, o, bit(1, de) | bit(1, im) | bit(1, lon) | bit(0, sc)); OK(c.quante(1, "rimosse", "Deathmarks") == 1 && c.quante(1, "rimosse", "Immortals") == 1); OK(c.quante(1, "scarti", "Wraiths") == 1); OK(c.quante(0, "scarti", "Scouts A") == 1);      // the enemies of the tile only
}
REGOLA(bomb, "Azioni di combattimento", "Blast X e Bomb X: un Attack X contro ogni unità nella tessera, anche le proprie; la Distance non conta", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.metti(0, "Captain", "A2"); const int tm = c.metti(0, "Tactical Marines", "C3"), de = c.metti(1, "Deathmarks", "C3");
  auto v = c.opz(0, "Captain"); const Opt o = cerca(v, BOMB, [&](const Opt& q) { return q.tt == c.T("C3"); }); OK(o.up); OK(c.quanti(0, o) == 2);
  OK(c.colpo(0, o, de).tn == 6 + 3); OK(c.colpo(0, o, tm, 0).tn == 5 + 3); OK(c.colpo(0, o, de).dice == 3); OK(!caselle(v, BOMB).count(c.T("B2")));      // Orbital Strike: ≥ 2
}
REGOLA(demo, "Azioni di combattimento", "Demo X: nella propria tessera, ignora Cover e Smoke", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "C3"); const int de = c.metti(1, "Deathmarks", "C3"); c.metti(1, "Immortals", "B2"); c.g.s[1].smoke |= 1u << c.T("C3");
  auto v = c.opz(0, "Tactical (Demo)"); const Opt d = cerca(v, DEMO); const Opt a = cerca(v, ATTACK, [&](const Opt& o) { return o.tu == de; });
  OK(c.colpo(0, d, de).tn == 6); OK(c.colpo(0, a, de).tn == 6 + 3 + 2); OK(bersagli(v, DEMO) == std::set<int>{de});
}
REGOLA(pierce, "Azioni di combattimento", "Pierce X: come Demo X (ignora Cover e Smoke) ma a distanza, entro il simbolo di gittata", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "B2"); const int de = c.metti(1, "Deathmarks", "C3"); c.g.s[1].smoke |= 1u << c.T("C3");
  const Opt o = cerca(c.opz(0, "Tactical (Pierce)"), PIERCE, [&](const Opt& q) { return q.tu == de; }); OK(c.colpo(0, o, de).tn == 6 + 1);
}

// ---------------------------------------------------------------- charges and melee
REGOLA(melee, "Azioni di combattimento", "Melee Attack X: un Attack contro un’unità nella propria tessera", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Assault Marines", "B2"); const int qui = c.metti(1, "Deathmarks", "B2"), accanto = c.metti(1, "Immortals", "B3");
  auto v = c.opz(0, "Assault M. (Assault)"); OK(bersagli(v, MELEE).count(qui) && !bersagli(v, MELEE).count(accanto));
}
REGOLA(charge, "Azioni di combattimento", "Charge X: muovi di 1 su una tessera esplorata o controllata, poi Melee Attack X; si può restare e solo attaccare", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Assault Marines", "B3"); const int de = c.metti(1, "Deathmarks", "C3"), im = c.metti(1, "Immortals", "B3"); c.metti(1, "Lychguard", "C4"); c.scoperta(0, "C3"); c.carta(1, "scarti", "Deathmarks", 2);
  auto v = c.opz(0, "Assault M. (Charge)"); const Opt corsa = cerca(v, CHARGE, [&](const Opt& o) { return o.tu == de; }); OK(corsa.ct == c.T("C3")); OK(c.colpo(0, corsa, de).tn == 6 + 3);
  const Opt fermo = cerca(v, CHARGE, [&](const Opt& o) { return o.tu == im; }); OK(fermo.ct == c.T("B3")); for (auto& o : v) if (o.k == CHARGE) OK(o.ct == c.T("B3") || o.ct == c.T("C3"));      // ct: the tile of the charge. C4 is not scouted
  c.fai(0, corsa, bit(1, de)); OK(c.dove(0, "Assault Marines") == c.T("C3")); OK(c.quante(1, "rimosse", "Deathmarks") == 1);
}
REGOLA(breach, "Azioni di combattimento", "Breach X: un Charge X che ignora Cover e Smoke", "") {
  Campo c(2, NEC, SM); c.presidio(); c.metti(0, "Wraiths", "B3"); const int tm = c.metti(1, "Tactical Marines", "C3"); c.scoperta(0, "C3"); c.g.s[1].smoke |= 1u << c.T("C3");
  const Opt o = cerca(c.opz(0, "Wraiths"), BREACH, [&](const Opt& q) { return q.tu == tm; }); OK(o.ct == c.T("C3")); OK(c.colpo(0, o, tm).tn == 5);
}

// ---------------------------------------------------------------- attacks that move or suppress
REGOLA(flame, "Azioni di combattimento", "Flame X: se colpisce, dopo la perdita si può muovere il bersaglio di 1 tessera, su una che il suo proprietario ha esplorato o controlla",
       "Il motore rialza anche un’unità soppressa spostata così (DUBBI E9) e la sposta anche se non si può spingere o tirare: vedi DOMANDE.md.") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Dreadnought", "B2"); const int de = c.metti(1, "Deathmarks", "B3"); c.carta(1, "scarti", "Deathmarks", 2); for (const char* t : {"A3", "B4", "C3"}) c.scoperta(1, t);
  Persona p(1); p.r.risposta = c.T("B4"); c.fai(0, cerca(c.opz(0, "Dreadnought"), FLAME, [&](const Opt& o) { return o.tu == de; }), bit(1, de)); OK(p.r.ha(CH_FLAME));
  for (auto& q : p.r.chieste) if (q.first == CH_FLAME) { std::set<int> s(q.second.begin(), q.second.end()); OK(s == std::set<int>{-1, c.T("A3"), c.T("B4"), c.T("C3")}); }      // B2, A2 and C4 are not scouted by the Necrons; -1: leave it there
  OK(sta(c, 1, de) == c.T("B4")); OK(c.totale(1, "rimosse") + c.totale(1, "riserva") == 1);
  Campo d(2, SM, NEC); d.presidio(); d.metti(0, "Dreadnought", "B2"); const int de2 = d.metti(1, "Deathmarks", "B3"); d.carta(1, "scarti", "Deathmarks", 2); d.scoperta(1, "B4"); Persona q(1); q.r.risposta = -1; d.fai(0, cerca(d.opz(0, "Dreadnought"), FLAME, [&](const Opt& o) { return o.tu == de2; }), bit(1, de2)); OK(sta(d, 1, de2) == d.T("B3"));
}
REGOLA(pull, "Azioni di combattimento", "Pull Attack X: un Attack; se colpisce, dopo la perdita muove il bersaglio di 1 verso chi attacca", "") {
  Campo c(2, DRU, SM); c.presidio(); c.metti(0, "Wyches", "B2"); const int tm = c.metti(1, "Tactical Marines", "B3"); c.carta(1, "scarti", "Tactical (Assault)", 2);
  c.fai(0, cerca(c.opz(0, "Wyches (Pull)"), PULLA, [&](const Opt& o) { return o.tu == tm; }), bit(1, tm)); OK(sta(c, 1, tm) == c.T("B2")); OK(c.totale(1, "rimosse") == 1);
}
REGOLA(push, "Azioni di combattimento", "Push Attack X: un Attack; se colpisce, muove il bersaglio di 1 lontano da chi attacca, nella tessera scelta da chi attacca", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Captain", "B2"); const int de = c.metti(1, "Deathmarks", "B2"); c.carta(1, "scarti", "Deathmarks", 2);
  Persona p(1); p.r.risposta = c.T("C3"); c.fai(0, cerca(c.opz(0, "Captain"), PUSHA, [&](const Opt& o) { return o.tu == de; }), bit(1, de)); OK(p.r.ha(CH_TILE)); OK(sta(c, 1, de) == c.T("C3"));
  for (auto& q : p.r.chieste) if (q.first == CH_TILE) for (int t : q.second) OK(c.g.dist(c.T("B2"), t) == 1);
}
REGOLA(push_charge, "Azioni di combattimento", "Push Charge X: un Charge X; se colpisce, muove il bersaglio di 1 lontano, nella tessera scelta da chi attacca", "") {
  Campo c(2, ORK, SM); c.presidio(); c.metti(0, "Warboss", "B2"); const int tm = c.metti(1, "Tactical Marines", "B3"); c.scoperta(0, "B3"); c.carta(1, "scarti", "Tactical (Assault)", 2);
  Persona p(1); p.r.risposta = c.T("C4"); c.fai(0, cerca(c.opz(0, "Warboss"), PUSHC, [&](const Opt& o) { return o.tu == tm && o.ct == c.T("B3"); }), bit(1, tm)); OK(c.dove(0, "Warboss") == c.T("B3")); OK(sta(c, 1, tm) == c.T("C4")); OK(c.totale(1, "rimosse") == 1);
}
REGOLA(non_spinti, "Unità", "Dreadnought, Helbrute, Carnifex, Sentinels e Broadsides non si possono spingere né tirare", "") {
  Campo c(2, DRU, SM); c.presidio(); c.metti(0, "Wyches", "B2"); const int dn = c.metti(1, "Dreadnought", "B3"); c.carta(1, "scarti", "Dreadnought", 2);
  c.fai(0, cerca(c.opz(0, "Wyches (Pull)"), PULLA, [&](const Opt& o) { return o.tu == dn; }), bit(1, dn)); OK(sta(c, 1, dn) == c.T("B3")); OK(c.totale(1, "rimosse") == 1);
  const int f[4] = {CHA, TYR, AM, TAU}; const char* n[4] = {"Helbrute", "Carnifex", "Sentinels", "Broadsides"}; for (int z = 0; z < 4; z++) { Campo d(2, SM, f[z]); OK(d.g.ui(1, d.U(1, n[z])).nopush); }
}
REGOLA(suppress, "Azioni di combattimento", "Suppress X: un colpo sopprime l’unità, senza perdite", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Devastators", "B2"); const int de = c.metti(1, "Deathmarks", "C3");
  c.fai(0, cerca(c.opz(0, "Devastators"), SUPPRESS, [&](const Opt& o) { return o.tu == de; }), bit(1, de)); OK(c.g.s[1].u[de].sup); OK(c.totale(1, "rimosse") == 0 && c.totale(1, "riserva") == 0);
}
REGOLA(tile_suppress, "Azioni di combattimento", "Tile Suppress X: come Area Suppress X, ma solo sulla tessera dell’unità", "") {
  Campo c(2, NEC, SM); c.presidio(); c.metti(0, "Flayed Ones", "B2"); const int tm = c.metti(1, "Tactical Marines", "B2"), dv = c.metti(1, "Devastators", "B3");
  auto v = c.opz(0, "Flayed Ones"); OK(caselle(v, TILES) == std::set<int>{c.T("B2")}); const Opt o = cerca(v, TILES); OK(c.quanti(0, o) == 1); c.fai(0, o, bit(1, tm) | bit(1, dv)); OK(c.g.s[1].u[tm].sup && !c.g.s[1].u[dv].sup);
}

// ---------------------------------------------------------------- two actions in one
REGOLA(assalto, "Due azioni in una", "Assault: un movimento della carta, poi un combattimento della carta; il movimento non può allontanare l’unità da ciò che attacca", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "B2"); const int de = c.metti(1, "Deathmarks", "B3"); for (const char* t : {"A1", "A2", "A3", "B1", "B2", "B3", "B4", "C2", "C3", "C4"}) c.scoperta(0, t);
  auto v = c.opz(0, "Tactical (Assault)"); int mosse = 0, ferme = 0; for (auto& o : v) if (o.k == ASSAULT && o.tu == de) { const int fine = o.np ? arrivo(o) : c.T("B2"); (o.np ? mosse : ferme)++; OK(c.g.dist(fine, c.T("B3")) <= 1); }
  OK(mosse > 0 && ferme > 0);
}
REGOLA(backstep, "Due azioni in una", "Backstep: un movimento della carta, poi l’Attack; il movimento non può avvicinare l’unità al bersaglio", "") {
  Campo c(2, TAU, NEC); c.presidio(); c.metti(0, "Fire Warriors A", "B2"); const int de = c.metti(1, "Deathmarks", "B3"); for (const char* t : {"A1", "A2", "A3", "B1", "B2", "B3", "B4", "C2", "C3", "C4"}) c.scoperta(0, t);
  auto v = c.opz(0, "Fire Warriors A (Backstep)"); int viste = 0; for (auto& o : v) if (o.k == BACKSTEP && o.tu == de) { const int fine = o.np ? arrivo(o) : c.T("B2"); viste++; OK(c.g.dist(fine, c.T("B3")) >= 1); } OK(viste > 0);
}
REGOLA(reposition, "Due azioni in una", "Reposition: prima un combattimento della carta, poi un suo movimento", "") {
  Campo c(2, DRU, NEC); c.presidio(); c.metti(0, "Kabalites", "B2"); const int de = c.metti(1, "Deathmarks", "B3"); c.carta(1, "scarti", "Deathmarks", 2); for (const char* t : {"A2", "B1", "C2"}) c.scoperta(0, t);
  auto v = c.opz(0, "Kabalites (Reposition)"); const Opt o = cerca(v, REPO, [&](const Opt& q) { return q.tu == de && arrivo(q) == c.T("B1"); }); OK(c.colpo(0, o, de).tn == 6 + 2 + 1);      // the attack from B2: Cover of B3 is 2, Distance 1
  c.fai(0, o, bit(1, de)); OK(c.dove(0, "Kabalites") == c.T("B1")); OK(c.totale(1, "rimosse") + c.totale(1, "riserva") == 1);
}
REGOLA(dado_non_potenzia_due, "Fate Die", "Il Fate Die non potenzia mai il movimento o l’attacco dentro Assault, Backstep e Reposition", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.metti(0, "Tactical Marines", "B2"); const int de = c.metti(1, "Deathmarks", "B3"); c.scoperta(0, "B1"); c.scoperta(0, "B3");
  auto v = c.opz(0, "Tactical (Assault)"); OK(esiste(v, ATTACK, [&](const Opt& o) { return o.up && c.colpo(0, o, de).dice == 3; }));      // the printed Attack can be upgraded
  int viste = 0; for (auto& o : v) if (o.k == ASSAULT && o.tu == de) { viste++; OK(!o.up); OK(c.colpo(0, o, de).dice == 2); } OK(viste > 0);
}
REGOLA(ride_through, "Azioni di combattimento", "Ride Through X: muovi fino a X tessere; in ogni tessera in cui entra, un Melee Attack 1 separato contro ogni unità nemica lì", "") {
  Campo c(2, DRU, NEC); c.presidio(); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.metti(0, "Reavers", "B2"); const int de = c.metti(1, "Deathmarks", "B3"), im = c.metti(1, "Immortals", "C4"), ly = c.metti(1, "Lychguard", "C4"); for (const char* t : {"B3", "C4"}) c.scoperta(0, t);
  const Opt o = cerca(c.opz(0, "Reavers"), CUT, [&](const Opt& q) { return q.np == 2 && q.path[0] == c.T("B3") && q.path[1] == c.T("C4"); }); OK(o.up); OK(c.quanti(0, o) == 3); for (int u : {de, im, ly}) OK(c.colpo(0, o, u).dice == 1);
  OK(c.colpo(0, o, de).tn == 6 + 2 && c.colpo(0, o, im).tn == 6 + 1);      // the Cover of the tile, no Distance
}

// ---------------------------------------------------------------- bonuses
REGOLA(oath, "Azioni di fazione", "Oath of Moment: gli attacchi contro l’unità segnata hanno +1; con Wrath sul dado all’uso, +2; c’è un solo segnalino", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Tactical Marines", "B2"); const int de = c.metti(1, "Deathmarks", "B3"), im = c.metti(1, "Immortals", "B3");
  auto tn = [&](int u) { return c.colpo(0, cerca(c.opz(0, "Tactical (Assault)"), ATTACK, [&](const Opt& o) { return o.tu == u; }), u).tn; };
  const int senza = tn(de); c.fai(0, cerca(c.opz(0, "Lieutenant"), OATH, [&](const Opt& o) { return o.tu == de; })); OK(tn(de) == senza - 1); const int senza_im = tn(im);
  c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.fai(0, cerca(c.opz(0, "Lieutenant"), OATH, [&](const Opt& o) { return o.tu == im && o.up; })); OK(tn(im) == senza_im - 2); OK(tn(de) == senza); c.g.endTurn(0); OK(tn(im) == senza_im - 1);      // the next turns: the printed +1
}
REGOLA(explore, "Due azioni in una", "Explore X: un Recon poi Scout X; senza Fog of War in mano solo Scout X", "") {
  for (int conFog = 0; conFog < 2; conFog++) { Campo c(2, AM, NEC); c.presidio(); c.metti(0, "Sentinels", "B2"); c.fog(0, "mano", conFog); c.carta(0, "mazzo", "Guardsmen A (Trench)"); c.fog(0, "riserva", 5);
    c.tira(0, cerca(c.opz(0, "Sentinels (Guide)"), EXPLORE, [&](const Opt& o) { return o.np == 1 && o.path[0] == c.T("B3"); })); OK(c.dove(0, "Sentinels") == c.T("B3")); OK(c.segno(0, "B3") == 1); OK(c.quanteFog(0, "scarti") == 1);
    OK(c.quanteFog(0, "rimosse") == conFog); OK(c.quanteFog(0, "mano") == 0); OK(c.quante(0, "mano", "Guardsmen A (Trench)") == conFog); }
}
