# Stato dei lavori

Il prompt è nel Project: `claude/PROMPT_SONNET_5_6_GIOCO_ONLINE.md` (inizio: 31 dicembre 2026).
Sorgenti: repository GitHub `xLUPOx/teo-games`, ramo `gioco-online`, cartella `gioco-online/`.
Leggi questo file prima di riprendere: ciò che qui risulta fatto non si rifà.

## Scelte tecniche

- Motore: il C++ di `sim40k_bilanciamento`, copiato in `motore/`. Non si riscrive.
- Server: Node 22 + `ws`. Pagina: HTML, CSS e moduli JavaScript senza framework.
- Font: `@fontsource/saira-stencil-one` e `@fontsource/zilla-slab`.
- Prove nel browser: `playwright` con il Chrome del sistema.

## Giro 0 · Basi

### 0.1 Cartella, stato, fonti · FATTO
- Creata `gioco-online/` con `motore server pagina strumenti prove fonti`.
- Salvate in `fonti/` carte, rulebook, scenario book e quick (sha256 delle carte `bca36155…a63b`).
- Prova: la pagina delle carte, aperta in Chrome senza finestra, ha 256 carte: 228 normali, 17 nere del Chaos, 9 Fog of War, Lost Synapse e Low Morale. Schede: 3 (WAAAGH!, Pain, Dark Gods).

### 0.2 Simulatore, controlli 1 e 2 · FATTO
- I file sono stati ricopiati dal testo dei documenti del Project (non c'era uno zip allegato).
- Controllo 1 (`rules.cpp`): `7128 checks, 0 failed`.
- Controllo 2 (`set=v2 map=0 reps=25 seed=990000 mod=mazzi_approvati.txt`, 1800 partite, 6 minuti): SM 49, ORK 78, NEC 74, DRU 50, TAU 40, CHA 50, AEL 28, TYR 38, AM 45, Player 1 50,3%. Uguali ai valori del prompt.
