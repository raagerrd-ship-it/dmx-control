# Bygg eget: effekter, input och output

*🇬🇧 [English](EXTENDING.md) · 🇸🇪 Svenska*

pi-dmx är byggt som en kedja av sju block. Varje block har ett jobb, och blocken anropar aldrig
varandra: **motorn** kör dem i ordning och för svaren vidare. Därför går det att byta ett block utan
att röra de andra.

```
                       ┌─> LÅNGSAM ──> DIRIGENT ─┐
INPUT ──> ANALYSATOR ──┤       ┆                 ▼
                       └─> SNABB ───────────> EFFEKT ──> HEARTBEAT ──> OUTPUT
└────────────────────────────── MOTOR (ramen) ──────────────────────────────┘
```

| Block | Dess enda jobb | Fil |
|---|---|---|
| **Input** | Ta in ljudet, rått | `engine/src/audio.ts`, `kedjan/input.ts` |
| **Analysatorn** | Berätta allt om låten: nivå, bas, kick, tempo, taktklocka, sektion, drop, låtbyte, tystnad | `engine/src/analyser*.ts` (beskriven del för del i `engine/docs/analysator/`) |
| **Dirigenten** | Välja vilken effekt som spelar | `kedjan/dmxDirigent.ts` |
| **Effekten** | Forma ljuset på fullt: puls, rörelse, färg | `engine/src/effects/*.ts` |
| **Heartbeat** | Lägga låtens energi ovanpå effektens ljus | `kedjan/heartbeat.ts` |
| **Output** | Anpassa till vad lamporna och rökmaskinen klarar, och skicka | `kedjan/output.ts`, `dmx.ts` |
| **Motorn** | Köra blocken i ordning. Räknar ingenting | `kedjan/motor.ts` |

Tre regler håller kedjan frisk. En effekt mäter aldrig ljudet själv och har aldrig en egen klocka:
den läser det analysatorn säger. Inget före output vet något om en viss lampa. Och output bestämmer
aldrig hur ljuset ska se ut.

Systerprojektet [lotus-light-link](https://github.com/raagerrd-ship-it/lotus-light-link) kör samma
analysator och samma motor med en annan input (en mikrofon) och en annan output (en LED-list över
Bluetooth). Det är ett fungerande exempel på allt på den här sidan.

Alla sökvägar nedan utgår från `pi-dmx/engine/`. Bygg med `npm install` och `npm run build`.

---

## 1. En egen effekt

Det här är det vanliga fallet, och det är tre små ändringar.

**Steg 1: en fil.** En effekt är en funktion som lämnar färgen för **en** lampa som `[r, g, b]`,
vardera 0..1. Motorn anropar den en gång per lampa och ruta.

```ts
// src/effects/metronome.ts
import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// En lampa per slag vandrar genom riggen; kicken lyfter de andra lite.
export const metronome: EffectDef = {
  key: "metronome", label: "Metronom", tier: "fart", section: ["low", "high"],
  desc: "En lampa per slag vandrar genom riggen; kicken lyfter resten.",
  render(c) {
    const step = c.hasBeat ? c.beatIdx : c.mclk(1, 0.5);            // slag när takten är låst, annars tid
    const lit = ((step % c.count) + c.count) % c.count === c.idx;   // vilken lampa som är "den" just nu
    const hue = c.mixedSector(Math.floor(c.hueIdx / 16)) / 6;       // palettens färg, byts per fras
    const v = lit ? 0.25 + 0.75 * c.beatPulse : 0.05 + 0.25 * c.drum.kick;
    return hsv(hue, 1, v);                                          // [r, g, b], vardera 0..1
  },
};
```

**Steg 2: en rad i registret.** I `src/effects/registry.ts`: importera den och lägg den i listan
`EFFECTS`.

**Steg 3: ett namn i typen.** I `src/config.ts`: lägg till `"metronome"` i unionen `Mode`.

Det är allt. Läges-listan, webbsidan och dirigentens urval härleds ur registret.

**Prova utan rigg.** Vilken WAV som helst i 48 kHz, 16 bitar, mono fungerar:

```bash
npm run build
DUMP_MODE=metronome node tools/dmxDump.mjs "$PWD/dist" lat.wav 60
```

Den kör hela kedjan över filen och skriver en kontrollsumma och en ljussumma per lampa. På riggen
väljer du effekten vid namn på webbsidan för att låsa den.

### Det en effekt kan läsa (`c`, se `src/effects/types.ts`)

| Fält | Vad det är |
|---|---|
| `idx`, `count`, `lamp` | Lampans plats i den ordning som gäller nu, antalet lampor, och dess riktiga plats i riggen |
| `hasBeat`, `beatIdx`, `beatFrac`, `beatPulse`, `beatHit` | Taktklockan: låst eller inte, slagets nummer, platsen i slaget 0..1, en mjuk puls, och flanken som är en ruta lång |
| `drum.kick`, `drum.snare`, `drum.hat`, `drum.bass` | Envelope 0..1 per trumröst |
| `bassBody`, `kickEnv`, `trebleEnv`, `punch` | Basens kropp, kickens envelope, hi-hatens glitter och "det goa slaget" |
| `section`, `sectionEntry`, `sectionBars`, `buildUp`, `dropEnv` | Var i låten vi är: intro, low, build, high eller break, samt uppbyggnad och drop |
| `hueIdx`, `mixedSector(n)`, `hsv(h, s, v)` | Färgen: en räknare som stegar per fras, den aktiva paletten, och färghjälpen |
| `mclk(slag, sekunder)` | En musikklocka: stegar på slag när det finns ett tempo, annars på tid |
| `frame` | Analysatorns hela ram, om du behöver något som inte står här |

### Taggar som säger hur resten av kedjan ska behandla den

| Tagg | Betydelse |
|---|---|
| `tier: "lugn" \| "fart" \| "full"` | Dirigenten väljer ur den nivå som passar låtens energi |
| `section: [...]` | Sektioner där effekten passar bäst (`intro`, `low`, `build`, `high`, `break`) |
| `modulate: { energy, pulse }` | `energy: false` = heartbeat låter effekten vara (strobe, fyrverkeri) |
| `own: true` | Effekten äger ljuset: det den lämnar är andelen av lampans ljus, inget läggs på |
| `fastLight: true` | Byggd på korta blixtar: hoppa över minsta på-tiden |
| `toggle: true` | Slår om grupper per slag. Väljs bara när basgången är tydlig |
| `drives: [...]` och `c.want` | Be om specialkanaler: `c.want.fog = true`, `c.want.uv = 0.8`, strobe, blinder, laser, CO₂. Motorn får neka rök (värmebudget och paus) |

### Tre saker en effekt inte får göra

- **Inte känna till lampan.** Lämna 0..1. Gamma, tändpunkt, tak och golv hör till output.
- **Inte hårdkoda antalet lampor.** Använd `c.idx` och `c.count`, så fungerar den på 1, 4 eller 8 lampor.
- **Inte dämpa sig själv med musikens nivå.** Forma ljuset på fullt. Heartbeat lägger låtens energi
  ovanpå, så en effekt som också följer nivån dämpas två gånger.

---

## 2. En egen input

**Ett annat ljudkort kräver ingen kod.** Ställ `audio.device` (till exempel `"hw:1,0"`), `audio.rate`
och `audio.channels` i `/var/lib/audio-dmx-engine/config.json`. `audioChannel` väljer vänster, höger,
mix eller auto.

**En annan källa kräver en liten klass.** Analysatorn vill ha en sak: mono-sampel som `Float32Array`
i −1..1, i takten `cfg.audio.rate` (48000), i bitar om exakt `cfg.fft.hop` sampel (128, vilket ger
375 analyser i sekunden). `src/audio.ts` gör det för ALSA. Allt som skickar samma händelse `chunk`
kan ersätta den i `src/index.ts`:

```ts
// src/stdinCapture.ts: rå 16-bitars little-endian mono-PCM på stdin, till exempel från ffmpeg eller en nätverksström
import { EventEmitter } from "node:events";

export class StdinCapture extends EventEmitter {
  constructor(private readonly hopSamples: number) { super(); }
  start(): void {
    let rest = Buffer.alloc(0);
    const bytes = this.hopSamples * 2;
    process.stdin.on("data", (d: Buffer) => {
      rest = rest.length ? Buffer.concat([rest, d]) : d;
      while (rest.length >= bytes) {
        const out = new Float32Array(this.hopSamples);
        for (let i = 0; i < this.hopSamples; i++) out[i] = rest.readInt16LE(i * 2) / 32768;
        rest = rest.subarray(bytes);
        this.emit("chunk", out);
      }
    });
  }
}
```

I `index.ts` går varje bit samma väg, oavsett källa:

```ts
capture.on("chunk", (samples: Float32Array) => {
  const frame = hopp.analys(samples);   // den delade analysatorn
  ram.ljud(frame);                      // renderloopen (ramloop.ts) lämnar den till motorn
  hopp.koppla(frame);                   // låtbyten och kickar vidare i kedjan
});
```

Regler för en input:

- **Rått.** Ingen nivåreglering, kompression eller utjämning. Analysatorn mäter nivån mot sin egen
  referens, och en bearbetad signal ger den en felaktig bild av låten.
- **I realtid, i jämna bitar.** Taktklockan går på väggklockans tid. För filer kör du en virtuell
  klocka i stället, som `tools/dmxDump.mjs` gör med `analyser.setVirtualClock(ms)`.
- **Linjenivå slår mikrofon.** En linjesignal är låten. En mikrofon hör också rummet.
- Den inbyggda inspelningen startar om sig själv och rapporterar `stall`, `rebind`, `safe` och
  `recovered`. De händelserna är frivilliga för en egen källa.

---

## 3. En egen output

Det finns tre nivåer. Använd den lägsta som löser ditt problem.

**Nivå 1, andra lampor: ingen kod.** Öppna `/setup` på webbsidan. Varje lampa har en startadress, en
roll per kanal (`r`, `g`, `b`, `w`, `dim`, `strobe`, `hazer`, `uv`, `blinder`, `laser`, `co2`,
`unused`) och en kalibrering: var dioden tänder, var den är full, dess kurva och dess tak. En ny lampa
är en ny kalibrering och inget annat. Reglagen **Golv** och **Tak** mappar om alla tända lampor inom
deras kalibrerade område.

**Nivå 2, ett annat sätt att skicka DMX: en liten klass.** Output-blocket bygger ett DMX-universum
och lämnar det till en sändare med en metod:

```ts
// src/kedjan/output.ts
export interface DmxSandare { send(universe: Uint8Array, slots: number): void }
```

`universe[0]` är DMX-kanal 1, och `slots` är hur många kanaler som används. Den inbyggda sändaren
(`src/dmx.ts`) skriver till C-hjälparen som äger serieporten. För Art-Net, USB-DMX eller sACN skriver
du en egen och lämnar in den i `src/index.ts`:

```ts
const dmx = new MinSandare();   // index.ts anropar också dess isConnected() och close()
```

En skiss för Art-Net med paketet [`artnet`](https://github.com/hobbyquaker/artnet) (MIT-licens; inte
provad på referensriggen):

```ts
import Artnet from "artnet";
import type { DmxSandare } from "./kedjan/output.js";

export class ArtnetSandare implements DmxSandare {
  private readonly node: Artnet;
  constructor(host: string, private readonly universe = 0) {
    this.node = new Artnet({ host });
    this.node.on("error", (e: Error) => console.error("[artnet]", e.message));
  }
  send(universe: Uint8Array, slots: number): void {
    this.node.set(this.universe, 1, universe.subarray(0, slots));   // från kanal 1
  }
}
```

Vet vad du byter bort: det paketet skickar högst ett paket per 25 ms, och ett nätverk lägger till sitt
eget darr. Den inbyggda vägen skickar en ram i samma ögonblick som en kick kommer.

**Nivå 3, något som inte är DMX: ett eget output-block.** En LED-list, en Bluetooth-lampa eller en
skärm behöver ett eget block. Kontraktet är en metod (`src/kedjan/motor.ts`):

```ts
export interface OutputBlock<I, L> { steg(ljus: L, info: I): void }
```

Motorn anropar den en gång per ruta med det färdiga ljuset (`DmxLjus` i `src/effects.ts`):

| Fält | Vad det är |
|---|---|
| `ljus.n` | Antal lampor |
| `ljus.rgb[i]` | Lampa `i` som `[r, g, b]`, 0..1, efter heartbeat |
| `ljus.lage` | 0 = showen, 1 = mörkt, 2 = ett testläge |
| `ljus.specialty` | Specialkanaler 0..1: hazer, uv, blinder, strobe, laser, co2 |
| `ljus.rokVill` | Beslutet att puffa rök. Maskinens gränser är outputs sak |

Koppla ihop det som `src/kedjan/skal.ts` gör. `byggMotor` där är typad för DMX-output, så kopiera dess
tio rader och sätt ditt eget block sist:

```ts
const motor = new Motor(input, new DmxDirigent(cfg), effektBlock, new DmxHeartbeat(cfg), minOutput);
```

`index.ts` frågar också DMX-output om rökmaskinens läge till webbsidan (`getFogStatus`,
`resetFogService`). Behåll de två eller ta bort anropen.

Det som hör hemma i en output, och bara där: lampans kurva och gränser, den minsta tid en diod
behöver, rökmaskinens längsta puff, paus och uppvärmning, och sändningen. Märker du att du väljer
färg eller timing i output hör det hemma i en effekt.

---

## Var du tittar sedan

| Fråga | Fil |
|---|---|
| Vad exakt berättar analysatorn? | `src/analyser.ts` (`interface Frame`) och `docs/analysator/` |
| Hur väljer dirigenten? | `src/kedjan/dmxDirigent.ts` (när den byter), `dmxLookVal.ts` (vilken look), `dmxDropRegi.ts` (dropen) |
| Hur läggs energin på? | `src/kedjan/heartbeat.ts` |
| Reglerna för varje block | [`ARKITEKTUR.md`](../ARKITEKTUR.md) |
| Kör en inspelning genom kedjan | `tools/dmxDump.mjs`, `tools/konsertReplay.mjs` |
| Rita ljudet mot ljuset | `tools/visa.py` |
