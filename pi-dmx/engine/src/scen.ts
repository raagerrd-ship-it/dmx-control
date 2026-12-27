/**
 * SCEN: ett annat program (film, spel) sätter färg per lampa över nätet. När det tystnar tonar lamporna tillbaka till musiken.
 *
 * PLATSEN I KEDJAN: mellan EFFEKT och HEARTBEAT (skal.ts), i samma fack som stunden (DmxLjus.mw/stund). Scenen följer alltså inte
 * energin eller släckgränsen (den lyser i tystnad), men går genom allt efteråt: heartbeats uttoning och minsta på-tid, och outputs
 * lampkarta, golv mot strobe och kalibrering. Utan scen rörs ljuset inte.
 *
 * PROTOKOLL: ett UDP-paket med JSON till port 5180. Svar: {"ok":true,"lampor":8} eller {"ok":false,"fel":"..."}.
 *   {"lampor":[[r,g,b],...],"ton":400,"hall":5000,"klipp":false,"rok":true}
 *   lampor  färg 0..1 per plats i riggen, vänster till höger (utelämnade platser = släckta). Ingen lista = färgerna ligger kvar
 *   ton     övertoning i ms (standard 400). Nedåt gäller dessutom heartbeats uttoning
 *   hall    ms tills musiken tar över om inget nytt paket kommer (standard 5000, högst 60000)
 *   klipp   sant = de släckta lamporna slocknar direkt utan uttoning (strömavbrott)
 *   rok     en puff, samma väg som knappen Rök nu: maskinens gränser gäller
 *   {"slapp":true} = tillbaka till musiken nu
 */
import { createSocket, type Socket } from "node:dgram";
import type { EngineConfig } from "./config.js";
import type { DmxLjus } from "./effects.js";

const PORT = 5180, MAX = 64, TON_MS = 400, HALL_MS = 5000, HALL_MAX_MS = 60000, SLAPP_MS = 1000;
interface Paket { lampor?: unknown; ton?: unknown; hall?: unknown; klipp?: unknown; rok?: unknown; slapp?: unknown }

export class Scen {
  private fran = new Float64Array(MAX * 3); private till = new Float64Array(MAX * 3); private nu = new Float64Array(MAX * 3);
  private wFran = 0.5; private wTill = 0.5; private w = 0.5;   // scenens andel av ljuset (0,5 = flyttal från start)
  private start = 0.5; private ton = 0.5; private slut = 0.5;
  private aktiv = false; private klipp = false; private sock: Socket | null = null;

  constructor(private readonly cfg: EngineConfig) { this.w = 0; }

  lyssna(port = PORT): void {
    const s = this.sock = createSocket("udp4");
    s.on("error", (e) => { console.error("[scen]", e.message); this.stang(); });   // porten upptagen: riggen kör vidare utan scen
    s.on("message", (raw, fran) => {
      let svar: object;
      try { this.ta(JSON.parse(raw.toString()) as Paket); svar = { ok: true, lampor: this.cfg.fixtures.length }; } catch (e) { svar = { ok: false, fel: (e as Error).message }; }
      s.send(JSON.stringify(svar), fran.port, fran.address);
    });
    s.bind(port);
  }
  stang(): void { this.sock?.close(); this.sock = null; }

  /** Ett paket. Kastar vid felaktig form, innan något ändrats. */
  ta(m: Paket, now = performance.now()): void {
    if (!m || typeof m !== "object") throw new Error("paketet ska vara ett objekt");
    const L = m.lampor;
    if (L !== undefined && !(Array.isArray(L) && L.length <= MAX && L.every((f) => Array.isArray(f) && f.length === 3 && f.every(Number.isFinite)))) throw new Error("lampor ska vara en lista med [r,g,b]");
    if (m.slapp === true) { this.slapp(now); return; }
    if (m.rok === true) this.cfg.fogTrigger = true;
    if (L) {
      const nya = !this.aktiv || this.w === 0;   // från musiken: färgen gäller direkt, bara andelen tonas
      this.mal(now, 1, tal(m.ton, TON_MS));
      for (let i = 0; i < MAX * 3; i++) {
        const v = (L[(i / 3) | 0] as number[] | undefined)?.[i % 3] ?? 0;
        this.till[i] = Math.max(0, Math.min(1, v)); if (nya) this.fran[i] = this.till[i];
      }
      this.klipp = m.klipp === true; this.aktiv = true;
    }
    if (this.aktiv) this.slut = now + Math.min(HALL_MAX_MS, tal(m.hall, HALL_MS));
  }

  /** Nytt mål för andelen; övertoningen börjar där den är nu. */
  private mal(now: number, w: number, ton: number): void {
    if (this.aktiv) this.stega(now);
    this.fran.set(this.nu); this.till.set(this.nu); this.wFran = this.w; this.wTill = w; this.start = now; this.ton = ton;
  }
  private slapp(now: number): void { if (this.aktiv) { this.mal(now, 0, SLAPP_MS); this.klipp = false; this.slut = Infinity; } }
  private stega(now: number): void {
    const x = this.ton > 0 ? Math.min(1, Math.max(0, (now - this.start) / this.ton)) : 1, u = x * x * (3 - 2 * x);   // mjuk början och slut
    for (let i = 0; i < MAX * 3; i++) this.nu[i] = this.fran[i] + (this.till[i] - this.fran[i]) * u;
    this.w = this.wFran + (this.wTill - this.wFran) * u;
    if (x === 1 && this.wTill === 0) this.aktiv = false;
  }

  /** En ruta: lägg scenen över effektens ljus. */
  lagg(ljus: DmxLjus): void {
    if (!this.aktiv || ljus.lage !== 0) return;   // blackout och testlägen vinner
    if (ljus.nu > this.slut) this.slapp(ljus.nu);
    this.stega(ljus.nu);
    const a = this.w; if (a <= 0) return;
    const m = ljus.mw * (1 - a), w = m + a, st = ljus.stund, n = Math.min(MAX, ljus.n);   // en pågående stund ligger kvar under scenen
    for (let i = 0; i < n * 3; i++) st[i] = (st[i] * m + this.nu[i] * a) / w;
    ljus.mw = w; ljus.drop *= 1 - a; ljus.snabb = false;
    for (let i = 0; i < n; i++) {
      const o = i * 3, slackt = this.klipp && this.till[o] + this.till[o + 1] + this.till[o + 2] === 0;
      if (slackt) { const c = ljus.rgb[i]; c[0] = 0; c[1] = 0; c[2] = 0; }
      ljus.svart[i] = slackt ? 1 : 0;
    }
  }
}

const tal = (v: unknown, std: number): number => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : std);
