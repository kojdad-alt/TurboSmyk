// Vykreslí hudbu do WAV bez přehrávání a změří ji (skrytý Chrome, nic není slyšet). Potřebuje: npm i --no-save puppeteer-core
// node nastroje/hudba.mjs <složka> [část jména nálady]   → špička, hlasitost a podíl basů, středů a výšek pro každou náladu
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const koren = path.resolve(import.meta.dirname, '..'), [kam = 'snimky', jen] = process.argv.slice(2);
const puppeteer = (await import(createRequire(process.env.PUPPETEER_OD ?? path.join(koren, 'x.js')).resolve('puppeteer-core').replace(/^/, 'file:///'))).default;
const srv = http.createServer((q, o) => { const f = path.join(koren, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (q.url === '/') { o.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html>'); return; } if (!f.startsWith(koren) || !fs.existsSync(f)) { o.writeHead(404).end(); return; } o.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(f).pipe(o); }).listen(0);
const cesta = ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((c) => fs.existsSync(c));
const b = await puppeteer.launch({ executablePath: cesta, headless: true, args: ['--mute-audio'] }), s = await b.newPage();
s.on('pageerror', (e) => console.log('CHYBA', e.message)); await s.goto(`http://localhost:${srv.address().port}/`);
fs.mkdirSync(kam, { recursive: true });
const NALADY = [['menu', 42, 0, false, false], ['start', 7, 0, false, false], ['zavod', 14, 0.15, false, false], ['zavod', 14, 1, false, false], ['zavod', 14, 1, true, false], ['zavod', 14, 1, false, true],
  ...['neon', 'slunce', 'divocina'].flatMap((s) => [[s, 14, 0.15, false, false], [s, 14, 1, false, false], [s, 14, 1, true, false]])];
for (const [id, sek, rychlost, nitro, posledni] of NALADY) {
  const jm = `${id}${rychlost ? '-' + rychlost : ''}${nitro ? '-nitro' : ''}${posledni ? '-posledni' : ''}`; if (jen && !jm.includes(jen)) continue;
  const v = await s.evaluate(async (id, sek, rychlost, nitro, posledni) => {
    const { vytvorHudbu, omezovac } = await import('/src/hudba.js'), F = 44100, ctx = new OfflineAudioContext(2, sek * F, F), h = vytvorHudbu();
    h.pripoj(ctx, omezovac(ctx)); h.hraj(id); h.nalada(rychlost, nitro); if (posledni) h.posledniKolo(); h.planuj(sek); h.hraj(id);
    const o = await ctx.startRendering(), L = o.getChannelData(0), R = o.getChannelData(1), od = F * 0.5 | 0;
    let sp = 0, e = 0, n = 0; for (let i = od; i < L.length; i++) { sp = Math.max(sp, Math.abs(L[i]), Math.abs(R[i])); e += L[i] * L[i]; n++; }
    const pasma = []; for (const [typ, a, c] of [['lowpass', 150], ['bandpass', 150, 600], ['bandpass', 600, 2500], ['bandpass', 2500, 7000], ['highpass', 7000]]) {
      const x = new OfflineAudioContext(1, L.length, F), z = x.createBufferSource(); z.buffer = o; let u = z; const pr = (t, f) => { const q = x.createBiquadFilter(); q.type = t; q.frequency.value = f; u.connect(q); u = q; };
      if (typ !== 'lowpass') { pr('highpass', a); pr('highpass', a); } if (typ !== 'highpass') { pr('lowpass', c ?? a); pr('lowpass', c ?? a); } u.connect(x.destination); z.start(); const d = (await x.startRendering()).getChannelData(0); let q = 0; for (const w of d) q += w * w; pasma.push((10 * Math.log10(q / d.length)).toFixed(1)); }
    const po = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { po[i * 2] = L[i] * 32767; po[i * 2 + 1] = R[i] * 32767; }
    let t = ''; const by = new Uint8Array(po.buffer); for (let i = 0; i < by.length; i += 32768) t += String.fromCharCode(...by.subarray(i, i + 32768));
    return { sp, rms: 10 * Math.log10(e / n), pasma, data: btoa(t) };
  }, id, sek, rychlost, nitro, posledni);
  const d = Buffer.from(v.data, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
  fs.writeFileSync(path.join(kam, jm + '.wav'), Buffer.concat([h, d]));
  console.log(`${jm.padEnd(20)} špička ${v.sp.toFixed(2)}  hlasitost ${v.rms.toFixed(1)} dB  pásma ${v.pasma.join(' / ')}`);
}
await b.close(); srv.close();
