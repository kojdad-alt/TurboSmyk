// Pobřeží: pláž, zátoka s ostrovem, moře a stavby kolem (pobreziStavby.js).
import * as T from '../../../vendor/three.min.js';
import { nahoda, hladce, michej } from '../../jadro/matika.js';
import { Plochy, mat, hex } from '../plochy.js';
import { vytvorVodu } from './voda.js';
import { majak, pylon, molo, ruskeKolo, vesnice, lode, plaz, rackove } from './pobreziStavby.js';

const MORE = 0;
/** Ostrov s majákem: střed a poloosy. */
const OSTROV = { x: 276, z: 189, a: 96, b: 116 };
/** Kolik metrů je místo od břehu, kladně na pevnině. */
function pevnina(x, z) {
  const breh = 47 + 8 * Math.sin(z * 0.021 + 1) + 4 * Math.sin(z * 0.057) + 58 * Math.exp(-(((z - 296) / 46) ** 2)) - x;
  const ostrov = (1 - Math.hypot((x - OSTROV.x) / OSTROV.a, (z - OSTROV.z) / OSTROV.b) + 0.05 * Math.sin(Math.atan2(x - OSTROV.x, z - OSTROV.z) * 5)) * 95;
  return Math.max(breh, ostrov);
}

export function teren() {
  return (x, z, v) => {
    const p = pevnina(x, z), kopecek = 13 * hladce(44, 12, Math.hypot(x - OSTROV.x + 14, z - OSTROV.z));
    // na obzoru ve vnitrozemí se zvedají hory
    const hory = hladce(300, 520, p) * (52 + 26 * Math.sin(z * 0.019) + 15 * Math.sin(z * 0.047 + x * 0.02));
    const y = p > 0 ? michej(MORE - 0.5, Math.max(1.6, v.y) + kopecek + hory, hladce(0, 34, p)) : michej(MORE - 0.5, MORE - 9, hladce(0, 46, -p));
    return michej(v.y, y, hladce(3, 24, v.dz));   // silnice má pevnou zem i tam, kde by jinak bylo moře
  };
}

export function barvaZeme() {
  const pisek = hex(0xf2dba6), mokry = hex(0xd6b67c), skala = hex(0xb9ab94), s = new T.Color();
  return (c, a, b, d, r) => {
    const y = (a.y + b.y + d.y) / 3, vys = Math.max(a.y, b.y, d.y) - Math.min(a.y, b.y, d.y);
    s.copy(mokry).lerp(pisek, hladce(-0.2, 0.7, y)).multiplyScalar(0.96 + r() * 0.07);
    c.lerp(s, hladce(3.4, 1.7, y));
    if (vys > 5) c.lerp(s.copy(skala).multiplyScalar(0.9 + r() * 0.2), hladce(5, 8, vys));
  };
}

export function postav({ trat, P, vyska, hranice: h }) {
  const koren = new T.Group(), r = nahoda(515), pl = new Plochy(), y = (x, z) => vyska(x, z).y;
  const voda = vytvorVodu({ x0: 20, x1: h.x1 + 230, z0: h.z0 - 230, z1: h.z1 + 230, hladina: MORE, dno: y, barvy: [0x5fe0d2, 0x1583c9, 0xffffff] });
  const svetlo = majak(pl, [OSTROV.x - 14, y(OSTROV.x - 14, OSTROV.z) - 0.6, OSTROV.z]);
  for (const o of trat.def.ozdoby ?? []) if (o.typ === 'pylon') pylon(pl, trat, trat.sBodu(o.bod));
  const konec = molo(pl, { x: 40, z: -34, delka: 112, vyska: 2.7 }), kolo = ruskeKolo(pl, konec);
  vesnice(pl, vyska, h, r);
  plaz(pl, vyska, pevnina, r);
  const stavby = pl.sit(mat({ vertexColors: true, side: 2 })); stavby.castShadow = stavby.receiveShadow = true;
  const lo = lode(r), ra = rackove([[OSTROV.x - 14, 44, OSTROV.z], [110, 26, 10], [150, 24, 215]], r);
  koren.add(voda.koren, stavby, svetlo.koren, kolo.koren, lo.koren, ra.koren);
  return { koren, krok(cas, stred, kamera) { voda.krok(cas, kamera); svetlo.krok(cas); kolo.krok(cas); lo.krok(cas); ra.krok(cas); } };
}
