// Společné skládání low-poly tvarů: trojúhelníky s barvou na vrchol a spojování hotových geometrií.
import * as T from '../../vendor/three.min.js';

export const hex = (h) => new T.Color(h);
export const mat = (o = {}) => new T.MeshStandardMaterial({ flatShading: true, roughness: 0.92, metalness: 0, ...o });

/** Skládá trojúhelníky s barvou na vrchol; každá plocha má vlastní vrcholy, takže hrany zůstanou ostré. */
export class Plochy {
  constructor() { this.p = []; this.c = []; }
  troj(a, b, c, col) { this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.c.push(col.r, col.g, col.b); }
  ctyr(a, b, c, d, col) { this.troj(a, b, c, col); this.troj(a, c, d, col); }
  /** Kvádr daný středem, polovičními rozměry a otočením kolem svislé osy. */
  kvadr([x, y, z], [a, b, c], smer, col, colVrch = col) {
    const s = Math.sin(smer), k = Math.cos(smer), B = (i, j, l) => [x + i * a * k + l * c * s, y + j * b, z - i * a * s + l * c * k];
    this.ctyr(B(-1, 1, -1), B(-1, 1, 1), B(1, 1, 1), B(1, 1, -1), colVrch);
    this.ctyr(B(-1, -1, -1), B(1, -1, -1), B(1, -1, 1), B(-1, -1, 1), col);
    for (const [i, l, i2, l2] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) this.ctyr(B(i, -1, l), B(i, 1, l), B(i2, 1, l2), B(i2, -1, l2), col);
  }
  /** Trám mezi dvěma body, čtvercový průřez. */
  tram(a, b, r, col) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new T.Vector3(0, 1, 0).cross(d); if (u.lengthSq() < 0.01) u.set(1, 0, 0); u.normalize();
    const w = new T.Vector3().crossVectors(d, u), B = (p, i, j) => [p[0] + (u.x * i + w.x * j) * r, p[1] + (u.y * i + w.y * j) * r, p[2] + (u.z * i + w.z * j) * r], R = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    R.forEach((p, i) => { const q = R[(i + 1) % 4]; this.ctyr(B(a, ...p), B(a, ...q), B(b, ...q), B(b, ...p), col); });
  }
  sit(m) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return new T.Mesh(g, m);
  }
}

export function spoj(casti) {
  const p = [], n = [];
  for (const g0 of casti) { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  return g;
}
