// Hudba hraná syntetizérem za běhu (WebAudio). Noty jsou v src/data/skladby.js, tady jsou nástroje, mix a plánování.
// Nástroje hrají do vrstev; hra vrstvám mění hlasitost podle rychlosti, nitra a posledního kola.
import { SKLADBY, RYTMY } from './data/skladby.js';
import { rozepis, polozAkord, podMelodii, frekvence, nota, TAKT } from './jadro/noty.js';
import { hladce } from './jadro/matika.js';

/** Jak daleko dopředu se noty plánují; musí přežít zadrhnutí při stavbě trati. */
const DOPREDU = 0.45;
/** Kterým nástrojem se hraje melodie a rytmický doprovod; skladba si vybírá v `nastroje`. Plochy = jen držený akord. */
const NASTROJE = { vedeni: { pila: 'vedeni', pistala: 'pistala', drnkacka: 'drnkacka' }, doprovod: { kytara: 'kytara', brnkani: 'brnkani', plochy: null } };
const VRSTVY = { bici: 1, cinely: 1, basa: 1, akordy: 0.2, arp: 0, melodie: 1, druhy: 0 };

/** Omezovač na konci: kompresor srazí špičky a křivka zaručí, že výstup nikdy nepřekročí 1. */
export function omezovac(ctx) {
  const k = ctx.createDynamicsCompressor(), s = ctx.createWaveShaper(), n = 1024, c = new Float32Array(n * 2 + 1);
  k.threshold.value = -9; k.knee.value = 6; k.ratio.value = 14; k.attack.value = 0.003; k.release.value = 0.16;
  for (let i = -n; i <= n; i++) { const x = Math.abs(i / n), y = x < 0.7 ? x : 0.7 + 0.27 * Math.tanh((x - 0.7) / 0.27); c[i + n] = Math.sign(i) * y; }
  s.curve = c; k.connect(s).connect(ctx.destination);
  return k;
}

export function vytvorHudbu() {
  let ctx = null, vystup, dolni, sum, beh = null, chce = null, hlas = 1, ztlum = false, tise = false, hodiny = 0;
  const nal = { rychlost: 0, nitro: false, posledni: false };
  const na = (p, v, t = 0.1) => p.setTargetAtTime(v, ctx.currentTime, t);
  const hlasitost = () => { if (ctx) { na(vystup.gain, ztlum ? 0 : 0.35 * hlas * (tise ? 0.5 : 1), 0.08); na(dolni.frequency, tise ? 620 : 19000, 0.12); } };

  function pripoj(c, cil) {
    ctx = c; vystup = ctx.createGain(); dolni = ctx.createBiquadFilter(); dolni.type = 'lowpass'; dolni.frequency.value = 19000; dolni.Q.value = 0.3; vystup.gain.value = 0;
    dolni.connect(vystup).connect(cil);
    sum = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = sum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hlasitost();
    if (chce) { const id = chce; chce = null; hraj(id); }
  }

  // ---------- nástroje: každá nota je pár uzlů, které se po doznění samy uvolní
  function obalka(g, t, nabeh, vrchol, drzi, konec) {
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vrchol, t + nabeh);
    g.gain.setTargetAtTime(vrchol * drzi, t + nabeh, 0.09); g.gain.setTargetAtTime(0.0001, konec, 0.035);
  }
  function osc(typ, f, t, konec, cil, ladeni = 0) { const o = ctx.createOscillator(); o.type = typ; o.frequency.value = f; o.detune.value = ladeni; o.connect(cil); o.start(t); o.stop(konec); return o; }
  function sumeni(t, delka, typ, fr, hl, cil, q = 0.7) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = sum; s.loop = true; f.type = typ; f.frequency.value = fr; f.Q.value = q;
    g.gain.setValueAtTime(hl, t); g.gain.exponentialRampToValueAtTime(0.0008, t + delka); s.connect(f).connect(g).connect(cil); s.start(t, Math.random() * 0.9); s.stop(t + delka + 0.02);
    return f;
  }
  /** Vibrato, které se u dlouhého tónu rozhoupe až po chvíli. */
  function chveni(o, t, konec, centu = 14) { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = 5.6; g.gain.setValueAtTime(0, t + 0.2); g.gain.linearRampToValueAtTime(centu, t + 0.5); l.connect(g); for (const x of o) g.connect(x.detune); l.start(t); l.stop(konec); }
  const N = {
    kopak(b, t, s = 1) {
      const g = ctx.createGain(), o = osc('sine', 150, t, t + 0.32, g); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
      g.gain.setValueAtTime(0.95 * s, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); g.connect(b.v.bici); sumeni(t, 0.02, 'highpass', 2500, 0.22 * s, b.v.bici);
      // akordy a basa před kopákem uhnou, mix tak dýchá a spodek se nehádá
      b.pumpa.gain.setValueAtTime(0.5, t); b.pumpa.gain.linearRampToValueAtTime(1, t + 0.2);
    },
    virbl(b, t, s = 1) { sumeni(t, 0.23, 'bandpass', 2100, 1.15 * s, b.v.bici, 0.6); sumeni(t, 0.12, 'highpass', 5200, 0.5 * s, b.v.bici); const g = ctx.createGain(), o = osc('triangle', 210, t, t + 0.14, g); o.frequency.exponentialRampToValueAtTime(150, t + 0.1); g.gain.setValueAtTime(0.6 * s, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); g.connect(b.v.bici); },
    hrana(b, t) { sumeni(t, 0.035, 'bandpass', 1700, 2.2, b.v.bici, 3); },
    cinel(b, t, otevrena, s = 1) { sumeni(t, otevrena ? 0.17 : 0.045, 'highpass', 7600, (otevrena ? 0.46 : 0.4) * s, b.v.cinely); },
    trisk(b, t) { sumeni(t, 1.8, 'highpass', 4600, 0.95, b.v.bici); },
    basa(b, t, n, delka, klid) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(), k = t + delka; f.type = 'lowpass'; f.Q.value = klid ? 0.6 : 3; f.frequency.setValueAtTime(klid ? 380 : 1150, t); f.frequency.setTargetAtTime(klid ? 260 : 380, t, 0.07);
      obalka(g, t, 0.006, klid ? 0.12 : 0.15, 0.75, k); osc(klid ? 'triangle' : 'sawtooth', frekvence(n), t, k + 0.25, f); osc('sine', frekvence(n), t, k + 0.25, f);
      f.connect(g).connect(b.v.basa);
    },
    /** Tlumená „kytara“: základ, kvinta a oktáva přes zkreslení. */
    kytara(b, t, a, delka) {
      const g = ctx.createGain(), n = polozAkord({ tony: [a.koren] }, 45)[0], k = t + delka; obalka(g, t, 0.004, 0.22, 0.55, k);
      for (const [d, l] of [[0, -6], [7, 5], [12, 8]]) osc('sawtooth', frekvence(n + d), t, k + 0.2, g, l);
      g.connect(b.drapak);
    },
    plocha(b, t, a, delka, klid) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(), k = t + delka; f.type = 'lowpass'; f.frequency.setValueAtTime(klid ? 500 : 900, t); f.frequency.linearRampToValueAtTime(klid ? 1150 : 1700, t + delka * 0.6); f.connect(g).connect(b.v.akordy);
      const h = klid ? 0.085 : b.s.nastroje?.doprovod === 'plochy' ? 0.1 : 0.06; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(h, t + (klid ? 0.5 : 0.05)); g.gain.setTargetAtTime(0.0001, k - 0.08, 0.14);
      for (const n of polozAkord(a, 55)) { osc('sawtooth', frekvence(n), t, k + 0.6, f, -7); osc('sawtooth', frekvence(n), t, k + 0.6, f, 7); }
    },
    brnk(b, t, n, delka, klid, strana) {
      const g = ctx.createGain(), p = ctx.createStereoPanner(); p.pan.value = strana; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(klid ? 0.34 : 0.27, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + delka);
      osc(klid ? 'triangle' : 'square', frekvence(n), t, t + delka + 0.03, g); g.connect(p).connect(b.v.arp); p.connect(b.ozvena);
    },
    vedeni(b, t, n, delka, vrstva = 'melodie') {
      const g = ctx.createGain(), k = t + delka * 0.94, druhy = vrstva === 'druhy'; obalka(g, t, 0.012, druhy ? 0.11 : 0.165, 0.72, k);
      const o = [osc('sawtooth', frekvence(n), t, k + 0.25, g, -8), osc('sawtooth', frekvence(n), t, k + 0.25, g, 8), osc('square', frekvence(n) / 2, t, k + 0.25, g)];
      if (delka > 0.5) chveni(o, t, k + 0.25);
      g.connect(b.v[vrstva]);
    },
    /** Veselá píšťala: obdélník a trojúhelník o oktávu výš. */
    pistala(b, t, n, delka, vrstva = 'melodie') {
      const g = ctx.createGain(), k = t + delka * 0.86, v = ctx.createGain(); obalka(g, t, 0.008, vrstva === 'druhy' ? 0.095 : 0.155, 0.6, k); v.gain.value = 0.7; v.connect(g);
      const o = [osc('square', frekvence(n), t, k + 0.25, g, -5), osc('square', frekvence(n), t, k + 0.25, g, 6), osc('triangle', frekvence(n) * 2, t, k + 0.25, v)]; if (delka > 0.45) chveni(o, t, k + 0.25, 11);
      g.connect(b.v[vrstva]);
    },
    /** Drnkací kytara: tvrdý úder, jas rychle zmizí, dlouhý tón se chvěje v hlasitosti. */
    drnkacka(b, t, n, delka, vrstva = 'melodie') {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(), tr = ctx.createGain(), k = t + Math.max(0.34, delka * 1.05), h = vrstva === 'druhy' ? 0.17 : 0.27; f.type = 'lowpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(1100, t + 0.28);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(h, t + 0.004); g.gain.exponentialRampToValueAtTime(h * 0.42, t + 0.16); g.gain.exponentialRampToValueAtTime(h * 0.2, k); g.gain.setTargetAtTime(0.0001, k, 0.04);
      osc('sawtooth', frekvence(n), t, k + 0.25, f, -4); osc('sawtooth', frekvence(n), t, k + 0.25, f, 5); osc('triangle', frekvence(n) / 2, t, k + 0.25, f);
      if (delka > 0.3) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 7.4; lg.gain.value = 0.3; l.connect(lg).connect(tr.gain); l.start(t); l.stop(k + 0.25); }
      f.connect(g).connect(tr).connect(b.v[vrstva]);
    },
    /** Krátce brnknutý čistý akord na lehkou dobu. */
    brnkani(b, t, a, delka) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(900, t + delka); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.17, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + delka);
      for (const n of polozAkord(a, 60)) { osc('sawtooth', frekvence(n), t, t + delka + 0.02, f, 4); osc('square', frekvence(n), t, t + delka + 0.02, f, -4); }
      f.connect(g).connect(b.v.akordy);
    },
    zvonek(b, t, n, delka) {
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.7, delka * 1.5));
      const k = t + Math.max(0.7, delka * 1.5) + 0.05, v = ctx.createGain(); v.gain.value = 0.28; v.connect(g); osc('triangle', frekvence(n), t, k, g); osc('sine', frekvence(n) * 2, t, k, v, 3); osc('sine', frekvence(n) / 2, t, k, g, -3); g.connect(b.v.melodie);
    },
    /** Nájezd šumu před změnou (poslední kolo). */
    najezd(b, t, delka) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = sum; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(7000, t + delka); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.22, t + delka); g.gain.setTargetAtTime(0, t + delka, 0.02); s.connect(f).connect(g).connect(b.v.bici); s.start(t); s.stop(t + delka + 0.2); },
  };

  // ---------- jedno přehrávání skladby má vlastní mix, aby šlo starou skladbu stáhnout a novou hned spustit
  function novyBeh(id, posun = 0) {
    const s = SKLADBY[id], b = { id, s, takty: rozepis(s), stupnice: s.stupnice.map((x) => nota(x + '4') % 12), krok: 0, tempo: s.tempo, posun, dalsi: ctx.currentTime + 0.06, v: {}, cile: {} };
    b.ven = ctx.createGain(); b.ven.gain.value = s.hlasitost; b.ven.connect(dolni);
    b.pumpa = ctx.createGain(); b.pumpa.connect(b.ven);
    for (const [k, h] of Object.entries(VRSTVY)) { b.v[k] = ctx.createGain(); b.v[k].gain.value = b.cile[k] = s.klidna ? 1 : h; }
    b.v.bici.connect(b.ven); b.v.cinely.connect(b.ven); b.v.basa.connect(b.pumpa); b.v.akordy.connect(b.pumpa); b.v.arp.connect(b.ven);
    b.zar = ctx.createBiquadFilter(); b.zar.type = 'lowpass'; b.zar.frequency.value = 2900; b.zar.Q.value = 0.8; b.v.melodie.connect(b.zar); b.v.druhy.connect(b.zar); b.zar.connect(b.ven);
    // zkreslení kytary
    b.drapak = ctx.createGain(); b.drapak.gain.value = 2.2; const zk = ctx.createWaveShaper(), kf = ctx.createBiquadFilter(), kg = ctx.createGain(), kr = new Float32Array(257); for (let i = 0; i < 257; i++) kr[i] = Math.tanh((i / 128 - 1) * 2.4); zk.curve = kr; kf.type = 'lowpass'; kf.frequency.value = 2300; kg.gain.value = 0.2; b.drapak.connect(zk).connect(kf).connect(kg).connect(b.v.akordy);
    // ozvěna na tečkovanou osminu
    b.ozvena = ctx.createGain(); b.ozvena.gain.value = s.ozvena ?? (s.klidna ? 0.42 : 0.24); const z = ctx.createDelay(1), zf = ctx.createBiquadFilter(), zg = ctx.createGain(); b.zpozdeni = z; z.delayTime.value = 60 / s.tempo * 0.75; zf.type = 'lowpass'; zf.frequency.value = 2400; zg.gain.value = 0.36; b.ozvena.connect(z); z.connect(zf).connect(zg).connect(z); zf.connect(b.ven); b.zar.connect(b.ozvena);
    return b;
  }

  function zahrajKrok(b, t) {
    const T = b.takty[Math.floor(b.krok / TAKT) % b.takty.length], k = b.krok % TAKT, d = 15 / b.tempo, klid = !!b.s.klidna, p = b.posun, zni = (v) => b.cile[v] > 0.02;
    const A = T.akord, bic = RYTMY.bici[T.bici], zacatek = b.krok === 0;
    // bicí
    const prechod = T.posledni && !klid && b.id !== 'start' && k >= 12;
    if (bic.kopak.includes(k)) N.kopak(b, t, klid ? 0.6 : 1);
    if (prechod) N.virbl(b, t, 0.55 + (k - 12) * 0.15); else if (bic.virbl.includes(k)) (klid ? N.hrana : N.virbl)(b, t);
    if (T.prvni && k === 0 && !klid && b.id !== 'start') N.trisk(b, t);
    if (bic.otevrena.includes(k)) N.cinel(b, t, true); else if (klid ? k % 2 === 0 : b.id === 'start' ? k % 4 === 0 : zni('arp') || k % 2 === 0) N.cinel(b, t, false, k % 4 === 0 ? 1 : 0.6);
    // basa
    for (const [kk, posun, delka] of RYTMY.basa[T.basa]) if (kk === k) {
      const koren = polozAkord({ tony: [A.koren] }, 33)[0], cil = polozAkord({ tony: [T.pristi.koren] }, 33)[0];
      N.basa(b, t, p + (posun === 'k' ? (cil === koren ? koren + 12 : podStupen(cil, b.stupnice)) : koren + posun), delka * d, klid);
    }
    // akordy
    if (klid) { if (k === 0) N.plocha(b, t, transp(A, p), TAKT * d, true); } else if (T.doprovod && zni('akordy')) {
      const hraje = NASTROJE.doprovod[b.s.nastroje?.doprovod ?? 'kytara'];
      if (hraje) for (const [kk, delka] of RYTMY.doprovod[T.doprovod]) if (kk === k) N[hraje](b, t, transp(A, p), delka * d);
      if (k === 0) N.plocha(b, t, transp(A, p), TAKT * d, false);
    }
    // rozložený akord
    if (klid ? k % 2 === 0 : zni('arp')) {
      const tony = polozAkord(transp(A, p), klid ? 60 : 67), rada = [...tony, tony[0] + 12, tony[1] + 12], vz = klid ? [0, 2, 1, 3, 2, 4, 1, 3] : [0, 1, 2, 3, 4, 3, 2, 1], i = klid ? k / 2 : k;
      N.brnk(b, t, rada[Math.min(vz[i % 8], rada.length - 1)], klid ? 0.5 : 0.13, klid, i % 2 ? 0.45 : -0.45);
    }
    // melodie a druhý hlas
    for (const n of T.melodie) if (n.krok === k) {
      if (klid) N.zvonek(b, t, n.nota + p, n.delka * d);
      else { const hraje = NASTROJE.vedeni[b.s.nastroje?.vedeni ?? 'pila']; N[hraje](b, t, n.nota + p, n.delka * d); if (zni('druhy')) N[hraje](b, t, podMelodii(n.nota, A) + p, n.delka * d, 'druhy'); }
    }
    // poslední kolo: na hranici taktu o tón výš a rychleji
    if (b.chcePosledni && k === TAKT - 1) { b.chcePosledni = false; b.posun += 2; b.tempo = b.s.tempo * 1.07; b.zpozdeni.delayTime.setValueAtTime(45 / b.tempo, t); b.trisk = true; }
    if (b.trisk && k === 0 && !zacatek) { b.trisk = false; N.trisk(b, t); }
  }
  /** Průchodný tón: nejbližší nižší tón stupnice pod základem dalšího akordu. */
  const podStupen = (n, st) => (st.includes((n - 1) % 12) ? n - 1 : n - 2);
  const transp = (a, p) => (p ? { koren: (a.koren + p) % 12, tony: a.tony.map((x) => (x + p) % 12) } : a);

  function planuj(dopredu = DOPREDU) {
    if (!ctx || !beh) return;
    // po uspání karty nebo dlouhém zadrhnutí se pokračuje od teď, zameškané noty se nedohánějí
    if (beh.dalsi < ctx.currentTime) beh.dalsi = ctx.currentTime + 0.03;
    const konec = ctx.currentTime + dopredu;
    while (beh.dalsi < konec) { zahrajKrok(beh, beh.dalsi); beh.dalsi += 15 / beh.tempo; beh.krok++; }
  }

  function vrstvy(ihned = false) {
    if (!beh || beh.s.klidna) return;
    const v = nal.rychlost, c = { cinely: 0.55 + 0.45 * hladce(0.2, 0.7, v), akordy: 0.25 + 0.75 * hladce(0.2, 0.62, v), arp: Math.max(hladce(beh.s.arpOd ?? 0.6, (beh.s.arpOd ?? 0.6) + 0.32, v) * 0.85, nal.posledni ? 0.6 : 0, nal.nitro ? 1 : 0), melodie: 0.86 + 0.14 * hladce(0.3, 0.8, v), druhy: nal.nitro ? 1 : nal.posledni ? 0.75 : 0, zar: nal.nitro ? 6800 : 2500 + 1500 * v };
    if (beh.id === 'start') Object.assign(c, { akordy: 0.5, arp: 0 });
    for (const [k, h] of Object.entries(c)) if (Math.abs((beh.cile[k] ?? 0) - h) > (k === 'zar' ? 120 : 0.02)) { beh.cile[k] = h; na(k === 'zar' ? beh.zar.frequency : beh.v[k].gain, h, ihned ? 0.01 : k === 'druhy' || k === 'zar' ? 0.08 : 0.35); }
  }

  /** Spustí skladbu; null = ticho. Stejná skladba se nepřeruší, pokud se neřekne `znovu`. */
  function hraj(id, { znovu = false, dozni = 0.12, posun = 0 } = {}) {
    if (!ctx) { chce = id; return; }
    if ((beh?.id ?? null) === id && !znovu) return;
    if (beh) { const s = beh; na(s.ven.gain, 0, dozni); setTimeout(() => s.ven.disconnect(), dozni * 8000 + 900); }
    beh = id ? novyBeh(id, posun) : null; Object.assign(nal, { nitro: false, posledni: false }); vrstvy(true); planuj();
    if (beh && !hodiny) hodiny = setInterval(planuj, 90); else if (!beh) { clearInterval(hodiny); hodiny = 0; }
  }

  /** Co se děje na trati: rychlost 0..1 (1 = maximum bez nitra) a jestli hoří nitro nebo turbo. */
  function nalada(rychlost, nitro) { nal.rychlost = rychlost; nal.nitro = nitro; if (ctx) vrstvy(); }
  function posledniKolo() { nal.posledni = true; if (!ctx || !beh) return; beh.chcePosledni = true; N.najezd(beh, ctx.currentTime, Math.max(0.4, (TAKT - beh.krok % TAKT) * 15 / beh.tempo)); vrstvy(); }
  /** Pauza hudbu neutne, jen ji zavře „za dveře“. */
  function ztis(ano) { if (tise !== ano) { tise = ano; hlasitost(); } }

  return {
    pripoj, hraj, planuj, nalada, posledniKolo, ztis,
    get hraje() { return beh?.id ?? chce; },
    /** Volá se každý snímek: skladbu a vrstvy odvodí ze stavu hry, takže nové obrazovky a režimy nic hlásit nemusí. */
    podleHry(stav, z, ja, vysledky) {
      ztis(stav === 'pauza');
      if (stav === 'pauza') return;
      if (stav !== 'zavod' || vysledky) { hraj('menu'); return; }
      if (z.stav === 'cil') { hraj(null, { dozni: 0.3 }); return; }
      const skladba = SKLADBY[z.trat.def.hudba] ? z.trat.def.hudba : 'zavod';
      hraj(z.stav === 'odpocet' ? 'start' : skladba, { posun: z.stav === 'odpocet' ? SKLADBY[skladba].od ?? 0 : 0 });
      nalada(ja.auto.rychlost / ja.auto.typ.max, ja.auto.nitroJede || ja.auto.turbo > 0);
      if (!nal.posledni && z.kol > 1 && ja.nejDal === z.kol) posledniKolo();
    },
    hlasitost(v) { hlas = v; hlasitost(); }, ztlum(ano) { ztlum = ano; hlasitost(); },
  };
}
