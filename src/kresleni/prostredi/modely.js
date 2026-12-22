// Malé modely slepené z barevných dílů do jedné geometrie, aby se daly kreslit po stovkách jedním voláním.
import * as T from '../../../vendor/three.min.js';

/** @param dily {[T.BufferGeometry, number][]} geometrie a její barva */
export function slep(dily) {
  const p = [], n = [], c = [], b = new T.Color();
  for (const [g0, barva] of dily) {
    const g = g0.index ? g0.toNonIndexed() : g0; b.set(barva);
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) c.push(b.r, b.g, b.b);
  }
  const g = new T.BufferGeometry();
  for (const [jm, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(jm, new T.Float32BufferAttribute(a, 3));
  return g;
}
export const kvadr = (x, y, z, sx, sy, sz) => new T.BoxGeometry(sx, sy, sz).translate(x, y, z);
const kuzel = (r, h, y, n = 7) => new T.ConeGeometry(r, h, n, 1, true).translate(0, y, 0), valec = (r1, r2, h, y, n = 6) => new T.CylinderGeometry(r1, r2, h, n, 1, true).translate(0, y, 0);
const SNIH = 0xf2f7ff;

/** Smrk se sněhem na větvích: bílý kužel leží na horní půlce každého zeleného patra. */
export const smrk = (zelen) => slep([[valec(0.3, 0.42, 1.8, 0.8, 5), 0x5b4030],
  ...[[2.5, 3.7, 3.2], [1.95, 3.2, 5.2], [1.35, 2.8, 7.1]].flatMap(([r, h, y]) => [[kuzel(r, h, y), zelen], [kuzel(r * 0.66, h * 0.62, y + h * 0.215), SNIH]])]);

export function balvan() {
  const g = new T.DodecahedronGeometry(1, 0), n = g.attributes.normal, c = new T.Color(), b = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) { c.set(n.getY(i) > 0.45 ? SNIH : 0x6b7286); b.set([c.r, c.g, c.b], i * 3); }
  return g.setAttribute('color', new T.BufferAttribute(b, 3));
}

/** Srub; okna jsou zvlášť, aby mohla svítit. Průčelí kouká po +Z. */
export function srub() {
  const stit = new T.Shape([[-3.4, 0], [3.4, 0], [0, 3.1]].map(([x, y]) => new T.Vector2(x, y))), d = [];
  for (let i = 0; i < 6; i++) d.push([kvadr(0, 0.25 + i * 0.5, 0, 6.6 + (i % 2) * 0.3, 0.46, 7.2 - (i % 2) * 0.3), i % 2 ? 0x8a5a38 : 0x7a4e30]);
  d.push([new T.ExtrudeGeometry(stit, { depth: 7, bevelEnabled: false }).translate(0, 3, -3.5), 0x8f6040]);
  for (const s of [1, -1]) d.push([new T.BoxGeometry(5.5, 0.24, 9).rotateZ(-s * 0.74).translate(s * 2.05, 4.62, 0), 0x4a3426], [new T.BoxGeometry(5.6, 0.5, 9.2).rotateZ(-s * 0.74).translate(s * 2.2, 4.95, 0), SNIH]);
  d.push([kvadr(1.6, 6.2, -1.6, 0.9, 2.2, 0.9), 0x6d6f7c], [kvadr(1.6, 7.4, -1.6, 1.15, 0.3, 1.15), SNIH], [kvadr(0, 1.1, 3.62, 1.3, 2.2, 0.16), 0x3d2a1e], [kvadr(0, 0.12, 4.6, 7.4, 0.24, 2.2), 0x6e4a31]);
  for (const x of [-3.4, 3.4]) d.push([kvadr(x, 1.5, 5.4, 0.2, 3, 0.2), 0x6e4a31]);
  return slep(d);
}
export const oknaSrubu = () => slep([[-2, 1.7, 3.64], [2, 1.7, 3.64]].map(([x, y, z]) => [kvadr(x, y, z, 1.2, 1.1, 0.1), 0xffffff]).concat([-1.8, 1.8].flatMap((z) => [-3.5, 3.5].map((x) => [kvadr(x, 1.7, z, 0.1, 1.1, 1.3), 0xffffff])), [[kvadr(0, 4.2, 3.56, 0.9, 0.9, 0.1), 0xffffff]]));

export function snehulak() {
  const k = (r, x, y, z) => new T.IcosahedronGeometry(r, 1).translate(x, y, z), cer = 0x23262f;
  return slep([[k(1.05, 0, 0.85, 0), SNIH], [k(0.76, 0, 2.25, 0), SNIH], [k(0.54, 0, 3.3, 0), SNIH], [new T.ConeGeometry(0.12, 0.8, 5).rotateX(Math.PI / 2).translate(0, 3.3, 0.8), 0xff8a2b],
    [valec(0.42, 0.42, 0.6, 4.05, 9), cer], [new T.CylinderGeometry(0.42, 0.42, 0.04, 9).translate(0, 4.35, 0), cer], [new T.CylinderGeometry(0.7, 0.7, 0.08, 9).translate(0, 3.77, 0), cer], [new T.TorusGeometry(0.56, 0.15, 5, 10).rotateX(Math.PI / 2).translate(0, 2.88, 0), 0xe5383b],
    ...[-0.2, 0.2].map((x) => [kvadr(x, 3.45, 0.48, 0.12, 0.12, 0.12), cer]), ...[2.05, 2.4].map((y) => [kvadr(0, y, 0.74, 0.13, 0.13, 0.1), cer]), ...[1, -1].map((s) => [new T.BoxGeometry(1.7, 0.09, 0.09).rotateZ(s * 0.45).translate(s * 1.35, 2.7, 0), 0x5b4030])]);
}

/** Kabinka lanovky zavěšená v počátku (lano je v y = 0). Lak je bílý, barvu dá instance. */
export const kabinka = () => slep([[kvadr(0, -0.9, 0, 0.12, 1.8, 0.12), 0x555b6b], [kvadr(0, -3, 0, 1.9, 1.1, 2.6), 0xffffff], [kvadr(0, -2.05, 0, 1.7, 0.9, 2.4), 0x22324a], [kvadr(0, -1.5, 0, 2, 0.22, 2.7), 0xffffff]]);
export const stozar = () => slep([[new T.CylinderGeometry(0.28, 0.5, 1, 6, 1, true).translate(0, 0.5, 0), 0x8a93a8]]);
