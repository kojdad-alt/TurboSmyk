// Poušť: kaňon kolem trati, rokle pod mostem, stolové hory, skalní oblouky, balóny a nízké slunce.
import * as T from '../../../vendor/three.min.js';
import { nahoda, hladce, michej, omez } from '../../jadro/matika.js';
import { Plochy, mat, hex, spoj } from '../plochy.js';
import { najdiUseky } from '../mosty.js';

/** Vodorovné vrstvy skály. Barva záleží jen na výšce, takže pruhy navazují přes všechny skály v okolí. */
const VRSTVY = [0xa9482c, 0xc4623a, 0xdd8a52, 0xb9522f, 0xd0713f, 0xe9ab74, 0xb04b2b, 0xc96a3d].map(hex);
const PATRO = 3.4;
const vrstva = (y, r, c = new T.Color()) => c.copy(VRSTVY[((Math.floor(y / PATRO) % VRSTVY.length) + VRSTVY.length) % VRSTVY.length]).multiplyScalar(0.93 + r() * 0.14);

/** Rokle vede kolmo pod každým mostem. */
function rokle(trat) {
  return najdiUseky(trat, 'most').map(([od, kolik]) => {
    const w = trat.vzorky[(od + (kolik >> 1)) % trat.pocet];
    return { x: w.x, z: w.z, y: w.zaklad, tx: w.tx, tz: w.tz, nx: w.nx, nz: w.nz, pul: kolik * trat.krok / 2 };
  });
}
const napric = (R, x, z) => { const dx = x - R.x, dz = z - R.z, podel = dx * R.nx + dz * R.nz; return [dx * R.tx + dz * R.tz + Math.sin(podel * 0.035) * 9 * hladce(12, 60, Math.abs(podel)), podel]; };

export function teren(trat) {
  const R = rokle(trat);
  return (x, z, v) => {
    let y = v.y;
    for (const k of R) {
      const [a, podel] = napric(k, x, z), hl = hladce(k.pul + 5, k.pul - 9, Math.abs(a)) * hladce(3, 16, v.dz) * hladce(240, 190, Math.abs(podel));
      if (hl > 0) y = michej(y, k.y - 21, hl);
    }
    return y;
  };
}

/** Strmé stěny v terénu dostanou vrstvy skály, dno rokle je tmavší. */
export function barvaZeme() {
  const s = new T.Color();
  return (c, a, b, d, r) => {
    const vys = Math.max(a.y, b.y, d.y) - Math.min(a.y, b.y, d.y);
    if (vys > 4.2) c.lerp(vrstva((a.y + b.y + d.y) / 3, r, s), hladce(4.2, 7, vys));
  };
}

/** Skalní stěna podél silnice (úsek 'kanon'). Po obou stranách, na koncích se plynule snižuje. */
function kanon(pl, trat, vyska, r) {
  const v = trat.vzorky, N = trat.pocet;
  for (const [od, kolik] of najdiUseky(trat, 'kanon')) for (const st of [1, -1]) {
    const sloupce = [], KROK = 3, n = Math.floor(kolik / KROK);
    for (let k = 0; k <= n; k++) {
      const w = v[(od + k * KROK) % N], kraj = w.sirka / 2 + w.okraj + 2.2, konec = hladce(0, 5, k) * hladce(0, 5, n - k), H = michej(3, 19 + 5 * Math.sin(k * 0.7 + st) + r() * 3.5, konec);
      const body = [[-0.4, -2.5], [0.2 + r() * 0.8, H * 0.2], [1 + r() * 1.1, H * 0.42], [1.4 + r() * 1.2, H * 0.62], [3.4 + r() * 1.2, H * 0.68], [3.8 + r() * 1.4, H * 0.94], [5 + r() * 2, H], [13 + r() * 5, H * (0.86 + r() * 0.2)], [23 + r() * 4, H * 0.45], [31, -4]];
      sloupce.push(body.map(([o, y]) => { const b = st * (kraj + o); return [w.x + w.nx * b, w.zaklad + y, w.z + w.nz * b]; }));
    }
    for (let k = 0; k < n; k++) for (let i = 0; i < sloupce[k].length - 1; i++) {
      const a = sloupce[k][i], b = sloupce[k + 1][i], c = sloupce[k + 1][i + 1], d = sloupce[k][i + 1], col = i >= 6 ? hex(0xd58a52).multiplyScalar(0.9 + r() * 0.15) : vrstva((a[1] + c[1]) / 2, r);
      if (st > 0) pl.ctyr(a, b, c, d, col); else pl.ctyr(a, d, c, b, col);
    }
  }
}

/** Stolová hora: suťový svah, dvě patra stěn a plochý vršek. */
function hora(pl, r, x, z, y, R, H, n = 11) {
  const tvar = Array.from({ length: n }, () => 0.82 + r() * 0.36), pat = [[1.5, -6], [1.22, 0.16], [1.02, 0.28], [0.97, 0.52], [0.86, 0.56], [0.83, 0.82], [0.87, 0.86], [0.82, 1]];
  const kruh = pat.map(([m, v], j) => tvar.map((t, i) => { const u = i / n * Math.PI * 2 + (j % 2) * 0.05, q = R * m * t * (0.96 + r() * 0.08); return [x + Math.cos(u) * q, y + (v < 0 ? v : v * H) + (j === 7 ? (r() - 0.5) * H * 0.05 : 0), z + Math.sin(u) * q]; }));
  for (let j = 0; j < pat.length - 1; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, a = kruh[j][i], b = kruh[j][k], c = kruh[j + 1][k], d = kruh[j + 1][i];
    pl.ctyr(a, d, c, b, j === 0 ? hex(0xc87b45).multiplyScalar(0.92 + r() * 0.12) : vrstva((a[1] + c[1]) / 2, r));
  }
  const vrch = kruh.at(-1), stred = [x, y + H, z], col = hex(0xdf9a60);
  for (let i = 0; i < n; i++) pl.troj(stred, vrch[(i + 1) % n], vrch[i], col);
}

/** Skalní oblouk přes silnici. Vnitřek je široký tak, aby nohy stály až za svodidly. */
function oblouk(pl, trat, s, r, vys = 15) {
  const w = trat.bod(s), v = trat.vzorky[Math.floor(s / trat.krok) % trat.pocet], pul = v.sirka / 2 + v.okraj + 7.5, D = 12, S = 7, kruhy = [];
  for (let i = 0; i <= D; i++) {
    const u = i / D * Math.PI, ox = Math.cos(u) * pul * (1 + 0.1 * Math.sin(u)), oy = Math.sin(u) ** 0.72 * vys - 3, tl = michej(4.4, 2.7, Math.sin(u)) * (0.86 + r() * 0.3);
    kruhy.push(Array.from({ length: S }, (_, k) => {
      const f = k / S * Math.PI * 2, q = tl * (0.86 + r() * 0.28), ven = Math.cos(f) * q, hl = Math.sin(f) * q * 1.25, bok = ox + Math.cos(u) * ven, y = oy + Math.sin(u) * ven;
      return [w.x + v.nx * bok + v.tx * hl, v.zaklad + y, w.z + v.nz * bok + v.tz * hl];
    }));
  }
  for (let i = 0; i < D; i++) for (let k = 0; k < S; k++) { const a = kruhy[i][k], b = kruhy[i][(k + 1) % S], c = kruhy[i + 1][(k + 1) % S], d = kruhy[i + 1][k]; pl.ctyr(a, b, c, d, vrstva((a[1] + c[1]) / 2, r)); }
}

/** Horkovzdušné balóny, každý v jiných barvách. */
function balony(h, r) {
  const g = new T.Group(), barvy = [[0xe5383b, 0xfff1d6], [0x13a3a3, 0xffd166], [0xffb627, 0xd1495b], [0x7a4fd0, 0xffe3b3], [0xf4f1de, 0xe07a3f]];
  barvy.forEach((bb, n) => {
    const pl = new Plochy(), c = bb.map(hex), D = 12, prof = [[0.5, -7.4], [2.3, -4.6], [4.4, -1.2], [5, 1.6], [4.1, 4.1], [2.1, 5.7], [0, 6.2]];
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < D; i++) {
      const B = (k, p) => [Math.cos(k / D * 6.283) * p[0], p[1], Math.sin(k / D * 6.283) * p[0]];
      pl.ctyr(B(i, prof[j]), B(i, prof[j + 1]), B(i + 1, prof[j + 1]), B(i + 1, prof[j]), j === 2 && n % 2 ? c[(i + 1) % 2] : c[(i >> (n % 3 === 2 ? 1 : 0)) % 2]);
    }
    pl.kvadr([0, -10.4, 0], [0.9, 0.7, 0.9], 0, hex(0x7a4a28));
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pl.tram([x * 0.8, -9.8, z * 0.8], [x * 0.45, -7.3, z * 0.45], 0.05, hex(0x3a2a20));
    const m = pl.sit(mat({ vertexColors: true, side: 2 })), u = n / barvy.length * 6.283 + 0.6, d = 0.62 + r() * 0.3;
    m.position.set((h.x0 + h.x1) / 2 + Math.cos(u) * (h.x1 - h.x0) * d, 42 + r() * 34, (h.z0 + h.z1) / 2 + Math.sin(u) * (h.z1 - h.z0) * d);
    m.scale.setScalar(1.5 + r() * 0.7); m.userData.y = m.position.y; g.add(m);
  });
  return g;
}

/** Nízké slunce se září; drží se u kamery jako obloha. */
function slunce(P) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, '#fffbe6'); g.addColorStop(0.17, '#fff0b8'); g.addColorStop(0.19, 'rgba(255,190,110,.75)'); g.addColorStop(0.45, 'rgba(255,150,80,.28)'); g.addColorStop(1, 'rgba(255,140,80,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(430, 430), new T.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false, toneMapped: false }));
  m.renderOrder = -9; m.userData.smer = new T.Vector3(...P.slunceSmer).normalize().multiplyScalar(800);
  return m;
}

export function postav({ trat, P, vyska, hranice: h }) {
  const koren = new T.Group(), r = nahoda(2024), pl = new Plochy();
  kanon(pl, trat, vyska, r);
  for (const o of trat.def.ozdoby ?? []) if (o.typ === 'oblouk') oblouk(pl, trat, trat.sBodu(o.bod) + (o.posun ?? 0), r, o.vyska);
  const sx = (h.x0 + h.x1) / 2, sz = (h.z0 + h.z1) / 2, hory = [];
  const vejde = (x, z, R) => { if (hory.some(([a, b, q]) => Math.hypot(a - x, b - z) < (q + R) * 1.35)) return false; for (let u = 0; u < 6.2; u += 0.52) if (vyska(x + Math.cos(u) * R * 1.55, z + Math.sin(u) * R * 1.55).d < 7) return false; return vyska(x, z).d > R; };
  // uvnitř okruhu a těsně kolem něj menší skály, na obzoru velké stolové hory
  for (let i = 0; i < 500 && hory.length < 15; i++) { const x = michej(h.x0 - 90, h.x1 + 90, r()), z = michej(h.z0 - 90, h.z1 + 90, r()), R = 7 + r() * 20; if (vejde(x, z, R)) { hory.push([x, z, R]); hora(pl, r, x, z, vyska(x, z).y - 1, R, 12 + R * (0.7 + r() * 0.8)); } }
  const D = Math.max(h.x1 - h.x0, h.z1 - h.z0) / 2;
  for (let i = 0; i < 17; i++) { const u = (i + r() * 0.7) / 17 * 6.283, d = D + 190 + r() * 190, R = 34 + r() * 42; hora(pl, r, sx + Math.cos(u) * d, sz + Math.sin(u) * d, -8, R, 46 + r() * 62, 13); }
  const skaly = pl.sit(mat({ vertexColors: true })); skaly.castShadow = skaly.receiveShadow = true; koren.add(skaly);
  for (const k of rokle(trat)) {
    const m = new T.Mesh(new T.PlaneGeometry(420, k.pul * 2 + 40), new T.MeshStandardMaterial({ color: 0x2fa7a0, roughness: 0.25, metalness: 0.1, flatShading: true }));
    m.rotation.set(-Math.PI / 2, 0, Math.atan2(k.nx, k.nz) - Math.PI / 2, 'YXZ'); m.rotation.set(0, 0, 0); m.geometry.rotateX(-Math.PI / 2); m.rotation.y = Math.atan2(k.tx, k.tz);
    m.position.set(k.x, k.y - 18.6, k.z); m.receiveShadow = true; koren.add(m);
  }
  const bal = balony(h, r), sl = slunce(P); koren.add(bal, sl);
  return {
    koren,
    krok(cas, stred, kamera) {
      sl.position.copy(kamera.position).add(sl.userData.smer); sl.lookAt(kamera.position);
      bal.children.forEach((m, i) => { m.position.y = m.userData.y + Math.sin(cas * 0.3 + i * 2) * 3; m.rotation.y = cas * 0.06 + i; });
    },
  };
}
