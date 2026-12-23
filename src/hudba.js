// Hudba hraná syntetizérem za běhu (WebAudio). Noty jsou v src/data/skladby.js, tady jsou nástroje, mix a plánování.
// Má být klidná a pod efekty: jen sinus a trojúhelník přes dolní propust, žádné pily, obdélníky, zkreslení ani činely.
// Hlídá to `node nastroje/zvuky.mjs --jen=hudba`. Nástroje hrají do vrstev a hra vrstvám mění hlasitost podle rychlosti a nitra.
import { SKLADBY, RYTMY } from './data/skladby.js';
import { rozepis, polozAkord, podMelodii, frekvence, nota, TAKT } from './jadro/noty.js';
import { hladce } from './jadro/matika.js';

/** Jak daleko dopředu se noty plánují; musí přežít zadrhnutí při stavbě trati. */
const DOPREDU = 0.45;
/** Hlasitost celé hudby při 80 % v nastavení a výšky, které z ní pustíme; v pauze zní jako za dveřmi. */
const HLASITOST = 0.13, VYSKY = 2600, ZA_DVERMI = 500;
const VRSTVY = { bici: 1, basa: 1, akordy: 0.6, arp: 0, melodie: 1, druhy: 0 };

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
  const hlasitost = () => { if (ctx) { na(vystup.gain, ztlum ? 0 : HLASITOST * hlas * (tise ? 0.5 : 1), 0.08); na(dolni.frequency, tise ? ZA_DVERMI : VYSKY, 0.12); } };

  function pripoj(c, cil) {
    ctx = c; vystup = ctx.createGain(); dolni = propust(VYSKY, 0.3); vystup.gain.value = 0;
    dolni.connect(vystup).connect(cil);
    sum = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = sum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hlasitost();
    if (chce) { const id = chce; chce = null; hraj(id); }
  }

  // ---------- nástroje: každá nota je pár uzlů, které se po doznění samy uvolní
  function propust(fr, q = 0.5, typ = 'lowpass') { const f = ctx.createBiquadFilter(); f.type = typ; f.frequency.value = fr; f.Q.value = q; return f; }
  function osc(typ, f, t, konec, cil, ladeni = 0) { const o = ctx.createOscillator(); o.type = typ; o.frequency.value = f; o.detune.value = ladeni; o.connect(cil); o.start(t); o.stop(konec); return o; }
  /** Hlasitost noty, která naběhne a pak doznívá jako struna. */
  function doznivani(t, vrchol, delka, cil, nabeh = 0.008) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vrchol, t + nabeh); g.gain.exponentialRampToValueAtTime(0.0006, t + delka); g.connect(cil); return g; }
  /** Hlasitost noty, která drží a na konci odejde. */
  function drzeni(t, vrchol, konec, cil, nabeh) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vrchol, t + nabeh); g.gain.setTargetAtTime(0.0001, konec, 0.09); g.connect(cil); return g; }
  function sumeni(t, delka, fr, hl, cil, nabeh = 0.008) { const s = ctx.createBufferSource(), f = propust(fr, 0.9, 'bandpass'), g = doznivani(t, hl, delka, cil, nabeh); s.buffer = sum; s.loop = true; s.connect(f).connect(g); s.start(t, Math.random() * 0.9); s.stop(t + delka + 0.02); }

  /** Čím se dá hrát melodie; skladba si vybírá v `nastroje.vedeni`. */
  const VEDENI = {
    /** Elektrické piano: základ a slabá oktáva nad ním. */
    klavir(t, f, delka, hl, cil) { const d = Math.max(0.7, delka * 1.4), k = t + d + 0.03; osc('sine', f, t, k, doznivani(t, hl, d, cil)); osc('sine', f * 2, t, k, doznivani(t, hl * 0.16, d * 0.5, cil)); osc('triangle', f / 2, t, k, doznivani(t, hl * 0.22, d, cil)); },
    /** Dech naběhne pomalu a u dlouhého tónu se lehce chvěje. */
    fletna(t, f, delka, hl, cil) {
      const konec = t + delka * 0.88, k = konec + 0.6, g = drzeni(t, hl * 0.8, konec, cil, 0.07), o = [osc('sine', f, t, k, g), osc('triangle', f, t, k, g, 4)];
      if (delka > 0.6) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 4.6; lg.gain.setValueAtTime(0, t + 0.3); lg.gain.linearRampToValueAtTime(7, t + 0.8); l.connect(lg); for (const x of o) lg.connect(x.detune); l.start(t); l.stop(k); }
    },
    /** Dřevo: krátký tón a ťuknutí paličky. */
    marimba(t, f, delka, hl, cil) { const d = Math.min(0.9, Math.max(0.5, delka)), k = t + d + 0.03; osc('sine', f, t, k, doznivani(t, hl * 1.15, d, cil)); osc('sine', f * 3.9, t, t + 0.1, doznivani(t, hl * 0.07, 0.08, cil)); },
    /** Nylonová struna: jas po brnknutí rychle zmizí. */
    kytara(t, f, delka, hl, cil) { const d = Math.max(0.6, delka * 1.2), k = t + d + 0.03, p = propust(1700); p.frequency.setValueAtTime(1700, t); p.frequency.exponentialRampToValueAtTime(500, t + 0.3); p.connect(doznivani(t, hl * 1.2, d, cil)); osc('triangle', f, t, k, p); osc('sine', f * 2, t, k, p, 3); },
  };
  const N = {
    /** Kopák je jen tlumené bouchnutí dole. Akordy a basa před ním o kousek uhnou, ať se spodek nehádá. */
    kopak(b, t) { const o = osc('sine', 100, t, t + 0.28, doznivani(t, 0.5, 0.25, b.v.bici, 0.005)); o.frequency.setValueAtTime(100, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.09); b.pumpa.gain.setValueAtTime(0.82, t); b.pumpa.gain.linearRampToValueAtTime(1, t + 0.22); },
    metla(b, t) { sumeni(t, 0.14, 850, 0.22, b.v.bici); },
    chrestitko(b, t) { sumeni(t, 0.06, 1900, 0.07, b.v.bici, 0.012); },
    /** Závan, který oznámí nový díl skladby. */
    zavan(b, t, delka = 1.4) { sumeni(t, delka, 480, 0.12, b.v.bici, delka * 0.35); },
    basa(b, t, n, delka) { const k = t + delka * 0.95, f = propust(360), g = drzeni(t, 0.2, k, b.v.basa, 0.015); f.connect(g); osc('sine', frekvence(n), t, k + 0.5, f); osc('triangle', frekvence(n), t, k + 0.5, f); },
    plocha(b, t, a, delka) { const k = t + delka - 0.05, f = propust(700), g = drzeni(t, 0.05, k, b.v.akordy, 0.35); f.connect(g); for (const n of polozAkord(a, 52)) { osc('triangle', frekvence(n), t, k + 0.6, f, -5); osc('triangle', frekvence(n), t, k + 0.6, f, 5); } },
    brnkani(b, t, a, delka) { const f = propust(900), d = Math.max(0.35, delka); f.connect(doznivani(t, 0.075, d, b.v.akordy)); polozAkord(a, 55).forEach((n, i) => osc('triangle', frekvence(n), t + i * 0.012, t + d + 0.03, f)); },
    /** Rozložený akord, střídavě zleva a zprava. */
    brnk(b, t, n, strana) { const p = ctx.createStereoPanner(); p.pan.value = strana; p.connect(b.v.arp); osc('sine', frekvence(n), t, t + 0.43, doznivani(t, 0.09, 0.4, p, 0.012)); },
  };

  // ---------- jedno přehrávání skladby má vlastní mix, aby šlo starou skladbu stáhnout a novou hned spustit
  function novyBeh(id, posun = 0) {
    const s = SKLADBY[id], b = { id, s, takty: rozepis(s), stupnice: s.stupnice.map((x) => nota(x + '4') % 12), krok: 0, tempo: s.tempo, posun, dalsi: ctx.currentTime + 0.06, v: {}, cile: {} };
    b.ven = ctx.createGain(); b.ven.gain.value = s.hlasitost; b.ven.connect(dolni);
    b.pumpa = ctx.createGain(); b.pumpa.connect(b.ven);
    for (const [k, h] of Object.entries(VRSTVY)) { b.v[k] = ctx.createGain(); b.v[k].gain.value = b.cile[k] = s.klidna && k !== 'druhy' ? 1 : h; b.v[k].connect(k === 'basa' || k === 'akordy' ? b.pumpa : b.ven); }
    // ozvěna na tečkovanou osminu; hraje do ní melodie a rozložený akord
    const vstup = ctx.createGain(), z = b.zpozdeni = ctx.createDelay(1), zf = propust(1300), zg = ctx.createGain(); vstup.gain.value = s.ozvena ?? 0.24; zg.gain.value = 0.36; z.delayTime.value = 45 / s.tempo;
    vstup.connect(z).connect(zf).connect(zg).connect(z); zf.connect(b.ven); for (const k of ['melodie', 'druhy', 'arp']) b.v[k].connect(vstup);
    return b;
  }

  function zahrajKrok(b, t) {
    const T = b.takty[Math.floor(b.krok / TAKT) % b.takty.length], k = b.krok % TAKT, d = 15 / b.tempo, p = b.posun, zni = (v) => b.cile[v] > 0.02;
    const A = transp(T.akord, p), bic = RYTMY.bici[T.bici];
    for (const buben of ['kopak', 'metla', 'chrestitko']) if (bic[buben].includes(k)) N[buben](b, t);
    if (T.prvni && k === 0 && b.krok && !b.s.klidna && b.id !== 'start') N.zavan(b, t);
    for (const [kk, posun, delka] of RYTMY.basa[T.basa]) if (kk === k) {
      const koren = polozAkord({ tony: [T.akord.koren] }, 33)[0], cil = polozAkord({ tony: [T.pristi.koren] }, 33)[0];
      N.basa(b, t, p + (posun === 'k' ? (cil === koren ? koren : podStupen(cil, b.stupnice)) : koren + posun), delka * d);
    }
    if (zni('akordy')) {
      if (k === 0) N.plocha(b, t, A, TAKT * d);
      if (b.s.nastroje.doprovod === 'brnkani') for (const [kk, delka] of RYTMY.doprovod[T.doprovod]) if (kk === k) N.brnkani(b, t, A, delka * d);
    }
    if (zni('arp') && k % 2 === 0) {
      const tony = polozAkord(A, 60), rada = [...tony, tony[0] + 12, tony[1] + 12], i = k / 2;
      N.brnk(b, t, rada[Math.min([0, 2, 1, 3, 2, 4, 1, 3][i], rada.length - 1)], i % 2 ? 0.4 : -0.4);
    }
    for (const n of T.melodie) if (n.krok === k) {
      const hraje = VEDENI[b.s.nastroje.vedeni];
      hraje(t, frekvence(n.nota + p), n.delka * d, 0.2, b.v.melodie); if (zni('druhy')) hraje(t, frekvence(podMelodii(n.nota, T.akord) + p), n.delka * d, 0.12, b.v.druhy);
    }
    // poslední kolo: na hranici taktu o tón výš a o chlup rychleji
    if (b.chcePosledni && k === TAKT - 1) { b.chcePosledni = false; b.posun += 2; b.tempo = b.s.tempo * 1.05; b.zpozdeni.delayTime.setValueAtTime(45 / b.tempo, t); }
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
    const v = nal.rychlost, od = beh.s.arpOd ?? 0.6, c = { akordy: 0.6 + 0.4 * hladce(0.2, 0.62, v), arp: Math.max(0.7 * hladce(od, od + 0.32, v), nal.posledni ? 0.7 : 0, nal.nitro ? 0.9 : 0), druhy: nal.nitro || nal.posledni ? 1 : 0 };
    if (beh.id === 'start') Object.assign(c, { akordy: 0.6, arp: 0 });
    for (const [k, h] of Object.entries(c)) if (Math.abs(beh.cile[k] - h) > 0.02) { beh.cile[k] = h; na(beh.v[k].gain, h, ihned ? 0.01 : 0.35); }
  }

  /** Spustí skladbu; null = ticho. Stejná skladba se nepřeruší, pokud se neřekne `znovu`. */
  function hraj(id, { znovu = false, dozni = 0.2, posun = 0 } = {}) {
    if (!ctx) { chce = id; return; }
    if ((beh?.id ?? null) === id && !znovu) return;
    if (beh) { const s = beh; na(s.ven.gain, 0, dozni); setTimeout(() => s.ven.disconnect(), dozni * 8000 + 900); }
    beh = id ? novyBeh(id, posun) : null; Object.assign(nal, { nitro: false, posledni: false }); vrstvy(true); planuj();
    if (beh && !hodiny) hodiny = setInterval(planuj, 90); else if (!beh) { clearInterval(hodiny); hodiny = 0; }
  }

  /** Co se děje na trati: rychlost 0..1 (1 = maximum bez nitra) a jestli hoří nitro nebo turbo. */
  function nalada(rychlost, nitro) { nal.rychlost = rychlost; nal.nitro = nitro; if (ctx) vrstvy(); }
  function posledniKolo() { nal.posledni = true; if (!ctx || !beh) return; beh.chcePosledni = true; N.zavan(beh, ctx.currentTime + 0.01, 1.8); vrstvy(); }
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
