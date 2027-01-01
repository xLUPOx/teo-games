# Modifiche

## 0.2.0 · Giro 2: tutto il gioco
- I 15 scenari e le nove fazioni, con tutte le azioni, i segnalini e le schede di Orks, Drukhari e Chaos.
- La persona sceglie anche dove il simulatore decideva da solo (compreso l'ordine delle carte di Inspire e Force).
- Bottoni per gli effetti che nessun clic sulla mappa distingue, e per i bersagli non in campo.
- Carte e gioco controllati una per una; Termagants e Hormagaunts seguono la carta.
- Corretti giocando: bottone «Offri» che si spostava, bottoni di troppo, casella scelta che sembrava toccabile, bottoni nascosti sotto la carta grande.
- `REGOLE.md`: una riga per ogni regola del rulebook e dello scenario book, con la sua prova automatica.
- Corrette dieci differenze dal rulebook nel motore online (elenco in `DOMANDE.md`), tra cui la scelta del +1 dell’Exarch.
- Nel registro Inspire, Force, Markerlight, Oath, Poison, Dark Pact e Fighting Juice dicono il bersaglio giusto.
- 200 partite a caso fatte coi clic della pagina: tutte finite, nessuna mossa rifiutata.

## 0.1.0 · Giro 1: il prototipo
- Partita online tra due giocatori con link per amico e spettatore, o contro il bot; Space Marines e Necrons, scenari 1, 2 e 4.
- Si gioca cliccando l'azione sulla carta; i dadi partono solo al clic; segnalini automatici; annulla finché non si tirano dadi o non si vedono carte nuove.
- Salvataggio a ogni passo, JSON rigiocabile e racconto a fine partita, modulo di fine partita, regolamento e carte consultabili, modi chiaro, scuro e daltonici.
- Zip con avvio a doppio clic; versione contro il bot in un artifact.
- Corretti dopo le schermate: nomi nel registro, mappa che si spostava, pulsanti nascosti, pannello delle reclute, bottone di creazione fuori schermo.

## 0.0.1 · Giro 0 in corso
- Cartella del progetto, fonti e simulatore verificato con i controlli 1 e 2.
- Ponte fra gioco e motore (`api.cpp`) compilato in WebAssembly, con le scelte di chi gioca.
- Le carte del gioco sono quelle della pagina delle carte, identiche al pixel.
