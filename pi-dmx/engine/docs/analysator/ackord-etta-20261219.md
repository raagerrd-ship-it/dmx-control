# Ackordbyten som vittne för ettan, steg 1 (undersökning 2026-12-19): håller INTE på kontrollen

Bara mätning med `tools/ackordEtta.py`, ingen motor- eller analysatorkod. "Ackordbyte som röst för ettan" stod redan i Förkastat
(arenorna etta2 och etta3 föll på kontrollen). Det nya skälet var tonupplösningen: 2,9 Hz per steg mot 23 Hz då.

**Delningen, nedskriven i verktygets huvud före första körningen:** övning = inspelningarna 11-13 (15:16, 16:03, 17:18, 17:24),
kontroll = 11-14 (19:30, 19:38, 20:07). Trösklarna valdes på övningen. Kontrollen kördes en gång.
Känt i förväg (hela låten på en gång, alla 38 låtar, `harmoniMelodi.py`): 52 % av ackordbytena låg på facits etta.

**Vittnet (kausalt):** tonklasser per slag i klockans egna slag; nyhet mellan två slag i följd; summan per läge i takten sedan
låtgränsen; rösten = läget med mest, säkerheten = (störst - näst störst) / medel. Byt-regeln: klockans etta byts mot vittnets bara
när säkerheten >= S och rösten stått stilla i N takter. "Rätt" är mot Beat This-facit, vars ettor är osäkra.

## Valet av trösklar på övningen

| S | N | rätt | trean | tvåan/fyran | bytt |
|---|---|---|---|---|---|
| klockan ensam | | 83.2 % | 3.8 % | 13.1 % | |
| 0.1 | 2 | 65.5 % | 10.7 % | 23.8 % | 30.8 % |
| 0.1 | 4 | 65.7 % | 11.4 % | 22.9 % | 28.2 % |
| 0.1 | 8 | 66.6 % | 11.0 % | 22.4 % | 23.9 % |
| 0.1 | 16 | 68.6 % | 9.7 % | 21.8 % | 19.8 % |
| 0.2 | 2 | 71.0 % | 9.0 % | 20.0 % | 24.9 % |
| 0.2 | 4 | 71.1 % | 9.7 % | 19.3 % | 22.5 % |
| 0.2 | 8 | 71.6 % | 9.2 % | 19.2 % | 18.7 % |
| 0.2 | 16 | 73.5 % | 7.8 % | 18.7 % | 14.8 % |
| 0.3 | 2 | 76.6 % | 8.3 % | 15.2 % | 18.1 % |
| 0.3 | 4 | 76.4 % | 8.8 % | 14.8 % | 16.3 % |
| 0.3 | 8 | 76.8 % | 8.5 % | 14.7 % | 13.1 % |
| 0.3 | 16 | 77.6 % | 7.3 % | 15.1 % | 10.3 % |
| 0.5 | 2 | 80.1 % | 5.8 % | 14.0 % | 9.1 % |
| 0.5 | 4 | 79.9 % | 6.2 % | 13.9 % | 8.1 % |
| 0.5 | 8 | 80.0 % | 6.0 % | 13.9 % | 6.4 % |
| 0.5 | 16 | 79.7 % | 5.7 % | 14.6 % | 5.2 % |
| 0.8 | 2 | 84.6 % | 3.5 % | 11.9 % | 2.4 % |
| 0.8 | 4 | 84.5 % | 3.7 % | 11.7 % | 1.9 % |
| 0.8 | 8 | 84.3 % | 3.8 % | 11.8 % | 1.3 % |
| 0.8 | 16 | 84.0 % | 3.8 % | 12.2 % | 0.8 % |
| 1.2 | 2 | 83.4 % | 3.6 % | 13.0 % | 0.3 % |
| 1.2 | 4 | 83.2 % | 3.7 % | 13.0 % | 0.2 % |
| 1.2 | 8 | 83.2 % | 3.8 % | 13.1 % | 0.0 % |
| 1.2 | 16 | 83.2 % | 3.8 % | 13.1 % | 0.0 % |

Valt: S = 0,8 och N = 4 (det enda området där regeln inte gör ettan sämre på övningen).

### ovning (S = 0.80, N = 4 takter), 3907 slag med facit
| | rätt etta | på trean | på tvåan/fyran | rätt eller trean |
|---|---|---|---|---|
| klockan | 83.2 % | 3.8 % | 13.1 % | 86.9 % |
| vittnet ensamt, när det har en mening (6.6 % av slagen) | 72.4 % | 7.0 % | 20.6 % | 79.4 % |
| klockan med byt-regeln (bytt i 1.9 % av slagen) | 84.5 % | 3.7 % | 11.7 % | 88.3 % |

- När klockan har fel (mot facit) har vittnet rätt i 65.9 % (87 av 132 slag). När klockan har rätt har vittnet fel i 20.8 % (26 av 125).
- Takter in i låten innan vittnet har en mening: median 0, 90:e percentilen 1 (25 låtar).
- Ägarens dropmärken (9): klockans etta på droppet 6, facits etta 7, byt-regelns etta 6, vittnets etta 0 av 0 med mening.
- Sträckor där klockan och facit är oense (minst 8 slag): vittnet tar facits sida 4, klockans 1, ingens 3, har ingen mening 14.

ställen där klockan och facit är oense (22):
  15:16  00:02.48-00:32.44  klockan står på tvaan/fyran enligt facit; vittnet: klockans sida
  15:16  01:33.95-01:38.12  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  15:16  01:59.44-02:02.67  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  15:16  02:05.44-02:19.75  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  15:16  06:40.69-07:10.75  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  16:03  03:51.67-03:59.90  klockan står på trean enligt facit; vittnet: facits sida
  16:03  04:46.10-05:02.43  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  16:03  05:39.31-06:02.08  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  16:03  06:02.88-06:05.91  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  16:03  06:54.76-06:59.40  klockan står på trean enligt facit; vittnet: facits sida
  17:18  00:39.09-00:45.69  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  17:18  02:11.97-02:28.36  klockan står på tvaan/fyran enligt facit; vittnet: facits sida

### kontroll (S = 0.80, N = 4 takter), 4692 slag med facit
| | rätt etta | på trean | på tvåan/fyran | rätt eller trean |
|---|---|---|---|---|
| klockan | 63.4 % | 18.3 % | 18.3 % | 81.7 % |
| vittnet ensamt, när det har en mening (10.1 % av slagen) | 42.9 % | 28.6 % | 28.6 % | 71.4 % |
| klockan med byt-regeln (bytt i 5.6 % av slagen) | 61.1 % | 18.9 % | 20.0 % | 80.0 % |

- När klockan har fel (mot facit) har vittnet rätt i 53.0 % (88 av 166 slag). När klockan har rätt har vittnet fel i 62.6 % (194 av 310).
- Takter in i låten innan vittnet har en mening: median 0, 90:e percentilen 1 (25 låtar).
- Ägarens dropmärken (11): klockans etta på droppet 6, facits etta 4, byt-regelns etta 7, vittnets etta 1 av 3 med mening.
- Sträckor där klockan och facit är oense (minst 8 slag): vittnet tar facits sida 10, klockans 1, ingens 3, har ingen mening 35.

ställen där klockan och facit är oense (49):
  19:30  00:01.98-00:10.63  klockan står på trean enligt facit; vittnet: en tredje plats
  19:30  02:30.63-02:50.80  klockan står på trean enligt facit; vittnet: ingen mening
  19:30  04:32.52-04:38.89  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  19:30  05:16.06-05:24.00  klockan står på trean enligt facit; vittnet: facits sida
  19:38  01:07.31-01:23.10  klockan står på trean enligt facit; vittnet: ingen mening
  19:38  01:48.20-01:58.15  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  19:38  05:46.60-05:56.92  klockan står på trean enligt facit; vittnet: ingen mening
  19:38  09:14.18-09:17.46  klockan står på trean enligt facit; vittnet: ingen mening
  19:38  10:10.31-10:19.31  klockan står på trean enligt facit; vittnet: ingen mening
  19:38  13:59.24-15:41.26  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  19:38  18:20.78-20:19.46  klockan står på tvaan/fyran enligt facit; vittnet: ingen mening
  20:07  07:38.85-07:53.53  klockan står på trean enligt facit; vittnet: facits sida

## Läsning

- **Kontrollen fäller den.** Med byt-regeln går rätt etta från 63,4 till 61,1 % och tvåan/fyran från 18,3 till 20,0 %. På
  övningen var vinsten +1,3 procentenheter på 1,9 % bytta slag, alltså inom bruset redan där.
- **Hjälper eller stjälper:** på kontrollen har vittnet rätt i 53 % av slagen där klockan har fel, men fel i 63 % av slagen där
  klockan har rätt. Det stjälper mer än det hjälper.
- **Etta mot trea eller bara udda mot jämna:** ingetdera. Vittnet ensamt står på tvåan eller fyran i 21 % (övning) och 29 %
  (kontroll) av slagen där det har en mening, mer än klockan själv (13 och 18 %).
- **När det får en mening:** nästan bara i låtens första takter (median 0 takter in), när summorna bygger på ett par slag. Det
  är en svaghet i säkerhetsmåttet (inget krav på hur mycket som samlats). Den är inte lagad efter att kontrollen körts.
- **Ägarens dropmärken (oberoende av Beat This, få):** klockans etta ligger på droppet i 6 av 9 (övning) och 6 av 11 (kontroll),
  facits etta i 7 av 9 och 4 av 11. På kontrollen träffar alltså klockan fler drop än facit gör. Det säger att facits ettor är en
  svag sanning, och att klockans tal mot facit (63 % rätt) kan vara för lågt.
- **Där klockan och facit är oense:** vittnet har oftast ingen mening (14 av 22 sträckor på övningen, 35 av 49 på kontrollen).
  När det har en tar det facits sida (4 och 10) oftare än klockans (1 och 1).
- **Kostnad på Pi:n (UPPSKATTNING, inte mätt):** som för harmonin, en nerräkning till 12 kHz och en FFT på 4096 punkter var 16:e
  hopp i workern, i storleksordningen en tiondel av stor-FFT:ns kostnad, under 200 kB.

**Rekommendation: låt bli.** Ackordbytet som röst för ettan står kvar i Förkastat, nu även med fin tonupplösning.
