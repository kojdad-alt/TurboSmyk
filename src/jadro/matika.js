// Drobná matematika sdílená jádrem i kreslením. Bez závislostí, běží i v Node (testy).
export const TAU = Math.PI * 2;
export const omez = (v, a, b) => (v < a ? a : v > b ? b : v);
export const michej = (a, b, t) => a + (b - a) * t;
export const hladce = (a, b, v) => { const t = omez((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Úhel do intervalu (-PI, PI>. */
export const uhel = (a) => { a = (a + Math.PI) % TAU; if (a <= 0) a += TAU; return a - Math.PI; };
/** Vyhlazení nezávislé na FPS: podíl, o který se má hodnota za dt přiblížit k cíli. */
export const tlum = (rychlost, dt) => 1 - Math.exp(-rychlost * dt);
/** Opakovatelná náhoda (mulberry32), stejné semínko = stejná krajina i stejný závod. */
export function nahoda(seminko) {
  let a = seminko >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
