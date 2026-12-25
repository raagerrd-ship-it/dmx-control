# analyserClockTrust.ts - TILLITEN, anteckningar

Flyttade ordagrant ur `analyserClock.md` när klockan delades i fyra (12-25). Översikten står där. Nya anteckningar om tilliten skrivs här.

### MIN_BEAT_CONFIDENCE

```text
 Klockans grind: under denna tillit räknas takten som osäker (hasBeat i beatClock.ts).
```

### SYNC_ERR_FRAC, TRUST_TAU_MS

```text
 TILLITEN TILL TAKTEN (2026-11-11, EN källa för båda systemen: frame.beatTrust; förr räknad i DMX effects.ts och i lotus piEngine).
 Klockans tillit över grinden (ramp MIN_BEAT_CONFIDENCE .. +0,37), nerdragen av ihållande fasfel (> SYNC_ERR_FRAC av ett slag) och
 utjämnad över TRUST_TAU_MS. Förr 0,06 per RENDERRUTA i DMX = 81 ms vid rastrets 200 Hz (bildfrekvensberoende); nu i tid, per hop.
```

### setClockLog()

```text
 Systemets loggbrytare (DMX: quiet.ts isLogOn) - analysatorn själv loggar inget utan den.
```

### GRID_ON_CONF

```text
COAST: konfidensen dippar i breakdowns/brus men TEMPOT är oftast fortfarande rätt.
Släpper vi gridet direkt hoppar effekterna till kick-drift och glider tillbaka när
takten kommer igen. Vi håller därför gridet fri-rullande en stund innan vi ger upp.
```
På raden: tydlig takt igen → coast avbryts

### GRID_COAST_MS

På raden: så länge håller vi gridet på svag konfidens

### TRUST_REPEAT_BEATS, TRUST_REPEAT_TOL

```text
TILLITEN = MÖNSTRET ÅTERKOMMER (natt 10-13, ägarens punkt 4 'taktsäkerhet', 'varje slag ska kännas'). Förr räknades en kick
som bevis bara om den låg inom ±0,25 slag från gridets slag. Mätt på katalogkorpusen frozen6 (161 klipp, taktklockan mot
facit, var 0,25 s): det måttet var SÄMRE än slumpen på att skilja rätt tempo från fel (AUC 0,43 - rätt klocka median 0,41,
fel klocka 0,48), för ±0,25 slag täcker halva cirkeln (slumpkickar ger 0,5) och synkoperade mönster räknas som miss.
I ladan (23 inspelningar, konsertReplay med MÄTFÄLLA 47+48 rättade) stod tilliten i cykeln 0,29/0,33/0,38 = träff-miss-miss
42 % av tiden: kickmönster med 3 kickar per 2 slag (314/416/315 ms vid 114,5 BPM) - exakt periodiska över 2 slag, klockan
rätt, men 2 av 3 kickar 'av'. Nu räknas kicken som bevis om den ligger på slaget (som förr) ELLER om en kick kom exakt TVÅ
SLAG tidigare (±6 % av slaget): då förutsäger gridets tempo mönstret, vilken plats i takten kicken än har. Korpusen: rätt
klocka median 0,41 -> 0,95, fel klocka 0,48 -> 0,87 (AUC 0,43 -> 0,64: måttet gynnar inte längre fel tempo). Tempot rörs inte:
Coastens tempo-nollning läser fortfarande fasträffarna (pllConf) - med det nya måttet
även där nollades tempot mer sällan och korpusens klocka föll 81,5 -> 76,7 % (fel tidiga lås hölls kvar).
DMX_TRUST_REPEAT=0 = gamla måttet (bit-identiskt).
```

### TRUST_UP, TRUST_LEAK_MS

**LÄMNAS SOM DEN ÄR (Richard 12-24).** Läckan är ett riktigt fel: avdraget görs om varje hopp på ett värde som redan är nerdraget, så tilliten
faller mycket fortare än TRUST_LEAK_MS säger. Rättad på bänken 12-24 hölls tilliten cirka 1,7 s längre i de långa kickluckorna, men ljuset var
detsamma (medelljus 1433 mot 1437, lotus lika). Laga den inte igen utan en ny mätning som visar att den syns.


```text
 PROVRATTAR 2026-11-07 (dagkörningen; ladan 11-06: 'efter drop tog det 2-3 s innan den tydligt visade takten igen'): bara för bänken,
 osatt = dagens värden (json-identiskt). DMX_TRUST_UP = tillitens steg per kick UPPÅT (0,12 = som i dag, ned alltid 0,12);
 DMX_TRUST_LEAK_MS = hur fort tilliten läcker i ett break utan kickar (4000 = som i dag; längre = tilliten finns kvar när dropen kommer).
 DMX_BREAK_HOLD_MS/DMX_BREAK_RESTORE_MS (nattens förkastade patch prov/breakhold-20261107.patch) är åter inlagda som rattar för proven.
```

### BREAK_HOLD_MS

```text
 TVÅ RUTNÄT (10-28) ÄR BORTA (r0 entempo): analysatorns skuggrutnät och dess resetTempo/resetBar finns inte längre - se update().
 TAKTEN GENOM BREAKET (STANDARD 2026-11-08 = 20000, ladan 11-07 godkänt; förr opt-in DMX_BREAK_HOLD_MS, natt 2026-11-07; ladan 11-06: 'efter drop tog det 2-3 s innan den tydligt visade
 takten igen' - ws-loggen: analysatorns bpm 0 i 14,6 s av breaket, effektklockan nollades och låste 4,2 s efter dropen). Med > 0:
 (1) när analysatorns bpm blir 0 rullar effektklockans rutnät vidare på sitt tempo i högst så många ms (tilliten läcker som förr, så
 takteffekterna lugnar sig i breaket); kommer bpm tillbaka på ett annat tempo (inte samma oktav +-4 %) tas det nya som förr;
 (2) första kicken efter > 1,5 s utan kickar (dropen) som ligger inom +-0,25 slag: fasen sätts på kicken och tilliten tas upp till
 värdet före tystnaden (rutnätet hade redan rätt tempo). 0 = av (bit-identiskt). Bara effektklockan, inte analysatorns skuggrutnät.
```
På raden: r0: hållet = klockan rullar alltid vidare (analysatorns bpm 0 finns inte längre); kvar som (2):s fönster

### BREAK_RESTORE_MS

```text
  // STANDARD 2026-11-08 (ladan 11-07: godkänt; backup-tagg backup/fore-tio-standard-20261108); förr opt-in DMX_BREAK_HOLD_MS
```
På raden: (2) för sig (prov: hållet av, bara dropens upptag)

### trustAt

På raden: dirigenternas tillit (trustStep), stegad sist i update

### onBeatRate

På raden: andel kickar med |fasfel| < 0.25 (coasten; tilliten utan TRUST_REPEAT)

### repeatRate

På raden: TRUST_REPEAT: andel kickar på slaget ELLER som upprepar en kick två slag tidigare (tilliten)

### pllKicks

På raden: hur mycket bevis fasprediktionen faktiskt vilar pa

### gridWeakSince

På raden: ms-tidpunkt då konfidensen föll under grinden (0 = stark)

### goodAt

På raden: TAKTEN GENOM BREAKET

### kickRepeats()

```text
 Kom en tidigare kick (ringen, före denna) lag ms före t, inom ±tol? (TRUST_REPEAT)
```

### STILL_MS, STILL_CLEAR, STILL_TEMPO, stillClear()

```text
 STILLA RUTNÄT (12-25, Richard: "Ja, lägg in stilla i 5 s"): har rutnätet legat stilla i 5 s räknas tempots tydlighet som minst 0,6.
 Varför: när hållningen (tgR) bär låtens tempo mäts bv bara kring tgR medan sv söker över hela tgAcc, så en tillfällig sidotopp drar
 tydligheten till 0 fast rutnätet ligger rätt, och under breakets paus (brkArm) står det värdet fryst.
 Stilla = tempot inom 2 % av vad det var när timern startade och inget fashopp på 0,12 slag (JUMP_FRAC) mellan två hopp. Timern börjar om
 vid låtgräns (relock), 10 s tystnad och nytt rutnät (stillB = 0). Golvet ligger på tydligheten, inte på konfidensen: slutar kickarna stämma
 faller repeatRate och takten släpps som förr.
 Bänken (ladan 107 min mot Beat This, tre starter): rätta slag 78,3-79,1 -> 82,7-83,3 %, 523 rätta och 37 fel till, drop lika.
 Prov: tools/refaktor/stilla.mjs.
```
