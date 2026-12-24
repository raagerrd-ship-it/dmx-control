# Harmoni och melodi: finns informationen i musiken? (undersökning 2026-12-19)

Bara mätning med `tools/harmoniMelodi.py` (`synt` / `ladan`), ingen motor- eller analysatorkod, inget nytt installerat (numpy, scipy).
Ljudet räknas ner till 12 kHz; tonklasserna tas ur en FFT på 4096 punkter (2,9 Hz per steg, mot 23 Hz i analysatorns stora FFT).
Måtten och gränserna står i verktygets huvud. Slag och ettor är Beat This-facit (ettorna osäkra, ofta på trean).

## Provet på syntetiskt ljud (ackordföljd I-V-vi-IV, ett ackord per takt, kick och hi-hat, 128 s)

| prov | höjning (k, likhet, marginal, tid) | byten per min | avstånd 4 slag | byten på plats 1 | tydlig ton, andel | rörelse |
|---|---|---|---|---|---|---|
| ingen höjning, ingen stämma | k 5, 0.74, -0.24, 01:58.00 | 29.6 | 100 % | 100 % | 22 % | 0.0 |
| höjd 1 halvton vid 01:36 | k 1, 1.00, 1.66, 01:36.00 | 29.6 | 100 % | 100 % | 22 % | 1.0 |
| höjd 2 halvtoner vid 01:36 | k 2, 1.00, 0.71, 01:36.00 | 29.6 | 100 % | 100 % | 19 % | 2.0 |
| stämma 0 dB | k 5, 0.60, -0.38, 01:58.00 | 29.6 | 100 % | 100 % | 31 % | 5.0 |
| stämma -6 dB | k 5, 0.63, -0.36, 01:58.00 | 29.6 | 100 % | 100 % | 5 % | 0.5 |
| stämma -12 dB | k 5, 0.65, -0.33, 01:58.00 | 29.6 | 100 % | 100 % | 5 % | 0.0 |
| stämma -18 dB | k 5, 0.68, -0.31, 01:58.00 | 29.6 | 100 % | 100 % | 19 % | 12.0 |

- **A håller:** höjningen på 1 och 2 halvtoner ses på rätt ställe (01:36.00) med marginal 1,66 och 0,71; utan höjning är marginalen negativ.
- **B håller:** bytena hamnar med 4 slags avstånd och på plats 1 i 100 %.
- **C håller INTE:** utan stämma säger måttet tydlig ton i 22 % av tiden (ackordens toner), med stämma på 0 dB 31 % och på -6 dB 5 %.
  Måttet skiljer alltså inte en stämma från ackorden. Talen för C nedan ska inte läsas som svar.

## De sju rena inspelningarna, per låt

| källa | från | till | bästa byte i andra halvan: tid, halvtoner, likhet, marginal | dom | byten/min | avstånd 1 / 2 / 4 / 8 / 16 / annat slag | plats 1 / 2 / 3 / 4 | tydlig ton | rörelse (halvtoner) |
|---|---|---|---|---|---|---|---|---|---|
| 20261113 16:03 | 00:00.00 | 00:48.27 | för kort | - | 24.0 | 0 / 28 / 39 / 6 / 0 / 28 | 81 / 6 / 12 / 0 | 50 % | 25.0 |
| 20261113 16:03 | 00:48.27 | 03:15.89 | 02:16.24, +7, 0.78, -0.07 | - | 24.8 | 0 / 23 / 23 / 18 / 3 / 32 | 64 / 7 / 19 / 10 | 49 % | 24.0 |
| 20261113 16:03 | 03:42.48 | 04:19.92 | för kort | - | 16.1 | 0 / 11 / 0 / 22 / 0 / 67 | 56 / 11 / 22 / 11 | 54 % | 23.0 |
| 20261113 16:03 | 04:19.92 | 06:51.97 | 06:43.68, +7, 0.71, -0.13 | - | 25.4 | 0 / 33 / 13 / 16 / 2 / 37 | 45 / 8 / 43 / 4 | 57 % | 24.0 |
| 20261113 16:03 | 07:18.57 | 08:16.18 | 08:07.42, +5, 0.62, -0.37 | - | 27.2 | 0 / 40 / 20 / 12 / 0 / 28 | 44 / 12 / 28 / 16 | 35 % | 22.0 |
| 20261113 16:03 | 08:16.18 | 08:48.09 | för kort | - | 26.7 | 0 / 38 / 15 / 8 / 0 / 38 | 38 / 8 / 23 / 31 | 38 % | 27.0 |
| 20261113 16:03 | 08:48.09 | 09:50.50 | 09:21.16, +7, 0.58, -0.37 | - | 31.0 | 0 / 65 / 13 / 3 / 3 / 16 | 38 / 0 / 59 / 3 | 41 % | 22.2 |
| 20261113 15:16 | 00:00.00 | 03:55.01 | 02:31.66, +7, 0.76, 0.04 | - | 23.3 | 0 / 23 / 18 / 3 / 1 / 54 | 37 / 9 / 23 / 30 | 50 % | 20.2 |
| 20261113 15:16 | 03:55.01 | 06:27.53 | 06:20.30, +5, 0.83, 0.01 | - | 20.9 | 0 / 13 / 21 / 10 / 4 / 52 | 45 / 12 / 22 / 22 | 45 % | 17.0 |
| 20261113 15:16 | 06:27.53 | 08:51.88 | 08:04.60, +7, 0.66, 0.02 | - | 17.2 | 0 / 25 / 15 / 5 / 3 / 53 | 46 / 22 / 22 / 11 | 48 % | 22.0 |
| 20261113 17:18 | 00:00.00 | 02:16.78 | 02:08.44, +10, 0.87, 0.38 | annat byte | 23.0 | 0 / 8 / 29 / 10 / 4 / 49 | 62 / 8 / 10 / 21 | 62 % | 17.0 |
| 20261113 17:18 | 02:16.78 | 04:40.42 | 03:46.66, +2, 0.65, -0.10 | - | 26.8 | 0 / 37 / 14 / 8 / 0 / 41 | 60 / 2 / 37 / 2 | 51 % | 17.0 |
| 20261114 19:30 | 00:00.00 | 01:34.26 | 01:25.12, +2, 0.49, -0.29 | - | 17.2 | 0 / 35 / 15 / 4 / 0 / 46 | 44 / 4 / 52 / 0 | 28 % | 23.2 |
| 20261114 19:30 | 01:34.26 | 04:14.53 | 04:04.40, +2, 0.48, -0.10 | - | 22.9 | 0 / 7 / 38 / 12 / 0 / 43 | 66 / 9 / 11 / 13 | 31 % | 22.0 |
| 20261114 19:30 | 04:14.53 | 06:05.50 | 05:10.74, +5, 0.79, -0.12 | - | 21.2 | 0 / 26 / 13 / 32 / 0 / 29 | 34 / 6 / 50 / 9 | 46 % | 20.2 |
| 20261114 20:07 | 00:00.00 | 01:33.03 | 01:25.94, +8, 0.70, 0.47 | annat byte | 23.3 | 0 / 26 / 11 / 3 / 3 / 57 | 43 / 4 / 39 / 13 | 32 % | 21.8 |
| 20261114 20:07 | 01:33.03 | 03:09.80 | 02:23.80, +5, 0.72, 0.06 | - | 25.7 | 0 / 20 / 30 / 15 / 0 / 35 | 66 / 3 / 20 / 11 | 32 % | 17.2 |
| 20261114 20:07 | 03:09.80 | 04:57.65 | 04:17.06, +10, 0.35, -0.53 | - | 12.3 | 0 / 14 / 10 / 5 / 0 / 71 | 28 / 22 / 33 / 17 | 30 % | 24.5 |
| 20261114 20:07 | 04:57.65 | 08:05.14 | 07:55.48, +11, 0.58, 0.43 | - | 17.7 | 0 / 26 / 24 / 9 / 2 / 39 | 60 / 14 / 17 / 9 | 20 % | 19.5 |
| 20261114 20:07 | 08:05.14 | 10:29.79 | 09:48.78, +7, 0.63, -0.26 | - | 32.0 | 0 / 36 / 32 / 7 / 0 / 26 | 48 / 2 / 48 / 2 | 23 % | 22.0 |
| 20261114 20:07 | 10:51.97 | 11:24.22 | för kort | - | 28.2 | 0 / 21 / 7 / 7 / 0 / 64 | 57 / 0 / 14 / 29 | 29 % | 21.0 |
| 20261114 20:07 | 11:24.22 | 16:28.13 | 14:45.74, +5, 0.59, 0.27 | - | 23.3 | 0 / 26 / 13 / 9 / 2 / 50 | 48 / 18 / 14 / 20 | 38 % | 17.8 |
| 20261114 19:38 | 00:00.00 | 03:46.81 | 02:18.04, +1, 0.79, 1.33 | HÖJNING | 22.0 | 0 / 44 / 17 / 11 / 0 / 28 | 53 / 3 / 36 / 8 | 33 % | 21.2 |
| 20261114 19:38 | 03:46.81 | 05:29.18 | 04:39.02, +7, 0.77, -0.17 | - | 27.3 | 0 / 11 / 33 / 13 / 0 / 42 | 69 / 7 / 5 / 19 | 42 % | 19.0 |
| 20261114 19:38 | 05:29.18 | 08:01.00 | 07:53.64, +9, 0.34, -0.30 | - | 18.9 | 0 / 13 / 15 / 13 / 0 / 59 | 18 / 2 / 55 / 25 | 20 % | 19.2 |
| 20261114 19:38 | 08:01.00 | 09:57.42 | 09:48.82, +1, 0.68, 0.89 | - | 26.9 | 0 / 24 / 31 / 8 / 0 / 37 | 64 / 9 / 20 / 7 | 62 % | 13.0 |
| 20261114 19:38 | 09:57.42 | 13:13.98 | 13:05.20, +8, 0.63, 0.55 | - | 27.6 | 0 / 6 / 35 / 3 / 3 / 53 | 66 / 28 / 5 / 2 | 41 % | 17.0 |
| 20261114 19:38 | 13:13.98 | 18:00.76 | 16:00.18, +1, 0.51, 0.38 | - | 16.4 | 0 / 18 / 39 / 6 / 1 / 35 | 68 / 8 / 11 / 14 | 33 % | 21.8 |
| 20261114 19:38 | 18:00.76 | 20:26.92 | 20:16.80, +7, 0.53, -0.31 | - | 23.4 | 0 / 36 / 34 / 0 / 0 / 30 | 67 / 2 / 27 / 4 | 30 % | 9.0 |
| 20261114 19:38 | 20:26.92 | 28:44.63 | 27:06.72, +11, 0.71, 0.76 | annat byte | 21.5 | 0 / 27 / 15 / 10 / 2 / 46 | 46 / 3 / 29 / 21 | 34 % | 17.2 |
| 20261113 17:24 | 00:00.00 | 01:23.17 | 00:45.30, +2, 0.81, 0.53 | HÖJNING | 20.4 | 0 / 41 / 30 / 4 / 4 / 22 | 60 / 0 / 40 / 0 | 49 % | 18.8 |
| 20261113 17:24 | 01:23.17 | 04:14.82 | 03:40.70, +2, 0.70, 0.20 | - | 25.3 | 0 / 6 / 25 / 3 / 1 / 65 | 48 / 23 / 9 / 20 | 53 % | 14.2 |
| 20261113 17:24 | 04:14.82 | 06:43.07 | 05:44.32, +5, 0.59, -0.33 | - | 18.1 | 0 / 44 / 7 / 2 / 0 / 47 | 45 / 2 / 32 / 20 | 27 % | 13.2 |
| 20261113 17:24 | 06:43.07 | 09:44.42 | 09:35.66, +1, 0.73, 0.85 | HÖJNING | 20.5 | 0 / 19 / 9 / 10 / 0 / 62 | 34 / 10 / 21 / 34 | 48 % | 21.2 |
| 20261113 17:24 | 09:44.42 | 12:42.84 | 12:06.42, +1, 0.90, 1.17 | HÖJNING | 31.0 | 0 / 26 / 24 / 8 / 0 / 42 | 62 / 6 / 16 / 16 | 34 % | 22.0 |
| 20261113 17:24 | 12:42.84 | 14:53.37 | 14:27.06, +5, 0.62, -0.22 | - | 26.3 | 0 / 27 / 32 / 7 / 2 / 32 | 68 / 5 / 26 / 0 | 38 % | 17.2 |
| 20261113 17:24 | 14:53.37 | 17:22.56 | 16:46.90, +2, 0.90, 0.68 | HÖJNING | 31.1 | 0 / 42 / 25 / 14 / 0 / 18 | 50 / 0 / 48 / 2 | 42 % | 20.0 |
| 20261113 17:24 | 17:22.56 | 19:30.61 | 18:26.12, +7, 0.62, -0.33 | - | 27.1 | 0 / 18 / 24 / 5 / 2 / 51 | 50 / 12 / 0 / 38 | 34 % | 19.0 |

SUMMA: 38 låtar, 93 min. A: höjning 5, annat byte 3.
B: vanligaste avstånd mellan byten per låt: 1 slag i 0 låtar, 2 slag i 8 låtar, 4 slag i 3 låtar, 8 slag i 1 låtar, 16 slag i 0 låtar, annat slag i 26 låtar. Medel av andelen på vanligaste avståndet: 47 %. Byten på plats 1: medel 52 %, på plats 1 eller 3: 78 % (slumpen: 25 och 50).
C: tydlig ledande ton i minst hälften av tiden: 8 av 38 låtar; median 38 % av tiden, högst 62 %.

## Läsning

- **A, tonartshöjning:** 5 av 38 låtar får domen HÖJNING (+1 eller +2 halvtoner, likhet >= 0,7, marginal >= 0,25). Fyra ligger i
  inspelningen 11-13 17:24. En av dem (17:24 09:35.66) ligger 9 s före låtgränsen och kan vara nästa låt som tonas in. Tre "annat
  byte" (+8, +10, +11) ligger 7-98 s före en låtgräns och är troligen blandningen mot nästa låt eller en missad gräns. Inget av
  detta är lyssnat på.
- **B, ackordbyten:** inget fast avstånd. I 26 av 38 låtar är "annat" (3, 5, 6, 7 ... slag) vanligast, och det vanligaste avståndet
  står i medel för 47 % av bytena. Däremot ligger bytena på facits plats 1 i 52 % och på plats 1 eller 3 i 78 % (slumpen: 25 och 50 %).
  Bytena följer alltså takten men kommer inte regelbundet.
- **C, melodin:** går inte att mäta säkert med det som är installerat (se provet). "Rörelse" 9-27 halvtoner i nästan alla låtar
  betyder att den utpekade tonen hoppar, inte att en stämma följs.

## Vad analysatorn på Pi:n skulle behöva (beskrivning, inget byggt)

- Tonupplösning 3-6 Hz per steg i 65-2000 Hz. Analysatorns stora FFT (2048 punkter vid 48 kHz) ger 23 Hz. Vägen: räkna ner till
  12 kHz i workern (medel av fyra prov efter ett kort lågpassfilter) och kör en FFT på 4096 punkter var 16:e hopp (43 ms).
- Kostnad, UPPSKATTNING (inte mätt på en Zero 2 W): en 4096-FFT i JS är ungefär dubbelt så dyr som dagens 2048-FFT men körs var
  16:e hopp i stället för var 3:e, alltså i storleksordningen en tiondel av stor-FFT:ns kostnad per hopp, plus nerräkningen (ett
  fåtal multiplikationer per prov). Minne: ring 4096 + fönster + spektrum + vikter, under 200 kB. Latens 170 ms (halva fönstret),
  utan betydelse för något som mäts per slag eller takt.
- Struktur: egen fil `analyserHarmoni.ts` i långsamma vägen, eget fack `HarmoniOut`: tolv tonklasser per slag, en räknare för
  tonartshöjning med antal halvtoner, och tiden för senaste ackordbyte. Läser hoppets ljud (postens PCM, som spektrum), klockans
  slag och takt. Ingen läsare förrän dirigenten ska använda den.
