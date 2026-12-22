// Vykreslí PNG ikony z ikony/ikona.svg ve skrytém Chromu. Pustit po změně ikony: node nastroje/ikony.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const koren = path.resolve(import.meta.dirname, '..'), puppeteer = (await import('file:///' + createRequire(process.env.PUPPETEER_OD ?? path.join(koren, 'x.js')).resolve('puppeteer-core'))).default;
const cesta = ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((c) => fs.existsSync(c));
const svg = fs.readFileSync(path.join(koren, 'ikony/ikona.svg'), 'utf8'), b = await puppeteer.launch({ executablePath: cesta, headless: true });
const s = await b.newPage();
// oblé rohy pro počítač; telefon si ikonu ořízne sám, proto „plna“ sahá až do krajů
for (const [jmeno, vel, roh] of [['ikona-192', 192, 0.2], ['ikona-512', 512, 0.2], ['ikona-plna-512', 512, 0], ['ikona-apple-180', 180, 0]]) {
  await s.setViewport({ width: vel, height: vel });
  await s.setContent(`<style>*{margin:0}svg{display:block;width:${vel}px;height:${vel}px;border-radius:${vel * roh}px}</style>${svg}`);
  await s.screenshot({ path: path.join(koren, 'ikony', jmeno + '.png'), omitBackground: true });
}
await b.close();
