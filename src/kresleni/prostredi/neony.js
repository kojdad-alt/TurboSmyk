// Neonové reklamy s vymyšlenými názvy. Všechny jsou namalované do jednoho plátna, takže celé město reklam je jedno kreslení.
import * as T from '../../../vendor/three.min.js';

const R = '#ff3d7f', M = '#38d9ff', Z = '#ffd23d', F = '#b56bff', G = '#4dff9e', O = '#ff8a2b', B = '#f4f1ff';
export const LEZATE = [
  ['NUDLE 24', O, 'miska'], ['KAFE VOLT', M, 'blesk'], ['HOTEL KOMETA', F, 'hvezda'], ['KINO ZÁŘE', R, 'hvezda'], ['BAR NULA', G, 'sklenka'], ['RADIO SMYK', Z, 'nota'], ['PNEU BLESK', O, 'blesk'], ['ARKÁDA 88', R, 'hvezda'],
  ['PIZZA PÍST', G, 'miska'], ['KARAOKE', F, 'nota'], ['MOTEL ZATÁČKA', M, 'sipka'], ['ČAJ & NEON', G, 'miska'], ['GARÁŽ 7', Z, 'sipka'], ['TURBO LIMO', M, 'sklenka'], ['KLUB PŮLNOC', F, 'nota'], ['MÝDLO & LAK', R, 'blesk'],
];
export const SVISLE = [['HOTEL', R], ['SMYK', M], ['NUDLE', O], ['TAXI', Z], ['BAR', G], ['KINO', F], ['DRIFT', R], ['NITRO', M], ['SAUNA', O], ['HUDBA', F], ['24/7', G], ['TURBO', Z], ['PÁRTY', R], ['ZKRAT', M], ['OKO', G], ['MOTOR', O]];
export const slozka = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

const znacka = {
  blesk: (x) => { x.moveTo(10, -44); x.lineTo(-18, 6); x.lineTo(2, 6); x.lineTo(-10, 44); x.lineTo(22, -10); x.lineTo(2, -10); x.closePath(); },
  hvezda: (x) => { for (let i = 0; i < 11; i++) { const r = i % 2 ? 17 : 42, u = (i * Math.PI) / 5 - Math.PI / 2; x[i ? 'lineTo' : 'moveTo'](Math.cos(u) * r, Math.sin(u) * r); } },
  miska: (x) => { x.arc(0, 0, 36, 0, Math.PI); x.closePath(); for (const k of [-14, 0, 14]) { x.moveTo(k, -10); x.quadraticCurveTo(k - 9, -20, k, -29); x.quadraticCurveTo(k + 9, -36, k, -43); } },
  sklenka: (x) => { x.moveTo(-32, -36); x.lineTo(32, -36); x.lineTo(0, 4); x.closePath(); x.moveTo(0, 4); x.lineTo(0, 38); x.moveTo(-19, 38); x.lineTo(19, 38); },
  nota: (x) => { x.moveTo(-6, 28); x.lineTo(-6, -36); x.lineTo(28, -42); x.lineTo(28, 20); x.moveTo(-6, 28); x.arc(-17, 28, 11, 0, 7); x.moveTo(28, 20); x.arc(17, 20, 11, 0, 7); },
  sipka: (x) => { for (const k of [-26, 0, 26]) { x.moveTo(k - 14, -30); x.lineTo(k + 14, 0); x.lineTo(k - 14, 30); } },
};

function atlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineCap = x.lineJoin = 'round';
  // trubice: široká záře, barevné sklo a skoro bílý střed
  const trubice = (tah, barva, tl) => { x.shadowColor = barva; x.strokeStyle = barva; x.shadowBlur = 26; x.lineWidth = tl; tah(); x.shadowBlur = 10; tah(); x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.88)'; x.lineWidth = tl * 0.36; tah(); };
  const deska = (px, py, w, h, barva) => { x.fillStyle = 'rgba(9,8,20,.94)'; x.beginPath(); x.roundRect(px + 14, py + 12, w - 28, h - 24, 14); x.fill(); trubice(() => { x.beginPath(); x.roundRect(px + 20, py + 18, w - 40, h - 36, 11); x.stroke(); }, barva, 4); };
  LEZATE.forEach(([text, barva, zn], i) => {
    const px = (i % 4) * 512, py = Math.floor(i / 4) * 128; deska(px, py, 512, 128, barva);
    x.save(); x.translate(px + 78, py + 64); x.scale(0.78, 0.78); trubice(() => { x.beginPath(); znacka[zn](x); x.stroke(); }, barva === B ? M : LEZATE[(i + 5) % 16][1], 6); x.restore();
    let v = 66; do { x.font = `800 ${v}px "Bahnschrift", "Arial Narrow", sans-serif`; v -= 2; } while (x.measureText(text).width > 345);
    trubice(() => x.strokeText(text, px + 300, py + 67), barva, 5);
  });
  SVISLE.forEach(([text, barva], i) => {
    const px = i * 128, py = 512; deska(px, py, 128, 512, barva);
    const p = [...text], krok = Math.min(104, 440 / p.length); x.font = `800 ${Math.round(krok * 0.88)}px "Bahnschrift", "Arial Narrow", sans-serif`;
    p.forEach((z, k) => trubice(() => x.strokeText(z, px + 64, py + 256 + (k - (p.length - 1) / 2) * krok + 4), barva, 5));
  });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Sběrač reklam: pridej() jen zapisuje rohy, sit() z nich nakonec udělá jeden model. */
export function neony() {
  const p = [], uv = [], bl = [];
  const deska = (roh, u0, v0, u1, v1, blik) => {
    const [a, b, c, d] = roh; p.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); for (let i = 0; i < 6; i++) bl.push(blik);
  };
  return {
    /** Lícem ve směru `uhel`, střed spodní hrany v (x, y, z). */
    lezaty(i, x, y, z, uhel, sirka, blik = 0) {
      const ux = Math.cos(uhel) * sirka / 2, uz = -Math.sin(uhel) * sirka / 2, h = sirka / 4, s = i % 4, r = Math.floor(i / 4);
      deska([[x - ux, y, z - uz], [x + ux, y, z + uz], [x + ux, y + h, z + uz], [x - ux, y + h, z - uz]], s / 4, 1 - (r + 1) / 8, (s + 1) / 4, 1 - r / 8, blik);
    },
    svisly(i, x, y, z, uhel, vyska, blik = 0) {
      const w = vyska / 4;
      for (const k of [0, Math.PI]) { const ux = Math.cos(uhel + k) * w / 2, uz = -Math.sin(uhel + k) * w / 2; deska([[x - ux, y, z - uz], [x + ux, y, z + uz], [x + ux, y + vyska, z + uz], [x - ux, y + vyska, z - uz]], i / 16, 0, (i + 1) / 16, 0.5, blik); }
    },
    sit(U) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('blik', new T.Float32BufferAttribute(bl, 1));
      const m = new T.MeshBasicMaterial({ map: atlas(), transparent: true, depthWrite: false, toneMapped: false });
      m.onBeforeCompile = (s) => {
        s.uniforms.uCas = U.uCas;
        s.vertexShader = 'attribute float blik; uniform float uCas; varying float vJas;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          // většina svítí klidně, porouchané (blik > 1) občas vypadnou
          vJas = blik < 1.0 ? 1.0 + 0.08 * sin(uCas * 3.0 + blik * 40.0) : (sin(uCas * 23.0 + blik * 9.0) * sin(uCas * 3.1 + blik * 5.0) > 0.35 ? 0.22 : 1.05);`);
        s.fragmentShader = 'varying float vJas;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vJas;');
      };
      return new T.Mesh(g, m);
    },
  };
}
