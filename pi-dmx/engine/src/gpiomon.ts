/** BOXENS INGÅNGAR genom `gpiomon` (libgpiod v1, apt install gpiod): ett eget program per knapp eller vred, inget eget tillägg till node.
 *  Varje rad det skriver lämnas till rad(). Dör det, eller går det inte att starta, startas det igen efter 2 s. */
import { spawn, type ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";

const IGEN_MS = 2000;

/** Avger "stderr" (text) och "exit" (slutkod). */
export abstract class Gpiomon extends EventEmitter {
  private proc: ChildProcess | null = null;
  private stopped = false;

  /** argument = gpiomons argument, flankerna läggs till. */
  constructor(private readonly argument: string[]) { super(); }
  protected abstract rad(rad: string): void;

  start(): void { this.stopped = false; this.kor(); }
  stop(): void {
    this.stopped = true;
    this.proc?.kill("SIGTERM");
    this.proc = null;
  }

  /** --line-buffered: i ett rör håller gpiomon annars på raderna tills 4 kB är fulla, och en knapptryckning är 4 byte. */
  private kor(): void {
    const p = spawn("gpiomon", ["--line-buffered", "--rising-edge", "--falling-edge", ...this.argument], { stdio: ["ignore", "pipe", "pipe"] });
    this.proc = p;
    let buf = "";
    p.stdout.on("data", (b) => {
      buf += b.toString();
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const rad = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (rad) this.rad(rad);
      }
    });
    p.stderr.on("data", (b) => { const s = b.toString().trim(); if (s) this.emit("stderr", s); });
    const igen = () => { if (!this.stopped) setTimeout(() => { if (!this.stopped) this.kor(); }, IGEN_MS); };
    p.on("exit", (kod) => { this.emit("exit", kod); igen(); });
    // 'error' = gpiomon saknas eller gick inte att starta: utan lyssnaren kraschar motorn, och 'exit' kommer inte
    p.on("error", (e) => { this.emit("stderr", `spawn: ${e.message}`); igen(); });
  }
}
