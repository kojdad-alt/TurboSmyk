// Moře: low-poly hladina, která se vlní na grafické kartě. Mělčina je tyrkysová, u břehu běží pěna, daleko pokračuje klidná plocha k obzoru.
import * as T from '../../../vendor/three.min.js';

const VLNA = 'float vlna(vec2 p) { return sin(p.x * 0.11 + uCas * 1.1) * 0.16 + sin(p.y * 0.14 - uCas * 0.9 + p.x * 0.05) * 0.14 + sin((p.x + p.y) * 0.31 + uCas * 1.7) * 0.07; }';

/**
 * @param o {{x0:number, x1:number, z0:number, z1:number, krok?:number, hladina:number, dno:(x:number, z:number) => number, barvy:number[]}}
 *   dno vrací výšku země; barvy = [mělčina, hloubka, pěna]
 */
export function vytvorVodu(o) {
  const K = o.krok ?? 11, nx = Math.ceil((o.x1 - o.x0) / K), nz = Math.ceil((o.z1 - o.z0) / K), p = [], h = [], ix = [], g = new T.BufferGeometry(), hl = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    // posunuté uzly, ať není vidět pravidelná mřížka
    const x = o.x0 + (i + (Math.sin(i * 12.9 + j * 78.2) * 0.33)) * K, z = o.z0 + (j + (Math.sin(i * 39.3 + j * 11.1) * 0.33)) * K, d = o.hladina - o.dno(x, z);
    p.push(x, 0, z); h.push(d); hl.push(d);
  }
  const N = nz + 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = i * N + j, b = a + 1, c = a + N, d = c + 1;
    for (const t of (i + j) % 2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]) if (t.some((k) => hl[k] > -1.6)) ix.push(...t);   // pod pevninou se nekreslí
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('hloubka', new T.Float32BufferAttribute(h, 1)); g.setIndex(ix); g.computeVertexNormals();
  const [mel, hlub, pena] = o.barvy.map((b) => new T.Color(b)), U = { uCas: { value: 0 }, uMel: { value: mel }, uHlub: { value: hlub }, uPena: { value: pena } };
  const m = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.32, metalness: 0.05 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = `attribute float hloubka; varying float vHl; varying vec2 vXz; uniform float uCas;\n${VLNA}\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHl = hloubka; vXz = position.xz; transformed.y += vlna(position.xz) * smoothstep(0.0, 1.6, hloubka + 0.4);');
    s.fragmentShader = 'varying float vHl; varying vec2 vXz; uniform float uCas; uniform vec3 uMel; uniform vec3 uHlub; uniform vec3 uPena;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = mix(uMel, uHlub, smoothstep(0.4, 6.5, vHl));
      float okraj = vHl + sin(vXz.x * 0.21 + vXz.y * 0.17) * 0.18, bezi = fract(uCas * 0.16);
      float pena = 1.0 - smoothstep(0.12, 0.2, okraj);
      pena = max(pena, (1.0 - smoothstep(0.05, 0.1, abs(okraj - 1.5 * (1.0 - bezi)))) * smoothstep(0.0, 0.25, bezi) * 0.8);
      diffuseColor.rgb = mix(diffuseColor.rgb, uPena, pena);`);
  };
  const voda = new T.Mesh(g, m); voda.position.y = o.hladina; voda.receiveShadow = true;
  const dal = new T.Mesh(new T.RingGeometry(1, 890, 40, 1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: hlub, roughness: 0.5 })); dal.position.y = o.hladina - 0.6;
  const koren = new T.Group(); koren.add(voda, dal);
  return { koren, krok(cas, kamera) { U.uCas.value = cas % 1000; dal.position.x = kamera.position.x; dal.position.z = kamera.position.z; } };
}
