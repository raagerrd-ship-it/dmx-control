// Prov av volymschemat utan mixer och box:  node kalibrering/prov-schema.mjs   (tas bort tillsammans med schema.mjs)
import { schemaFel, schemaNu, tidNu } from "./schema.mjs";
let fel = 0;
const lika = (vad, fick, vill) => { const ok = JSON.stringify(fick) === JSON.stringify(vill); if (!ok) fel++; console.log((ok ? "ok   " : "FEL  ") + vad + (ok ? "" : "\n       fick " + JSON.stringify(fick) + "\n       vill " + JSON.stringify(vill))); };
const kl = (d, h, m = 0, s = 0) => new Date(2026, 11, d, h, m, s).getTime();
const S = { rader: [{ till: kl(26, 22), db: 0 }, { till: kl(27, 0), db: -10 }], efter: -20, slut: kl(27, 12) };   // ägarens exempel
lika("ägarens exempel: 21:59:59 / 22:00 / 23:59:59 / 00:00 / 03:00", [kl(26, 21, 59, 59), kl(26, 22), kl(26, 23, 59, 59), kl(27, 0), kl(27, 3)].map((t) => schemaNu(S, t)), [0, -10, -10, -20, -20]);
lika("klockan 12 dagen efter gäller det inte mer", [schemaNu(S, kl(27, 11, 59)), schemaNu(S, kl(27, 12))], [-20, null]);
lika("okänd tid eller inget schema: gäller inte", [schemaNu(S, null), schemaNu(null, kl(26, 22))], [null, null]);
const f = (s, a = 0) => schemaFel(s, a, kl(26, 18));
lika("godkänns", f(S), null);
lika("högre än ägarens gräns nekas", [!!f(S, -5), !!f({ ...S, efter: 5 })], [true, true]);
lika("fel ordning, två lika tider, inga rader, för många, för lågt, skräp", [{ ...S, rader: [...S.rader].reverse() }, { ...S, rader: [S.rader[0], S.rader[0]] }, { ...S, rader: [] }, { ...S, rader: Array(7).fill(S.rader[0]) }, { ...S, efter: -60 }, { ...S, efter: "0" }, { ...S, rader: [null] }, null].map((s) => !!f(s)), Array(8).fill(true));
lika("ett gammalt schema nekas", !!schemaFel(S, 0, kl(28, 1)), true);
lika("tiden från internet gäller före telefonens", tidNu({ ntp: true, klocka: { tid: 5, upp: 0 }, egen: 1000, upp: 50 }), 1000);
lika("utan internet: telefonens tid går vidare med boxens gångtid", tidNu({ ntp: false, klocka: { tid: 1000, upp: 20 }, egen: 7, upp: 50 }), 1030);
lika("utan båda är tiden okänd", tidNu({ ntp: false, klocka: null, egen: 7, upp: 50 }), null);
console.log(fel ? `\n${fel} FEL` : "\nPROV OK"); process.exit(fel ? 1 : 0);
