/** WIFI: telefonens hotspot som boxen ansluter till (uppdateringar), eller boxens eget nät. */
import type { FastifyInstance } from "fastify";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";

// 2026-10-04 (som lotus): git/nmcli asynkront - den synkrona varianten holl showens huvudtrad tills kommandot var klart nar
// nagon oppnade uppdaterings- eller wifi-panelen. Utan skal (nmcli far SSID/losenord fran anvandaren).
const execFileP = promisify(execFile);

// ---- WiFi / phone hotspot ------------------------------------------------
// The appliance has two network personalities, chosen at boot by
// autoconnect-priority: the user's phone hotspot (200, internet for updates
// and online features) wins over the own AP "pi-dmx" (100, offline gigs).
const HOTSPOT_CON = "phone-hotspot";
const nmcli = async (...args: string[]) =>
  (await execFileP("nmcli", args, { encoding: "utf8" })).stdout.trim();
const hotspotSsid = async (): Promise<string | null> => {
  try {
    const ssid = await nmcli("-g", "802-11-wireless.ssid", "con", "show", HOTSPOT_CON);
    return ssid || null;
  } catch { return null; }
};

export function wifiRutter(app: FastifyInstance): void {
  app.get("/wifi/status", async () => {
    try {
      const active = (await nmcli("-t", "-f", "NAME,DEVICE", "con", "show", "--active"))
        .split("\n").find((l) => l.endsWith(":wlan0"))?.split(":")[0] ?? null;
      return { active, apCon: active === "pi-dmx-ap", hotspotSsid: await hotspotSsid() };
    } catch (e) {
      return { error: (e as Error).message };
    }
  });

  app.post("/wifi/hotspot", async (req, reply) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const ssid = typeof b.ssid === "string" ? b.ssid.trim() : "";
    const password = typeof b.password === "string" ? b.password : "";
    if (ssid.length < 1 || ssid.length > 32)
      return reply.code(400).send({ error: "SSID måste vara 1–32 tecken" });
    if (password !== "" && (password.length < 8 || password.length > 63))
      return reply.code(400).send({ error: "Lösenord måste vara 8–63 tecken (eller tomt för öppet nät)" });
    try {
      try { await nmcli("con", "delete", HOTSPOT_CON); } catch { /* didn't exist */ }
      await nmcli("con", "add", "type", "wifi", "ifname", "wlan0",
        "con-name", HOTSPOT_CON, "ssid", ssid, "autoconnect", "yes");
      await nmcli("con", "modify", HOTSPOT_CON, "connection.autoconnect-priority", "200");
      if (password !== "") {
        await nmcli("con", "modify", HOTSPOT_CON,
          "802-11-wireless-security.key-mgmt", "wpa-psk",
          "802-11-wireless-security.psk", password);
      }
      return { saved: true, ssid };
    } catch (e) {
      return reply.code(500).send({ error: (e as Error).message });
    }
  });

  app.post("/wifi/hotspot/connect", async (_req, reply) => {
    if (!(await hotspotSsid())) return reply.code(400).send({ error: "Ingen hotspot sparad" });
    // Detached: switching wlan0 away from the AP kills this HTTP connection,
    // so fire-and-forget and let the client show its own guidance.
    spawn("nmcli", ["con", "up", HOTSPOT_CON], { detached: true, stdio: "ignore" })
      .on("error", (e) => console.error("[wifi] spawn:", (e as Error).message)).unref();
    return { switching: true };
  });

  app.delete("/wifi/hotspot", async (_req, reply) => {
    try {
      await nmcli("con", "delete", HOTSPOT_CON);
      return { deleted: true };
    } catch (e) {
      return reply.code(500).send({ error: (e as Error).message });
    }
  });
}
