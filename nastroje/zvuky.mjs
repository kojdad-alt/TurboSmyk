// Změří zvuky a hudbu bez poslouchání: odehraje je ve skrytém Chromu do paměti, vypíše hlasitost a ostrost a pohlídá limity.
// node nastroje/zvuky.mjs [složka pro WAV] [--jen=hudba]    „ostrost“ = podíl energie nad 2 kHz (tam zvuk řeže do uší), „těžiště“ = kde je zvuku nejvíc
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const koren = path.resolve(import.meta.dirname, '..'), jen = process.argv.find((a) => a.startsWith('--jen='))?.slice(6) ?? '', kam = process.argv.slice(2).find((a) => !a.startsWith('--'));
/** Nejvyšší hlasitost v dB(A) a nejvyšší ostrost, stejná čísla jsou v AGENTS.md. */
const LIMITY = { stale: [-30, 0.1], udalost: [-20, 0.1], hudba: [-38, 0.05] };
const puppeteer = (await import('file:///' + createRequire(process.env.PUPPETEER_OD ?? path.join(koren, 'x.js')).resolve('puppeteer-core'))).default;
const srv = http.createServer((q, o) => { const f = path.join(koren, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (q.url === '/prazdna') return o.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html>'); if (!f.startsWith(koren) || !fs.existsSync(f)) return o.writeHead(404).end(); o.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(f).pipe(o); }).listen(0);
const b = await puppeteer.launch({ executablePath: ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((c) => fs.existsSync(c)), headless: true, args: ['--mute-audio'] });
const s = await b.newPage(); s.on('pageerror', (e) => console.log('CHYBA', e.message)); await s.goto(`http://localhost:${srv.address().port}/prazdna`);
const vys = await s.evaluate(async (jen) => {
  const SR = 44100, auto = (r, x = {}) => ({ rychlost: r, smyk: 0, veVzduchu: 0, mimo: false, nitroJede: false, turbo: 0, typ: {}, ...x });
  const SCENY = {
    'motor klidná jízda': [3, (z) => z.motor(auto(45), 1), true], 'motor rozjezd': [3, (z, t) => z.motor(auto(8 + t * 14), 1), true], 'motor + drift': [3, (z) => z.motor(auto(45, { smyk: 0.5 }), 1), true], 'motor + nitro': [3, (z) => z.motor(auto(70, { nitroJede: true }), 1), true],
    odpočet: [1, (z) => z.odpocet()], zelená: [1, (z) => z.zelena()], stupeň: [0.6, (z) => z.stupen(2)], turbo: [1, (z) => z.turbo(2)], 'náraz': [0.6, (z) => z.naraz(14)], nitro: [0.8, (z) => z.nitro?.()], 'předjetí': [0.6, (z) => z.predjeti?.(true)], kolo: [0.8, (z) => z.kolo()], 'poslední kolo': [1, (z) => z.posledni()], cíl: [1.6, (z) => z.cil(true)], klik: [0.4, (z) => z.klik()],
  };
  // hudba tak, jak ji hráč slyší za jízdy, s nitrem a v posledním kole; motor a efekty u toho mlčí
  const { SKLADBY } = await import('/src/data/skladby.js'), out = {};
  const skladba = (id, v, nitro, posledni) => [18, (z) => { const h = z.hudba; h.hlasitost(1); h.hraj(id); h.nalada(v, nitro); if (posledni) h.posledniKolo(); h.planuj(17.5); }, 'hudba'];
  for (const [id, s] of Object.entries(SKLADBY)) {
    SCENY['hudba ' + id] = skladba(id, 0.9);
    if (!s.klidna && id !== 'start') { SCENY[`hudba ${id} + nitro`] = skladba(id, 1, true); SCENY[`hudba ${id} poslední kolo`] = skladba(id, 0.9, false, true); }
  }
  window.setInterval = () => 0;
  for (const [jm, [delka, hraj, druh]] of Object.entries(SCENY)) {
    if (!jm.includes(jen)) continue;
    const stale = druh === true; localStorage.clear(); const C = new OfflineAudioContext(1, SR * delka, SR); C.close = C.resume = () => Promise.resolve(); window.AudioContext = function () { return C; };
    const { vytvorZvuk } = await import('/src/zvuk.js'), z = vytvorZvuk(); z.hudba.hlasitost?.(0); z.start(); z.hudba.hlasitost?.(0);
    const kdy = (t) => C.suspend(t).then(() => { hraj(z, t); OfflineAudioContext.prototype.resume.call(C); }); if (!stale) kdy(0.25); else for (let t = 0.05; t < delka; t += 0.05) kdy(t);
    const buf = await C.startRendering(); out[jm] = { druh: stale ? 'stale' : druh ?? 'udalost', x: Array.from(buf.getChannelData(0), (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767)) };
  }
  return out;
}, jen);
await b.close(); srv.close();
/** Hlasitost vážená křivkou A (jak hlasité to připadá uchu), z Fourierovy transformace po oknech. */
function zmer(x) {
  const N = 4096, SR = 44100; let e = 0, vys = 0, tez = 0, vah = 0, okna = 0, spicka = 0; for (const v of x) spicka = Math.max(spicka, Math.abs(v) / 32768);
  for (let o = 0; o + N <= x.length; o += N) {
    const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = (x[o + i] / 32768) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
    for (let i = 1, j = 0; i < N; i++) { let k = N >> 1; for (; j & k; k >>= 1) j ^= k; j ^= k; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
    for (let l = 2; l <= N; l <<= 1) { const u = (-2 * Math.PI) / l; for (let i = 0; i < N; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(u * k), d = Math.sin(u * k), a = i + k, q = a + l / 2, r = re[q] * c - im[q] * d, m = re[q] * d + im[q] * c; re[q] = re[a] - r; im[q] = im[a] - m; re[a] += r; im[a] += m; } }
    okna++; for (let i = 2; i < N / 2; i++) { const f = (i * SR) / N, p = re[i] ** 2 + im[i] ** 2, f2 = f * f, A = ((12194 ** 2 * f2 * f2) / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))) * 1.26, w = p * A * A; vah += w; tez += w * f; if (f > 2000) vys += w; e += p; }
  }
  return { dB: 10 * Math.log10(vah / okna / (N * N * 0.09) + 1e-12), ostrost: vys / (vah || 1), teziste: tez / (vah || 1), spicka };
}
let dobre = true;
for (const [jm, { druh, x }] of Object.entries(vys)) {
  const m = zmer(x), ok = m.dB <= LIMITY[druh][0] && m.ostrost <= LIMITY[druh][1]; dobre &&= ok;
  console.log(`${ok ? 'ok ' : 'MOC'} ${jm.padEnd(28)} ${m.dB.toFixed(1).padStart(6)} dB(A)   ostrost ${(m.ostrost * 100).toFixed(0).padStart(3)} %   těžiště ${m.teziste.toFixed(0).padStart(5)} Hz   špička ${m.spicka.toFixed(2)}`);
  if (kam) { fs.mkdirSync(kam, { recursive: true }); const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + x.length * 2, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(88200, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(x.length * 2, 40); fs.writeFileSync(path.join(kam, jm.replace(/[^\p{L}\d]+/gu, '-') + '.wav'), Buffer.concat([h, Buffer.from(Int16Array.from(x).buffer)])); }
}
process.exit(dobre ? 0 : 1);
