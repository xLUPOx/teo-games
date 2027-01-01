// How a game ends: rulebook «Scenarios» («How a game ends», «Full Rout») and the victory conditions of the scenario book.
#pragma once
#include "comune.hpp"
#include "duemazzi.hpp"

/** Removes every unit card of a side from hand, deck, discard pile and bid: the counters stay on the board. */
static void senza_carte_unita(Campo& c, int i) { for (int k = 0; k < c.g.nk(i); k++) if (c.g.cd(i, k).u >= 0) c.g.s[i].hand[k] = c.g.s[i].deck[k] = c.g.s[i].disc[k] = c.g.s[i].play[k] = 0; }
/** The objective tiles of the map. */
static std::vector<int> obiettivi(Campo& c) { std::vector<int> v; for (int t = 0; t < c.g.N(); t++) if (c.g.pts(t)) v.push_back(t); return v; }
static const char* nome(Campo& c, int t) { return SC[c.g.sc].nm[t].c_str(); }

REGOLA(fine_subito, "Come finisce", "Un obiettivo si controlla subito, anche a metà di un turno: chi lo raggiunge ha vinto", "") {
  Campo c(2, SM, NEC); c.presidio(); c.g.s[0].mk[c.T("C3")] = 2; c.g.s[0].mk[c.T("D2")] = 2; c.metti(0, "Tactical Marines", "B1"); c.scoperta(0, "B1"); OK(c.g.op(0) == 6); c.g.check(); OK(c.g.winner < 0);
  c.fai(0, cerca(c.opz(0, "Tactical (Assault)"), CONTROL)); OK(c.g.op(0) == 7 && c.g.winner == 0);
}
REGOLA(fine_insieme, "Come finisce", "Se i due giocatori raggiungono un obiettivo insieme, vince chi ha l’iniziativa", "") {
  for (int init = 0; init < 2; init++) { Campo c(1, SM, NEC); c.g.init = init; c.g.check(); OK(c.g.winner == init); }      // both without a Control unit on the board
}
REGOLA(fine_senza_carte, "Come finisce", "Chi resta senza carte unità in mazzo, mano e scarti perde, in ogni scenario; le carte in riserva non contano", "Contrasto: il rulebook dice che in Capture the flag vale come un Full Rout; vale la tabella delle fonti (perde).") {
  for (int n : {1, 2, 3, 5, 8, 9, 15}) { Campo c(n, SM, NEC); c.presidio(); c.g.check(); OK(c.g.winner < 0); senza_carte_unita(c, 1); c.carta(1, "riserva", "Deathmarks", 2); c.g.check(); OK(c.g.winner == 0); }
}
REGOLA(fine_full_rout, "Come finisce", "Full Rout: il nemico non ha in campo nessuna unità Control che possa agire (tutte in rotta, Fallen o fuori); una soppressa conta ancora", "") {
  for (int n : {1, 6, 14, 2}) { Campo c(n, SM, NEC); c.presidio(); const int w = c.g.dep(1, 0); const int d = c.metti(1, "Deathmarks", nome(c, w)); c.g.s[1].u[c.U(1, "Lychguard")] = Unit();
    c.g.s[1].u[d].sup = 1; c.g.check(); OK(c.g.winner < 0); c.g.s[1].u[d].sup = 0; c.g.s[1].u[d].rout = 1; c.g.check(); OK(c.g.winner == 0); }
}
REGOLA(fine_controllo_solo, "Come finisce", "Full Rout: le unità che non sono Control, anche se in campo, non lo impediscono", "") {
  Campo c(1, SM, NEC); c.presidio(); for (int u = 0; u < c.g.nu(1); u++) c.g.s[1].u[u] = Unit(); c.metti(1, "Immortals", nome(c, c.g.dep(1, 0))); OK(!c.g.ui(1, c.U(1, "Immortals")).control); c.g.check(); OK(c.g.winner == 0);
}
