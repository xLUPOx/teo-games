# Domande e contrasti tra le fonti

Qui finiscono i punti in cui le fonti non coincidono, le letture che il motore fa dove le regole tacciono e le scelte prese senza chiederti.

## Contrasti già noti (vale la fonte indicata)

| Punto | Vale |
|---|---|
| Il rulebook parla di quattro scenari, tabelle D/S, pedine tutte sulla tessera di entrata | Scenario book: 15 scenari, mazzo base più le aggiunte, pedine dove le segna la mappa |
| Capture the flag con una fazione rimasta senza carte unità | Chi non ha più carte unità in mano, mazzo e scarti perde, in ogni scenario |
| Full Rout | Vince anche con meno punti; non chiude gli scenari 5 e 8; nel 9 quello del difensore non chiude |
| Quick reference (30 dicembre: niente Flying, valori vecchi, vecchi obiettivi di quattro scenari) | Carte, rulebook e scenario book |
| `data.hpp` ha i mazzi del 30 dicembre | Si passa sempre `mazzi_approvati.txt` (31 dicembre) |

## Scelte prese senza chiedere

- (nessuna che cambi regole o carte)

## Contrasti trovati costruendo il gioco

| Punto | Carta | Simulatore | Nel gioco online |
|---|---|---|---|
| T’au Broadsides (arma pesante, squadra B): dove partono | Lo scenario book li mette su HW | Il simulatore li mette sull’entrata della squadra B | Vale lo scenario book, solo nelle partite online. **Da correggere anche nel simulatore?** |
| T’au Fireblade A e B: Guide | Guide 2 (A / B) e, con Warp, Guide 3 (A / B) | `mazzi_approvati.txt` riscrive la riga senza la lettera: Guide muove qualsiasi pedina T’au | Vale la carta: `motore/correzioni_dalle_carte.txt`, applicato dopo i mazzi approvati. I test del bilanciamento non lo usano. **Da correggere anche nel simulatore?** |

## Dove il simulatore dava meno scelte della regola (online la persona ha la regola intera, il bot resta com’è)

- Overwatch: su qualsiasi tessera (il bot considera solo quelle vicine a un nemico).
- Mine X: anche una sola mina (il bot ne mette sempre due se può).
- Portal Aeldari: si può spostare un portale già aperto anche sotto il massimo. Portal Drukhari: si può chiudere quello sulla tessera dell’unità.
- Order X: le X azioni si possono dare tutte alla stessa pedina (il rulebook lo permette; il simulatore ne dà una per pedina).
- Flame: chi attacca sposta il bersaglio su qualsiasi tessera adiacente scoperta o controllata dal suo proprietario, o lo lascia dov’è.
- Lead: viene con l’unità chi vuoi tu (tutte le combinazioni).

## Domande

- (nessuna ancora aperta che blocchi il lavoro)
