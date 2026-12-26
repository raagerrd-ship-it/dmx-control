/** TAKTMÄTNINGEN bor i analyserClock.ts. Den här filen är motorns och bänkarnas namn på den, plus DMX:s loggbrytare in i klockan. */
import { isLogOn } from "./quiet.js";
import { setClockLog } from "./analyserClock.js";
export { BeatFeed } from "./analyserClock.js";
setClockLog(isLogOn);
