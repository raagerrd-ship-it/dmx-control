/**
 * Effekt-registret — EN sanningskälla för alla effekter.
 *
 * Lägg till en effekt = skapa en fil här + en rad i EFFECTS nedan (+ en post i
 * Mode-unionen i config.ts). Motorn, läges-cykeln, valideringen, smart-poolerna
 * och UI:t härleds alla ur det här registret — ingen duplicering i fem filer.
 */

import type { ChannelRole, Mode } from "../config.js";
import type { EffectDef, EffectTier } from "./types.js";

import { drops } from "./drops.js";
import { party } from "./party.js";
import { chase } from "./chase.js";
import { wave } from "./wave.js";
import { breathe } from "./breathe.js";
import { snap } from "./snap.js";
import { mono } from "./mono.js";
import { eq } from "./eq.js";
import { gallop } from "./gallop.js";
import { drumkit } from "./drumkit.js";
import { backbeat } from "./backbeat.js";
import { eko } from "./eko.js";
import { sopa } from "./sopa.js";
import { varannan } from "./varannan.js";
import { vagbrytare } from "./vagbrytare.js";
import { nedrakning } from "./nedrakning.js";
import { fyllning } from "./fyllning.js";
import { vidga } from "./vidga.js";
import { ankomst } from "./ankomst.js";
import { kickregn } from "./kickregn.js";
import { startskott } from "./startskott.js";
import { siren } from "./siren.js";
import { stjarnor } from "./stjarnor.js";
import { kaskad } from "./kaskad.js";
import { glesna } from "./glesna.js";
import { blixtnedslag } from "./blixtnedslag.js";
import { tryckvag } from "./tryckvag.js";
import { ljudvag } from "./ljudvag.js";
import { mote } from "./mote.js";
import { grannar } from "./grannar.js";
import { pump } from "./pump.js";
import { hiss } from "./hiss.js";
import { morkerslag } from "./morkerslag.js";
import { urladdning } from "./urladdning.js";
import { sangare } from "./sangare.js";
import { dansparet } from "./dansparet.js";
import { minnet } from "./minnet.js";
import { sokljus } from "./sokljus.js";
import { linjalen } from "./linjalen.js";
import { vaggan } from "./vaggan.js";
import { planeterna } from "./planeterna.js";
import { synkopen } from "./synkopen.js";
import { samtalet } from "./samtalet.js";
import { staplaren } from "./staplaren.js";
import { studsboll } from "./studsboll.js";
import { karusell } from "./karusell.js";
import { smitta } from "./smitta.js";

/** ÄGARENS FAVORITER (i ladan: "lägg till de vi tyckte var bra"): sångaren och sökljuset (lugnt), dansparet och minnet (refräng). */

// ORDNING = fysiska knappens/WS-cykelns ordning (MODE_CYCLE efter "smart").
export const EFFECTS: EffectDef[] = [
  // Refräng
  drops, party, snap, gallop, drumkit, vagbrytare, kickregn, tryckvag, dansparet, minnet,
  // Vers
  chase, wave, eko, varannan, backbeat, vidga, sopa, pump, kaskad, eq, linjalen,
  // Intro och break
  breathe, mono, ankomst, startskott, blixtnedslag, sangare, sokljus, glesna, morkerslag, urladdning,
  // Uppbyggnad
  nedrakning, fyllning, siren, stjarnor, hiss,
  // STROBE OCH KONFETTI SKA INTE TILLBAKA (ägaren i ladan: "kör inte strobe i lugnt parti ... ta bort den effekten helt"): de slog
  // fullt på varje slag utan att följa energin.
  // PLACERINGEN (ägaren: "lägg även till nya som kan dra nytta av placering"): läser högtalarnas avstånd, läget och grannarna
  ljudvag, mote, grannar,
  // NYA 12-26 (ägaren: "är effekterna för lika, rensa och hitta på nya"): figurer som ingen annan effekt har
  smitta, karusell, studsboll, staplaren, samtalet, synkopen, planeterna, vaggan,
];

/** Specialrolls-mappning: vilka fixture-roller (hazer/uv/blinder/strobe/laser/co2)
 *  varje effekt aktivt driver. Effekten fungerar utan dessa; matchning styr bara
 *  vilka SPECIALFIXTURES motorn ska tända, och UI:t gråar ut effekter vars enda
 *  drives saknar kopplad fixture. Håll listan här (metadata) – inte i varje
 *  effekt-fil – så vi har EN översikt att justera från.
 *
 *  DEN HÄR TABELLEN ÄR OCKSÅ NYCKELN TILL `c.want`. En effekt som sätter
 *  `c.want.strobe` men INTE står med här för "strobe" får sitt önskemål TYST
 *  ignorerat — motorn kollar `drives` innan den vidarebefordrar. Lägger du till
 *  ett `want` i en effekt: lägg till rollen här också, annars händer ingenting.
 *  (Undantag: `c.want.fog`. Rökmaskinen är EN enhet på egen adress, inte en roll
 *  per fixtur, så den kräver ingen drives-tagg — bara att maskinen är påslagen
 *  och att hårdvaruskyddet i output.ts släpper fram puffen.)
 *  LASER OCH CO2 går BARA på effektens `want`; rollen här räcker inte för att tända dem. */
const SPECIALTY_DRIVES: Partial<Record<Mode, ChannelRole[]>> = {
  drops:    ["blinder", "strobe", "laser", "co2", "hazer"],
  party:    ["blinder", "laser", "co2", "hazer", "uv"],
  snap:     ["blinder", "uv"],
  backbeat: ["blinder"],
  gallop:   ["laser"],
  chase:    ["laser"],
  wave:     ["hazer"],
  nedrakning: ["hazer", "blinder"],
};

/**
 * SEKTIONSPOOL: härledd ur varje effekts egen `section`-tagg (taggen bor i effektfilen). Dirigenten skär tier-poolen med den;
 * uppbyggnad och break tar sina taggade effekter före tiern.
 * INGET KRAV PÅ TYDLIG TAKT i refrängen: det tar bort droppar, famn och svall, refrängens lugna effekter med basslag (ägaren i
 * ladan: "när man vill ha ett lugnt parti med tydlig basslag så får jag det inte").
 */
export function sectionPool(sec: string): Mode[] { return EFFECTS.filter((e) => e.section?.includes(sec)).map((e) => e.key); }
/** Effekter taggade `toggle: true` (lampor som slar om i grupper/steg) - basgangens pool. */
export const TOGGLE_POOL: Mode[] = EFFECTS.filter((e) => e.toggle).map((e) => e.key);

// Injicera drives i effekt-def:erna en gång vid modul-init (så EFFECT_META och
// alla konsumenter ser samma sanning).
for (const e of EFFECTS) {
  const d = SPECIALTY_DRIVES[e.key];
  if (d && d.length) e.drives = d;
}

/** Snabb uppslagning nyckel → effekt. */
export const EFFECT_MAP: Map<Mode, EffectDef> = new Map(EFFECTS.map((e) => [e.key, e]));
/**
 * Effektens modulate-flaggor (heartbeat/contract.ts), standard energi och puls.
 * Standardflaggorna delas av alla effekter utan egen modulate. Läses, ändras aldrig.
 */
const MODULATE_DEFAULT: { readonly energy: boolean; readonly pulse: boolean } = { energy: true, pulse: true };
export function modulateOf(key: Mode): { readonly energy: boolean; readonly pulse: boolean } { return EFFECT_MAP.get(key)?.modulate ?? MODULATE_DEFAULT; }

/** Alla effekt-nycklar i cykel-ordning (driver MODE_CYCLE + validering). */
export const EFFECT_KEYS: Mode[] = EFFECTS.map((e) => e.key);

/**
 * svall, famn och droppar (lugna) och startskott, blixtnedslag, mellanslag och pump (full) står på tier fart i sina filer: i sina
 * egna rutor, som nästan aldrig inträffar, skulle de aldrig väljas.
 */

/** Smart-lägets pooler, härledda ur tier-taggen. */
export const TIER: Record<EffectTier, Mode[]> = {
  lugn: EFFECTS.filter((e) => e.tier === "lugn").map((e) => e.key),
  fart: EFFECTS.filter((e) => e.tier === "fart").map((e) => e.key),
  full: EFFECTS.filter((e) => e.tier === "full").map((e) => e.key),
};

/** Metadata för UI:t (skickas till klienten → en sanningskälla för listorna). */
export const EFFECT_META = EFFECTS.map(({ key, label, desc, tier, drives }) => ({ key, label, desc, tier, drives: drives ?? [] }));

/**
 * EFFEKT-KRAV — hårda gates ovanpå tier + fitScore. En effekt vars krav inte möts
 * utesluts ur dirigentens pool: en strobe fyrar aldrig på en tryckare, en trum-effekt
 * väljs aldrig när det inte finns trummor, en luft-gnista aldrig utan diskant.
 *
 * `minBpm` mäts mot det oktav-vikta tempot (80..160) — en låt på 150-160 fångas,
 * riktigt snabba (>160) viks ner under gränsen, så gränsen är avsiktligt lågt satt
 * där den behövs. profil-fälten (punch/bass/bright/beat) är 0..1 (0.5≈snitt), och
 * `beat` = takt-konfidens. Tomt = inga krav → ambient-effekterna är ALLTID
 * tillgängliga och utgör poolens fallback. Trösklarna är måttliga och lätta att nudga.
 */
export type EffectReq = { minBpm?: number; needsPunch?: number; needsBass?: number; needsBright?: number; needsBeat?: number };
const REQUIREMENTS: Partial<Record<Mode, EffectReq>> = {
  // Snabb och aggressiv: kräver tempo, och karaktär där det stärker. Kravet får inte ligga högre än vad ladans låtar når, då väljs
  // snap och rave aldrig.
  snap:     { minBpm: 115, needsPunch: 0.40 },   // 130 -> 115
  gallop:   { minBpm: 125, needsBeat: 0.35 },
  // Transient-effekter → kräver anslag (trummor)
  drumkit:  { needsPunch: 0.45, needsBeat: 0.35 },
  backbeat: { needsPunch: 0.35, needsBeat: 0.35 },
  // refräng/drop: kräver säker takt, som backbeat
  tryckvag: { needsPunch: 0.35, needsBeat: 0.35 },
  ljudvag:  { needsPunch: 0.35, needsBeat: 0.35 },
  mote:     { needsBeat: 0.35 },
  grannar:  { needsBeat: 0.35 },
  planeterna: { needsBeat: 0.35 },
  synkopen: { needsBeat: 0.35 },
  samtalet: { needsBeat: 0.35 },
  staplaren: { needsBeat: 0.35 },
  studsboll: { needsBeat: 0.35 },
  karusell: { needsBeat: 0.35 },
  smitta:   { needsBeat: 0.35 },
  // Luft/diskant-effekter → kräver diskant
  // Rytm-effekter → kräver en hyfsat tydlig takt
  eko:      { needsBeat: 0.35 },
  chase:    { needsBeat: 0.30 },
  drops:    { needsBeat: 0.30 },
  varannan: { needsBeat: 0.35 },
  // inte needsBass: ladans profile.bass ligger på 0,0-0,4, och effekten faller själv tillbaka på slaget
};

/** Möter effekten sina krav givet nuvarande tempo + karaktärsprofil? */
export function meetsRequirements(
  key: Mode, bpm: number,
  p: { punch: number; bass: number; bright: number; beat: number },
): boolean {
  const r = REQUIREMENTS[key];
  if (!r) return true;
  if (r.minBpm !== undefined && bpm < r.minBpm) return false;
  if (r.needsPunch !== undefined && p.punch < r.needsPunch) return false;
  if (r.needsBass !== undefined && p.bass < r.needsBass) return false;
  if (r.needsBright !== undefined && p.bright < r.needsBright) return false;
  if (r.needsBeat !== undefined && p.beat < r.needsBeat) return false;
  return true;
}
