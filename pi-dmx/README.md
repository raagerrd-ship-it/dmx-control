# pi-dmx — Dedicated audio→DMX controller (Pi Zero 2 W)

*🇬🇧 English · 🇸🇪 [Svenska](README.sv.md)*

Standalone lighting controller. Runs on its own Pi Zero 2 W with nothing else
installed. Reads line-in audio from a mixer via the **Codec Zero HAT**,
analyses kicks/drops/energy, and drives DMX-512 out through a **Whadda
WPM432** module on the PL011 UART. A small web server exposes a mobile UI
for live control.

No cloud, no DAW, no operator. Plug line-out into it, and the lights play
the song.

## Highlights

- **Light that lands on the beat.** A beat clock predicts the next beat, and the patterns fire a set
  lead ahead of it (70 ms on the reference rig). That cancels the delay through the sound card, the
  wireless DMX link and the lamps, so the light hits with the kick instead of after it.
- **It follows the form of the song.** The analyser tells verse from chorus and build-up from drop,
  hears song changes and silence, and a conductor picks among 83 effects to match. Drops are few but
  certain, and the palette changes with the song.
- **Brightness breathes with the bass.** Every effect shapes its light at full strength. An energy
  layer after the effect (the *heartbeat*) then lays the song's energy on top, per lamp: up at once,
  down with a set fade time.
- **Every lamp is calibrated.** Ignition point, curve and ceiling per lamp, so all lamps match and
  fade out smoothly. Effects never know which lamp they drive. Two sliders, **Floor** and **Ceiling**,
  set the dynamics for the evening.
- **One button per part of the evening.** Pre-party, Dinner, Speech and Party set the ceiling to 60,
  50, 25 and 100 %. Dinner and Speech also swap the show for still light in chosen colours. First
  dance and Cake are there too.
- **Fog that looks after itself.** A puff on the drop, with a pause between puffs, a heat budget and
  warm-up handling.
- **Sub-frame realtime on a $15 Pi.** A dedicated C sidecar owns the UART on an *isolated CPU core*
  (`isolcpus=3`) at `SCHED_FIFO` with `mlockall()`, so DMX break-timing never jitters while Node
  analyses the sound on the other cores. The heavy, slow analysis runs in its own worker thread.
- **Built to be extended.** The engine is a chain of seven blocks with one job each. Write your own
  effect in one file, or swap the input or the output: **[Build your own »](docs/EXTENDING.md)**
- **Built for rental.** Crash-safe atomic config writes, an owner-only `/setup` page hidden from
  renters, a health watchdog that restarts a hung pipeline, and self-healing audio capture that
  recovers from a jostled connector in about a second.

## Architecture

```
Mixer (Line/Phones out, 3.5mm TRS stereo)
    │
    ├─► Codec Zero HAT (I²S, 48 kHz, line-in via AUX 3.5mm)
    │       │  card 0 — snd_rpi_wsp
    │       ▼
    │   ┌────────────────────────────────────────┐
    │   │  audio-dmx-engine  (Node/TS)           │
    │   │  • ALSA capture (arecord hw:0,0)       │
    │   │  • FFT + kick/drop/onset detection     │◄─── mobile PWA
    │   │  • effect engine → 512 DMX channels    │     (Fastify + WS)
    │   │  • Unix STREAM  → dmx-helper           │
    │   └───────────────┬────────────────────────┘
    │                   │  /run/dmx.sock
    │                   ▼
    │   ┌────────────────────────────────────────┐
    │   │  dmx-helper  (C, SCHED_FIFO)           │
    │   │  • PL011 250k 8N2 + TIOCSBRK/TIOCCBRK  │
    │   │  • 40 Hz refresh, trigger-driven pushes│
    │   └───────────────┬────────────────────────┘
    │                   ▼
    │             GPIO14 (TXD0) → WPM432 RX/DI
    │                              │
    │                          WPM432 → integrated XLR → fixtures
```

Two processes, one job each. C owns the microsecond timing, Node owns the
audio/effect/UI logic.

### Inside the engine: the chain

```
                       ┌─> SLOW ───> CONDUCTOR ─┐
INPUT ──> ANALYSER ────┤       ┆                ▼
                       └─> FAST ───────────> EFFECT ──> HEARTBEAT ──> OUTPUT
└───────────────────────────── MOTOR (the frame) ─────────────────────────────┘
```

| Block | Its one job |
|---|---|
| **Input** | Take in the sound, raw |
| **Analyser** | Tell everything about the song (375 times per second) |
| **Conductor** | Choose which effect plays |
| **Effect** | Shape the light at full strength |
| **Heartbeat** | Lay the song's energy on top |
| **Output** | Adapt to what the lamps and the fog machine can do, and send |
| **Motor** | Run the blocks in order. Computes nothing |

The blocks never call each other. The motor hands each block its information and carries the answer
to the next one, which is why one block can be replaced without touching the rest. The same analyser
and motor files also run the sister project
[lotus-light-link](https://github.com/raagerrd-ship-it/lotus-light-link) (a microphone in, one
Bluetooth LED strip out). The rules for each block are in [ARCHITECTURE.md](ARCHITECTURE.md),
and the guide to writing your own blocks is in [docs/EXTENDING.md](docs/EXTENDING.md).

## Hardware and parts list

**The controller box.** Three main parts, about $50 together. Prices are approximate (late 2026) and
vary by retailer and country.

| Part | Notes | About |
|---|---|---|
| Raspberry Pi Zero 2 W | 512 MB, quad Cortex-A53 | $15 |
| **Raspberry Pi Codec Zero** | Sound card HAT. Line-in on the 3.5 mm AUX input. Card 0 (`snd_rpi_wsp`) | $20 |
| **Whadda WPM432** DMX-512 module | Contains the RS-485 driver and a 3-pin XLR female. No extra breakout needed | €15 |
| microSD card, 16 GB or more | Raspberry Pi OS Lite (64-bit) | |
| 5 V / 3 A micro-USB power supply | Powers the Pi, the sound card and the DMX module | |
| 3.5 mm TRS cable | Mixer line or monitor out → Codec Zero AUX-IN | |
| 3× jumper wires | Pi ↔ WPM432 (5V / GND / TX) | |
| 120 Ω resistor | DMX line termination across pins 2/3 at the last fixture | |

The Codec Zero has a built-in push-button (SW1), so a mode button needs no extra wiring.

**The reference rig.** This is what the software is developed and tuned on. Any DMX fixture with
red, green and blue channels works, and each lamp is calibrated in `/setup`.

| Part | Notes |
|---|---|
| 8× U`King LED PAR, 36 LED RGB | 7 DMX channels each: R, G, B, dimmer, strobe, macro, speed. Addresses 1 to 56 |
| 2.4 GHz wireless DMX, one transmitter and receivers | Adds some delay, not measured here. Mount it high, with free sight over the crowd |
| Ibiza LSM1500PRO fog machine | One DMX channel. Optional. Check the venue's fire alarm first |
| A mixer with a spare line or monitor output | The box listens to the line feed, not to the room |

### WPM432 wiring (TX-only, no RDM)

The WPM432 already contains the RS-485 driver and an XLR jack, so no MAX485
breakout and no external XLR wiring is needed.

```
Pi 5V   (pin 2 or 4)      ────► WPM432 VCC   (5V)
Pi GND  (pin 6)           ────► WPM432 GND
Pi GPIO14 / TXD0 (pin 8)  ────► WPM432 RX (DI)
```

The WPM432's DE/RE is held for continuous transmit on board, so no direction
GPIO is required. Plug fixtures into the module's XLR out. Terminate the
last fixture in the chain with a 120 Ω resistor across XLR pins 2/3.

Note: the Codec Zero HAT occupies the 40-pin header. Solder or plug the
three WPM432 wires onto the pass-through stacking pins (2, 6, 8) above the
HAT, or use a stacking header.

### Mode button

The Codec Zero HAT has a built-in push-button (SW1) wired to **GPIO27**.
Each press cycles through the effect modes (Smart → drops → party → chase →
… → twin, in registry order). Blackout is intentionally skipped so a button
press never kills the show — you can still select it from the mobile UI.

Requires `gpiod` (`sudo apt install -y gpiod`). To use a different GPIO
(e.g. an external button on GPIO17), edit `modeButton.line` in
`/var/lib/audio-dmx-engine/config.json`, or set `modeButton` to `null` to
disable it entirely.


## Install

Flash Raspberry Pi OS Lite (64-bit) to the SD card, boot, connect the Pi to
Wi-Fi/SSH, then clone this repo and run the one-shot installer:

```bash
git clone <this-repo> ~/pi-dmx-src
sudo bash ~/pi-dmx-src/pi-dmx/install.sh
sudo reboot
```

The script is idempotent — re-run it after pulling code changes and it will
rebuild + restart both services.

What it does:

1. Installs apt deps (`build-essential nodejs npm alsa-utils gpiod`).
2. Edits `/boot/firmware/config.txt` — `enable_uart=1`, `disable-bt`,
   `iqaudio-codec`, `force_turbo=1`.
3. Edits `/boot/firmware/cmdline.txt` — drops the serial console, appends
   `isolcpus=3 nohz_full=3 rcu_nocbs=3` so CPU3 is reserved for `dmx-helper`.
4. Disables `hciuart`, `bluetooth`, `serial-getty@ttyAMA0`.
5. Sets up a permanent **WiFi access point** on `wlan0` via NetworkManager
   — SSID `pi-dmx`, **open by default** (no password), gateway `192.168.4.1`.
   Set a password with `AP_PASS=... AP_SSID=... sudo -E bash install.sh`
   (recommended for a rental rig on a shared site).
6. Installs `/etc/asound.conf` (default capture = `hw:0,0`) and the
   `codec-zero-linein` oneshot for AUX-in routing.
7. Builds + installs `dmx-helper` to `/usr/local/bin/`.
8. Builds + installs the Node engine to `/opt/audio-dmx-engine/`, config
   under `/var/lib/audio-dmx-engine/`.
9. Enables `cpu-performance`, `codec-zero-linein`, `dmx-helper`,
   `audio-dmx-engine`.

After reboot the Pi broadcasts its own network. Join `pi-dmx` from your
phone and open **http://192.168.4.1/**. WiFi/BT chip is on SDIO — fully
independent of the UART, so the AP doesn't touch DMX timing.



Everything runs as **root** on purpose — this Pi is a single-purpose
appliance on an isolated network, so we skip capability juggling
(`setcap`, dialout/audio groups, port-80 binding tricks). If you ever want
to lock it down, change `User=root` in the engine service back to `pi` and
re-add the caps.

### First-boot ALSA calibration

The Codec Zero powers up with the mic pre-amp enabled. Once, after the
first reboot, route AUX-in to the ADC and save the state so the
`codec-zero-linein` service restores it automatically:

```bash
alsamixer -c 0                                       # set AIN1/AIN2 as capture source, Mic Boost = 0
sudo alsactl store -f /etc/alsa/codec-zero-linein.state
sudo systemctl restart codec-zero-linein audio-dmx-engine
```

Verify capture:

```bash
arecord -D hw:0,0 -f S16_LE -r 48000 -c 2 -d 3 /tmp/test.wav && aplay /tmp/test.wav
```



## Verify DMX

```bash
# Send a single channel-1-full frame from the shell
python3 -c "import socket,sys; s=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM); \
    s.connect('/run/dmx.sock'); s.sendall(b'\\xff'+b'\\x00'*511)"

# → Fixture on DMX address 1 should go to full brightness.
```

## Latency budget

| Stage | ms |
|---|---|
| Mixer → Codec Zero ADC | 0.5 |
| I²S DMA (128 samples @ 48k) | 2.7 |
| ALSA period + capture | 2–5 |
| FFT window latency (512 samples ÷ 2) | ~5 |
| Onset + effect pipeline | ~1 |
| Unix socket → sidecar | <0.5 |
| Wait for next DMX slot (trigger-driven push) | 0–5 |
| DMX frame on wire | 23 |
| Fixture reaction | 5–40 |
| **Total** | **~40–80 ms** |

Well under the ~100 ms perceptual threshold for "light follows music".

The table is the reactive path. Patterns that follow the beat do not wait for it: the beat clock
predicts the next beat and fires the pattern a set lead ahead (70 ms on the reference rig), so the
light lands on the beat.

## Fixtures — add or remove lamps

The rig isn't fixed to four PARs. Add, remove, and re-address lamps live from
the **owner setup page** — open the UI with `/setup` in the URL
(`http://192.168.4.1/setup`) and use the **Fixtures** card. The page asks for the owner's PIN, which lasts 12
hours per phone. Set it on the Pi with `sudo /opt/node24/bin/node /opt/audio-dmx-engine/dist/pin.js <4 to 8 digits>`:

| Control | What it does |
|---|---|
| **+ Lägg till lampa** | Append a new fixture |
| **×** on a row | Remove that fixture |
| Tap a row | Edit its name, **DMX start address**, and type (RGB / RGBW / dimmer / custom channel roles) |
| **Auto-adressera** | Re-pack every fixture into back-to-back addresses with no gaps |
| **Identifiera** | Flash each lamp in turn at full white so you can match a row to the physical PAR in the room |
| **Spara ändringar** | Commit — writes atomically to `config.json` (temp + rename + `.bak`) so a crash mid-save can't corrupt it |

Addresses are validated as you edit (overlaps and out-of-range are flagged and
block saving). The engine only sends up to the highest channel any fixture
uses, so fewer lamps also means a shorter DMX frame and a faster refresh.

You can also edit the `fixtures` array in
`/var/lib/audio-dmx-engine/config.json` directly and restart the service.

### Effects scale to the fixture count automatically

Effects never hard-code "4 lamps." Each one renders per lamp from its index and the live count
(`c.idx`, `c.count`), so the same effect spreads across however many fixtures you have:

- **Spatial** effects (wave, chase, bounce, tide) use `idx`/`count` to place a moving head, wrap a
  wave, or wash across the whole line.
- **Group** effects (twin, gallop, duel) read `c.group`, which alternates between odd/even and
  inner/outer, so two halves of the rig answer each other.
- **Spectrum** (eq) maps lamps to bands and repeats the bands across as many lamps as there are.

The reference rig has eight PARs. Add or remove one and the waves get longer or shorter and the groups
wider or narrower, with no code change.

## Effect architecture

Every effect lives in its own file under `engine/src/effects/` and exports an `EffectDef`: the logic
and the metadata in one place. It returns the colour of **one** lamp as `[r, g, b]`, each 0..1.

```ts
// effects/metronome.ts
export const metronome: EffectDef = {
  key: "metronome", label: "Metronome", tier: "fart", section: ["low", "high"],
  desc: "One lamp per beat walks down the rig; the kick lifts the rest.",
  render(c) {
    const step = c.hasBeat ? c.beatIdx : c.mclk(1, 0.5);
    const lit = ((step % c.count) + c.count) % c.count === c.idx;
    const hue = c.mixedSector(Math.floor(c.hueIdx / 16)) / 6;
    return hsv(hue, 1, lit ? 0.25 + 0.75 * c.beatPulse : 0.05 + 0.25 * c.drum.kick);
  },
};
```

`c` is the `EffectContext` the engine builds once per frame: the beat clock, drum envelopes, the
section of the song, build-up and drop, palette helpers and the analyser's full frame.

**The lamp contract:** an effect only decides how much each channel should shine, 0 to 100 %. It
knows nothing about the lamp (curve, ignition point, ceiling), it never measures the sound itself, and
it never dims itself with the music's level. The heartbeat block does that after it.

**Adding an effect** is one file, one line in `effects/registry.ts` and one name in the `Mode` union
in `config.ts`. The mode list, the conductor's pools, the validation and the web UI are all derived
from the registry. The full walk-through, with every field and tag, is in
**[docs/EXTENDING.md](docs/EXTENDING.md)**, together with how to write your own input and output.

## How the show is decided

In `Smart` mode the rig behaves like a lighting operator who knows the song:

- **The analyser** listens 375 times per second. It gives level, bass and kick, tempo and a beat
  clock with a measure of how far the tempo can be trusted, the section of the song (intro, low,
  build, high, break), drops and mini-drops, build-ups, song changes and silence. Its heavy parts run
  in a worker thread, and each part is documented in `engine/docs/analysator/`.
- **The conductor** chooses the effect. Every condition is a *key* with its own hold time, and a
  choice needs all the keys on its ring. Effects are tagged with the energy level and the sections
  they suit, so a chorus gets a chorus look and a break gets room to breathe.
- **Drops** are few but certain: a white hit that holds for 0.7 s, and a puff of fog if the machine is
  ready. A late drop becomes a quick mini-drop instead.
- **The heartbeat** lays the bass energy on the effect's light, beat by beat, measured against the
  ceiling of the current phrase.
- **The evening's modes** (Pre-party, Dinner, Speech, Party, First dance, Cake) sit above it all on
  the web UI and on optional physical buttons.

The physical PARs can't blend hues well, so colour is snapped to pure sectors and the smoothness lives
in brightness instead.

## Layout

```
pi-dmx/
├── README.md                  ← this file
├── ARCHITECTURE.md            ← the rules for each block
├── docs/EXTENDING.md          ← build your own effect, input or output
├── dmx-helper/                ← C sidecar (owns UART timing)
└── engine/                    ← Node/TS engine
    ├── src/
    │   ├── audio.ts            ← input: ALSA capture
    │   ├── analyser*.ts        ← the analyser, one file per part
    │   ├── split.ts, slowWorker.ts ← the slow analysis in a worker thread
    │   ├── kedjan/             ← the chain
    │   │   ├── motor.ts        ← runs the blocks in order (shared with lotus-light-link)
    │   │   ├── input.ts, dmxDirigent.ts, heartbeat.ts, output.ts
    │   ├── effects.ts          ← the effect block (builds the context, calls the effects)
    │   ├── effects/            ← one file per effect + registry
    │   ├── moment.ts           ← the evening's modes
    │   ├── dmx.ts              ← sender to the C sidecar
    │   ├── server.ts, webb*.ts ← Fastify UI + WebSocket
    │   └── index.ts            ← connects the parts (startconfig, ingang, ramloop, knappar)
    ├── docs/analysator/        ← the analyser explained part by part
    ├── tools/                  ← offline benches: run a recording through the chain
    ├── public/                 ← mobile PWA (renter view + /setup)
    └── systemd/                ← services + health watchdog
```

## License & commercial use

Free for **noncommercial use** — personal, hobby, tinkering, research,
education — under the [PolyForm Noncommercial License 1.0.0](../LICENSE.md).
Read it, run it in your own barn, learn from the architecture.

**Commercial use** — renting the rig out, reselling it, or building a paid
product or service on it — is **not** granted by that license. For a commercial
license, get in touch first: **raager.rd@gmail.com**.
