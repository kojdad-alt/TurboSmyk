// Zasněžené hory: smrky, sruby, lanovka, zamrzlé jezero, štíty na obzoru a padající sníh.
import * as T from '../../../vendor/three.min.js';
import { nahoda } from '../../jadro/matika.js';
import { vytvorSnih } from './srazky.js';
import { smrk, balvan, srub, oknaSrubu, snehulak, kabinka, stozar, slep, kvadr } from './modely.js';
import { tabuleZatacek, useky } from './stavby.js';
import { hladinaLedu } from './horyTeren.js';

const M = (o) => new T.MeshStandardMaterial({ flatShading: true, roughness: 0.9, vertexColors: true, ...o });

/** Led: praskliny a navátý sníh se počítají z polohy, takže silnice přes jezero plynule přechází do hladiny. */
function ledovy(m, nebe, navato) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uNebe = { value: new T.Color(nebe) };
    s.vertexShader = 'varying vec3 vSvet;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvSvet = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vSvet; uniform vec3 uNebe; float vSnih;
      vec2 nah2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
      float sumik(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(nah2(i).x, nah2(i + vec2(1, 0)).x, f.x), mix(nah2(i + vec2(0, 1)).x, nah2(i + 1.0).x, f.x), f.y); }
      float prasklina(vec2 p, float w) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(x, y), d = g + nah2(i + g) - f; float q = dot(d, d); if (q < a) { b = a; a = q; } else if (q < b) b = q; } float e = sqrt(b) - sqrt(a), aa = fwidth(e); return 1.0 - smoothstep(w, w + max(aa, 0.02), e); }
    ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 p = vSvet.xz + (sumik(vSvet.xz * 0.2) - 0.5) * 3.0; float dal = smoothstep(150.0, 40.0, distance(cameraPosition, vSvet));
        float pr = max(prasklina(p * 0.075, 0.018), prasklina(p * 0.23 + 4.0, 0.012) * 0.5) * dal;
        vSnih = smoothstep(${(0.72 - navato * 0.3).toFixed(2)}, ${(0.95 - navato * 0.22).toFixed(2)}, sumik(vSvet.xz * vec2(0.045, 0.09)) * 0.65 + sumik(vSvet.xz * 0.24) * 0.35);
        diffuseColor.rgb *= mix(mix(vec3(0.24, 0.52, 0.68), vec3(0.42, 0.7, 0.82), sumik(vSvet.xz * 0.035)), vec3(0.88, 0.97, 1.0), pr * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.98), vSnih);
      }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.34, 0.95, vSnih);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uNebe * pow(1.0 - clamp(normalize(cameraPosition - vSvet).y, 0.0, 1.0), 4.0) * 0.55 * (1.0 - vSnih);`);
  };
  m.customProgramCacheKey = () => 'led' + navato;
  return m;
}

/** Hřebeny na obzoru: dva pásy štítů, vzdálenější jsou světlejší a splývají s oparem. */
function stity(h, r) {
  const p = [], b = [], sx = (h.x0 + h.x1) / 2, sz = (h.z0 + h.z1) / 2, c = new T.Color(), opar = new T.Color(0xc6d6f0), snih = new T.Color(0xffffff), skala = new T.Color(0x74809c);
  for (const [D, vyska, n, kryti] of [[790, 330, 58, 0.62], [610, 215, 52, 0.36]]) {
    // každý štít je klikatý hřeben ze tří řad bodů: pata, rameno a vrchol
    const f = [r() * 6, r() * 6, r() * 6], profil = (u) => 0.52 + 0.24 * Math.sin(u * 3 + f[0]) + 0.16 * Math.sin(u * 7 + f[1]) + 0.12 * Math.sin(u * 13 + f[2]);
    const rady = [0, 0.38, 0.72, 1].map((t, j) => Array.from({ length: n }, (_, i) => { const u = ((i + (j % 2) * 0.5) / n) * 6.2832, zub = i % 2 ? 1 : 0.7, H = vyska * profil(u) * (j === 3 ? zub + r() * 0.22 : 0.78 + r() * 0.3), d = D + (t - 0.5) * 190 + (r() - 0.5) * 34; return [sx + Math.cos(u) * d, t * H - 25, sz + Math.sin(u) * d, t]; }));
    const troj = (A, B, C) => { const t = (A[3] + B[3] + C[3]) / 3; c.copy(t + (r() - 0.5) * 0.3 > 0.5 ? snih : skala).lerp(opar, Math.min(1, kryti + (1 - t) * 0.42)); for (const q of [A, B, C]) { p.push(q[0], q[1], q[2]); b.push(c.r, c.g, c.b); } };
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const A = rady[j][i], B = rady[j][(i + 1) % n], C = rady[j + 1][i], E = rady[j + 1][(i + 1) % n]; if (j % 2) { troj(A, C, E); troj(A, E, B); } else { troj(A, C, B); troj(B, C, E); } }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b, 3)); g.computeVertexNormals();
  return new T.Mesh(g, M({ fog: false, roughness: 1, side: T.DoubleSide }));
}

/** Výstražné tabule před ledem: modrý kosočtverec s vločkou po obou stranách silnice. */
function vystrahy(trat) {
  const g = new T.Group(), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.translate(64, 64); x.fillStyle = '#fff'; x.beginPath(); for (const [a, b] of [[0, -62], [62, 0], [0, 62], [-62, 0]]) x.lineTo(a, b); x.fill(); x.fillStyle = '#1c62c9'; x.beginPath(); for (const [a, b] of [[0, -53], [53, 0], [0, 53], [-53, 0]]) x.lineTo(a, b); x.fill();
  x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -32); x.moveTo(-9, -29); x.lineTo(0, -19); x.lineTo(9, -29); x.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const m = new T.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }), tyc = new T.MeshStandardMaterial({ color: 0x5a6172 });
  for (const u of useky(trat, 'led')) for (const dal of [70, 30]) for (const st of [1, -1]) {
    const s = u[0].s - dal, w = trat.bod(s), p = trat.bod(s, st * (w.sirka / 2 + trat.okraj + 1.5)), k = new T.Group();
    const d = new T.Mesh(new T.PlaneGeometry(2.7, 2.7), m), n = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 2.8, 5), tyc); d.position.set(0, 3.2, 0); n.position.set(0, 1.2, -0.08); d.castShadow = n.castShadow = true;
    k.add(d, n); k.position.set(p.x, p.y, p.z); k.rotation.y = w.smer + Math.PI; g.add(k);
  }
  return g;
}

export function postavHory({ trat, P, vyska, hranice: h, silnice, led }) {
  const r = nahoda((trat.def.seminko ?? 1) * 53), koren = new T.Group(), slabe = matchMedia('(pointer: coarse)').matches, o = new T.Object3D(), c = new T.Color(), U = { uCas: { value: 0 } }, obsazeno = [];
  const volno = (x, z, R) => !obsazeno.some((q) => Math.hypot(q[0] - x, q[1] - z) < R + q[2]);
  const nejbliz = (x, z) => trat.vzorky[trat.najdi(x, z).i];
  /** Rozmístí kopie jednoho modelu. mista = [x, y, z, otočení, měřítko, barva] */
  const dil = (g, m, mista, stin = true) => {
    const I = new T.InstancedMesh(g, m, Math.max(1, mista.length)); I.count = mista.length;
    mista.forEach(([x, y, z, u = 0, s = 1, b], i) => { o.position.set(x, y, z); o.rotation.set(0, u, 0); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix(); I.setMatrixAt(i, o.matrix); if (b !== undefined) I.setColorAt(i, c.set(b)); });
    I.castShadow = stin; I.receiveShadow = true; koren.add(I); return I;
  };

  // --- jezero
  const L = useky(trat, 'led').flat(), hladina = hladinaLedu(trat);
  if (L.length) {
    const xs = L.map((b) => b.x), zs = L.map((b) => b.z), x0 = Math.min(...xs) - 85, x1 = Math.max(...xs) + 85, z0 = Math.min(...zs) - 85, z1 = Math.max(...zs) + 85;
    const g = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), hl = new T.Mesh(g, ledovy(new T.MeshStandardMaterial({ color: 0xffffff }), P.obloha[1], 1));
    hl.position.set((x0 + x1) / 2, hladina - 0.16, (z0 + z1) / 2); hl.receiveShadow = true; koren.add(hl);
    if (led) ledovy(led.material, P.obloha[1], 0);
  }

  // --- lanovka: od úpatí na vrchol přes zatáčky
  const lana = [], kabin = [];
  if (trat.def.lanovka) {
    const [[ax, az], [bx, bz]] = trat.def.lanovka, D = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / D, uz = (bz - az) / D, st = [];
    const zeme = (s) => vyska(ax + ux * s, az + uz * s);
    for (let s = 0; s <= D; s += 3) if (!st.length || (s - st.at(-1).s > 44 && zeme(s).d > 3) || s > D - 3) { const v = zeme(s); st.push({ s, z: v.y, y: v.y + (s === 0 || s > D - 3 ? 7 : 17) }); }
    // lano nesmí jít nízko nad silnicí, sloupy se kvůli tomu případně natáhnou
    const lano = (s) => { let i = 0; while (i < st.length - 2 && st[i + 1].s < s) i++; const a = st[i], b = st[i + 1], t = (s - a.s) / (b.s - a.s); return a.y + (b.y - a.y) * t - 4 * t * (1 - t) * (b.s - a.s) * 0.035; };
    for (let k = 0; k < 40; k++) { let ok = true; for (let s = 6; s < D - 6; s += 4) { const v = zeme(s); if (lano(s) < v.y + 11) { ok = false; for (const q of st) if (Math.abs(q.s - s) < 50 && q.s > 0 && q.s < D - 3) q.y += 1; } } if (ok) break; }
    const uhel = Math.atan2(ux, uz), bok = 1.9;
    dil(stozar(), M(), st.slice(1, -1).map((q) => [ax + ux * q.s, q.z - 1, az + uz * q.s, uhel, [1, q.y - q.z + 1.4, 1]]));
    dil(slep([[kvadr(0, 0.25, 0, 5, 0.35, 0.5), 0x8a93a8], ...[1, -1].map((k) => [kvadr(k * bok, 0, 0, 0.35, 0.5, 2.2), 0xe5383b])]), M(), st.slice(1, -1).map((q) => [ax + ux * q.s, q.y, az + uz * q.s, uhel]));
    for (const k of [1, -1]) { let pr = null; for (let s = 0; s <= D; s += 6) { const b = [ax + ux * s + uz * k * bok, lano(s), az + uz * s - ux * k * bok]; if (pr) lana.push(...pr, ...b); pr = b; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(lana, 3)); koren.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x2a3040 })));
    const n = 16, I = dil(kabinka(), M({ roughness: 0.5 }), Array.from({ length: n }, (_, i) => [0, 0, 0, 0, 1, [0xe5383b, 0xffc400, 0x1e90ff, 0x22b573][i % 4]])); I.frustumCulled = false;
    kabin.push((cas) => {
      for (let i = 0; i < n; i++) { const dolu = i % 2, t = ((i >> 1) / (n / 2) + (cas * 5.5) / D + dolu * 0.06) % 1, s = (dolu ? 1 - t : t) * D, k = dolu ? -1 : 1; o.position.set(ax + ux * s + uz * k * bok, lano(s), az + uz * s - ux * k * bok); o.rotation.set(Math.sin(cas * 1.4 + i) * 0.04, uhel, 0); o.scale.setScalar(1); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }
      I.instanceMatrix.needsUpdate = true;
    });
    for (const [x, z] of [[ax, az], [bx, bz]]) obsazeno.push([x, z, 9]);
    dil(slep([[kvadr(0, 1.5, 0, 9, 9, 9), 0x8a5a38], [kvadr(0, 6.3, 0, 10.4, 0.7, 10.4), 0xf2f7ff], [kvadr(0, 3.4, 0, 6.6, 3, 9.2), 0x1d2433]]), M(), [[ax, st[0].z, az, uhel], [bx, st.at(-1).z, bz, uhel]]);
    for (let s = 0; s < D; s += 12) obsazeno.push([ax + ux * s, az + uz * s, 1.5]);
  }

  // --- sruby u silnice, průčelím k ní
  const chaty = [];
  for (let i = 0; i < 1500 && chaty.length < 11; i++) {
    const s = r() * trat.delka, st = r() < 0.5 ? 1 : -1, w = trat.bod(s), p = trat.bod(s, st * (w.sirka / 2 + trat.okraj + 8 + r() * 12)), v = vyska(p.x, p.z);
    if (v.d < 7 || v.jezero > 0.05 || !volno(p.x, p.z, 16) || s > trat.delka - 45 || s < 80) continue;
    if (Math.max(...[[5, 5], [-5, 5], [5, -5], [-5, -5]].map(([a, b]) => Math.abs(vyska(p.x + a, p.z + b).y - v.y))) > 2.3) continue;
    chaty.push([p.x, v.y + 0.3, p.z, Math.atan2(w.x - p.x, w.z - p.z), 0.95 + r() * 0.25]); obsazeno.push([p.x, p.z, 7]);
  }
  dil(slep([[kvadr(0, -1.9, 0, 7, 4, 7.6), 0x6b7286]]), M(), chaty); dil(srub(), M(), chaty);
  dil(oknaSrubu(), new T.MeshBasicMaterial({ color: 0xffc46b, toneMapped: false }), chaty, false);
  const obl = dil(new T.IcosahedronGeometry(0.7, 0), new T.MeshStandardMaterial({ color: 0xe9eef8, flatShading: true, transparent: true, opacity: 0.55, depthWrite: false }), Array.from({ length: chaty.length * 6 }, () => [0, -99, 0]), false); obl.frustumCulled = false;

  // --- sněhuláci na vnější straně zatáček
  const snehulaci = [];
  for (let i = 0; i < 900 && snehulaci.length < 5; i++) {
    const w = trat.vzorky[(r() * trat.pocet) | 0]; if (Math.abs(w.krivost) < 1 / 45) continue;
    const b = -Math.sign(w.krivost) * (w.sirka / 2 + trat.okraj + 3.4), x = w.x + w.nx * b, z = w.z + w.nz * b, v = vyska(x, z); if (v.d < 2.4 || !volno(x, z, 30)) continue;
    snehulaci.push([x, v.y - 0.2, z, Math.atan2(w.x - x, w.z - z), 0.9 + r() * 0.35]); obsazeno.push([x, z, 3]);
  }
  dil(snehulak(), M(), snehulaci);

  // --- les: ve svahu hustý, u jezera řidší, nahoře už nic neroste
  const lesy = [[], [], []], kameny = [], chci = slabe ? 520 : 900;
  for (let i = 0, k = 0; i < chci * 7 && k < chci; i++) {
    const x = h.x0 - 170 + r() * (h.x1 - h.x0 + 340), z = h.z0 - 170 + r() * (h.z1 - h.z0 + 340), v = vyska(x, z);
    if (v.d < 4.5 || v.jezero > 0.02 || v.y > 92 || !volno(x, z, 3.2) || (v.d > 60 && r() < 0.45)) continue;
    if (r() < 0.09) { const s = 0.6 + r() * 2.1; kameny.push([x, v.y + s * 0.15, z, r() * 6, [s, s * 0.75, s]]); continue; }
    const s = 0.7 + r() * 0.85; lesy[v.d > 34 ? 2 : r() < 0.6 ? 0 : 1].push([x, v.y - 0.35, z, r() * 6.28, [s, s * (0.9 + r() * 0.4), s]]); k++;
  }
  dil(smrk(0x2c6350), M(), lesy[0]); dil(smrk(0x3a7458), M(), lesy[1]);
  // daleko od trati stín nikdo neuvidí; na nižší kvalitě se kreslí jen část (kvalita.js)
  dil(smrk(0x31695a), M(), lesy[2], false).userData.ozdoba = true;
  dil(balvan(), M(), kameny);
  // ledové kry u břehu
  const kry = []; for (let i = 0; i < 500 && kry.length < 34; i++) { const b = L[(r() * L.length) | 0]; if (!b) break; const u = r() * 6.28, d = 24 + r() * 34, x = b.x + Math.cos(u) * d, z = b.z + Math.sin(u) * d, v = vyska(x, z); if (v.d < 4 || v.jezero < 0.6) continue; const s = 0.5 + r() * 1.7; kry.push([x, hladina + s * 0.2, z, r() * 6, [s, s * (0.7 + r() * 0.8), s]]); }
  dil(new T.OctahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: 0x9fdcf4, flatShading: true, roughness: 0.15, transparent: true, opacity: 0.86 }), kry);

  // --- sněhové tyče podél silnice
  const tyce = []; for (let s = 6; s < trat.delka; s += 13) for (const st of [1, -1]) { const w = trat.bod(s), p = trat.bod(s, st * (w.sirka / 2 + trat.okraj + 0.85)); tyce.push([p.x, p.y, p.z]); }
  dil(slep([[kvadr(0, 0.9, 0, 0.13, 2.2, 0.13), 0xff6a1a], [kvadr(0, 1.75, 0, 0.15, 0.22, 0.15), 0x1c2230], [kvadr(0, 2.05, 0, 0.17, 0.1, 0.17), 0xf2f7ff]]), M(), tyce, false);

  const snih = vytvorSnih({ pocet: slabe ? 900 : 2600 }); koren.add(snih.o, stity(h, r), vystrahy(trat), tabuleZatacek(trat, '#ffffff', U, '#d42f3c'));
  return {
    koren,
    krok(cas) {
      U.uCas.value = cas; snih.krok(cas); for (const k of kabin) k(cas);
      chaty.forEach(([x, y, z, u, s], i) => { for (let k = 0; k < 6; k++) { const t = (cas * 0.16 + k / 6 + i * 0.13) % 1, kx = 1.6 * s, kz = -1.6 * s; o.position.set(x + Math.cos(u) * kx + Math.sin(u) * kz + t * 3.4, y + s * 7.8 + t * 8, z - Math.sin(u) * kx + Math.cos(u) * kz + t * 1.6); o.rotation.set(t * 2, i + k, 0); o.scale.setScalar(Math.min(1, t * 6) * (0.6 + t * 2) * Math.min(1, (1 - t) * 3)); o.updateMatrix(); obl.setMatrixAt(i * 6 + k, o.matrix); } });
      obl.instanceMatrix.needsUpdate = true;
    },
  };
}
