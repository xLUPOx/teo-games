// One test for each rule of the rulebook and of the scenario book. REGOLE.md is written from these lines:
// REGOLA(id, section, rule, note) { OK(...); }        node prove/regole.mjs runs them all.
#pragma once
#include "../api.cpp"
#include <cstdio>
#include <functional>
#include <set>

static const char* ORA = "";
static int ROTTE = 0;
static bool ROTTA = false;
static void controlla(bool c, const char* w, int riga) { if (!c) { ROTTA = true; fprintf(stderr, "  %s, riga %d: %s\n", ORA, riga, w); } }
#define OK(...) controlla((__VA_ARGS__), #__VA_ARGS__, __LINE__)

struct Regola { const char *id, *sezione, *testo, *nota; void (*prova)(); };
static std::vector<Regola>& regole() { static std::vector<Regola> v; return v; }
struct Aggiungi { Aggiungi(const char* id, const char* s, const char* t, const char* n, void (*f)()) { regole().push_back({id, s, t, n, f}); } };
#define REGOLA(ID, SEZ, TESTO, NOTA) static void p_##ID(); static Aggiungi a_##ID(#ID, SEZ, TESTO, NOTA, p_##ID); static void p_##ID()

static string MAZZI;
enum { SM_ = SM, ORK_ = ORK, NEC_ = NEC, DRU_ = DRU, TAU_ = TAU, CHA_ = CHA, AEL_ = AEL, TYR_ = TYR, AM_ = AM };

/** The engine's map of a scenario of the book. */
static int MAPPA(int n) { for (int m : V2) if (atoi(SC[m].name) == n) return m; fprintf(stderr, "scenario %d?\n", n); exit(2); }
static Mask bit(int j, int u) { return Mask(1) << (u + 32 * j); }

/** A bare table: the map of a scenario, two factions, no card and no counter anywhere. Tests put what they need. */
struct Campo {
  Game g; Rng r;
  Campo(int scenario, int f0, int f1, int seme = 7) : r(seme) { BOOK = true; HUMAN = 0; CHOOSE = nullptr; g.setup(MAPPA(scenario), f0, f1, r); vuota(); g.init = 0; g.winner = -1; }
  void vuota() {
    for (int i = 0; i < 2; i++) { Side& a = g.s[i]; const int f = a.f; a = Side(); a.f = f; a.die = WARP; a.upused = 1; a.res = f == ORK ? 1 : 0; }
    g.mines[0] = g.mines[1] = 0; g.bval = 0;
  }
  // names
  int U(int i, const char* n) const { const int u = g.fa(i).unit(n); if (u < 0) { fprintf(stderr, "%s: unità «%s»?\n", ORA, n); exit(2); } return u; }
  int K_(int i, const char* n) const { const int k = g.fa(i).card(n); if (k < 0) { fprintf(stderr, "%s: carta «%s»?\n", ORA, n); exit(2); } return k; }
  int T(const char* n) const { return SC[g.sc].at(n); }
  // the table
  int metti(int i, const char* unita, const char* casella, int pedina = 0) { const int u = U(i, unita) + pedina; g.s[i].u[u] = Unit(); g.s[i].u[u].t = T(casella); return u; }
  Unit& P_(int i, const char* unita, int pedina = 0) { return g.s[i].u[U(i, unita) + pedina]; }
  int dove(int i, const char* unita, int pedina = 0) { return P_(i, unita, pedina).t; }
  uint8_t* zona(int i, const string& z) { Side& a = g.s[i]; return z == "mano" ? a.hand : z == "scarti" ? a.disc : z == "mazzo" ? a.deck : z == "riserva" ? a.supply : z == "gioco" ? a.play : a.gone; }
  void carta(int i, const char* z, const char* nome, int n = 1) { zona(i, z)[K_(i, nome)] += n; }
  void fog(int i, const char* z, int n = 1) { zona(i, z)[g.fog(i)] += n; }
  int quante(int i, const char* z, const char* nome) { return zona(i, z)[K_(i, nome)]; }
  int quanteFog(int i, const char* z) { return zona(i, z)[g.fog(i)]; }
  int totale(int i, const char* z) { return Game::total(zona(i, z), g.nk(i)); }
  /** A Control unit of each side on its deployment tile, with a card in the deck: neither side is out of the game. */
  void presidio() { for (int i = 0; i < 2; i++) for (int u = 0; u < g.nu(i); u++) if (g.ui(i, u).control) { g.s[i].u[u] = Unit(); g.s[i].u[u].t = g.dep(i, 0); for (int k = 0; k < g.nk(i); k++) if (g.cd(i, k).u == u) { g.s[i].deck[k]++; break; } break; } }
  void scoperta(int i, const char* casella, int m = 1) { g.s[i].mk[T(casella)] = m; }
  int segno(int i, const char* casella) { return g.s[i].mk[T(casella)]; }
  void mina(int i, const char* a, const char* b) { const int e = SC[g.sc].ed[T(a)][T(b)]; if (e < 0) { fprintf(stderr, "%s: %s e %s non si toccano\n", ORA, a, b); exit(2); } g.mines[i] |= MM(1) << e; }
  bool minata(int i, const char* a, const char* b) { return (g.mines[i] >> SC[g.sc].ed[T(a)][T(b)]) & 1; }
  // moves
  /** The options of one card, which is put in the hand if it is not there. */
  std::vector<Opt> opz(int i, const char* nome) { const int k = K_(i, nome); if (!g.s[i].hand[k] && !g.s[i].np) g.s[i].hand[k] = 1; std::vector<Opt> v; if (g.s[i].np) g.pendOptions(i, v); else g.options(i, k, v); return v; }
  std::vector<Opt> attesa(int i) { std::vector<Opt> v; if (g.s[i].np) g.pendOptions(i, v); return v; }
  /** Plays a move; colpiti: the units that are hit (no dice are rolled, no card is drawn). */
  void fai(int i, const Opt& o, Mask colpiti = 0) { if (o.k == SKIP && !g.s[i].np) return; Mask m = colpiti; g.apply(i, o, &m); g.force = nullptr; }
  /** Plays a move with real dice and draws. */
  void tira(int i, const Opt& o) { if (o.k == SKIP && !g.s[i].np) return; g.apply(i, o, nullptr); }
  Hit colpo(int i, const Opt& o, int u, int lato = -1) { Hit h[24]; const int n = g.attacks(i, o, h); for (int z = 0; z < n; z++) if (h[z].u == u && h[z].j == (lato < 0 ? 1 - i : lato)) return h[z]; return Hit{-1, -1, 99, 0}; }
  int quanti(int i, const Opt& o) { Hit h[24]; return g.attacks(i, o, h); }
};

// searching the options
static bool ha(const std::vector<Opt>& v, int k) { for (auto& o : v) if (o.k == k) return true; return false; }
static int conta(const std::vector<Opt>& v, int k) { int n = 0; for (auto& o : v) n += o.k == k; return n; }
static Opt cerca(const std::vector<Opt>& v, int k, std::function<bool(const Opt&)> f = nullptr, int riga = __builtin_LINE()) {
  for (auto& o : v) if (o.k == k && (!f || f(o))) return o;
  ROTTA = true; fprintf(stderr, "  %s, riga %d: manca la mossa %s\n", ORA, riga, KNAME[k]); Opt n; n.k = SKIP; n.pend = true; return n;
}
static bool esiste(const std::vector<Opt>& v, int k, std::function<bool(const Opt&)> f) { for (auto& o : v) if (o.k == k && f(o)) return true; return false; }
static std::set<int> posti(const std::vector<Opt>& v) { std::set<int> s; for (auto& o : v) if (o.k != HUNKER && o.place >= 0) s.insert(o.place); return s; }
static int arrivo(const Opt& o) { return o.np ? o.path[o.np - 1] : -1; }
/** The tiles where the moves of a kind can end. */
static std::set<int> arrivi(const std::vector<Opt>& v, int k) { std::set<int> s; for (auto& o : v) if (o.k == k && o.np) s.insert(arrivo(o)); return s; }

// a chooser that records the questions asked to a person and answers the default
struct Registra : Chooser { std::vector<std::pair<int, std::vector<int>>> chieste; int risposta = -99;
  int choose(int, int kind, const int* o, int n, int def, int, int) override { chieste.push_back({kind, std::vector<int>(o, o + n)}); if (risposta != -99) for (int z = 0; z < n; z++) if (o[z] == risposta) return risposta; return def; }
  bool ha(int kind) const { for (auto& c : chieste) if (c.first == kind) return true; return false; } };
struct Persona { Registra r; Persona(unsigned chi) { CHOOSE = &r; HUMAN = chi; } ~Persona() { CHOOSE = nullptr; HUMAN = 0; } };
