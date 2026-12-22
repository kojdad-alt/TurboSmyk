// Hra bez internetu. Pravidlo: když je síť, hraje se VŽDY to nejnovější ze sítě. Zásoba v telefonu nastoupí, jen když síť
// chybí nebo se vleče, proto se nikdo nemůže zaseknout na staré verzi. Žádné číslo verze ani seznam souborů se neudržuje:
// stránka po úspěšném startu pošle, co opravdu načetla (src/offline.js), a uloží se to celé naráz, nebo vůbec.
const PREDPONA = 'smyk-hra-', ZNACKA = './__hotovo', POMALA_STRANKA = 4000, POMALY_SOUBOR = 8000;
/** Okna, která už jednou dostala stránku ze zásoby. Zbytek souborů musí dostat taky odtud, verze se nesmí míchat. */
const zeZasoby = new Set();
let fronta = Promise.resolve();

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/** Nejnovější úplná zásoba; rozdělaná nemá značku. */
async function zasoba() {
  for (const k of (await caches.keys()).filter((x) => x.startsWith(PREDPONA)).sort().reverse()) { const c = await caches.open(k); if (await c.match(ZNACKA)) return c; }
  return null;
}
const zeZasobyVem = async (q, stranka) => (await zasoba())?.match(stranka ? './' : q, { ignoreSearch: true });
/** Hosting posílá „deset minut se neptej“ a prohlížeč by pak vzal soubor z paměti, aniž by se sem dostal. Přepíše se to na „vždycky se zeptej“. */
function ptejSe(o) {
  if (!o.ok || o.type !== 'basic') return o;
  const h = new Headers(o.headers); h.set('cache-control', 'no-cache');
  return new Response(o.body, { status: o.status, statusText: o.statusText, headers: h });
}
const nejdyl = (slib, ms) => new Promise((ok, ne) => { const h = setTimeout(() => ne(new Error('pomalé')), ms); slib.then((v) => { clearTimeout(h); ok(v); }, (c) => { clearTimeout(h); ne(c); }); });

async function odpovez(e) {
  const q = e.request, stranka = q.mode === 'navigate', okno = stranka ? e.resultingClientId : e.clientId;
  if (!stranka && zeZasoby.has(okno)) { const o = await zeZasobyVem(q); if (o) return ptejSe(o); }
  // no-cache = zeptat se serveru, jestli se soubor nezměnil; jinak by se po vydání míchaly nové soubory s deset minut starými
  const stopka = new AbortController(), jak = { cache: 'no-cache', signal: stopka.signal }, sit = fetch(stranka ? new Request(q.url, { ...jak, redirect: 'manual' }) : new Request(q, jak));
  try {
    const o = await nejdyl(sit, stranka ? POMALA_STRANKA : POMALY_SOUBOR);
    if (o.status >= 400) throw new Error('chyba serveru');
    return ptejSe(o);
  } catch {
    const o = await zeZasobyVem(q, stranka);
    if (o) { stopka.abort(); if (stranka) zeZasoby.add(okno); return ptejSe(o); }   // visící spojení by zdržovalo příští načtení
    return sit;
  }
}
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(odpovez(e)); });

async function uloz(soubory) {
  // force-cache: přesně ty bajty, se kterými se hra právě rozběhla, ne to, co mezitím někdo vydal
  const odpovedi = await Promise.all(soubory.map(async (u) => { const o = await fetch(u, { cache: 'force-cache' }); if (!o.ok) throw new Error(`${o.status} ${u}`); return [u, o]; }));
  const podpis = JSON.stringify(odpovedi.map(([u, o]) => [u, o.headers.get('etag') ?? o.headers.get('last-modified') ?? o.headers.get('content-length')]).sort());
  if (await (await zeZasobyVem(ZNACKA))?.text() === podpis) return;
  const jmeno = PREDPONA + Date.now(), c = await caches.open(jmeno);
  await Promise.all(odpovedi.map(([u, o]) => c.put(u, o)));
  await c.put(ZNACKA, new Response(podpis));
  for (const k of await caches.keys()) if (k.startsWith(PREDPONA) && k !== jmeno) await caches.delete(k);
}
self.addEventListener('message', (e) => {
  if (e.data?.typ !== 'uloz') return;
  if (zeZasoby.has(e.source?.id)) { e.ports[0]?.postMessage(true); return; }   // hraje se ze zásoby, není co ukládat
  fronta = fronta.then(() => uloz(e.data.soubory)).then(() => e.ports[0]?.postMessage(true), () => e.ports[0]?.postMessage(false));
  e.waitUntil(fronta);
});
