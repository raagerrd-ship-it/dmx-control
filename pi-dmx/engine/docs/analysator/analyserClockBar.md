# analyserClockBar.ts - ETTAN, anteckningar

Flyttade ordagrant ur `analyserClock.md` när klockan delades i fyra (12-25). Översikten står där. Nya anteckningar om ettan skrivs här.

## Namnen före 12-25

Anteckningarna nedan använder de gamla namnen. Konstanterna heter som förr.

| förr | nu |
|---|---|
| `barOff` | `offset` |
| `barShifts` | `shifts` |
| `barK` | `kickScore` |
| `barL` | `bassScore` |
| `barR` | `returnScore` |
| `barX` | `snareScore` |
| `barN` | `beats` |
| `barIdx` | `beatIndex` |
| `barM` | `downbeatSlot` |
| `barJ` | `skipped` |
| `barJr` | `skippedBeats` |
| `barPT` | `lastBeatAt` |
| `barPI` | `lastBeatIndex` |
| `bK` | `beatKick` |
| `bL` | `beatBass` |
| `bE` | `beatLevel` |
| `bE1` | `levelBefore1` |
| `bE2` | `levelBefore2` |
| `bEm` | `levelMean` |
| `barV` | `partSum` |
| `barVc` | `partCount` |
| `barTi` | `partBeat` |
| `barTe` | `trebleMean` |
| `linK` | `kickHistory` |
| `linL` | `bassHistory` |
| `linPos` | `historyPos` |
| `barKnown` | `known` |
| `barReset` | `reset` |
| `barStep` | `step` |
| `barBack` | `snareStep` |
| `barCommit` | `commitBeat` |

### BAR_DECAY, BAR_MIN, BAR_MARGIN, BAR_W_BASS, BAR_W_BACK, BAR_WIN0, BAR_WIN1, BAR_RISE_HOPS

```text
 ETTAN I EFFEKTKLOCKANS RUTNÄT (a5, arenan tvavagar 2026-11-08). Förr flyttades effektklockan med analysatorns barShift, men den
 räknas mot ANALYSATORNS rutnät (TVÅ RUTNÄT, skuggan) - de två rutnätens slagindex skiljer ett godtyckligt antal slag, så ettan
 satt rätt bara när skillnaden råkade vara hela takter (testDownbeat-signalen: 23 % rätt, slumpen 25 %). Nu har effektklockan
 en EGEN taktmodell i den långsamma vägen: fyra hypoteser (taktens fyra platser i rutnätets slagindex) körs parallellt med långt
 minne (BAR_DECAY per slag, ~25 takter). Varje slag mäts i fönstret BAR_WIN0..BAR_WIN1 slag runt rutnätets slag: basens (sub+kick)
 linjära stigning (tyngsta slaget = ettan), basgångens stigning (specAbs.bass: basnoten byts på ettan) och virveln/diskanten
 (backbeat på 2 och 4 talar MOT platsen). Platsens andel av varje särdrag summeras; vinner en annan plats med marginalen BAR_MARGIN
 efter minst BAR_MIN slag blir den ettan. Ettan läggs bara i det PUBLICERADE ankaret (cfg.beat = inre rutnät + barOff hela slag):
 rutnätets egen sökning (onsetStep, vikningen mot ankaret) körs på det inre ankaret precis som förr, så tempo och fas är
 oförändrade - en flyttad etta stör aldrig vikningen.
```

### barK

```text
ETTAN (a5): fyra platsers särdrag (inre slagindex & 3), pågående slagets max, linjära ringar för stigningen, publicerat ankare
```

### barKnown()

```text
 Det cfg analysatorn ska byggas med: en grund kopia (analysatorns rutnät sätts via setClockGrid i update, aldrig i motorns cfg.beat).
 EN ETTA (a4): har taktmodellen dömt en etta (minst BAR_MIN slag sedan start/låtgräns)?
```

### barStep()

```text
 ETTAN (se BAR_DECAY): ett hop av effektklockans taktmodell, på det inre rutnätet.
```

### barCommit()

```text
 Slaget barIdx är färdigmätt: bokför det på sin plats och döm de fyra hypoteserna (vinnaren med marginal blir ettan).
```
