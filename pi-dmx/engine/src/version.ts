import { readFileSync } from "node:fs";

// Version hämtas från package.json vid startup — ingen build-tid-magi, bara en
// synkron read en gång per process.
export let PKG_VERSION = "dev";
try {
  PKG_VERSION = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version || "dev";
} catch { /* dev-läge utan package.json bredvid dist/ */ }
