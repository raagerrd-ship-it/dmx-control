# analyserClock.ts - anteckningar

Klockan är delad i fyra sedan 12-25 (Richard: "Dela klockan i 4 delar"). Koden flyttades utan att ljuset ändrades. Backa: `backup/fore-klockan-delas-20261225`.

| fil | del | svarar på | anteckningar |
|---|---|---|---|
| `analyserClockTempo.ts` | `ring`, `tempo` | hur fort | `analyserClockTempo.md` |
| `analyserClockPhase.ts` | `phase` | var slaget ligger | `analyserClockPhase.md` |
| `analyserClockBar.ts` | `bar` | vilket slag som är etta | `analyserClockBar.md` |
| `analyserClockTrust.ts` | `trust` | om ljuset kan lita på takten | `analyserClockTrust.md` |
| `analyserClock.ts` | `BeatFeed` | kör delarna, låtgräns och tystnad, takten ut | här |

Bänkverktyg når fälten på namnet, vilken del de än ligger i, genom `tools/klockfalt.mjs`.

Kommentarerna som stod i koden fram till uppdelningen 2026-11-14, ordagrant, under den konstant, det fält eller den metod de hörde till.
Koden har bara en kort etikett kvar per deklaration. Nya anteckningar skrivs här, inte i koden.

## Filhuvudet

```text
TAKTMATNINGEN (utbruten ur index.ts 2026-10-10, ordagrant): fasprediktionstilliten, den löpande takten (10-19, ersatte kick-PLL:en och fasfoljaren), taktfasen
(ettan) och coasten som haller cfg.beat (ankare + bpm + konfidens) levande per hop. Samma kod i motorn OCH i bankarna -
matfalla 43: bankerna satte cfg.beat.anchorMs = fr.beatAnchorMs varje hop, sa ctx.beatFrac hoppade 0,00 -> 0,45 pa 27 ms per slag
(halverad effektklocka + ankarhopp) och takteffekternas toppar ritades aldrig i banken. Klockan ar Date.now() (banken byter den per hop).
```

## Toppnivå

### import

```text
 ANALYSATORNS KLOCKA (a7r entempo, ägaren 11-09: "allt skall ju ligga i analysatorn"): flyttad hit ur beatFeed.ts ORDAGRANT. Filen hör
till analysatorn (analyser.ts importerar den, samma delade fil i lotus) och drar inte in något motorspecifikt: loggbrytaren kopplas
in utifrån (setClockLog, DMX: beatFeed.ts -> quiet.ts), MIN_BEAT_CONFIDENCE/GRID_EARLY_MS bor här (beatClock.ts re-exporterar), cfg är
klockans eget utfall (ClockCfg = { beat, beatErr }, samma form som motorns cfg). Var klockan körs avgör profilen på ETT ställe
(sys.BEAT_FEED, se analyser.ts clockMode).
```

### GRID_EARLY_MS

```text
 Effektklockan ligger så många ms före vikningstoppen (se beatClock.ts).
```

### ClockCfg

```text
 Klockans utfall: rutnätet (ankare, bpm, tillit) och UI:ts fasfel. Motorns EngineConfig har samma två fält.
```

### KICK_PHASE_MS

```text
 EN KÄLLA (r0): analysatorns kickgrind på klockans inre rutnät + denna fasta, mätta offset (a1 entempo: analysatorns kickar ligger
 median +30..+65 ms efter rise-rutnätet på 6 fönster ur övningens lång-filer).
```

### TG_GRID_EXTRA_MS

```text
 a8r (ladan-provet 11-08, punkt 3): rutnätet 5 ms tidigare utöver GRID_EARLY_MS, ljusets försprång orört -> ljuset 5 ms tidigare.
```
På raden: oktavkanten +-3 %; övre oktaven bara om analysatorns bpm ligger nära den (>= 148); fullt fönster (~4,8 s)

### publishPhase()

```text
FAS-PREDIKTIONSTILLIT — landar verkliga trumslag dar rutnatet pastar?

Tempogrammets peak-to-mean (`frame.bpmConfidence`) matte fel sak for det har
andamalet. Tva invandningar, bada mekaniska:
  1. Harmonikerna pa 2L och 3L lyfter medelvardet i namnaren och SANKER
     darmed konfidensen — precis nar takten ar som tydligast.
  2. Hjartslaget behover inte veta hur spetsigt tempogrammet ar, utan om
     rutnatet FORUTSAGER slagen. Det ar en annan fraga.
Den fragan ar redan nastan besvarad: PLL:en raknar fasfelet per kick.

Bevaras: i ett lugnt parti kommer inga kickar, bevisen slutar komma, tilliten
lacker ner och pulsen drar sig undan — samma beteende som forut, men nu med
en principiell grund i stallet for som biprodukt av ett tempogram.
 EN FAS OCH EN ETTA FÖR BÅDA (klocka r0 = a4:s fas och etta): ramens fasfält är klockans PUBLICERADE rutnät (samma ankare som
 DMX:s cfg.beat), aldrig en egen fasanalys. beatPhaseMs = det publicerade ankaret minus offsetMs (lotus GRID_PHASE_OFFSET_MS, 0 i bänken);
 beatPhaseConf = 1 + tillit (= lotusbank --fas klocka). Mätt i lotusbank r0 mot a8:s 'senaste slaget <= nu' + 1/(1 - tillit):
 följare raw 0,96 (23 ms, n 343) / f1-f3 0,98 mot 0,83 (22 ms, n 403) / 0,85; fasen (0,84/15/257) lika. barShift (a4) = klockans
 etta (taktmodellen, DMX ettan 100 %) i slagindex för systemets EGET rutnät `ref` (lotus: motorns _beat via setBeatGrid;
 (idx + barShift) % 4 === 0 = ettan), räknat på klockans slag närmast nu; -1 innan taktmodellen dömt en etta. Ersätter analysatorns
 kick-taktfas (barAcc).
```
Vid `f.beatPhaseMs = b.anchorMs - offsetMs; f.beatPhaseConf = 1 / Math.max(0.05, 1 - (b.conf...`:

```text
a8f D4: lotus on/anti-skala (1 = ingen information) - halvslagsflytten (PHASE_FLIP_CONF 2,0) nås vid tillit >= 0,5
```
Vid `const ir = Math.round((b.anchorMs + j * per - r.anchorMs) / (60000 / r.bpm));`:

```text
klockans senaste slag i ref-rutnätets index
```
Vid `f.barShift = (((((j % 4) + 4) % 4) - ir) % 4 + 4) % 4;`:

```text
ettan = ir - (j mod 4) i ref-index -> (idx + barShift) % 4 === 0 där
```

## BeatFeed

### anaGrid

```text
 EN KÄLLA (r0 entempo): analysatorns rutnät (kickgrinden) = klockans INRE rutnät + KICK_PHASE_MS; null = grinden öppen (klockan i coast).
```

### relock()

```text
 LÅTGRÄNSEN (a4 entempo): den ENDA signalen om låtbyte. Klockan fortsätter (inget mörker), men det som tillhör förra låten
 släpps: tempogrammet (nästa varv tar nya låtens poäng direkt ur ringen), taktmodellen (ettan börjar om) och upptagets minne
 av förra låtens tillit.
```
Vid `if (this.innerValid && this.innerBpm > 0) this.innerAnchor += this.barOff * (60000 / th...`:

```text
a1r: ettan som gällde läggs in i det inre ankaret före taktmodellens omstart, så det PUBLICERADE rutnätet (och effekternas
takträknare) inte backar barOff slag vid låtgränsen. Förr: barOff -> 0 flyttade ankaret 1-3 slag bakåt mitt i skarven och
räknaren stod still lika länge. Nya låtens etta tas sedan av taktmodellen som vanligt.
```

### update()

```text
 EN KÄLLA (r0 entempo, ägaren 11-09: "allt skall ju ligga i analysatorn"): ETT hop av analysatorns klocka i dess långsamma väg.
 Klockan är den ENDA temposökningen: tempogrammet (tgStep) startar och håller tempot själv, rutnätet (onsetStep) sätter fas och
 fintempo, taktmodellen (barStep) ettan, och tilliten = andelen kickar rutnätet förutsäger (repeatRate). Analysatorn har ingen egen
 tempovikning längre: den får klockans tempo/tillit (cfg.beat, se Analyser.setClock) och för kickgrinden klockans INRE rutnät +
 KICK_PHASE_MS - eller null när klockan är i COAST (fasträffarna svaga): då står grinden öppen och kickspärren är 170 ms, som när
 skuggrutnätets återställning förr nollade analysatorns tempo (a1/a8: det var det som höll sektionerna snabba). Låtgränsen
 (an.trackBoundaries) är klockans enda låtbytessignal, och an.boundSure säger om den är säker (LÅTENS MINNE); tystnad (an.quietMs > 10 s) släpper klockan. `now` = hoppets klocka.
```
Vid `if (cfg.beat && this.innerValid) { cfg.beat.anchorMs = this.innerAnchor; cfg.beat.bpm =...`:

```text
ETTAN: matningen räknar på det inre ankaret
```
Vid `an.setClockGrid?.(this.gridWeakSince === 0 ? g as EngineConfig["beat"] : null);`:

```text
COAST/BREAK = öppen grind (skuggans bpm 0 som transform av klockan)   // COAST = öppen grind
```
Vid `frame.bpm = b ? b.bpm : 0; frame.bpmConfidence = b ? (b.confidence ?? 0) : 0;`:

```text
EN TILLIT: ramen bär klockans tal
```
Vid `an.setClock?.(frame.bpm, frame.bpmConfidence);`:

```text
odelad väg: analysatorn direkt (taktvägen: HopLaneFast.feed)
EN TILLIT TILL DIRIGENTERNA (11-11): stegas här så varje väg som matar klockan direkt får den (taktvägen: HopLaneFast.feed på motorns tråd)
```

### updateInner()

Vid `if (cfg.beat && this.lastPllKickMs) {`:

```text
TILLITEN KOMMER FRAN FASPREDIKTIONEN. Coast: utan kickar finns inga nya bevis, sa tilliten lacker ner over ~4 s.
```
Vid `const pllConf = this.pllKicks >= 12 ? this.onBeatRate : 0;`:

```text
EN TILLIT (a6 entempo): tilliten = repeatRate från första kicken; coasten vilar på fasträffarna (0 innan 12 kickar = coast).
```
Vid `if (quietMs > 10000) {`:

```text
TYSTNAD (förr analysatorns F_SIL10 -> bpm 0): efter 10 s tystnad släpps klockan helt. Pauser < 10 s rullar klockan vidare.
```
Vid `if (frame.kickAtMs > 0 && beat0) {`:

```text
TILLITEN: landar kickarna på rutnätets slag? (tidsstämpeln är slagets egen, frame.kickAtMs)
```
Vid `if (BREAK_RESTORE_MS > 0) {`:

```text
TAKTEN GENOM BREAKET (2): dropens kick tar upp rutnätet direkt
```
Vid `if (onBeat) cfg.beatErr = (cfg.beatErr ?? 0) * 0.85 + err * 0.15;`:

```text
UI: ihållande fasfel
```
Vid `{`:

```text
ringen + vikningen (basens stigning i dB mot FEED_RISE_HOPS hop sedan; var 2:a hop in i ringen, max av de två)
```
Vid `if (!cfg.beat && this.tempoBpm > 0) cfg.beat = { anchorMs: frame.kickAnchorMs || now, b...`:

```text
KALLSTART (förr analysatorns första lås): klockan föds på tempogrammets första topp, fasen på senaste kicken; onsetStep lägger
sedan rutnätet på vikningens topp inom 250 ms.
```
Vid `if (cfg.beat) this.barStep(frame, cfg.beat, now);`:

```text
(analysatorns barShift flyttar inte längre klockan: ETTAN är klockans egen taktmodell - en etta, inte två)
```
Vid `if (pllConf >= GRID_ON_CONF) { this.gridWeakSince = 0; this.gridCoasting = false; }`:

```text
COAST på fasträffarna: svaga -> rutnätet rullar vidare GRID_COAST_MS med tilliten golvad, sedan släpps golvet.
```
Vid `const live = this.repeatRate * this.stillClear(cfg.beat, now);`:

```text
EN TILLIT SOM MÅTT (t1f): andelen kickar rutnätet förutsäger (repeatRate) x tempots tydlighet (tgClear). Förr bara
repeatRate, som mättade på 1,00 även när tempogrammet hade två nästan lika starka tempon (konsertReplay: 1,00 vid VARJE manusval).
```

## Arenan lat1 (inlagd 2026-11-14 kväll)

Jokerns klockdel (a6 + a7 + a8), inlagd efter ägarens ögonprov i ladan ("ser bra ut"). Rapporten med alla siffror:
`tools/natt/arena-2026-11-14-lat1.md`; hela diffen: `tools/natt/arena-2026-11-14-lat1/fusion.diff`. Dömd som medel av fem
starter (`tools/arena/latskak.py`): övning 92,03 -> 97,00, kontroll 90,15 -> 92,32 (bättre i 5 av 5).

### BND_QUIET_BEATS, quietAt, pend, sameSong(), relock(soft), tgReset(soft)

```text
MINNET VID GRÄNSEN (a7 C + a8): när låtgränsen sägs är skarven redan flera sekunder gammal.
- MJUK GRÄNS: sägs gränsen medan det låter (inte tyst, inte en säker Sonos-gräns `sure`) behålls de korta minnena (pwN, tgAcc,
  tgAccF) - de är redan fulla av den nya låten. Utan: 96,72 (låstid 7,5 s). `!this.sure` är jokerns enda egna term: en exakt
  Sonos-gräns ligger PÅ skarven, då är de korta minnena förra låtens (lotus).
- GRÄNS I ETT HÅLLET BREAK (sameSong): håller break-hållet tempot just nu, har låten inte tystnat (BND_QUIET_BEATS slag tyst =
  låten tog slut) och säger breakets rytm inte emot det hållna tempot, låses inget om; gränsen väntar (`pend`). Tystnar låten i
  breaket var gränsen sann och omlåsningen görs då; kommer basen tillbaka (TG_WIN_MS utan break) släpps den.
  Skakprovet lika med och utan; massprovet (79 + 77 konstgjorda gränser) 45 -> 37 s och 37 -> 27 s fel.
```

Marginaler ±25 % (klockan ensam, fel s på övningen, valt 39): TG_Q_SIM 39/39, TG_Q_LEAD 39/38, första valets golv 39/41, dess
marginal 40/40, senare halvans golv 39/39, TG_FINE_MAX 40/39, BND_QUIET_BEATS 39/39.

Olöst: ~37 s att låsa efter ett låtbyte till en låt med tyst intro (tempot syns inte i signalerna förrän takten kommer in).
