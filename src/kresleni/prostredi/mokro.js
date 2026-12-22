// Mokrá noční ulice bez desítek opravdových světel. Kaluže světla pod lampami jsou předem namalované v jedné mapě shora,
// odlesky na mokru počítá shader silnice jen z několika nejbližších světel.
import * as T from '../../../vendor/three.min.js';

// na telefonu stačí míň odlesků, shader je počítá pro každý bod silnice
const PEVNYCH = matchMedia('(pointer: coarse)').matches ? 8 : 14, AUT = 7, N = PEVNYCH + AUT;

/** Mapa světla shora: `kaluze` = { x, z, polomer, barva, sila }. Vrací texturu a převod světa na souřadnice mapy. */
export function namalujSvetlo(hranice, kaluze, cary, velikost) {
  const OKRAJ = 70, x0 = hranice.x0 - OKRAJ, z0 = hranice.z0 - OKRAJ, w = hranice.x1 - x0 + OKRAJ, h = hranice.z1 - z0 + OKRAJ;
  const c = document.createElement('canvas'); c.width = c.height = velikost;
  const x = c.getContext('2d'), mx = velikost / w, mz = velikost / h, css = (b, a) => `rgba(${b.map((v) => Math.round(v * 255)).join()},${a})`;
  x.fillStyle = '#000'; x.fillRect(0, 0, velikost, velikost); x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round';
  for (const { body, barva, sila } of cary) for (const [tl, a] of [[5, 0.1], [3, 0.16], [1.4, 0.22]]) {
    x.beginPath(); body.forEach(([a1, b1], i) => x[i ? 'lineTo' : 'moveTo']((a1 - x0) * mx, (b1 - z0) * mz));
    x.strokeStyle = css(barva, a * sila); x.lineWidth = tl * mx; x.stroke();
  }
  for (const k of kaluze) {
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, css(k.barva, k.sila)); g.addColorStop(0.35, css(k.barva, k.sila * 0.55)); g.addColorStop(0.7, css(k.barva, k.sila * 0.14)); g.addColorStop(1, css(k.barva, 0));
    x.setTransform(k.polomer * mx, 0, 0, k.polomer * mz, (k.x - x0) * mx, (k.z - z0) * mz); x.fillStyle = g; x.fillRect(-1, -1, 2, 2);
  }
  const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4;
  return { textura: t, meze: new T.Vector4(x0, z0, 1 / w, 1 / h) };
}

export function vytvorMokro(mapa, svetla, obzor) {
  const U = {
    uMapa: { value: mapa.textura }, uMeze: { value: mapa.meze }, uCas: { value: 0 }, uObzor: { value: new T.Color(obzor) },
    uSvP: { value: Array.from({ length: N }, () => new T.Vector3(0, -99, 0)) }, uSvB: { value: Array.from({ length: N }, () => new T.Vector3()) },
  };
  const nej = Array.from({ length: PEVNYCH + 1 }, () => ({ d: 0, s: null }));
  return {
    U,
    /** Přidá materiálu mokrý povrch a namalované světlo. */
    na(m, { lesk = 1 } = {}) {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, U);
        s.vertexShader = 'varying vec3 vSvet;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvSvet = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        s.fragmentShader = `varying vec3 vSvet; uniform sampler2D uMapa; uniform vec4 uMeze; uniform float uCas; uniform vec3 uObzor, uSvP[${N}], uSvB[${N}];
          float nah(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
          float sumik(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(nah(i), nah(i + vec2(1, 0)), f.x), mix(nah(i + vec2(0, 1)), nah(i + 1.0), f.x), f.y); }
        ` + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          {
            vec3 kaluz = texture2D(uMapa, (vSvet.xz - uMeze.xy) * uMeze.zw).rgb;
            totalEmissiveRadiance += diffuseColor.rgb * kaluz * 9.0;
            vec3 V = cameraPosition - vSvet; float dal = length(V); V /= dal;
            // velké louže s ostrým odrazem, mezi nimi jen vlhký asfalt s rozmazaným
            float louze = smoothstep(0.42, 0.72, sumik(vSvet.xz * 0.11) * 0.7 + sumik(vSvet.xz * 0.43 + 7.0) * 0.3);
            float zrno = (sumik(vSvet.xz * 5.0) - 0.5) * (1.0 - louze * 0.8) * 0.055 * smoothstep(90.0, 10.0, dal);
            float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0), K = mix(130.0, 520.0, louze), sila = mix(0.34, 1.0, louze) * (0.12 + 0.88 * fres) * ${lesk.toFixed(2)};
            vec3 odlesk = uObzor * fres * (0.25 + 0.75 * louze) * ${lesk.toFixed(2)};
            for (int i = 0; i < ${N}; i++) {
              vec3 L = uSvP[i] - vSvet; float d = length(L); vec2 h = normalize(L / d + V).xz + zrno;
              odlesk += uSvB[i] * exp(-dot(h, h) * K) * sila * step(0.0, L.y) / (1.0 + d * 0.035);
            }
            totalEmissiveRadiance += odlesk;
            roughnessFactor = mix(roughnessFactor, 0.35, louze * ${lesk.toFixed(2)});
          }`);
      };
      m.customProgramCacheKey = () => 'mokro' + lesk;
      return m;
    },
    /** Vybere nejbližší světla ke kameře. Slábnou k hranici výběru, takže při výměně nic neproblikne. */
    krok(cas, kx, kz, auta) {
      U.uCas.value = cas;
      for (const n of nej) { n.d = Infinity; n.s = null; }
      for (const s of svetla) {
        const d = (s.x - kx) ** 2 + (s.z - kz) ** 2;
        if (d >= nej[PEVNYCH].d) continue;
        let i = PEVNYCH; const novy = nej[PEVNYCH];
        while (i > 0 && nej[i - 1].d > d) { nej[i] = nej[i - 1]; i--; }
        novy.d = d; novy.s = s; nej[i] = novy;
      }
      const mez = Math.sqrt(nej[PEVNYCH].d);
      for (let i = 0; i < PEVNYCH; i++) {
        const { d, s } = nej[i], p = U.uSvP.value[i], b = U.uSvB.value[i];
        if (!s) { b.set(0, 0, 0); continue; }
        const v = s.sila * Math.min(1, Math.max(0, (mez - Math.sqrt(d)) / (mez * 0.3)));
        p.set(s.x, s.y, s.z); b.set(s.barva[0] * v, s.barva[1] * v, s.barva[2] * v);
      }
      // koncová světla a plameny nejbližších aut
      for (let i = 0; i < AUT; i++) {
        const a = auta?.[auta.length - 1 - i], p = U.uSvP.value[PEVNYCH + i], b = U.uSvB.value[PEVNYCH + i];
        if (!a) { b.set(0, 0, 0); continue; }
        p.set(a.x - Math.sin(a.smer) * 2.3, a.y + 0.75, a.z - Math.cos(a.smer) * 2.3);
        if (a.nitroJede) b.set(0.5, 1.6, 3.4); else if (a.turbo > 0) b.set(2.6, 1.2, 0.5); else b.set(1.5, 0.08, 0.1);
      }
    },
  };
}
