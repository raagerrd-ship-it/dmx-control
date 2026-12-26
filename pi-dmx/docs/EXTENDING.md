# Build your own: effects, input and output

*🇬🇧 English · 🇸🇪 [Svenska](EXTENDING.sv.md)*

pi-dmx is built as a chain of seven blocks. Each block has one job, and the blocks never call each
other: the **motor** runs them in order and carries the answers along. That is what makes it possible
to swap one block without touching the rest.

```
                       ┌─> SLOW ───> CONDUCTOR ─┐
INPUT ──> ANALYSER ────┤       ┆                ▼
                       └─> FAST ───────────> EFFECT ──> HEARTBEAT ──> OUTPUT
└───────────────────────────── MOTOR (the frame) ─────────────────────────────┘
```

| Block | Its one job | File |
|---|---|---|
| **Input** | Take in the sound, raw | `engine/src/audio.ts`, `kedjan/input.ts` |
| **Analyser** | Tell everything about the song: level, bass, kick, tempo, beat clock, section, drop, song change, silence | `engine/src/analyser*.ts` (documented per part in `engine/docs/analysator/`) |
| **Conductor** | Choose which effect plays | `kedjan/dmxDirigent.ts` |
| **Effect** | Shape the light at full strength: pulse, movement, colour | `engine/src/effects/*.ts` |
| **Heartbeat** | Lay the song's energy on top of the effect's light | `kedjan/heartbeat.ts` |
| **Output** | Adapt to what the lamps and the fog machine can do, and send | `kedjan/output.ts`, `dmx.ts` |
| **Motor** | Run the blocks in order. Computes nothing | `kedjan/motor.ts` |

Three rules keep the chain healthy. An effect never measures the sound itself and never keeps its own
clock: it reads what the analyser says. Nothing before the output knows anything about a specific
lamp. And the output never decides how the light should look.

The sister project [lotus-light-link](https://github.com/raagerrd-ship-it/lotus-light-link) runs the
same analyser and the same motor with another input (a microphone) and another output (one Bluetooth
LED strip). It is a working example of everything on this page.

All paths below are relative to `pi-dmx/engine/`. Build with `npm install` and `npm run build`.

---

## 1. Your own effect

This is the common case, and it takes three small edits.

**Step 1: one file.** An effect is a function that returns the colour of **one** lamp as
`[r, g, b]`, each 0..1. The engine calls it once per lamp and frame.

```ts
// src/effects/metronome.ts
import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// One lamp per beat walks down the rig; the kick lifts the others a little.
export const metronome: EffectDef = {
  key: "metronome", label: "Metronome", tier: "fart", section: ["low", "high"],
  desc: "One lamp per beat walks down the rig; the kick lifts the rest.",
  render(c) {
    const step = c.hasBeat ? c.beatIdx : c.mclk(1, 0.5);            // beats when the tempo is locked, else time
    const lit = ((step % c.count) + c.count) % c.count === c.idx;   // which lamp is "the one" right now
    const hue = c.mixedSector(Math.floor(c.hueIdx / 16)) / 6;       // palette colour, changes per phrase
    const v = lit ? 0.25 + 0.75 * c.beatPulse : 0.05 + 0.25 * c.drum.kick;
    return hsv(hue, 1, v);                                          // [r, g, b], each 0..1
  },
};
```

**Step 2: one line in the registry.** In `src/effects/registry.ts`, import it and add it to the
`EFFECTS` list.

**Step 3: one name in the type.** In `src/config.ts`, add `"metronome"` to the `Mode` union.

That is all. The mode list, the web UI and the conductor's pools are derived from the registry.

**Try it without a rig.** Any 48 kHz, 16-bit mono WAV works:

```bash
npm run build
DUMP_MODE=metronome node tools/dmxDump.mjs "$PWD/dist" song.wav 60
```

It runs the whole chain over the file and prints a checksum and a light sum per lamp. On the rig,
pick the effect by name in the web UI to lock it.

### What an effect can read (`c`, see `src/effects/types.ts`)

| Field | What it is |
|---|---|
| `idx`, `count`, `lamp` | This lamp's place in the current running order, the number of lamps, and its real place in the rig |
| `hasBeat`, `beatIdx`, `beatFrac`, `beatPulse`, `beatHit` | The beat clock: locked or not, beat number, position in the beat 0..1, a soft pulse, and the one-frame edge |
| `drum.kick`, `drum.snare`, `drum.hat`, `drum.bass` | Envelopes 0..1 per drum voice |
| `bassBody`, `kickEnv`, `trebleEnv`, `punch` | The bass body, kick envelope, hi-hat sparkle and the "good hit" |
| `section`, `sectionEntry`, `sectionBars`, `buildUp`, `dropEnv` | Where in the song we are: intro, low, build, high or break, and build-up and drop |
| `hueIdx`, `mixedSector(n)`, `hsv(h, s, v)` | Colour: a counter that steps per phrase, the active palette, and the colour helper |
| `mclk(beats, seconds)` | A music clock: steps on beats when there is a tempo, otherwise on time |
| `frame` | The analyser's full frame, if you need something not listed here |

### Tags that tell the rest of the chain how to treat it

| Tag | Meaning |
|---|---|
| `tier: "lugn" \| "fart" \| "full"` | Calm, moving or full. The conductor picks from the tier that matches the song's energy |
| `section: [...]` | Sections where the effect fits best (`intro`, `low`, `build`, `high`, `break`) |
| `modulate: { energy, pulse }` | `energy: false` = the heartbeat leaves this effect alone (strobes, fireworks) |
| `own: true` | The effect owns the light: what it returns is the share of the lamp's light, nothing is added |
| `fastLight: true` | Built on short flashes: skip the minimum on-time |
| `toggle: true` | Switches discrete groups per beat. Only chosen when the bass line is clear |
| `drives: [...]` and `c.want` | Ask for special channels: `c.want.fog = true`, `c.want.uv = 0.8`, strobe, blinder, laser, CO₂. The engine may refuse fog (heat budget and pause) |

### Three things an effect must not do

- **Not know the lamp.** Return 0..1. Gamma, ignition point, ceiling and floor belong to the output.
- **Not hard-code the number of lamps.** Use `c.idx` and `c.count`, so it works on 1, 4 or 8 lamps.
- **Not dim itself with the music's level.** Shape the light at full strength. The heartbeat lays the
  song's energy on top, so an effect that also follows the level gets dimmed twice.

---

## 2. Your own input

**Another sound card needs no code.** Set `audio.device` (for example `"hw:1,0"`), `audio.rate` and
`audio.channels` in `/var/lib/audio-dmx-engine/config.json`. `audioChannel` chooses left, right, mix
or auto.

**Another source needs one small class.** The analyser wants one thing: mono `Float32Array` samples in
−1..1, at `cfg.audio.rate` (48000), in chunks of exactly `cfg.fft.hop` samples (128, which gives
375 analyses per second). `src/audio.ts` does this for ALSA. Anything that emits the same `chunk`
event can replace it in `src/index.ts`:

```ts
// src/stdinCapture.ts: raw 16-bit little-endian mono PCM on stdin, for example from ffmpeg or a network stream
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

In `index.ts` every chunk goes the same way, whatever the source:

```ts
capture.on("chunk", (samples: Float32Array) => {
  const frame = hopp.analys(samples);   // the shared analyser
  ram.ljud(frame);                      // the render loop (ramloop.ts) hands it to the motor
  hopp.koppla(frame);                   // song changes and kicks on to the chain
});
```

Rules for an input:

- **Raw.** No gain riding, compression or smoothing. The analyser measures the level against its own
  reference, and a processed signal makes its picture of the song wrong.
- **In real time, in even chunks.** The beat clock runs on wall time. For files, drive a virtual clock
  instead, as `tools/dmxDump.mjs` does with `analyser.setVirtualClock(ms)`.
- **Line level beats a microphone.** A line feed is the song. A microphone also hears the room.
- The built-in capture restarts itself and reports `stall`, `rebind`, `safe` and `recovered`. Those
  events are optional for your own source.

---

## 3. Your own output

There are three levels. Use the lowest one that solves your problem.

**Level 1, other lamps: no code.** Open `/setup` in the web UI. Each fixture has a start address, a
role per channel (`r`, `g`, `b`, `w`, `dim`, `strobe`, `hazer`, `uv`, `blinder`, `laser`, `co2`,
`unused`) and a calibration: where the diode ignites, where it is full, its curve and its ceiling.
A new lamp is a new calibration and nothing else. The sliders **Floor** and **Ceiling** remap all lit
lamps inside their calibrated range.

**Level 2, another way to send DMX: one small class.** The output block builds a DMX universe and
hands it to a sender with one method:

```ts
// src/kedjan/output.ts
export interface DmxSandare { send(universe: Uint8Array, slots: number): void }
```

`universe[0]` is DMX channel 1, and `slots` is how many channels are in use. The built-in sender
(`src/dmx.ts`) writes to the C helper that owns the serial port. For Art-Net, USB-DMX or sACN, write
your own and pass it in `src/index.ts`:

```ts
const dmx = new MySender();   // index.ts also calls its isConnected() and close()
```

A sketch for Art-Net with the MIT-licensed [`artnet`](https://github.com/hobbyquaker/artnet) package
(not tested on the reference rig):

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
    this.node.set(this.universe, 1, universe.subarray(0, slots));   // channel 1 onward
  }
}
```

Know what you trade: that package sends at most one packet per 25 ms, and a network adds its own
jitter. The built-in path pushes a frame the moment a kick arrives.

**Level 3, something that is not DMX: your own output block.** An LED strip, a Bluetooth lamp or a
screen needs its own block. The contract is one method (`src/kedjan/motor.ts`):

```ts
export interface OutputBlock<I, L> { steg(ljus: L, info: I): void }
```

The motor calls it once per frame with the finished light (`DmxLjus` in `src/effects.ts`):

| Field | What it is |
|---|---|
| `ljus.n` | Number of lamps |
| `ljus.rgb[i]` | Lamp `i` as `[r, g, b]`, 0..1, after the heartbeat |
| `ljus.lage` | 0 = the show, 1 = blackout, 2 = a test mode |
| `ljus.specialty` | Special channels 0..1: hazer, uv, blinder, strobe, laser, co2 |
| `ljus.rokVill` | The decision to puff fog. The machine's limits are the output's job |

Wire it up the way `src/kedjan/skal.ts` does. `byggMotor` there is typed for the DMX output, so copy
its ten lines and put your own block last:

```ts
const motor = new Motor(input, new DmxDirigent(cfg), effectBlock, new DmxHeartbeat(cfg), myOutput);
```

`index.ts` also asks the DMX output for the fog machine's status for the web UI
(`getFogStatus`, `resetFogService`). Keep those two or remove the calls.

What belongs in an output, and only there: the lamp's curve and limits, the minimum time a diode
needs, the fog machine's longest puff, pause and warm-up, and the sending. If you find yourself
choosing colours or timing in the output, it belongs in an effect.

---

## Where to look next

| Question | File |
|---|---|
| What exactly does the analyser tell? | `src/analyser.ts` (`interface Frame`) and `docs/analysator/` |
| How does the conductor choose? | `src/kedjan/dmxDirigent.ts` (when to switch), `dmxLookVal.ts` (which look), `dmxDropRegi.ts` (drops) |
| How is the energy laid on? | `src/kedjan/heartbeat.ts` |
| The rules for each block | [`ARCHITECTURE.md`](../ARCHITECTURE.md) |
| Run a recording through the chain | `tools/dmxDump.mjs`, `tools/konsertReplay.mjs` |
| Draw the sound against the light | `tools/visa.py` |
