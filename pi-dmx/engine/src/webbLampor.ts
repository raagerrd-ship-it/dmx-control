/** LAMPLISTAN FRÅN SIDAN ELLER EN FIL: varje enhet kontrolleras och görs om till det motorn läser. */
import type { ChannelRole, FixtureConfig, FixturePreset } from "./config.js";
import { fixtureRoles } from "./config.js";

const VALID_PRESETS: FixturePreset[] = ["rgb", "rgb7", "rgbw", "dimmer", "custom"];
const VALID_ROLES: ChannelRole[] = ["r", "g", "b", "w", "dim", "strobe", "hazer", "uv", "blinder", "laser", "co2", "unused"];

export const MAX_ENHETER = 64;   // effektmotorns, heartbeats och outputs fasta arrayer har 64 platser
/** Validate + normalize a fixtures[] patch. Returns null if any entry is bogus or there are too many. */
export function sanitizeFixtures(input: unknown[]): FixtureConfig[] | null {
  if (input.length > MAX_ENHETER) return null;
  const out: FixtureConfig[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") return null;
    const r = raw as Record<string, unknown>;
    const name = typeof r.name === "string" ? r.name.slice(0, 40) : "Fixture";
    const address = Math.floor(Number(r.address));
    const preset = r.preset as FixturePreset;
    if (!Number.isFinite(address) || address < 1 || address > 512) return null;
    if (!VALID_PRESETS.includes(preset)) return null;

    let roles: ChannelRole[] | undefined;
    if (preset === "custom") {
      if (!Array.isArray(r.roles) || r.roles.length === 0 || r.roles.length > 32) return null;
      roles = [];
      for (const role of r.roles) {
        if (!VALID_ROLES.includes(role as ChannelRole)) return null;
        roles.push(role as ChannelRole);
      }
    }
    const bandsArr = Array.isArray(r.bands)
      ? ([...new Set(r.bands.filter((b) => ["bass", "mid", "treble", "kick", "low"].includes(b as string)))] as NonNullable<FixtureConfig["bands"]>)
      : undefined;
    // Per-lampa ljus-kalibrering: off/on klippta till 0..255. Släpps om båda 0.
    let cal: FixtureConfig["cal"];
    if (r.cal && typeof r.cal === "object") {
      const cr = r.cal as Record<string, unknown>;
      const clampByte = (x: unknown) => Math.max(0, Math.min(255, Math.floor(Number(x)) || 0));
      const off = clampByte(cr.off), on = clampByte(cr.on);
      // Per-färg-trösklar (valfria): bara med om satta (>0).
      const perCol: Record<string, number> = {};
      for (const k of ["onR", "onG", "onB", "onW"] as const) { const v = clampByte(cr[k]); if (v > 0) perCol[k] = v; }
      { const v = clampByte(cr.full); if (v > 0 && v < 255) perCol.full = v; }   // fullpunkt (DIM); 255/0 = standard
      // KALIBRERING PER LAMPA (11-08): ljuskurva (gamma 1..3) och tak (0,5..1); utanför/ej tal = standard (fältet släpps).
      {
        const g = Number(cr.gamma);
        if (cr.gamma !== undefined && cr.gamma !== null && cr.gamma !== "" && Number.isFinite(g) && g >= 1 && g <= 3) perCol.gamma = Math.round(g * 100) / 100;
      }
      {
        const t = Number(cr.top);
        if (cr.top !== undefined && cr.top !== null && cr.top !== "" && Number.isFinite(t) && t >= 0.5 && t <= 1) perCol.top = Math.round(t * 1000) / 1000;
      }
      if (off > 0 || on > 0 || Object.keys(perCol).length) cal = { off, on, ...perCol };
    }
    // LAMPKARTAN (12-19): ställning A eller B och plats 1..16 i ställningen; annat = ingen karta för lampan (listans ordning).
    let plats: FixtureConfig["plats"];
    if (r.plats && typeof r.plats === "object") {
      const pr = r.plats as Record<string, unknown>, p = Math.floor(Number(pr.plats));
      if ((pr.stallning === "A" || pr.stallning === "B") && p >= 1 && p <= 16) plats = { stallning: pr.stallning, plats: p };
    }
    // LÄGET I RUMMET (cm, config.ts lage): tre tal inom 50 m, avrundade till hela cm; annat = inte placerad.
    let lage: FixtureConfig["lage"];
    if (r.lage && typeof r.lage === "object") {
      const l = r.lage as Record<string, unknown>;
      if ([l.x, l.y, l.z].every((v) => typeof v === "number" && Math.abs(v) <= 5000)) lage = { x: Math.round(l.x as number), y: Math.round(l.y as number), z: Math.round(l.z as number) };
    }
    const fx: FixtureConfig = { name, address, preset, ...(roles ? { roles } : {}), ...(bandsArr?.length ? { bands: bandsArr } : {}), ...(cal ? { cal } : {}), ...(plats ? { plats } : {}), ...(lage ? { lage } : {}) };

    // Check the fixture fits within the universe
    const width = fixtureRoles(fx).length;
    if (address + width - 1 > 512) return null;

    out.push(fx);
  }
  return out;
}
