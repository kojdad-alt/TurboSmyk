// Stupně vítězů na startovní rovince: tři auta na bednách, jména a body přímo na nich. Kamera se před nimi pomalu houpe.
import * as T from '../../vendor/three.min.js';

const SIRKA = 4.6, HLOUBKA = 5.6, BARVY = { 1: '#ffc21a', 2: '#c3ccd8', 3: '#c97a42' };
// kdo stojí kde: [sloupec při pohledu zepředu, výška]
const STUPNE = { 1: [0, 2.7], 2: [-1, 1.95], 3: [1, 1.45] };

function deska(misto, jmeno, body, vyska) {
  const c = document.createElement('canvas'), W = (c.width = 512), H = (c.height = Math.round((512 * vyska) / SIRKA)), x = c.getContext('2d');
  x.fillStyle = '#f5f7fa'; x.fillRect(0, 0, W, H); x.fillStyle = BARVY[misto];
  x.beginPath(); x.moveTo(0, 0); x.lineTo(H * 0.72 + 70, 0); x.lineTo(H * 0.72 + 30, H); x.lineTo(0, H); x.fill();
  const pismo = '"Bahnschrift", "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", sans-serif';
  x.fillStyle = '#14161d'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = `italic 800 ${H * 0.86}px ${pismo}`; x.fillText(misto, H * 0.36 + 18, H * 0.54);
  const l = H * 0.72 + 86, sirka = W - l - 14; x.textAlign = 'left';
  let v = Math.min(74, H * 0.42); do { x.font = `italic 700 ${v}px ${pismo}`; } while (x.measureText(jmeno).width > sirka && --v > 20);
  x.fillText(jmeno, l, H * 0.36); x.font = `600 ${Math.min(50, H * 0.28)}px ${pismo}`; x.fillStyle = '#4a5160'; x.fillText(body, l, H * 0.72);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** @param prvni {{misto:number, jmeno:string, body:string, model:{koren:T.Object3D, zahod:Function}}[]} nejvýš tři nejlepší */
export function postavPodium(scena, trat, prvni) {
  const koren = new T.Group(), m = trat.bod(22), bila = new T.MeshStandardMaterial({ color: 0xe9edf3, flatShading: true, roughness: 0.7 }), smazat = [bila];
  koren.position.set(m.x, m.y, m.z); koren.rotation.y = m.smer + Math.PI;
  const kvadr = (x, y, z, sx, sy, sz, mat) => { const k = new T.Mesh(new T.BoxGeometry(sx, sy, sz), mat); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; koren.add(k); smazat.push(k.geometry); return k; };
  const tmava = new T.MeshStandardMaterial({ color: 0x23262f, flatShading: true, roughness: 0.8 }); smazat.push(tmava);
  kvadr(0, -0.35, 0.2, SIRKA * 3 + 1.4, 1.1, HLOUBKA + 1.8, tmava);
  for (const p of prvni) {
    const [sl, v] = STUPNE[p.misto], x = sl * SIRKA, kov = new T.MeshStandardMaterial({ color: BARVY[p.misto], flatShading: true, roughness: 0.45, metalness: 0.15 }), mapa = deska(p.misto, p.jmeno, p.body, v);
    const celo = new T.MeshStandardMaterial({ map: mapa, roughness: 0.7, emissiveMap: mapa, emissive: 0xffffff, emissiveIntensity: 0.42 }); smazat.push(kov, mapa, celo);
    kvadr(x, 0.2 + v / 2, 0, SIRKA - 0.02, v, HLOUBKA, [bila, bila, bila, bila, celo, bila]);
    kvadr(x, 0.2 + v + 0.06, 0, SIRKA + 0.12, 0.12, HLOUBKA + 0.12, kov);
    p.model.koren.position.set(x, 0.2 + v + 0.12, 0); p.model.koren.rotation.set(0, sl * -0.32 || 0.5, 0); koren.add(p.model.koren);
  }
  scena.add(koren);
  const stred = new T.Vector3(m.x, m.y, m.z), cil = new T.Vector3();
  return {
    stred,
    /** @param podil jaká část šířky obrazu je pro stupně @param odstup 1 = konečná vzdálenost, větší číslo je při příjezdu kamery */
    kamera(k, cas, podil = 1, odstup = 1) {
      // na výšku by kamera musela až za startovní bránu, proto širší záběr a menší houpání
      const uzky = k.aspect * podil < 0.9; k.fov = uzky ? 66 : 38;
      const pulSirky = Math.tan((k.fov / 2) * (Math.PI / 180)) * k.aspect * podil, dal = Math.max(17.5, 8.6 / pulSirky) * odstup, u = m.smer + Math.PI + Math.sin(cas * 0.45) * (uzky ? 0.16 : 0.42);
      k.clearViewOffset(); k.position.set(m.x + Math.sin(u) * dal, m.y + 3.4 + dal * 0.06, m.z + Math.cos(u) * dal); k.lookAt(cil.set(m.x, m.y + 2.15, m.z)); k.updateProjectionMatrix();
    },
    /** Místo nad vítězem, odkud padají konfety. */
    nadVitezem: { x: m.x, y: m.y - 1.5, z: m.z },
    zahod() { scena.remove(koren); smazat.forEach((o) => o.dispose()); prvni.forEach((p) => p.model.zahod()); },
  };
}
