// Proudy vzduchu kolem hráčova auta: houstnou, jak se nabíjí vzduchový vak, a při vtažení se protáhnou a zmodrají.
import * as T from '../../vendor/three.min.js';
import { tlum, hladce } from '../jadro/matika.js';

const POCET = 44, OD = 8.5, DO = -6.5;

export function vytvorVak3d(scena) {
  const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), POCET);
  m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scena.add(m);
  const BILA = new T.Color(0xe9f8ff), MODRA = new T.Color(0x4fd0ff), o = new T.Object3D(), koren = new T.Object3D();
  // každý proud má svoje místo na oblouku kolem karoserie; střídá se, aby nevznikly pravidelné řady
  const P = Array.from({ length: POCET }, (_, i) => { const u = (i * 0.618 % 1) * Math.PI * 1.16 - 0.25, r = 1 + (i * 0.377 % 1) * 0.45; return { x: Math.cos(u) * 1.55 * r, y: 0.55 + Math.sin(u) * 1.25 * r, z: OD - (i * 0.7549 % 1) * (OD - DO), v: 0.8 + (i * 0.271 % 1) * 0.5 }; });
  let sila = 0, tah = 0;
  return {
    /** @param a vyhlazená poloha auta hráče (i s nábojem vaku) */
    krok(a, dt, hraje, klid = false) {
      tah += ((a.vakTah > 0 ? hladce(0, 0.45, a.vakTah) : 0) - tah) * tlum(14, dt);
      sila += ((hraje ? Math.max(a.vak > 0.04 ? 0.25 + 0.75 * a.vak : 0, tah) : 0) - sila) * tlum(9, dt);
      m.visible = sila > 0.02; if (!m.visible) return;
      koren.position.set(a.x, a.y, a.z); koren.rotation.set(0, a.pohyb, 0); koren.updateMatrix();
      m.material.opacity = Math.min(0.85, 0.2 + sila * 0.5) * hladce(0, 0.25, sila); m.material.color.copy(BILA).lerp(MODRA, tah * 0.75);
      const videt = Math.ceil(POCET * (klid ? 0.4 : 1) * (0.25 + 0.75 * sila)), rych = 24 + a.rychlost * 0.35 + tah * 30, delka = 1.3 + sila * 1.6 + tah * 2.6;
      for (let i = 0; i < POCET; i++) {
        const p = P[i];
        p.z -= rych * p.v * dt; if (p.z < DO) p.z += OD - DO;
        // vpředu se proudy sbíhají od auta, za kterým jedu, vzadu se zase svírají
        const kraj = hladce(OD, OD - 4, p.z) * hladce(DO, DO + 3.5, p.z), sev = 0.78 + 0.22 * hladce(DO, 1, p.z) - 0.2 * hladce(3, OD, p.z);
        o.position.set(p.x * sev, 0.2 + (p.y - 0.2) * sev, p.z); o.rotation.set(0, 0, 0);
        o.scale.set(0.035, 0.035, i < videt ? Math.max(0.001, delka * p.v * kraj) : 0.0001); o.updateMatrix();
        o.matrix.premultiply(koren.matrix); m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
