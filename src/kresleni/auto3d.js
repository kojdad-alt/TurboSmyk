// Auto podle receptu z data/modely.js: karoserie, kola, pruhy, čísla a jejich pohyb za jízdy.
// Auto kouká po +Z, střed je na zemi mezi koly. Geometrie se staví jednou pro každý typ a sdílí ji všechna auta.
import * as T from '../../vendor/three.min.js';
import { tlum, omez } from '../jadro/matika.js';
import { MODELY } from '../data/modely.js';
import { Stavebnice } from './dily.js';
import { kolo } from './kolo3d.js';

const lakM = (o) => new T.MeshStandardMaterial({ roughness: 0.36, metalness: 0.1, ...o });
// materiály, které mají všechna auta stejné
const DETAIL = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }), SKLO = new T.MeshStandardMaterial({ color: 0x1b2c3d, roughness: 0.1, metalness: 0.45 });
const SVETLO = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2c8, emissiveIntensity: 1.3 });
const PLAMEN = new T.ConeGeometry(0.15, 1.05, 7).translate(0, 0.52, 0).rotateX(-Math.PI / 2);

const sklad = new Map(), zeSkladu = (klic, vyrob) => { if (!sklad.has(klic)) sklad.set(klic, vyrob()); return sklad.get(klic); };
const recept = (id) => MODELY[id] ?? Object.values(MODELY)[0];

const stavebnice = (id) => zeSkladu('s:' + id, () => {
  const s = new Stavebnice(), R = recept(id);
  for (const [co, ...a] of R.dily) s[co](...a);
  const K = R.kola;
  if (K.blatnik) for (const [z, r] of [[K.vpredu, K.r], [K.vzadu, K.rz ?? K.r]]) s.blatnik(K.blatnik, [r, z], r + 0.07, [s.bok(z).w1 - 0.02, K.x + K.s / 2 + (K.presah ?? 0.01)], K.oblouk);
  return s;
});

/** Pruhy přes kapotu a střechu nebo po bocích; místo si najdou samy podle tvaru trupu. */
const PRUHY = {
  dvojite: { hore: [[0.09, 0.3], [-0.3, -0.09]] }, stredovy: { hore: [[-0.2, 0.2], [0.26, 0.31], [-0.31, -0.26]] }, sikmy: { hore: [[0.2, 0.52], [0.58, 0.65]] },
  bok: { bok: [[0.34, 0.6], [0.68, 0.76]] }, zadne: {},
};
export const DRUHY_PRUHU = Object.keys(PRUHY);
const pruhy = (id, druh) => zeSkladu(`p:${id}:${druh}`, () => {
  const S = stavebnice(id), s = new Stavebnice(), P = PRUHY[druh] ?? {};
  const pas = (za, zb, ya, yb, x0, x1) => s.plocha('pruh', [[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]], [0, -9, (za + zb) / 2]);
  for (const [a, b] of P.hore ?? []) {
    for (const rezy of S.trupy) for (let i = 0; i < rezy.length - 1; i++) { const A = rezy[i], B = rezy[i + 1], w = Math.min(A[6], B[6]); if (b > a && Math.abs(a) < w && Math.abs(b) < w) pas(A[0], B[0], A[3] + 0.008, B[3] + 0.008, a, b); }
    const h = S.strecha; if (h) pas(h.z0, h.z1, h.y + 0.008, h.y + 0.008, a, b);
  }
  for (const [a, b] of P.bok ?? []) for (const rezy of S.trupy) for (let i = 0; i < rezy.length - 1; i++) {
    const bod = (R, v, st) => [st * (R[4] + (R[5] - R[4]) * v + 0.012), R[1] + (R[2] - R[1]) * v, R[0]];
    for (const st of [1, -1]) s.plocha('pruh', [bod(rezy[i], a, st), bod(rezy[i + 1], a, st), bod(rezy[i + 1], b, st), bod(rezy[i], b, st)], [0, 0.5, (rezy[i][0] + rezy[i + 1][0]) / 2]);
  }
  return s.geometrie().get('pruh') ?? null;
});

/** Startovní čísla: kruhy položené přesně na povrch kapoty, střechy a dveří. */
const cisla = (id) => zeSkladu('c:' + id, () => {
  const S = stavebnice(id), p = [], n = [], uv = [], N = 18;
  const kruh = (bod, norm, u) => {
    for (let i = 0; i < N; i++) {
      const tr = [[0, 0], ...[i, i + 1].map((k) => [Math.cos(k / N * 6.2832), Math.sin(k / N * 6.2832)])].map(([a, b]) => ({ q: bod(a, b), t: [0.5 + u * a / 2, 0.5 + b / 2] }));
      const [A, B, C] = tr.map((x) => x.q), k = [0, 1, 2].map((o) => (B[(o + 1) % 3] - A[(o + 1) % 3]) * (C[(o + 2) % 3] - A[(o + 2) % 3]) - (B[(o + 2) % 3] - A[(o + 2) % 3]) * (C[(o + 1) % 3] - A[(o + 1) % 3]));
      if (k[0] * norm[0] + k[1] * norm[1] + k[2] * norm[2] < 0) tr.reverse();
      for (const x of tr) { p.push(...x.q); n.push(...norm); uv.push(...x.t); }
    }
  };
  for (const [kde, z, r, y0] of recept(id).cisla ?? []) {
    if (kde === 'kapota') { const k = S.kapota(z), d = Math.hypot(1, k.sklon); kruh((a, b) => [a * r, S.kapota(z - b * r).y + 0.016, z - b * r], [0, 1 / d, -k.sklon / d], 1); }
    if (kde === 'strecha') { const y = y0 ?? S.strecha.y; kruh((a, b) => [-a * r, y + 0.016, z + b * r], [0, 1, 0], 1); }
    if (kde === 'kabina') for (const st of [1, -1]) kruh((a, b) => [st * (S.bokKabiny(y0 + b * r) + 0.014), y0 + b * r, z - st * a * r], [st, 0, 0], 1);
    if (kde === 'bok') for (const st of [1, -1]) {
      const B = S.bok(z), x = (y) => B.w0 + (B.w1 - B.w0) * omez((y - B.y0) / (B.y1 - B.y0), 0, 1), y = y0 ?? (B.y0 + B.y1) / 2;
      kruh((a, b) => [st * ((y0 ? B.w1 : x(y + b * r)) + 0.02), y + b * r, z - st * a * r], [st, 0, 0], 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return g;
});
const cisloM = (cislo) => zeSkladu('m:' + cislo, () => {
  const ka = document.createElement('canvas'); ka.width = ka.height = 128;
  const x = ka.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#14161b'; x.font = `900 ${String(cislo).length > 1 ? 62 : 84}px "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(cislo, 64, 70);
  const map = new T.CanvasTexture(ka); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
});

/** Barva pruhů, která je na laku vždycky vidět. */
export const kontrast = (b) => (jas(b) > 0.72 ? 0x1b2333 : 0xf7f9fc);
const jas = (b) => { const c = new T.Color(b).convertLinearToSRGB(); return c.r * 0.35 + c.g * 0.5 + c.b * 0.15; };

/** @param vzhled {{typ?:string, cislo?:number, pruhy?:string, kola?:string}} typ = id auta, ostatní přebije recept */
export function postavAuto(barva = 0xff3b30, { typ, cislo = 1, pruhy: druhPruhu, kola: druhKol } = {}) {
  const R = recept(typ), id = typ in MODELY ? typ : Object.keys(MODELY)[0], K = R.kola, koren = new T.Group(), telo = new T.Group();
  const lak = lakM({ color: barva }), pruhM = lakM({ polygonOffset: true, polygonOffsetFactor: -1 }), brzda = new T.MeshStandardMaterial({ color: 0x8c1010, emissive: 0xff1a1a, emissiveIntensity: 0.5 });
  const plamenM = new T.MeshBasicMaterial({ color: 0x59c8ff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
  const LATKA = { lak, pruh: pruhM, brzda, detail: DETAIL, sklo: SKLO, svetlo: SVETLO };
  koren.add(telo);
  for (const [nazev, g] of zeSkladu('g:' + id, () => stavebnice(id).geometrie())) { const m = new T.Mesh(g, LATKA[nazev]); m.castShadow = nazev === 'lak' || nazev === 'detail'; telo.add(m); }
  telo.add(new T.Mesh(cisla(id), cisloM(cislo)));

  // pruh má vždycky kontrast s lakem, ať si hráč vybere jakoukoli barvu
  const prebarvi = (b) => { lak.color.set(b); pruhM.color.set(kontrast(b)); };
  prebarvi(barva);
  const pruh = new T.Mesh(undefined, pruhM); telo.add(pruh);
  const dejPruhy = (d) => { const g = pruhy(id, d ?? R.pruhy); pruh.visible = !!g; if (g) pruh.geometry = g; };
  dejPruhy(druhPruhu);

  // kola: čtyři kopie jedné geometrie, přední se natáčejí
  const kola = new T.InstancedMesh(new T.BufferGeometry(), DETAIL, 4), KOLA = [[1, 1], [-1, 1], [1, 0], [-1, 0]].map(([st, predni]) => ({ st, predni, r: predni ? K.r : K.rz ?? K.r, s: predni ? K.s : K.sz ?? K.s, z: predni ? K.vpredu : K.vzadu, toceni: 0 }));
  const o = new T.Object3D(), pre = new T.Matrix4(); o.rotation.order = 'YXZ'; kola.castShadow = true; koren.add(kola);
  const dejKola = (d) => { const druh = d ?? R.rafek; kola.geometry = zeSkladu(`k:${druh}:${K.spunty ? 1 : 0}`, () => kolo(druh, { spunty: K.spunty })); };
  dejKola(druhKol);
  const postavKola = (volant) => {
    KOLA.forEach((k, i) => { o.position.set(k.st * K.x, k.r, k.z); o.rotation.set(k.toceni, k.predni ? volant : 0, 0); o.scale.set(k.s, k.r, k.r); o.updateMatrix(); kola.setMatrixAt(i, k.st > 0 ? o.matrix : pre.copy(o.matrix).multiply(OTOCENE)); });
    kola.instanceMatrix.needsUpdate = true;
  };
  postavKola(0);

  const plameny = new T.InstancedMesh(PLAMEN, plamenM, R.vyfuk.length), op = new T.Object3D(); plameny.visible = false; plameny.frustumCulled = false; telo.add(plameny);
  const houpani = R.houpani ?? 1;
  let naklon = 0, predklon = 0, predtim = 0, hop = 0;
  return {
    koren, telo, lak, id,
    skok() { hop = 1; },
    krok(a, brzdi, dt, cas) {
      koren.position.set(a.x, a.y, a.z);
      koren.rotation.set(0, a.smer, 0);
      if (a.misto) koren.rotateX(-Math.atan(a.misto.sklon * Math.cos(a.smer - Math.atan2(a.misto.tx, a.misto.tz))) * (a.veVzduchu > 0.1 ? 0.3 : 1));
      const zr = omez((a.rychlost - predtim) / Math.max(dt, 0.001), -60, 60); predtim = a.rychlost;
      naklon += (omez(-a.zataceniTed * 0.075 * Math.min(1, a.rychlost / 30) + a.drift * -0.05, -0.16, 0.16) * houpani - naklon) * tlum(8 / Math.sqrt(houpani), dt);
      predklon += (omez(zr * -0.0016, -0.05, 0.07) * houpani - predklon) * tlum(7, dt);
      hop = Math.max(0, hop - dt * 4.5);
      telo.rotation.z = -naklon + (a.mimo && a.rychlost > 5 ? Math.sin(cas * 47) * 0.012 : 0);
      telo.rotation.x = predklon;
      telo.position.y = Math.sin(hop * Math.PI) * 0.34 + (a.mimo && a.rychlost > 5 ? Math.abs(Math.sin(cas * 38)) * 0.05 : 0);
      for (const k of KOLA) k.toceni = (k.toceni + (a.rychlost * dt) / k.r) % 6.28318;
      postavKola(a.drift ? a.smyk * -0.9 : -a.zataceniTed * 0.42);
      const hori = plameny.visible = a.nitroJede || a.turbo > 0;
      if (hori) {
        plamenM.color.set(a.nitroJede ? 0x49b8ff : [0xffffff, 0x4aa8ff, 0xff9d2e, 0xc65bff][a.turboSila] ?? 0xffa033);
        R.vyfuk.forEach((p, i) => { const s = 0.75 + Math.random() * 0.5; op.position.set(...p); op.scale.set(s, s, (a.nitroJede ? 1.25 : 0.95) * (0.7 + Math.random() * 0.6)); op.updateMatrix(); plameny.setMatrixAt(i, op.matrix); });
        plameny.instanceMatrix.needsUpdate = true;
      }
      brzda.emissiveIntensity = brzdi ? 2.6 : 0.5;
    },
    barva: prebarvi, pruhy: dejPruhy, kola: dejKola,
    /** Uvolní, co má auto jen pro sebe; sdílené tvary zůstávají ve skladu. */
    zahod() { for (const m of [lak, pruhM, brzda, plamenM]) m.dispose(); kola.dispose(); plameny.dispose(); },
  };
}
const OTOCENE = new T.Matrix4().makeRotationY(Math.PI);
