// Mrakodrapy: jedna krychle nakreslená tisíckrát. Okna, výlohy a neonové hrany počítá shader, takže se nestahuje ani nemaluje žádná textura.
import * as T from '../../../vendor/three.min.js';

const BARVY = [0x1d2036, 0x23233d, 0x191d30, 0x2a2440, 0x1b2638, 0x302742];

/** @param bloky {{x,y,z,uh,sx,sy,sz,sem:number,vyloha?:boolean,hrana?:number}[]} */
export function postavDomy(bloky, U) {
  const g = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); g.deleteAttribute('uv');
  const roz = new Float32Array(bloky.length * 4), dal = new Float32Array(bloky.length * 2), o = new T.Object3D(), c = new T.Color();
  const m = new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 }), s = new T.InstancedMesh(g, m, bloky.length);
  bloky.forEach((b, i) => {
    o.position.set(b.x, b.y, b.z); o.rotation.set(0, b.uh, 0); o.scale.set(b.sx, b.sy, b.sz); o.updateMatrix(); s.setMatrixAt(i, o.matrix);
    s.setColorAt(i, c.set(BARVY[Math.floor(b.sem * 97) % BARVY.length])); roz.set([b.sx, b.sy, b.sz, b.sem], i * 4); dal.set([b.vyloha ? 1 : 0, b.hrana ?? 0], i * 2);
  });
  g.setAttribute('roz', new T.InstancedBufferAttribute(roz, 4)); g.setAttribute('dal', new T.InstancedBufferAttribute(dal, 2));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uMapa: U.uMapa, uMeze: U.uMeze });
    sh.vertexShader = 'attribute vec4 roz; attribute vec2 dal; varying vec3 vMis; flat varying vec3 vSm; flat varying vec4 vRoz; flat varying vec2 vDal; varying vec3 vSvet;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvMis = position * roz.xyz; vSm = normal; vRoz = roz; vDal = dal; vSvet = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vMis; flat varying vec3 vSm; flat varying vec4 vRoz; flat varying vec2 vDal; varying vec3 vSvet; uniform sampler2D uMapa; uniform vec4 uMeze;
      float nah(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
      vec3 neon(float s) { return s < 0.25 ? vec3(1.0, 0.09, 0.32) : s < 0.5 ? vec3(0.06, 0.66, 1.0) : s < 0.75 ? vec3(0.48, 0.16, 1.0) : vec3(1.0, 0.42, 0.06); }
    ` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (abs(vSm.y) < 0.5) {
        float sem = vRoz.w, kraj = abs(vSm.x) > 0.5 ? 1.0 : 0.0, sir = kraj > 0.5 ? vRoz.z : vRoz.x, u = (kraj > 0.5 ? vMis.z : vMis.x) + sir * 0.5, v = vMis.y - vDal.x * 5.0;
        float typ = fract(sem * 13.7), cw = typ < 0.3 ? 1.9 : typ < 0.65 ? 2.7 : 3.6, ch = typ > 0.8 ? 4.2 : 3.4;
        cw = sir / max(1.0, floor(sir / cw));
        vec2 q = vec2(u / cw, v / ch), id = floor(q), f = fract(q), aa = fwidth(q) * 0.8 + 0.001;
        vec2 od = typ < 0.3 ? vec2(0.24, 0.12) : typ < 0.65 ? vec2(0.17, 0.24) : vec2(0.04, 0.34);
        vec2 ok = smoothstep(od - aa, od + aa, f) * (1.0 - smoothstep(1.0 - od - aa, 1.0 - od + aa, f));
        float k = sem * 311.0 + kraj * 17.0 + step(0.0, vSm.x + vSm.z) * 29.0;
        float h = nah(id + k), patro = step(0.86, nah(vec2(id.y, k))), sviti = max(step(0.6 + 0.22 * fract(sem * 5.3), h), patro * step(0.25, h));
        vec3 teplo = h > 0.93 ? vec3(0.32, 0.72, 1.0) : mix(vec3(1.0, 0.56, 0.2), vec3(1.0, 0.86, 0.6), nah(id.yx + k));
        float dalka = smoothstep(0.35, 1.0, max(aa.x, aa.y));
        float okno = mix(ok.x * ok.y * sviti, 0.13, dalka) * step(0.0, v) * step(vMis.y, vRoz.y - 1.6);
        totalEmissiveRadiance += teplo * okno * (0.55 + 0.75 * nah(id + k + 5.0));
        // tmavá okna se aspoň trochu lesknou oblohou
        totalEmissiveRadiance += vec3(0.02, 0.022, 0.06) * ok.x * ok.y * (1.0 - sviti) * (1.0 - dalka);
        if (vDal.x > 0.5 && vMis.y < 4.6) {
          float p = u / (sir / max(1.0, floor(sir / 5.5))), j = nah(vec2(floor(p), k)), fp = fract(p);
          float sklo = step(0.08, fp) * step(fp, 0.92) * step(0.5, vMis.y) * step(vMis.y, 3.4), cedule = step(0.08, fp) * step(fp, 0.92) * step(3.6, vMis.y) * step(vMis.y, 4.3);
          totalEmissiveRadiance += step(0.3, j) * (sklo * mix(vec3(1.0, 0.7, 0.4), neon(fract(j * 7.0)), 0.45) * (0.35 + 0.35 * smoothstep(0.5, 3.4, vMis.y)) + cedule * neon(fract(j * 7.0)) * 1.3);
        }
        // neonová linka po hraně střechy a svisle po rozích
        float hr = vDal.y, lin = max(step(vRoz.y - 0.7, vMis.y) * step(vMis.y, vRoz.y - 0.25), step(1.5, hr) * step(min(u, sir - u), 0.3));
        if (hr > 0.5) totalEmissiveRadiance += neon(fract(sem * 3.3)) * lin * 1.7;
        totalEmissiveRadiance += (diffuseColor.rgb + 0.03) * texture2D(uMapa, (vSvet.xz - uMeze.xy) * uMeze.zw).rgb * 5.0 * exp(-max(0.0, vSvet.y) * 0.13);
      }`);
  };
  return s;
}
