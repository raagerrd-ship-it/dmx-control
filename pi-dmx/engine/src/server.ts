/**
 * SIDAN OCH DESS SERVER (Fastify): statiska filer på /, ägarens sida på /setup, rutterna och ws. Samma server på port 80 och 443.
 *
 *   webbRutter.ts        drift och mätning      webbConfig.ts   inställningarna som fil      webbWifi.ts   nätet
 *   webbMeddelanden.ts   det sidan säger på ws  webbSandning.ts det telefonerna får          pin.ts        ägarens kod
 *
 * Ett meddelande ändrar det delade cfg-objektet, som motorn läser varje ruta.
 */

import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import fastifyStatic from "@fastify/static";
import fastifyWebsocket from "@fastify/websocket";
import { fileURLToPath } from "node:url";
import type { EngineConfig, Mode } from "./config.js";
import { PLATS_CM, STALLNING_LUCKA_CM } from "./config.js";
import type { FogStatus } from "./kedjan/rokmaskin.js";
import type { Frame } from "./analyser.js";
import { EFFECT_META } from "./effects/registry.js";
import { logHealth } from "./healthLog.js";
import { ljudprogram } from "./ljudprogram.js";
import { pin, pinSida } from "./pin.js";
import { PKG_VERSION } from "./version.js";
import { configRutter } from "./webbConfig.js";
import { utfor } from "./webbMeddelanden.js";
import { driftRutter } from "./webbRutter.js";
import { broadcastConfig, configMsg, kopplaServer, Matarflakt, type Telefon } from "./webbSandning.js";
import { wifiRutter } from "./webbWifi.js";

export interface ServerDeps {
  cfg: EngineConfig;
  getLatestFrame: () => Frame | null;
  /** Effekten som renderas just nu (smart-läget roterar). */
  getActiveMode: () => Mode;
  /** Langinspelningen (knappen "Spela in 5 min" i /setup). */
  longRecord?: { start(seconds: number): unknown; stop(): unknown; status(): unknown; mark(kind: string): unknown; editMark?(i: number, kind: string | null): unknown; lastPath?(): string };
  /** Ingångsmätaren (inputMeter.ts): nivån de senaste 3 s och ett WAV-klipp av det råa ljudet. */
  inputMeter?: { status(): { state: string; peakDb: number; rmsDb: number; crestDb: number; nowDb: number }; wav(seconds: number): Buffer };
  /** Vad som är fel (för watchdog /health): "audio", "audio-safe", "analysator" eller "" = frisk. */
  getFailReason: () => string;
  /** Starta om ENBART ljudinfångningen (watchdogens riktade åtgärd). */
  recoverAudio?: () => void;

  /** True om DMX-sockeln mot helpern är öppen. UI:t visar röd banner annars. */
  getDmxConnected: () => boolean;
  /** Senast skickade DMX-kanalerna som base64 ("" innan något har skickats). Anropas bara medan någon har sidan öppen, 20 ggr/s. */
  getDmx: () => string;
  /** Rökmaskinens tillstånd (uppvärmning/värmekonto/drifträknare). null = ej ansluten. */
  getFogStatus: () => FogStatus | null;
  /** Nollställ rökmaskinens drifträknare efter underhåll. */
  resetFogService: () => void;
  probeDmx?: (channels: number[], frames: number) => void;
  onConfigChanged?: () => void;

  /** Advance to the next mode in the shared cycle. Returns the new mode. */
  cycleMode: () => Mode;
}

export interface Server {
  app: FastifyInstance;
  /** Push current config to all connected clients (e.g. after a physical button press) */
  broadcastConfig: () => void;
}

/** Största meddelandet från sidan (byte). Lamplistan med 64 enheter är cirka 20 kB. Utan gräns kunde en gäst fylla motorns minne. */
const MAX_MSG = 128 * 1024;
/** Så många meddelanden i sekunden får en telefon skicka (sidans reglage skickar högst ett per ruta, 60), och så många får vara anslutna. */
const MAX_PER_S = 200, MAX_TELEFONER = 64;

export async function startServer(
  deps: ServerDeps,
  port = 80,
  tls?: { key: Buffer; cert: Buffer },
): Promise<Server> {
  const app = (tls ? Fastify({ logger: false, https: tls }) : Fastify({ logger: false })) as unknown as FastifyInstance;
  const broadcast = () => broadcastConfig(deps.cfg);

  await app.register(fastifyWebsocket, { options: { maxPayload: MAX_MSG } });   // större: förbindelsen stängs innan något läses
  kopplaServer(app);
  // ÄGARENS KOD (pin.ts): allt under /api, /wifi och /factory-reset som inte är gästens nekas utan koden.
  app.addHook("onRequest", async (req, reply) => {
    if (!pin.rutt(req.method, req.routeOptions?.url, req.headers.cookie, req.socket.remoteAddress))
      return reply.code(401).send({ ok: false, error: "Ägarens kod krävs, ladda om sidan" });
  });
  app.get("/api/pin", async (req) => pin.status(req.headers.cookie));
  app.post("/api/pin", async (req, reply) => {
    const r = pin.oppna((req.body as Record<string, unknown> | null)?.kod, req.socket.remoteAddress ?? "");
    return "fel" in r ? reply.code(400).send({ ok: false, error: r.fel }) : reply.header("set-cookie", r.kaka).send({ ok: true });
  });
  await app.register(fastifyStatic, {
    root: fileURLToPath(new URL("../public", import.meta.url)),
    prefix: "/",
  });
  // Ägar-/setup-sida: samma app, men fixture-/system-/wifi-sektionerna avslöjas
  // bara här (klienten kollar /setup i URL:en). Hyresgäster använder "/". Utan ägarens kod visas sidan som frågar efter den.
  app.get("/setup", (req, reply) => pin.agare(req.headers.cookie, req.socket.remoteAddress) ? reply.header("cache-control", "no-store").sendFile("index.html")
    : reply.header("cache-control", "no-store").type("text/html; charset=utf-8").send(pinSida));

  // CAPTIVE PORTAL: när en telefon/laptop ansluter till Pi-AP:n gör OS:et en
  // "internet-koll" mot en känd URL. DNS på AP:n (dnsmasq-shared.d) pekar ALLA
  // domäner till 192.168.4.1 → koll-requesten landar här. Vi svarar med en 302 →
  // OS:et ser "ingen internet, inloggning krävs" och poppar upp kontroll-sidan
  // automatiskt. Redirect till "/" (hyresgäst-vyn), INTE /setup (ägar-sektioner).
  const CAPTIVE_PORTAL = "http://192.168.4.1/";
  const captiveRedirect = (_req: FastifyRequest, reply: FastifyReply) => reply.code(302).header("location", CAPTIVE_PORTAL).send();
  // OS-specifika probe-URLer (explicita → vinner över statiska filens wildcard).
  for (const p of [
    "/generate_204", "/gen_204",                 // Android / Chrome OS
    "/hotspot-detect.html",                        // Apple iOS/macOS (CNA)
    "/library/test/success.html",                  // Apple (äldre)
    "/connecttest.txt", "/ncsi.txt", "/redirect",  // Windows NCSI
    "/canonical.html",                             // Firefox
  ]) app.get(p, captiveRedirect);
  // Fallback: alla övriga okända GET (andra probe-varianter, godtyckliga domäner
  // OS:et testar) → samma redirect. Icke-GET behåller normal 404.
  app.setNotFoundHandler((req, reply) => {
    if (req.method === "GET") return captiveRedirect(req, reply);
    return reply.code(404).send();
  });

  driftRutter(app, deps, broadcast);
  // ljudprogrammet bredvid motorn: tystnad, nivå, och start av kalibrering, karaoke och diskant (ljudprogram.ts)
  ljudprogram.rutter(app, deps.cfg);
  configRutter(app, deps.cfg);
  wifiRutter(app);

  const matare = new Matarflakt(app, deps);
  app.register(async (f) => {
    f.get("/ws", { websocket: true }, (sock: Telefon & { on(h: "message", fn: (raw: Buffer) => void): void; close(kod: number): void }, req) => {
      if (app.websocketServer.clients.size > MAX_TELEFONER) { sock.close(1013); return; }
      let sekund = 0, antal = 0;
      // Send initial state — effekt-katalogen (en sanningskälla för UI-listorna)
      // följt av configen.
      sock.send(JSON.stringify({ type: "effects", effects: EFFECT_META }));
      // lampkartans mått: sidan ritar med motorns tal (en källa)
      sock.send(JSON.stringify({ type: "lampmatt", platsCm: PLATS_CM, luckaCm: STALLNING_LUCKA_CM }));
      sock.send(configMsg(deps.cfg));
      matare.start();

      sock.on("message", (raw) => {
        const nu = performance.now();
        if (nu - sekund >= 1000) { sekund = nu; antal = 0; }
        if (++antal > MAX_PER_S) { if (antal === MAX_PER_S + 1) sock.close(1008); return; }
        let msg;
        try { msg = JSON.parse(raw.toString()); } catch { return; }
        if (!msg || typeof msg !== "object") return;
        try {
          // ägarens kod saknas eller har gått ut
          if (!pin.msg(msg, req.headers.cookie, req.socket.remoteAddress)) { sock.send('{"type":"pin"}'); return; }
          if (!utfor(msg, deps, sock)) return;
          deps.onConfigChanged?.();
          broadcast();   // Echo back — koalescerat: en långsam klient får bara den senaste configen.
        } catch (e) { logHealth("err", "sidan", `${String(msg.type).slice(0, 30)}: ${(e as Error).message}`); }
      });
    });
  });

  // :: och inte 0.0.0.0 (12-21, ägaren i ladan: "ja"): den tar både IPv4 och IPv6; hotspoten ger pi-dmx.local en IPv6-adress och 0.0.0.0
  // nekade den
  try { await app.listen({ port, host: "::" }); }
  catch (e) { await app.close(); throw e; }
  logHealth("info", "server", `HTTP redo på port ${port} (v${PKG_VERSION})`);

  return { app, broadcastConfig: broadcast };
}
