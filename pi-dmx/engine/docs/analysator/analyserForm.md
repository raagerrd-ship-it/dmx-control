# analyserForm.ts - låtens form (stenen "form", 2026-12-19)

**BACKAD 2026-12-19 (ägaren: "Ta bort den, gå till taktarten"): koden finns inte i `src`. Den ligger i commit 400f928e; `tools/formMatt.mjs` går bara mot ett bygge av den commiten. Texten nedan beskriver försöket och varför det inte bar.**

Ägaren 12-19: analysatorn ska känna igen att en del av låten kommer tillbaka ur ljudets likhet (inte ur energin) och säga hur lång
delen var förra gången. **Ingen läser stenen än** (dirigenten och ljuset är bit-lika: md5 lika i sju stunder, odelad och delad
analysator). **Mätt 12-19: metoden bär inte för förvarningen** (se nedan). Den gamla upprepningen i `analyserSection.ts` (REPEAT,
repeatStep) är orörd.

## Var den sitter

- Långsamma vägen: `slowPart()` i `analyser.ts`, efter karaktären. I workern när analysatorn är delad.
- Läser: `hop.nowWall`, `clock.bpm`, `clock.barPos` (nytt fält, L: klockans läge i takter sedan rutnätets ankare, -1 = ingen känd
  etta; skrivs av `setBar` från klockan i workern, `split.ts` HopLaneSlow, eller odelat efter `clock.update`), `spectrum.bandDbRaw`,
  `spectrum.chroma` (nytt fält, L: stor-FFT:ns effekt per tonklass, 370-3500 Hz, räknas i `bigStep`).
- Skriver bara facket `FormOut` (alla fält L, ingen transport till huvudtråden än): `del` (0 = ny), `sakerhet`, `taktIDel`,
  `langdForra`, `kvar`, `takter`. När dirigenten ska läsa dem får fälten taggen UT och en plats i storblocket (`split.ts` BS).
- Låtgränsen (`hintTrackChange`, samma villkor som sektionens `carry`) nollar allt.

## Hur den räknar

1. Ett avtryck per hel takt (medan klockan har tempo och känd etta; en takt på 0,6-1,5 taktlängder räknas): medel över takten av
   de åtta bandens råa dB minus deras medel (formen utan nivå) och de tolv tonklasserna (medel borttaget, längd 1).
2. Likhet 0..1 mellan två avtryck: hälften bandens form (1 - rms-skillnad i dB / 6), hälften tonklassernas vinkel.
3. Partier: en takt avviker om dess likhet mot det öppna partiets medel är mer än 0,15 under partiets egna takters snitt. Två
   avvikande takter i rad = nytt parti från den första av dem.
4. Samma del: när det öppna partiet har fyra takter jämförs dess medel med låtens stängda partier (minst fyra takter). Bästa
   likhet >= 0,7 = samma del. `taktIDel` = takter i det öppna partiet, `langdForra` = det tidigare partiets längd, `kvar` = skillnaden.
5. Minne: 128 partier x 20 tal, inga allokeringar per hopp eller takt. Fullt = nollning som vid låtgräns.

Första försöket (samma dag) jämförde takt mot takt i följd (fyra lika takter i samma ordning). Likhetsmatrisen visade block, inte
följder: takterna i en del liknar varandra i ackordslingans period, så läget i delen går inte att få ur likheten. Därför partiernas
medel. Bandens form som vinkel (cosinus) var värdelös: den fasta lutningen (bas starkast) ger 0,98 mellan alla takter. Därför dB-skillnad.

## Mätt 12-19 (sju rena inspelningar, 40 låtar, 2 635 takter; `tools/formMatt.mjs` + `formMatt.py`)

Talen 0,7 / 0,15 / 6 dB valdes efter en titt på två av inspelningarna (11-13 16:03 och 11-14 20:07) och har inte trimmats mot måtten.

- Igenkänd tid efter låtens första minut: 41 % (631 av 1 544 takter). Delar per låt median 1, partier per låt median 4.
- Förvarningen: 65 besked. Slutet inom +-1 takt mot där stenens parti slutar: 14 % (9). Mot närmaste byte av dagens
  sektionsetikett: 26 % (17). Beskedet kom i median 19,6 s före partiets slut.
- Annan etikett: i 56 % (20 av 36) av paren hade de två partierna olika vanligaste sektionsetikett.
- Kostnad på datorn (inte Pi:n): 0,17 µs per anrop, 18 µs per takt (högst 0,6 ms, första anropen), hela analysatorn 73,6 µs per hopp.

**Slutsats:** igenkänningen är för grov. Partierna delas olika varje gång delen kommer, så längden förra gången säger lite om längden nu.
Trolig orsak: stor-FFT:n (2048 punkter, 23 Hz per bin) ger suddiga tonklasser (grannar i samma del liknar varandra 0,5 i median),
och gränsen mellan partier sätts av enstaka avvikande takter. Inget facit för låtens delar finns att mäta mot. Bild:
`docs/kedjan/bild/form-sten-20261219.png`.
