// Honicí kamera: drží se za směrem pohybu, v driftu kouká do zatáčky, s rychlostí se rozšiřuje záběr.
import * as T from '../../vendor/three.min.js';
import { uhel, tlum, omez, michej } from '../jadro/matika.js';

export const POHLEDY = [
  { id: 'za', dal: 7.2, vys: 3.1, pohled: 1.35, fov: 62 },
  { id: 'dal', dal: 10.6, vys: 4.9, pohled: 1.1, fov: 60 },
  { id: 'kapota', dal: -0.35, vys: 1.42, pohled: 1.25, fov: 74 },
];

export function vytvorKameru(pomer) {
  const k = new T.PerspectiveCamera(62, pomer, 0.1, 1500);
  let smer = null, vyska = 0, trese = 0, kick = 0, rez = 0;
  const cil = new T.Vector3();
  return {
    k, pohled: 0, /** 0–1, jak moc se obraz třese */ otresy: 1, /** bez náklonu a skoků záběru */ klid: false,
    reset() { smer = null; },
    strcit(sila) { trese = Math.min(1, trese + sila); },
    kopnout(sila) { if (!this.klid) kick = Math.min(1, kick + sila); },
    krok(a, dt, cas, ohlednout = false) {
      const P = POHLEDY[this.pohled], za = P.dal > 0, chci = uhel(a.pohyb + uhel(a.smer - a.pohyb) * (za ? 0.45 : 1));
      if (smer === null) { smer = chci; vyska = a.y; }
      smer = uhel(smer + uhel(chci - smer) * tlum(za ? 6.5 : 22, dt));
      vyska += (a.y - vyska) * tlum(a.veVzduchu > 0.1 ? 4 : 12, dt);
      trese = Math.max(0, trese - dt * 2.6); kick = Math.max(0, kick - dt * 1.5);
      const s = smer + (ohlednout ? Math.PI : 0), rych = omez(a.rychlost / 80, 0, 1), dal = P.dal * (1 + kick * 0.16 + rych * 0.06);
      const chv = this.klid ? 0 : (trese * trese * 0.5 + (a.nitroJede ? 0.03 : 0)) * this.otresy, cx = Math.sin(cas * 61) * chv, cy = Math.sin(cas * 83 + 1) * chv;
      const bx = Math.sin(s), bz = Math.cos(s);
      k.position.set(a.x - bx * dal + bz * cx, vyska + P.vys + cy, a.z - bz * dal - bx * cx);
      cil.set(a.x + bx * 9, vyska + P.pohled, a.z + bz * 9);
      k.lookAt(cil);
      rez += ((za && !this.klid ? a.drift * 0.035 : 0) - rez) * tlum(5, dt);
      k.rotateZ(rez);
      const fov = michej(P.fov, P.fov + (this.klid ? 6 : 17), rych * rych) + kick * 9 + (a.nitroJede && !this.klid ? 5 : 0);
      k.fov += (fov - k.fov) * tlum(5, dt);
      k.updateProjectionMatrix();
    },
    /** Nízký průlet nad tratí (ukázka trati v menu). Bere průměr několika bodů, aby zatáčky neškubaly. */
    prulet(trat, s) {
      const prumer = (od, dy) => { let x = 0, y = 0, z = 0; for (let i = 0; i < 5; i++) { const b = trat.bod(s + od + i * 9); x += b.x / 5; y += b.y / 5; z += b.z / 5; } return [x, y + dy, z]; };
      k.position.set(...prumer(-18, 5.6)); cil.set(...prumer(26, 1.6)); k.lookAt(cil); k.fov = 62; k.updateProjectionMatrix(); smer = null;
    },
    /** Oblet kolem auta: menu a cíl. */
    oblet(a, cas, dal = 7.5, vys = 2.6, stred = 0.8) {
      k.position.set(a.x + Math.sin(cas) * dal, a.y + vys, a.z + Math.cos(cas) * dal); cil.set(a.x, a.y + stred, a.z); k.lookAt(cil); k.fov = 48; k.updateProjectionMatrix(); smer = null;
    },
  };
}
