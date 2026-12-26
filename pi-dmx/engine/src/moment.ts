/**
 * BRÖLLOPSLÄGET - KVÄLLENS STUNDER (natt-todo 2026-11-01, ägaren: 'ja'; byggt 11-02). Ett bröllop är ~70 % middag/tal - showen står och
 * väntar på dansmusik. cfg.moment väljer stund; 'fest' (standard) = dagens show, orörd och bit-identisk (lagret är avstängt, w = 0).
 *   middag      (12-07, ägaren efter första festen: "middag ska följa musiken mjukt som lotus, jag vill att alla lägen skall följa
 *               musiken") festens show, lagret av (w = 0) som förfest: dirigenten får stunden och väljer bara de lugna effekterna
 *               (kedjan/dmxDirigent.ts), röken är av (effects.ts), golv och tak 1 och 20 %, uttoningen lång och drop och minidrop av
 *               (STUND_RATTAR).
 *               Förr ett stilla lager i parets färger som bara följde volymen.
 *   (tal)       borta 12-07 (ägaren: "tal / middag kan vara samma"): knappen heter Middag / Tal och är stunden middag. Förr ett stilla,
 *               dämpat lager i parets första färg utan musikkoppling.
 *   forstadans  gult (röd+grön, en av de sex rena), mittlamporna högre och kanterna svaga, långsam andning (8 s) - inte takt/drops.
 *               En rökpuff vid start om röken är på.
 *   tartan      'ta-da': alla upp mjukt på ~1 s i parets färger, håll 20 s, tillbaka till stunden före.
 *   forfest     (12-02, ägaren: "Förfest, Middag, Tal, Party? och dirigenten skall få samma information") festens show, lagret av
 *               (w = 0) - men dirigenten får stunden i informationen (kedjan/input.ts stund) och håller sig under full fart,
 *               och röken är av (effects.ts). Golv och tak 0 och 40 %, uttoning 0,5 s, drop av och minidrop på (STUND_RATTAR).
 *   karaoke     (12-13, ägaren: "Kan tex Karaoke mode ställas in? Så det blir lite effekt på mic ingången" - "ja en fjärde knapp")
 *               ljuset är festens, orört (lagret av, festens rattar, stund 0 till dirigenten). Skillnaden ligger i LJUDET: programmet
 *               bredvid motorn (kalibrering/) läser stunden och skickar mikrofonerna till mixerns effekt. Motorn vet inget om mixern.
 * STUNDEN SÄTTER TAKET (12-02, ägaren: "förfest middag och tal vill jag ju att vi minskar taket", "så du sätter ett värde, inte nya
 * inställningar"): knappen sätter cfg.utGolv och cfg.utTak (rattarna Golv och Tak, output mappar mot dem, kedjan/output.ts) till stundens
 * värden (STUND_RATTAR), och 12-07 även cfg.fadeMinS (ratten Uttoning, "extra soft ... såsom lotus") och cfg.drop / cfg.miniDrop
 * (reglagen Drop och Minidrop, "drop borde vara en toggle som vi kan ställa in på olika presets, samt minidrop"). 12-07, efter första festen (hyraren: lägena för ljusa; ägaren: "om vi sätter tex middag så skall vi justera Floor
 * och Roof till kanske 1 - 20%"): förfest 0 och 40 %, middag 1 och 20 % (förr bara taket: 60 och 50 %, och talet 25 %), alla andra
 * stunder 0 och 100 %. Inget sparas per stund: rattarna är desamma, och den som drar i dem ändrar dem.
 * Lagret blandas in i STEG 1 (effekten): festens ljus (efter energin) * (1 - w) + stundens ljus * w. Stundens ljus följer inte
 * släckgränsen eller ingången. Övergångar: w och stundens färger glider linjärt 2,5 s (tårtan upp på 1 s) -
 * långsammare än uttoningen (0,25 s), så nedgången blir aldrig snabbare än i dag (låst regel). Dirigenten kör vidare under, så
 * tillbaka till fest = som om inget hänt.
 * EN VÄG IN: pressMoment (ws setMoment, POST /api/moment, gästsidans knappar och de fysiska knapparna) - tryck på aktiv stund = fest.
 * LAMPKONTRAKTET: stunderna bestämmer fritt hur ljuset ser ut, uttryckt som ANDEL av lampans ljus per kanal; output.ts
 * lampLevel gör andelen till rätt nivå på just den lampan (cal.gamma). Ingen gamma, tak eller tändpunkt här.
 */
import type { EngineConfig, FixtureConfig } from "./config.js";
import { SECT, StundShow, toV, type ShowBeat } from "./stundshow.js";

export const MOMENTS = ["fest", "forfest", "middag", "karaoke", "forstadans", "tartan", "show"] as const;
export type Moment = typeof MOMENTS[number];
export const isMoment = (m: unknown): m is Moment => typeof m === "string" && (MOMENTS as readonly string[]).includes(m);

/** Parets färger när inga är valda: magenta + röd (sektor 0 röd, 1 gul, 2 grön, 3 cyan, 4 blå, 5 magenta). */
export const THEME_DEFAULT = [5, 0];
export function cleanTheme(v: unknown): number[] | null {
  if (!Array.isArray(v)) return null;
  const out: number[] = [];
  for (const x of v) {
    const s = Math.round(Number(x));
    if (Number.isFinite(s) && s >= 0 && s <= 5 && !out.includes(s)) out.push(s);
  }
  return out.length ? out.slice(0, 3) : null;
}

/** Den enda vägen in (webbknapp, /api/moment, fysisk knapp). Tryck på aktiv stund (utom fest) = tillbaka till fest. */
export function pressMoment(cfg: EngineConfig, m: Moment): Moment {
  const cur = cfg.moment ?? "fest";
  const ny: Moment = m !== "fest" && m === cur ? "fest" : m;
  cfg.moment = ny;
  const r = STUND_RATTAR[ny] ?? FEST_RATTAR;   // STUNDEN SÄTTER RATTARNA (se ovan)
  cfg.utGolv = r.golv;
  cfg.utTak = r.tak;
  cfg.fadeMinS = r.uttoning;
  cfg.drop = r.drop;
  cfg.miniDrop = r.mini;
  return ny;
}
/** Stundens rattar: golv och tak (andelar av lampans kalibrerade område, som cfg.utGolv/utTak), uttoningen (s, cfg.fadeMinS) och
 *  drop och minidrop på eller av (cfg.drop/miniDrop). Övriga stunder (första dansen, tårtan, showen) = festens värden, annars
 *  följde talets tak med in i tårtan. */
interface Rattar { golv: number; tak: number; uttoning: number; drop: boolean; mini: boolean }
const STUND_RATTAR: Record<string, Rattar | undefined> = {
  // ägaren 12-07: "förfest, stäng drop. Öka uttoning på förfest ... till 0,5 s"
  forfest: { golv: 0, tak: 0.4, uttoning: 0.5, drop: false, mini: true },
  middag: { golv: 0.01, tak: 0.2, uttoning: 1, drop: false, mini: false },
};
// uttoningen 0,25 s = standarden (config.ts fadeMinS)
const FEST_RATTAR: Rattar = { golv: 0, tak: 1, uttoning: 0.25, drop: true, mini: true };
// Middagens uttoning 1 s (bänk 12-07, 160345: riggens svängning per sekund 17 DMX vid 0,25 s, 10 vid 1 s, 8 vid 2 s; bild
// docs/kedjan/bild/middag-foljer-musiken-160345.png)
const XFADE_S = 2.5, TARTAN_UP_S = 1, TARTAN_HOLD_MS = 20000;
const VOL_TAU_S = 5;   // musikens volym till showen: följd över 5 s
const DANS_TOP = 0.6, TARTAN_TOP = 1;   // andel DMX-ljus (efter gamman) av mastern

export class MomentLayer {
  /** Stundens vikt mot festen 0..1 (0 = festen orörd). */
  w = 0;
  private look = new Float32Array(0);
  private live: Moment = "fest";      // stunden lagret visar (cfg.moment efter tårtans återgång)
  private beforeTartan: Moment = "fest";
  private tartanAt = 0;
  private readonly showen = new StundShow();   // stunden show (stundshow.ts)
  /** Sant den ruta forstadans startar (motorn tänder en rökpuff om röken är på). */
  puff = false;

  /** En gång per ruta. Sant om lagret syns (w > 0). */
  step(cfg: EngineConfig, level: number, nowWall: number, dtSec: number, count: number, lampor: FixtureConfig[], beat?: ShowBeat): boolean {
    this.showen.beat = beat;
    this.showen.fixtures = this.fixtures = lampor;
    let m: Moment = isMoment(cfg.moment) ? cfg.moment : "fest";
    if (m === "tartan") {
      if (this.live !== "tartan") { this.beforeTartan = this.live; this.tartanAt = nowWall; }
      // samma väg som knappen, så att stundens rattar följer med
      else if (nowWall - this.tartanAt > TARTAN_HOLD_MS) m = pressMoment(cfg, this.beforeTartan);
    }
    this.puff = m === "forstadans" && this.live !== "forstadans";
    // förfest, middag och karaoke = festens show (lagret av)
    const fest = m === "fest" || m === "forfest" || m === "middag" || m === "karaoke";
    const entering = this.w <= 0 && !fest;
    this.live = m;
    if (this.w <= 0 && fest) return false;
    this.showen.vol += (level - this.showen.vol) * Math.min(1, dtSec / VOL_TAU_S);
    if (this.look.length !== count * 3) { this.look = new Float32Array(count * 3); }
    const up = dtSec / (m === "tartan" ? TARTAN_UP_S : XFADE_S), down = dtSec / XFADE_S;
    if (!fest) {   // stundens färger glider mot målet (fest: står kvar medan w går ner)
      const theme = cleanTheme(cfg.themeColors) ?? THEME_DEFAULT;
      for (let i = 0; i < count; i++) {
        const t = this.target(m, i, count, theme, nowWall);
        for (let c = 0; c < 3; c++) {
          const q = i * 3 + c, tv = t[c];
          if (entering || m === "show") this.look[q] = tv;   // showen: direkt (uttoningen per lampa i motorn tar nedgången)
          else this.look[q] += Math.max(-down, Math.min(up, tv - this.look[q]));
        }
      }
    }
    const tw = fest ? 0 : 1;
    this.w += Math.max(-down, Math.min(up, tw - this.w));
    if (this.w < 1e-4) this.w = 0;
    return this.w > 0;
  }

  // lamporna i riggens ordning (info.lampor), bara för output.ts lampLevel (stunden vet inget om dem)
  private fixtures: FixtureConfig[] = [];
  /** Stundens färg för lampa i (efter step). */
  r(i: number) { return this.look[i * 3]; }
  g(i: number) { return this.look[i * 3 + 1]; }
  b(i: number) { return this.look[i * 3 + 2]; }

  private tgt: [number, number, number] = [0, 0, 0];
  private target(m: Moment, i: number, n: number, theme: number[], nowWall: number): [number, number, number] {
    const t = nowWall / 1000;
    let sect = theme[i % theme.length], share: number;
    if (m === "forstadans") {
      sect = 1;
      const d = n > 1 ? Math.abs(i - (n - 1) / 2) / ((n - 1) / 2) : 0;   // 0 i mitten, 1 i kanten (lampans plats i raden)
      share = DANS_TOP * (1 - 0.6 * d) * (0.8 + 0.2 * Math.sin((2 * Math.PI * t) / 8));
    } else if (m === "show") return this.showen.lampa(i, n, nowWall);
    else share = TARTAN_TOP;
    const v = toV(this.fixtures[i], share), s = SECT[sect];
    this.tgt[0] = s[0] * v;
    this.tgt[1] = s[1] * v;
    this.tgt[2] = s[2] * v;
    return this.tgt;
  }
}
