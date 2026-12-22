// Terén pro horskou trať: patra vracejících se zatáček plynule propojí svahem, kolem nich zvedne štíty a pod ledem vyhloubí jezero.
import { hladce, michej, nahoda } from '../../jadro/matika.js';
import * as T from '../../../vendor/three.min.js';

/** Ostré hřebeny: součet několika „zlomených“ vln s náhodným natočením. */
function hrebeny(r) {
  const v = Array.from({ length: 5 }, (_, i) => { const u = r() * 6.28, f = 0.0085 * (1 + i * 0.95); return [Math.cos(u) * f, Math.sin(u) * f, r() * 6.28, 1 / (1 + i * 0.9)]; }), W = v.reduce((s, a) => s + a[3], 0);
  return (x, z) => v.reduce((s, [a, b, c, w]) => s + (1 - Math.abs(Math.sin(x * a + z * b + c))) * w, 0) / W;
}

/** Výška hladiny pod ledem = nejnižší místo silnice přes jezero. */
export const hladinaLedu = (trat) => Math.min(...trat.vzorky.filter((b) => b.usek === 'led').map((b) => b.y));

export function terenHor(trat, P) {
  const n = hrebeny(nahoda((trat.def.seminko ?? 1) + 5)), body = trat.vzorky.filter((_, i) => i % 2 === 0), hladina = hladinaLedu(trat);
  const x = trat.vzorky.map((b) => b.x), z = trat.vzorky.map((b) => b.z), sx = (Math.min(...x) + Math.max(...x)) / 2, sz = (Math.min(...z) + Math.max(...z)) / 2, R = Math.max(Math.max(...x) - sx, Math.max(...z) - sz);
  return (px, pz, v) => {
    let suma = 0, vaha = 0, dLed = Infinity, dSilnice = Infinity;
    for (const b of body) {
      const dx = px - b.x, dz = pz - b.z, q = dx * dx + dz * dz, w = 1 / (q + 2) ** 3, podel = Math.max(-4, Math.min(4, dx * b.tx + dz * b.tz));
      // čím blíž silnici, tím přesněji ji terén kopíruje; na půl cesty mezi patry je z toho svah
      suma += (b.y + podel * b.sklon) * w; vaha += w;
      const e = Math.sqrt(q); if (b.usek === 'led') { if (e < dLed) dLed = e; } else if (e < dSilnice) dSilnice = e;
    }
    const d = v.d, hr = n(px, pz), kraj = hladce(R * 0.35, R * 1.25, Math.hypot(px - sx, pz - sz));
    const y = suma / vaha - 0.55 + hladce(9, 150, d) * P.kopcovitost * michej(0.34, 1, kraj) * (0.15 + 1.1 * hr * hr) + hladce(5, 22, d) * hr * 5;
    v.jezero = (1 - hladce(40, 66, dLed + (hr - 0.5) * 30)) * hladce(16, 40, dSilnice);
    return michej(y, hladina - 1.8, v.jezero);
  };
}

/** Na prudkém svahu se sníh neudrží a vykoukne skála. */
export function skalaVeSvahu(P) {
  const skala = P.skala.map((h) => new T.Color(h)), u = new T.Vector3(), w = new T.Vector3();
  return (c, a, b, d, r) => { if (u.set(b.x - a.x, b.y - a.y, b.z - a.z).cross(w.set(d.x - a.x, d.y - a.y, d.z - a.z)).normalize().y < 0.78 + r() * 0.06) c.copy(skala[(r() * 3) | 0]); };
}
