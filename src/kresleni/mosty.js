// Mosty na zemi a nad vodou: všude, kde má trať úsek typu 'most' a prostředí záznam `most` v barvy.js. Bočnice, podhled a pilíře až na zem; pilíř nikdy nestojí na silnici pod mostem.
import { Plochy, mat, hex } from './plochy.js';
import { useky } from './prostredi/stavby.js';
import { omez } from '../jadro/matika.js';

/** Úseky daného typu jako [index prvního vzorku, počet vzorků]. */
export const najdiUseky = (trat, typ) => useky(trat, typ).map((u) => [Math.round(u[0].s / trat.krok), u.length]);

export function postavMosty(trat, P, vyska) {
  const M = P.most; if (!M) return null;
  const v = trat.vzorky, N = trat.pocet, pl = new Plochy(), bok = hex(M.bok), bok2 = hex(M.bok2 ?? M.bok), pil = hex(M.pilir), spod = hex(M.pilir).multiplyScalar(0.7), H = M.tloustka ?? 1.1;
  const b = (w, o, y) => [w.x + w.nx * o, y, w.z + w.nz * o], kraj = (w) => w.sirka / 2 + w.okraj + 0.5;
  /** Vede pod tímhle místem silnice? */
  const naSilnici = (x, z, y) => v.some((w) => w.y < y - 4 && Math.hypot(w.x - x, w.z - z) < w.sirka / 2 + w.okraj + 1.6);
  for (const [od, kolik] of najdiUseky(trat, 'most')) {
    for (let k = 0; k < kolik; k++) {
      const p = v[(od + k) % N], q = v[(od + k + 1) % N], a = kraj(p), c = kraj(q), yp = p.zaklad - 0.35, yq = q.zaklad - 0.35, col = Math.floor(k / 2) % 2 ? bok : bok2;
      pl.ctyr(b(p, a, yp + 0.4), b(p, a, yp - H), b(q, c, yq - H), b(q, c, yq + 0.4), col);
      pl.ctyr(b(p, -a, yp + 0.4), b(q, -c, yq + 0.4), b(q, -c, yq - H), b(p, -a, yp - H), col);
      pl.ctyr(b(p, a, yp - H), b(p, -a, yp - H), b(q, -c, yq - H), b(q, c, yq - H), spod);
    }
    // zábradlí: sloupky a dvě madla, aby byl vidět výhled
    const zab = hex(M.zabradli ?? M.bok), vyss = (w, s, dy) => b(w, s * (kraj(w) - 0.35), w.y + dy);
    for (let k = 0; k <= kolik; k += 2) {
      const p = v[(od + k) % N], q = v[(od + Math.min(k + 2, kolik)) % N];
      for (const s of [1, -1]) { pl.tram(vyss(p, s, -0.3), vyss(p, s, 1.35), 0.13, zab); if (k < kolik) for (const dy of [0.62, 1.22]) pl.tram(vyss(p, s, dy), vyss(q, s, dy), 0.1, zab); }
    }
    // opěry na koncích, ať pod silnicí není vidět díra
    for (const i of [od, od + kolik]) { const w = v[i % N], s = Math.atan2(w.tx, w.tz), do_ = i === od ? -1 : 1; pl.kvadr([w.x + w.tx * do_ * 3.4, w.zaklad - 8.2, w.z + w.tz * do_ * 3.4], [kraj(w) + 1.4, 7.8, 4], s, hex(M.opera ?? M.pilir)); }
    const roztec = M.roztec ?? 9;
    for (let k = Math.round(roztec / 2); k < kolik - 2; k += roztec) {
      const w = v[(od + k) % N], a = kraj(w) - 0.9, y = w.zaklad - 0.35 - H, paty = [1, -1].map((s) => { const o = s * (a + (M.rozkrok ?? 0)), x = w.x + w.nx * o, z = w.z + w.nz * o; return naSilnici(x, z, w.y) || naSilnici(w.x + w.nx * s * a, w.z + w.nz * s * a, w.y) ? null : [x, Math.min(vyska(x, z).y, M.dno ?? Infinity) - 2, z]; });
      const hlavy = [1, -1].map((s) => b(w, s * a, y)), r = M.sila ?? 0.7;
      paty.forEach((pa, i) => { if (pa) pl.tram(pa, hlavy[i], r, pil); });
      pl.tram(b(w, a + 0.6, y - 0.3), b(w, -a - 0.6, y - 0.3), r * 0.8, pil);
      if (M.vzpery && paty[0] && paty[1]) {
        // dřevěná koza: příčky a kříže mezi nohama po patrech
        const bod = (i, t) => paty[i].map((c, o) => c + (hlavy[i][o] - c) * t), pater = omez(Math.round((y - paty[0][1]) / 6), 1, 4);
        for (let n = 0; n < pater; n++) { const t0 = n / pater, t1 = (n + 1) / pater; pl.tram(bod(0, t0), bod(1, t1), 0.22, bok); pl.tram(bod(1, t0), bod(0, t1), 0.22, bok); if (n) pl.tram(bod(0, t0), bod(1, t0), 0.28, pil); }
      }
    }
  }
  if (!pl.p.length) return null;
  const m = pl.sit(mat({ vertexColors: true, side: 2 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
