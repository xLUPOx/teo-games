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
- Un giocatore non vede la composizione del mazzo dell'avversario (direbbe che cosa ha in mano): vede solo quante carte, gli scarti, la riserva e le carte rimosse.

## Letture del motore dove le regole tacciono (le `DEFAULT` del simulatore, lasciate come sono)

- Le azioni Suppress non sono azioni d'attacco (contano per il WAAAGH!).
- Un'unità in rotta non dà Synapse né Vox, non fa da guardia, non porta dentro reclute e non protegge con un Commissar.
- Low Morale Astra Militarum: vale anche se sul tabellone non c'è nessun Commissar.
- Un attacco contro una tessera colpisce ogni unità per conto suo (le guardie del corpo non si mettono in mezzo).
- Overwatch che ferma una pedina in una tessera piena: come per le mine, torna all'ultima tessera prima.
- Tiranidi: le reclute Swarm entrano alla tessera di un sergente; fuori Synapse una carta Swarm può solo muovere di 1 verso chi le dà Synapse (rialzarsi e Hunker down restano possibili: non sono azioni).
- Order X: un'azione per pedina per il bot (la persona può darle tutte alla stessa).
- Explore X senza Fog of War in mano: resta solo lo Scout.
- Un sergente non ha tessera: la sua Distanza si conta dalla tua unità più vicina.
- Muster X: niente viene messo finché la prima pedina è fuori dal tabellone, in rotta o a terra.
- Chaos: rialzarsi e Hunker down non danno risorsa.
- WAAAGH!: contano solo le unità nemiche bersagliate (un attacco al solo Portal non ne dà).
- Scenario 2: un'unità con più pedine segna 1 punto se una sua pedina pronta è su un obiettivo controllato.
- Un Warboss che entra con il WAAAGH! carica per primo.

## Contrasti trovati costruendo il gioco

| Punto | Carta | Simulatore | Nel gioco online |
|---|---|---|---|
| T’au Broadsides (arma pesante, squadra B): dove partono | Lo scenario book li mette su HW | Il simulatore li mette sull’entrata della squadra B | Vale lo scenario book, solo nelle partite online. **Da correggere anche nel simulatore?** |
| T’au Fireblade A e B: Guide | Guide 2 (A / B) e, con Warp, Guide 3 (A / B) | `mazzi_approvati.txt` riscrive la riga senza la lettera: Guide muove qualsiasi pedina T’au | Vale la carta: `motore/correzioni_dalle_carte.txt`, applicato dopo i mazzi approvati. I test del bilanciamento non lo usano. **Da correggere anche nel simulatore?** |

| Tyranids, Termagants e Hormagaunts, carta con Group Move, attacco e Control | Tre azioni | Il simulatore ha una quarta azione «Group Move 1» non stampata | Vale la carta: tolta nel gioco online. **Da correggere anche nel simulatore?** |

## Dove il simulatore dava meno scelte della regola (online la persona ha la regola intera, il bot resta com’è)

- Overwatch: su qualsiasi tessera (il bot considera solo quelle vicine a un nemico).
- Mine X: anche una sola mina (il bot ne mette sempre due se può).
- Portal Aeldari: si può spostare un portale già aperto anche sotto il massimo. Portal Drukhari: si può chiudere quello sulla tessera dell’unità.
- Order X: le X azioni si possono dare tutte alla stessa pedina (il rulebook lo permette; il simulatore ne dà una per pedina).
- Flame: chi attacca sposta il bersaglio su qualsiasi tessera adiacente scoperta o controllata dal suo proprietario, o lo lascia dov’è.
- Lead: viene con l’unità chi vuoi tu (tutte le combinazioni).
- Inspire e Force con due carte: scegli tu quale ripetere per prima (il rulebook non fissa un ordine; il simulatore ne usa uno solo).

## Testi tuoi che non coincidono (nel gioco li mostro come sono, salvo il quick reference)

- Il rulebook dice che lo scenario book «holds four scenarios»: ora sono quindici. **Vuoi che aggiorni la frase nella tua pagina?** (non la tocco senza il tuo sì)
- Il quick reference dice che in Capture the flag e The beacon, alla Full Rout, vince chi ha più punti, e ha la tabella dei vecchi obiettivi. Nel pannello del gioco è mostrato corretto, con l'elenco delle correzioni in cima. **Vuoi che corregga anche la tua pagina?**

## Scelte del gioco online prese senza chiedere

- La versione contro il bot (artifact) salva le partite nel browser di chi gioca: su un altro dispositivo non ci sono.
- Il link pubblico (cloudflared) cambia a ogni avvio e non l'ho potuto provare da fuori.

## Domande

- Il contrasto Broadsides e Fireblade qui sopra: correggo anche il simulatore?
