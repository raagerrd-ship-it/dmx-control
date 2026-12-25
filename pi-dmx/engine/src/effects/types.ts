/** KONTRAKTET FÖR EN EFFEKT: en funktion render(c) -> [r, g, b] (0..1) för EN lampa, plus taggar. Motorn (effects.ts) fyller i c.
 *  LAMPKONTRAKTET (ägaren 2026-11-07: "en effekt skall bara justera hur mycket 0-100 % kanalerna skall lysa och inte veta något annat"):
 *  effekten vet inget om lampan (kurva, tak, tändpunkt) och mäter inte ljudet själv.
 *  Skäl och historik: docs/effekter/types.md */

import type { ChannelRole, EngineConfig, Mode } from "../config.js";
import type { Frame } from "../analyser.js";

/** Smart-lägets energitier som effekten hör hemma i. */
export type EffectTier = "lugn" | "fart" | "full";

/** ÖNSKEMÅL om specialenheter (0..1), satta i render och nollade varje ruta. Motorn avgör: lampan måste ha rollen, och röken har sina gränser. */
export interface EffectWants {
  strobe?: number;
  blinder?: number;
  uv?: number;
  laser?: number;
  hazer?: number;
  co2?: number;
  fog?: boolean;   // en puff nu vore bra
  toggle?: boolean;   // true = ingen grundnivå på lampan den här rutan (som EffectDef.toggle)
  energy?: boolean;   // false = lampan går förbi låtens energi. Osatt = effektens modulate.energy
}

/** ALLT EN EFFEKT FÅR LÄSA. Samma objekt varje ruta; lampans fält skrivs om per lampa. */
export interface EffectContext {
  want: EffectWants;   // skriv här för att be om specialenheter
  cfg: EngineConfig;
  frame: Frame;

  t: number;   // mönstrens klocka (s), i låtens tempo och fortare under uppbyggnad
  idx: number;   // lampans plats i ordningen, som växlar (framåt, bakåt, utifrån och in, inifrån och ut)
  count: number;
  group: number;   // 0 eller 1. Tvågruppseffekter läser den i stället för idx % 2
  grouping: 'varannan' | 'innerouter';   // växlar per look och var 32:e slag

  audio: number;   // volymen 0..1
  section: string;   // intro | low | build | high | break
  sectionAgeMs: number;
  sectionIndex: number;
  sectionEntry: number;   // 1 när sektionen börjar, 0 efter 400 ms
  sectionTier: number;   // sektionens energi 0..2 mot låtens egna delar
  repeatSim: number;   // 0..1, från 0,92 är refrängen tillbaka
  expectHighInMs: number; levelVsHighDb: number;   // ms till nästa refräng (-1 = ingen väntad), nivån mot den förra i dB
  sectionBars: number;   // takter sedan sektionen började, med bråkdel
  bassline: number; bassNoteIdx: number; bassNoteAge: number;   // tydlig basgång 0..1, basnoternas räknare, sekunder sedan den senaste
  kickEnv: number;   // kicken och slaget 0..1
  bassBody: number;   // basens kropp 0..1: slagets styrka, medan takten säger vem som tänds
  trebleEnv: number; airEnv: number;   // hi-hat och cymbal: direkt upp, 120 ms ner. Läs dem i stället för onset, som fladdrar
  punch: number;   // riktig dunk 0..1
  dropEnv: number;   // drop och minidrop 0..1
  band: number;   // lampans frekvensband 0..1

  gravLevel: number;   // nivå som ljudet knuffar upp och som faller
  gravPeak: number;   // dess senaste topp

  drum: { kick: number; snare: number; hat: number; bass: number };   // anslagen per trumma 0..1

  lamp: number;   // lampans riktiga plats 0..count-1. Mitten och kanten räknas på den, inte på idx
  pos: number; ipos: number;   // läget efter verkliga avstånd, ett decimaltal: pos hör till lamp, ipos till idx
  hog: number; granne: number; grannar: number;   // 0 = närmast en högtalare .. 1 = längst bort, granngruppen och antalet grupper
  beatIdx: number;   // stegräknaren: slag, eller vartannat slag i halv fart. Jämna steg = ettan och trean
  hueIdx: number;   // står på 0: kulören följer partiet, dirigenten väljer
  beatFrac: number;   // fasen i slaget 0..1. Utan takt räknas den från kicken
  beatPulse: number;   // mjuk puls på slaget
  beatHit: boolean;   // sann den ruta slaget går fram. Utan takt inga slag
  hasBeat: boolean;   // säker takt (dirigentens)

  wavePhase: number;   // vågens fas
  buildUp: number;   // uppbyggnadens förlopp 0..1
  phaseSpread: number;
  punchFloor: number;   // pulsens golv: djupt i långsamma låtar
  chasePos: number;   // chase: lampan som är tänd

  dropFired: number[];   // drops: tändtid och färgton per lampa
  dropHue: number[];
  now: number;   // rutans klocka, performance.now (ms)

  mixedSector: (n: number) => number;   // kulör 0..5 ur låtens palett
  mclk: (beatsPerStep: number, secPerStep: number) => number;   // steg på slagen med takt, på tiden utan
  heartPulse: number;   // hjärtslagets kurva 0..1, 1 på slaget
  heart: (depth: number) => number;   // multiplicera ljuset med den. Lugnt 0,15-0,2, fart 0,3, fullt 0,35
  hsv: (h: number, s: number, v: number) => [number, number, number];   // importera hellre hsv ur color.ts
  shaped: (floor: number, x: number) => number;   // golv och kurva på det ljudet driver
}

/** EN EFFEKT: render och taggarna dirigenten väljer efter. */
export interface EffectDef {
  key: Mode;   // samma som i Mode (config.ts)
  label: string;   // namnet på sidan
  desc: string;   // en mening på sidan
  flat?: boolean;   // svep utan takt: dirigenten byter det snabbare
  modulate?: { energy: boolean; pulse: boolean };   // energy false = låtens energi läggs inte på. Saknas = båda på
  fastLight?: boolean;   // hoppar över minsta på-tiden, för effekter byggda på korta blixtar
  /** EFFEKTEN ÄGER LJUSET (ägaren 2026-11-13: "Vill effekten släcka så gäller släck och inte fade"): render ger andel av lampans ljus.
   *  Ingen normering, grundnivå, dropfärg, kulörtoning, energi eller basspridning. 0/0/0 släcker direkt, högst tre gånger i sekunden. */
  own?: boolean;
  toggle?: boolean;   // grupper som slår om per slag: ingen grundnivå på den mörka gruppen, och dirigenten väljer dem vid tydlig basgång
  tier: EffectTier;
  section?: string[];   // delar av låten effekten passar i. Otaggad = alla
  drives?: ChannelRole[];   // specialenheter effekten driver. Sidan gråar ut den när ingen är kopplad
  exact?: ChannelRole[];   // roller där önskemålet är hela värdet, utan motorns golv
  /** RENSA MINNET: motorn kör den när effekten byts in. Har effekten egna variabler utanför render ska nivåer, toningar och klockor nollas här.
   *  Bara det som ska bli olika varje gång (turen, slumpen) eller kännas igen (Minnets mönster) får stå kvar. */
  nolla?: () => void;
  render: (c: EffectContext) => [number, number, number];   // en lampa, 0..1. Svaret kopieras direkt: återanvänd gärna arrayen
}
