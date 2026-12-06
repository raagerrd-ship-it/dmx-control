# pi-dmx — audio-reactive DMX lighting on a Raspberry Pi Zero 2 W

Turn a $15 Raspberry Pi into a standalone, **audio-reactive DMX-512 lighting
controller**. Feed it line-in audio and it drives your PAR cans, wash lights,
and a fog machine live to the music — no laptop, no song files, no light
operator. It predicts the beat, follows the form of the song (verse, build-up,
drop), and runs a mobile web UI, all on the Pi itself.

> **Hobby project? You're welcome here.** This is free to build and run for any
> **noncommercial** use — see [Highlights & full docs »](pi-dmx/README.md)
> (also in [🇸🇪 svenska](pi-dmx/README.sv.md)).

**Keywords:** Raspberry Pi · Pi Zero 2 W · DMX-512 · audio reactive · music
visualization · sound-to-light · LED PAR · stage lighting · real-time · low
latency · TypeScript · C · SCHED_FIFO · Codec Zero.

## What makes it special

- **Light that lands on the beat** — a beat clock predicts the next beat and
  fires the pattern a set lead ahead, cancelling the delay of the sound card,
  the DMX link and the lamps.
- **A show director, not a VU meter** — the analyser tells verse from chorus
  and build-up from drop, and a conductor picks among 83 effects to match.
  Brightness then breathes with the bass, beat by beat.
- **Every lamp calibrated** — ignition point, curve and ceiling per lamp.
  Effects never know which lamp they drive.
- **Sub-frame realtime on a tiny Pi** — a dedicated C sidecar owns the UART on
  an *isolated CPU core* (`isolcpus=3`, `SCHED_FIFO`, `mlockall()`), so DMX
  timing never jitters.
- **Built to be extended** — the engine is a chain of seven blocks with one job
  each. Write your own effect in one file, or swap the input or the output:
  **[Build your own »](pi-dmx/docs/EXTENDING.md)**
  ([🇸🇪 svenska](pi-dmx/docs/EXTENDING.sv.md)).
- **Built for rental** — one button per part of the evening (Pre-party, Dinner,
  Speech, Party), crash-safe config, an owner-only setup page, a health
  watchdog, and self-healing audio capture.

👉 **Full documentation, parts list, wiring and install:** **[pi-dmx/README.md](pi-dmx/README.md)**

## Repository layout

| Path | What it is |
|---|---|
| [`pi-dmx/`](pi-dmx/) | The lighting system — C DMX sidecar + Node/TypeScript audio & effect engine + mobile web UI. **Start here.** |
| `src/` | Web app (Vite + React + Tailwind). |
| [`AGENTS.md`](AGENTS.md) | Guidance for AI coding agents: how to build, check and extend the engine. |

## License

Free for **noncommercial use** (personal, hobby, research, education) under the
**PolyForm Noncommercial License 1.0.0** — see [LICENSE.md](LICENSE.md).
Commercial use (renting, reselling, paid products) needs a separate license:
**raager.rd@gmail.com**.
