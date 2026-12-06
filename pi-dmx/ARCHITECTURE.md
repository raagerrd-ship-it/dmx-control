# The chain and its rules

*🇬🇧 English · 🇸🇪 [Svenska](ARKITEKTUR.md) (the original; if the two ever disagree, the Swedish file decides)*

*These rules apply to both systems that share this engine: **pi-dmx** (this repository: line-in audio
to eight DMX lamps and a fog machine) and **lotus**
([lotus-light-link](https://github.com/raagerrd-ship-it/lotus-light-link): a microphone to one
Bluetooth LED strip). Written 2026-11-30 from the owner's drawing.*

## The seven rules

1. **Input** takes in the song, raw.
2. **The analyser** tells about the song.
3. **The conductor** chooses the effect.
4. **The effect** shapes the light.
5. **Heartbeat** dims it, if the effect wants that.
6. **Output** only adapts to what the lamps and the fog machine can do.
7. **The motor** runs the parts in order.

## The drawing

```
                       ┌─> SLOW ───> CONDUCTOR ─┐
INPUT ──> BASE ANALYSIS┤       ┆                ▼
                       └─> FAST ───────────> EFFECT ──> HEARTBEAT ──> OUTPUT
                                                 └──── the no-path ────┘
└─────────────────────────────── MOTOR (the frame) ───────────────────────────────┘
```

- The dotted line: the effect may read the slow information directly, not only the conductor's choice.
- **The motor** alone controls the order. The blocks never call each other. They receive information,
  leave an answer, and the motor carries it on.
- Two rates. At the rate of the sound (every hop) the motor runs the base analysis and the fast path.
  The slow path computes in its own thread, and the motor takes its latest answer without waiting.
  At the rate of the lamps the motor runs conductor → effect → heartbeat → output.
- **The no-path:** an effect can say that the heartbeat should not act on it. Its full light then
  passes through untouched.

## What each block may and may not do

| Block | May | May not |
|---|---|---|
| **Input** | Take in the sound raw (microphone or line) and hand it to the analyser | Amplify, smooth or interpret for the sake of the light |
| **Analyser** | Give all information about the song: level against a reference, bass, kick, tempo, clock, the downbeat, trust, section, drop and mini-drop, song boundary, silence, song memory | Shape light. No numbers chosen for how the light looks (fade, span, curves, hold times for the eye). No smoothing of the signal for the sake of the light |
| **Conductor** | Choose an effect from the system's list using key rings (all keys required, a hold time per key), and read the analyser's information | Compute its own song information or read the effect's internal counters |
| **Effect** | Shape the light at full strength: pulse, movement, colour and palette. Leave the song's energy separately to the heartbeat. Say whether the heartbeat should be used (the no-path). Read fast and slow information | Measure the sound itself (raw microphone level, raw spectrum) or keep its own clock beside the analyser's |
| **Heartbeat** | Lay the song's energy (when the song goes up and down) on the effect's full light, after the effect. The energy goes up at once and down no faster than the fall time, which is a setting of the system | Sit before the effect. Do anything when the effect chose the no-path |
| **Output** | Calibration against the hardware: the mapping of the lamps, the limits of the diode (ignition point, flicker, minimum on-time), the limits of the fog machine (longest puff, pause, warm-up), the sending | Light shape, colour choice, section ceilings, ramps, decisions on when to make fog |
| **Motor** | Run the blocks in order, at the right rate, and carry the answers on | Compute anything about the light or the song |

Why the heartbeat sits after the effect, in the owner's words: the effect should run at full, and the
heartbeat then follows the song as its energy rises and falls. The heartbeat is therefore the
**energy layer** in both systems. Each system gives it its own numbers: the feel of a lamp rig and the
feel of an LED strip are not shared, only the logic.

The output holds nothing but the calibration of the lamp: its switch-off limit, its dimming curve and
its colour curve. Two owner controls, floor and ceiling, remap a lit lamp inside its calibrated range.
A lamp that the effect left dark stays dark: what is lit is the effect's business.

## The same files in both systems

| Shared (same file, checksum manifest, deploy guard) | Own per system |
|---|---|
| The analyser (`ANALYSER_SHARED.md5`) | Input (lotus: the microphone via ALSA; pi-dmx: the line input) |
| The motor (`kedjan/motor.ts`) | The list of effects (lotus: one; pi-dmx: 83) |
| The conductor's frame (`kedjan/dirigent.ts`) | Output (lotus: one Bluetooth strip; pi-dmx: DMX lamps and the fog machine) |
| The effect frame (`kedjan/effektram.ts`, the cross-fade between effects) | The calibration of the hardware |
| The pulse core (`kedjan/hjartslag.ts`) | The heartbeat block (`kedjan/heartbeat.ts`) and its numbers |

Differences in how the analyser behaves per system live in one file, `analyserProfile.ts`. The deploy
scripts refuse to deploy when a shared file differs from its manifest, so the two repositories cannot
drift apart unnoticed.

## Principles behind the rules

- **One source per quantity.** One tempo, one clock, one anchor. A consumer gets an offset, never a copy.
- **Keys, not thresholds scattered around.** A condition is a key with its own hold time. A decision
  needs every key on its ring. A new way to reach a decision is a new ring.
- **Replace, do not add.** An improvement replaces the old path. No opt-in flags and no parallel paths.
- **One change at a time, measured against the same baseline.** The difference is always measured and
  reported, also when the change is meant to give the same light.
- **The light should happen where the sound is.** Latency may grow only if the prediction gets better.
  The clock's lead is never raised to hide latency somewhere else.

## Status (2026-12-06)

- **pi-dmx** follows the drawing in code. Its energy layer follows the bass energy with its own
  measurement. The shared pulse core was tried here in December 2026 and taken back out: on an
  eight-lamp rig it flattened the accent between beats, both by measurement and to the owner's eye.
  The core file remains in the tree because it is shared, but pi-dmx does not read it.
- **lotus** follows the drawing. Its single effect leaves full light, and the heartbeat block lays the
  energy on with the shared pulse core. Still outside the drawing there: colour, the TV mode and the
  clap test sit in the output.
