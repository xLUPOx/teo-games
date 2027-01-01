// The scenario book: kinds of mission, goals, the special rules of each scenario. Map data (tiles, Cover, markers, counters)
// are compared with the book by strumenti/estrai_mappe.mjs.
#pragma once
#include "comune.hpp"
#include "fine.hpp"
#include "fazioni.hpp"

REGOLA(sb_obiettivi, "Scenario book", "Il traguardo di ogni scenario: punti obiettivo, reliquie, punti vittoria, carte evacuate o bombardamenti, per ciascun giocatore", "") {
  const std::vector<std::array<int, 3>> presa = {{2, 7, 7}, {4, 8, 4}, {5, 4, 4}, {7, 5, 6}, {10, 8, 4}, {11, 5, 5}, {12, 9, 9}, {13, 7, 7}};
  for (auto& q : presa) { Campo c(q[0], SM, NEC); OK(c.g.goal(0) == q[1] && c.g.goal(1) == q[2]); }
  { Campo c(3, SM, NEC); OK(c.g.goal(0) == 2 && SC[c.g.sc].target == 15); }      // the attacker takes 2 objectives, the defender reaches 15 points
  { Campo c(8, SM, NEC); OK(SC[c.g.sc].target == 18); }
  { Campo c(9, SM, NEC); OK(c.g.goal(0) == 2 && SC[c.g.sc].target == 8); }        // 2 objectives, or 8 cards evacuated
  { Campo c(15, SM, NEC); OK(c.g.goal(0) == 3 && SC[c.g.sc].target == 5); }       // all 3 hills, or 5 strikes
  for (int n : {1, 6, 14}) { Campo c(n, SM, NEC); OK(obiettivi(c).empty()); }      // Deathmatch: no objective tiles
}
REGOLA(sb_cattura, "Scenario book", "Capture the flag: vince chi per primo controlla tessere che valgono i punti richiesti dallo scenario", "") {
  Campo c(7, SM, NEC); c.presidio(); std::vector<int> ob = obiettivi(c); int punti = 0, ultima = -1; for (int t : ob) { if (punti + c.g.pts(t) >= c.g.goal(0)) { ultima = t; break; } punti += c.g.pts(t); c.g.s[0].mk[t] = 2; } OK(ultima >= 0);
  c.metti(0, "Tactical Marines", nome(c, ultima)); c.g.s[0].mk[ultima] = 1; c.g.check(); OK(c.g.winner < 0); c.fai(0, cerca(c.opz(0, "Tactical (Assault)"), CONTROL)); OK(c.g.winner == 0);
}
REGOLA(sb_bastione_presa, "Scenario book", "3 The bastion: un obiettivo preso dall’attaccante non si può riprendere", "") {
  Campo c(3, SM, NEC); c.presidio(); const int t = obiettivi(c)[0]; c.g.s[0].mk[t] = 2; c.g.s[1].mk[t] = 1; c.metti(1, "Deathmarks", nome(c, t)); OK(!ha(c.opz(1, "Deathmarks"), CONTROL));
  c.g.s[0].mk[t] = 1; c.g.s[1].mk[t] = 2; c.metti(0, "Tactical Marines", nome(c, obiettivi(c)[1])); c.g.s[0].mk[obiettivi(c)[1]] = 1; c.g.s[1].mk[obiettivi(c)[1]] = 2; OK(ha(c.opz(0, "Tactical (Assault)"), CONTROL));      // the attacker does take one back
  Campo d(3, SM, DRU); d.presidio(); const int x = obiettivi(d)[0]; d.g.s[0].mk[x] = 2; d.g.s[1].mk[x] = 1; d.metti(1, "Reavers", nome(d, x)); OK(!ha(d.opz(1, "Reavers"), DESPOIL));
}
REGOLA(sb_bastione_punti, "Scenario book", "3 The bastion: a fine round il difensore segna 1 punto per tessera obiettivo tenuta (al massimo 3); a 15 vince; l’attaccante vince appena controlla 2 dei 3 obiettivi", "") {
  Campo c(3, SM, NEC); c.presidio(); const std::vector<int> ob = obiettivi(c); OK((int)ob.size() == 3); const char* chi[3] = {"Deathmarks", "Lychguard", "Wraiths"}; for (int z = 0; z < 3; z++) { c.g.s[1].mk[ob[z]] = 2; c.metti(1, chi[z], nome(c, ob[z])); }
  c.g.s[1].score = 9; endRound(c.g); OK(c.g.s[1].score == 12 && c.g.winner < 0); endRound(c.g); OK(c.g.s[1].score == 15 && c.g.winner == 1);
  Campo d(3, SM, NEC); d.presidio(); const std::vector<int> o2 = obiettivi(d); d.g.s[0].mk[o2[0]] = 2; d.metti(0, "Tactical Marines", nome(d, o2[1])); d.g.s[0].mk[o2[1]] = 1; d.fai(0, cerca(d.opz(0, "Tactical (Assault)"), CONTROL)); OK(d.g.winner == 0);
}
REGOLA(sb_faro, "Scenario book", "4 e 10 The beacon: finché controlli il faro, ogni altro Control lì (solo il giocatore 1) aggiunge una stella che vale 1 punto; chi prende il faro ha le sue stelle", "") {
  for (int n : {4, 10}) { Campo c(n, SM, NEC); c.presidio(); const int f = SC[c.g.sc].beacon; OK(f >= 0); const int base = c.g.pts(f); c.g.s[0].mk[f] = 2; c.metti(0, "Tactical Marines", nome(c, f)); OK(c.g.op(0) == base);
    c.fai(0, cerca(c.opz(0, "Tactical (Assault)"), CONTROL)); OK(c.g.pts(f) == base + 1 && c.g.op(0) == base + 1);
    c.g.s[0].u[c.U(0, "Tactical Marines")] = Unit(); c.metti(1, "Deathmarks", nome(c, f)); c.g.s[1].mk[f] = 1; c.fai(1, cerca(c.opz(1, "Deathmarks"), CONTROL)); OK(c.g.op(1) == base + 1 && c.g.op(0) == 0);
    OK(!ha(c.opz(1, "Deathmarks"), CONTROL)); }      // the second player cannot add stars
}
REGOLA(sb_reliquie, "Scenario book", "5 e 11 Salvage: una reliquia presa non si può riprendere, neanche con Despoil", "") {
  for (int n : {5, 11}) { Campo c(n, SM, DRU); c.presidio(); const int t = obiettivi(c)[0]; c.g.s[0].mk[t] = 2; c.g.s[1].mk[t] = 1; c.metti(1, "Kabalites", nome(c, t)); OK(!ha(c.opz(1, "Kabalites (Poison)"), CONTROL)); c.metti(1, "Reavers", nome(c, t)); c.scoperta(1, nome(c, t));
    OK(!ha(c.opz(1, "Reavers"), DESPOIL)); OK(c.g.s[0].mk[t] == 2); }
}
REGOLA(sb_reliquie_parita, "Scenario book", "11 The drifting hulk: quando tutte le reliquie sono prese e nessuno è arrivato al traguardo, vince chi ne ha di più; a parità chi ha l’iniziativa", "Lo scenario book scrive «se ognuno ne ha 4, vince chi ha l’iniziativa».") {
  for (int init = 0; init < 2; init++) { Campo c(11, SM, NEC); c.presidio(); c.g.init = init; const std::vector<int> ob = obiettivi(c); int tot = 0; for (int t : ob) tot += c.g.pts(t); OK(tot == 8);
    int n0 = 0; for (int t : ob) { const int chi = n0 + c.g.pts(t) <= 4 ? 0 : 1; if (chi == 0) n0 += c.g.pts(t); c.g.s[chi].mk[t] = 2; } OK(c.g.op(0) == 4 && c.g.op(1) == 4); c.g.check(); OK(c.g.winner == init); }
}
REGOLA(sb_full_rout_non_chiude, "Scenario book", "Il Full Rout non chiude gli scenari 5 e 8; nel 9 non lo chiude quello del difensore (quello dell’attaccante sì)", "") {
  for (int n : {5, 8}) for (int chi = 0; chi < 2; chi++) { Campo c(n, SM, NEC); c.presidio(); for (int u = 0; u < c.g.nu(chi); u++) c.g.s[chi].u[u].rout = 1; c.g.check(); OK(c.g.winner < 0); }
  { Campo c(9, SM, NEC); c.presidio(); for (int u = 0; u < c.g.nu(1); u++) c.g.s[1].u[u].rout = 1; c.g.check(); OK(c.g.winner < 0); }
  { Campo c(9, SM, NEC); c.presidio(); for (int u = 0; u < c.g.nu(0); u++) c.g.s[0].u[u].rout = 1; c.g.check(); OK(c.g.winner == 1); }
}
REGOLA(sb_supremazia, "Scenario book", "8 The shield generators: a fine round ciascuno segna i punti obiettivo che controlla; a 18 vince, se ci arrivano insieme chi ne ha di più, a parità chi ha l’iniziativa", "") {
  for (int init = 0; init < 2; init++) { Campo c(8, SM, NEC); c.presidio(); c.g.init = init; const std::vector<int> ob = obiettivi(c); OK(ob.size() >= 2); c.g.s[0].mk[ob[0]] = 2; c.g.s[1].mk[ob[1]] = 2; endRound(c.g); OK(c.g.s[0].score == c.g.pts(ob[0]) && c.g.s[1].score == c.g.pts(ob[1]) && c.g.winner < 0);
    c.g.s[0].score = 18 - c.g.pts(ob[0]); c.g.s[1].score = 18 - c.g.pts(ob[1]); endRound(c.g); OK(c.g.winner == init); }
  { Campo c(8, SM, NEC); c.presidio(); c.g.init = 1; const std::vector<int> ob = obiettivi(c); c.g.s[0].mk[ob[0]] = 2; c.g.s[0].score = 20; c.g.s[1].score = 19; endRound(c.g); OK(c.g.winner == 0); }
}
REGOLA(sb_evacuazione, "Scenario book", "9 Evacuation: dalla round 4, a fine round, se il difensore controlla la Pad può togliere dal gioco 1 carta di un suo lì, non soppresso né in rotta: dagli scarti o, se non ne ha, dal mazzo (poi mescolato); finite le carte dell’unità la pedina esce", "") {
  Campo c(9, SM, NEC); c.presidio(); const int pad = SC[c.g.sc].pad; OK(pad >= 0); c.g.s[1].mk[pad] = 2; const int d = c.metti(1, "Deathmarks", nome(c, pad)); for (int k = 0; k < c.g.nk(1); k++) if (c.g.cd(1, k).u == d) c.g.s[1].deck[k] = 0; c.carta(1, "scarti", "Deathmarks"); c.carta(1, "mazzo", "Deathmarks"); c.carta(1, "mazzo", "Lychguard", 3);      // exactly two Deathmarks cards
  c.g.round = 3; endRound(c.g); OK(c.totale(1, "rimosse") == 0);
  c.g.round = 4; endRound(c.g); OK(c.quante(1, "rimosse", "Deathmarks") == 1 && c.quante(1, "scarti", "Deathmarks") == 0 && c.g.s[1].score == 1 && c.g.on(1, d));
  endRound(c.g); OK(c.quante(1, "rimosse", "Deathmarks") == 2 && c.g.s[1].score == 2 && !c.g.on(1, d));
  Campo e(9, SM, NEC); e.presidio(); e.g.s[1].mk[pad] = 2; e.metti(1, "Deathmarks", nome(e, pad)); e.g.s[1].u[e.U(1, "Deathmarks")].sup = 1; e.carta(1, "scarti", "Deathmarks", 2); e.g.round = 4; endRound(e.g); OK(e.totale(1, "rimosse") == 0);
}
REGOLA(sb_in_inferiorita, "Scenario book", "9 Outnumbered: l’attaccante prende un obiettivo anche con nemici sulla tessera, se ha più unità di loro (quelle in rotta o Fallen non contano)", "") {
  Campo c(9, SM, NEC); c.presidio(); const int t = obiettivi(c)[0]; c.g.s[1].mk[t] = 2; c.g.s[0].mk[t] = 1; c.metti(0, "Tactical Marines", nome(c, t)); c.metti(1, "Deathmarks", nome(c, t)); OK(!ha(c.opz(0, "Tactical (Assault)"), CONTROL));
  c.metti(0, "Assault Marines", nome(c, t)); OK(ha(c.opz(0, "Tactical (Assault)"), CONTROL)); const int l = c.metti(1, "Lychguard", nome(c, t)); OK(!ha(c.opz(0, "Tactical (Assault)"), CONTROL)); c.g.s[1].u[l].rout = 1; OK(ha(c.opz(0, "Tactical (Assault)"), CONTROL));
  Campo e(9, NEC, SM); e.presidio(); const int x = obiettivi(e)[0]; e.g.s[1].mk[x] = 2; e.g.s[0].mk[x] = 1; e.g.s[0].u[e.U(0, "Deathmarks")] = Unit(); e.metti(0, "Lychguard", nome(e, x)); e.metti(1, "Tactical Marines", nome(e, x));
  bool entrando = false; for (auto& o : e.opz(0, "Deathmarks")) entrando |= o.k == CONTROL && o.place == x; OK(entrando);      // 2 against 1 once it is there
  e.metti(1, "Assault Marines", nome(e, x)); entrando = false; for (auto& o : e.opz(0, "Deathmarks")) entrando |= o.k == CONTROL && o.place == x; OK(!entrando);      // 2 against 2
}
REGOLA(sb_pad, "Scenario book", "9 Landing zone: finché il difensore controlla la Pad, le sue reclute possono entrare anche lì", "") {
  Campo c(9, SM, NEC); c.presidio(); const int pad = SC[c.g.sc].pad; c.g.s[1].u[c.U(1, "Deathmarks")] = Unit(); c.g.s[1].mk[pad] = 1; OK(!entra(c, 1, "Deathmarks").count(pad)); c.g.s[1].mk[pad] = 2; OK(entra(c, 1, "Deathmarks").count(pad));
}
REGOLA(sb_bombardamenti, "Scenario book", "15 The high ground: a fine round, se l’attaccante controlla meno di 2 colline, il difensore colpisce con 2 dadi un’unità nemica fuori dalle colline e prende 1 stella, anche senza bersaglio", "") {
  Campo c(15, SM, NEC); c.presidio(); std::vector<int> colline, piane; for (int t = 0; t < c.g.N(); t++) ((SC[c.g.sc].hills >> t) & 1 ? colline : piane).push_back(t); OK(colline.size() == 3);
  const int a = c.metti(0, "Tactical Marines", nome(c, colline[0])); c.carta(0, "mazzo", "Tactical (Assault)", 2); c.g.s[0].u[c.U(0, "Assault Marines")] = Unit(); Mask m = 0; c.g.force = &m; endRound(c.g); OK(c.g.s[1].score == 1 && c.totale(0, "rimosse") == 0);      // the only unit is on a hill
  c.g.s[0].u[a].t = piane[0]; c.g.s[0].mk[colline[0]] = 2; endRound(c.g); OK(c.g.s[1].score == 2 && c.totale(0, "rimosse") == 1);
  c.g.s[0].mk[colline[1]] = 2; endRound(c.g); OK(c.g.s[1].score == 2 && c.totale(0, "rimosse") == 1); c.g.force = nullptr;      // two hills: no strike
}
REGOLA(sb_colline_difensore, "Scenario book", "15: il difensore non controlla mai una collina; il suo Control toglie solo il segnalino dell’attaccante; l’attaccante la prende anche con nemici sopra", "") {
  Campo c(15, SM, NEC); c.presidio(); int h = -1; for (int t = 0; t < c.g.N() && h < 0; t++) if ((SC[c.g.sc].hills >> t) & 1) h = t; c.metti(1, "Deathmarks", nome(c, h)); c.g.s[1].mk[h] = 1; OK(!ha(c.opz(1, "Deathmarks"), CONTROL));
  c.g.s[0].mk[h] = 2; c.fai(1, cerca(c.opz(1, "Deathmarks"), CONTROL)); OK(c.g.s[0].mk[h] == 1 && c.g.s[1].mk[h] != 2);
  c.metti(0, "Tactical Marines", nome(c, h)); OK(ha(c.opz(0, "Tactical (Assault)"), CONTROL));
}
REGOLA(sb_colline, "Scenario book", "Colline (12-15): da collina a collina la Cover del bersaglio non conta, da qualsiasi altra tessera sì", "") {
  for (int n : {12, 13, 14, 15}) { Campo c(n, SM, NEC); std::vector<int> colline; int piana = -1; for (int t = 0; t < c.g.N(); t++) if ((SC[c.g.sc].hills >> t) & 1) colline.push_back(t); OK(colline.size() >= 2);
    const int a = c.metti(0, "Tactical Marines", nome(c, colline[0])), d = c.metti(1, "Deathmarks", nome(c, colline[1])); const int dist = c.g.dist(colline[0], colline[1]); const int df = c.g.ui(1, d).df; OK(c.g.tn(0, 1, d, dist, false, colline[0]) == df + dist);
    for (int t = 0; t < c.g.N() && piana < 0; t++) if (!((SC[c.g.sc].hills >> t) & 1) && c.g.dist(t, colline[1]) == 1) piana = t; OK(c.g.tn(0, 1, d, 1, false, piana) == df + 3 + 1); (void)a; }
}
REGOLA(sb_due_ingressi, "Scenario book", "Due segnalini d’ingresso: la squadra A entra da uno e la B dall’altro; le altre unità scelgono", "") {
  Campo c(3, SM, NEC); esplora_tutto(c); const int a = c.g.dep(0, 0), b = c.g.dep(0, 1); OK(a != b); c.g.s[0].u[c.U(0, "Tactical Marines")] = Unit(); c.g.s[0].u[c.U(0, "Assault Marines")] = Unit();
  OK(entra(c, 0, "Tactical (Assault)") == std::set<int>{a}); OK(entra(c, 0, "Assault M. (Charge)") == std::set<int>{b}); OK(entra(c, 0, "Dreadnought") == std::set<int>{a, b});
}
