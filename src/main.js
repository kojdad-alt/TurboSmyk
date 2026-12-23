// Spojuje jádro závodu s kreslením, zvukem a ovládáním.
import * as T from '../vendor/three.min.js';
import { vytvorTrat } from './jadro/trat.js';
import { novyZavod, krokZavodu, DT } from './jadro/zavod.js';
import { uhel, michej } from './jadro/matika.js';
import { TRATE } from './data/trate.js';
import { AUTA, auto } from './data/auta.js';
import { vytvorGaraz } from './garaz.js';
import { vytvorKasu } from './kasa.js';
import { SOUPERI } from './data/souperi.js';
import { OBTIZNOSTI } from './data/obtiznosti.js';
import { postavKrajinu } from './kresleni/krajina.js';
import { postavAuto } from './kresleni/auto3d.js';
import { postavObjekty } from './kresleni/objekty3d.js';
import { vytvorEfekty, BARVY_STUPNU } from './kresleni/efekty.js';
import { vytvorVak3d } from './kresleni/vak3d.js';
import { vytvorKameru, POHLEDY } from './kresleni/kamera.js';
import { BARVY_AUT } from './kresleni/barvy.js';
import { vytvorOvladani } from './ovladani.js';
import { vytvorZvuk } from './zvuk.js';
import { vytvorHud } from './ui/hud.js';
import { vytvorObrazovky } from './ui/obrazovky.js';
import { vytvorOdstupy } from './ui/odstupy.js';
import { vytvorUvod } from './uvod.js';
import { vytvorPocasi } from './kresleni/pocasi.js';
import { vytvorPreklad } from './kresleni/preklad.js';
import { vyberPocasi } from './jadro/pocasi.js';
import { vytvorSmyk } from './ui/smyk.js';
import { vytvorPohyb } from './ui/pohyb.js';
import { vytvorPrechod } from './ui/prechod.js';
import { vytvorRezimy } from './rezimy.js';
import { t } from './texty.js';
import { nactiNastaveni, zmen } from './nastaveni.js';
import { propojNastaveni } from './pohodli.js';
import { vytvorKvalitu } from './kresleni/kvalita.js';
import { vytvorNastaveni } from './ui/nastaveni.js';
import { vytvorVibrace } from './vibrace.js';
import { vytvorVolant } from './ui/volant.js';
import { vytvorRadu } from './ui/rada.js';
import { offline, zapniOffline } from './offline.js';
import { celaObrazovka, vytvorOtoceni } from './ui/displej.js';

const ui = document.getElementById('ui'), platno = document.getElementById('platno'), cary = document.getElementById('cary');
const uloz = (k, v) => { try { localStorage.setItem('smyk.' + k, JSON.stringify(v)); } catch { /* soukromé okno */ } };
const nacti = (k, v) => { try { return JSON.parse(localStorage.getItem('smyk.' + k)) ?? v; } catch { return v; } };
const nastaveni = nactiNastaveni({ auto: AUTA[0].id, barva: 0, obtiznost: 'lehka', trat: TRATE[0].id, pohled: 0, rezim: 'zavod' });

let r;
try { r = new T.WebGLRenderer({ canvas: platno, antialias: nastaveni.kvalita !== 'nizka', powerPreference: 'high-performance' }); } catch { ui.innerHTML = `<section class="obrazovka stred"><p>${t('bezWebgl')}</p></section>`; throw new Error('WebGL není'); }
r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.0;
const slabe = matchMedia('(pointer: coarse)').matches;

const scena = new T.Scene(), kamera = vytvorKameru(innerWidth / innerHeight), zvuk = vytvorZvuk(), efekty = vytvorEfekty(scena, slabe), vak = vytvorVak3d(scena), hud = vytvorHud(ui);
kamera.pohled = nastaveni.pohled % POHLEDY.length;
const kvalita = vytvorKvalitu({ efekty, slabe, volba: nastaveni.kvalita, minule: nastaveni.autoStupen, priZmene: () => rozmer(), priSnizeni: (i) => zmen('autoStupen', i) });
const rozmer = () => { r.setPixelRatio(kvalita.hustota); r.setSize(innerWidth, innerHeight, false); kamera.k.aspect = innerWidth / innerHeight; kamera.k.updateProjectionMatrix(); };
addEventListener('resize', rozmer); rozmer();

let stav = 'menu', trat, svet, objekty, zavod, modely = [], stare = [], ja, zbytek = 0, cas = 0, poCili = 0, ukazano = false, prulet = -1, rezim = {};
const rezimy = vytvorRezimy({ scena, hud, zvuk, nacti, uloz, postavModel: (j) => postavAuto(j.barva, j.cislo === 1 ? { ...garaz.vzhled(), ...j } : j), slavit: () => efekty.konfety(trat.bod(ja.auto.misto.s + 22)),
  nastaveni, zavodit: () => prechod(() => { akce.zavodit(); return preklad.hotovo(); }), konfety: (p) => efekty.konfety(p), podium() { stav = 'podium'; modely.forEach((m) => scena.remove(m.koren)); zvuk.ticho(); } });
const idTrati = () => rezimy.vyber(nastaveni.rezim).trat?.() ?? nastaveni.trat;

const TEST = new URLSearchParams(location.search).has('test'), uvod = vytvorUvod(ui, kamera, { nacti, uloz });
const pocasi = vytvorPocasi(scena, efekty, zvuk, slabe), preklad = vytvorPreklad(r, scena, kamera.k);
const smyk = vytvorSmyk({ hud, zvuk, nacti, uloz });
const souboje = vytvorOdstupy(hud.koren, zvuk, (id) => nacti('rekord.' + id, 0));

function pripravTrat(id) {
  if (trat?.id === id) return;
  svet?.zahod();
  trat = vytvorTrat(TRATE.find((x) => x.id === id) ?? TRATE[0]);
  svet = postavKrajinu(scena, trat); objekty = postavObjekty(svet.koren, trat); kvalita.svet(svet); hud.trat(trat); efekty.prach(svet.prostredi.prach);
}
/** @param stejne počasí minulého závodu: platí při opakování, když si hráč nechal počasí náhodné */
function rosta(jenHrac, stejne) {
  modely.forEach((m) => { scena.remove(m.koren); m.zahod(); }); rezim.konec?.(); rezim = jenHrac ? {} : rezimy.vyber(nastaveni.rezim);
  const barvy = BARVY_AUT.filter((_, i) => i !== nastaveni.barva), sem = (Math.random() * 1e6) | 0;
  const soup = jenHrac || rezim.sam ? [] : OBTIZNOSTI[nastaveni.obtiznost].map((um, i) => { const s = SOUPERI[(sem + i) % SOUPERI.length]; return { ...s, typ: auto(s.typ), um, barva: barvy[i % barvy.length] }; });
  const jezdci = [...(!jenHrac && rezim.souperi?.(soup) || soup), { ...garaz.vzhled(), jmeno: t('ty'), hrac: true, typ: auto(nastaveni.auto) }];
  zavod = novyZavod({ trat, kol: trat.def.kol ?? 3, jezdci, seminko: sem, rozjezd: rezim.rozjezd, pocasi: vyberPocasi((nastaveni.pocasi === 'nahodne' && stejne) || nastaveni.pocasi, trat.def.prsi && !jenHrac && !rezim.sam, sem) });
  pocasi.nastav(svet, zavod.pocasi === 'dest');
  ja = zavod.jezdci.at(-1); rezim.start?.(zavod, ja, trat); kasa.start();
  modely = zavod.jezdci.map((j, i) => { const m = postavAuto(j.barva, { ...j, typ: j.typ.id, cislo: j.hrac ? 1 : (j.cislo ?? i) + 2 }); scena.add(m.koren); return m; });
  kvalita.auta(modely);
  stare = zavod.jezdci.map((j) => ({ ...j.auto })); zbytek = 0; poCili = 0; ukazano = false; kamera.reset();
}

/** Auto na startu vybrané trati: pozadí menu. */
function naStart() { pripravTrat(idTrati()); rosta(true); const v = trat.bod(4); Object.assign(ja.auto, { x: v.x, y: v.y, z: v.z, smer: v.smer }); stare = zavod.jezdci.map((j) => ({ ...j.auto })); prulet = -1; }

const akce = {
  zavodit(_, __, pocasiZnovu) { zvuk.start(); pripravTrat(idTrati()); rosta(false, pocasiZnovu); stav = 'zavod'; obr.zavri(); hud.ukaz(true, ovl.dotykovy); if (ovl.dotykovy) volant.povol(); otoceni.hlidej(true); if (!TEST) uvod.spust(zavod, trat); },
  menu() { naStart(); stav = 'menu'; otoceni.hlidej(false); hud.ukaz(false); zvuk.ticho(); ukazMenu(); },
  trat(id) { if (id === nastaveni.trat) return; nastaveni.trat = id; uloz('nastaveni', nastaveni); obr.oznac('trat', id); vymenTrat(); },
  rezim(h) { nastaveni.rezim = h; uloz('nastaveni', nastaveni); ukazMenu(['rezim', h]); if (idTrati() !== trat.id) vymenTrat(); },
  vRezimu(h) { const o = rezimy.vyber(nastaveni.rezim).akce?.(h); if (o === 'menu') { ukazMenu(['vRezimu', h]); if (idTrati() !== trat.id) vymenTrat(); } else if (o) obr.vlastni(o); },
  znovu() { if (stav === 'menu' || stav === 'garaz' || nast.otevrene || (rezim.jednou && zavod.stav === 'cil')) return; akce.zavodit('', null, zavod.pocasi); uvod.konec(); },
  dalsiTrat() { nastaveni.trat = TRATE[(TRATE.findIndex((x) => x.id === trat.id) + 1) % TRATE.length].id; uloz('nastaveni', nastaveni); prechod(() => { akce.zavodit(); return preklad.hotovo(); }); },
  pokracovat() { stav = 'zavod'; obr.zavri(); },
  pauza() { if (pohyb.zpet()) return; if (stav === 'zavod' && zavod.stav !== 'cil') { stav = 'pauza'; zvuk.ticho(); obr.pauza(); } else if (stav === 'pauza') akce.pokracovat(); },
  auto(h) { garaz.dalsi(+h); naStart(); modely.at(-1).skok(); obr.auto(nastaveni.auto); },
  garaz() { prechod(() => { stav = 'garaz'; garaz.otevri(); }); },
  obtiznost(h) { nastaveni.obtiznost = h; uloz('nastaveni', nastaveni); obr.oznac('obtiznost', h); },
  kamera() { if (stav !== 'zavod') return; kamera.pohled = (kamera.pohled + 1) % POHLEDY.length; nastaveni.pohled = kamera.pohled; uloz('nastaveni', nastaveni); kamera.reset(); },
  zvuk() { zvuk.prepni(); nast.obnov(); },
  cela() { celaObrazovka(); },
  nastaveni() { nast.otevri(() => (stav === 'menu' ? ukazMenu() : obr.pauza())); },
  potvrd() { if (obr.otevrena && document.activeElement?.closest?.('.obrazovka') == null) pohyb.hlavni(); },
  odpocet: () => zavod.stav === 'odpocet',
  jede: () => stav === 'zavod' && !obr.otevrena,
  vNabidce: () => obr.otevrena, posun: (dx, dy) => pohyb.posun(dx, dy), stisk: () => pohyb.stisk(), start: () => pohyb.hlavni(),
};
const pohyb = vytvorPohyb(ui), prechod = vytvorPrechod(ui);
/** V menu se mění trať: přes obraz přejede pruh a auto se pak objeví na novém startu. */
function vymenTrat() { prechod(() => { if (stav !== 'menu') return; naStart(); prulet = 40; obr.panel(rezimy.menu(nastaveni.rezim, trat).panel); return preklad.hotovo(); }); }
function ukazMenu(zaostri) { obr.menu(nastaveni, ovl.dotykovy, rezimy.menu(nastaveni.rezim, trat), zaostri); kasa.doMenu(ui); }
const obr = vytvorObrazovky(ui, akce, zvuk), ovl = vytvorOvladani(akce), vibrace = vytvorVibrace(ovl), volant = vytvorVolant(hud.dotyk, { bezCidla: () => { hud.hlaska(t('bezNaklonu')); nast.obnov(); } });
const nast = vytvorNastaveni(ui, { zvuk, kvalita, vibrace, volant, dotykovy: ovl.dotykovy, offline }); offline.priZmene(() => nast.obnov());
propojNastaveni({ kamera, zvuk, kvalita });
const otoceni = vytvorOtoceni(ui, { dotykovy: ovl.dotykovy, poNavratu: () => { if (stav === 'zavod' && zavod.stav === 'jede') akce.pauza(); } });
document.addEventListener('fullscreenchange', () => nast.obnov());
const kasa = vytvorKasu({ nacti, uloz, zvuk, vybrane: nacti('nastaveni', {}).auto }), garaz = vytvorGaraz({ r, nastaveni, uloz, zvuk, obr, kasa }); Object.assign(akce, garaz.akce);
const zpetDoMenu = akce.menu; akce.menu = () => (stav === 'garaz' ? prechod(() => { garaz.zavri(); zpetDoMenu(); }) : zpetDoMenu());
const rada = vytvorRadu(hud.koren, { ovl, nacti, uloz });
ovl.pripojDotyk(hud.dotyk); ovl.pripojVolant(volant.zatac); hud.tlacitkoPauzy.addEventListener('click', akce.pauza);
document.addEventListener('visibilitychange', () => { if (document.hidden && stav === 'zavod' && zavod.stav === 'jede') akce.pauza(); });

function udalosti() {
  for (const u of zavod.udalosti) {
    if (u.jezdec === ja && rezim.udalost?.(u)) continue;
    if (u.typ === 'smyk' && u.jezdec === ja) smyk.udalost(u);
    if (u.typ === 'odpocet') { hud.cislo(u.cislo); zvuk.odpocet(); }
    if (u.typ === 'start') { hud.cislo(t('jed')); zvuk.zelena(); vibrace.udalost(u); }
    if (u.typ === 'raketa') { rada.povedloSe(); hud.hlaska(t('raketa'), 'var(--zluta)', 0.75); kamera.kopnout(1); }
    if (u.typ === 'kolo' && u.jezdec === ja && !ja.cil) { if (u.posledni) { hud.hlaska(t('posledniKolo'), 'var(--zluta)'); zvuk.posledni(); } else { if (u.nejlepsi) hud.hlaska(t('noveNej'), 'var(--zluta)'); zvuk.kolo(); } }
    if (u.typ === 'cil' && u.jezdec === ja) { zvuk.cil(ja.poradi === 1); efekty.konfety(trat.bod(3)); hud.hlaska(ja.poradi === 1 ? t('vyhra') : t('misto').replace('{}', ja.poradi), 'var(--zluta)'); }
  }
  zavod.jezdci.forEach((j, i) => {
    for (const u of j.auto.udalosti) {
      const muj = j === ja, blizko = Math.hypot(j.auto.x - ja.auto.x, j.auto.z - ja.auto.z) < 70;
      if (u.typ === 'drift') modely[i].skok();
      if (u.typ === 'turbo' && blizko) efekty.vybuch(j.auto, BARVY_STUPNU[u.stupen] ?? 0xffffff);
      if ((u.typ === 'naraz' || u.typ === 'tuk') && blizko) efekty.naraz(j.auto, u.sila);
      if (u.typ === 'dopad' && blizko) efekty.dopad(j.auto);
      if (u.typ === 'nitro' && blizko) efekty.sebrano(u.objekt);
      if (!muj) continue;
      vibrace.udalost(u);
      if (u.typ === 'stupen') { zvuk.stupen(u.stupen); if (u.stupen === 3) hud.stupen(3); }
      if (u.typ === 'turbo') { zvuk.turbo(u.stupen); kamera.kopnout(0.45 + 0.25 * u.stupen); if (u.stupen === 2 && u.zdroj === 'drift') hud.stupen(2); }
      if (u.typ === 'nitro') { zvuk.nitro(); hud.nitro(); }
      if (u.typ === 'vak') { zvuk.vak(); hud.hlaska(t('vak'), 'var(--vzduch)'); kamera.kopnout(0.6); }
      if (u.typ === 'naraz' || u.typ === 'tuk') { zvuk.naraz(u.sila); kamera.strcit(Math.min(0.8, u.sila / 26)); }
      if (u.typ === 'dopad') { zvuk.dopad(); kamera.strcit(0.4); }
    }
  });
}

let vstup = {};
function krok(dt) {
  if (otoceni.ceka) dt = 0;   // telefon na výšku: svět počká, než ho hráč otočí
  if (preklad.bezi) dt = 0;   // trať se chystá za pruhem, svět na ni počká
  cas += dt;
  if (obr.otevrena) ovl.nabidka(dt);
  if (stav === 'garaz') { zvuk.hudba.podleHry('menu', zavod, ja, ukazano); garaz.krok(dt); return; }
  if (stav === 'zavod' && !uvod.bezi) {
    vstup = ovl.cti(); zbytek = Math.min(zbytek + dt, 0.1);
    while (zbytek >= DT) { stare = zavod.jezdci.map((j) => ({ x: j.auto.x, y: j.auto.y, z: j.auto.z, smer: j.auto.smer, pohyb: j.auto.pohyb })); krokZavodu(zavod, vstup); rezim.krokJadra?.(); kasa.krok(ja); udalosti(); zbytek -= DT; }
    if (zavod.stav === 'cil') { poCili += dt; if (poCili > 2.6 && !ukazano) { ukazano = true; const z = zavod; if (TEST) dokonci(); else prechod(() => { if (z === zavod && stav === 'zavod') dokonci(); }); } }
  }
  const p = stav === 'zavod' ? zbytek / DT : 1;
  const videt = zavod.jezdci.map((j, i) => { const a = j.auto, s = stare[i], v = Object.create(a); v.x = michej(s.x, a.x, p); v.y = michej(s.y, a.y, p); v.z = michej(s.z, a.z, p); v.smer = uhel(s.smer + uhel(a.smer - s.smer) * p); v.pohyb = uhel(s.pohyb + uhel(a.pohyb - s.pohyb) * p); return v; });
  const hraje = stav === 'zavod' || stav === 'menu', vja = videt.at(-1), ddt = stav === 'pauza' ? 0 : dt;
  if (hraje) zavod.jezdci.forEach((j, i) => { modely[i].krok(videt[i], j.hrac && !j.cil ? vstup.brzda > 0 : j.auto.rychlost < 30 && zavod.stav !== 'odpocet', ddt, cas); if (stav === 'zavod') efekty.auto(j, ddt, Math.hypot(j.auto.x - ja.auto.x, j.auto.z - ja.auto.z) < 80); });
  efekty.krok(ddt);
  const oko = rezim.oko?.(kamera.k, cas);
  if (oko || (uvod.bezi && uvod.krok(dt))) { /* stupně vítězů nebo úvod: kameru vede režim */ }
  else if (stav === 'menu' && prulet >= 0) { kamera.prulet(trat, prulet); const konec = trat.delka - 60, pred = prulet; prulet += ddt * 42; if (pred <= konec && prulet > konec) prechod(() => { prulet = -1; }); }
  else if (stav === 'menu') kamera.oblet(vja, cas * 0.28 + 2.4, innerWidth > innerHeight ? 7.6 : 9.5);
  else if (zavod.stav === 'cil' && poCili > 1.2) kamera.oblet(vja, cas * 0.5, 8.4, 2.8);
  else kamera.krok(vja, ddt, cas, ovl.zpet());
  if (stav === 'menu') posunMenu();
  modely.at(-1).koren.visible = !(stav === 'zavod' && !uvod.bezi && POHLEDY[kamera.pohled].dal < 0 && poCili < 1.2);
  rezim.kresli?.(vja, kamera.k.position, dt, stav === 'zavod'); svet.krok(cas, oko ?? (uvod.bezi ? uvod.stred : vja), kamera.k, oko ? [] : videt); objekty.krok(zavod.objekty, cas, ddt); objekty.ukaz(!ukazano && stav !== 'podium');
  if (stav === 'zavod' && !ukazano) { if (!uvod.bezi) rada.krok(zavod, ja, dt); hud.krok(zavod, ja); zvuk.motor(ja.auto, vstup.plyn || 0); }
  if (stav === 'zavod') souboje.krok(zavod, ja);
  pocasi.krok(cas, ddt, trat, oko ?? (uvod.bezi ? uvod.stred : vja), kamera.k, videt, stav === 'zavod' && !uvod.bezi);
  if (stav === 'zavod') smyk.krok(zavod, ja, dt);
  vak.krok(vja, ddt, stav === 'zavod' && !ja.cil, kamera.klid);
  zvuk.hudba.podleHry(stav, zavod, ja, ukazano);
  // čáry prohlížeč kreslí, až když jsou vidět, a napoprvé se přitom obraz na 0,2 s zasekne; při odpočtu to nevadí, v první zatáčce ano
  const nejmin = zavod.stav === 'odpocet' ? 0.01 : 0;
  cary.style.setProperty('--rych', stav === 'zavod' && !ukazano ? Math.max(nejmin, (ja.auto.rychlost - 52) / 34 * (ja.auto.nitroJede || ja.auto.turbo > 0 || ja.auto.vakTah > 0 ? 1 : 0.45)).toFixed(2) : 0);
  if (!preklad.bezi) r.render(scena, kamera.k);
}
/** V menu posune obraz tak, aby auto nebylo schované za textem. */
function posunMenu() { const w = innerWidth, h = innerHeight; if (w > h) kamera.k.setViewOffset(w, h, -w * 0.2, h * 0.09, w, h); else kamera.k.setViewOffset(w, h, 0, h * 0.21, w, h); }
const puvodniKrok = kamera.krok.bind(kamera); kamera.krok = (...a) => { kamera.k.clearViewOffset(); puvodniKrok(...a); };

function dokonci() {
  const klic = 'rekord.' + trat.id, stary = nacti(klic, 0), novy = Number.isFinite(ja.nejKolo) && (!stary || ja.nejKolo < stary);
  if (novy) uloz(klic, ja.nejKolo);
  zvuk.ticho(); kamera.k.clearViewOffset(); hud.ukaz(false);
  obr.vlastni(rezim.vysledky(novy));
  obr.pridej(smyk.vysledek(ja, trat.id));
  kasa.vyplat({ koren: ui, ja, trat, obtiznost: nastaveni.obtiznost, sam: rezim.sam, rekord: novy && !!stary, navic: rezim.odmena?.(), rozjete: rezim.jednou });
}

// Když počítač nestíhá, ubere kvalita (viz kvalita.js), nikdy ne rychlost hry.
let minule = performance.now();
function smycka(ted) {
  requestAnimationFrame(smycka);
  const dt = (ted - minule) / 1000; minule = ted;
  kvalita.snimek(dt); krok(Math.min(0.1, dt));
}
akce.menu(); document.getElementById('nacitani')?.remove();
if (TEST) window.__smyk = { krok, akce, ovl, volant, uvod, nastaveni, get stav() { return stav; }, get zavod() { return zavod; }, get ja() { return ja; }, kamera, r, scena, kvalita, nast, get trat() { return trat; } };
else {
  // nabídka je vidět hned a trať za ní se objeví, až bude nachystaná; po prvním snímku, aby překlad nezdržel ani ji
  document.body.classList.add('chystaSe');
  requestAnimationFrame(() => setTimeout(() => preklad.hotovo().then(() => { requestAnimationFrame(smycka); document.body.classList.remove('chystaSe'); zapniOffline(); })));
}
