// Přehled trati pro ladění bodů: node nastroje/trat.mjs [id]  → délka, výšky a nejprudší zatáčky (poloměr v m)
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
for (const def of TRATE.filter((d) => !process.argv[2] || d.id === process.argv[2])) {
  const t = vytvorTrat(def), v = t.vzorky, spic = [];
  for (let i = 0; i < t.pocet; i++) {
    const k = Math.abs(v[i].krivost);
    if (k > 1 / 60 && k >= Math.max(...[-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].map((d) => Math.abs(v[(i + d + t.pocet) % t.pocet].krivost)))) spic.push(`s=${v[i].s.toFixed(0)} [${v[i].x.toFixed(0)},${v[i].z.toFixed(0)}] ${v[i].krivost > 0 ? 'L' : 'P'} R${(1 / k).toFixed(0)}`);
  }
  let min = Infinity, kde = '';
  for (let i = 0; i < t.pocet; i += 3) for (let j = i + 45; j < t.pocet; j += 3) {
    if (t.pocet - (j - i) < 45 || Math.abs(v[i].y - v[j].y) > 6) continue;
    const m = Math.hypot(v[i].x - v[j].x, v[i].z - v[j].z) - (v[i].sirka + v[j].sirka) / 2 - 2 * t.okraj;
    if (m < min) { min = m; kde = `[${v[i].x.toFixed(0)},${v[i].z.toFixed(0)}]~[${v[j].x.toFixed(0)},${v[j].z.toFixed(0)}]`; }
  }
  const ys = v.map((b) => b.y), sk = Math.max(...v.map((b) => Math.abs(b.sklon)));
  console.log(`${def.id}: ${t.delka.toFixed(0)} m, výška ${Math.min(...ys).toFixed(1)}..${Math.max(...ys).toFixed(1)}, sklon max ${(sk * 100).toFixed(0)} %, nejmenší mezera mezi úseky ${min.toFixed(0)} m ${kde}\n  ${spic.join('\n  ')}`);
}
