# Kontraktstesterna

`tools/ladan.py` kör dem själv före varje utläggning och stannar om något är rött, innan något kopieras. `--dry` och `--backa` (tillbaka till ett äldre bygge) hoppar över dem. För hand, från `pi-dmx/engine`:

    node tools/kontrakt/alla.mjs            # bygger src och provar den, cirka 45 s
    node tools/kontrakt/alla.mjs <mapp>     # provar ett färdigt bygge, till exempel .arena/ladan32

Sista raden är `ALLT GRÖNT` (slutkod 0) eller `RÖTT: lägg inte ut` (slutkod 1). Testerna når aldrig boxen och ändrar inget i ljuset.

| Fil | Provar |
|---|---|
| `effekter.mjs` | Varje effekt i registret genom den riktiga effektmotorn: 1, 2, 4, 8 och 12 lampor, fyra ordningar, takt på och av, 0, 85 och 140 BPM, negativ och hög slagräknare. Larmar för kast, NaN, färg utanför 0..1, lampor som ser olika tillstånd i samma ruta, lampor som aldrig tänds eller fastnar på fullt, och figurer som bara når en del av åtta lampor. |
| `minne.mjs` | Varje effekt börjar likadant om den spelade ett starkt parti för 20 min sedan som om den aldrig spelat. Rött: effekten har variabler utanför `render` som inte nollas i dess `nolla()`. Vilken lampa som står på tur får skilja i Virvel, Sångaren, Sökljuset och Minnet (`TUR`). |
| `../analysatorprov/` | Takten och droppen i ägarens inspelningar, mot den analysator som senast godkändes. Tar drygt 3 min när analysatorn ändrats, annars 0 s. |
| `rok.mjs` | Hela kedjan från dirigent till output, och reservticken i `index.js`. Rökkanalen är 0 i blackout, testlägen och reservticken, stunderna röker inte av sig själva, och riggen blir aldrig mer än 12 DMX-steg ljusare efter ett släpp än utan mörkret. |
| `server.mjs` | Sidans server: varje rutt och varje meddelande, som ägare och som gäst, mot `server.facit.txt`. En ändring som är menad: kör med `--skriv` och läs skillnaden i git innan den sparas. |
| `helmotor.mjs` | Hela `index.js` i realtid med låtsat ljudkort, låtsade knappar och låtsad hjälpare: ljus av ljud, mörkt utan ljud, knapp, vred och sidans reglage, och att stoppet sparar och släcker. |
| `inspelning.mjs` | `audio.ts` mot en låtsad arecord som tystnar, aldrig kommer igång eller kommer tillbaka: hela återhämtningstrappan. |
| `hjalpare.mjs` | Den riktiga `dmx-helper/main.c`, byggd med MSVC: 512 nollor när motorn dödas, hänger sig eller stoppas, och när hjälparen stoppas. UART:en, realtiden och ARM provas inte. |

**KÄNT** är ett fel som väntar på ägarens ord. Det skrivs ut varje gång men stoppar inte. Ta bort raden i `KANDA` när felet är rättat.
**MED_FLIT** i `effekter.mjs` är effekter där mitten och kanterna har olika uppgifter.

## Gränserna, mätta 2026-12-25

| Regel | Dagens effekter | De gamla felen | Gräns |
|---|---|---|---|
| Fullt ljus, åtta lampor mot fyra | högst 2 procentenheter mer | Eko 34 | 15 |
| Andel av lamporna som sällan får figurens starka ljus | högst 63 % | Urladdning 75 % | 70 % |
| Samma andel, åtta lampor mot fyra | högst 25 procentenheter mer | Frasräknaren 50 | 30 |
| Ljusare efter släpp än utan mörker | högst 4,6 DMX-steg | minidrop 66, drop 243 | 12 |

Värdena i de tre första raderna gäller effekter utanför `KANDA` och `MED_FLIT`.
