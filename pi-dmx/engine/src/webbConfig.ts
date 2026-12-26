/** INSTÄLLNINGARNA SOM FIL: ladda ner, läsa in och fabriksåterställa. */
import type { FastifyInstance } from "fastify";
import { spawn } from "node:child_process";
import { copyFileSync } from "node:fs";
import type { EngineConfig } from "./config.js";
import { defaultConfig } from "./config.js";
import { logHealth } from "./healthLog.js";
import { CONFIG_PATH, ersattConfig, lasSparning, slappSparning, utanOvergaende } from "./persist.js";
import { MAX_ENHETER, sanitizeFixtures } from "./webbLampor.js";
import { PKG_VERSION } from "./version.js";

/** Startar om motorn genom ett eget program, så att svaret hinner fram. Går det inte att starta fortsätter motorn och sparar som vanligt. */
function startaOm(program: string, argument: string[], vem: string): void {
  spawn(program, argument, { detached: true, stdio: "ignore" })
    .on("error", (e) => { slappSparning(); console.error(`[${vem}] spawn:`, e.message); })
    .on("exit", (kod) => { if (kod) { slappSparning(); console.error(`[${vem}] omstarten gick inte: slutkod ${kod}`); } }).unref();
}

export function configRutter(app: FastifyInstance, cfg: EngineConfig): void {
  // ---- Config export / import ---------------------------------------------
  // Ägaren kan ladda ner config.json som backup och ladda upp igen — så en
  // brickad enhet kan återskapas på 30 s utan att paras om alla lampor/BLE.
  app.get("/api/config/export", async (_req, reply) => {
    // replicateToken strippas: exporten ar en fil agaren delar och sparar,
    // och en API-nyckel i klartext dar ar en lackande hemlighet som overlever
    // langt efter att den glomts bort. Den bor bara i configen pa Pi:n.
    const { replicateToken: _1, acrKey: _2, acrSecret: _3, ...persist } = utanOvergaende(cfg) as Record<string, unknown>;
    const body = JSON.stringify({ version: PKG_VERSION, exportedAt: new Date().toISOString(), config: persist }, null, 2);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    return reply
      .header("content-type", "application/json")
      .header("content-disposition", `attachment; filename="pi-dmx-config-${stamp}.json"`)
      .send(body);
  });

  app.post("/api/config/import", async (req, reply) => {
    // Accepterar antingen { config: {...} } (från vår export) eller ett rått
    // config-objekt (för händigt manuellt bruk). Motorn läser
    // filen när den startar om, och sparar inget eget dit innan dess.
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
        copyFileSync(CONFIG_PATH, `${CONFIG_PATH}.import-${ts}.bak`);
      } catch { /* first import, no prior */ }
      await ersattConfig(incoming);
      logHealth("info", "config", "importerad — startar om motorn");
      startaOm("systemd-run", ["--unit=pi-dmx-restart", "--collect", "--quiet", "systemctl", "restart", "audio-dmx-engine"], "import");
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
      await lasSparning();   // annars skriver motorn tillbaka de gamla inställningarna när den stoppas
      startaOm("sh", ["-c", `mv -f ${CONFIG_PATH} ${CONFIG_PATH}.factory-${ts} 2>/dev/null; mv -f ${CONFIG_PATH}.bak ${CONFIG_PATH}.bak.factory-${ts} 2>/dev/null; systemctl restart audio-dmx-engine`], "factory-reset");
      logHealth("warn", "config", "fabriks-reset — motorn startas om");
      return reply.send({ started: true });
    } catch (e) {
      logHealth("err", "config", `fabriks-reset misslyckades: ${(e as Error).message}`);
      return reply.code(500).send({ error: (e as Error).message });
    }
  });
}
