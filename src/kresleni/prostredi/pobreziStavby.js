// Stavby na pobřeží: maják, zavěšený most, molo s ruským kolem, vesnička, plachetnice, slunečníky a rackové.
import * as T from '../../../vendor/three.min.js';
import { Plochy, mat, hex } from '../plochy.js';

/** Kruhový plášť z několika pater: prof = [[poloměr, výška, barva pásu nad ním], …]. */
function plast(pl, [x, y, z], prof, n = 10) {
  const B = (i, [q, v]) => [x + Math.cos(i / n * Math.PI * 2) * q, y + v, z + Math.sin(i / n * Math.PI * 2) * q];
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) pl.ctyr(B(i, prof[j]), B(i, prof[j + 1]), B(i + 1, prof[j + 1]), B(i + 1, prof[j]), hex(prof[j][2]).multiplyScalar(i % 2 ? 1 : 0.96));
}

export function majak(pl, [x, y, z]) {
  const C = 0xe5383b, B = 0xfaf7ef, S = 0x2b3442;
  plast(pl, [x, y, z], [[6.6, -1, 0xd9d2c2], [6.4, 1.6, 0xd9d2c2], [4.4, 1.7, B], [4.05, 7, C], [3.7, 12, B], [3.35, 17, C], [3, 22, B], [2.7, 26, S], [4.1, 26.4, S], [4.1, 27.1, S], [2.1, 27.2, 0xffe9a3], [2.1, 30, C], [2.7, 30.1, C], [0.2, 32.8, S], [0.12, 35, S]]);
  for (let i = 0; i < 10; i++) { const u = i / 10 * 6.283; pl.tram([x + Math.cos(u) * 3.9, y + 27, z + Math.sin(u) * 3.9], [x + Math.cos(u) * 3.9, y + 28.2, z + Math.sin(u) * 3.9], 0.07, hex(B)); }
  pl.kvadr([x + 9, y + 1.6, z + 2], [3.4, 2.4, 2.8], 0.2, hex(B)); strecha(pl, [x + 9, y + 4, z + 2], [3.8, 1.8, 3.2], 0.2, hex(C));
  // otáčející se světlo, které se do dálky ztrácí
  const g = new T.ConeGeometry(3.4, 34, 12, 1, true).translate(0, -17, 0).rotateZ(Math.PI / 2), p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) { const k = Math.max(0, 1 - Math.abs(p.getX(i)) / 34) * 0.42; c.push(k, k * 0.92, k * 0.62); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
  const koren = new T.Group(); for (const s of [0, Math.PI]) { const k = new T.Mesh(g, m); k.rotation.y = s; koren.add(k); }
  koren.position.set(x, y + 28.6, z);
  return { koren, krok: (cas) => { koren.rotation.y = cas * 0.7; } };
}

/** Sedlová střecha: poloviční rozměry [a, výška, c], hřeben podél osy a. */
function strecha(pl, [x, y, z], [a, v, c], smer, col) {
  const s = Math.sin(smer), k = Math.cos(smer), B = (i, j, l) => [x + i * a * k + l * c * s, y + j * v, z - i * a * s + l * c * k];
  pl.ctyr(B(-1, 0, 1), B(1, 0, 1), B(1, 1, 0), B(-1, 1, 0), col); pl.ctyr(B(1, 0, -1), B(-1, 0, -1), B(-1, 1, 0), B(1, 1, 0), col);
  const st = col.clone().lerp(hex(0xffffff), 0.6); pl.troj(B(1, 0, 1), B(1, 0, -1), B(1, 1, 0), st); pl.troj(B(-1, 0, -1), B(-1, 0, 1), B(-1, 1, 0), st);
}

/** Brána zavěšeného mostu: dva sloupy a lana k mostovce na obě strany. */
export function pylon(pl, trat, s) {
  const v = trat.vzorky, N = trat.pocet, i0 = Math.round(s / trat.krok) % N, w = v[i0], bil = hex(0xf7f4ea), lano = hex(0xfdfcf6), H = 25;
  const bod = (p, st, dy, ven = 0) => { const o = st * (p.sirka / 2 + p.okraj + 1.1 + ven); return [p.x + p.nx * o, p.zaklad + dy, p.z + p.nz * o]; };
  for (const st of [1, -1]) {
    pl.tram(bod(w, st, -16, 1.6), bod(w, st, 0, 0.8), 1.15, bil); pl.tram(bod(w, st, 0, 0.8), bod(w, st, H, -1.4), 0.95, bil);
    for (let k = 1; k <= 7; k++) for (const sm of [1, -1]) { const p = v[(i0 + sm * k * 3 + N) % N]; pl.tram(bod(w, st, H - 0.8 - (7 - k) * 1.5, -1.3), bod(p, st, 0.5, -0.75), 0.09, lano); }
  }
  pl.tram(bod(w, 1, H - 3, -1.2), bod(w, -1, H - 3, -1.2), 0.7, bil); pl.tram(bod(w, 1, 9.5, 0), bod(w, -1, 9.5, 0), 0.6, hex(0x1aa6c9));
}

/** Dřevěné molo od břehu do moře. Vrátí místo na jeho konci. */
export function molo(pl, { x, z, delka, vyska }) {
  const d1 = hex(0xc79a63), d2 = hex(0xb78a55), tm = hex(0x7d5a38), S = 8, n = Math.round(delka / 2.4), kon = x + delka;
  for (let i = 0; i < n; i++) pl.kvadr([x + (i + 0.5) * 2.4, vyska, z], [1.14, 0.18, S], 0, i % 2 ? d1 : d2);
  pl.kvadr([kon + 11, vyska - 0.02, z], [13, 0.2, 17], 0, d2, d1);
  for (let i = 0; i <= 9; i++) for (const s of [1, -1]) pl.tram([x + i / 9 * delka, -5, z + s * (S - 0.8)], [x + i / 9 * delka, vyska, z + s * (S - 0.8)], 0.32, tm);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]]) pl.tram([kon + 11 + a * 11.5, -6, z + b * 15.5], [kon + 11 + a * 11.5, vyska, z + b * 15.5], 0.42, tm);
  for (const s of [1, -1]) { pl.tram([x, vyska + 1.2, z + s * (S - 0.2)], [kon - 2, vyska + 1.2, z + s * (S - 0.2)], 0.09, hex(0xffffff)); for (let i = 0; i < delka / 6; i++) pl.tram([x + i * 6, vyska, z + s * (S - 0.2)], [x + i * 6, vyska + 1.2, z + s * (S - 0.2)], 0.08, hex(0xffffff)); }
  // stánky s pruhovanou střechou
  [[22, 0xff5d5d], [44, 0xffc83d], [66, 0x2fb7c9], [88, 0xff8a3d]].forEach(([d, c], i) => {
    const s = i % 2 ? 1 : -1, q = [x + d, vyska + 1.4, z + s * 4.8]; pl.kvadr(q, [2.6, 1.4, 1.7], 0, hex(0xfff7e6));
    for (let k = 0; k < 6; k++) { const a = q[0] - 3 + k, b = a + 1, c2 = k % 2 ? hex(0xffffff) : hex(c), v0 = q[1] + 1.4, z0 = q[2] - s * 3.1, z1 = q[2] + s * 1.8; pl.ctyr([a, v0 + 0.1, z0], [b, v0 + 0.1, z0], [b, v0 + 1.4, z1], [a, v0 + 1.4, z1], c2); }
  });
  return [kon + 11, vyska, z];
}

/** Ruské kolo na konci mola; kabinky zůstávají svisle. */
export function ruskeKolo(pl, [x, y, z]) {
  const R = 17, N = 12, osa = y + R + 4, bil = hex(0xf7f4ea), k = new Plochy(), B = (i, q, dx) => [dx, Math.sin(i / 24 * 6.283) * q, Math.cos(i / 24 * 6.283) * q];
  for (const s of [1, -1]) for (const t of [1, -1]) pl.tram([x + s * 3.4, y, z + t * 9], [x + s * 1.9, osa, z], 0.45, bil);
  pl.tram([x - 2.6, osa, z], [x + 2.6, osa, z], 0.6, hex(0xe5383b));
  for (const dx of [1.3, -1.3]) {
    for (let i = 0; i < 24; i++) { k.tram(B(i, R, dx), B(i + 1, R, dx), 0.2, hex(i % 2 ? 0xff5d5d : 0xffffff)); if (i % 2 === 0) k.tram([dx, 0, 0], B(i, R, dx), 0.11, bil); }
    for (let i = 0; i < 24; i += 2) k.tram(B(i, R * 0.62, dx), B(i + 2, R * 0.62, dx), 0.12, hex(0x2fb7c9));
  }
  const kolo = k.sit(mat({ vertexColors: true })); kolo.castShadow = true;
  const kab = new Plochy(); kab.kvadr([0, -1.9, 0], [1.05, 0.75, 1.15], 0, hex(0xffffff)); kab.kvadr([0, 0, 0], [1.2, 0.14, 1.3], 0, hex(0xffffff)); for (const s of [1, -1]) kab.tram([s * 0.95, -1.2, 0], [s * 0.95, 0, 0], 0.08, hex(0xffffff));
  const g = kab.sit(mat()).geometry, K = new T.InstancedMesh(g, mat({ vertexColors: true }), N), o = new T.Object3D(), barvy = [0xff5d5d, 0xffc83d, 0x2fb7c9, 0x7ac74f, 0xff8a3d, 0xb87bff];
  for (let i = 0; i < N; i++) K.setColorAt(i, hex(barvy[i % 6])); K.castShadow = true; K.frustumCulled = false;
  const koren = new T.Group(); koren.position.set(x, osa, z); koren.add(kolo, K);
  return { koren, krok(cas) { const u = cas * 0.16; kolo.rotation.x = -u; for (let i = 0; i < N; i++) { const f = i / N * 6.283 + u; o.position.set(0, Math.sin(f) * R, Math.cos(f) * R); o.updateMatrix(); K.setMatrixAt(i, o.matrix); } K.instanceMatrix.needsUpdate = true; } };
}

/** Bílé domky s barevnými střechami na svahu nad pláží. */
export function vesnice(pl, vyska, h, r) {
  const steny = [0xfffaf0, 0xffefd8, 0xfdf6e8, 0xffe3cf, 0xeaf6fb].map(hex), strechy = [0xe2613b, 0xd9532f, 0xe87b4a, 0x2a8fc4].map(hex), okno = hex(0x3a6a8c), dvere = hex(0x2a8fc4), mista = [];
  for (let i = 0; i < 900 && mista.length < 34; i++) {
    const x = h.x0 - 60 + r() * (h.x1 - h.x0 + 60), z = h.z0 - 70 + r() * (h.z1 - h.z0 + 140), v = vyska(x, z);
    if (v.d < 11 || v.d > 75 || v.y < 3 || x > 20 || mista.some(([a, b]) => Math.hypot(a - x, b - z) < 15)) continue;
    // terén se mezi rohy nesmí moc lišit, jinak by dům visel ve vzduchu
    const rohy = [[5, 5], [5, -5], [-5, 5], [-5, -5]].map(([a, b]) => vyska(x + a, z + b)); if (rohy.some((q) => q.d < 7)) continue;
    const y0 = Math.min(...rohy.map((q) => q.y)); if (v.y - y0 > 4) continue;
    mista.push([x, z]);
    const a = 3 + r() * 1.8, c = 2.8 + r() * 1.2, pat = r() < 0.4 ? 2 : 1, H = 2.4 * pat + 0.8, sm = r() * 6.28, st = steny[(r() * 5) | 0], sp = v.y - y0 + 1.5;
    pl.kvadr([x, v.y + H / 2 - sp / 2, z], [a, (H + sp) / 2, c], sm, st);
    strecha(pl, [x, v.y + H, z], [a + 0.5, 1.5 + r(), c + 0.6], sm, strechy[(r() * 4) | 0]);
    const s = Math.sin(sm), k = Math.cos(sm), kus = (u, vy, w, vv, st2, col) => pl.kvadr([x + u * k + st2 * (c + 0.03) * s, v.y + vy, z - u * s + st2 * (c + 0.03) * k], [w, vv, 0.06], sm, col);
    for (const st2 of [1, -1]) { kus(-a * 0.1, 1, 0.55, 1, st2, dvere); for (let q = 0; q < pat; q++) for (const u of [-0.62, 0.5]) kus(a * u, 1.7 + q * 2.5, 0.5, 0.55, st2, okno); }
  }
}

/** Slunečníky a osušky na písku. */
export function plaz(pl, vyska, pevnina, r) {
  const barvy = [0xff5d5d, 0xffc83d, 0x2fb7c9, 0xff8a3d, 0x7ac74f, 0xf25fa0].map(hex), bil = hex(0xffffff);
  for (let i = 0, n = 0; i < 700 && n < 54; i++) {
    const z = -190 + r() * 430, x = 26 + r() * 26, p = pevnina(x, z), v = vyska(x, z);
    if (p < 5 || p > 22 || v.d < 6 || Math.abs(z + 34) < 11 || v.y > 2.4) continue;
    n++;
    const c = barvy[(r() * 6) | 0], y = v.y, nk = (r() - 0.5) * 0.7, vr = [x + nk, y + 2.6, z], B = (k) => [x + nk * 0.8 + Math.cos(k / 8 * 6.283) * 1.7, y + 2.05, z + Math.sin(k / 8 * 6.283) * 1.7];
    for (let k = 0; k < 8; k++) pl.troj(vr, B(k + 1), B(k), k % 2 ? bil : c);
    pl.tram([x, y - 0.3, z], vr, 0.05, bil); pl.kvadr([x + 0.5, y + 0.12, z + 1.9], [1.05, 0.06, 0.55], r() * 0.8, barvy[(r() * 6) | 0]);
  }
}

/** Plachetnice, které se pomalu houpou a krouží po zátoce. */
export function lode(r) {
  const koren = new T.Group(), kde = [[120, 40, 26], [205, 30, 34], [215, -90, 40], [120, -150, 26], [330, 0, 40], [160, 205, 13], [420, 120, 30], [250, 380, 30], [400, 330, 34]], barvy = [0xe5383b, 0x1478c8, 0xffc83d, 0x2fb7c9, 0xff8a3d];
  kde.forEach(([x, z, R], n) => {
    const pl = new Plochy(), trup = hex(0xffffff), pruh = hex(barvy[n % 5]), d = hex(0xc79a63), P = (a, y, w) => [[a, y, w], [a, y, -w]];
    const rez = [[-3.6, 1.1, 0.9], [0, 1, 1.35], [2.4, 1.15, 0.9], [4.6, 1.45, 0.02]];
    for (let i = 0; i < 3; i++) { const [a, ya, wa] = rez[i], [b, yb, wb] = rez[i + 1], [A1, A2] = P(a, ya, wa), [B1, B2] = P(b, yb, wb), [C1, C2] = P(a * 0.86, -0.6, wa * 0.5), [D1, D2] = P(b * 0.86, -0.6, wb * 0.5), st = (u, v) => u.map((q, k) => q + (v[k] - q) * 0.3);
      pl.ctyr(C1, D1, st(B1, D1), st(A1, C1), trup); pl.ctyr(st(A1, C1), st(B1, D1), B1, A1, pruh); pl.ctyr(st(A2, C2), st(B2, D2), D2, C2, trup); pl.ctyr(A2, B2, st(B2, D2), st(A2, C2), pruh); pl.ctyr(A1, B1, B2, A2, d); }
    pl.ctyr([-3.6, 1.1, 0.9], [-3.6, 1.1, -0.9], [-3.1, -0.6, -0.45], [-3.1, -0.6, 0.45], pruh);
    pl.tram([0.6, 0.8, 0], [0.6, 10.5, 0], 0.09, d); pl.tram([0.6, 2, 0], [-3.4, 1.9, 0], 0.07, d);
    pl.troj([0.4, 2.2, 0], [0.4, 10.2, 0], [-3.4, 2.1, 0.5], trup); pl.troj([0.9, 9.4, 0], [4.3, 1.7, 0], [1, 1.9, 0.6], pruh);
    const m = pl.sit(mat({ vertexColors: true, side: 2 })), g = new T.Group(); m.castShadow = true; g.add(m); g.userData = { x, z, R, f: r() * 6.28, v: (n % 2 ? 1 : -1) * (0.05 + r() * 0.04) }; koren.add(g);
  });
  return { koren, krok(cas) { for (const g of koren.children) { const { x, z, R, f, v } = g.userData, u = f + cas * v; g.position.set(x + Math.cos(u) * R, Math.sin(cas * 1.1 + f) * 0.18, z + Math.sin(u) * R); g.rotation.set(0, -u - Math.sign(v) * Math.PI / 2, 0); g.children[0].rotation.x = 0.1 + Math.sin(cas * 0.9 + f) * 0.06; g.children[0].rotation.z = Math.sin(cas * 1.3 + f) * 0.04; } } };
}

/** Rackové krouží v hejnech kolem zadaných míst. */
export function rackove(mista, r) {
  const g = new T.BufferGeometry(), N = 18, q = Array.from({ length: N }, (_, i) => ({ m: mista[i % mista.length], R: 14 + r() * 26, f: r() * 6.28, v: 0.25 + r() * 0.2, dy: r() * 9 }));
  g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.7, 0, 0, -0.7, 1.9, 0.75, -0.15, 0, 0, -0.7, 0, 0, 0.7, -1.9, 0.75, -0.15], 3)); g.computeVertexNormals();
  const M = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.35 }), N), o = new T.Object3D(); M.frustumCulled = false;
  return { koren: M, krok(cas) { q.forEach((b, i) => { const u = b.f + cas * b.v; o.position.set(b.m[0] + Math.cos(u) * b.R, b.m[1] + b.dy + Math.sin(cas * 0.7 + i) * 1.5, b.m[2] + Math.sin(u) * b.R); o.rotation.set(0, -u, 0.25); o.scale.set(1, Math.sin(cas * 6 + i * 2) * 0.9 + 0.35, 1); o.updateMatrix(); M.setMatrixAt(i, o.matrix); }); M.instanceMatrix.needsUpdate = true; } };
}
