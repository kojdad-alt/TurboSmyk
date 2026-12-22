// Kreslí věci na trati: běžící šipky na asfaltu a otáčející se kanystry s nitrem. Všech šipek je pár kreslicích volání, kanystry jedno.
import * as T from '../../vendor/three.min.js';
import { vytvorObjekty, SIPKY } from '../jadro/objekty.js';
import { omez } from '../jadro/matika.js';

const ZLUTA = new T.Color(0xffc400), ORANZOVA = new T.Color(0xff7a1a), VEL = 1.25;

function sit(p, c, material) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); if (c) g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.Mesh(g, material); m.frustumCulled = false; return m;
}

/** Šipky leží přesně na silnici: každý roh se počítá zvlášť, takže sedí i v kopci a v oblouku. */
function postavSipky(trat, sipky) {
  const deska = [], pasy = [[], [], []], zar = [], zarC = [], W = SIPKY.sirka, L = SIPKY.pul;
  for (const o of sipky) {
    const b = (d, x, y) => { const q = trat.bod(o.s + d, o.bok + x); return [q.x, q.y + y, q.z]; };
    // x roste doleva, proto pořadí rohů levý zadní, levý přední, pravý přední, pravý zadní
    const ctyr = (do_, l0, l1, p1, p0) => do_.push(...l0, ...p1, ...l1, ...l0, ...p0, ...p1);
    for (let d = -L; d < L - 0.01; d += L / 3) ctyr(deska, b(d, W, 0.055), b(d + L / 3, W, 0.055), b(d + L / 3, -W, 0.055), b(d, -W, 0.055));
    for (let k = 0; k < 3; k++) {
      const z = -L + 0.35 + k * 2.75, t = 1.55, hrot = 1.7, w = W - 0.45;
      ctyr(pasy[k], b(z, w, 0.075), b(z + t, w, 0.075), b(z + hrot + t, 0, 0.075), b(z + hrot, 0, 0.075));
      ctyr(pasy[k], b(z + hrot, 0, 0.075), b(z + hrot + t, 0, 0.075), b(z + t, -w, 0.075), b(z, -w, 0.075));
    }
    // závoj světla po stranách, aby byly šipky vidět už z dálky a z nízké kamery
    for (const st of [W, -W]) for (let d = -L; d < L - 0.01; d += L / 2) {
      const A = b(d, st, 0.05), B = b(d + L / 2, st, 0.05), C = b(d + L / 2, st * 1.04, 1.05), D = b(d, st * 1.04, 1.05);
      zar.push(...A, ...B, ...C, ...A, ...C, ...D);
      for (const v of [0.4, 0.4, 0, 0.4, 0, 0]) zarC.push(ZLUTA.r * v, ZLUTA.g * v, ZLUTA.b * v);
    }
  }
  const k = new T.Group();
  const mat = (o) => new T.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: -3, side: T.DoubleSide, ...o });
  const spodek = sit(deska, null, mat({ color: 0x1b1430 })), chevrony = pasy.map((p) => sit(p, null, mat({ color: ZLUTA, toneMapped: false, polygonOffsetFactor: -5 })));
  const zavoj = sit(zar, zarC, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
  zavoj.renderOrder = 3;
  k.add(spodek, ...chevrony, zavoj);
  return { koren: k, krok(cas) { chevrony.forEach((c, i) => { const v = Math.max(0, Math.cos((cas * 2.1 - i / 3) * Math.PI * 2)); c.material.color.copy(ORANZOVA).lerp(ZLUTA, v).multiplyScalar(0.72 + v * 0.75); }); zavoj.material.opacity = 0.75 + Math.sin(cas * 13) * 0.12; } };
}

/** Kanystr z několika těles slitých do jedné sítě s barvou na vrchol. */
function tvarKanystru() {
  const p = [], n = [], c = [], barva = new T.Color();
  const pridej = (g0, b, uprav) => {
    const g = g0.index ? g0.toNonIndexed() : g0; uprav?.(g); g.computeVertexNormals(); barva.set(b);
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) c.push(barva.r, barva.g, barva.b);
  };
  pridej(new T.CylinderGeometry(0.5, 0.5, 1.15, 10), 0x0a8dff);
  pridej(new T.CylinderGeometry(0.27, 0.5, 0.34, 10), 0x4fc3ff, (g) => g.translate(0, 0.745, 0));
  pridej(new T.CylinderGeometry(0.5, 0.36, 0.2, 10), 0x0668c4, (g) => g.translate(0, -0.675, 0));
  pridej(new T.CylinderGeometry(0.535, 0.535, 0.2, 10), 0xf6f9ff, (g) => g.translate(0, 0.42, 0));
  pridej(new T.CylinderGeometry(0.13, 0.13, 0.26, 8), 0xe8edf5, (g) => g.translate(0, 1.03, 0));
  pridej(new T.BoxGeometry(0.5, 0.12, 0.16), 0xff3b30, (g) => g.translate(0, 1.2, 0));
  // blesk na obou stranách
  const bl = new T.Shape([[0.12, 0.3], [-0.24, -0.06], [-0.03, -0.06], [-0.13, -0.44], [0.25, 0.05], [0.03, 0.05]].map(([x, y]) => new T.Vector2(x, y)));
  for (const u of [0, Math.PI]) pridej(new T.ExtrudeGeometry(bl, { depth: 0.1, bevelEnabled: false }), 0xffd21a, (g) => g.translate(0, -0.12, 0.45).rotateY(u));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
}

export function postavObjekty(koren, trat) {
  const vse = vytvorObjekty(trat), nitra = vse.map((o, i) => [o, i]).filter(([o]) => o.typ === 'nitro'), sipky = postavSipky(trat, vse.filter((o) => o.typ === 'sipky'));
  const M = new T.InstancedMesh(tvarKanystru(), new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.3, metalness: 0.15, emissive: 0x0b4f8f, emissiveIntensity: 0.55 }), nitra.length);
  const K = new T.InstancedMesh(new T.RingGeometry(0.72, 1.05, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x49d0ff, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }), nitra.length);
  M.castShadow = true; M.frustumCulled = K.frustumCulled = false; K.renderOrder = 1;
  const o3 = new T.Object3D(), vel = nitra.map(() => 1);
  koren.add(sipky.koren, M, K);
  return {
    /** Při vyhlášení výsledků by kanystr stál kameře přímo před objektivem. */
    ukaz(ano) { M.visible = K.visible = ano; },
    /** @param stav objekty z jádra závodu, ve stejném pořadí jako ty, podle kterých se stavělo */
    krok(stav, cas, dt) {
      sipky.krok(cas);
      nitra.forEach(([o, i], k) => {
        const cil = stav?.[i]?.chybi > 0 ? 0 : 1;
        vel[k] = omez(vel[k] + (cil ? 3.2 : -9) * dt, 0, 1);
        const v = vel[k], s = cil ? v * (1 + Math.sin(v * Math.PI) * 0.5) : v;   // návrat s malým přeskočením, zmizení rychle
        o3.position.set(o.x, o.y + 1.35 + Math.sin(cas * 2.6 + k) * 0.14, o.z); o3.rotation.set(0.22, cas * 2.2 + k * 0.9, 0, 'YXZ'); o3.scale.setScalar(Math.max(0.0001, s * VEL)); o3.updateMatrix(); M.setMatrixAt(k, o3.matrix);
        const pulz = 0.55 + 0.45 * s + Math.sin(cas * 5 + k) * 0.06;
        o3.position.set(o.x, o.y + 0.08, o.z); o3.rotation.set(0, 0, 0); o3.scale.setScalar(pulz * 1.25); o3.updateMatrix(); K.setMatrixAt(k, o3.matrix);
      });
      M.instanceMatrix.needsUpdate = K.instanceMatrix.needsUpdate = true;
    },
  };
}
