/**
 * OMOPTIMERING EFTER 100 ANROP. V8 optimerar annars om en funktion först efter 3000 anrop: computeBpm (4 Hz) tappar optimeringen på
 * sällsynta grenar och körde då otolkat i minuter och packade in varje flyttal. Mätt på PC: 450 till 185 kB/s skräp, ljuset
 * byte-identiskt. Flaggan läses vid varje beslut, så den verkar även när den sätts efter start, och den gäller hela processen (även
 * analysatorns worker). Importeras FÖRST i index.ts, så att den följer med dist/ utan att något på boxen behöver ändras.
 */
import { setFlagsFromString } from "node:v8";
setFlagsFromString("--invocation-count-for-turbofan=100");   // V8 12 och senare: Node 22 på datorn, Node 24 på boxen
