// Noční velkoměsto: domy kolem trati, neony, lampy, most, tunel, déšť a mokrá silnice.
import * as T from '../../../vendor/three.min.js';
import { nahoda } from '../../jadro/matika.js';
import { namalujSvetlo, vytvorMokro } from './mokro.js';
import { vytvorDest } from './srazky.js';
import { neony, LEZATE, SVISLE, slozka } from './neony.js';
import { postavDomy } from './mestoDomy.js';
import { useky, most, tunel, oblouk, hranaSvodidel, tabuleZatacek } from './stavby.js';
import { vytvorNocniAuta, zare, zareTextura } from './nocniAuta.js';

const LAMPA = [1, 0.62, 0.3], LEVA = 0x1fd0ff, PRAVA = 0xff2f86, PRSTENCE = [0x2fd8ff, 0xff3d8f, 0x9a5bff];
const STOJI = { pohyb: 0, rychlost: 0 };
const rgb = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };

export function postavMesto({ trat, P, hranice: h, Plochy, zem, silnice }) {
  const r = nahoda((trat.def.seminko ?? 1) * 31), koren = new T.Group(), v = trat.vzorky, N = trat.pocet, slabe = matchMedia('(pointer: coarse)').matches;
  const ctvrt = v.filter((_, i) => i % 2 === 0), dole = ctvrt.filter((b) => b.usek !== 'most');
  /** Kolik metrů je bod za svodidlem nejbližší silnice. */
  const volnoOd = (body) => (x, z) => { let d = Infinity; for (const b of body) d = Math.min(d, Math.hypot(b.x - x, b.z - z) - b.sirka / 2 - trat.okraj); return d; };
  const volno = volnoOd(ctvrt), volnoDole = volnoOd(dole);
  const svetla = [], kaluze = [], bloky = [], obsazeno = [], neon = neony(), majaky = [];

  // --- domy
  const roh = (x, z, uh, sx, sz) => { const c = Math.cos(uh), s = Math.sin(uh); return [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([a, b]) => [x + (a * sx * c + b * sz * s) / 2, z + (-a * sx * s + b * sz * c) / 2]); };
  const vejde = (x, z, uh, sx, sz, mez, tesnost) => {
    const R = Math.max(sx, sz) / 2;
    if (obsazeno.some((o) => Math.hypot(o.x - x, o.z - z) < (o.R + R) * tesnost)) return false;
    return roh(x, z, uh, sx, sz).every(([a, b]) => volno(a, b) > mez);
  };
  const dum = (x, z, uh, sx, sz, vys, vyloha) => {
    obsazeno.push({ x, z, R: Math.max(sx, sz) / 2 });
    const sem = r(), hrana = r() < 0.3 ? (r() < 0.4 ? 2 : 1) : 0;
    bloky.push({ x, y: -1, z, uh, sx, sy: vys + 1, sz, sem, vyloha, hrana });
    let vrch = vys;
    if (vys > 34 && r() < 0.75) { const k = 0.55 + r() * 0.2, dal = vys * (0.18 + r() * 0.3); bloky.push({ x, y: vys, z, uh, sx: sx * k, sy: dal, sz: sz * k, sem: r(), hrana: hrana ? 1 : 0 }); vrch += dal; }
    else bloky.push({ x: x + (r() - 0.5) * sx * 0.4, y: vys, z: z + (r() - 0.5) * sz * 0.4, uh, sx: 3 + r() * 3, sy: 1.6 + r() * 2, sz: 3 + r() * 2, sem: 0.01 });
    if (vys > 52) { bloky.push({ x, y: vrch, z, uh, sx: 0.5, sy: 9 + r() * 9, sz: 0.5, sem: 0.01 }); majaky.push([x, vrch + bloky.at(-1).sy, z]); }
  };
  // místo pro tribuny u startu
  for (const [s, st] of [[28, 1], [62, 1], [24, -1]]) { const p = trat.bod(s, st * (trat.bod(s).sirka / 2 + trat.okraj + 11)); obsazeno.push({ x: p.x, z: p.z, R: 12 }); }
  let cislo = 0;
  for (let kolo = 0; kolo < 2; kolo++) for (const st of [1, -1]) for (let s = r() * 10; s < trat.delka; ) {
    const sx = 13 + r() * 13, sz = 12 + r() * 9, m = trat.bod(s + sx / 2), od = m.sirka / 2 + trat.okraj + 4.2 + kolo * 5 + r() * 2.5 + sz / 2, p = trat.bod(s + sx / 2, st * od), uh = m.smer + (st > 0 ? -Math.PI / 2 : Math.PI / 2);
    if (!vejde(p.x, p.z, uh, sx, sz, 2.6, 0.78)) { s += 5; continue; }
    const los = r(), vys = los < 0.55 ? 13 + r() * 16 : los < 0.88 ? 30 + r() * 26 : 58 + r() * 34;
    dum(p.x, p.z, uh, sx, sz, vys, true);
    // čelo domu do ulice míří na (sin uh, cos uh)
    const nx = Math.sin(uh), nz = Math.cos(uh), cx = p.x + nx * (sz / 2 + 0.25), cz = p.z + nz * (sz / 2 + 0.25), y = m.y > 3 ? m.y + 1 : 0;
    const bliz = (i, barva, vyska, sila) => { const b = slozka(barva); svetla.push({ x: cx + nx * 2, y: vyska, z: cz + nz * 2, barva: b, sila }); kaluze.push({ x: cx + nx * 3.5, z: cz + nz * 3.5, polomer: 11, barva: b, sila: 0.34 }); };
    if (r() < 0.62) {
      const i = cislo % 16, vy = Math.min(vys - y - 2, 8 + r() * 5), kraj = (r() < 0.5 ? -1 : 1) * (sx / 2 - 0.8), tx = Math.cos(uh), tz = -Math.sin(uh), y0 = y + 5.2 + r() * 3;
      if (vy > 6 && y0 + vy < vys + 5) { neon.svisly(i, cx + nx * (vy / 8 + 0.2) + tx * kraj, y0, cz + nz * (vy / 8 + 0.2) + tz * kraj, m.smer, vy, r() < 0.14 ? 1 + r() : r() * 0.9); bliz(i, SVISLE[i][1], y0 + vy * 0.4, 1.5); cislo += 5; }
    }
    if (r() < 0.6) { const i = (cislo * 3 + 1) % 16, w = Math.min(sx * 0.82, 9 + r() * 4); neon.lezaty(i, cx, y + 5.4, cz, uh, w, r() < 0.1 ? 1 + r() : r() * 0.9); bliz(i, LEZATE[i][1], y + 6, 1.7); cislo++; }
    s += sx + 1 + r() * 5;
  }
  // velké reklamy na střechách naproti rovinkám
  for (let i = 0, k = 0; i < 400 && k < 7; i++) {
    const s = r() * trat.delka, m = trat.bod(s), dal = 60 + r() * 70, x = m.x + Math.sin(m.smer) * dal, z = m.z + Math.cos(m.smer) * dal, vys = 20 + r() * 10;
    if (!vejde(x, z, m.smer, 26, 14, 5, 0.8)) continue;
    dum(x, z, m.smer, 26, 14, vys, true); neon.lezaty((k * 5 + 2) % 16, x - Math.sin(m.smer) * 7.4, vys - 1.5, z - Math.cos(m.smer) * 7.4, m.smer + Math.PI, 25, r() * 0.9); k++;
  }
  // zástavba dál od trati a panorama na obzoru
  for (const [n, od, mezH, tesnost, zaklad, rozptyl] of [[430, 15, 150, 0.82, 22, 62], [300, 60, 350, 0.72, 46, 95]]) for (let i = 0; i < n; i++) {
    const x = h.x0 - mezH + r() * (h.x1 - h.x0 + 2 * mezH), z = h.z0 - mezH + r() * (h.z1 - h.z0 + 2 * mezH), sx = 17 + r() * 16, sz = 17 + r() * 14, uh = (r() < 0.2 ? r() : 0) * 1.5;
    if (vejde(x, z, uh, sx, sz, od, tesnost)) dum(x, z, uh, sx, sz, zaklad + r() ** 1.8 * rozptyl, volno(x, z) < 45);
  }

  // --- pouliční lampy: střídají se strany, na mostě stojí na bočnici
  const lampy = [], hlavy = [], roztec = 26;
  for (let k = 0; k * roztec < trat.delka - 8; k++) {
    const s = k * roztec + 9, st = k % 2 ? 1 : -1, m = trat.bod(s), i = Math.floor(s / trat.krok) % N; if (v[i].usek === 'tunel') continue;
    const b = m.sirka / 2 + trat.okraj + 0.75, p = trat.bod(s, st * b), hl = trat.bod(s, st * (b - 3.6));
    // pod mostem by lampa prošla mostovkou
    if (v[i].usek !== 'most' && v.some((q) => q.usek === 'most' && q.y > 4 && Math.hypot(q.x - p.x, q.z - p.z) < q.sirka / 2 + 9)) continue;
    lampy.push([p.x, p.y, p.z, m.smer + (st > 0 ? -Math.PI / 2 : Math.PI / 2)]); hlavy.push([hl.x, hl.y + 7.7, hl.z]);
    svetla.push({ x: hl.x, y: hl.y + 7.7, z: hl.z, barva: LAMPA, sila: 2.6 }); kaluze.push({ x: hl.x, z: hl.z, polomer: 17, barva: LAMPA, sila: 0.62 });
  }
  const o = new T.Object3D(), M = (o2) => new T.MeshStandardMaterial({ flatShading: true, roughness: 0.6, ...o2 });
  const dil = (g, m, mista) => { const I = new T.InstancedMesh(g, m, mista.length); mista.forEach(([x, y, z, u], i) => { o.position.set(x, y, z); o.rotation.set(0, u, 0); o.scale.set(1, 1, 1); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); koren.add(I); return I; };
  const kov = M({ color: 0x2b2f45, metalness: 0.4 });
  dil(new T.CylinderGeometry(0.1, 0.17, 8, 6).translate(0, 4, 0), kov, lampy); dil(new T.BoxGeometry(0.13, 0.13, 3.9).translate(0, 7.95, 1.9), kov, lampy);
  dil(new T.BoxGeometry(0.5, 0.14, 1.3).translate(0, 7.84, 3.5), new T.MeshBasicMaterial({ color: new T.Color(2.2, 1.5, 0.85), toneMapped: false }), lampy);
  // světelný kužel ve vlhkém vzduchu
  const kuzel = new T.ConeGeometry(4.6, 7.7, 14, 1, true).translate(0, 3.9, 3.5), kb = new Float32Array(kuzel.attributes.position.count * 3);
  for (let i = 0; i < kb.length / 3; i++) kb.fill(Math.max(0, (kuzel.attributes.position.getY(i) - 0.2) / 7.7), i * 3, i * 3 + 3);
  kuzel.setAttribute('color', new T.BufferAttribute(kb, 3));
  dil(kuzel, new T.MeshBasicMaterial({ color: 0xffa04d, vertexColors: true, transparent: true, opacity: 0.09, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), lampy).renderOrder = 3;

  // --- zaparkovaná auta mezi svodidlem a domy
  const auta = [];
  for (let i = 0; i < 260 && auta.length < 46; i++) { const s = r() * trat.delka, st = r() < 0.5 ? 1 : -1, m = trat.bod(s), p = trat.bod(s, st * (m.sirka / 2 + trat.okraj + 2.6)); if (m.y < 0.3 && volno(p.x, p.z) > 1.7 && !auta.some((a) => Math.hypot(a[0] - p.x, a[2] - p.z) < 6) && !obsazeno.slice(0, 3).some((a) => Math.hypot(a.x - p.x, a.z - p.z) < 17)) auta.push([p.x, 0, p.z, m.smer + (r() < 0.5 ? Math.PI : 0)]); }
  const telo = dil(new T.BoxGeometry(1.8, 0.62, 4.1).translate(0, 0.62, 0), M({ roughness: 0.35 }), auta); auta.forEach((_, i) => telo.setColorAt(i, new T.Color().setHSL(r(), 0.35, 0.16 + r() * 0.2)));
  dil(new T.CylinderGeometry(0.78, 1.2, 0.56, 4, 1).rotateY(Math.PI / 4).scale(1.05, 1, 1.5).translate(0, 1.2, -0.15), M({ color: 0x0c1020, roughness: 0.15, metalness: 0.5 }), auta);

  // --- most a tunel
  const beton = new Plochy(), vnitrek = new Plochy(), prsten = new Plochy();
  for (const u of useky(trat, 'most')) {
    most(u, trat, beton, volnoDole, [0x4a4e70, 0x34365a], prsten);
    // světla na spodku mostovky tam, kde pod ní vede silnice
    for (let i = 0; i < u.length; i += 4) for (const b of [-5, 5]) {
      const p = u[i], x = p.x + p.nx * b, z = p.z + p.nz * b; if (p.y < 6 || volnoDole(x, z) > -trat.okraj) continue;
      const y = p.y - 1.3, n = (k, d) => [x + p.nx * k + p.tx * d, y, z + p.nz * k + p.tz * d]; prsten.ctyr(n(-1.6, -0.22), n(1.6, -0.22), n(1.6, 0.22), n(-1.6, 0.22), new T.Color(0xffc98a));
      svetla.push({ x, y, z, barva: LAMPA, sila: 2.2 }); kaluze.push({ x, z, polomer: 12, barva: LAMPA, sila: 0.34 });
    }
  }
  for (const u of useky(trat, 'tunel')) {
    const t = tunel(u, trat, vnitrek, beton, [0x3c4270, 0x2a2850, 0x2c2e45]);
    for (let i = 3, k = 0; i < u.length - 2; i += 6, k++) {
      const p = u[i], barva = PRSTENCE[k % 3], b = rgb(barva); oblouk(t.rez, p, prsten, barva);
      svetla.push({ x: p.x, y: p.y + 6.9, z: p.z, barva: b, sila: 2.4 }); kaluze.push({ x: p.x, z: p.z, polomer: 13, barva: b, sila: 0.42 });
    }
    // portály: silnější trubice, aby vjezd svítil už z dálky
    oblouk(t.rez, u[0], prsten, 0xff3d8f, 0.34, -0.9); oblouk(t.rez, u.at(-1), prsten, 0x2fd8ff, 0.34, -0.9);
  }
  const bar = (o2) => ({ vertexColors: true, side: T.DoubleSide, ...o2 });
  koren.add(beton.sit(M(bar({ roughness: 0.8 }))), vnitrek.sit(new T.MeshBasicMaterial(bar())), prsten.sit(new T.MeshBasicMaterial(bar({ toneMapped: false }))));

  // --- namalované světlo, mokrý povrch, domy a neony
  const hrana = (st, barva) => { const cary = []; let u = []; for (let i = 0; i <= N; i += 2) { const w = v[i % N]; if (w.usek === 'most') { if (u.length > 1) cary.push(u); u = []; } else u.push([w.x + w.nx * st * (w.sirka / 2 + trat.okraj - 0.5), w.z + w.nz * st * (w.sirka / 2 + trat.okraj - 0.5)]); } cary.push(u); return cary.map((body) => ({ body, barva: rgb(barva), sila: 0.8 })); };
  const mapa = namalujSvetlo(h, kaluze, [...hrana(1, LEVA), ...hrana(-1, PRAVA)], slabe ? 1024 : 2048), mokro = vytvorMokro(mapa, svetla, 0x3a2352);
  mokro.na(silnice.material); mokro.na(zem.material, { lesk: 0.5 });
  koren.add(postavDomy(bloky, mokro.U), neon.sit(mokro.U), hranaSvodidel(trat, [LEVA, PRAVA], mokro.U), tabuleZatacek(trat, '#ffb020', mokro.U));

  // --- záře lamp, výstražná světla na střechách a blesky foťáků na tribunách
  const blesky = Array.from({ length: 24 }, (_, i) => { const [s, st] = [[28, 1], [62, 1], [24, -1]][i % 3], k = Math.floor(r() * 5), m = trat.bod(s), p = trat.bod(s + (r() - 0.5) * 23, st * (m.sirka / 2 + trat.okraj + 7.4 + k * 1.7)); return [p.x, p.y + 1.9 + k * 0.9, p.z]; });
  const tex = zareTextura(), svit = zare(hlavy.length + majaky.length + blesky.length, tex);
  hlavy.forEach(([x, y, z], i) => svit.dej(i, x, y, z, 0.85, 0.5, 0.22, 5.4));
  const blikej = (cas) => {
    majaky.forEach(([x, y, z], i) => { const s = Math.max(0, Math.sin(cas * 2.2 + i * 1.3)) ** 3; svit.dej(hlavy.length + i, x, y, z, 1.1 * s, 0.06 * s, 0.08 * s, 9); }); 
    blesky.forEach(([x, y, z], i) => { const f = cas * 5 + i * 0.37, s = Math.sin(Math.floor(f) * 91.7 + i * 47.3) > 0.93 ? 1 - (f % 1) : 0; svit.dej(hlavy.length + majaky.length + i, x, y, z, 1.3 * s, 1.4 * s, 1.7 * s, 5); });
    svit.hotovo(hlavy.length + majaky.length + blesky.length);
  };
  koren.add(svit.o);

  // --- obloha: měsíc, hvězdy a světlomety; jede s kamerou, takže je pořád stejně daleko
  const nebe = new T.Group(), hv = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) { const u = r() * 6.28, e = 0.3 + r() * 1.2; hv.set([Math.cos(u) * Math.cos(e) * 800, Math.sin(e) * 800, Math.sin(u) * Math.cos(e) * 800], i * 3); }
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(hv, 3));
  const S = new T.Vector3(...P.slunceSmer).normalize().multiplyScalar(760);
  const mesic = new T.Mesh(new T.IcosahedronGeometry(38, 2), new T.MeshBasicMaterial({ color: 0xdfe6ff, fog: false })); mesic.position.copy(S);
  const mz = new T.Sprite(new T.SpriteMaterial({ map: tex, color: 0x7f8dff, opacity: 0.6, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); mz.position.copy(S).multiplyScalar(0.98); mz.scale.setScalar(330);
  nebe.add(new T.Points(hg, new T.PointsMaterial({ color: 0xbfc8ff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.75, fog: false, depthWrite: false })), mesic, mz);
  const paprsky = [0, 1, 2].map((i) => {
    const g = new T.CylinderGeometry(20, 1.5, 420, 12, 1, true).translate(0, 210, 0), b = new Float32Array(g.attributes.position.count * 3);
    for (let k = 0; k < b.length / 3; k++) b.fill(1 - g.attributes.position.getY(k) / 420, k * 3, k * 3 + 3);
    g.setAttribute('color', new T.BufferAttribute(b, 3));
    const p = new T.Mesh(g, new T.MeshBasicMaterial({ color: [0x7f9dff, 0xff7fc0, 0x7fe0ff][i], vertexColors: true, transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    p.position.set([h.x0 - 90, h.x1 + 110, (h.x0 + h.x1) / 2][i], 30, [h.z1 + 60, h.z0 + 120, h.z0 - 130][i]); koren.add(p); return p;
  });
  koren.add(nebe);

  // --- jedno opravdové světlo jede s hráčem od lampy k lampě, aby se jejich barva mihala po laku
  const lampa = new T.PointLight(0xffffff, 0, 60, 1.2), nocni = vytvorNocniAuta(), dest = vytvorDest({ pocet: slabe ? 420 : 950 }); koren.add(lampa, nocni.koren, dest.o);
  let minule = 0;
  return {
    koren,
    /** `stred` je auto hráče, ale v úvodu a na stupních vítězů jen místo, kam kouká kamera (bez směru a rychlosti). */
    krok(cas, stred, kamera, vsechna) {
      const dt = Math.min(0.1, Math.max(0, cas - minule)), jede = stred.pohyb !== undefined; minule = cas;
      mokro.krok(cas, stred.x + (jede ? Math.sin(stred.smer) * 22 : 0), stred.z + (jede ? Math.cos(stred.smer) * 22 : 0), vsechna);
      let d1 = Infinity, d2 = Infinity, L = null;
      for (const s of svetla) { if (s.sila < 2) continue; const d = Math.hypot(s.x - stred.x, s.z - stred.z, (s.y - stred.y) * 0.3); if (d < d1) { d2 = d1; d1 = d; L = s; } else if (d < d2) d2 = d; }
      if (L) { lampa.position.set(L.x, L.y - 0.6, L.z); lampa.color.setRGB(...L.barva); lampa.intensity = 95 * Math.min(1, ((d2 - d1) / (d1 + d2)) * 2.2); }
      nocni.krok(vsechna, stred, kamera); blikej(cas); nebe.position.copy(kamera.position);
      paprsky.forEach((p, i) => p.rotation.set(0.5 * Math.sin(cas * 0.13 + i * 2), 0, 0.55 * Math.cos(cas * 0.1 + i * 1.7)));
      dest.krok(cas, dt, jede && v[stred.misto?.i ?? 0].usek === 'tunel', jede ? stred : STOJI);
    },
    zahod() { mapa.textura.dispose(); tex.dispose(); },
  };
}
