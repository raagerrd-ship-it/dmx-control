// LOGGBRYTAREN (samma som lotus PUT /api/debug/verbose): console.log/info är tysta vid start (ägaren: "inaktivera logg tills vi
// sager att vi ska kolla nagot") och kan slås på under drift utan omstart. Periodiska diagnosrader frågar isLogOn(), så att
// strängarna inte ens byggs när loggen är av. console.warn/error går alltid igenom.
const origLog = console.log, origInfo = console.info;
let on = false;
export function isLogOn(): boolean { return on; }
export function setLogOn(v: boolean): void {
  on = v;
  console.log = v ? origLog : () => {};
  console.info = v ? origInfo : () => {};
}
setLogOn(false);
console.warn('[quiet] console.log avstangd - PUT /api/debug/verbose {"enabled":true} slar pa');
