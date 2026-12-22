// Stavby přímo na trati: most, tunel, světelná hrana svodidel a směrové tabule. Tvar se bere ze vzorků trati, takže sedí na každou trať.
import * as T from '../../../vendor/three.min.js';

const hex = (h) => new T.Color(h);
const bod = (w, bok, y = 0) => [w.x + w.nx * bok, w.y + y, w.z + w.nz * bok];

/** Souvislé úseky trati daného typu jako seznamy vzorků (poslední vzorek navazuje na další úsek). */
export function useky(trat, typ) {
  const v = trat.vzorky, N = trat.pocet, ven = [];
  for (let i = 0; i < N; i++) if (v[i].usek === typ && v[(i + N - 1) % N].usek !== typ) { const u = []; for (let k = i; v[k % N].usek === typ; k++) u.push(v[k % N]); ven.push(u); }
  return ven;
}

/** Mostovka s bočnicemi a pilíři. `volno(x, z)` = vzdálenost od silnice pod mostem, pilíř nesmí stát v cestě. */
export function most(u, trat, pl, volno, barvy, linka) {
  const [bet, tma] = barvy.map(hex), w = (p) => p.sirka / 2 + trat.okraj + 0.9, spod = (p) => (p.y > 3.4 ? -1.2 : -p.y - 0.8);
  for (let i = 0; i < u.length - 1; i++) {
    const p = u[i], q = u[i + 1];
    for (const s of [1, -1]) {
      const A = bod(p, s * w(p), 0.3), B = bod(q, s * w(q), 0.3), C = bod(q, s * w(q), spod(q)), D = bod(p, s * w(p), spod(p)), A2 = bod(p, s * (w(p) - 0.6), 0.3), B2 = bod(q, s * (w(q) - 0.6), 0.3);
      if (s > 0) { pl.ctyr(D, C, B, A, bet); pl.ctyr(A, B, B2, A2, bet); } else { pl.ctyr(A, B, C, D, bet); pl.ctyr(A2, B2, B, A, bet); }
    }
    // svítící linka po obou bocích, aby byl most v noci vidět i zespodu
    if (p.y > 3.4) for (const s of [1, -1]) linka.ctyr(...[[p, -0.95], [q, -0.95], [q, -0.72], [p, -0.72]].map(([k, y]) => bod(k, s * (w(k) + 0.04), y)), hex(0xff8a2b));
    pl.ctyr(bod(p, -w(p), spod(p)), bod(q, -w(q), spod(q)), bod(q, w(q), spod(q)), bod(p, w(p), spod(p)), tma);
    if (i % 11 === 5 && p.y > 4) for (const s of [1, -1]) {
      const [x, , z] = bod(p, s * (w(p) - 2.4)); if (volno(x, z) < 1.6) continue;
      const H = p.y - 1.2, a = 0.75, roh = (kx, kz, y) => [x + p.nx * kx + p.tx * kz, y, z + p.nz * kx + p.tz * kz];
      const k = [[-a, -a], [a, -a], [a, a], [-a, a]];
      k.forEach(([kx, kz], j) => { const [lx, lz] = k[(j + 1) % 4]; pl.ctyr(roh(kx, kz, -1), roh(kx * 1.5, kz * 1.5, H), roh(lx * 1.5, lz * 1.5, H), roh(lx, lz, -1), j % 2 ? bet : tma); });
    }
  }
}

/** Tunel: vnitřek natočený dovnitř, vnější stěny, střecha a čela. Vnitřek má barvu už osvětlenou (kreslí se bez světla). */
export function tunel(u, trat, vnitrek, venek, barvy) {
  const [stena, strop, beton] = barvy.map(hex), c = new T.Color(), W = (p) => p.sirka / 2 + trat.okraj + 0.45;
  const rez = (p) => { const w = W(p); return [[w, -0.2], [w, 4.3], [w - 2.6, 7.2], [-(w - 2.6), 7.2], [-w, 4.3], [-w, -0.2]].map(([b, y]) => bod(p, b, y)); };
  const H = 9.6, ven = (p, s, y) => bod(p, s * (W(p) + 1.6), y);
  for (let i = 0; i < u.length - 1; i++) {
    const p = u[i], q = u[i + 1], A = rez(p), B = rez(q), svetlo = 0.55 + 0.45 * Math.abs(Math.cos((i / 6) * Math.PI));
    for (let k = 0; k < 5; k++) {
      c.copy(k === 2 ? strop : stena).multiplyScalar(svetlo * (k === 0 || k === 4 ? 1 : 0.8) * (Math.floor(i / 3) % 2 ? 1 : 0.86));
      vnitrek.ctyr(A[k], A[k + 1], B[k + 1], B[k], c);
    }
    venek.ctyr(ven(p, 1, -2), ven(q, 1, -2), ven(q, 1, H), ven(p, 1, H), beton); venek.ctyr(ven(p, -1, H), ven(q, -1, H), ven(q, -1, -2), ven(p, -1, -2), beton);
    venek.ctyr(ven(p, 1, H), ven(q, 1, H), ven(q, -1, H), ven(p, -1, H), beton);
  }
  for (const [p, zad] of [[u[0], false], [u.at(-1), true]]) {
    const r = rez(p), o = [ven(p, 1, -0.2), ven(p, 1, 4.3), ven(p, 1, H), ven(p, -1, H), ven(p, -1, 4.3), ven(p, -1, -0.2)];
    for (let k = 0; k < 5; k++) if (zad) venek.ctyr(o[k], o[k + 1], r[k + 1], r[k], beton); else venek.ctyr(r[k], r[k + 1], o[k + 1], o[k], beton);
  }
  return { rez };
}

/** Oblouk svítící trubice podle řezu tunelu. */
export function oblouk(rez, p, pl, barva, tl = 0.2, od = 0.12) {
  const b = rez(p), c = hex(barva), st = [p.x, p.y + 3, p.z];
  const kus = (a, k, d) => a.map((v, j) => v + (st[j] - v) * k + (j === 0 ? p.tx : j === 2 ? p.tz : 0) * d);
  for (let i = 0; i < 5; i++) {
    const A = b[i], B = b[i + 1], z = od / 9, v = (od + tl) / 9;
    pl.ctyr(kus(A, z, -tl), kus(B, z, -tl), kus(B, v, -tl), kus(A, v, -tl), c); pl.ctyr(kus(A, v, -tl), kus(B, v, -tl), kus(B, v, tl), kus(A, v, tl), c); pl.ctyr(kus(A, v, tl), kus(B, v, tl), kus(B, z, tl), kus(A, z, tl), c);
  }
}

/** Svítící hrana svodidel; vlevo a vpravo jiná barva, ať je i v noci na první pohled jasné, kudy jet. V zatáčkách po ní běží světlo. */
export function hranaSvodidel(trat, barvy, U) {
  const v = trat.vzorky, N = trat.pocet, p = [], c = [], a = [];
  for (let i = 0; i < N; i++) {
    const A = v[i], B = v[(i + 1) % N], sA = i * trat.krok, kr = Math.min(1, Math.max(0, Math.abs(A.krivost) * 60 - 0.5));
    for (const s of [1, -1]) {
      const b = hex(barvy[s > 0 ? 0 : 1]), wa = s * (A.sirka / 2 + trat.okraj - 0.06), wb = s * (B.sirka / 2 + trat.okraj - 0.06), da = s * 0.5;
      const q = [bod(A, wa, 0.7), bod(B, wb, 0.7), bod(B, wb, 0.98), bod(A, wa, 0.98), bod(B, wb + da, 0.98), bod(A, wa + da, 0.98)];
      for (const [j, k, l] of s > 0 ? [[0, 3, 2], [0, 2, 1], [3, 5, 4], [3, 4, 2]] : [[0, 1, 2], [0, 2, 3], [3, 2, 4], [3, 4, 5]]) for (const m of [j, k, l]) { p.push(...q[m]); c.push(b.r, b.g, b.b); a.push(sA + (m === 1 || m === 2 || m === 4 ? trat.krok : 0), kr); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('beh', new T.Float32BufferAttribute(a, 2));
  const m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uCas = U.uCas;
    s.vertexShader = 'attribute vec2 beh; varying vec2 vBeh;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBeh = beh;');
    s.fragmentShader = 'varying vec2 vBeh; uniform float uCas;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat vlna = smoothstep(0.55, 1.0, fract(vBeh.x / 22.0 - uCas * 1.5)); diffuseColor.rgb = diffuseColor.rgb * mix(0.85, 0.45 + vlna * 1.3, vBeh.y) + vlna * vBeh.y * 0.35;');
  };
  return new T.Mesh(g, m);
}

/** Tabule se šipkami na vnější straně ostrých zatáček, natočené proti přijíždějícím. */
export function tabuleZatacek(trat, barva, U, pozadi = '#0b0a18') {
  const v = trat.vzorky, N = trat.pocet, p = [], uv = [], s2 = 1.7;
  let od = -99;
  for (let i = 0; i < N; i++) {
    if (Math.abs(v[i].krivost) < 1 / 52 || i - od < 4 || v[i].usek === 'tunel') continue;
    od = i; const w = v[i], ven = -Math.sign(w.krivost), b = ven * (w.sirka / 2 + trat.okraj + 0.9), z = v[(i - 13 + N) % N];
    const x = w.x + w.nx * b, zz = w.z + w.nz * b, u = Math.atan2(z.x - x, z.z - zz), ux = Math.cos(u) * s2, uz = -Math.sin(u) * s2, y = w.y;
    const A = [x - ux, y + 1.15, zz - uz], B = [x + ux, y + 1.15, zz + uz], C = [x + ux, y + 2.75, zz + uz], D = [x - ux, y + 2.75, zz - uz];
    p.push(...A, ...B, ...C, ...A, ...C, ...D); const k = w.krivost > 0 ? [2, 0] : [0, 2]; uv.push(k[0], 0, k[1], 0, k[1], 1, k[0], 0, k[1], 1, k[0], 1);
  }
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = pozadi; x.fillRect(0, 0, 128, 128); x.strokeStyle = barva; x.lineWidth = 26; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(36, 8); x.lineTo(88, 64); x.lineTo(36, 120); x.stroke();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const m = new T.MeshBasicMaterial({ map: t, toneMapped: false, side: T.DoubleSide }), o = new T.Mesh(g, m);
  o.onBeforeRender = () => { t.offset.x = -((U.uCas.value * 1.4) % 1); };
  return o;
}
