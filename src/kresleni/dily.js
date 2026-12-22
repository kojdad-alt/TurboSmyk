// Stavebnice low-poly modelů: z krátkých zápisů (viz data/modely.js) skládá trojúhelníky a slučuje je podle materiálu.
// Celé auto je tak jen pár kreslicích volání, ať má dílů, kolik chce.
import * as T from '../../vendor/three.min.js';

/** Názvy barev v receptech (nebo rovnou číslo barvy) → do které sloučené sítě díl patří a jakou má barvu na vrcholech. */
export const LATKY = {
  lak: ['lak'], sklo: ['sklo'], svetlo: ['svetlo'], brzda: ['brzda'], pruh: ['pruh'],
  tmavy: ['detail', 0x1d2028], cerny: ['detail', 0x0d0f13], chrom: ['detail', 0xc3cad4], sedy: ['detail', 0x6d7582], bila: ['detail', 0xf2f4f7],
  oranz: ['detail', 0xff8a1f], zluta: ['detail', 0xffcf33], cervena: ['detail', 0xe5383b], kurka: ['detail', 0xb8692b], kurka2: ['detail', 0xd9934a], strida: ['detail', 0xf3d9a0],
};

const od = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kriz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mezi = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const jednotkovy = (v) => { const d = Math.hypot(...v) || 1; return v.map((x) => x / d); };
const stredBodu = (b) => b.reduce((s, p) => [s[0] + p[0] / b.length, s[1] + p[1] / b.length, s[2] + p[2] / b.length], [0, 0, 0]);
const naopak = (p) => [-p[0], p[1], p[2]];

export class Stavebnice {
  constructor() { this.site = new Map(); this.trupy = []; }

  /** Rovinný mnohoúhelník. Strana se pozná sama: ven je pryč od bodu `stred`, takže zápis nemusí hlídat pořadí. */
  plocha(latka, body, stred) {
    const [sit, barva] = typeof latka === 'number' ? ['detail', latka] : LATKY[latka] ?? LATKY.tmavy;
    let s = this.site.get(sit); if (!s) this.site.set(sit, (s = { p: [], n: [], c: [] }));
    const c = new T.Color(barva ?? 0xffffff);
    for (let i = 1; i < body.length - 1; i++) {
      let tr = [body[0], body[i], body[i + 1]], n = kriz(od(tr[1], tr[0]), od(tr[2], tr[0]));
      if (Math.hypot(...n) < 1e-7) continue;
      n = jednotkovy(n);
      const v = od(stredBodu(tr), stred);
      if (n[0] * v[0] + n[1] * v[1] + n[2] * v[2] < 0) { tr = [tr[0], tr[2], tr[1]]; n = n.map((x) => -x); }
      for (const b of tr) { s.p.push(...b); s.n.push(...n); s.c.push(c.r, c.g, c.b); }
    }
  }
  /** Výřez čtyřúhelníku (okno, světlo, nálepka) kousek nad plochou. u = od a k b, v = od a k d. */
  vyrez(latka, [a, b, c, d], [u0, u1, v0, v1], stred, nad = 0.012) {
    const bod = (u, v) => mezi(mezi(a, b, u), mezi(d, c, u), v), q = [bod(u0, v0), bod(u1, v0), bod(u1, v1), bod(u0, v1)];
    let n = jednotkovy(kriz(od(q[1], q[0]), od(q[3], q[0]))); const v = od(stredBodu(q), stred);
    if (n[0] * v[0] + n[1] * v[1] + n[2] * v[2] < 0) n = n.map((x) => -x);
    this.plocha(latka, q.map((p) => p.map((x, i) => x + n[i] * nad)), stred);
  }

  /** Trup z příčných řezů zezadu dopředu: [z, yDole, yPas, yHore, půlšířka dole, v pase, nahoře]. */
  trup(latka, rezy, { hore = latka, celo = latka, spodek = 'tmavy', x = 0, hlavni = false } = {}) {
    const rez = ([z, y0, y1, y2, w0, w1, w2]) => [[-w0, y0, z], [w0, y0, z], [w1, y1, z], [w2, y2, z], [-w2, y2, z], [-w1, y1, z]].map((p) => [p[0] + x, p[1], p[2]]);
    const R = rezy.map(rez);
    for (let i = 0; i < R.length - 1; i++) {
      const A = R[i], B = R[i + 1], s = stredBodu([...A, ...B]);
      for (let k = 0; k < 6; k++) { const l = (k + 1) % 6; this.plocha(k === 0 ? spodek : k === 3 ? hore : latka, [A[k], A[l], B[l], B[k]], s); }
    }
    const s = stredBodu(R.flat()); this.plocha(celo, R[0], s); this.plocha(celo, R.at(-1), s);
    if (hlavni) this.trupy.push(rezy);
  }
  /** Kabina: z = [dole vzadu, střecha vzadu, střecha vpředu, dole vpředu], y = [pas vzadu, střecha, pas vpředu], w = půlšířky dole a nahoře. */
  kabina(latka, { z, y, w, okna = [[0.04, 0.47], [0.52, 0.96]], celni = true, zadni = true, okraj = 0.07, strecha = latka }) {
    const P = (s, i) => [s * w[i === 1 || i === 2 ? 1 : 0], i === 1 || i === 2 ? y[1] : i === 3 ? y[2] ?? y[0] : y[0], z[i]], v = [0, 1, 2, 3];
    const L = v.map((i) => P(1, i)), R = v.map((i) => P(-1, i)), s = stredBodu([...L, ...R]);
    this.plocha(latka, L, s); this.plocha(latka, R, s); this.plocha(strecha, [L[1], L[2], R[2], R[1]], s);
    this.plocha(latka, [L[0], L[1], R[1], R[0]], s); this.plocha(latka, [L[3], L[2], R[2], R[3]], s);
    for (const B of [L, R]) for (const [u0, u1] of okna) this.vyrez('sklo', [B[0], B[3], B[2], B[1]], [u0, u1, 0.1, 0.86], s);
    if (celni) this.vyrez('sklo', [L[3], R[3], R[2], L[2]], [okraj, 1 - okraj, 0.05, 0.92], s);
    if (zadni) this.vyrez('sklo', [L[0], R[0], R[1], L[1]], [okraj, 1 - okraj, 0.12, 0.9], s);
    this.strecha = { z0: z[1], z1: z[2], y: y[1], w: w[1] };
    this.bokKabiny = (v) => w[0] + (w[1] - w[0]) * (v - y[0]) / (y[1] - y[0]);
  }
  /** Kvádr; `hore` = [zúžení x, zúžení z, posun z] horní stěny, `zrc` ho zopakuje i na druhé straně auta. */
  kvadr(latka, [x, y, z], [a, b, c], { hore = [1, 1, 0], zrc = false } = {}) {
    const V = (sx, sy, sz) => [x + sx * a / 2 * (sy > 0 ? hore[0] : 1), y + sy * b / 2, z + sz * c / 2 * (sy > 0 ? hore[1] : 1) + (sy > 0 ? hore[2] : 0)];
    const st = [[[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]];
    for (const f of st) { const q = f.map((p) => V(...p)); this.plocha(latka, q, [x, y, z]); if (zrc) this.plocha(latka, q.map(naopak), [-x, y, z]); }
  }
  /** Válec mezi dvěma body: trubky rámu, výfuky, světla. `n` hran, `r2` = poloměr na konci. */
  trubka(latka, a, b, r, { n = 6, r2 = r, zrc = false, celo = latka } = {}) {
    const os = jednotkovy(od(b, a)), u = jednotkovy(kriz(os, Math.abs(os[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = kriz(os, u);
    const kruh = (s, q) => Array.from({ length: n }, (_, i) => { const f = (i + 0.5) / n * 2 * Math.PI, c = Math.cos(f) * q, d = Math.sin(f) * q; return s.map((x, k) => x + u[k] * c + w[k] * d); });
    const A = kruh(a, r), B = kruh(b, r2), s = mezi(a, b, 0.5);
    const kus = (l, q) => { this.plocha(l, q, s); if (zrc) this.plocha(l, q.map(naopak), naopak(s)); };
    for (let i = 0; i < n; i++) kus(latka, [A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]]);
    kus(latka, A); kus(celo, B);
  }
  /** Blatník nad kolem: oblouk o vnějším poloměru r + tl, vystupuje z boku od x0 do x1; pod ním černá výseč podběhu. */
  blatnik(latka, [y, z], r, [x0, x1], { tl = 0.13, od: a0 = -0.12, do: a1 = Math.PI + 0.12, n = 7 } = {}) {
    const bod = (q, i, x) => { const f = a0 + (a1 - a0) * i / n; return [x, y + Math.sin(f) * q, z + Math.cos(f) * q]; };
    for (const s of [1, -1]) {
      const stred = [s * x0, y, z], podbeh = [];
      for (let i = 0; i <= n; i++) podbeh.push(bod(r, i, s * (x0 + 0.012)));
      this.plocha('cerny', podbeh, [0, y, z]);
      // vnitřní stěna: u nízké kapoty je blatník vidět i zezadu
      this.plocha(latka, podbeh.map((_, i) => bod(r + tl, i, s * (x0 - 0.1))), [s * 9, y, z]);
      for (let i = 0; i < n; i++) {
        const R = r + tl, A = bod(r, i, s * x1), B = bod(r, i + 1, s * x1), C = bod(R, i + 1, s * (x1 - 0.05)), D = bod(R, i, s * (x1 - 0.05));
        this.plocha(latka, [A, B, C, D], stred);
        this.plocha(latka, [D, C, bod(R, i + 1, s * (x0 - 0.1)), bod(R, i, s * (x0 - 0.1))], stred);
        this.plocha('cerny', [A, B, bod(r, i + 1, s * x0), bod(r, i, s * x0)], [s * x0, y + 9, z]);
      }
      for (const i of [0, n]) this.plocha(latka, [bod(r, i, s * x0), bod(r, i, s * x1), bod(r + tl, i, s * (x1 - 0.05)), bod(r + tl, i, s * (x0 - 0.1))], [s * x0, y + 1, z]);
    }
  }

  /** Výška a sklon horní plochy hlavního trupu v místě z (pro pruhy a číslo na kapotě). */
  kapota(z) {
    for (const rezy of this.trupy) for (let i = 0; i < rezy.length - 1; i++) {
      const a = rezy[i], b = rezy[i + 1]; if (z < a[0] || z > b[0]) continue;
      const t = (z - a[0]) / (b[0] - a[0]);
      return { y: a[3] + (b[3] - a[3]) * t, sklon: (b[3] - a[3]) / (b[0] - a[0]), w: a[6] + (b[6] - a[6]) * t };
    }
    return null;
  }
  /** Bok hlavního trupu v místě z: půlšířka v pase a dole a jejich výšky. */
  bok(z) {
    for (const rezy of this.trupy) for (let i = 0; i < rezy.length - 1; i++) {
      const a = rezy[i], b = rezy[i + 1]; if (z < a[0] || z > b[0]) continue;
      const t = (z - a[0]) / (b[0] - a[0]), m = (k) => a[k] + (b[k] - a[k]) * t;
      return { y0: m(1), y1: m(2), y2: m(3), w0: m(4), w1: m(5), w2: m(6) };
    }
    return null;
  }

  /** Sloučené sítě: název → geometrie. */
  geometrie() {
    const v = new Map();
    for (const [nazev, s] of this.site) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(s.c, 3));
      v.set(nazev, g);
    }
    return v;
  }
}
