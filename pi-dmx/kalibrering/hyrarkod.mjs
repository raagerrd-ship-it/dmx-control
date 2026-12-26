// HYRARENS KOD (2026-12-26, ägaren: "för att ändra måste den som hyr logga in och justera schemat"). Öppnar bara volymschemat, aldrig /setup.
// HYRAREN SKAPAR DEN SJÄLV (ägaren: "bättre dom får egen kod som gäller 12 timmar (om det inte redan finns någon)"): finns ingen giltig kod
// får den som öppnar schemat välja en, annars måste den skrivas. Schemat ligger kvar när koden går ut. Ägaren kan nollställa den på ljudets /setup.
// TIDEN är schemats (schema.mjs nuTid). Är den okänd efter en omstart utan internet gäller koden tills en telefon gett boxen tiden.
// Samma regler som ägarens kod (motorns pin.ts): 4 till 8 siffror, fem fel ger fem minuters väntan,
// högst sextio fel i timmen, och kontrollen sitter i servern. Filen hyrarkod.json på boxen håller en slumpad hemlighet och kodens avtryck,
// aldrig koden själv. En ny kod ger en ny hemlighet, så förra hyraren kommer inte in.
// TA BORT: radera filen, prov-hyrarkod.mjs, raderna om hyrare i server.mjs och korten på sidorna.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { nuTid } from "./schema.mjs";

const HAR = path.dirname(fileURLToPath(import.meta.url));
const KAKA = "hyrare", FORSOK = 5, VILA_MS = 5 * 60_000, TOTALT = 60, TIMME_MS = 3600_000, GALLER_MS = 12 * TIMME_MS;
const hmac = (nyckel, s) => createHmac("sha256", nyckel).update(s).digest("hex");
const lika = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function hyrarkod(fil = path.join(HAR, "hyrarkod.json"), klocka = Date.now, tid = nuTid) {
  const fel = new Map(); let timme = { fran: 0, n: 0 };
  const las = () => { try { const l = JSON.parse(fs.readFileSync(fil, "utf8")); return typeof l.hemlighet === "string" && typeof l.kod === "string" && Number.isFinite(l.till) && !(tid() >= l.till) ? l : null; } catch { return null; } };
  const kakan = (hemlighet) => `${KAKA}=${hmac(hemlighet, "kaka")}; Path=/; Max-Age=${GALLER_MS / 1000}; HttpOnly; Secure; SameSite=Lax`;
  return {
    satt: () => las() !== null,
    /** Skapar koden om ingen gäller. Svar: { kaka } eller { fel }. */
    skapa(kod) {
      if (las()) return { fel: "Det finns redan en kod. Logga in med den." };
      if (typeof kod !== "string" || !/^\d{4,8}$/.test(kod)) return { fel: "Koden ska vara 4 till 8 siffror." };
      const nu = tid(); if (nu === null) return { fel: "Boxen vet inte vad klockan är. Ladda om sidan." };
      const hemlighet = randomBytes(32).toString("hex");
      fs.writeFileSync(fil + ".ny", JSON.stringify({ hemlighet, kod: hmac(hemlighet, "kod " + kod), till: nu + GALLER_MS }), { mode: 0o600 }); fs.renameSync(fil + ".ny", fil);
      return { kaka: kakan(hemlighet) };
    },
    bort: () => fs.rmSync(fil, { force: true }),
    /** Är telefonen inloggad? Kakan gäller så länge koden gäller. */
    inne(cookie) { const v = new RegExp(`(?:^|;\\s*)${KAKA}=([0-9a-f]+)`).exec(cookie || ""), l = v && las(); return !!l && lika(v[1], hmac(l.hemlighet, "kaka")); },
    /** Skriv koden. Svar: { kaka } eller { fel }. */
    oppna(kod, ip) {
      const nu = klocka(), f = fel.get(ip), min = (ms) => Math.ceil(ms / 60_000);
      if (f && f.till > nu) return { fel: `För många försök. Vänta ${min(f.till - nu)} min.` };
      if (nu - timme.fran >= TIMME_MS || nu < timme.fran) timme = { fran: nu, n: 0 };
      if (timme.n >= TOTALT) return { fel: `För många försök. Vänta ${min(timme.fran + TIMME_MS - nu)} min.` };
      const l = las(); if (!l) return { fel: "Koden har gått ut. Ladda om sidan och välj en ny." };
      if (typeof kod === "string" && lika(hmac(l.hemlighet, "kod " + kod), l.kod)) { fel.delete(ip); return { kaka: kakan(l.hemlighet) }; }
      const n = (f?.n ?? 0) + 1; timme.n++;
      if (fel.size > 500) for (const [k, v] of fel) if (v.till <= nu) fel.delete(k);
      fel.set(ip, n >= FORSOK ? { n: 0, till: nu + VILA_MS } : { n, till: 0 });
      return { fel: "Fel kod." };
    },
  };
}
