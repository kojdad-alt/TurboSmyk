// Průsvitné auto ducha. Hotový model auta se slije do jednoho tělesa, aby stál jen dvě kreslicí volání
// a nebyly přes sebe vidět vnitřní stěny.
import * as T from '../../vendor/three.min.js';
import { hladce, tlum } from '../jadro/matika.js';

const VERT = 'varying vec3 vN; varying vec3 vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }';
const FRAG = `uniform vec3 barva; uniform float sila; varying vec3 vN; varying vec3 vV;
void main() {
  float hrana = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
  gl_FragColor = vec4(mix(barva, vec3(1.0), 0.6 * hrana * hrana), sila * (0.6 + 0.35 * hrana));
  #include <colorspace_fragment>
}`;

/** Všechny viditelné části modelu v jednom tělese. */
function slij(koren) {
  const p = [], n = [], v = new T.Vector3(), nm = new T.Matrix3();
  koren.updateMatrixWorld(true);
  const zpet = koren.matrixWorld.clone().invert(), m = new T.Matrix4(), kus = new T.Matrix4();
  koren.traverseVisible((o) => {
    if (!o.isMesh || o.material.blending === T.AdditiveBlending) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, gp = g.attributes.position, gn = g.attributes.normal;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      m.multiplyMatrices(zpet, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, kus); m.multiply(kus); } nm.getNormalMatrix(m);
      for (let i = 0; i < gp.count; i++) { v.fromBufferAttribute(gp, i).applyMatrix4(m); p.push(v.x, v.y, v.z); v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  return g;
}

export function vytvorDucha3d(scena, odstin = 0x3fb4ff) {
  const koren = new T.Group(), barva = { value: new T.Color(odstin) }, sila = { value: 0 };
  const hloubka = new T.MeshBasicMaterial({ colorWrite: false, transparent: true }), vzhled = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { barva, sila }, transparent: true, depthWrite: false });
  const a = new T.Mesh(new T.BufferGeometry(), hloubka), b = new T.Mesh(a.geometry, vzhled);
  a.renderOrder = 4; b.renderOrder = 5; a.frustumCulled = b.frustumCulled = false;
  koren.add(a, b); koren.visible = false; scena.add(koren);
  const M = { x: 0, y: 0, z: 0, smer: 0 }, N = { ...M };
  let ukaz = 0;
  return {
    /** Převezme tvar z hotového modelu auta, ten už pak není potřeba. */
    barva(b) { barva.value.set(b); },
    model(auto) { a.geometry.dispose(); a.geometry = b.geometry = slij(auto.koren); auto.zahod(); ukaz = 0; },
    skryj() { koren.visible = false; ukaz = 0; },
    /** Zmizí a pomalu se zase objeví: na startovní čáře skočí zpátky k hráči. */
    zablikej() { ukaz = 0; },
    /** @param ja poloha hráče, @param oko poloha kamery: zblízka se duch ztratí, aby nezakrýval výhled */
    krok(duch, cas, ja, oko, dt) {
      duch.misto(cas, M); duch.misto(cas + 0.06, N);
      koren.position.set(M.x, M.y, M.z); koren.rotation.set(-Math.atan2(N.y - M.y, Math.max(0.5, Math.hypot(N.x - M.x, N.z - M.z))), M.smer, 0, 'YXZ');
      ukaz += (1 - ukaz) * tlum(4, dt);
      const kJa = Math.hypot(M.x - ja.x, M.z - ja.z), kOku = Math.hypot(M.x - oko.x, M.z - oko.z);
      sila.value = ukaz * (0.4 + 0.6 * hladce(2, 8, kJa)) * hladce(3, 6.5, kOku);
      koren.visible = sila.value > 0.02;
      return M;
    },
  };
}
