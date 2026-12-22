// Postaví svět kolem trati: obloha, zem, silnice, obrubníky, svodidla, stromy, brána. Vše low-poly z kódu, žádné obrázky.
import * as T from '../../vendor/three.min.js';
import { nahoda, hladce, michej, omez } from '../jadro/matika.js';
import { PROSTREDI } from './barvy.js';
import { VYZDOBA, TEREN } from './prostredi/index.js';
import { Plochy, mat, hex, spoj } from './plochy.js';
import { postavMosty } from './mosty.js';

/** Přechod oblohy: [nahoře, uprostřed, u obzoru]. */
export function prechodOblohy(barvy) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, barvy[0]); g.addColorStop(0.36, barvy[1]); g.addColorStop(0.52, barvy[2]); g.addColorStop(1, barvy[2]);
  x.fillStyle = g; x.fillRect(0, 0, 2, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}
function obloha(P) {
  const m = new T.Mesh(new T.SphereGeometry(900, 24, 16), new T.MeshBasicMaterial({ map: prechodOblohy(P.obloha), side: T.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10; m.name = 'obloha';
  return m;
}

function hranice(trat) {
  const x = trat.vzorky.map((v) => v.x), z = trat.vzorky.map((v) => v.z);
  return { x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) };
}

/** Hladký šum pro kopce: součet několika vln s náhodným posunem. */
function sum(r) {
  const v = Array.from({ length: 6 }, (_, i) => { const u = r() * 6.28, f = 0.006 * (1 + i * 0.75); return [Math.cos(u) * f, Math.sin(u) * f, r() * 6.28, 1 / (1 + i * 0.8)]; });
  return (x, z) => v.reduce((s, [a, b, c, w]) => s + Math.sin(x * a + z * b + c) * w, 0) / 2.6;
}

function vyskaZeme(trat, P, r, uprav) {
  const n = sum(r);
  // hrubá mřížka nejbližších vzorků, ať se nehledá přes celou trať pro každý bod
  const body = trat.vzorky.filter((_, i) => i % 4 === 0);
  return (x, z) => {
    // d = vzdálenost od kterékoli silnice (kam nesmí stromy), dz = jen od té na zemi: pod mostem se terén nezvedá
    let d = Infinity, dz = Infinity, y = 0, s = 15, sz = 15;
    for (const b of body) { const q = (b.x - x) ** 2 + (b.z - z) ** 2; if (q < d) { d = q; s = b.sirka / 2 + b.okraj; } if (q < dz && b.usek !== 'most') { dz = q; y = b.zaklad; sz = b.sirka / 2 + b.okraj; } }
    d = Math.sqrt(d) - s; dz = Math.sqrt(dz) - sz;
    const kopec = Math.max(-2, (n(x, z) * 0.5 + 0.42) * P.kopcovitost), v = { d, dz, y: michej(y - 0.55, y * 0.4 + kopec, hladce(6, 90, dz)) };
    if (uprav) v.y = uprav(x, z, v);
    return v;
  };
}

function zem(trat, P, vyska, h, barvaZeme) {
  const K = P.sit ?? 13, L = 250, pl = new Plochy(), nx = Math.ceil((h.x1 - h.x0 + 2 * L) / K), nz = Math.ceil((h.z1 - h.z0 + 2 * L) / K);
  const r = nahoda(11), m = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const kraj = i === 0 || j === 0 || i === nx || j === nz ? 0 : 1;
    const x = h.x0 - L + i * K + (r() - 0.5) * K * 0.55 * kraj, z = h.z0 - L + j * K + (r() - 0.5) * K * 0.55 * kraj, v = vyska(x, z);
    m.push({ x, z, y: v.y, d: v.d });
  }
  const zeme = P.zem.map(hex), kopce = P.kopce.map(hex), c = new T.Color();
  const tr = (a, b, d) => {
    const vzd = (a.d + b.d + d.d) / 3, i = (r() * 3) | 0;
    c.copy(zeme[i]).lerp(kopce[i], hladce(18, 110, vzd));
    barvaZeme?.(c, a, b, d, r);
    pl.troj([a.x, a.y, a.z], [b.x, b.y, b.z], [d.x, d.y, d.z], c);
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = m[i * (nz + 1) + j], b = m[i * (nz + 1) + j + 1], e = m[(i + 1) * (nz + 1) + j], d = m[(i + 1) * (nz + 1) + j + 1];
    if ((i + j) % 2) { tr(a, b, d); tr(a, d, e); } else { tr(a, b, e); tr(b, d, e); }
  }
  const s = pl.sit(mat({ vertexColors: true }));
  s.receiveShadow = true;
  return s;
}

function silnice(trat, P) {
  const pl = new Plochy(), sv = new Plochy(), le = new Plochy(), v = trat.vzorky, N = trat.pocet;
  const [a1, a2] = P.asfalt.map(hex), [o1, o2] = P.obrubnik.map(hex), [s1, s2] = P.svodidlo.map(hex), kr = hex(P.krajnice), kr2 = kr.clone().multiplyScalar(0.93), cara0 = hex(P.cara), caraL = hex(P.caraLed ?? P.cara), l1 = hex(0xffffff), l2 = hex(0xf0f5f8), [d1, d2] = (P.most?.deska ?? P.asfalt).map(hex), celo = hex(P.kopce[0]).multiplyScalar(0.6);
  const b = (w, bok, dy = 0) => [w.x + w.nx * bok, w.y + dy, w.z + w.nz * bok];
  for (let i = 0; i < N; i++) {
    const p = v[i], q = v[(i + 1) % N], sp = p.sirka / 2, sq = q.sirka / 2;
    // led má vlastní model kvůli jinému materiálu, čáry a obrubníky zůstávají stejné
    const naLedu = p.usek === 'led', cara = naLedu ? caraL : cara0, ledy = Math.floor(i / 5) % 2 ? l1 : l2;
    const pas = (b1, b2, c1, c2, y1, y2, col, kam = pl) => kam.ctyr(b(p, b2, y2), b(q, c2, y2), b(q, c1, y1), b(p, b1, y1), col);
    const most = p.usek === 'most', deska = most && !!P.most, op = p.okraj, oq = q.okraj;
    pas(sp, -sp, sq, -sq, 0.02, 0.02, naLedu ? ledy : p.hrana ? celo : deska ? (i % 2 ? d1 : d2) : Math.floor(i / 5) % 2 ? a1 : a2, naLedu ? le : pl);
    for (const st of [1, -1]) {
      const kus = (x1, x2, y1, y2, col, z1 = x1, z2 = x2, kam = pl) => (st > 0 ? pas(sp + x2, sp + x1, sq + z2, sq + z1, y2, y1, col, kam) : pas(-sp - x1, -sp - x2, -sq - z1, -sq - z2, y1, y2, col, kam));
      const krivy = Math.abs(p.krivost) > 0.011 && !deska;
      kus(-0.45, -0.15, 0.045, 0.045, cara);
      if (krivy) kus(0, 1.15, 0.05, 0.13, Math.floor(i / 2) % 2 ? o1 : o2);
      const kx = krivy ? 1.15 : 0;
      kus(kx, op + 0.8, 0.02, -0.05, naLedu ? l2 : p.hrana ? celo : deska ? (i % 2 ? d2 : d1) : Math.floor(i / 6) % 2 ? kr : kr2, kx, oq + 0.8, naLedu ? le : pl);
      if (!most) kus(op + 0.8, op + 7, -0.05, -2.2 - (p.y - p.zaklad), kr2, oq + 0.8, oq + 7);
      if (deska) continue;   // na mostě je zábradlí (mosty.js), přes které je vidět dolů
      // svodidlo: přední stěna, vršek a zadní stěna
      const w1 = sp + op, w2 = sq + oq, col = Math.floor(i / 3) % 2 ? s1 : s2, H = 0.95;
      const A = b(p, st * w1, 0), B = b(q, st * w2, 0), C = b(q, st * w2, H), D = b(p, st * w1, H), C2 = b(q, st * (w2 + 0.45), H), D2 = b(p, st * (w1 + 0.45), H), A2 = b(p, st * (w1 + 0.45), -0.4), B2 = b(q, st * (w2 + 0.45), -0.4);
      if (st > 0) { sv.ctyr(A, D, C, B, col); sv.ctyr(D, D2, C2, C, col); sv.ctyr(D2, A2, B2, C2, col); } else { sv.ctyr(A, B, C, D, col); sv.ctyr(D, C, C2, D2, col); sv.ctyr(D2, C2, B2, A2, col); }
    }
    if (i % 8 < 4 && Math.abs(p.krivost) < 0.02) pas(0.14, -0.14, 0.14, -0.14, 0.05, 0.05, cara);
  }
  // šipky na můstcích, ať je skok vidět už z dálky
  for (const u of trat.def.skoky ?? []) {
    const hrana = trat.sBodu(u.bod) + (u.posun ?? 0), zl = hex(P.sipky ?? 0xffc400), A = (d, bok) => { const w = trat.bod(hrana - d, bok); return [w.x, w.y + 0.14, w.z]; };
    for (let d = 2.5; d < u.delka - 4; d += 5.5) for (const st of [1, -1]) for (let k = 0; k < 4; k++) {
      const o1 = st * k * 1.5, o2 = st * (k + 1) * 1.5, f = (o) => d + Math.abs(o) * 0.75;
      const q = [A(f(o1), o1), A(f(o2), o2), A(f(o2) + 2, o2), A(f(o1) + 2, o1)]; if (st < 0) q.reverse(); pl.ctyr(...q, zl);
    }
  }
  // startovní šachovnice
  const st = v[0], cer = hex(0x16181d), bil = hex(0xffffff), n = 14, kr1 = st.sirka / n;
  for (let r = 0; r < 3; r++) for (let k = 0; k < n; k++) {
    const x = (bok, d) => [st.x + st.nx * bok + st.tx * d, st.y + 0.07, st.z + st.nz * bok + st.tz * d], b0 = -st.sirka / 2 + k * kr1, d0 = r * 1.1;
    pl.ctyr(x(b0, d0), x(b0, d0 + 1.1), x(b0 + kr1, d0 + 1.1), x(b0 + kr1, d0), (r + k) % 2 ? cer : bil);
  }
  const s = pl.sit(mat({ vertexColors: true, roughness: 0.85 })), z = sv.sit(mat({ vertexColors: true, roughness: 0.6, side: T.DoubleSide }));
  s.receiveShadow = true; z.castShadow = true; s.name = 'silnice';
  if (!le.p.length) return [s, z];
  const l = le.sit(mat({ vertexColors: true })); l.receiveShadow = true;
  return [s, z, l];
}

const jeh = (r1, h, y, n = 7) => new T.ConeGeometry(r1, h, n).translate(0, y, 0);
const valec = (r1, r2, h, x, y, z, rz = 0) => new T.CylinderGeometry(r1, r2, h, 6).rotateZ(rz).translate(x, y, z);
const TVARY = {
  smrk: { listi: () => spoj([jeh(2.5, 3.6, 3.3), jeh(2, 3.2, 5.2), jeh(1.35, 2.8, 7)]), kmen: () => new T.CylinderGeometry(0.32, 0.42, 2, 6).translate(0, 0.9, 0) },
  listnac: { listi: () => spoj([new T.IcosahedronGeometry(2.3, 0).translate(0, 4.7, 0), new T.IcosahedronGeometry(1.6, 0).translate(1.3, 3.9, 0.5), new T.IcosahedronGeometry(1.5, 0).translate(-1.2, 4.1, -0.6)]), kmen: () => new T.CylinderGeometry(0.28, 0.45, 3.2, 6).translate(0, 1.5, 0) },
  palma: {
    oboustranne: true,   // list palmy je tenký a zespodu by jinak zmizel
    listi: () => {
      // list = dvě půlky ohnuté dolů kolem střední žilky
      const p = [], rez = [[0, 0, 0.12], [1.5, 0.42, 0.62], [2.9, -0.35, 0.5], [3.9, -1.6, 0.04]];
      for (let i = 0; i < 8; i++) {
        const u = i * 0.785 + (i % 2) * 0.14, s = Math.sin(u), c = Math.cos(u), dy = i % 2 ? -0.35 : 0, B = ([r, y, w], st) => [1.1 + r * s + st * w * c, 7.45 + y + dy - Math.abs(st) * w * 0.45, r * c - st * w * s];
        for (let j = 0; j < 3; j++) for (const st of [1, -1]) { const o = [B(rez[j], 0), B(rez[j], st), B(rez[j + 1], st), B(rez[j + 1], 0)]; for (const q of st > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) p.push(...o[q]); }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
    },
    kmen: () => spoj([[0.3, 0.42, 0.06, 1.2, -0.06], [0.25, 0.32, 0.36, 3.75, -0.17], [0.2, 0.27, 0.87, 6.2, -0.25]].map(([a, b, x, y, rz]) => new T.CylinderGeometry(a, b, 2.7, 5, 1, true).rotateZ(rz).translate(x, y, 0))),
  },
  kaktus: { listi: () => spoj([valec(0.42, 0.52, 5, 0, 2.4, 0), new T.IcosahedronGeometry(0.44, 0).translate(0, 4.95, 0), valec(0.27, 0.27, 1.3, 0.75, 2.3, 0, Math.PI / 2), valec(0.26, 0.3, 1.9, 1.35, 3.1, 0), valec(0.25, 0.25, 1.1, -0.65, 1.6, 0, Math.PI / 2), valec(0.23, 0.27, 1.4, -1.15, 2.2, 0)]) },
  ker: { listi: () => spoj([0, 1, 2, 3, 4, 5, 6].map((i) => jeh(0.2, 1.7, 0.75, 4).rotateX(0.75 + (i % 2) * 0.25).rotateY(i * 0.9))) },
};

/** Kde stojí tribuny: [metry od startu, strana]. */
const TRIBUNY = [[28, 1], [62, 1], [24, -1]];

function porost(trat, P, vyska, h, r) {
  const tribuny = TRIBUNY.map(([s, st]) => trat.bod(s, st * (trat.bod(s).sirka / 2 + trat.okraj + 9)));
  const sk = new T.Group(), pocet = P.porost ?? 620, o = new T.Object3D(), c = new T.Color();
  const mista = P.stromy.map(() => []), kameny = [];
  for (let i = 0; i < pocet * 4 && mista.flat().length < pocet; i++) {
    const x = michej(h.x0 - 190, h.x1 + 190, r()), z = michej(h.z0 - 190, h.z1 + 190, r()), v = vyska(x, z);
    if (v.d < 5.5 || v.y < (P.porostOd ?? -Infinity) || tribuny.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 270)) continue;
    if (r() < 0.12) { kameny.push([x, v.y, z]); continue; }
    if (v.d < 30 && r() < 0.35) continue;
    mista[(r() * P.stromy.length) | 0].push([x, v.y, z]);
  }
  mista.forEach((m, t) => {
    const tv = TVARY[P.stromy[t]];
    const L = new T.InstancedMesh(tv.listi(), mat(tv.oboustranne ? { side: T.DoubleSide } : {}), m.length), K = tv.kmen && new T.InstancedMesh(tv.kmen(), mat({ color: P.kmen }), m.length);
    m.forEach(([x, y, z], i) => {
      const s = 0.75 + r() * 0.85;
      o.position.set(x, y - 0.2, z); o.rotation.set(0, r() * 6.28, 0); o.scale.set(s, s * (0.9 + r() * 0.35), s); o.updateMatrix();
      L.setMatrixAt(i, o.matrix); K?.setMatrixAt(i, o.matrix);
      const barva = r() < 0.05 ? P.listi.at(-1) : P.listi[(r() * (P.listi.length - 1)) | 0];
      L.setColorAt(i, c.set(barva).multiplyScalar(0.88 + r() * 0.24));
    });
    L.receiveShadow = true;
    for (const c of [L, K]) if (c) { c.castShadow = c.userData.ozdoba = true; sk.add(c); }   // na nižší kvalitě se kreslí jen část (kvalita.js)
  });
  const S = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), mat({ color: P.kamen }), kameny.length);
  kameny.forEach(([x, y, z], i) => { const s = 0.5 + r() * 1.6; o.position.set(x, y + s * 0.2, z); o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.set(s, s * 0.7, s); o.updateMatrix(); S.setMatrixAt(i, o.matrix); });
  S.castShadow = S.userData.ozdoba = true;
  sk.add(S);
  return sk;
}

function mraky(P, h, r) {
  const g = new T.IcosahedronGeometry(1, 0), m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: P.mrak ?? 0xffffff, flatShading: true, roughness: 1, fog: false, emissive: P.mrak ?? 0xffffff, emissiveIntensity: 0.28 }), P.mraky * 5), o = new T.Object3D();
  let i = 0;
  for (let k = 0; k < P.mraky; k++) {
    const x = michej(h.x0 - 400, h.x1 + 400, r()), z = michej(h.z0 - 400, h.z1 + 400, r()), y = 95 + r() * 70, s = 9 + r() * 12;
    for (let j = 0; j < 5; j++) { o.position.set(x + (j - 2) * s * 0.8, y + r() * 4, z + (r() - 0.5) * s); o.scale.set(s * (1.15 - Math.abs(j - 2) * 0.25), s * 0.42, s * 0.7); o.rotation.y = r() * 6; o.updateMatrix(); m.setMatrixAt(i++, o.matrix); }
  }
  m.name = 'mraky';
  return m;
}

function napis(text, sirka, vyska, pozadi, barva) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * vyska / sirka);
  const x = c.getContext('2d'); x.fillStyle = pozadi; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = barva; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `italic 900 ${c.height * 0.72}px "Arial Black", Impact, sans-serif`;
  x.fillText(text, 512, c.height * 0.55);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return new T.MeshStandardMaterial({ map: t, roughness: 0.7 });
}

function brana(trat, svitici) {
  const g = new T.Group(), v = trat.vzorky[0], pul = v.sirka / 2 + 2.6, sl = mat({ color: 0x20242c, roughness: 0.5 }), cer = mat({ color: 0xe5383b });
  for (const s of [1, -1]) {
    const p = new T.Mesh(new T.BoxGeometry(1, 9, 1), sl); p.position.set(s * pul, 4.5, 0);
    const k = new T.Mesh(new T.BoxGeometry(1.5, 1.2, 1.5), cer); k.position.set(s * pul, 0.6, 0);
    g.add(p, k);
  }
  const n = napis('TURBOSMYK', pul * 2 + 1, 2.3, '#e5383b', '#ffffff');
  if (svitici) { n.emissiveMap = n.map; n.emissive.set(0xffffff); n.emissiveIntensity = 0.75; }
  const t = new T.Mesh(new T.BoxGeometry(pul * 2 + 1, 2.3, 0.7), [sl, sl, sl, sl, n, n]); t.position.y = 8.3;
  g.add(t);
  g.traverse((o) => { o.castShadow = true; });
  g.position.set(v.x, v.y, v.z); g.rotation.y = Math.atan2(v.tx, v.tz);
  return g;
}

/** Tribuny s diváky u startu; diváci skáčou (viz krok()). */
function tribuny(trat, P, r) {
  const g = new T.Group(), sed = mat({ color: 0xdfe3ea }), stre = mat({ color: P.strecha ?? 0x1e90ff }), lidi = [], o = new T.Object3D(), c = new T.Color();
  for (const [s, st] of TRIBUNY) {
    const m = trat.bod(s), bok = st * (m.sirka / 2 + trat.okraj + 8), p = trat.bod(s, bok), t = new T.Group();
    for (let k = 0; k < 5; k++) { const b = new T.Mesh(new T.BoxGeometry(26, 0.9 + k * 0.9, 1.7), sed); b.position.set(0, (0.9 + k * 0.9) / 2, k * 1.7); b.castShadow = b.receiveShadow = true; t.add(b); }
    const d = new T.Mesh(new T.BoxGeometry(27, 0.35, 10), stre); d.position.set(0, 9, 4.4); d.rotation.x = -0.12; d.castShadow = true; t.add(d);
    for (const x of [-12.6, 12.6]) { const q = new T.Mesh(new T.BoxGeometry(0.4, 9, 0.4), sed); q.position.set(x, 4.5, 8.4); t.add(q); }
    t.position.set(p.x, p.y - 0.3, p.z); t.rotation.y = m.smer + (st > 0 ? Math.PI / 2 : -Math.PI / 2);
    t.updateMatrixWorld(true); g.add(t);
    for (let k = 0; k < 5; k++) for (let i = 0; i < 17; i++) if (r() < 0.82) lidi.push(new T.Vector3(-12 + i * 1.5 + (r() - 0.5) * 0.4, 0.9 + k * 0.9 + 0.55, k * 1.7).applyMatrix4(t.matrixWorld));
  }
  const L = new T.InstancedMesh(new T.BoxGeometry(0.6, 1.1, 0.5), mat(), lidi.length);
  lidi.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); L.setMatrixAt(i, o.matrix); L.setColorAt(i, c.setHSL(r(), 0.75, 0.55)); });
  g.add(L);
  g.userData.krok = (cas) => { lidi.forEach((p, i) => { o.position.set(p.x, p.y + Math.max(0, Math.sin(cas * 7 + i * 1.7)) * 0.32, p.z); o.updateMatrix(); L.setMatrixAt(i, o.matrix); }); L.instanceMatrix.needsUpdate = true; };
  return g;
}

export function postavKrajinu(scena, trat) {
  const P = PROSTREDI[trat.def.prostredi] ?? PROSTREDI.louka, r = nahoda(trat.def.seminko ?? 42), h = hranice(trat), koren = new T.Group();
  const teren = TEREN[trat.def.prostredi], vyska = vyskaZeme(trat, P, r, teren?.vyska?.(trat, P)), neb = obloha(P), tr = tribuny(trat, P, r), mr = mraky(P, h, r), mosty = postavMosty(trat, P, vyska);
  const ze = zem(trat, P, vyska, h, teren?.barva?.(P)), [sil, svo, led] = silnice(trat, P);
  if (led) koren.add(led);
  if (mosty) koren.add(mosty);
  koren.add(neb, ze, sil, svo, mr, brana(trat, P.noc), tr);
  if (P.stromy.length) koren.add(porost(trat, P, vyska, h, r));
  const vyzdoba = VYZDOBA[trat.def.prostredi]?.({ trat, P, vyska, hranice: h, r, Plochy, zem: ze, silnice: sil, led });
  if (vyzdoba) koren.add(vyzdoba.koren);
  scena.fog = new T.Fog(P.mlha, P.mlhaOd, P.mlhaDo);
  const slunce = new T.DirectionalLight(P.slunce, P.slunceSila);
  slunce.castShadow = true;
  slunce.shadow.mapSize.set(2048, 2048);
  Object.assign(slunce.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 260 });
  slunce.shadow.bias = -0.0006; slunce.shadow.normalBias = 0.05;
  koren.add(slunce, slunce.target, new T.HemisphereLight(P.nebe, P.zemOdraz, P.okolni));
  scena.add(koren);
  const smer = new T.Vector3(...P.slunceSmer).normalize().multiplyScalar(130);
  return {
    koren, prostredi: P, hranice: h,
    /** Světlo a obloha jedou s kamerou; střed stínu se přichytává na mřížku, ať se stíny netřepou. */
    krok(cas, stred, kamera, auta = []) {
      const k = 140 / 2048 * 4, x = Math.round(stred.x / k) * k, z = Math.round(stred.z / k) * k;
      slunce.target.position.set(x, stred.y, z); slunce.position.set(x + smer.x, stred.y + smer.y, z + smer.z);
      neb.position.copy(kamera.position); mr.position.x = Math.sin(cas * 0.01) * 60;
      tr.userData.krok(cas); vyzdoba?.krok(cas, stred, kamera, auta);
    },
    zahod() { scena.remove(koren); vyzdoba?.zahod?.(); koren.traverse((o) => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) { m?.map?.dispose?.(); m?.dispose?.(); } }); },
  };
}
