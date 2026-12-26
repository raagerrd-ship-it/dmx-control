/** 1AN-3AN-STILEN (ägaren 11-19): det en effekt gör på taktens etta gör trean på andra halvan - förväxlas 1 och 3 byter bara halvorna plats. */
export const halva = (lamp: number, n: number) => n < 2 ? -1 : lamp < n / 2 ? 0 : 1;
export const ettaTrea = (beatIdx: number, g: number) => {
  const b = ((beatIdx % 4) + 4) % 4;
  return g < 0 ? b === 0 || b === 2 : b === 2 * g;
};
/** VÄXELN (1an-3an 11-20) för effekter som växlar två grupper varje slag: grupp 0 på 1 och 4, grupp 1 på 2 och 3 - ettan och trean på olika lampor. */
export const vaxel = (beatIdx: number) => (beatIdx ^ (beatIdx >> 1)) & 1;
