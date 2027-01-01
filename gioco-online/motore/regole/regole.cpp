// Runs every rule test and prints one line of JSON for each. Built and run by prove/regole.mjs.
#include "comune.hpp"
#include "turni.hpp"
#include "movimento.hpp"
#include "supporto.hpp"
#include "combattimento.hpp"
#include "perdite.hpp"
#include "fazioni.hpp"
#include "duemazzi.hpp"
#include "fine.hpp"
#include "scenari.hpp"
#include "frasi.hpp"
#include <cstring>
#include <fstream>
#include <sstream>

static string testo(const char* p) { std::ifstream in(p); if (!in) { fprintf(stderr, "manca %s\n", p); exit(2); } std::stringstream s; s << in.rdbuf(); return s.str(); }
int main(int argc, char** argv) {
  MAZZI = testo(argc > 1 ? argv[1] : "mazzi_approvati.txt") + "\n" + testo(argc > 2 ? argv[2] : "correzioni_dalle_carte.txt");
  const char* solo = argc > 3 ? argv[3] : nullptr;
  int ids = 0; std::set<string> visti;
  for (auto& r : regole()) { if (solo && !strstr(r.id, solo)) continue; if (!visti.insert(r.id).second) { fprintf(stderr, "id ripetuto: %s\n", r.id); return 2; }
    carica(MAZZI); ORA = r.id; ROTTA = false; CHOOSE = nullptr; HUMAN = 0; BOOK = true; fflush(stdout);
    r.prova(); ROTTE += ROTTA; ids++;
    Js j; j.obj().k("id").t(r.id).k("sezione").t(r.sezione).k("testo").t(r.testo).k("nota").t(r.nota).k("ok").b(!ROTTA).end(); printf("%s\n", j.s.c_str()); }
  fprintf(stderr, "%d regole provate, %d non passano\n", ids, ROTTE);
  return ROTTE ? 1 : 0;
}
