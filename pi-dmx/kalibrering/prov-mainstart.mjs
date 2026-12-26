// Prov av mainstart.sh mot en låtsad mixer:  node kalibrering/prov-mainstart.mjs   (tas bort tillsammans med mainstart.sh)
// Kräver sh (på Windows: kör i Git Bash). udev och systemd provas bara på boxen.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { nivaBytes, ccTillNiva } from "./mixer.mjs";
let fel = 0;
const lika = (vad, fick, vill) => { const ok = JSON.stringify(fick) === JSON.stringify(vill); if (!ok) fel++; console.log((ok ? "ok   " : "FEL  ") + vad + (ok ? "" : "\n       fick " + JSON.stringify(fick) + "\n       vill " + JSON.stringify(vill))); };
const HAR = path.dirname(fileURLToPath(import.meta.url)), SKRIPT = path.join(HAR, "mainstart.sh");
const CODEC = " 0 [Zero           ]: RPi-codec-zero - RPi Codec Zero\n                      RPi Codec Zero\n";
const FLOW = " 1 [F8             ]: USB-Audio - FLOW 8\n                      Behringer FLOW 8 at usb-3f980000.usb-1, high speed\n";
const rot = fs.mkdtempSync(path.join(os.tmpdir(), "mainstart-")), p = (f) => path.join(rot, f).replaceAll("\\", "/");
fs.mkdirSync(p("snd"));
const PORT = p("snd/midiC1D0"), MARKE = p("marke");
const nolla = (kort, port) => { fs.writeFileSync(p("cards"), kort); fs.rmSync(MARKE, { force: true }); fs.rmSync(PORT, { force: true }); if (port) fs.writeFileSync(PORT, ""); };
const kor = () => { const r = spawnSync("sh", [SKRIPT.replaceAll("\\", "/")], { env: { ...process.env, KORT: p("cards"), SND: p("snd"), MARKE, PAUS: "0" }, encoding: "utf8" }); return r.status; };
const fick = () => (fs.existsSync(PORT) ? [...fs.readFileSync(PORT)] : null);
const VILL = [...nivaBytes(-35)];

nolla(CODEC + FLOW, true);
lika("mixern på: går klart", kor(), 0);
lika("byten är nivaBytes(-35): kanal 8, CC 7", fick(), VILL);
lika("... och det är -35 dB på mixerns närmaste steg", Math.round(ccTillNiva(VILL[2]) * 10) / 10, -35.1);
fs.writeFileSync(PORT, "");   // någon höjer, sedan glappar sladden eller en tjänst startas om
lika("en gång till samma start: inget skickas", [kor(), fick()], [0, []]);
fs.rmSync(MARKE);             // boxen startar om: /run är tom
lika("boxen startad om: skickas igen", [kor(), fick()], [0, VILL]);
nolla(CODEC, false);
lika("ingen mixer: inget fel och inget märke", [kor(), fs.existsSync(MARKE)], [0, false]);
fs.writeFileSync(p("cards"), CODEC + FLOW); fs.writeFileSync(PORT, "");
lika("... mixern slås på efteråt: skickas då", [kor(), fick()], [0, VILL]);
nolla(CODEC + FLOW, false);
lika("porten borta: fel, så att systemd försöker igen, och ingen fil skapas", [kor(), fs.existsSync(MARKE), fs.readdirSync(p("snd"))], [1, false, []]);
const las = (f) => fs.readFileSync(path.join(HAR, f), "utf8");
lika("regeln startar tjänsten, tjänsten kör skriptet", [las("systemd/90-pi-dmx-mainstart.rules").includes('SYSTEMD_WANTS}+="pi-dmx-mainstart.service"'), las("systemd/pi-dmx-mainstart.service").includes("/opt/pi-dmx-ljud/mainstart.sh")], [true, true]);
lika("inga CR i filerna till boxen", ["mainstart.sh", "systemd/90-pi-dmx-mainstart.rules", "systemd/pi-dmx-mainstart.service"].filter((f) => las(f).includes("\r")), []);
fs.rmSync(rot, { recursive: true });
console.log(fel ? `\n${fel} FEL` : "\nPROV OK"); process.exit(fel ? 1 : 0);
