// Geometrie trati: uzavřená Catmull-Rom křivka z řídicích bodů, navzorkovaná rovnoměrně po ~KROK metrech.
// Souřadnice: x a z = půdorys, y = výška. Směr h míří na (sin h, cos h), kladné „bok“ = vlevo od osy.
import { omez, michej, hladce } from './matika.js';

export const KROK = 2;

const cr = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/**
 * @param {{id:string, body:number[][], sirka?:number, okraj?:number, useky?:object[], skoky?:object[]}} def  bod = [x, z, výška=0, šířka=def.sirka]
 *   useky: [{ od, do, typ, okraj?, povrch? }]  zvláštní kus trati („most“, „tunel“, „kanon“) od bodu do bodu, může být i zlomek a mít užší krajnici
 *          povrch = násobek přilnavosti (1 = asfalt, 0.4 = led)
 *   skoky: [{ bod, posun?, delka, vyska }]  skokanský můstek, jehož hrana je u daného řídicího bodu (posunutá o `posun` metrů)
 */
export function vytvorTrat(def) {
  const S = def.sirka ?? 15;
  const okraj = def.okraj ?? 8;
  const B = def.body.map((b) => [b[0], b[1], b[2] ?? 0, b[3] ?? S]);
  const n = B.length;
  // 1) husté vzorky křivky, 2) přepočet na stejnou vzdálenost
  const huste = [];
  for (let i = 0; i < n; i++) {
    const p = [B[(i + n - 1) % n], B[i], B[(i + 1) % n], B[(i + 2) % n]];
    for (let k = 0; k < 60; k++) huste.push([0, 1, 2, 3].map((o) => cr(p[0][o], p[1][o], p[2][o], p[3][o], k / 60)));
  }
  const s = [0];
  for (let i = 1; i <= huste.length; i++) {
    const a = huste[i - 1], b = huste[i % huste.length];
    s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const delka = s[huste.length];
  const pocet = Math.round(delka / KROK);
  const krok = delka / pocet;
  const v = [];
  for (let i = 0, j = 0; i < pocet; i++) {
    const cil = i * krok;
    while (s[j + 1] < cil) j++;
    const t = (cil - s[j]) / (s[j + 1] - s[j] || 1);
    const a = huste[j], b = huste[(j + 1) % huste.length];
    v.push({ x: michej(a[0], b[0], t), z: michej(a[1], b[1], t), y: michej(a[2], b[2], t), sirka: michej(a[3], b[3], t), povrch: 1 });
  }
  for (const u of def.useky ?? []) {
    // číslo bodu se převede na metry, aby úsek zůstal na místě i po doladění trati
    const a = s[Math.round(u.od * 60)], b = s[Math.round(u.do * 60)];
    for (let i = 0; i < pocet; i++) { const m = i * krok; if (a <= b ? m >= a && m <= b : m >= a || m <= b) { v[i].usek = u.typ; v[i].povrch = u.povrch ?? 1; } }
  }
  const M = (i) => ((i % pocet) + pocet) % pocet;
  /** Vzdálenost řídicího bodu od startu po ose. */
  const sBodu = (k) => s[Math.round((((k % n) + n) % n) * 60)];
  for (const b of v) { b.okraj = okraj; b.zaklad = b.y; b.rampa = 0; }
  for (const u of def.useky ?? []) if (u.okraj !== undefined) {
    const od = Math.round(sBodu(u.od) / krok), kolik = M(Math.round(sBodu(u.do) / krok) - od), nabeh = 8;
    // krajnice se zužuje plynule ještě před úsekem, ať auto nenarazí do rohu svodidla
    for (let k = -nabeh; k <= kolik + nabeh; k++) { const p = v[M(od + k)], ven = Math.max(0, -k, k - kolik) / nabeh; p.okraj = Math.min(p.okraj, michej(u.okraj, okraj, hladce(0, 1, ven))); }
  }
  for (const u of def.skoky ?? []) {
    const hrana = Math.round((sBodu(u.bod) + (u.posun ?? 0)) / krok), kolik = Math.round(u.delka / krok);
    for (let k = 0; k <= kolik; k++) { const p = v[M(hrana - k)], t = 1 - k / kolik; p.y += u.vyska * t ** 1.6; p.rampa = t; }
    v[M(hrana)].hrana = true;
  }
  for (let i = 0; i < pocet; i++) {
    const a = v[M(i - 1)], b = v[M(i + 1)];
    const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    v[i].tx = (b.x - a.x) / d;
    v[i].tz = (b.z - a.z) / d;
    v[i].nx = v[i].tz;
    v[i].nz = -v[i].tx;
    // na hraně můstku se sklon bere jen z jedné strany: auto musí odletět směrem, kterým můstek stoupá
    v[i].sklon = v[i].hrana ? (v[i].y - a.y) / krok : a.hrana ? (b.y - v[i].y) / krok : (b.y - a.y) / d;
    v[i].s = i * krok;
  }
  for (let i = 0; i < pocet; i++) {
    const a = v[M(i - 2)], b = v[M(i + 2)];
    // znaménko: kladná křivost = zatáčka vlevo
    v[i].krivost = Math.asin(omez(a.tz * b.tx - a.tx * b.tz, -1, 1)) / (4 * krok);
  }

  /** Nejbližší místo osy. `napoveda` = index z minula, hledá se jen kolem něj (mimoúrovňové křížení, rychlost). */
  function najdi(x, z, napoveda = -1) {
    let nej = -1, nejD = Infinity;
    const zkus = (i) => { const b = v[M(i)], d = (b.x - x) ** 2 + (b.z - z) ** 2; if (d < nejD) { nejD = d; nej = M(i); } };
    if (napoveda >= 0) for (let k = -14; k <= 14; k++) zkus(napoveda + k);
    if (nej < 0 || nejD > 45 * 45) for (let i = 0; i < pocet; i++) zkus(i);
    const b = v[nej];
    const podel = omez((x - b.x) * b.tx + (z - b.z) * b.tz, -krok, krok);
    const c = v[M(nej + (podel >= 0 ? 1 : -1))], t = Math.abs(podel) / krok;
    const nx = michej(b.nx, c.nx, t), nz = michej(b.nz, c.nz, t), d = Math.hypot(nx, nz) || 1;
    const ox = michej(b.x, c.x, t), oz = michej(b.z, c.z, t);
    return {
      i: nej, s: (b.s + podel + delka) % delka, bok: ((x - ox) * nx + (z - oz) * nz) / d,
      y: michej(b.y, c.y, t), sklon: michej(b.sklon, c.sklon, t), sirka: michej(b.sirka, c.sirka, t), okraj: michej(b.okraj, c.okraj, t),
      krivost: michej(b.krivost, c.krivost, t), povrch: michej(b.povrch, c.povrch, t), nx: nx / d, nz: nz / d, tx: -nz / d, tz: nx / d,
    };
  }

  /** Bod na ose ve vzdálenosti s od startu, posunutý o bok do strany. */
  function bod(sx, bok = 0) {
    const p = (((sx % delka) + delka) % delka) / krok, i = Math.floor(p), t = p - i, a = v[M(i)], b = v[M(i + 1)];
    const nx = michej(a.nx, b.nx, t), nz = michej(a.nz, b.nz, t);
    return { x: michej(a.x, b.x, t) + nx * bok, z: michej(a.z, b.z, t) + nz * bok, y: michej(a.y, b.y, t),
      smer: Math.atan2(michej(a.tx, b.tx, t), michej(a.tz, b.tz, t)), krivost: michej(a.krivost, b.krivost, t), sirka: michej(a.sirka, b.sirka, t) };
  }

  return { id: def.id, def, vzorky: v, pocet, krok, delka, okraj, najdi, bod, sBodu };
}
