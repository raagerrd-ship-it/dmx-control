# types.ts - anteckningar

Kommentarerna som stod i koden till 2026-12-25, ordagrant, vid deklarationen de stod närmast. **Mycket är historik**: koden och dess korta kommentarer gäller där de säger olika.

## Filhuvudet

```text
Effekt-modulernas kontrakt.

LAMPKONTRAKTET (ägaren 2026-11-07: 'en effekt skall bara justera hur mycket 0-100 % kanalerna skall lysa och inte veta något annat'):
effekten bestämmer fritt hur den ser ut - render(c) ger R/G/B 0..1 per lampa (kulör, puls, vandring, hur ofta kulören byts). Den vet
inget om lampan: ingen kurva/gamma, tak, tändpunkt, minsta tända nivå eller diodgrind - output.ts gör ljuset rätt på just den lampan
(cfg.fixtures[i].cal). Därför har EffectContext ingen fixtur.

Varje effekt är en ren funktion render(c) → [r,g,b] (0..1) för EN lampa,
plus metadata (nyckel/etikett/beskrivning/tier). Motorn (EffectEngine)
bygger ett EffectContext per frame och anropar effekten per lampa. All
regi/drop/riser/VU/ballistik ligger kvar i motorn — effekten ser bara sin
lampa och de färdiga signalerna.
```

## Toppnivå

### EffectTier

```text
 Smart-lägets energitier som effekten hör hemma i.
```

### EffectWants

```text
 Allt en effekt behöver för att rendera EN lampa. Byggs av motorn per frame;
 idx/band muteras per lampa (samma objekt återanvänds → ingen allokering).
 En effekts ÖNSKEMÅL om specialenheter. Effekten uttrycker vad den vill; motorn
 avgör om det blir av — en fixtur måste ha rollen, och rök går alltid genom
 värmebudget och cooldown. Sätts valfritt i render(); nollställs varje ruta.
 Allt utom `fog` är 0..1 och skalas av motorn till DMX.
```

## EffectWants

### fog

```text
 true = "nu vore ett bra läge för en puff". Motorn kan neka (värme/cooldown).
```

### energy

```text
 ENERGI PER LAMPA (ägaren 10-11: "effekterna skall ställa in vilken lampa som får köra energi och inte"): false = den här lampan går
 förbi energin (lyser med effektens egen styrka; tystnadsgränsen gäller ändå), true = energin gäller. Osatt = effektens modulate.energy,
 och i konsertläget standardregeln SPOT (ensam ljus lampa går förbi energin). Sätts per lampa i render().
```

## EffectContext

### want

```text
 Skriv här för att be om specialenheter — se EffectWants.
```

### t

```text
 Fri-rullande show-tid (s), inkl. riser-acceleration + akustisk tröghet.
```

### idx

```text
 Lampans index och totalt antal lampor.
```

### group

```text
 TVAGRUPPERING (2026-09-27, agaren: "manga effekter kor varannan - jag vill att de aven kan kora inre/yttre"):
 group = lampans grupp 0/1. grouping vaxlar mellan 'varannan' (jamn/udda) och 'innerouter' (mitten/kant) per look
 och var 32:e slag (DMX_GROUP_ALT=0 = alltid jamn/udda). Tvagruppseffekter ska lasa c.group, inte idx % 2.
```

### audio

```text
 Klippt/normaliserad nivå (0..1).
```

### section

```text
 SEKTION (DMX_SECTION=1, 2026-09-21): intro | low | build | high | break, alder (ms) och refrangindex - annars 'intro'/0.
```

### sectionEntry

```text
 INTRADE: 1 exakt nar en ny sektion borjar, faller till 0 pa 400 ms - for entre-stotar (refrangens forsta slag).
```

### sectionTier

```text
 Sektionens energitier 0..2 (rank mot latens egna block) och upprepning 0..1 ('refrangen ar tillbaka' >= 0,92).
```

### expectHighInMs

```text
 Forvarning: ms tills nasta refrang vantas (-1 ingen, 0 = i high) och nivan mot senaste refrangen i dB (0 utan refrang).
```

### sectionBars

```text
 TAKTER sedan sektionsstart (bråkdel, 0 utan tempo) - frasperiod (4/8 takter) i stallet for klocktid.
```

### bassline

```text
 BASGANG (2026-09-23): analysatorns profile.bassline 0..1 (tydlig basgang >= ~0,7), plus motorns basnotsraknare:
 bassNoteIdx stegar ett per basnots-anslag (onset.bass-flank, 90 ms cooldown), bassNoteAge = s sedan senaste.
 Effekter som "stegar pa basnoter" anvander bassNoteIdx nar bassline ar tydlig och beatIdx annars.
```

### kickEnv

```text
 Kick-/beat-envelope (0..1).
```

### bassBody

```text
 BASGÅNGEN SJÄLV (arenan puls1 2026-11-07): energilagrets baskropp (eBass = analysatorns frame.bassEnergy, i dropläget bassEnergyShort, mätt från pulsens dal, efter E_TOP och uttoning: 0 = basens senaste dal,
 1 = toppen). Med DMX_BASGANG=1 tar de mest spelade effekterna slagets STYRKA härifrån och rutnätet bara VEM som tänds.
```

### trebleEnv

```text
 GLITTER-ENVELOPER (2026-10-10): diskant- (hi-hat/cymbal) och luftanslaget (frame.onset.treble/air) med direkt uppgang och
 ~120 ms avklingning. Rått onset ar en spik per hop (25-50 ms) och gav fladder rakt in i ljuset (wave/chase stod for 145 av 167
 fladder i banken) - effekter som vill ha gnistor pa hi-hats ska lasa dessa.
```

### punch

```text
 BAS-PUNCH: "goa slaget" — spikar 0..1 på en riktig dunk (bas klart över sin
 baslinje), noll annars. Effekten avgör själv hur hårt den ska slå.
```

### dropEnv

```text
 DROP-envelope (0..1): full under drop-fönstret, mjuk fade ut. Effekten kan
 förstärka på drop; motorn lyfter INTE längre uniformt.
```

### band

```text
 Lampans frekvensband (bas/mellan/diskant/kick/low) 0..1.
```

### gravLevel

```text
 Gravitations-VU: nivå som ljudet knuffar upp och som faller med gravitation
 (0..1), + peak-håll som sjunker långsamt. Motorn räknar fysiken.
```

### drum

```text
 Trum-kit onset-envelopes (0..1) per röst: snabb attack på anslaget, snabb
 decay → varje "trumma" punchar och slocknar. kick=sub-transient, snare=mellan-
 onset, hat=diskant-onset, bass=sustained lågfrekvens. Motorn räknar dem.
```

### lamp

```text
 Taktindex + fas (0..1) från BPM-klockan; beatPulse = mjuk puls-envelope.
 FYSISK LAMPA (10-12): lampans riktiga plats i riggen 0..count-1. c.idx är platsen i den växlande ordningen (framåt/bakåt/
 utifrån-in/inifrån-ut, 10-11); effekter som bygger på mitten/kanten (ring, utifrån och in) ska läsa c.lamp.
```

### pos

```text
 LÄGET efter verkliga avstånd (12-25, ur ingången): lampsteg 0..count-1 där jämna avstånd = lampans nummer. pos hör till c.lamp,
 ipos till c.idx (samma växlande ordning). Rörelser som mäter avstånd läser dessa, de som räknar lampor läser lamp och idx.
```

### hog

```text
 Avståndet till närmaste högtalare (0 = närmaste lampan .. 1 = längst bort), och lampans granngrupp (från vänster) av grannar st.
```

### hueIdx

```text
 KULÖRKLOCKAN: står på 0 sedan 12-16 (kulören följer partiet: dirigenten väljer, mixedSector utgår från partiets kulör).
 Förr stegade den var 16:e slag (KULÖR PER FRAS 10-11).
```

### beatHit

```text
 DISKRET flank: true exakt den frame takten går fram (grid-slag när BPM är
 låst, annars den verkliga kicken). En frame lång → bra för hårda kap/gnistor
 och färgbyte, INTE för mjuka accenter (ballistiken dämpar en 1-frames-spik →
 använd beatPulse/kickEnv för det). Fungerar även utan BPM-lås.
```

### wavePhase

```text
 Integrerad vågfas (wave/sweep).
```

### buildUp

```text
 Riser-uppbyggnad 0..1 och den fasförskjutning den ger.
```

### punchFloor

```text
 Tempo-anpassat pulsgolv (djupt vid långsamt tempo).
```

### chasePos

```text
 Chase-huvudets lampindex.
```

### dropFired

```text
 drops-läget: per-lampa tändtid (performance.now-skala) + färgton.
```

### now

```text
 performance.now() för denna frame (drops-decay).
```

### mixedSector

```text
 Gyllene-snitt-färg i aktiv palett (0–5).
```

### mclk

```text
 Musik-klocka: stega på taktslag när takt finns, annars på tid.
```

### heartPulse

```text
 EFFEKT-EGEN HJARTPULS (2026-09-27, agaren: "effekter far garna ha egen heart-beat" nu nar den globala ar av).
 heartPulse 0..1 = hjartats lub-dub-kurva pa EFFEKT-klockan (1 pa slaget; halveras med DMX_HALVE_SHOW), utan
 taktlas den verkliga kick-envelopen. heart(djup) = 1 - djup + djup*heartPulse: multiplicera ljuset med den.
 Lugna svep ~0,15-0,2, fart ~0,3, full ~0,35. Trumdrivna effekter (drumkit/backbeat/duel) behover den inte.
```

### hsv

```text
 HSV→RGB (sektor-snäppt för rena PAR-färger).
```

### shaped

```text
 Dynamik-formad kurva (golv + gamma på den ljud-drivna delen).
```

## Toppnivå

### EffectDef

```text
 En effekt: logik + metadata, allt på ett ställe.
```

## EffectDef

### key

```text
 Läges-nyckel (matchar Mode-unionen i config.ts).
```

### label

```text
 UI-etikett.
```

### desc

```text
 UI-beskrivning (en mening).
```

### flat

```text
 Statiskt svep utan takt-/kick-rorelse: dirigenten byter det snabbare (DMX_DWELL_FLAT_MS).
```

### modulate

```text
 HEART-BEAT/ENERGI (kontrakt heartbeat/contract.ts): vilka globala modulatorer effekten vill ha. Saknas = { energy: true, pulse: true }.
 energy=false: taket ignoreras (strobe, fyrverkeri, drops, konfetti - de ar sin egen nivan). pulse=false: pulsen ignoreras (statiska
 svep/ambient). Dirigenten far skriva over (tystnad/tillit). Gäller bara med DMX_HEARTBEAT=1. Taggen bor i effektfilen.
```

### fastLight

```text
 SNABBT LJUS (2026-10-10, agaren: "ge effekter mojlighet att aktivt skippa den, da ar det ju uttankt att kora sa"): true = effekten
 hoppar over minsta pa-tiden (output.ts MIN_ON_MS och CH_MIN_ON_MS) - for effekter byggda pa korta blixtar.
```

### own

```text
 EFFEKTEN ÄGER LJUSET (2026-11-13, linjalen; ägaren: "Vill effekten släcka så gäller släck och inte fade" + effekten styr ljuset,
 output är bara golv mot strobe): render ger ANDEL AV LAMPANS LJUS per kanal (0..1). Motorn lägger inget på - ingen normering,
 grundnivå, droplyft/dropfärg, kulörtoning, energi, basspridning eller minsta tända nivå - bara ingångsgränsen, uttoningen
 (kedjan/heartbeat.ts), strobegolvet och kalibreringen. Exakt 0/0/0 = lampan släcks direkt (högst 3 ggr/s per lampa).
```

### toggle

```text
 TOGGLAR lampor: diskreta grupper/steg som slar om per slag (inre/yttre, varannan, lopare, studs...). Dirigenten valjer bara
 bland dessa nar analysatorn ser en tydlig basgang (profile.bassline, effects.ts CLEAR_BASS). Taggen bor i effektfilen.
```

### tier

```text
 Smart-lägets energitier.
```

### section

```text
 SEKTIONSTAGG (2026-09-21): dirigenten foredrar effekter taggade med aktuell sektion (DMX_SECTION_SWITCH) - 'build' = stegring,
 'break' = andrum, 'high' = refrang. Otaggad = som forut.
```

### drives

```text
 Specialroller (hazer/uv/blinder/strobe/laser/co2) som effekten aktivt driver
 när den körs. Motorn skriver till fixture-kanaler med matchande roll; UI:t
 gråar ut effekter vars drives inte har någon kopplad fixture. Tom/utelämnad
 = effekten drar bara PAR/RGB-lamporna.
```

### exact

```text
 EXAKTA specialkanaler (2026-09-23): roller dar effektens `c.want` ar HELA vardet - motorn lagger inte sitt golv ovanpa
 (uv: 180 x master, blinder: kick, strobe: 210 i strobe-laget). Kravs for en effekt som vill ha kanalen AV mellan slagen
 (uvpuls: UV bara pa slaget). Rollen maste anda sta i drives.
```

### render

```text
 Rendera EN lampa → [r,g,b] i 0..1.
```

