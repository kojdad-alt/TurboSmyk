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

export function vytvorDest({ pocet = 900, barva = 0x9fb0e8, sila = 0.3 } = {}) {
  const krabice = [46, 22, 46], g = mista(pocet, krabice, nahoda(5), 2);
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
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
