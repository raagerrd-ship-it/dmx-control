/**
 * FELGRÄNSEN: ett fel i ett steg som körs om och om igen (en ruta, ett ljudhopp, sidans mätare) får inte fälla motorn, för en omstart
 * är några sekunders mörker. Felet skrivs i hälsologgen, samma fel högst en gång per 10 s, med antalet. Går `geUpp` steg i rad fel kastas felet
 * vidare: motorn faller och systemd startar om den, i stället för att ljuset står still.
 */
import { logHealth } from "./healthLog.js";

const LOGG_MS = 10_000;

export class Felgrans {
  private iRad = 0;
  private olagda = 0;   // fel sedan förra raden i loggen
  private nastaLogg = 0;
  private sistaText = "";

  /** vad = stegets namn i loggen. geUpp = så många fel i rad innan motorn faller; utan det faller den aldrig. */
  constructor(private readonly tag: string, private readonly vad: string, private readonly geUpp = Infinity) {}

  ok(): void { this.iRad = 0; }

  fel(e: unknown): void {
    this.iRad++;
    this.olagda++;
    const nu = performance.now(), slut = this.iRad >= this.geUpp, text = String((e as Error)?.message ?? e);
    if (slut || nu >= this.nastaLogg || text !== this.sistaText) {
      this.sistaText = text;
      this.nastaLogg = nu + LOGG_MS;
      const antal = slut ? `${this.iRad} i rad, motorn startas om` : `${this.olagda} sedan sist`;
      this.olagda = 0;
      logHealth("err", this.tag, `fel i ${this.vad} (${antal}): ${(e as Error)?.stack ?? e}`);
    }
    if (slut) throw e;
  }
}
