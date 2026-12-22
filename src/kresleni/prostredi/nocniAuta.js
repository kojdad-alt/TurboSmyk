// Světla aut v noci: kužel na silnici, záře světel a jedno opravdové světlo pro hráče. Ostatní auta se jen tváří, že svítí.
import * as T from '../../../vendor/three.min.js';
import { MODELY } from '../../data/modely.js';

const MAX = 12, mista = new Map();

/** Kde má auto světlomety a koncová světla: vyčte se z receptu na vzhled, takže nové auto svítí samo. */
export function svetlaAuta(id) {
  if (!mista.has(id)) {
    const najdi = (latka, st, jinak) => {
      let nej = null;
      for (const [tvar, l, a, b] of MODELY[id]?.dily ?? []) {
        if (l !== latka || !Array.isArray(a) || !Array.isArray(b)) continue;
        const z = tvar === 'kvadr' ? a[2] + (st * b[2]) / 2 : st > 0 ? Math.max(a[2], b[2]) : Math.min(a[2], b[2]);
        // jeden pás přes celou šířku se bere jako dvě světla
        if (!nej || z * st > nej.z * st) nej = { x: Math.abs(a[0]) > 0.2 || tvar !== 'kvadr' ? Math.abs(a[0]) : b[0] * 0.36, y: a[1], z };
      }
      return nej ?? jinak;
    };
    mista.set(id, { vpredu: najdi('svetlo', 1, { x: 0.62, y: 0.64, z: 2.2 }), vzadu: najdi('brzda', -1, { x: 0.62, y: 0.76, z: -2.2 }) });
  }
  return mista.get(id);
}

export function zareTextura(kuzel = false) {
  const c = document.createElement('canvas'); c.width = 64; c.height = kuzel ? 128 : 64;
  const x = c.getContext('2d'), d = x.createImageData(c.width, c.height);
  for (let j = 0; j < c.height; j++) for (let i = 0; i < 64; i++) {
    const u = (i + 0.5) / 32 - 1, v = (j + 0.5) / c.height;
    // kužel: v = 1 je u nárazníku; dva světlomety, které se do dálky slijí a rozšíří
    const r = Math.hypot(u, v * 2 - 1), s = 0.16 + (1 - v) * 0.42, l = Math.exp(-(((Math.abs(u) - 0.2 - (1 - v) * 0.1) / s) ** 2) * 1.6);
    const a = kuzel ? l * Math.min(1, (1 - v) * 9) * v ** 1.5 * Math.max(0, 1 - Math.abs(u) ** 3) : Math.max(0, 1 - r) ** 2.4;
    d.data.set([255, 255, 255, Math.round(a * 255)], (j * 64 + i) * 4);
  }
  x.putImageData(d, 0, 0);
  return new T.CanvasTexture(c);
}

/** Zářící tečky natočené ke kameře: mista = [x, y, z, r, g, b, velikost]. */
export function zare(n, textura) {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3), b = new Float32Array(n * 3), v = new Float32Array(n);
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('barva', new T.BufferAttribute(b, 3)); g.setAttribute('vel', new T.BufferAttribute(v, 1));
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: textura }, uVyska: { value: 700 } },
    vertexShader: 'attribute vec3 barva; attribute float vel; uniform float uVyska; varying vec3 vB; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); vB = barva * smoothstep(620.0, 160.0, -q.z); gl_Position = projectionMatrix * q; gl_PointSize = min(420.0, vel * uVyska * projectionMatrix[1][1] / max(0.1, -q.z)); }',
    fragmentShader: 'uniform sampler2D uT; varying vec3 vB; void main() { gl_FragColor = vec4(vB, texture2D(uT, gl_PointCoord).a); }',
  });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 4;
  o.onBeforeRender = (r) => { m.uniforms.uVyska.value = r.domElement.height / 2; };
  return { o, dej(i, x, y, z, r, gg, bb, vel) { p.set([x, y, z], i * 3); b.set([r, gg, bb], i * 3); v[i] = vel; }, hotovo(pocet) { g.setDrawRange(0, pocet); for (const a of Object.values(g.attributes)) a.needsUpdate = true; } };
}

export function vytvorNocniAuta() {
  const koren = new T.Group(), tex = zareTextura(), o = new T.Object3D(); o.rotation.order = 'YXZ';
  const plocha = new T.PlaneGeometry(9, 19).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, 11.4);
  const kuzely = new T.InstancedMesh(plocha, new T.MeshBasicMaterial({ map: zareTextura(true), color: 0xffe9bd, opacity: 0.6, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, fog: false }), MAX);
  kuzely.frustumCulled = false; kuzely.renderOrder = 2;
  const body = zare(MAX * 4, tex), svetlo = new T.SpotLight(0xffe6b8, 260, 75, 0.5, 0.75, 1.15); svetlo.castShadow = false;
  koren.add(kuzely, body.o, svetlo, svetlo.target);
  return {
    koren,
    /** Bez aut (stupně vítězů) se z hráčových světlometů stane reflektor na scénu. */
    krok(auta, stred, kamera) {
      let n = 0;
      for (const a of auta) {
        if (n >= MAX) break;
        const s = Math.sin(a.smer), c = Math.cos(a.smer), sklon = a.misto ? Math.atan(a.misto.sklon * Math.cos(a.smer - Math.atan2(a.misto.tx, a.misto.tz))) : 0;
        o.position.set(a.x, a.y + 0.1, a.z); o.rotation.set(-sklon, a.smer, 0); o.updateMatrix(); kuzely.setMatrixAt(n, o.matrix);
        const { vpredu: V, vzadu: Z } = svetlaAuta(a.typ?.id), zv = V.z + 0.1, zz = Z.z - 0.1;
        for (let k = 0; k < 2; k++) {
          const xv = k ? V.x : -V.x, xz = k ? Z.x : -Z.x;
          body.dej(n * 4 + k, a.x + s * zv + c * xv, a.y + V.y + sklon * zv, a.z + c * zv - s * xv, 0.75, 0.66, 0.45, 1.5);
          body.dej(n * 4 + 2 + k, a.x + s * zz + c * xz, a.y + Z.y + sklon * zz, a.z + c * zz - s * xz, 0.85, 0.03, 0.05, 1.1);
        }
        n++;
      }
      kuzely.count = n; kuzely.instanceMatrix.needsUpdate = true; body.hotovo(n * 4);
      const hrac = auta.at(-1);
      if (!hrac) { svetlo.position.copy(kamera.position); svetlo.position.y += 5; svetlo.target.position.set(stred.x, stred.y + 2, stred.z); return; }
      const s = Math.sin(hrac.smer), c = Math.cos(hrac.smer), sk = hrac.misto?.sklon ?? 0;
      svetlo.position.set(hrac.x + s * 1.6, hrac.y + 1.15, hrac.z + c * 1.6); svetlo.target.position.set(hrac.x + s * 24, hrac.y + 0.2 + sk * 22, hrac.z + c * 24);
    },
  };
}
