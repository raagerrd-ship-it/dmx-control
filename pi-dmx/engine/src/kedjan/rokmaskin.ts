/** RÖKMASKINEN: vad maskinen klarar. Beslutet om när det ska röka ligger i rok.ts, rökkanalen skrivs av output.ts. */
import type { EngineConfig } from "../config.js";
import { fixtureRoles } from "../config.js";
import { isLogOn } from "../quiet.js";
import { KNIPPOR, MASKIN, SPARR, RK, rokNamn } from "../rok.js";

/** Rökmaskinens tillstånd, för UI:t. */
export interface FogStatus {
  /** heating = uppvärmningsklockan går, ready = redo, spraying = puff pågår. */
  state: "heating" | "ready" | "spraying";
  warmLeftMs: number;   // kvar av uppvärmningen (0 när klar)
  heat: number;         // termisk budget som är förbrukad, 0..1
  sprayMs: number;      // ackumulerad röktid sedan service
  bursts: number;       // antal puffar sedan service
  /** Namnet på en armatur vars kanaler rök-adressen krockar med, annars null. */
  conflict: string | null;
}

/** Maskinens tidsgränser och värmeskydd. */
// HUNGER-PAUSEN: minidrop/refräng får röka först när maskinen stått still 5 min (ägaren i ladan 10-04: "har rökmaskinen inte kört på kanske
// 5 min, gör det enklare att köra en puff"), räknat tidigast från motorstart
const HUNGER_MS = 300000;
const VARME_MAX = 45000;    // VARMEBUDGET: databladet säger 40–50 s sprutning i sträck
const VARME_ATER = 0.15;    // vila dränerar 15 % av realtid

/** RÖKMASKINENS GRÄNSER (ritningen steg 6, ägaren 11-30: "samma för röken i output, så är det ju bara kalibrering, tex tidsgränser mm").
 *  Beslutet (rok.ts) lämnar vilka knippor som vill röka den här rutan (vill) och vilka vars anledning finns (nara: bara spärrar
 *  saknas). Maskinen håller sina egna nycklar: HUNGER (5 min sedan förra puffen), PAUS (cooldownMs), LEDIG (ingen puff pågår),
 *  VARMEBUDGET (puffen ryms i värmekontot). Den första önskade knippan vars maskinnycklar hålls startar en puff (burstMs lång,
 *  nödstopp vid VARME_MAX). Uppvärmningen är ingen nyckel: bara klockan för UI:t (warmStartMs). */
export class RokMaskin {
  /** Rutans klocka och steg (ms) via fält, inte argument (decimaltal som argument packas in varje ruta, se calMaster). */
  // now = performance.now(): gränserna får inte flytta sig när väggklockan ställs om (ingen RTC på boxen)
  now = 0.5;
  dt = 0.5;
  vagg = 0.5;                   // väggklockan (Date.now()), bara för fog.warmStartMs som sparas på disk
  private until = 0;            // pågående puff till (ms)
  private last = -1e9;          // senaste puffens start
  private start = performance.now();   // motorstart: hungern räknas tidigast härifrån
  private heat = 0;             // värmekonto (ms)
  private on = false;           // maskinen var påslagen förra rutan
  private nej = -1;             // senast loggade nekande (en loggrad per ändring)

  /** EN RUTA: sant = maskinen sprutar. vill/nara = beslutets knippor (bit i = KNIPPOR[i], rok.ts). */
  step(fog: NonNullable<EngineConfig["fog"]>, vill: number, nara: number): boolean {
    const now = this.now, dt = this.dt;
    if (!fog.enabled) {
      // avstängd: glöm uppvärmningen och släpp pågående puff, annars fastnar rök-kanalen tänd
      if (this.on) {
        this.on = false;
        fog.warmStartMs = 0;
        this.until = 0;
      }
      return false;
    }
    // påslagen: uppvärmningsklockan startar (bara om den saknas, så en omstart ärver den riktiga påslagstiden)
    if (!this.on) { this.on = true; if (!fog.warmStartMs) fog.warmStartMs = this.vagg; }
    const spraying = now < this.until;
    if (spraying) { this.heat += dt; fog.sprayMs = (fog.sprayMs ?? 0) + dt; }   // drifträknare (vätska + värmearbete)
    else this.heat = Math.max(0, this.heat - dt * VARME_ATER);
    if (spraying && this.heat >= VARME_MAX) this.until = 0;   // nödstopp
    // HUNGER ingen puff på 5 min (räknat tidigast från motorstart)
    const held = (now - Math.max(this.last, this.start) > HUNGER_MS ? 1 << RK.HUNGER : 0)
      | (now - this.last > fog.cooldownMs ? 1 << RK.PAUS : 0)                             // PAUS         längre än cooldownMs sedan förra puffen startade
      | (!spraying ? 1 << RK.LEDIG : 0)                                                   // LEDIG        ingen puff pågår
      | (this.heat + fog.burstMs <= VARME_MAX ? 1 << RK.VARMEBUDGET : 0);                 // VARMEBUDGET  puffen ryms i värmekontot
    let door = -1, fall = -1;   // fall = första knippan där bara spärrar saknas
    for (let i = 0; i < KNIPPOR.length && door < 0; i++) {
      const mm = KNIPPOR[i].n & MASKIN & ~held;   // maskinens nycklar som saknas
      if ((vill >> i) & 1 && mm === 0) door = i; else if (fall < 0 && (nara >> i) & 1 && (mm & ~SPARR) === 0) fall = i;
    }
    if (door >= 0) {
      this.until = now + fog.burstMs;
      this.last = now;
      fog.bursts = (fog.bursts ?? 0) + 1;
      if (isLogOn()) console.log(`[rok] knippa ${KNIPPOR[door].namn}: ${rokNamn(KNIPPOR[door].n)}`);
    }
    // Loggens saknade nycklar: beslutets spärr (EJ STUND, den enda spärren i beslutet) när knippan inte var önskad, och maskinens.
    const fn = fall >= 0 ? KNIPPOR[fall].n : 0,
      miss = fall >= 0 ? ((vill >> fall) & 1 ? 0 : fn & ~MASKIN & SPARR) | (fn & MASKIN & ~held) : 0;
    const nej = door < 0 && fall >= 0 ? fall * 2048 + miss : -1;
    if (nej !== this.nej) {
      this.nej = nej;
      if (nej >= 0 && isLogOn()) console.log(`[rok] ${KNIPPOR[fall].namn} föll på ${rokNamn(miss)}`);
    }
    return now < this.until;
  }

  /** BLACKOUT/TESTLÄGE: pågående puff avbryts (den återupptas inte), värmekontot vilar. */
  avbryt(dtMs: number): void { this.until = 0; this.heat = Math.max(0, this.heat - dtMs * VARME_ATER); }

  /** Rökmaskinens tillstånd för UI:t. null = inte ansluten. */
  status(cfg: EngineConfig): FogStatus | null {
    const fog = cfg.fog;
    if (!fog?.enabled) return null;
    const now = Date.now();
    const warmLeftMs = fog.warmStartMs ? Math.max(0, (fog.warmupMs ?? 600000) - (now - fog.warmStartMs)) : 0;
    // ADRESSKROCK. Rök-kanalen skrivs SIST i universumet (efter ballistiken, för
    // att få instant på/av) → den VINNER över en armatur som delar adressen, och
    // lampan slocknar utan förklaring. Vi flyttar den INTE automatiskt: ett tyst
    // adressbyte är värre än problemet, för då stämmer inte DIP-switcharna längre.
    // Vi säger till och låter ägaren välja.
    let conflict: string | null = null;
    for (const fx of cfg.fixtures) {
      const top = fx.address + fixtureRoles(fx).length - 1;
      if (fog.address >= fx.address && fog.address <= top) { conflict = fx.name; break; }
    }
    return {
      conflict,
      state: performance.now() < this.until ? "spraying" : warmLeftMs > 0 ? "heating" : "ready",
      warmLeftMs,
      heat: Math.min(1, this.heat / VARME_MAX),
      sprayMs: fog.sprayMs ?? 0,
      bursts: fog.bursts ?? 0,
    };
  }
}

/** Nollställ drifträknarna efter underhåll (påfylld tank / rengöring). */
export function nollstallDrift(cfg: EngineConfig): void {
  const fog = cfg.fog;
  if (!fog) return;
  fog.sprayMs = 0;
  fog.bursts = 0;
  fog.serviceAtMs = Date.now();
}
