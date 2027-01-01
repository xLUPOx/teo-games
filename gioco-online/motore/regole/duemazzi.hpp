// Tyranids and Astra Militarum (rulebook «Two-deck factions» and their two entries): two decks, sergeants with a counter,
// several counters, Synapse, Spawn, Vox, Order, Ranks and Muster, Synaptic Surge, where recruits enter.
#pragma once
#include "comune.hpp"
#include "fazioni.hpp"

/** How many cards of a zone belong to the Troop deck and how many to the Leader deck. */
static std::pair<int, int> mazzi(Campo& c, int i, const char* z) { int t = 0, l = 0; for (int k = 0; k < c.g.nk(i); k++) (c.g.cd(i, k).dk ? l : t) += c.zona(i, z)[k]; return {t, l}; }
static std::set<int> tipi(const std::vector<Opt>& v) { std::set<int> s; for (auto& o : v) s.insert(o.k); return s; }
static bool solo(const std::vector<Opt>& v, std::set<int> ammessi) { for (auto& o : v) if (!ammessi.count(o.k)) return false; return true; }

// ---------------------------------------------------------------- the two decks
REGOLA(mazzi_due, "Due mazzi", "Tyranids e Astra Militarum: a ogni round si pescano 3 carte dal Troop deck e 1 dal Leader deck", "") {
  for (int f : {TYR_, AM_}) { Campo c(2, f, SM); c.presidio(); c.carta(0, "mazzo", f == TYR_ ? "Warriors (Bolster)" : "Commissar A (Muster)", 3); c.carta(0, "mazzo", f == TYR_ ? "Termagants (Spawn)" : "Guardsmen A (Trench)", 5); c.g.drawHand(0); OK(mazzi(c, 0, "mano") == std::make_pair(3, 1)); }
}
REGOLA(mazzi_scarti, "Due mazzi", "Ogni mazzo ha i suoi scarti: quando un mazzo finisce si rimescolano solo i suoi", "") {
  Campo c(2, TYR, SM); c.presidio(); c.carta(0, "scarti", "Warriors (Bolster)", 2); c.carta(0, "scarti", "Termagants (Spawn)", 2); for (int k = 0; k < c.g.nk(0); k++) c.g.s[0].deck[k] = 0;
  c.g.draw(0, 1, 1); OK(c.quante(0, "mano", "Warriors (Bolster)") == 1); OK(c.quante(0, "mazzo", "Warriors (Bolster)") == 1); OK(c.quante(0, "scarti", "Termagants (Spawn)") == 2);
}
REGOLA(mazzi_fog, "Due mazzi", "Le Fog of War stanno tutte nel Troop deck", "") { for (int f : {TYR_, AM_}) { Campo c(2, f, SM); OK(c.g.cd(0, c.g.fog(0)).dk == 0); } }
REGOLA(mazzi_command, "Due mazzi", "Command e Recon pescano solo dal Troop deck", "") {
  Campo c(2, TYR, SM); c.presidio(); c.carta(0, "mazzo", "Warriors (Bolster)", 3); c.carta(0, "mazzo", "Termagants (Spawn)", 5);
  c.tira(0, cerca(c.opz(0, "Hive Mind"), COMMAND)); OK(mazzi(c, 0, "mano") == std::make_pair(3, 0));
  c.metti(0, "Von Ryan's Leapers", "B2"); c.fog(0, "mano"); c.tira(0, cerca(c.opz(0, "Leapers (Charge)"), RECON)); OK(mazzi(c, 0, "mano") == std::make_pair(4, 0));
}
REGOLA(mazzi_relay, "Due mazzi", "Relay X pesca fino a X carte dal Leader deck, giocabili nel turno", "") {
  Campo c(2, TYR, SM); c.presidio(); c.carta(0, "mazzo", "Warriors (Bolster)", 3); c.carta(0, "mazzo", "Termagants (Spawn)", 3);
  c.tira(0, cerca(c.opz(0, "Hive Mind"), RELAY)); OK(mazzi(c, 0, "mano") == std::make_pair(0, 2)); OK(mazzi(c, 0, "mazzo") == std::make_pair(4, 1));      // the fourth Troop card is the one presidio() leaves in the deck
}
REGOLA(mazzi_bolster, "Due mazzi", "Bolster prende carte di tutti e due i mazzi, Leader e Troop, mescolate come vuoi (con Bolster 4 anche quattro sergenti); una lettera di squadra lo limita alle carte di quella squadra, sergente compreso", "") {
  Campo c(2, TYR, SM); c.presidio(); c.carta(0, "riserva", "Warriors (Bolster)", 2); c.carta(0, "riserva", "Termagants (Spawn)", 4); c.carta(0, "riserva", "Hormagaunts (Assault)");
  const int w = c.K_(0, "Warriors (Bolster)"), t = c.K_(0, "Termagants (Spawn)"), h = c.K_(0, "Hormagaunts (Assault)");
  auto v = c.opz(0, "Hive Mind"); OK(conta(v, BOLSTER) == 1); const Opt o = cerca(v, BOLSTER); OK(o.x == 4 && o.sq == 0);
  OK(c.g.recruitable(0, w, BOLSTER, 0) && c.g.recruitable(0, t, BOLSTER, 0) && c.g.recruitable(0, h, BOLSTER, 0));
  OK(c.g.recruitable(0, w, BOLSTER, A_) && c.g.recruitable(0, t, BOLSTER, A_) && !c.g.recruitable(0, h, BOLSTER, A_));
  int8_t pk[4] = {(int8_t)w, (int8_t)w, (int8_t)t, (int8_t)t}; Mask m = 0; c.g.apply(0, o, &m, pk, 4); c.g.force = nullptr;
  OK(c.quante(0, "scarti", "Warriors (Bolster)") == 2 && c.quante(0, "scarti", "Termagants (Spawn)") == 2);
}
REGOLA(mazzi_support, "Due mazzi", "Support prende solo carte Troop, e così la carta che arriva con uno Spawn", "") {
  Campo c(2, TYR, SM); c.presidio(); c.carta(0, "riserva", "Warriors (Bolster)"); c.carta(0, "riserva", "Termagants (Spawn)");
  const int w = c.K_(0, "Warriors (Bolster)"), t = c.K_(0, "Termagants (Spawn)");
  c.g.s[0].die = STRAT; c.g.s[0].upused = 0; const Opt o = cerca(c.opz(0, "Hive Mind"), SUPPORT); OK(o.x == 2);
  OK(c.g.recruitable(0, t, SUPPORT, o.sq) && !c.g.recruitable(0, w, SUPPORT, o.sq));
  const Opt s = cerca(c.opz(0, "Warriors (Bolster)"), SPAWN); OK(c.g.recruitable(0, t, BOLSTER, s.sq) && !c.g.recruitable(0, w, BOLSTER, s.sq));
}
REGOLA(sergente_rotta, "Due mazzi", "Un sergente con pedina in rotta conta come fuori dal tabellone: niente Synapse o Vox e nessuna azione delle sue carte; reclutare non toglie la rotta, giocare la carta la toglie e basta", "") {
  Campo c(2, TYR, SM); c.presidio(); const int w = c.metti(0, "Warriors", "B2"), t = c.metti(0, "Termagants", "B2"); c.g.s[0].u[w].rout = 1; OK(!c.g.inSyn(0, t));
  c.carta(0, "riserva", "Warriors (Bolster)"); auto g = c.opz(0, "Hive Mind"); const Opt o = cerca(g, BOLSTER); int8_t pk[1] = {(int8_t)c.K_(0, "Warriors (Bolster)")}; Mask m = 0; c.g.apply(0, o, &m, pk, 1); c.g.force = nullptr; OK(c.g.s[0].u[w].rout);
  auto v = c.opz(0, "Warriors (Bolster)"); OK(tipi(v) == std::set<int>{READYSELF, HUNKER}); c.fai(0, cerca(v, READYSELF)); OK(!c.g.s[0].u[w].rout && c.dove(0, "Warriors") == c.T("B2"));
  Campo d(2, AM, SM); d.presidio(); const int cm = d.metti(0, "Commissar A", "B2"), gd = d.metti(0, "Guardsmen A", "B2"); OK(d.g.inVox(0, gd)); d.g.s[0].u[cm].rout = 1; OK(!d.g.inVox(0, gd));
}
REGOLA(lost_synapse, "Due mazzi", "Lost Synapse entra nel Troop deck appena non hai in campo, non in rotta, nessuna pedina Warriors, Zoanthrope, Lictor o Hive Tyrant", "") {
  for (const char* chi : {"Warriors", "Zoanthrope", "Lictor", "Hive Tyrant"}) { Campo c(2, TYR, SM); c.presidio(); const int u = c.metti(0, chi, "B2"); c.carta(0, "riserva", "Low Morale"); c.g.check(); OK(c.quante(0, "mazzo", "Low Morale") == 0); c.g.s[0].u[u].rout = 1; c.g.check(); OK(c.quante(0, "mazzo", "Low Morale") == 1); OK(c.g.cd(0, c.K_(0, "Low Morale")).dk == 0); }
}
REGOLA(low_morale, "Due mazzi", "Low Morale entra nel Leader deck appena non hai in campo, non in rotta, nessuna pedina Commissar", "") {
  for (const char* chi : {"Commissar A", "Commissar B"}) { Campo c(2, AM, SM); c.presidio(); const int u = c.metti(0, chi, "B2"); c.carta(0, "riserva", "Low Morale"); c.g.check(); OK(c.quante(0, "mazzo", "Low Morale") == 0); c.g.s[0].u[u].rout = 1; c.g.check(); OK(c.quante(0, "mazzo", "Low Morale") == 1); OK(c.g.cd(0, c.K_(0, "Low Morale")).dk == 1); }
}
REGOLA(low_morale_offerta, "Due mazzi", "Low Morale ha iniziativa 0 e, quando ce l’hai in mano, devi offrirla", "") {
  Campo c(2, AM, SM); c.presidio(); c.carta(0, "mano", "Low Morale"); c.carta(0, "mano", "Guardsmen A (Trench)"); OK(c.g.cd(0, c.K_(0, "Low Morale")).init == 0);
  P.g = c.g; P.fase = PUNTATA; P.puntate[0] = P.puntate[1] = -2; const string no = scegli(0, ("p " + std::to_string(c.K_(0, "Guardsmen A (Trench)"))).c_str(), ""); OK(no.find("Low Morale va puntata") != string::npos);
  const string si = scegli(0, ("p " + std::to_string(c.K_(0, "Low Morale"))).c_str(), ""); OK(si.find("\"ok\":true") != string::npos); P.fase = PREPARAZIONE;
}
REGOLA(low_morale_turno, "Due mazzi", "Una Low Morale pescata durante il turno non fa niente e a fine turno va negli scarti", "") {
  Campo c(2, AM, SM); c.presidio(); c.carta(0, "mano", "Low Morale"); std::vector<Opt> v; c.g.options(0, c.K_(0, "Low Morale"), v); OK(v.empty()); c.g.endTurn(0); OK(c.quante(0, "scarti", "Low Morale") == 1);
}
REGOLA(low_morale_esce, "Due mazzi", "Se quando la peschi c’è di nuovo un sergente in campo, Low Morale si toglie dal mazzo e peschi un’altra carta dallo stesso mazzo", "") {
  Campo c(2, AM, SM); c.presidio(); c.metti(0, "Commissar A", "B2"); c.carta(0, "mazzo", "Low Morale"); c.carta(0, "scarti", "Lord Commander"); c.g.draw(0, 1, 1); OK(c.quante(0, "mano", "Lord Commander") == 1); OK(c.quante(0, "riserva", "Low Morale") == 1 && c.quante(0, "mano", "Low Morale") == 0);
}

// ---------------------------------------------------------------- several counters
REGOLA(pedine_una, "Più pedine", "Le pedine di un’unità condividono le carte: una carta agisce con una sola", "") {
  Campo c(2, AM, SM); c.presidio(); const int a = c.metti(0, "Guardsmen A", "B2"), b = c.metti(0, "Guardsmen A", "B3", 1); c.metti(0, "Commissar A", "B2"); c.metti(1, "Tactical Marines", "B4"); auto v = c.opz(0, "Guardsmen A (Trench)");
  OK(esiste(v, ATTACK, [&](const Opt& o) { return o.u == a; }) && esiste(v, ATTACK, [&](const Opt& o) { return o.u == b; })); c.fai(0, cerca(v, TRENCH, [&](const Opt& o) { return o.u == a; })); OK(c.quante(0, "gioco", "Guardsmen A (Trench)") == 1);
}
REGOLA(pedine_colpo, "Più pedine", "Senza più carte, un colpo toglie la pedina colpita; l’ultima pedina va in rotta", "") {
  for (int f : {AM_, TYR_}) { Campo c(2, f, SM); c.presidio(); const char* u = f == AM_ ? "Guardsmen A" : "Termagants"; const int a = c.metti(0, u, "B2"), b = c.metti(0, u, "B3", 1); c.carta(0, "riserva", f == AM_ ? "Guardsmen A (Trench)" : "Termagants (Spawn)"); c.scoperta(0, "A2"); c.scoperta(0, "A3");
    for (int k = 0; k < c.g.nk(0); k++) c.g.s[0].deck[k] = 0; c.g.casualty(0, b); OK(!c.g.on(0, b) && c.g.on(0, a)); c.g.casualty(0, a); OK(c.g.on(0, a) && c.g.s[0].u[a].rout); }
}
REGOLA(pedine_due_colpi, "Più pedine", "Un secondo colpo sulla stessa pedina nello stesso turno toglie anche la pedina, se l’unità ne ha un’altra in campo", "") {
  Campo c(2, AM, SM); c.presidio(); const int a = c.metti(0, "Guardsmen A", "B2"), b = c.metti(0, "Guardsmen A", "B3", 1); c.carta(0, "scarti", "Guardsmen A (Trench)", 4);
  c.g.casualty(0, b); OK(c.g.on(0, b)); c.g.casualty(0, b); OK(!c.g.on(0, b) && c.g.on(0, a)); OK(c.quante(0, "rimosse", "Guardsmen A (Trench)") == 2); c.g.casualty(0, a); c.g.casualty(0, a); OK(c.g.on(0, a));      // the only counter left stays while it has cards
}
REGOLA(pedine_meta, "Più pedine", "Ogni pedina si sopprime da sola; l’unità agisce solo se più della metà delle pedine in campo è pronta, altrimenti le sue carte le rialzano, una per carta", "") {
  Campo c(2, AM, SM); c.presidio(); const int a = c.metti(0, "Guardsmen A", "B2"), b = c.metti(0, "Guardsmen A", "B3", 1); c.metti(0, "Commissar B", "D4"); c.g.s[0].u[b].sup = 1; (void)a;
  auto v = c.opz(0, "Guardsmen A (Trench)"); OK(solo(v, {READYSELF, HUNKER})); OK(esiste(v, READYSELF, [&](const Opt& o) { return o.u == b; }));
  Campo d(2, TYR, SM); d.presidio(); d.metti(0, "Warriors", "B2"); d.metti(0, "Termagants", "B2"); const int e = d.metti(0, "Termagants", "B2", 1), f = d.metti(0, "Termagants", "B2", 2); esplora_tutto(d); d.g.s[0].u[f].sup = 1; OK(ha(d.opz(0, "Termagants (Spawn)"), GMOVE)); d.g.s[0].u[e].sup = 1; { auto w = d.opz(0, "Termagants (Spawn)"); OK(solo(w, {READYSELF, HUNKER}) && ha(w, READYSELF)); }
}
REGOLA(group_move, "Più pedine", "Group Move X muove tutte le pedine dell’unità, ciascuna fino a X tessere; puoi lasciarne dove sono; quelle soppresse non si muovono", "") {
  Campo c(2, TYR, SM); c.presidio(); c.metti(0, "Warriors", "B2"); const int a = c.metti(0, "Termagants", "B2"), b = c.metti(0, "Termagants", "B2", 1), s = c.metti(0, "Termagants", "B2", 2); c.g.s[0].u[s].sup = 1; esplora_tutto(c);
  const Opt o = cerca(c.opz(0, "Termagants (Group Move)"), GMOVE); Persona p(1); p.r.risposta = -1; c.fai(0, o); OK(p.r.chieste.size() == 2); for (auto& q : p.r.chieste) { OK(q.first == CH_GMOVE); std::set<int> t(q.second.begin(), q.second.end()); OK(t.count(-1)); for (int x : t) OK(x < 0 || c.g.dist(c.T("B2"), x) <= 1); }
  OK(c.g.s[0].u[a].t == c.T("B2") && c.g.s[0].u[b].t == c.T("B2") && c.g.s[0].u[s].t == c.T("B2"));
  Campo d(2, TYR, SM); d.presidio(); d.metti(0, "Warriors", "B2"); const int e = d.metti(0, "Termagants", "B2"), f = d.metti(0, "Termagants", "B2", 1); esplora_tutto(d); const std::vector<Opt> v = d.opz(0, "Termagants (Group Move)"); d.fai(0, cerca(v, GMOVE, [&](const Opt& x) { return x.tt == d.T("C3"); })); OK(d.g.s[0].u[e].t != d.T("B2") && d.g.s[0].u[f].t != d.T("B2"));
}
REGOLA(pedine_assalto, "Più pedine", "Dentro Assault e Backstep si muove solo la pedina che attacca", "") {
  for (const char* carta_ : {"Termagants (Assault)", "Termagants (Backstep)"}) { Campo c(2, TYR, SM); c.presidio(); c.metti(0, "Warriors", "B2"); c.metti(0, "Termagants", "B2"); c.metti(0, "Termagants", "B2", 1); c.metti(1, "Tactical Marines", "C3"); esplora_tutto(c);
    auto v = c.opz(0, carta_); const int k = strstr(carta_, "Assault") ? ASSAULT : BACKSTEP; const Opt o = cerca(v, k, [&](const Opt& x) { return x.np > 0; }); const int a = o.u, b = c.U(0, "Termagants") + (o.u == c.U(0, "Termagants") ? 1 : 0); c.fai(0, o); OK(c.g.s[0].u[a].t != c.T("B2") && c.g.s[0].u[b].t == c.T("B2")); }
}
REGOLA(together, "Più pedine", "Together: le pedine della stessa unità nella tessera e adiacenti, non soppresse, danno +1 Defense e +1 dado; ai Guardsmen con due, alle broods la Defense con due e il dado con tre", "") {
  Campo c(2, AM, SM); c.presidio(); const int a = c.metti(0, "Guardsmen A", "B2"), b = c.metti(0, "Guardsmen A", "B3", 1); c.metti(0, "Commissar A", "B2"); OK(c.g.tdef(0, a, ATTACK, false) == 1 && c.g.tdie(0, a) == 1); c.g.s[0].u[b].sup = 1; OK(c.g.tdef(0, a, ATTACK, false) == 0 && c.g.tdie(0, a) == 0); c.g.s[0].u[b].sup = 0; c.g.s[0].u[b].t = c.T("D4"); OK(c.g.tdef(0, a, ATTACK, false) == 0);
  Campo d(2, TYR, SM); d.presidio(); d.metti(0, "Warriors", "B2"); const int e = d.metti(0, "Termagants", "B2"); d.metti(0, "Termagants", "B3", 1); OK(d.g.tdef(0, e, ATTACK, false) == 1 && d.g.tdie(0, e) == 0); d.metti(0, "Termagants", "B2", 2); OK(d.g.tdie(0, e) == 1);
}
REGOLA(together_blast, "Più pedine", "Il +1 Defense di Together non vale contro Blast, Bomb e Grenade; contro una carica o un attacco fatto entrando vale solo con due pedine nella tessera colpita", "") {
  Campo c(2, AM, SM); c.presidio(); const int a = c.metti(0, "Guardsmen A", "B2"), b = c.metti(0, "Guardsmen A", "B3", 1); c.metti(0, "Commissar A", "B2"); OK(c.g.tdef(0, a, BOMB, false) == 0 && c.g.tdef(0, a, GRENADE, false) == 0);
  for (int k : {CHARGE, BREACH, PUSHC, CUT}) OK(c.g.tdef(0, a, k, true) == 0); OK(c.g.tdef(0, a, MELEE, true) == 0 && c.g.tdef(0, a, MELEE, false) == 1); c.g.s[0].u[b].t = c.T("B2"); for (int k : {CHARGE, CUT}) OK(c.g.tdef(0, a, k, true) == 1);
}

// ---------------------------------------------------------------- Tyranids
REGOLA(synapse, "Tyranids", "Synapse: i Warriors la danno entro 1 tessera, Zoanthrope, Lictor e Hive Tyrant entro 2, a ogni squadra e a chi non ne ha; basta una pedina dell’unità", "") {
  for (auto& q : std::vector<std::pair<const char*, int>>{{"Warriors", 1}, {"Zoanthrope", 2}, {"Lictor", 2}, {"Hive Tyrant", 2}}) { Campo c(2, TYR, SM); c.presidio(); const int t = c.metti(0, "Termagants", "C3"), h = c.metti(0, "Hormagaunts", "C3"), hg = c.metti(0, "Hive Guard", "C3"); const int g = c.metti(0, q.first, "B2"); OK(c.g.inSyn(0, t) && c.g.inSyn(0, h) && c.g.inSyn(0, hg));
    c.g.s[0].u[g].t = c.T("A2"); OK(c.g.inSyn(0, t) == (q.second == 2)); c.g.s[0].u[g].t = c.T("F2"); OK(!c.g.inSyn(0, t)); }
  Campo c(2, TYR, SM); c.presidio(); c.metti(0, "Warriors", "A1"); const int t = c.metti(0, "Termagants", "F2"); c.metti(0, "Termagants", "B1", 1); OK(c.g.inSyn(0, t));      // one counter is enough for the unit
}
REGOLA(fuori_synapse, "Tyranids", "Fuori Synapse una carta Troop può solo rialzare una pedina, fare Hunker Down o una Group Move 1 verso chi dà Synapse, con tutte le pedine non soppresse; niente Together", "") {
  Campo c(2, TYR, SM); c.presidio(); c.metti(0, "Warriors", "F2"); const int a = c.metti(0, "Termagants", "A2"), b = c.metti(0, "Termagants", "A3", 1); c.metti(1, "Tactical Marines", "B2"); esplora_tutto(c);
  auto v = c.opz(0, "Termagants (Assault)"); OK(solo(v, {GMOVE, HUNKER}) && ha(v, GMOVE)); OK(c.g.tdef(0, a, ATTACK, false) == 0 && c.g.tdie(0, a) == 0); const int da = c.g.dist(c.T("A2"), c.T("F2")), db = c.g.dist(c.T("A3"), c.T("F2"));
  c.fai(0, cerca(v, GMOVE)); OK(c.g.dist(c.g.s[0].u[a].t, c.T("F2")) == da - 1 && c.g.dist(c.g.s[0].u[b].t, c.T("F2")) == db - 1);
  c.metti(0, "Termagants", "A1", 2); c.g.s[0].u[c.U(0, "Termagants") + 2].sup = 1; { auto w = c.opz(0, "Termagants (Assault)"); OK(solo(w, {GMOVE, HUNKER, READYSELF}) && ha(w, READYSELF)); }
}
REGOLA(senza_synapse, "Tyranids", "Sergenti, Hive Tyrant e Carnifex non hanno bisogno di Synapse; i Von Ryan’s Leapers agiscono normalmente ma perdono Stealth", "") {
  Campo c(2, TYR, SM); c.presidio(); c.metti(0, "Warriors", "A1"); const int fex = c.metti(0, "Carnifex", "F2"); c.metti(0, "Hive Tyrant", "A2"); const int l = c.metti(0, "Von Ryan's Leapers", "F1"); esplora_tutto(c); OK(c.g.fa(0).u[fex].syn == 0 && !c.g.inSyn(0, l));
  OK(ha(c.opz(0, "Carnifex (Breach)"), MOVE)); OK(ha(c.opz(0, "Hive Tyrant"), LEAD)); OK(ha(c.opz(0, "Leapers (Charge)"), SCOUT)); OK(ha(c.opz(0, "Warriors (Bolster)"), LEAD)); OK(!c.g.stealthy(0, l)); c.metti(0, "Zoanthrope", "E2"); OK(c.g.stealthy(0, l));
}
REGOLA(spawn, "Tyranids", "Spawn X mette fino a X pedine della brood, ognuna in una tessera con una sua pedina (A: Termagants, B: Hormagaunts), e prende 1 carta Troop di quella squadra: in mano col Spawn di un sergente, negli scarti col Spawn della brood", "") {
  for (int sergente = 0; sergente < 2; sergente++) { Campo c(2, TYR, SM); c.presidio(); c.metti(0, "Warriors", "B3"); c.metti(0, "Hormagaunts", "D4"); c.metti(0, "Termagants", "B2"); c.carta(0, "riserva", "Termagants (Assault)"); c.carta(0, "riserva", "Hormagaunts (Spawn)"); esplora_tutto(c);
    auto v = c.opz(0, sergente ? "Warriors (Bolster)" : "Termagants (Spawn)"); const Opt o = cerca(v, SPAWN); OK(o.tt == c.T("B2") && o.ct < 0); OK(c.g.recruitable(0, c.K_(0, "Termagants (Assault)"), SPAWN, A_) && !c.g.recruitable(0, c.K_(0, "Hormagaunts (Spawn)"), SPAWN, A_));
    int8_t pk[1] = {(int8_t)c.K_(0, "Termagants (Assault)")}; Mask m = 0; c.g.apply(0, o, &m, pk, 1); c.g.force = nullptr; int n = 0; for (int z = 0; z < 3; z++) n += c.g.on(0, c.U(0, "Termagants") + z) && c.g.s[0].u[c.U(0, "Termagants") + z].t == c.T("B2"); OK(n == 2); OK(c.quante(0, sergente ? "mano" : "scarti", "Termagants (Assault)") == 1); }
}
REGOLA(surge, "Tyranids", "Synaptic Surge (Hive Mind, con Warp): ogni sergente e ogni pedina Troop della sua squadra nella sua tessera può muovere di 1, o restare; una soppressa si rialza; per il round tutte le unità Troop sono in Synapse", "") {
  Campo c(2, TYR, SM); c.presidio(); c.metti(0, "Warriors", "B2"); const int a = c.metti(0, "Termagants", "B2"), b = c.metti(0, "Termagants", "B2", 1); c.g.s[0].u[b].sup = 1; const int lontana = c.metti(0, "Hormagaunts", "F2"); esplora_tutto(c); c.g.s[0].upused = 0;      // the die shows Warp
  c.fai(0, cerca(c.opz(0, "Hive Mind"), SURGE)); OK(!c.g.s[0].u[b].sup); std::set<int> chi; while (c.g.s[0].np) { auto w = c.attesa(0); OK(ha(w, SKIP)); int u = -1; for (auto& o : w) if (o.k == MOVE) { u = o.u; OK(o.np == 1); } chi.insert(u); c.fai(0, cerca(w, SKIP)); }
  OK(chi == std::set<int>{a, c.U(0, "Warriors")}); OK(c.g.inSyn(0, lontana)); c.g.roundEnd(); OK(!c.g.inSyn(0, lontana));
}
REGOLA(entrano_tyranids, "Dove entrano", "Tyranids: le unità Troop nella tessera di un sergente, o allo schieramento se non ne hai in campo o sono tutti in rotta; i Leader allo schieramento o nella tessera dello Hive Tyrant", "") {
  Campo c(2, TYR, SM); c.presidio(); const int w = c.metti(0, "Warriors", "C2"); esplora_tutto(c); OK(entra(c, 0, "Leapers (Charge)") == std::set<int>{c.T("C2")}); c.g.s[0].u[w].rout = 1; OK(entra(c, 0, "Leapers (Charge)") == std::set<int>{c.g.dep(0, 0)});
  OK(entra(c, 0, "Lictor (Inspire)") == std::set<int>{c.g.dep(0, 0)}); c.metti(0, "Hive Tyrant", "C4"); OK(entra(c, 0, "Lictor (Inspire)") == std::set<int>{c.g.dep(0, 0), c.T("C4")});
}

// ---------------------------------------------------------------- Astra Militarum
REGOLA(vox, "Astra Militarum", "Vox: solo i Guardsmen ne hanno bisogno; i Commissari A e B la danno alla loro squadra entro 1 tessera; una pedina più lontana è in Vox se l’altra lo è ed è nella sua tessera o in una adiacente", "") {
  Campo c(2, AM, SM); c.presidio(); c.metti(0, "Commissar A", "A2"); const int a = c.metti(0, "Guardsmen A", "B2"), b = c.metti(0, "Guardsmen A", "C2", 1); const int g = c.metti(0, "Guardsmen B", "B2"), k = c.metti(0, "Kasrkin", "F2");
  OK(c.g.inVox(0, a) && c.g.inVox(0, b)); c.g.s[0].u[a].t = c.T("F2"); OK(!c.g.inVox(0, b)); OK(!c.g.inVox(0, g)); OK(c.g.inVox(0, k));
}
REGOLA(vox_senza, "Astra Militarum", "Fuori Vox i Guardsmen agiscono normalmente, ma senza Together e senza niente dal loro Commissar: né Force, né Ready, né la seconda pedina di Muster", "") {
  Campo c(2, AM, SM); c.presidio(); c.metti(0, "Commissar A", "A2"); const int a = c.metti(0, "Guardsmen A", "F2"); c.metti(0, "Guardsmen A", "F3", 1); c.metti(1, "Tactical Marines", "F1"); esplora_tutto(c);
  OK(ha(c.opz(0, "Guardsmen A (Trench)"), MOVE) && ha(c.opz(0, "Guardsmen A (Trench)"), ATTACK)); OK(c.g.tdef(0, a, ATTACK, false) == 0 && c.g.tdie(0, a) == 0);
  c.carta(0, "mano", "Guardsmen A (Trench)"); OK(!esiste(c.opz(0, "Commissar A (Force)"), FORCE, [&](const Opt& o) { return c.g.cd(0, o.tu).u == c.U(0, "Guardsmen A"); })); c.g.s[0].u[a].sup = 1; OK(!ha(c.opz(0, "Commissar A (Force)"), READY));
  c.g.s[0].u[a].sup = 0; c.g.s[0].u[c.U(0, "Guardsmen A") + 1] = Unit(); c.carta(0, "riserva", "Guardsmen A (Trench)"); { auto w = c.opz(0, "Commissar A (Muster)"); OK(ha(w, MUSTER) && !esiste(w, MUSTER, [](const Opt& o) { return o.tt >= 0; })); }
}
REGOLA(order, "Astra Militarum", "Order X: fino a X azioni con i Guardsmen della squadra entro 1 tessera da chi ordina; ognuna è un movimento o un’azione di combattimento stampata su una carta che hai in mano e che resta in mano; niente Control né azioni doppie", "") {
  Campo c(2, AM, SM); c.presidio(); c.metti(0, "Commissar A", "B2"); c.metti(0, "Guardsmen A", "B3"); c.metti(0, "Guardsmen A", "B2", 1); c.metti(1, "Tactical Marines", "B4"); esplora_tutto(c);
  c.carta(0, "mano", "Guardsmen A (Assault)"); c.carta(0, "mano", "Guardsmen A (Trench)"); c.fai(0, cerca(c.opz(0, "Commissar A (Muster)"), ORDER)); auto v = c.attesa(0); OK(ha(v, ATTACK) && (ha(v, MOVE) || ha(v, GMOVE))); OK(solo(v, {MOVE, GMOVE, ATTACK, SKIP})); for (auto& o : v) OK(!o.up);
  c.fai(0, cerca(v, ATTACK)); OK(c.quante(0, "mano", "Guardsmen A (Assault)") + c.quante(0, "mano", "Guardsmen A (Trench)") == 2); auto w = c.attesa(0); OK(ha(w, ATTACK)); c.fai(0, cerca(w, ATTACK)); OK(c.attesa(0).empty());      // two actions, shared as you like: the same counter may take both
}
REGOLA(order_soppressa, "Astra Militarum", "Order: se l’unità è soppressa, una delle X azioni rialza una pedina", "") {
  Campo c(2, AM, SM); c.presidio(); c.metti(0, "Commissar A", "B2"); const int a = c.metti(0, "Guardsmen A", "B3"); c.g.s[0].u[a].sup = 1; c.carta(0, "mano", "Guardsmen A (Trench)"); c.fai(0, cerca(c.opz(0, "Commissar A (Muster)"), ORDER)); auto v = c.attesa(0); c.fai(0, cerca(v, READYSELF, [&](const Opt& o) { return o.u == a; })); OK(!c.g.s[0].u[a].sup);
}
REGOLA(order_distanza, "Astra Militarum", "Order vale solo per le pedine entro 1 tessera da chi ordina; quello del Lord Commander (Wrath, Order 4) raggiunge ogni pedina Guardsmen di entrambe le squadre", "") {
  Campo c(2, AM, SM); c.presidio(); c.metti(0, "Commissar A", "B2"); c.metti(0, "Guardsmen A", "F2"); esplora_tutto(c); c.carta(0, "mano", "Guardsmen A (Trench)"); OK(!ha(c.opz(0, "Commissar A (Muster)"), ORDER));
  c.metti(0, "Guardsmen B", "D4"); c.carta(0, "mano", "Guardsmen B (Trench)"); c.g.s[0].die = WRATH; c.g.s[0].upused = 0; c.fai(0, cerca(c.opz(0, "Lord Commander"), ORDER, [](const Opt& o) { return o.x == 4; })); std::set<int> unita; for (auto& o : c.attesa(0)) if (o.k != SKIP) unita.insert(c.g.G(0, o.u)); OK(unita == std::set<int>{c.U(0, "Guardsmen A"), c.U(0, "Guardsmen B")});
}
REGOLA(muster, "Astra Militarum", "Muster X mette la seconda pedina della squadra, se manca, nella tessera del suo Commissar o della prima pedina (che deve essere in Vox), poi è un Bolster X della squadra; se la prima è in rotta o fuori, niente pedina e le carte vanno in mano", "") {
  Campo c(2, AM, SM); c.presidio(); c.metti(0, "Commissar A", "B2"); const int a = c.metti(0, "Guardsmen A", "C2"); c.carta(0, "riserva", "Guardsmen A (Trench)", 3); std::set<int> dove; int scarti = 0; for (auto& o : c.opz(0, "Commissar A (Muster)")) if (o.k == MUSTER) { dove.insert(o.tt); scarti += o.ct != 1; } OK(dove == std::set<int>{c.T("B2"), c.T("C2")}); OK(scarti == (int)dove.size());
  const Opt o = cerca(c.opz(0, "Commissar A (Muster)"), MUSTER, [&](const Opt& x) { return x.tt == c.T("B2"); }); int8_t pk[1] = {(int8_t)c.K_(0, "Guardsmen A (Trench)")}; Mask m = 0; c.g.apply(0, o, &m, pk, 1); c.g.force = nullptr; OK(c.g.on(0, a + 1) && c.g.s[0].u[a + 1].t == c.T("B2")); OK(c.quante(0, "scarti", "Guardsmen A (Trench)") == 1);
  Campo d(2, AM, SM); d.presidio(); d.metti(0, "Commissar A", "B2"); const int e = d.metti(0, "Guardsmen A", "C2"); d.g.s[0].u[e].rout = 1; d.carta(0, "riserva", "Guardsmen A (Trench)", 3); const Opt q = cerca(d.opz(0, "Commissar A (Muster)"), MUSTER); OK(q.tt < 0 && q.ct == 1); d.g.apply(0, q, &m, pk, 1); d.g.force = nullptr; OK(!d.g.on(0, e + 1)); OK(d.quante(0, "mano", "Guardsmen A (Trench)") == 1);
}
REGOLA(entrano_astra, "Dove entrano", "Astra Militarum: allo schieramento o nella tessera del Commissar della propria squadra, se non è in rotta", "") {
  Campo c(2, AM, SM); c.presidio(); c.g.s[0].u[c.U(0, "Guardsmen A")] = Unit(); const int cm = c.metti(0, "Commissar A", "C2"); c.metti(0, "Commissar B", "C4"); esplora_tutto(c);
  OK(entra(c, 0, "Guardsmen A (Trench)") == std::set<int>{c.g.dep(0, 0), c.T("C2")}); c.g.s[0].u[cm].rout = 1; OK(entra(c, 0, "Guardsmen A (Trench)") == std::set<int>{c.g.dep(0, 0)});
}
REGOLA(entra_vindicare, "Dove entrano", "Vindicare Assassin: allo schieramento, oppure nella tessera o accanto alla tessera di un Commissar o di una tua unità Control, mai su un obiettivo", "") {
  Campo c(2, AM, SM); c.presidio(); c.g.s[0].u[c.U(0, "Guardsmen A")] = Unit(); c.metti(0, "Commissar A", "B1"); c.metti(0, "Kasrkin", "E2"); esplora_tutto(c);
  std::set<int> attese{c.g.dep(0, 0)}; for (int u : {c.T("B1"), c.T("E2")}) { if (!c.g.pts(u)) attese.insert(u); int ad[8], n = c.g.adj(u, ad); for (int z = 0; z < n; z++) if (!c.g.pts(ad[z])) attese.insert(ad[z]); } OK(entra(c, 0, "Vindicare Assassin") == attese);
}
REGOLA(commissar_control, "Astra Militarum", "I Commissari e le unità Control nella loro tessera non si possono sopprimere", "") {
  Campo c(2, AM, SM); c.presidio(); const int cm = c.metti(0, "Commissar A", "B2"), a = c.metti(0, "Guardsmen A", "B2"), k = c.metti(0, "Kasrkin", "B3"); OK(c.g.nosup(0, cm) && c.g.nosup(0, a) && !c.g.nosup(0, k));
}
REGOLA(pedine_tessera, "Più pedine", "Un attacco sulla tessera tira una volta contro ogni pedina, anche della stessa unità", "") {
  Campo c(2, SM, TYR); c.presidio(); c.metti(0, "Devastators", "B2"); const int w = c.metti(1, "Warriors", "C3"), a = c.metti(1, "Termagants", "C3"), b = c.metti(1, "Termagants", "C3", 1); (void)w;
  const Opt o = cerca(c.opz(0, "Devastators"), AREAS, [&](const Opt& q) { return q.tt == c.T("C3"); }); OK(c.quanti(0, o) == 3); OK(c.colpo(0, o, a).u == a && c.colpo(0, o, b).u == b);
}

