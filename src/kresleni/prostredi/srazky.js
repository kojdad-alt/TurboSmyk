// Déšť a sníh: částice v krabici kolem kamery, pohyb počítá grafická karta, takže za jízdy stojí jedno kreslení a žádnou práci procesoru.
import * as T from '../../../vendor/three.min.js';
import { nahoda } from '../../jadro/matika.js';

const ZABAL = `vec3 zabal(vec3 p) { return mod(p - cameraPosition + uKrabice * 0.5, uKrabice) - uKrabice * 0.5 + cameraPosition; }`;

function mista(n, krabice, r, opakuj) {
  const p = new Float32Array(n * opakuj * 3), k = new Float32Array(n * opakuj * 2);
  for (let i = 0; i < n; i++) { const a = [r() * krabice[0], r() * krabice[1], r() * krabice[2]], s = r(); for (let j = 0; j < opakuj; j++) { p.set(a, (i * opakuj + j) * 3); k.set([j, s], (i * opakuj + j) * 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('konec', new T.BufferAttribute(k, 2));
  return g;
}

/** @param denni ve dne by se světlé kapky na světlém nebi sečetly a zmizely, proto se kreslí přes obraz */
export function vytvorDest({ pocet = 900, barva = 0x9fb0e8, sila = 0.3, denni = false } = {}) {
  const krabice = [46, 22, 46], g = mista(pocet, krabice, nahoda(5), 2);
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: denni ? T.NormalBlending : T.AdditiveBlending,
    uniforms: { uCas: { value: 0 }, uKrabice: { value: new T.Vector3(...krabice) }, uBarva: { value: new T.Color(barva) }, uSila: { value: sila }, uVitr: { value: new T.Vector3() } },
    vertexShader: `attribute vec2 konec; uniform float uCas; uniform vec3 uKrabice, uVitr; varying float vA; ${ZABAL}
      void main() { vec3 p = zabal(position + vec3(1.5, -26.0 - konec.y * 8.0, 0.7) * uCas); p += (vec3(-0.05, 0.75, -0.03) + uVitr) * konec.x;
        vA = (1.0 - konec.x) * smoothstep(23.0, 12.0, distance(p.xz, cameraPosition.xz)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 uBarva; uniform float uSila; varying float vA; void main() { gl_FragColor = vec4(uBarva, vA * uSila); }`,
  });
  const o = new T.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 5;
  let kryti = 1;
  return {
    o,
    /** @param {boolean} podStrechou v tunelu neprší */
    krok(cas, dt, podStrechou, a) {
      kryti += ((podStrechou ? 0 : 1) - kryti) * Math.min(1, dt * 7); o.visible = kryti > 0.02;
      m.uniforms.uCas.value = cas % 600; m.uniforms.uSila.value = sila * kryti;
      // kapky se s rychlostí natáhnou proti směru jízdy
      m.uniforms.uVitr.value.set(Math.sin(a.pohyb), 0, Math.cos(a.pohyb)).multiplyScalar(-a.rychlost * 0.012);
    },
  };
}

export function vytvorSnih({ pocet = 1600, velikost = 0.15 } = {}) {
  const krabice = [64, 30, 64], g = mista(pocet, krabice, nahoda(9), 1);
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uCas: { value: 0 }, uKrabice: { value: new T.Vector3(...krabice) }, uV: { value: velikost }, uVyska: { value: 700 } },
    vertexShader: `attribute vec2 konec; uniform float uCas, uV, uVyska; uniform vec3 uKrabice; varying float vA; ${ZABAL}
      void main() { float k = konec.y * 6.28; vec3 p = zabal(position + vec3(2.6, -2.6 - konec.y * 1.8, 1.2) * uCas + vec3(sin(uCas * 1.3 + k * 3.0), 0.0, cos(uCas * 1.1 + k * 5.0)) * 0.7);
        vec4 q = viewMatrix * vec4(p, 1.0); vA = smoothstep(32.0, 18.0, distance(p.xz, cameraPosition.xz)) * smoothstep(0.6, 2.5, -q.z);
        gl_Position = projectionMatrix * q; gl_PointSize = clamp(uV * (0.6 + konec.y * 0.8) * uVyska * projectionMatrix[1][1] / max(0.4, -q.z), 1.6, 26.0); }`,
    fragmentShader: 'varying float vA; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 1.0, 1.0, vA * 0.92 * smoothstep(0.5, 0.28, r)); }',
  });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.onBeforeRender = (r) => { m.uniforms.uVyska.value = r.domElement.height / 2; };
  return { o, krok(cas) { m.uniforms.uCas.value = cas % 900; } };
}
