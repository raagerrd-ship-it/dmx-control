# Analysatorprovet

Provar att en ändrad analysator tar takten och droppen minst lika bra som den förra. Körs sist i `tools/kontrakt/alla.mjs`, alltså också av `tools/ladan.py`. Från `pi-dmx/engine`:

    node tools/analysatorprov/prov.mjs <mapp med analyser.js>            # ladan
    node tools/analysatorprov/prov.mjs <mapp med analyser.js> lotus      # lotus byggda audio-analyser
    ... --spara                                                          # ny grund, när analysatorn blivit bättre
    TAL=1 node ...                                                       # talen per inspelning, med missade och falska drop

En analysator som redan är godkänd känns igen på sina filer och provas inte om.

**Facit.** Droppen och minidroppen är ägarens märken ur `tools/markera` i de fyra inspelningar som är markerade klara: 25 drop och 45 minidrop. Slagen är inte handmärkta: där är facit Beat This, på samma fyra och på 200719. Ljud och märken ligger bara på ägarens dator (`tools/ladan-2026-11-13` och `-14`, utanför git). Saknas de blir provet rött.

**Grunden** är `grund-ladan.json` och `grund-lotus.json`: vad analysatorn klarade när den senast godkändes. Provet säger alltså "inte sämre än förut", inte "rätt". Ändras märkena måste grunden mätas om.

| Tal | Betyder |
|---|---|
| drop tagna | ägarens drop där motorn gjorde drop, -0,5 till +1,0 s från märket |
| drop falska | motorns drop där ägaren varken satt drop eller minidrop |
| minidrop tagna | ägarens minidrop där motorn gjorde minidrop eller drop |
| på slaget | andelen slag där rutnätet låg inom 60 ms just då, efter att det vanliga läget dragits bort |
| rätt tempo | inom 4 % från facit, halva eller dubbla tempot |
| rutnätets läge | var rutnätet i medel ligger mot slaget. Flyttas det kommer ljuset tidigare eller senare |

Lotus provas med samma inspelningar från ladans ingång, lagda på lotus nivå. Mikrofonen, rummet och låtgränserna från Sonos finns inte med.
