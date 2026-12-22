// Dílna s otočným stolem. Vlastní scéna, vlastní světla; kreslí ji stejný renderer jako závod.
import * as T from '../../vendor/three.min.js';
import { hladce, uhel } from '../jadro/matika.js';
import { Stavebnice } from './dily.js';
import { postavAuto } from './auto3d.js';

const V = { zed: 0x3d5270, zed2: 0x34465f, podlaha: 0x6b7382, podlaha2: 0x646c7b, tram: 0x232b39, cervena: 0xe5383b, bila: 0xf2f4f7, guma: 0x1b1e25, zluta: 0xffc400, drevo: 0xb98a56, kov: 0x9aa5b4, modra: 0x2f7fd6, zelena: 0x3f9f58, trava: 0x5fb43c, kopec: 0x4a9a3a, kopec2: 0x3b8a34, asfalt: 0x4a505c };
const STUL = 2.95, VYSKA = 0.16, CELEM = 0.6;

/** Stěny, podlaha a všechno, co se nehýbe, v jediné síti. */
function dilna() {
  const s = new Stavebnice(), zvenku = [0, 2, 40], dovnitr = [0, -50, 0];
  const deska = (l, b) => s.plocha(l, b, zvenku.map((x, i) => (i === 2 ? -60 : x)));
  for (let i = -6; i < 6; i++) for (let j = -4; j < 5; j++) s.plocha((i + j) % 2 ? V.podlaha : V.podlaha2, [[i * 2, 0, j * 2], [i * 2 + 2, 0, j * 2], [i * 2 + 2, 0, j * 2 + 2], [i * 2, 0, j * 2 + 2]], dovnitr);
  // zadní stěna s otevřenými vraty: vlevo od vrat, vpravo, nad nimi
  const Z = -7, stena = (x0, x1, y0, y1, l) => deska(l, [[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]]);
  for (const [a, b] of [[-12, -2.6], [5.2, 12]]) { stena(a, b, 0, 7, V.zed); for (let x = Math.ceil(a); x < b; x += 1.5) s.kvadr(V.zed2, [x, 3.5, Z + 0.03], [0.08, 7, 0.06]); s.kvadr(V.cervena, [(a + b) / 2, 1.15, Z + 0.06], [b - a, 0.34, 0.08]); s.kvadr(V.bila, [(a + b) / 2, 0.86, Z + 0.06], [b - a, 0.12, 0.08]); }
  stena(-2.6, 5.2, 4.1, 7, V.zed);
  s.kvadr(V.tram, [-2.6, 2.05, Z + 0.1], [0.36, 4.1, 0.4]); s.kvadr(V.tram, [5.2, 2.05, Z + 0.1], [0.36, 4.1, 0.4]); s.kvadr(V.zluta, [1.3, 4.2, Z + 0.25], [8.16, 0.3, 0.5]);
  for (let i = 0; i < 3; i++) s.kvadr(i % 2 ? V.kov : V.bila, [1.3, 3.96 - i * 0.24, Z + 0.1], [7.5, 0.2, 0.1]);
  for (const x of [-12, 12]) { s.plocha(V.zed2, [[x, 0, -8], [x, 0, 10], [x, 7, 10], [x, 7, -8]], [x * 2, 3, 0]); s.kvadr(V.cervena, [x * 0.995, 1.15, 0], [0.08, 0.34, 18]); }
  for (const z of [-5, -1.5, 2]) s.kvadr(V.tram, [0, 5.4, z], [24, 0.3, 0.34]);
  // venku: silnice k trati, louka a kopce
  s.plocha(V.trava, [[-30, -0.02, Z], [30, -0.02, Z], [30, -0.02, -60], [-30, -0.02, -60]], dovnitr); s.plocha(V.asfalt, [[-1.4, 0, Z], [4, 0, Z], [5.6, 0, -40], [2.2, 0, -40]], dovnitr);
  for (const [x, z, r, h, l] of [[-9, -52, 15, 4.5, V.kopec], [9, -56, 18, 6, V.kopec2], [22, -50, 13, 5, V.kopec]]) s.trubka(l, [x, -0.2, z], [x, h, z], r, { n: 9, r2: r * 0.2 });
  for (const [x, z, k] of [[-2.2, -17, 1], [7.4, -20, 1.2], [6.6, -13, 0.8], [-1.5, -28, 1.3], [9, -30, 1.4], [0.4, -36, 1.2]]) { s.trubka(0x7a5236, [x, 0, z], [x, 1.2 * k, z], 0.18 * k); for (const [y, r] of [[0.9, 1.25], [1.9, 0.95], [2.8, 0.62]]) s.trubka(0x2c8b3c, [x, y * k, z], [x, (y + 1.5) * k, z], r * k, { n: 7, r2: 0.02 }); }
  // regál s krabicemi a plechovkami
  for (const x of [-8.6, -5]) s.kvadr(V.kov, [x, 1.6, -6.4], [0.1, 3.2, 0.9]);
  for (const y of [0.35, 1.35, 2.35, 3.2]) s.kvadr(V.kov, [-6.8, y, -6.4], [3.7, 0.07, 0.95]);
  for (const [x, y, a, b, l] of [[-8.1, 0.66, 0.8, 0.55, V.drevo], [-7.1, 0.61, 0.7, 0.45, V.modra], [-6, 0.71, 1, 0.65, V.drevo], [-7.9, 1.68, 0.9, 0.6, V.zluta], [-5.6, 1.61, 0.7, 0.45, V.cervena], [-7.3, 2.63, 1.1, 0.5, V.drevo], [-5.9, 2.7, 0.8, 0.62, V.zelena]]) s.kvadr(l, [x, y, -6.35], [a, b, 0.7]);
  for (let i = 0; i < 4; i++) s.trubka([V.cervena, V.bila, V.modra, V.zluta][i], [-6.95 + i * 0.32, 1.39, -6.2], [-6.95 + i * 0.32, 1.72, -6.2], 0.12, { n: 8 });
  // hromádky pneumatik, sudy, skříňka na nářadí, kužely
  for (const [x, z, n] of [[-9.6, -4.6, 4], [-8.4, -3.9, 2], [7.2, -5.9, 5], [8.3, -5.2, 3]]) for (let i = 0; i < n; i++) { const o = (i * 7 % 3 - 1) * 0.05; s.trubka(V.guma, [x + o, i * 0.34 + 0.02, z], [x + o, i * 0.34 + 0.32, z], 0.56, { n: 12 }); s.trubka(V.kov, [x + o, i * 0.34 + 0.3, z], [x + o, i * 0.34 + 0.335, z], 0.26, { n: 10 }); }
  for (const [x, z, l] of [[9.9, -5.6, V.modra], [10.5, -4.4, V.cervena]]) { s.trubka(l, [x, 0, z], [x, 1.25, z], 0.46, { n: 12, celo: V.kov }); for (const y of [0.4, 0.82]) s.trubka(V.bila, [x, y, z], [x, y + 0.05, z], 0.48, { n: 12 }); }
  s.kvadr(V.cervena, [6.5, 0.75, -4.1], [1.3, 1.2, 0.8]); s.kvadr(V.tram, [6.5, 1.38, -4.1], [1.36, 0.08, 0.86]); for (let i = 0; i < 4; i++) s.kvadr(V.kov, [6.5, 0.36 + i * 0.27, -3.68], [0.7, 0.05, 0.06]);
  for (const [x, z] of [[-4.4, -4.9], [4.4, -5.2]]) { s.kvadr(0xff7a1a, [x, 0.03, z], [0.62, 0.06, 0.62]); s.trubka(0xff7a1a, [x, 0.06, z], [x, 0.86, z], 0.24, { n: 9, r2: 0.05 }); s.trubka(V.bila, [x, 0.36, z], [x, 0.54, z], 0.182, { n: 9, r2: 0.142 }); }
  // žluté čáry kolem stolu
  for (const x of [-4.2, 4.2]) s.kvadr(V.zluta, [x, 0.006, 0], [0.12, 0.012, 9]);
  return s.geometrie().get('detail');
}

/** Otočný stůl s červenobílým obrubníkem po obvodu. */
function stul() {
  const s = new Stavebnice(), N = 40, bod = (r, i, y) => [Math.sin(i / N * 2 * Math.PI) * r, y, Math.cos(i / N * 2 * Math.PI) * r];
  for (let i = 0; i < N; i++) {
    const l = Math.floor(i / 2) % 2 ? V.cervena : V.bila;
    s.plocha(l, [bod(STUL, i, VYSKA), bod(STUL, i + 1, VYSKA), bod(STUL - 0.24, i + 1, VYSKA), bod(STUL - 0.24, i, VYSKA)], [0, -9, 0]);
    s.plocha(l, [bod(STUL, i, VYSKA), bod(STUL, i + 1, VYSKA), bod(STUL + 0.08, i + 1, 0), bod(STUL + 0.08, i, 0)], [0, 0, 0]);
    s.plocha(Math.floor(i / 5) % 2 ? 0x394252 : 0x3f495a, [[0, VYSKA, 0], bod(STUL - 0.24, i, VYSKA), bod(STUL - 0.24, i + 1, VYSKA)], [0, -9, 0]);
  }
  return s.geometrie().get('detail');
}

function cedule() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#e5383b'; x.fillRect(0, 0, 1024, 256); x.lineWidth = 14; x.strokeStyle = '#fff'; x.strokeRect(16, 16, 992, 224);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 138px "Arial Black", Impact, sans-serif'; x.fillText('TURBOSMYK', 512, 138, 940);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(4.6, 1.15), new T.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25 })); m.position.set(-6.8, 4.5, -6.9); return m;
}

export function vytvorGaraz3d(r) {
  const scena = new T.Scene(), kamera = new T.PerspectiveCamera(33, 1, 0.1, 200), tocna = new T.Group(), hmota = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  scena.background = new T.Color(0x8fd0ff);
  const stavba = new T.Mesh(dilna(), hmota), deska = new T.Mesh(stul(), hmota); stavba.receiveShadow = deska.receiveShadow = true; tocna.add(deska);
  // lampy nad stolem
  const lampy = new Stavebnice(); for (const x of [-2.4, 2.4]) { lampy.trubka(V.tram, [x, 4.5, -1.5], [x, 5.4, -1.5], 0.03); lampy.trubka(V.cervena, [x, 4.1, -1.5], [x, 4.5, -1.5], 0.62, { n: 12, r2: 0.16 }); lampy.trubka('svetlo', [x, 4.06, -1.5], [x, 4.1, -1.5], 0.46, { n: 12 }); }
  for (const [n, g] of lampy.geometrie()) scena.add(new T.Mesh(g, n === 'svetlo' ? new T.MeshBasicMaterial({ color: 0xfff4d8 }) : hmota));
  scena.add(stavba, tocna, cedule());
  const hlavni = new T.DirectionalLight(0xfff3dc, 2.7), dvere = new T.DirectionalLight(0xbfe2ff, 1.5); hlavni.position.set(4.5, 8, 7); dvere.position.set(1, 5, -9);
  hlavni.castShadow = true; hlavni.shadow.mapSize.set(1024, 1024); Object.assign(hlavni.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 30 }); hlavni.shadow.normalBias = 0.04;
  scena.add(hlavni, dvere, new T.HemisphereLight(0xdcebff, 0x7a6d5e, 1.5));

  const klid = { x: 0, y: VYSKA, z: 0, smer: 0.6, pohyb: 0, rychlost: 0, zataceniTed: 0, drift: 0, smyk: 0, turbo: 0, turboSila: 0, nitroJede: false, mimo: false, veVzduchu: 0, misto: null };
  let odSmer = 0, model = null, odchozi = null, cas = 0, tah = 0, vlastni = 0, nastup = 1, strana = 0, W = 1, H = 1;
  // konfety po koupi: pevný počet papírků, po dopadu zmizí
  const papirky = Array.from({ length: 90 }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, r: 0 })), konfety = new T.InstancedMesh(new T.BoxGeometry(0.16, 0.1, 0.02), new T.MeshBasicMaterial(), 90), op = new T.Object3D();
  { const c = new T.Color(); papirky.forEach((_, i) => konfety.setColorAt(i, c.set([0xff3b30, 0xffc400, 0x22c55e, 0x1e90ff, 0xf2f4f7][i % 5]))); } konfety.visible = false; konfety.frustumCulled = false; scena.add(konfety);
  const nahled = new T.Scene(); nahled.background = new T.Color(0x3c4a63);
  { const s = hlavni.clone(); s.castShadow = false; const d = new T.DirectionalLight(0xbfe2ff, 0.8); d.position.set(-4, 3, -5); nahled.add(s, d, new T.HemisphereLight(0xdcebff, 0x7a6d5e, 1.7)); }

  return {
    get model() { return model; },
    /** Přiveze jiné auto; `smer` ±1 = z které strany přijede, 0 = už na stole stojí. */
    auto(v, smer = 0) {
      if (odchozi) { scena.remove(odchozi.koren); odchozi.zahod(); odchozi = null; }
      if (model) { if (smer) odchozi = model; else { scena.remove(model.koren); model.zahod(); } }
      model = postavAuto(v.barva, v); scena.add(model.koren); odSmer = klid.smer; strana = smer; nastup = smer ? 0 : 1; if (!smer) klid.smer = CELEM; tah = 0;
    },
    vzhled(v) { model.barva(v.barva); model.kola(v.kola); model.pruhy(v.pruhy); },
    oslava() { model.skok(); konfety.visible = true; for (const p of papirky) { const u = Math.random() * 6.28, s = 1 + Math.random() * 3; Object.assign(p, { x: Math.sin(u) * 0.6, y: 1.6, z: Math.cos(u) * 0.6, vx: Math.sin(u) * s, vy: 5 + Math.random() * 4.5, vz: Math.cos(u) * s, r: Math.random() * 6 }); } },
    /** Otáčení prstem, myší nebo pravou páčkou. */
    toc(o) { klid.smer = uhel(klid.smer + o); tah = o; vlastni = 2.5; },
    /** Nakreslí auto do rohu plátna a překopíruje ho do náhledové karty. Musí proběhnout v jednom kuse, než se kreslí snímek. */
    vyfot(v, cil) {
      const m = postavAuto(v.barva, v), k = new T.PerspectiveCamera(20, cil.width / cil.height, 0.1, 50), p = r.getPixelRatio(), w = Math.min(cil.width, r.domElement.width), h = Math.min(cil.height, r.domElement.height);
      k.position.set(6.6, 3.1, 8.2); k.lookAt(0, 1.02, 0); m.krok({ ...klid, y: 0, smer: 0 }, false, 0, 0); nahled.add(m.koren);
      r.setViewport(0, 0, w / p, h / p); r.render(nahled, k); r.setViewport(0, 0, r.domElement.width / p, r.domElement.height / p);
      cil.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - h, w, h, 0, 0, cil.width, cil.height); nahled.remove(m.koren); m.zahod();
    },
    /** @param volno {{x,y,w,h}} místo na obrazovce, které nezakrývají tlačítka; auto se do něj vystředí */
    krok(dt, volno) {
      cas += dt; vlastni = Math.max(0, vlastni - dt);
      const pred = klid.smer;
      klid.smer = uhel(klid.smer + (vlastni > 0 ? tah * Math.exp(-(2.5 - vlastni) * 4) * dt * 60 * 0.9 : 0.35 * hladce(0, 1, cas) * dt)); if (vlastni < 2.4) tah *= Math.exp(-5 * dt);
      // střídání aut: staré odjede do strany, nové přijede a zhoupne se
      if (nastup < 1) { const bylo = nastup; nastup = Math.min(1, nastup + dt * 2.6); if (bylo < 0.8 && nastup >= 0.8) model.skok(); }
      // přijíždí po směru jízdy a na stole smykem dotočí čumák k divákovi
      const u = 1 - (1 - nastup) ** 3, jizda = -strana * Math.PI / 2; if (nastup < 1) klid.smer = uhel(jizda + uhel(CELEM - jizda) * hladce(0.3, 1, nastup)); else tocna.rotation.y += uhel(klid.smer - pred);
      klid.x = strana * (1 - u) * 13; klid.rychlost = nastup < 1 ? 16 * (1 - u) : 0; model.krok(klid, nastup < 1 && nastup > 0.5, dt, cas);
      if (odchozi) { odchozi.krok({ ...klid, x: -strana * u * 15, smer: uhel(odSmer + uhel(jizda - odSmer) * hladce(0, 0.4, nastup)) }, false, dt, cas); if (nastup >= 1) { scena.remove(odchozi.koren); odchozi.zahod(); odchozi = null; } }
      klid.x = 0; klid.rychlost = 0;
      if (konfety.visible) {
        let zije = false;
        papirky.forEach((p, i) => { p.vy = Math.max(-2.2, p.vy - 9 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt; p.vz *= 1 - dt; if (p.y > 0) zije = true; op.position.set(p.x, p.y, p.z); op.rotation.set(p.r + cas * 5, p.r * 2 + cas * 3, 0); op.updateMatrix(); konfety.setMatrixAt(i, op.matrix); });
        konfety.instanceMatrix.needsUpdate = true; konfety.visible = zije;
      }
      W = innerWidth; H = innerHeight; const v = volno ?? { x: 0, y: 0, w: W, h: H };
      kamera.aspect = W / H; kamera.fov = 33; const dal = Math.max(8.4 * H / v.h * 0.62, 6.3 * H / v.w * 1.5, 8.6); kamera.position.set(Math.sin(cas * 0.13) * 0.35, 0.95 + dal * 0.17, dal); kamera.lookAt(0, 0.95, 0);
      kamera.setViewOffset(W, H, W / 2 - (v.x + v.w / 2), H / 2 - (v.y + v.h / 2), W, H); kamera.updateProjectionMatrix();
      r.render(scena, kamera);
    },
  };
}
