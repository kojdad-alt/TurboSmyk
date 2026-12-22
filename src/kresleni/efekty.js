// Kouř, jiskry a stopy pneumatik. Vše v pevných zásobnících, za jízdy se nic nealokuje.
import * as T from '../../vendor/three.min.js';

export const BARVY_STUPNU = [0xffffff, 0x46a6ff, 0xff9a26, 0xc75cff];

class Castice {
  constructor(scena, n, geo, mat) {
    this.n = n; this.i = 0; this.podil = 1; this.o = new T.Object3D(); this.zive = Array.from({ length: n }, () => ({ zije: 0, plno: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, v0: 1, v1: 1, g: 0, r: 0, barva: 0xffffff })); this.barvy = new Int32Array(n).fill(0xffffff);
    this.m = new T.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.c = new T.Color();
    for (let i = 0; i < n; i++) this.m.setColorAt(i, this.c.set(0xffffff));
    this.m.count = 0; scena.add(this.m);
  }
  pust(x, y, z, vx, vy, vz, zije, v0, v1, g, barva) {
    if (this.podil < 1 && Math.random() > this.podil) return;
    const p = this.zive[this.i]; Object.assign(p, { x, y, z, vx, vy, vz, zije, plno: zije, v0, v1, g, barva, r: Math.random() * 6 });
    this.i = (this.i + 1) % this.n;
  }
  /** Živé částice se skládají na začátek zásobníku, zbytek se vůbec nekreslí (celý zásobník kouře je 20 tisíc trojúhelníků). */
  krok(dt) {
    let n = 0;
    for (const p of this.zive) {
      if (p.zije <= 0 || (p.zije -= dt) <= 0) continue;
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 1.6 * dt; p.vz *= 1 - 1.6 * dt;
      const t = p.zije / p.plno, v = (p.v1 + (p.v0 - p.v1) * t) * Math.min(1, t * 2.4);
      this.o.position.set(p.x, p.y, p.z); this.o.rotation.set(p.r, p.r + p.zije * 2, 0); this.o.scale.setScalar(v); this.o.updateMatrix(); this.m.setMatrixAt(n, this.o.matrix);
      if (this.barvy[n] !== p.barva) { this.barvy[n] = p.barva; this.m.setColorAt(n, this.c.set(p.barva)); this.m.instanceColor.needsUpdate = true; }
      n++;
    }
    this.m.count = n; this.m.visible = n > 0; if (n) this.m.instanceMatrix.needsUpdate = true;
  }
}

class Stopy {
  constructor(scena, n) {
    this.n = n; this.i = 0; this.posledni = new Map();
    const g = new T.BufferGeometry(), idx = []; this.p = new Float32Array(n * 12); this.a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('sila', new T.BufferAttribute(this.a, 1).setUsage(T.DynamicDrawUsage)); g.setIndex(idx); g.setDrawRange(0, 0);
    const m = new T.MeshBasicMaterial({ color: 0x14161b, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute float sila; varying float vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS = sila;');
      s.fragmentShader = 'varying float vS;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= vS;\n#include <opaque_fragment>');
    };
    this.m = new T.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 1; scena.add(this.m);
  }
  /** Prodlouží stopu kola `klic`; sila 0 = stopa se přeruší. */
  kresli(klic, x, y, z, nx, nz, sila) {
    const pr = this.posledni.get(klic);
    if (!sila) { this.posledni.delete(klic); return; }
    const L = [x + nx * 0.17, y, z + nz * 0.17], P = [x - nx * 0.17, y, z - nz * 0.17];
    if (!pr) { this.posledni.set(klic, { L, P, sila }); return; }
    if ((pr.L[0] - L[0]) ** 2 + (pr.L[2] - L[2]) ** 2 < 0.35) return;
    const i = this.i; this.p.set([...pr.L, ...L, ...P, ...pr.P], i * 12); this.a.set([pr.sila, sila, sila, pr.sila], i * 4);
    this.i = (i + 1) % this.n; const g = this.m.geometry; if (g.drawRange.count < (i + 1) * 6) g.setDrawRange(0, (i + 1) * 6); g.attributes.position.needsUpdate = g.attributes.sila.needsUpdate = true;
    this.posledni.set(klic, { L, P, sila });
  }
}

export function vytvorEfekty(scena, slabe = false) {
  const kour = new Castice(scena, slabe ? 90 : 260, new T.IcosahedronGeometry(0.5, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false }));
  const jiskry = new Castice(scena, slabe ? 60 : 180, new T.BoxGeometry(0.07, 0.07, 0.2), new T.MeshBasicMaterial({ toneMapped: false }));
  const stopy = new Stopy(scena, slabe ? 700 : 2200);
  const sprej = new Castice(scena, slabe ? 140 : 460, new T.IcosahedronGeometry(0.5, 0), new T.MeshBasicMaterial({ transparent: true, opacity: 0.12, depthWrite: false }));
  let casovac = 0, prach = 0xb99b6b;
  const R = () => Math.random() - 0.5;
  return {
    /** Jaká část částic se kreslí (0–1), řídí to kvalita. */
    set podil(p) { kour.podil = jiskry.podil = sprej.podil = p; },
    /** Co se zvedá od kol mimo silnici: hlína, sníh, voda. */
    prach(b = 0xb99b6b) { prach = b; },
    /** Volá se jednou za snímek pro každé auto. */
    auto(j, dt, blizko) {
      const a = j.auto, s = Math.sin(a.smer), c = Math.cos(a.smer), zem = a.veVzduchu < 0.05;
      const smyka = zem && a.rychlost > 9 && (a.drift || Math.abs(a.smyk) > 0.16);
      for (const k of [-0.92, 0.92]) {
        const x = a.x + c * k - s * 1.3, z = a.z - s * k - c * 1.3;
        stopy.kresli(j.i * 2 + (k > 0), x, a.y + 0.075, z, c, -s, smyka && !a.mimo ? Math.min(0.55, 0.2 + Math.abs(a.smyk)) : 0);
        if (!blizko || !zem) continue;
        if (smyka) kour.pust(x + R() * 0.4, a.y + 0.25, z + R() * 0.4, R() * 2 + s * 2, 1.2 + Math.random(), R() * 2 + c * 2, 0.42 + Math.random() * 0.3, 0.35, 1.5, -0.6, a.mimo ? prach : 0xf4f6fa);
        else if (a.mimo && a.rychlost > 8 && casovac % 3 === 0) kour.pust(x, a.y + 0.2, z, R() * 3, 1.4, R() * 3, 0.5, 0.4, 1.5, 1, prach);
        if (a.drift && a.stupen > 0) for (let i = 0; i < 2; i++) jiskry.pust(x + R() * 0.3, a.y + 0.15, z + R() * 0.3, R() * 7 - s * 4, 2 + Math.random() * 4, R() * 7 - c * 4, 0.28 + Math.random() * 0.2, 1, 0.3, 16, BARVY_STUPNU[a.stupen]);
      }
    },
    vybuch(a, barva, n = 26) { for (let i = 0; i < n; i++) jiskry.pust(a.x - Math.sin(a.smer) * 2, a.y + 0.5, a.z - Math.cos(a.smer) * 2, R() * 16, 2 + Math.random() * 6, R() * 16, 0.4 + Math.random() * 0.25, 1.5, 0.3, 14, barva); },
    naraz(a, sila) { for (let i = 0; i < Math.min(24, 4 + sila); i++) jiskry.pust(a.x + R() * 2, a.y + 0.6, a.z + R() * 2, R() * 14, 2 + Math.random() * 5, R() * 14, 0.3 + Math.random() * 0.3, 1, 0.2, 18, 0xffd166); },
    /** Sebraný kanystr: modrá sprška na místě, kde stál. */
    sebrano(o) { for (let i = 0; i < 18; i++) { const u = i / 18 * 6.28; jiskry.pust(o.x, o.y + 1.2, o.z, Math.sin(u) * 6, 2 + Math.random() * 5, Math.cos(u) * 6, 0.35 + Math.random() * 0.25, 1.8, 0.3, 13, i % 3 ? 0x35c3ff : 0xffffff); } },
    dopad(a) { for (let i = 0; i < 14; i++) { const u = i / 14 * 6.28; kour.pust(a.x + Math.sin(u), a.y + 0.2, a.z + Math.cos(u), Math.sin(u) * 7, 0.6, Math.cos(u) * 7, 0.5, 0.5, 1.6, 0, 0xe9edf3); } },
    konfety(p, n = 140) { for (let i = 0; i < n; i++) jiskry.pust(p.x + R() * 14, p.y + 7 + Math.random() * 3, p.z + R() * 4, R() * 9, 3 + Math.random() * 5, R() * 9, 1.6 + Math.random(), 2, 1.4, 5, [0xff3b30, 0xffc400, 0x22c55e, 0x1e90ff, 0xc75cff][i % 5]); },
    /** Voda od kol na mokré silnici. Za hráčovým autem je níž a mizí dřív, aby nezakryla výhled. */
    voda(a, moje) {
      if (a.veVzduchu > 0.05 || a.rychlost < 12) return;
      const s = Math.sin(a.smer), c = Math.cos(a.smer), r = a.rychlost, sila = Math.min(1, (r - 12) / 40);
      for (const k of [-0.85, 0.85]) if (Math.random() < 0.3 + sila * 0.7) {
        const t = 0.2 + Math.random() * 0.55;
        sprej.pust(a.x + c * k - s * 1.7 + R() * 0.3, a.y + 0.2, a.z - s * k - c * 1.7 + R() * 0.3, s * r * t + c * k * 1.6 + R() * 2, (moje ? 0.7 : 1.6) + Math.random() * (moje ? 0.9 : 2.2) * sila, c * r * t - s * k * 1.6 + R() * 2, moje ? 0.3 : 0.5 + Math.random() * 0.35, 0.35, moje ? 0.75 : 1.55, 2.2, 0xe6edf4);
      }
    },
    krok(dt) { casovac++; kour.krok(dt); jiskry.krok(dt); sprej.krok(dt); },
  };
}
