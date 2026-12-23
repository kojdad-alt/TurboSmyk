// Snímky hry ve skrytém Chromu (nic se neotevře). Potřebuje: npm i --no-save puppeteer-core
// node nastroje/snimky.mjs <složka> [šířka] [výška] [--dotaz=...] [--nastaveni={...}] [--jen=menu,drift]
//   → menu a několik okamžiků závodu, vypíše chyby z konzole. Celý závod trvá pár sekund, mezi snímky se nekreslí.
//   --dotaz      přidá se do adresy (např. --dotaz=jazyk=en)
//   --mista      místo celého závodu vyfotí jízdu kolem zadaných metrů trati (např. --mista=120,480,900), hodí se na ladění tratí
//   --vykon      místo snímků projede kolo na každé trati (za sucha a kde prší i v dešti) a hlídá limity z AGENTS.md
//   --nastaveni  JSON, který se před startem uloží jako nastavení hráče (např. --nastaveni='{"trat":"slunecna","barva":2}')
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const koren = path.resolve(import.meta.dirname, '..'), volby = Object.fromEntries(process.argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split(/=(.*)/s))), [kam = 'snimky', w = 1280, h = 720] = process.argv.slice(2).filter((a) => !a.startsWith('--')), JEN = volby.jen?.split(',');
const puppeteer = (await import(createRequire(process.env.PUPPETEER_OD ?? path.join(koren, 'x.js')).resolve('puppeteer-core').replace(/^/, 'file:///'))).default;
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, o) => { const f = path.join(koren, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(koren) || !fs.existsSync(f)) { o.writeHead(404).end(); return; } o.writeHead(200, { 'content-type': TYP[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(o); }).listen(0);
const cesta = ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((c) => fs.existsSync(c));
const b = await puppeteer.launch({ executablePath: cesta, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', `--window-size=${w},${h}`] });
const s = await b.newPage(); await s.setViewport({ width: +w, height: +h, deviceScaleFactor: 1, hasTouch: +w < +h || +h < 500, isMobile: +w < +h || +h < 500 });
const chyby = []; s.on('pageerror', (e) => chyby.push('CHYBA ' + e.message + '\n' + (e.stack ?? '').split('\n').slice(0, 4).join('\n'))); s.on('console', (m) => { if (['error', 'warn'].includes(m.type())) chyby.push(m.type() + ' ' + m.text()); }); s.on('response', (o) => { if (o.status() >= 400) chyby.push(o.status() + ' ' + o.url()); }); s.on('requestfailed', (q) => chyby.push('nenačteno ' + q.url()));
if (volby.nastaveni) await s.evaluateOnNewDocument((n) => localStorage.setItem('smyk.nastaveni', n), volby.nastaveni);
await s.goto(`http://localhost:${srv.address().port}/?test&jazyk=cs&${volby.dotaz ?? ''}`, { waitUntil: 'load' });
await s.waitForFunction('window.__smyk', { timeout: 20000 }).catch(() => {});
fs.mkdirSync(kam, { recursive: true });
const foto = (n) => (JEN && !JEN.includes(n.split('-')[1]) ? null : s.screenshot({ path: path.join(kam, n + '.jpg'), type: 'jpeg', quality: 88 }));
/** Odehraje n sekund; hráče řídí stejný řidič jako soupeře. */
const hraj = (sek, vstup) => s.evaluate(async (sek, vstup) => {
  const H = window.__smyk, { novySouper, ridSoupere } = await import('/src/jadro/souper.js'); H.rid ??= novySouper(0.9, 3);
  H.ovl.cti = () => vstup ?? (H.zavod.stav === 'odpocet' ? { plyn: H.zavod.odpocet < 1.1 ? 1 : 0, brzda: 0, zatac: 0, drift: false, nitro: false } : ridSoupere(H.rid, H.ja.auto, H.trat, H.zavod.cas, 1, { objekty: H.zavod.objekty, auta: H.zavod.jezdci.map((j) => j.auto) }));
  const kresli = H.r.render, n = Math.max(1, Math.round(sek * 60)); H.r.render = () => {};
  // hlášky v HUD musí běžet podle času hry, jinak by se na snímcích překrývalo, co se ve hře nikdy nepotká
  const hlasky = (s) => { for (const a of document.querySelector('.hud').getAnimations({ subtree: true })) { a.pause(); a.currentTime += s * 1000; if (a.currentTime >= a.effect.getComputedTiming().endTime) a.finish(); } };
  for (let i = 1; i < n; i++) { H.krok(1 / 60); if (i % 6 === 0) hlasky(0.1); }
  H.r.render = kresli; H.krok(1 / 60); hlasky((n - Math.floor((n - 1) / 6) * 6) / 60);
}, sek, vstup);
if ('vykon' in volby) {
  const { TRATE } = await import('../src/data/trate.js'); let dobre = true;
  for (const d of TRATE) for (const pocasi of d.prsi ? ['sucho', 'dest'] : ['sucho']) {
    const v = await s.evaluate((trat, pocasi) => { const H = window.__smyk; Object.assign(H.nastaveni, { trat, pocasi }); H.rid = null; const od = performance.now(); H.akce.zavodit(); H.krok(1 / 60); H.r.getContext().finish(); return { priprava: Math.round(performance.now() - od), volani: 0, troj: 0 }; }, d.id, pocasi);
    for (let i = 0; i < 400 && await s.evaluate(() => window.__smyk.ja.nejDal < 2); i++) { await hraj(0.2); const x = await s.evaluate(() => window.__smyk.r.info.render); v.volani = Math.max(v.volani, x.calls); v.troj = Math.max(v.troj, x.triangles); }
    const ok = v.volani <= 200 && v.troj <= 250000; dobre &&= ok; console.log(`${ok ? 'ok ' : 'MOC'} ${d.id.padEnd(9)} ${pocasi.padEnd(5)} ${v.volani} volání, ${v.troj} trojúhelníků, příprava ${v.priprava} ms`);
  }
  console.log(chyby.length ? chyby.join('\n') : 'konzole bez chyb'); await b.close(); srv.close(); process.exit(dobre && !chyby.length ? 0 : 1);
}
/** Hraje po kouskách, dokud se ve hře neobjeví prvek, a počká na konec jeho náběhu. */
const doPrvku = async (vyber, nejdyl) => { for (let i = 0; i < nejdyl * 5; i++) { if (await s.evaluate((v) => !!document.querySelector(v), vyber)) { await hraj(0.42); return; } await hraj(0.2); } };
await s.evaluate(() => { for (let i = 0; i < 40; i++) window.__smyk.krok(1 / 60); }); await foto('1-menu');
await s.evaluate(() => { const H = window.__smyk; H.akce.nastaveni(); document.querySelector('[data-stranka=obraz]').click(); H.krok(1 / 60); }); await foto('1-nastaveni'); await s.evaluate(() => window.__smyk.nast.zavri());
if (!JEN || JEN.includes('garaz')) { await s.evaluate(() => window.__smyk.akce.garaz()); await s.waitForFunction(() => window.__smyk.stav === 'garaz' && document.querySelector('.prechod').className === 'prechod'); await s.evaluate(() => { for (let i = 0; i < 50; i++) window.__smyk.krok(1 / 60); }); await foto('15-garaz');
  for (const x of await s.evaluate(() => [...document.querySelectorAll('.garaz > :not(.gDole) button')].filter((e) => { const r = e.getBoundingClientRect(); return !e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height * 0.75)); }).map((e) => `${e.dataset.akce} ${e.dataset.hodnota}`))) chyby.push('zakryté tlačítko v garáži ' + x);
  await s.evaluate(() => window.__smyk.akce.menu()); await s.waitForFunction(() => window.__smyk.stav === 'menu'); }
await s.evaluate(() => window.__smyk.akce.zavodit());
if (JEN?.includes('uvod')) { await s.evaluate(() => window.__smyk.uvod.spust(window.__smyk.zavod, window.__smyk.trat)); let od = 0; for (const [i, c] of [0.7, 1.9, 2.7, 4, 4.6, 6.4].entries()) { await s.evaluate((n) => { for (let k = 0; k < n; k++) window.__smyk.krok(1 / 60); }, Math.round((c - od) * 60)); od = c; if (!i) await new Promise((r) => setTimeout(r, 900)); await foto(`2${i}-uvod`); } await s.evaluate(() => window.__smyk.uvod.konec()); }
await hraj(1.4); await foto('2-start');
if (volby.mista) for (const m of volby.mista.split(',')) {
  await s.evaluate((m) => { const { ja, trat } = window.__smyk, b = trat.bod(m - 32); Object.assign(ja.auto, { x: b.x, y: b.y, z: b.z, vy: 0, smer: b.smer, pohyb: b.smer, rychlost: 40, drift: 0, misto: trat.najdi(b.x, b.z, Math.round((((m - 32) + trat.delka) % trat.delka) / trat.krok)) }); }, +m);
  await hraj(0.75); await s.screenshot({ path: path.join(kam, `misto-${m}.jpg`), type: 'jpeg', quality: 88 }); console.log(m, JSON.stringify(await s.evaluate(() => window.__smyk.r.info.render)));
}
if (volby.mista) { console.log(chyby.length ? chyby.join('\n') : 'konzole bez chyb'); await b.close(); srv.close(); process.exit(); }
await hraj(4.5); await foto('3-rovinka');
// na dotyku nesmí tlačítka nic zakrývat, ani neviditelného
for (const x of await s.evaluate(() => [...document.querySelectorAll('.dotyk:not([hidden]) button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && !e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).map((e) => e.dataset.dotyk))) chyby.push('zakryté dotykové tlačítko ' + x);
if (JEN?.includes('predjeti')) { await doPrvku('.predjeti.ukaz', 40); await foto('35-predjeti'); }
for (let i = 0, n = 4; i < 900 && n < 8; i++) { await hraj(1 / 20); if (await s.evaluate((n) => { const a = window.__smyk.ja.auto; return [a.drift && a.stupen >= 1, a.nitroJede && a.rychlost > 60, a.drift && a.stupen >= 2, a.turbo > 0.5 && a.turboSila >= 1][n - 4]; }, n)) { await foto(`${n}-` + ['drift', 'nitro', 'superdrift', 'turbo'][n - 4]); n++; await hraj(1.2); } }
await hraj(5); await foto('8-jizda');
if (!JEN || JEN.includes('mezicas')) { await doPrvku('.mezicas.ukaz', 40); await foto('84-mezicas'); }
for (let i = 0; i < 40 && await s.evaluate(() => window.__smyk.ja.nejDal < 2); i++) await hraj(1); await hraj(4); await foto('85-kolo2');
await s.evaluate(() => { window.__smyk.akce.pauza(); window.__smyk.krok(1 / 60); }); await foto('9-pauza'); await s.evaluate(() => window.__smyk.akce.pokracovat());
for (let i = 0; i < 40 && await s.evaluate(() => window.__smyk.zavod.stav !== 'cil'); i++) await hraj(5);
await hraj(4); await new Promise((r) => setTimeout(r, 1100)); await foto('10-vysledky');
if (await s.$('.hlavni[data-akce="vRezimu"]')) { await s.click('.hlavni'); await new Promise((r) => setTimeout(r, 1100)); await foto('11-poradi'); }
const info = await s.evaluate(() => { const H = window.__smyk; return { poradi: H.ja.poradi, cas: H.ja.cil, nejKolo: H.ja.nejKolo, kresleni: H.r.info.render.calls, trojuhelniku: H.r.info.render.triangles }; });
console.log(JSON.stringify(info)); console.log(chyby.length ? chyby.join('\n') : 'konzole bez chyb');
await b.close(); srv.close();
