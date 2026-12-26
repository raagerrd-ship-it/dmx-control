/** INSTÄLLNINGARNA SOM FIL: ladda ner, läsa in och fabriksåterställa. */
import type { FastifyInstance } from "fastify";
import { spawn } from "node:child_process";
import { copyFileSync, writeFileSync } from "node:fs";
import type { EngineConfig } from "./config.js";
import { defaultConfig } from "./config.js";
import { logHealth } from "./healthLog.js";
import { MAX_ENHETER, sanitizeFixtures } from "./webbLampor.js";
import { PKG_VERSION } from "./version.js";

const CFG_PATH = process.env.CONFIG_PATH ?? "/var/lib/audio-dmx-engine/config.json";

export function configRutter(app: FastifyInstance, cfg: EngineConfig): void {
  // ---- Config export / import ---------------------------------------------
  // Ägaren kan ladda ner config.json som backup och ladda upp igen — så en
  // brickad enhet kan återskapas på 30 s utan att paras om alla lampor/BLE.
  app.get("/api/config/export", async (_req, reply) => {
    // Strippa transienta fält (samma som persist.ts) så exporten är ren.
    // replicateToken strippas OCKSA: exporten ar en fil agaren delar och sparar,
    // och en API-nyckel i klartext dar ar en lackande hemlighet som overlever
    // langt efter att den glomts bort. Den bor bara i configen pa Pi:n.
    const { identify: _1, beat: _2, beatErr: _3, fogTrigger: _4, walkTest: _5, calTest: _6, levelTest: _10, replicateToken: _7,
            acrKey: _8, acrSecret: _9, ...persist } = cfg as any;
    const body = JSON.stringify({ version: PKG_VERSION, exportedAt: new Date().toISOString(), config: persist }, null, 2);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    return reply
      .header("content-type", "application/json")
      .header("content-disposition", `attachment; filename="pi-dmx-config-${stamp}.json"`)
      .send(body);
  });

  app.post("/api/config/import", async (req, reply) => {
    // Accepterar antingen { config: {...} } (från vår export) eller ett rått
    // config-objekt (för händigt manuellt bruk). Skriver till samma sökväg
    // som persist.ts men går förbi debouncern → syns direkt efter restart.
    const body = req.body as any;
    const incoming = body && typeof body === "object"
      ? (body.config && typeof body.config === "object" ? body.config : body)
      : null;
    if (!incoming || typeof incoming !== "object") {
      return reply.code(400).send({ error: "invalid JSON body" });
    }
    // Grov sanity check: måste ha en fixtures-array (matchar persist.ts).
    if (!Array.isArray(incoming.fixtures)) {
      return reply.code(400).send({ error: "config saknar fixtures[]" });
    }
    // Samma kontroll som när lamporna sparas från sidan, och varje känt fält ska ha rätt sort: motorn startar om på filen.
    const lampor = sanitizeFixtures(incoming.fixtures);
    if (!lampor) return reply.code(400).send({ error: `en enhet i filen är trasig, eller så är de fler än ${MAX_ENHETER}` });
    const sort = (v: unknown) => Array.isArray(v) ? "lista" : v === null ? "null" : typeof v;
    const trasigt = Object.entries(defaultConfig).find(([k, v]) => v !== null && k in incoming && !(k === "modeButton" && incoming[k] === null) && sort(incoming[k]) !== sort(v));
    if (trasigt) return reply.code(400).send({ error: `fältet ${trasigt[0]} i filen är trasigt` });
    incoming.fixtures = lampor;
    try {
      // Behåll nuvarande som .import-<ts>-backup ifall användaren ångrar sig.
      try {
        const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
        copyFileSync(CFG_PATH, `${CFG_PATH}.import-${ts}.bak`);
      } catch { /* first import, no prior */ }
      writeFileSync(CFG_PATH, JSON.stringify(incoming, null, 2), "utf8");
      logHealth("info", "config", "importerad — startar om motorn");
      // Motorn läser config i startup → begär restart. Detached så vi hinner svara.
      spawn("systemd-run", ["--unit=pi-dmx-restart", "--collect", "--quiet",
        "systemctl", "restart", "audio-dmx-engine"], { detached: true, stdio: "ignore" })
        .on("error", (e) => console.error("[import] restart spawn:", (e as Error).message)).unref();
      return reply.send({ imported: true, restarting: true });
    } catch (e) {
      logHealth("err", "config", `import misslyckades: ${(e as Error).message}`);
      return reply.code(500).send({ error: (e as Error).message });
    }
  });

  // Fabriks-reset: flytta undan configen (BEHÅLL den som .factory-<ts> för
  // återhämtning om ägaren ångrar sig), tvinga en systemd-restart så motorn
  // laddar defaults. Fixtures FÖRSVINNER — det är hela poängen med reset.
  app.post("/factory-reset", async (_req, reply) => {
    try {
      const ts = new Date().toISOString().replace(/[:.]/g, "-");
      spawn("sh", ["-c", `mv -f ${CFG_PATH} ${CFG_PATH}.factory-${ts} 2>/dev/null; mv -f ${CFG_PATH}.bak ${CFG_PATH}.bak.factory-${ts} 2>/dev/null; systemctl restart audio-dmx-engine`], { detached: true, stdio: "ignore" })
        .on("error", (e) => console.error("[factory-reset] spawn:", (e as Error).message)).unref();
      logHealth("warn", "config", "fabriks-reset — motorn startas om");
      return reply.send({ started: true });
    } catch (e) {
      logHealth("err", "config", `fabriks-reset misslyckades: ${(e as Error).message}`);
      return reply.code(500).send({ error: (e as Error).message });
    }
  });
}
