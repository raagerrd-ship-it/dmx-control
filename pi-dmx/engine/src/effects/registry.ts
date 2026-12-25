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
import { bounce } from "./bounce.js";
import { mono } from "./mono.js";
import { aurora } from "./aurora.js";
import { pulse } from "./pulse.js";
import { eq } from "./eq.js";
import { gallop } from "./gallop.js";
import { twin } from "./twin.js";
import { ripple } from "./ripple.js";
import { gravity } from "./gravity.js";
import { drumkit } from "./drumkit.js";
import { split } from "./split.js";
import { duel } from "./duel.js";
import { airglow } from "./airglow.js";
import { tide } from "./tide.js";
import { drift } from "./drift.js";
import { pendel } from "./pendel.js";
import { viska } from "./viska.js";
import { backbeat } from "./backbeat.js";
import { tick } from "./tick.js";
import { stege } from "./stege.js";
import { eko } from "./eko.js";
import { hjarta } from "./hjarta.js";
import { sopa } from "./sopa.js";
import { varannan } from "./varannan.js";
import { stegring } from "./stegring.js";
import { andrum } from "./andrum.js";
import { sug } from "./sug.js";
import { vagbrytare } from "./vagbrytare.js";
import { nedrakning } from "./nedrakning.js";
import { upptakt } from "./upptakt.js";
import { fyllning } from "./fyllning.js";
import { pingpong } from "./pingpong.js";
import { virvel } from "./virvel.js";
import { fyr } from "./fyr.js";
import { rullandning } from "./rullandning.js";
import { fyrverkeri } from "./fyrverkeri.js";
import { forvarning } from "./forvarning.js";
import { basgang } from "./basgang.js";
import { tyngdlyft } from "./tyngdlyft.js";
import { frasraknare } from "./frasraknare.js";
import { vidga } from "./vidga.js";
import { svall } from "./svall.js";
import { gryning } from "./gryning.js";
import { ankomst } from "./ankomst.js";
import { glimt } from "./glimt.js";
import { rulle } from "./rulle.js";
import { kickregn } from "./kickregn.js";
import { efterskalv } from "./efterskalv.js";
import { motor } from "./motor.js";
import { flod } from "./flod.js";
import { famn } from "./famn.js";
import { spaning } from "./spaning.js";
import { startskott } from "./startskott.js";
import { siren } from "./siren.js";
import { skuggor } from "./skuggor.js";
import { stjarnor } from "./stjarnor.js";
import { mullra } from "./mullra.js";
import { kaskad } from "./kaskad.js";
import { droppar } from "./droppar.js";
import { uppvarmning } from "./uppvarmning.js";
import { dunk } from "./dunk.js";
import { glesna } from "./glesna.js";
import { dyning } from "./dyning.js";
import { blixtnedslag } from "./blixtnedslag.js";
import { slagga } from "./slagga.js";
import { tryckvag } from "./tryckvag.js";
import { ljudvag } from "./ljudvag.js";
import { mote } from "./mote.js";
import { grannar } from "./grannar.js";
import { mellanslag } from "./mellanslag.js";
import { pump } from "./pump.js";
import { hiss } from "./hiss.js";
import { tratt } from "./tratt.js";
import { morkerslag } from "./morkerslag.js";
import { urladdning } from "./urladdning.js";
import { sangare } from "./sangare.js";
import { dansparet } from "./dansparet.js";
import { minnet } from "./minnet.js";
import { sokljus } from "./sokljus.js";
import { linjalen } from "./linjalen.js";

/** LABBETS FAVORITER (ägaren i ladan 2026-11-07: 'lägg till de vi tyckte var bra' + 'jag vill lägga till dom'): sångaren och sökljuset
 *  (lugnt), dansparet och minnet (refräng). KODENS STANDARD sedan 11-08 (förr opt-in DMX_LABFX=1, ingen opt-in). */

// ORDNING = fysiska knappens/WS-cykelns ordning (MODE_CYCLE efter "smart").
export const EFFECTS: EffectDef[] = [
  drops, party, chase, wave, breathe, snap, bounce, mono, aurora, pulse,
  eq, gallop, twin, ripple, gravity, drumkit, split,
  duel, airglow,
  // Nya (2026-07): fyller lugn- och fart-poolerna till 10+ vardera.
  tide, drift, pendel, viska, backbeat, tick, stege, eko, hjarta,
  varannan,
  // Sektionseffekter (2026-09-21): valjs av dirigenten vid build-/break-grans (DMX_SECTION_SWITCH).
  stegring, andrum, sug, vagbrytare, nedrakning, upptakt, fyllning, pingpong, virvel, fyr, rullandning, fyrverkeri,
  // Registrerade 2026-09-21 (fanns som filer men inte i poolen): sol, konfetti, sopa.
  // konfetti BORTTAGEN 2026-10-12 (ägaren i ladan: "kör inte strobe i lugnt parti ... ta bort den effekten helt" - slumpade lampor
  // fullt på varje slag, energy:false -> såg ut som strobe och följde med in i versen). Filen finns kvar i git-historiken.
  // strobe BORTTAGEN 2026-10-16 (ägaren i ladan: 'nu är det lugnt, men den kör strobe som jag har för mig att vi tog bort'): energy:false
  // -> blixtrade fullt på varje slag även när sektionen 'high' hade lugnat sig, drev lampornas egen strobe-kanal (153) vid varje blixt,
  // och låtmanuset återanvände den utan 150 BPM-kravet. Filen finns kvar i git-historiken.
  sopa,
  // OVERSYN 2026-09-23 (tools/effectSimilarity.mjs v2 + effectMix): innerouter borttagen (rPerm 1,00 mot varannan, samma pool,
  // ingen egen signal), neon borttagen (aldrig vald pa nagon av ladans mixar, ingen egen signal - sol ar samma fallback).
  // Nya effekter pa analysatorns nya signaler: forvarning (expectHighInMs), basgang (bassline/basnoter), tyngdlyft
  // (levelVsHighDb), uvpuls (UV pa slaget i refrangen), frasraknare (sectionBars).
  forvarning, basgang, tyngdlyft, frasraknare,
  // BORTTAGNA 2026-09-30 (effektoversynen, agaren "kor"): uvpuls (samma monster som pulse, likhet 0,88-0,90, ladan har ingen UV),
  // sol (rankades alltid sist, aldrig vald), subbreath (bara andning, inget eget monster). Filerna finns i git-historiken.
  // 2026-09-29: vidga (energin oppnar riggen utifran och in, alla i takt vid hog energi)
  vidga,
  // SITUATIONSRUTNATET 2026-10-12 (agaren: "kor vidare med fler effekter"): en effekt per tom ruta tier x sektion.
  svall, gryning, ankomst, glimt, rulle, kickregn, efterskalv, motor,
  // andra effekten i varje ruta som hade en (agaren 10-12: "garna att alla har minst 2 st")
  flod, famn, spaning, startskott, siren, skuggor,
  // minst 4 per ruta (agaren 10-12: "over 100 effekter"): lugn build/high, fart intro/break, full intro/low/build/break
  stjarnor, mullra, kaskad, droppar, uppvarmning, dunk, glesna, dyning, blixtnedslag, mellanslag, pump, hiss, tratt, morkerslag, urladdning,
  // REFRÄNG/DROP MED TYDLIG BAS OCH TAKT (ägaren 11-01: 'fler effekter som uppfyller refräng/drop-kriterierna'): basstarka full-effekter
  // med passform bas >= 0,6, punch >= 0,75, beat >= 0,8 (se bassStrong i effects.ts).
  slagga, tryckvag,
  // LABBETS FAVORITER (se ovan)
  sangare, dansparet, minnet, sokljus,
  // LABB 6 (åtta lampor, ägaren i ladan 11-13: "vers effekt ... den är snygg")
  linjalen,
  // PLACERINGEN (ägaren 12-25: "lägg även till nya som kan dra nytta av placering"): läser högtalarnas avstånd, läget och grannarna
  ljudvag, mote, grannar,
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
 *  LASER OCH CO2 (12-24) går BARA på effektens `want`; rollen här räcker inte för att tända dem. */
const SPECIALTY_DRIVES: Partial<Record<Mode, ChannelRole[]>> = {
  drops:    ["blinder", "strobe", "laser", "co2", "hazer"],
  party:    ["blinder", "laser", "co2", "hazer", "uv"],
  snap:     ["blinder", "uv"],
  bounce:   ["laser"],
  backbeat: ["blinder"],
  hjarta:   ["blinder"],
  gallop:   ["laser"],
  chase:    ["laser"],
  aurora:   ["hazer", "uv"],
  wave:     ["hazer"],
  tide:     ["hazer", "uv"],
  drift:    ["hazer", "uv"],
  airglow:  ["uv"],
  viska:    ["uv"],
  pulse:    ["hazer"],
  stegring: ["uv", "hazer", "blinder"],
  sug:      ["hazer", "blinder", "uv"],
  nedrakning: ["hazer", "blinder"],
  upptakt:  ["hazer"],
  rulle:    ["hazer"],
  fyrverkeri: ["blinder"],   // strobe bort 11-02 (lampans egen blixttakt ~10 Hz vid dropen, regeln högst 3/s)
  andrum:   ["hazer"],
  // 2026-09-23
  forvarning: ["uv", "hazer", "blinder"],
  tyngdlyft:  ["blinder", "uv"],
  frasraknare:["blinder"],
  ripple:     ["blinder"],
  gravity:    ["blinder"],
};

/** SEKTIONSPOOL (2026-09-21): harledd ur varje effekts egen `section`-tagg (ingen oversattningstabell - taggen bor i effektfilen).
 *  Dirigenten (DMX_SECTION_SWITCH) skar tier-poolen med den; build/break tar sina taggade effekter fore tiern. */
// (REFRÄNGFILTRET beat >= 0,7 BORTTAGET 11-01 kväll, ägaren i ladan: 'många kör takten väldigt AV/PÅ nu ... när man vill ha ett lugnt
//  parti med tydlig basslag så får jag det inte' - filtret tog bort droppar/famn/svall, refrängens lugna effekter med basslag.)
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
/** Effektens modulate-flaggor (heartbeat/contract.ts), standard energi+puls. */
// Standardflaggorna delas (skrapjakten 10-01: forr ett nytt objekt per render-ruta for varje effekt utan egen modulate). Lases, muteras aldrig.
const MODULATE_DEFAULT: { readonly energy: boolean; readonly pulse: boolean } = { energy: true, pulse: true };
export function modulateOf(key: Mode): { readonly energy: boolean; readonly pulse: boolean } { return EFFECT_MAP.get(key)?.modulate ?? MODULATE_DEFAULT; }

/** Alla effekt-nycklar i cykel-ordning (driver MODE_CYCLE + validering). */
export const EFFECT_KEYS: Mode[] = EFFECTS.map((e) => e.key);

/* TAGGRÄTTNINGEN (standard 2026-10-26, ägaren i ladan): svall/famn/droppar (lugn) och startskott/blixtnedslag/mellanslag/pump (full) står
 *  nu på tier fart i sina filer - de låg i rutor som nästan aldrig inträffar och valdes aldrig. Backup: backup/fore-fyra-prov-2026-10-26. */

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
  // Snabb/aggressiv → kräver tempo (+ karaktär där det stärker)
  // ALLA LOOKER (standard 10-10): i high var tempot >= 130 bara 3/55 ganger och aldrig >= 140 -> snap/rave valdes aldrig
  snap:     { minBpm: 115, needsPunch: 0.40 },   // 130 -> 115
  gallop:   { minBpm: 125, needsBeat: 0.35 },
  // Transient-effekter → kräver anslag (trummor)
  drumkit:  { needsPunch: 0.45, needsBeat: 0.35 },
  duel:     { needsPunch: 0.40 },
  tick:     { needsPunch: 0.35, needsBeat: 0.30 },
  split:    { needsPunch: 0.35, needsBass: 0.35 },
  backbeat: { needsPunch: 0.35, needsBeat: 0.35 },
  // refräng/drop 11-01 (granskningen: utan krav kunde de väljas fast takten var osäker) - samma som backbeat
  slagga:   { needsPunch: 0.35, needsBeat: 0.35 },
  tryckvag: { needsPunch: 0.35, needsBeat: 0.35 },
  ljudvag:  { needsPunch: 0.35, needsBeat: 0.35 },
  mote:     { needsBeat: 0.35 },
  grannar:  { needsBeat: 0.35 },
  // Bas-effekter → kräver låg-end
  gravity:  { needsBass: 0.20 },   // 0,35 -> 0,20 (ladans profile.bass median 0,23; ALLA LOOKER standard 10-10)
  tide:     { needsBass: 0.30 },
  // Luft/diskant-effekter → kräver diskant
  airglow:  { needsBright: 0.40 },
  viska:    { needsBright: 0.35 },
  drift:    { needsBright: 0.30 },
  aurora:   { needsBright: 0.30 },
  // Rytm-effekter → kräver en hyfsat tydlig takt
  ripple:   { needsBeat: 0.35 },
  eko:      { needsBeat: 0.35 },
  hjarta:   { needsBeat: 0.35 },
  chase:    { needsBeat: 0.30 },
  drops:    { needsBeat: 0.30 },
  stege:    { needsBeat: 0.30 },
  varannan: { needsBeat: 0.35 },
  // 2026-09-23
  basgang:  { needsBeat: 0.30 },   // inte needsBass: ladans profile.bass ligger 0,0-0,4 (megamix median 0,15); effekten faller sjalv tillbaka pa slaget
  frasraknare: { needsBeat: 0.35 },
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
