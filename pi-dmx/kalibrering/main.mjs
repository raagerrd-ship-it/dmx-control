// MAIN AVLÄSES UR LJUDET - EGEN MODUL (2026-12-25, ägaren: "det jag är ute efter är att veta vad main output står på just nu",
// "kolla usb datan"; "ja, på vänster sidan på högtalarna också").
// Mixern svarar inte över USB MIDI, och läget går bara att fråga efter över Bluetooth (boxens Bluetooth är av: UART:en går till DMX).
// Men mixerns USB-inspelning (huvudmixen) tas EFTER huvudratten, och boxens linjeingång matas av MON, som inte följer Main.
// Skillnaden mellan de två är därför Main, så när som på Monitors läge och en konstant.
// MÄTT I LADAN 12-25 (samma musik, Monitor -5,24 dB, 8 s per punkt):
//   Main -45 dB: USB rms -63,8 dBFS, ingången rms -22,2 dBFS      Main -35 dB: USB -53,8, ingången -21,9
//   USB följde ratten 10,0 dB, ingången stod still. Konstanten blir 1,8 och 2,1 dB i de två punkterna.
// EN MÄTNING PER START (tjänsten pi-dmx-main, oneshot): motorn startar den när sidan frågar (GET /api/ljud/main), aldrig annars.
// 3 s av mixerns USB-ljud, motorns ingångsmätare över samma 3 s (GET /api/input/level, det råa ljudet), Monitors läge ur
// monitorvaktens minne (monitor.json). Svaret skrivs i /run/pi-dmx-main/main.json: { db, skal, at }.
//   db   = Main i dB, på halva dB. null = okänt, och då säger skal varför.
//   skal = "ingen mixer", "monitorvakten av" (Monitors läge är då okänt), "tyst", "ingången klipper", "ingen signal på USB"
//          (Main av eller sladden glappar), "upptagen" (någon annan läser mixerns ljud), "motorn svarar inte".
// GRÄNSER: bara medan musik spelas. Konstanten gäller så länge ingångarna skickas till MON som 12-25; ändras skicken eller
// kanalernas reglage flyttar den sig. Om huvudutgångens nio band påverkar USB-nivån är INTE PROVAT.
// Rör ingenting på mixern.
// TA BORT: radera den här filen, prov-main.mjs och systemd/pi-dmx-main.service, rutten GET /api/ljud/main i motorns
// ljudprogram.ts och siffran på boxens sida.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { hittaMixer } from "./mixer.mjs";

export const KONST_DB = 2.0;         // mätt 12-25: 1,8 och 2,1
const SEK = 3;                       // som ingångsmätarens fönster
const USB_GOLV = -100;               // dBFS: under det finns inget ljud från mixern att räkna på
const MUSIK = new Set(["lag", "bra", "hog"]);
const halv = (v) => Math.round(v * 2) / 2;

/** Räkningen utan omvärld. usbDb = huvudmixens rms över USB (dBFS), ing = motorns svar { state, rmsDb }, monitor = Monitors läge i dB (null = okänt). */
export function raknaMain({ usbDb, ing, monitor }) {
  if (!Number.isFinite(monitor)) return { db: null, skal: "monitorvakten av" };
  if (!ing || !Number.isFinite(ing.rmsDb)) return { db: null, skal: "motorn svarar inte" };
  if (ing.state === "klipper") return { db: null, skal: "ingången klipper" };
  if (!MUSIK.has(ing.state)) return { db: null, skal: "tyst" };
  if (!Number.isFinite(usbDb) || usbDb < USB_GOLV) return { db: null, skal: "ingen signal på USB" };
  return { db: halv(usbDb - ing.rmsDb + monitor + KONST_DB), skal: null };
}

/** Rms i dBFS ur råa 32-bitars sampel (båda kanalerna), bit för bit utan att hålla ljudet i minnet. */
export function rmsSamlare() {
  let sum = 0, n = 0, rest = Buffer.alloc(0);
  return {
    ta(b) { if (rest.length) b = Buffer.concat([rest, b]); const hela = b.length - (b.length % 4); for (let i = 0; i < hela; i += 4) { const v = b.readInt32LE(i) / 2147483648; sum += v * v; } n += hela / 4; rest = b.subarray(hela); },
    db() { return n > 0 ? 10 * Math.log10(Math.max(sum / n, 1e-20)) : NaN; },
  };
}

function matUsb(kort) {
  return new Promise((klar, fel) => {
    const s = rmsSamlare(), p = spawn("arecord", ["-q", "-D", `hw:${kort},0`, "-f", "S32_LE", "-r", "48000", "-c", "2", "-d", String(SEK), "-t", "raw"], { stdio: ["ignore", "pipe", "ignore"] });
    p.stdout.on("data", (b) => s.ta(b));
    p.on("error", fel);
    p.on("exit", (kod) => (kod === 0 ? klar(s.db()) : fel(new Error("arecord " + kod))));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const HAR = path.dirname(fileURLToPath(import.meta.url)), UT = path.join(process.env.RUNTIME_DIRECTORY || HAR, "main.json");
  const motor = async () => (await fetch("http://127.0.0.1/api/input/level", { signal: AbortSignal.timeout(1500) })).json();
  const skriv = (o) => { fs.writeFileSync(UT + ".ny", JSON.stringify({ ...o, at: Date.now() })); fs.renameSync(UT + ".ny", UT); };
  const mixer = hittaMixer();
  if (!mixer) { skriv({ db: null, skal: "ingen mixer" }); process.exit(0); }
  // Monitors läge är bara känt medan vakten går (annars står ratten där någon ställt den för hand).
  let monitor = null;
  if (fs.existsSync("/run/pi-dmx-monitor")) try { const m = JSON.parse(fs.readFileSync(path.join(HAR, "monitor.json"), "utf8")); if (Number.isFinite(m.db)) monitor = m.db; } catch {}
  await motor().catch(() => {});   // väcker ingångsmätaren, så att dess 3 s är samma 3 s som USB-ljudets
  const vak = setInterval(() => { motor().catch(() => {}); }, 1500);
  let usbDb; try { usbDb = await matUsb(mixer.kort); } catch { clearInterval(vak); skriv({ db: null, skal: "upptagen" }); process.exit(0); }
  clearInterval(vak);
  let ing = null; try { ing = await motor(); } catch {}
  skriv(raknaMain({ usbDb, ing, monitor }));
}
