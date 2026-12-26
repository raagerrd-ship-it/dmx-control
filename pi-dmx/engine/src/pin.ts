/**
 * ÄGARENS KOD (2026-12-25, ägaren: "Lås med PIN"). Boxen hyrs ut, och gästernas telefoner sitter på samma nät: utan koden når de bara
 * gästsidan. Koden skrivs en gång på telefonen och gäller i 12 timmar (en kaka, delad av port 80, 443 och ljudprogrammet på 8443).
 *
 * SPÄRREN SITTER I SERVERN (server.ts): alla rutter under /api, /wifi och /factory-reset kräver koden om de inte står i GAST_RUTT, och
 * samma sak för meddelandena över ws (GAST_MSG). En ny rutt är alltså låst tills någon skriver in den här.
 * TJÄNSTERNA PÅ BOXEN (diskantvakten, monitorvakten, main, karaoke, kalibreringen, vakthunden) ringer 127.0.0.1 och slipper koden. Det
 * gör också ett verktyg från datorn genom en ssh-tunnel: ssh -L 8080:127.0.0.1:80 pi@<boxen>, sedan localhost:8080.
 *
 * KODEN LIGGER BARA PÅ BOXEN, i pin.json bredvid config.json: aldrig i repot, i configen, i exporten eller i det som skickas till sidan.
 * Filen håller en slumpad hemlighet och kodens avtryck. Kakan är tiden den går ut, signerad med hemligheten, så den klarar en omstart.
 * KODEN GÅR INTE ATT ÄNDRA FRÅN SIDAN (ägaren 12-25: "ingen skall ju ändra den?"). Den sätts på boxen över ssh, utan omstart:
 *   sudo /opt/node24/bin/node /opt/audio-dmx-engine/dist/pin.js <4 till 8 siffror>
 * Saknas filen är ägarens del låst för alla tills det är gjort.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FIL = join(dirname(process.env.CONFIG_PATH ?? "/var/lib/audio-dmx-engine/config.json"), "pin.json");
const KAKA = "agare", GALLER_S = 12 * 3600;
const FORSOK = 5, VILA_MS = 5 * 60_000;   // fem fel från samma telefon, sedan fem minuters väntan
// och högst sextio fel i timmen från alla tillsammans: en telefon kan byta adress. Den som redan skrivit koden märker inget
const TOTALT = 60, TIMME_MS = 3600_000;

/** Det gästen når utan kod. Sidan, bilderna och telefonernas internetkoll ligger utanför /api och är alltid öppna. */
const GAST_RUTT = new Set(["GET /api/pin", "POST /api/pin", "GET /api/version", "GET /api/perf", "GET /api/ljud", "GET /api/ljud/main", "POST /api/ljud/kalibrering", "GET /api/moment", "POST /api/moment"]);
const GAST_MSG = new Set(["setIntensity", "setMoment", "fogNow", "setLage"]);

interface Las { hemlighet: string; pin: string }
/** Läses från kortet varje gång: då gäller en raderad fil direkt. Anropas bara av knapptryck och ägarens anrop. */
function las(): Las | null {
  try {
    const l = JSON.parse(readFileSync(FIL, "utf8")) as Las;
    return typeof l.hemlighet === "string" && typeof l.pin === "string" ? l : null;
  } catch { return null; }
}
const hmac = (nyckel: string, s: string): string => createHmac("sha256", nyckel).update(s).digest("hex");
const lika = (a: string, b: string): boolean => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const lokal = (ip: string | undefined): boolean => ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
const fel = new Map<string, { n: number; till: number }>();
let timme = { fran: 0, n: 0 };

/** Sant om kakan är signerad med boxens hemlighet och inte har gått ut. */
function kakaGiltig(cookie: string | undefined): boolean {
  const v = new RegExp(`(?:^|;\\s*)${KAKA}=(\\d+)\\.([0-9a-f]+)`).exec(cookie ?? "");
  if (!v || Number(v[1]) < Date.now()) return false;
  const l = las();
  return l !== null && lika(v[2], hmac(l.hemlighet, "kaka " + v[1]));
}
function nyKaka(l: Las): string {
  const till = String(Date.now() + GALLER_S * 1000);
  return `${KAKA}=${till}.${hmac(l.hemlighet, "kaka " + till)}; Path=/; Max-Age=${GALLER_S}; HttpOnly; SameSite=Lax`;
}

export const pin = {
  /** Är det ägaren: rätt kaka, eller en tjänst på boxen. */
  agare: (cookie: string | undefined, ip: string | undefined): boolean => lokal(ip) || kakaGiltig(cookie),
  /** Får anropet gå fram? `rutt` är mönstret servern matchade, inte adressen som skrevs. */
  rutt(metod: string, rutt: string | undefined, cookie: string | undefined, ip: string | undefined): boolean {
    if (!rutt || !/^\/(api|wifi|factory-reset)(\/|$)/.test(rutt)) return true;
    return GAST_RUTT.has(metod + " " + rutt) || pin.agare(cookie, ip);
  },
  /** Får ws-meddelandet gå fram? Gästens ljusreglage släcker med setMode blackout, resten av lägena är ägarens. */
  msg(m: { type?: unknown; mode?: unknown }, cookie: string | undefined, ip: string | undefined): boolean {
    return GAST_MSG.has(String(m.type)) || (m.type === "setMode" && m.mode === "blackout") || pin.agare(cookie, ip);
  },
  /** GET /api/pin. Bara kakan räknas här: ljudprogrammet frågar åt en telefon, från 127.0.0.1. */
  status: (cookie: string | undefined) => ({ satt: las() !== null, agare: kakaGiltig(cookie) }),
  /** Skriv koden. Svar: kakan, eller felet. */
  oppna(kod: unknown, ip: string): { kaka: string } | { fel: string } {
    const nu = Date.now(), f = fel.get(ip);
    if (f && f.till > nu) return { fel: `För många försök. Vänta ${Math.ceil((f.till - nu) / 60_000)} min.` };
    if (nu - timme.fran >= TIMME_MS || nu < timme.fran) timme = { fran: nu, n: 0 };
    if (timme.n >= TOTALT) return { fel: `För många försök. Vänta ${Math.ceil((timme.fran + TIMME_MS - nu) / 60_000)} min.` };
    const l = las();
    if (!l) return { fel: "Ingen kod är satt på boxen" };
    if (typeof kod === "string" && lika(hmac(l.hemlighet, "pin " + kod), l.pin)) {
      fel.delete(ip);
      return { kaka: nyKaka(l) };
    }
    const n = (f?.n ?? 0) + 1;
    timme.n++;
    if (fel.size > 500) for (const [k, v] of fel) if (v.till <= nu) fel.delete(k);   // spärrade telefoner står kvar
    fel.set(ip, n >= FORSOK ? { n: 0, till: nu + VILA_MS } : { n, till: 0 });
    return { fel: "Fel kod" };
  },
  /** Sätt boxens kod (kommandot sist i filen). Hemligheten byts också, så alla telefoner måste skriva koden igen. */
  satt(kod: string): void {
    if (!/^\d{4,8}$/.test(kod)) throw new Error("koden ska vara 4 till 8 siffror");
    const hemlighet = randomBytes(32).toString("hex"), l: Las = { hemlighet, pin: hmac(hemlighet, "pin " + kod) };
    mkdirSync(dirname(FIL), { recursive: true });
    writeFileSync(FIL + ".tmp", JSON.stringify(l), { mode: 0o600 });
    renameSync(FIL + ".tmp", FIL);
  },
};

/** Sidan som visas på /setup tills koden är skriven. Ligger här och inte i public/: utläggningen skickar bara index.html därifrån. */
export const pinSida = `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0a0a0f"><title>Ägarens kod</title><style>
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#0a0a0f;color:#e8e8f0;font:16px -apple-system,system-ui,sans-serif}form{max-width:20rem;margin:0 auto;padding:22vh 20px 0;display:grid;gap:12px;text-align:center}
h1{margin:0;font-size:20px}p{margin:0;color:#9090a8;font-size:14px;line-height:1.4}#fel{color:#ffb020;min-height:20px}input{height:60px;border:0;border-radius:16px;background:rgba(255,255,255,.07);color:inherit;font:600 28px system-ui;text-align:center;letter-spacing:.3em;min-width:0;width:100%}
button{height:52px;border:0;border-radius:16px;background:#40e0a0;color:#0a0a0f;font:600 16px system-ui}a{color:#9090a8;padding:12px}:focus-visible{outline:2px solid #40e0a0;outline-offset:2px}</style></head><body>
<form id="f"><h1>Ägarens kod</h1><p id="hjalp">Gäller i 12 timmar på den här telefonen.</p>
<input id="kod" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" aria-label="Kod" aria-describedby="hjalp fel" autofocus><p id="fel" role="alert"></p><button>Öppna</button><a href="/">Till gästsidan</a></form>
<script>document.getElementById("f").onsubmit=async(e)=>{e.preventDefault();const k=document.getElementById("kod"),f=document.getElementById("fel");f.textContent="";try{const r=await(await fetch("/api/pin",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({kod:k.value})})).json();if(r.ok)return location.reload();f.textContent=r.error}catch{f.textContent="Ingen kontakt med boxen"}k.value="";k.focus()}</script></body></html>`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  pin.satt(process.argv[2] ?? "");
  process.stdout.write("koden är satt\n");
}
