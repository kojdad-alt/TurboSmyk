// Model auta poskládaný z vytažených siluet a kvádrů. Auto kouká po +Z, střed je na zemi mezi koly.
import * as T from '../../vendor/three.min.js';
import { tlum, omez } from '../jadro/matika.js';

const M = (o) => new T.MeshStandardMaterial({ flatShading: true, roughness: 0.38, metalness: 0.12, ...o });

function silueta(body, sirka, zkoseni = 0.12) {
  const s = new T.Shape(body.map(([x, y]) => new T.Vector2(x, y)));
  const g = new T.ExtrudeGeometry(s, { depth: sirka - zkoseni * 2, bevelEnabled: true, bevelSize: zkoseni * 0.7, bevelThickness: zkoseni, bevelSegments: 1 });
  return g.translate(0, 0, -(sirka - zkoseni * 2) / 2).rotateY(-Math.PI / 2);
}
const kvadr = (x, y, z, sx, sy, sz, m) => { const k = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); k.position.set(x, y, z); return k; };

export function postavAuto(barva = 0xff3b30, { cislo = 1 } = {}) {
  const koren = new T.Group(), telo = new T.Group(), lak = M({ color: barva }), tmavy = M({ color: 0x1a1d24, roughness: 0.55 }), sklo = M({ color: 0x16222e, roughness: 0.12, metalness: 0.5 }), bila = M({ color: 0xf5f7fa });
  const svetlo = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2c8, emissiveIntensity: 1.4 }), brzda = new T.MeshStandardMaterial({ color: 0x8c1010, emissive: 0xff1a1a, emissiveIntensity: 0.5 });
  koren.add(telo);

  telo.add(new T.Mesh(silueta([[-2.12, 0.42], [-2.2, 0.86], [-1.62, 1.0], [-0.9, 0.98], [0.9, 0.88], [1.95, 0.7], [2.22, 0.52], [2.18, 0.34], [-2, 0.34]], 1.86), lak));
  telo.add(new T.Mesh(silueta([[-1.5, 0.96], [-0.85, 1.4], [0.22, 1.42], [1.02, 0.88]], 1.5, 0.16), sklo));
  telo.add(kvadr(0, 1.45, -0.32, 1.2, 0.07, 1.02, lak));
  // pruhy, blatníky, prahy, nárazníky
  for (const s of [-1, 1]) {
    telo.add(kvadr(s * 0.3, 1.49, -0.32, 0.2, 0.02, 1.02, bila));
    telo.add(kvadr(s * 0.92, 0.72, 1.32, 0.24, 0.3, 1.06, lak), kvadr(s * 0.94, 0.78, -1.3, 0.28, 0.36, 1.16, lak));
    telo.add(kvadr(s * 0.93, 0.33, 0.02, 0.14, 0.16, 1.7, tmavy));
    telo.add(kvadr(s * 0.62, 0.62, 2.14, 0.4, 0.16, 0.12, svetlo), kvadr(s * 0.62, 0.76, -2.2, 0.46, 0.14, 0.1, brzda));
    telo.add(kvadr(s * 0.72, 1.2, -1.95, 0.08, 0.42, 0.24, tmavy));
    telo.add(kvadr(s * 0.99, 1.02, 0.62, 0.22, 0.14, 0.2, lak));
  }
  telo.add(kvadr(0, 1.42, -2, 1.86, 0.07, 0.46, lak), kvadr(0, 0.3, 2.12, 1.7, 0.1, 0.4, tmavy), kvadr(0, 0.38, -2.12, 1.5, 0.22, 0.2, tmavy));
  const ka = document.createElement('canvas'); ka.width = ka.height = 128;
  const x = ka.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#14161b'; x.font = '900 84px "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(cislo, 64, 70);
  const tex = new T.CanvasTexture(ka); tex.colorSpace = T.SRGBColorSpace;
  const stitek = new T.Mesh(new T.CircleGeometry(0.42, 20), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  stitek.position.set(0, 0.885, 1.3); stitek.rotation.set(-Math.PI / 2 + 0.17, 0, Math.PI); telo.add(stitek);

  const vyfuk = [], plamenM = new T.MeshBasicMaterial({ color: 0x59c8ff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
  for (const s of [-1, 1]) {
    const t = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.24, 8).rotateX(Math.PI / 2), M({ color: 0x9aa3b0, metalness: 0.8 })); t.position.set(s * 0.42, 0.42, -2.26); telo.add(t);
    const p = new T.Mesh(new T.ConeGeometry(0.15, 1.05, 7).translate(0, 0.52, 0).rotateX(-Math.PI / 2), plamenM); p.position.set(s * 0.42, 0.42, -2.36); p.visible = false; telo.add(p); vyfuk.push(p);
  }

  const kola = [], guma = M({ color: 0x15171c, roughness: 0.9 }), disk = M({ color: 0xd8dde6, metalness: 0.5, roughness: 0.3 });
  for (const [kx, kz] of [[0.9, 1.32], [-0.9, 1.32], [0.92, -1.3], [-0.92, -1.3]]) {
    const cep = new T.Group(), toc = new T.Group(); cep.position.set(kx, 0.41, kz);
    toc.add(new T.Mesh(new T.CylinderGeometry(0.41, 0.41, 0.36, 14).rotateZ(Math.PI / 2), guma), new T.Mesh(new T.CylinderGeometry(0.25, 0.25, 0.38, 6).rotateZ(Math.PI / 2), disk));
    cep.add(toc); koren.add(cep); kola.push({ cep, toc, predni: kz > 0 });
  }
  koren.traverse((o) => { if (o.isMesh && o.material !== plamenM) { o.castShadow = true; o.receiveShadow = false; } });

  let naklon = 0, predklon = 0, predtim = 0, hop = 0;
  return {
    koren, telo, lak,
    skok() { hop = 1; },
    krok(a, brzdi, dt, cas) {
      koren.position.set(a.x, a.y, a.z);
      koren.rotation.set(0, a.smer, 0);
      if (a.misto) koren.rotateX(-Math.atan(a.misto.sklon * Math.cos(a.smer - Math.atan2(a.misto.tx, a.misto.tz))) * (a.veVzduchu > 0.1 ? 0.3 : 1));
      const zr = omez((a.rychlost - predtim) / Math.max(dt, 0.001), -60, 60); predtim = a.rychlost;
      naklon += (omez(-a.zataceniTed * 0.075 * Math.min(1, a.rychlost / 30) + a.drift * -0.05, -0.16, 0.16) - naklon) * tlum(8, dt);
      predklon += (omez(zr * -0.0016, -0.05, 0.07) - predklon) * tlum(7, dt);
      hop = Math.max(0, hop - dt * 4.5);
      telo.rotation.z = -naklon + (a.mimo && a.rychlost > 5 ? Math.sin(cas * 47) * 0.012 : 0);
      telo.rotation.x = predklon;
      telo.position.y = Math.sin(hop * Math.PI) * 0.34 + (a.mimo && a.rychlost > 5 ? Math.abs(Math.sin(cas * 38)) * 0.05 : 0);
      for (const k of kola) { k.toc.rotation.x += (a.rychlost * dt) / 0.41; if (k.predni) k.cep.rotation.y = a.drift ? a.smyk * -0.9 : -a.zataceniTed * 0.42; }
      const hori = a.nitroJede || a.turbo > 0;
      plamenM.color.set(a.nitroJede ? 0x49b8ff : [0xffffff, 0x4aa8ff, 0xff9d2e, 0xc65bff][a.turboSila] ?? 0xffa033);
      for (const p of vyfuk) { p.visible = hori; const s = 0.75 + Math.random() * 0.5; p.scale.set(s, s, (a.nitroJede ? 1.25 : 0.95) * (0.7 + Math.random() * 0.6)); }
      brzda.emissiveIntensity = brzdi ? 2.6 : 0.5;
    },
    barva(b) { lak.color.set(b); },
  };
}
