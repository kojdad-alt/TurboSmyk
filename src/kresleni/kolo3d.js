// Kolo o poloměru 1 a šířce 1 (na skutečnou velikost ho zvětší auto). Osa je X, vnější strana +X.
import * as T from '../../vendor/three.min.js';

const GUMA = 0x17191f, STENA = 0x23262e, TMA = 0x0c0e12;
/** Druhy ráfků: `p` = počet paprsků, `s` = jejich šířka u středu a u kraje, `v` = plný disk, `b` = barva. */
export const RAFKY = {
  hvezda: { p: 5, s: [0.2, 0.26], b: 0xd8dde6 }, sit: { p: 10, s: [0.07, 0.09], b: 0xe9c25a }, disk: { p: 6, s: [0.3, 0.54], b: 0xf4f6fa },
  plech: { p: 8, s: [0.26, 0.3], b: 0xeef1f5, stred: 0.34 }, ctyrka: { p: 4, s: [0.3, 0.24], b: 0x39414f, lem: 0xc9d0db }, vrtule: { p: 7, s: [0.12, 0.24], b: 0xff8a1f, sikmo: 0.32 },
};
export const DRUHY_KOL = Object.keys(RAFKY);

export function kolo(druh, { spunty = false } = {}) {
  const R = RAFKY[druh] ?? RAFKY.hvezda, p = [], n = [], c = [], N = 16, RF = spunty ? 0.56 : 0.66, C = new T.Color();
  const bod = (q, x, f) => [x, Math.sin(f) * q, Math.cos(f) * q];
  const troj = (a, b, d, barva, ven) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = Math.hypot(...k); if (m < 1e-9) return;
    const s = k[0] * ven[0] + k[1] * ven[1] + k[2] * ven[2] < 0 ? -1 : 1; C.set(barva);
    for (const q of s > 0 ? [a, b, d] : [a, d, b]) { p.push(...q); n.push(k[0] / m * s, k[1] / m * s, k[2] / m * s); c.push(C.r, C.g, C.b); }
  };
  const ctyr = (a, b, d, e, barva, ven) => { troj(a, b, d, barva, ven); troj(a, d, e, barva, ven); };
  const prstenec = (q1, x1, q2, x2, barva, dovnitr = false) => { for (let i = 0; i < N; i++) { const f = i / N * 2 * Math.PI, g = (i + 1) / N * 2 * Math.PI, m = (f + g) / 2, k = dovnitr ? -1 : 1, dq = q2 - q1, dx = x2 - x1; ctyr(bod(q1, x1, f), bod(q1, x1, g), bod(q2, x2, g), bod(q2, x2, f), barva, Math.abs(dx) > Math.abs(dq) ? bod(k, 0, m) : [x1 + x2 >= 0 ? 1 : -1, 0, 0]); } };
  // guma, lem a černá hloubka za paprsky
  prstenec(RF, 0.47, 0.9, 0.5, STENA); prstenec(0.9, 0.5, 1, 0.36, GUMA); prstenec(1, 0.36, 1, -0.36, GUMA); prstenec(1, -0.36, 0.9, -0.5, GUMA); prstenec(0.9, -0.5, 0, -0.47, TMA);
  prstenec(RF, 0.47, RF - 0.08, 0.5, R.lem ?? R.b); prstenec(RF - 0.08, 0.5, RF - 0.08, 0.2, TMA, true); prstenec(RF - 0.08, 0.2, 0, 0.2, TMA);
  if (spunty) for (let i = 0; i < 12; i++) for (const x of [-0.26, 0.26]) { const f = (i + (x > 0 ? 0.5 : 0)) / 12 * 2 * Math.PI, d = 0.12, v = [bod(1.09, x - 0.19, f - d), bod(1.09, x + 0.19, f - d), bod(1.09, x + 0.19, f + d), bod(1.09, x - 0.19, f + d)], w = [bod(0.98, x - 0.19, f - d * 1.3), bod(0.98, x + 0.19, f - d * 1.3), bod(0.98, x + 0.19, f + d * 1.3), bod(0.98, x - 0.19, f + d * 1.3)]; ctyr(...v, STENA, bod(1, 0, f)); for (let k = 0; k < 4; k++) { const l = (k + 1) % 4, s = [0, 1, 2].map((o) => (v[k][o] + v[l][o]) / 2 - (v[0][o] + v[1][o] + v[2][o] + v[3][o]) / 4); ctyr(v[k], v[l], w[l], w[k], GUMA, s); } }
  // paprsky a střed
  for (let i = 0; i < R.p; i++) {
    const f = (i + 0.5) / R.p * 2 * Math.PI, K = RF - 0.05, [a, b] = [R.s[0] / 2, R.s[1] / 2], g = f + (R.sikmo ?? 0), os = (q, w, h, x) => [x, Math.sin(h) * q + Math.cos(h) * w, Math.cos(h) * q - Math.sin(h) * w];
    const q = [os(0.08, -a, f, 0.44), os(0.08, a, f, 0.44), os(K, b, g, 0.47), os(K, -b, g, 0.47)], w = q.map((v) => [0.26, v[1], v[2]]);
    ctyr(...q, R.b, [1, 0, 0]);
    const st = [0, 1, 2].map((o2) => (q[0][o2] + q[1][o2] + q[2][o2] + q[3][o2]) / 4); for (const [k, l] of [[0, 3], [1, 2]]) ctyr(q[k], q[l], w[l], w[k], R.b, [0, (q[k][1] + q[l][1]) / 2 - st[1], (q[k][2] + q[l][2]) / 2 - st[2]]);
  }
  const st = R.stred ?? 0.2; prstenec(st, 0.5, 0, 0.53, R.lem ?? R.b); prstenec(st, 0.5, st, 0.3, R.b);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
}
