// Movement actions, tiles that cannot be crossed (rulebook «Movement actions», scenario book «Impassable tile»).
#pragma once
#include "comune.hpp"

REGOLA(muovi_esplorate, "Azioni di movimento", "Move X: fino a X tessere, tutte esplorate o controllate", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Assault Marines", "A2"); c.scoperta(0, "B2"); c.scoperta(0, "C2", 2);
  const std::set<int> s = arrivi(c.opz(0, "Assault M. (Charge)"), MOVE); OK(s == std::set<int>{c.T("B2"), c.T("C2")});      // B3 and C3 are not scouted
}
REGOLA(scout_avanza, "Azioni di movimento", "Scout X: fino a X tessere, anche inesplorate; le nuove si marcano esplorate", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Scouts A", "A2"); c.fog(0, "riserva", 3); auto v = c.opz(0, "Scouts A");
  const Opt o = cerca(v, SCOUT, [&](const Opt& q) { return q.np == 2 && q.path[0] == c.T("B3") && q.path[1] == c.T("C4"); }); c.fai(0, o);
  OK(c.dove(0, "Scouts A") == c.T("C4")); OK(c.segno(0, "B3") == 1); OK(c.segno(0, "C4") == 1); OK(c.segno(0, "B2") == 0);
}
REGOLA(scout_torna, "Azioni di movimento", "Scout può tornare sulla tessera appena lasciata: con Scout 2 esplori la tessera accanto e rientri", "Tornare dov’eri è proposto solo se esplora qualcosa di nuovo.") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Scouts A", "A2"); c.scoperta(0, "A2"); c.fog(0, "riserva", 3);
  const Opt o = cerca(c.opz(0, "Scouts A"), SCOUT, [&](const Opt& q) { return q.np == 2 && q.path[0] == c.T("B3") && q.path[1] == c.T("A2"); }); c.fai(0, o);
  OK(c.dove(0, "Scouts A") == c.T("A2")); OK(c.segno(0, "B3") == 1); OK(c.quanteFog(0, "scarti") == 1); OK(c.quanteFog(0, "riserva") == 2);
  Campo d(2, SM, NEC); d.presidio(); d.metti(0, "Scouts A", "A2"); for (int t = 0; t < d.g.N(); t++) d.g.s[0].mk[t] = 1;      // nothing left to scout
  for (auto& q : d.opz(0, "Scouts A")) if (q.k == SCOUT) OK(arrivo(q) != d.T("A2"));
}
REGOLA(stalk_silenzioso, "Azioni di movimento", "Stalk X: fino a X tessere anche inesplorate, senza segnalino e senza Fog of War", "") {
  Campo c(2, TAU, NEC); c.presidio(); c.metti(0, "Stealth Team", "A2"); c.fog(0, "riserva", 5); auto v = c.opz(0, "Stealth Team");
  const Opt o = cerca(v, STALK, [&](const Opt& q) { return q.np == 2 && q.path[0] == c.T("B3") && q.path[1] == c.T("C4"); }); c.fai(0, o);
  OK(c.dove(0, "Stealth Team") == c.T("C4")); OK(c.segno(0, "B3") == 0); OK(c.segno(0, "C4") == 0); OK(c.quanteFog(0, "scarti") == 0); OK(c.quanteFog(0, "riserva") == 5);
}
REGOLA(guide_pedina, "Azioni di movimento", "Guide X: muove una pedina qualunque già sul tavolo, non soppressa né in rotta, fino a X tessere esplorate; la lettera la limita a una squadra", "") {
  Campo c(2, SM, NEC); c.presidio(); const int tm = c.metti(0, "Tactical Marines", "A2"), sa = c.metti(0, "Scouts A", "A2"), am = c.metti(0, "Assault Marines", "A2"), sb = c.metti(0, "Scouts B", "A2"); for (const char* t : {"A2", "B2", "B3", "C2"}) c.scoperta(0, t);
  auto chi = [&]() { std::set<int> s; for (auto& o : c.opz(0, "Sergeant A")) if (o.k == GUIDE) s.insert(o.tu); return s; };
  OK(chi() == std::set<int>{tm, sa}); OK(!chi().count(am)); OK(!chi().count(sb));
  std::set<int> dove; for (auto& o : c.opz(0, "Sergeant A")) if (o.k == GUIDE && o.tu == tm) dove.insert(arrivo(o)); OK(dove == std::set<int>{c.T("B2"), c.T("B3"), c.T("C2")});
  c.g.s[0].u[tm].sup = 1; OK(chi() == std::set<int>{sa}); c.g.s[0].u[sa].rout = 1; OK(chi().empty()); c.g.s[0].u[sa].rout = 0; c.g.s[0].u[sa].t = -1; OK(chi().empty());
}
REGOLA(teleport, "Azioni di movimento", "Teleport: in qualunque tessera esplorata o controllata che non sia un obiettivo; non fa scattare mine", "") {
  Campo c(2, NEC, ORK); c.presidio(); c.metti(0, "Ruler", "A2"); for (const char* t : {"B2", "C2", "C3", "D4", "E3"}) c.scoperta(0, t); c.mina(1, "A2", "B2");
  auto v = c.opz(0, "Ruler"); std::set<int> s; for (auto& o : v) if (o.k == TELEPORT) s.insert(o.tt); OK(s == std::set<int>{c.T("B2"), c.T("C2"), c.T("E3")});      // C3 and D4 are objectives, B3 is not scouted
  c.fai(0, cerca(v, TELEPORT, [&](const Opt& o) { return o.tt == c.T("B2"); })); OK(c.dove(0, "Ruler") == c.T("B2")); OK(c.minata(1, "A2", "B2"));
}
REGOLA(jump, "Azioni di movimento", "Jump X: fino a X tessere anche inesplorate, senza segnalino né Fog of War, poi Tile Suppress X dove atterra", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].upused = 0; const int am = c.metti(0, "Assault Marines", "A2"), tm = c.metti(0, "Tactical Marines", "C3"), de = c.metti(1, "Deathmarks", "C3"), im = c.metti(1, "Immortals", "C3"); c.fog(0, "riserva", 5);
  auto v = c.opz(0, "Assault M. (Charge)"); const Opt o = cerca(v, JUMP, [&](const Opt& q) { return q.tt == c.T("C3"); }); OK(o.up);
  c.fai(0, o, bit(1, de) | bit(1, im) | bit(0, tm)); OK(c.g.s[0].u[am].t == c.T("C3")); OK(c.segno(0, "C3") == 0); OK(c.quanteFog(0, "riserva") == 5); OK(c.quanteFog(0, "scarti") == 0);
  OK(c.g.s[1].u[de].sup && c.g.s[1].u[im].sup); OK(!c.g.s[0].u[tm].sup);      // only the enemies in the tile
}
REGOLA(jump_mina, "Azioni di movimento", "Con un Jump scatta solo la mina sul lato da cui si atterra; se colpisce, la pedina resta nella tessera d’arrivo", "") {
  Campo c(2, SM, ORK); c.presidio(); c.g.s[0].upused = 0; const int am = c.metti(0, "Assault Marines", "A2"); c.carta(0, "scarti", "Assault M. (Assault)"); c.metti(1, "Kommandos A", "E2");
  c.mina(1, "A2", "B2"); c.mina(1, "A2", "B3"); c.mina(1, "B2", "C3"); c.mina(1, "B3", "C3");
  auto v = c.opz(0, "Assault M. (Charge)"); c.fai(0, cerca(v, JUMP, [&](const Opt& q) { return q.tt == c.T("C3"); }));
  OK(c.g.s[0].u[am].t == c.T("C3")); OK(c.quante(0, "rimosse", "Assault M. (Assault)") == 1); OK(c.minata(1, "A2", "B2") && c.minata(1, "A2", "B3")); OK(c.minata(1, "B2", "C3") + c.minata(1, "B3", "C3") == 1);
}
REGOLA(lead, "Azioni di movimento", "Lead X: la pedina si muove e porta con sé quante vuole (anche nessuna) delle proprie pedine non soppresse nella sua tessera", "") {
  Campo c(2, SM, NEC); c.presidio(); c.metti(0, "Captain", "B2"); const int tm = c.metti(0, "Tactical Marines", "B2"), sa = c.metti(0, "Scouts A", "B2"), dv = c.metti(0, "Devastators", "B2"); c.g.s[0].u[dv].sup = 1; c.scoperta(0, "C2");
  std::set<int> m; for (auto& o : c.opz(0, "Captain")) if (o.k == LEAD && arrivo(o) == c.T("C2")) m.insert(o.mask);
  OK(m == std::set<int>{0, 1 << tm, 1 << sa, 1 << tm | 1 << sa});
  c.fai(0, cerca(c.opz(0, "Captain"), LEAD, [&](const Opt& o) { return o.mask == (1 << tm | 1 << sa) && arrivo(o) == c.T("C2"); })); OK(c.dove(0, "Tactical Marines") == c.T("C2") && c.dove(0, "Scouts A") == c.T("C2") && c.dove(0, "Captain") == c.T("C2")); OK(c.dove(0, "Devastators") == c.T("B2"));
}
REGOLA(lead_guerrieri, "Azioni di movimento", "I Tyranid Warriors con Lead portano solo pedine Troop della propria squadra", "") {
  Campo c(2, TYR, SM); c.presidio(); c.metti(0, "Warriors", "B2"); const int t0 = c.metti(0, "Termagants", "B2"), t1 = c.metti(0, "Termagants", "B2", 1), ho = c.metti(0, "Hormagaunts", "B2"), zo = c.metti(0, "Zoanthrope", "B2"), ht = c.metti(0, "Hive Tyrant", "B2"); c.scoperta(0, "C2");
  int viste = 0; for (auto& o : c.opz(0, "Warriors (Bolster)")) if (o.k == LEAD) { viste++; OK(!(o.mask & ~(1 << t0 | 1 << t1))); OK(!(o.mask & (1 << ho | 1 << zo | 1 << ht))); } OK(viste > 0);
}
REGOLA(volo, "Tratti", "Flying: un’azione che muove supera le tessere non attraversabili (contano 1) senza potersi fermare, e senza segnalino né Fog of War per loro", "") {
  Campo c(10, NEC, SM); c.presidio(); c.metti(0, "Wraiths", "C2"); c.fog(0, "riserva", 5); auto v = c.opz(0, "Wraiths");
  OK(!arrivi(v, SCOUT).count(c.T("C3"))); OK(arrivi(v, SCOUT).count(c.T("C4")));
  c.fai(0, cerca(v, SCOUT, [&](const Opt& o) { return o.np == 2 && o.path[0] == c.T("C3") && o.path[1] == c.T("C4"); })); OK(c.dove(0, "Wraiths") == c.T("C4")); OK(c.segno(0, "C3") == 0); OK(c.segno(0, "C4") == 1); OK(c.quanteFog(0, "riserva") == 4);
  Campo d(10, SM, NEC); d.presidio(); d.metti(0, "Tactical Marines", "C2"); d.scoperta(0, "C4"); OK(!arrivi(d.opz(0, "Tactical (Assault)"), MOVE).count(d.T("C4")));      // without Flying the tile is not there
  d.metti(0, "Assault Marines", "C2"); OK(arrivi(d.opz(0, "Assault M. (Charge)"), MOVE).count(d.T("C4")));
}
REGOLA(impraticabile, "Tessere non attraversabili", "Nessuna pedina entra in una tessera non attraversabile, ci si ferma o ci finisce spinta o in rotta; conta 1 di distanza", "") {
  for (int n : {10, 11}) { const int m = MAPPA(n); const Scen& q = SC[m]; OK(q.xx != 0); for (int t = 0; t < q.n; t++) for (int z = 0; z < q.na[t]; z++) OK(!((q.xx >> q.ad[t][z]) & 1)); }
  Campo c(10, SM, NEC); c.presidio(); OK(c.g.dist(c.T("C2"), c.T("C4")) == 2);
  c.metti(1, "Deathmarks", "C2"); c.carta(1, "scarti", "Deathmarks"); c.metti(0, "Captain", "C2");
  Persona p(1); c.fai(0, cerca(c.opz(0, "Captain"), PUSHA), bit(1, c.U(1, "Deathmarks"))); OK(p.r.ha(CH_TILE)); for (auto& d : p.r.chieste) if (d.first == CH_TILE) for (int t : d.second) OK(t != c.T("C3") && t != c.T("D2"));
  OK(c.dove(1, "Deathmarks") != c.T("C3") && c.dove(1, "Deathmarks") != c.T("D2"));
}
REGOLA(tessera_colline_copertura, "Colline", "La Cover di una collina è sempre 3", "") {
  int colline = 0; for (int m : V2) { const Scen& q = SC[m]; for (int t = 0; t < q.n; t++) if ((q.hills >> t) & 1) { colline++; OK(q.cover[t] == 3); } } OK(colline > 0);
}
