// Všechny zvuky se počítají za běhu (WebAudio), hra nestahuje žádné nahrávky.
// Mají být měkké a držet se v pozadí: žádné pily a obdélníky, tóny pod 1 kHz, stálé zvuky (motor, vítr) při klidné jízdě
// skoro zmizí a stejná událost nezazní dvakrát těsně po sobě. Měří se přes nastroje/zvuky.mjs.
import { omez, nahoda } from './jadro/matika.js';
import { vytvorHudbu, omezovac } from './hudba.js';

const TAU2 = Math.PI * 2;

export function vytvorZvuk() {
  const hudba = vytvorHudbu();
  const sbernice = {}, hlasitosti = { motor: 1, efekty: 1 };
  let ukazkaDo = 0, dest = null;
  let ctx = null, hlas, motor, ztlumeno = localStorage.getItem('smyk.ticho') === '1';
  /** Růžový šum: na rozdíl od bílého nesyčí. Konec navazuje na začátek, aby smyčka necvakala. */
  function ruzovy(sekund) {
    const n = (ctx.sampleRate * sekund) | 0, pr = 4096, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = nahoda(7), x = new Float32Array(n + pr); let a0 = 0, a1 = 0, a2 = 0;
    for (let i = 0; i < x.length; i++) { const w = r() * 2 - 1; a0 = 0.99765 * a0 + w * 0.099046; a1 = 0.963 * a1 + w * 0.2965164; a2 = 0.57 * a2 + w * 1.0526913; x[i] = (a0 + a1 + a2 + w * 0.1848) * 0.16; }
    for (let i = 0; i < n; i++) { const k = i < pr ? i / pr : 1; d[i] = x[i] * k + (i < pr ? x[n + i] * (1 - k) : 0); }
    return b;
  }
  /** Motor: smyčka 32 zážehů. Každý je krátké dunění válce, o chlup jiné než předchozí, proto to bublá a nebzučí. */
  function valce() {
    const SR = ctx.sampleRate, n = SR, b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0), r = nahoda(3), rad = [1, 0.8, 0.93, 0.72]; let sumec = 0;
    for (let z = 0; z < 32; z++) {
      const od = ((z + (r() - 0.5) * 0.09) / 32) * SR, sila = rad[z % 4] * (0.9 + r() * 0.2), f = 1 + (r() - 0.5) * 0.05;
      for (let i = 0; i < SR * 0.11; i++) { const t = i / SR; sumec += ((r() * 2 - 1) - sumec) * 0.09; d[((od | 0) + i + n) % n] += sila * (1 - Math.exp(-t * 900)) * (Math.sin(TAU2 * 62 * f * t) * Math.exp(-t * 38) + 0.45 * Math.sin(TAU2 * 128 * f * t + 0.6) * Math.exp(-t * 60) + 0.9 * sumec * Math.exp(-t * 75)); }
    }
    let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) d[i] /= m; return b;
  }
  const naposled = {};
  /** Brzda: stejný zvuk nejdřív za ms, jinak se přeskočí. */
  const smi = (k, ms) => { if (!ctx) return false; const t = ctx.currentTime * 1000; if (t - (naposled[k] ?? -1e9) < ms) return false; naposled[k] = t; return true; };
  let sumB;

  function start() {
    if (ctx) { ctx.resume(); return; }
    const A = window.AudioContext ?? window.webkitAudioContext; if (!A) return;
    ctx = new A(); hlas = ctx.createGain(); hlas.gain.value = ztlumeno ? 0 : 0.8;
    const komp = ctx.createDynamicsCompressor(); const konec = omezovac(ctx); hlas.connect(komp).connect(konec);
    hudba.ztlum(ztlumeno); hudba.pripoj(ctx, konec);
    for (const k in hlasitosti) { sbernice[k] = ctx.createGain(); sbernice[k].gain.value = hlasitosti[k]; sbernice[k].connect(hlas); }
    sumB = ruzovy(3);
    // motor: smyčka zážehů přes dolní propust; pneumatiky, vítr a nitro = růžový šum
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), telo = ctx.createBiquadFilter(), v = ctx.createBufferSource(); v.buffer = valce(); v.loop = true;
    f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 0.3; telo.type = 'peaking'; telo.frequency.value = 150; telo.Q.value = 0.8; telo.gain.value = 5; g.gain.value = 0; v.connect(telo).connect(f).connect(g).connect(sbernice.motor); v.start();
    const sumak = (typ, fr, q) => { const s = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain(); s.buffer = sumB; s.loop = true; sf.type = typ; sf.frequency.value = fr; sf.Q.value = q; sg.gain.value = 0; s.connect(sf).connect(sg).connect(sbernice.motor); s.start(); return { sf, sg }; };
    motor = { g, f, v, guma: sumak('bandpass', 620, 0.9), vitr: sumak('lowpass', 420, 0.3), nitro: sumak('lowpass', 750, 0.4), r: 0, t: 0, zatez: 0 };
  }

  const na = (p, v, t = 0.05) => p.setTargetAtTime(v, ctx.currentTime, t);
  /** Měkký zvonek: základní tón a dva tiché, rychle doznívající nad ním. */
  function zvonek(fr, hl, { za = 0, delka = 0.45 } = {}) {
    if (!ctx) return; const t = ctx.currentTime + za;
    for (const [nas, sila, doz] of [[1, 1, 1], [2, 0.2, 0.5], [3.01, 0.05, 0.25]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = fr * nas; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hl * sila * 0.55, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0004, t + delka * doz); o.connect(g).connect(sbernice.efekty); o.start(t); o.stop(t + delka * doz + 0.02); }
  }
  const zvonky = (tony, hl, krok = 0.085, delka) => tony.forEach((f, i) => zvonek(f, hl, { za: i * krok, delka }));
  /** Závan vzduchu: šum, který naběhne a zase odejde. */
  function zavan(delka, od, do_, hl) {
    if (!ctx) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = sumB; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(od, t); f.frequency.exponentialRampToValueAtTime(do_, t + delka * 0.45); f.frequency.exponentialRampToValueAtTime(od, t + delka);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hl, t + delka * 0.3); g.gain.linearRampToValueAtTime(0, t + delka); s.connect(f).connect(g).connect(sbernice.efekty); s.start(t, (ctx.currentTime * 7) % 2); s.stop(t + delka);
  }
  /** Tupá rána: basový kopanec a trocha tlumeného šumu. */
  function buch(fr, delka, hl) {
    if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), h = ctx.createGain(); o.frequency.setValueAtTime(fr * 1.7, t); o.frequency.exponentialRampToValueAtTime(fr * 0.6, t + delka);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hl, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + delka); o.connect(g).connect(sbernice.efekty); o.start(t); o.stop(t + delka);
    s.buffer = sumB; f.type = 'lowpass'; f.frequency.value = 650; h.gain.setValueAtTime(hl * 0.8, t); h.gain.exponentialRampToValueAtTime(0.0005, t + delka * 0.6); s.connect(f).connect(h).connect(sbernice.efekty); s.start(t, (ctx.currentTime * 5) % 2); s.stop(t + delka);
  }

  // prohlížeč pustí zvuk až po prvním klepnutí nebo klávese; na pozadí má být ticho
  for (const u of ['pointerup', 'keydown']) addEventListener(u, start, { once: true });
  document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });

  return {
    start, hudba,
    /** Hlasitost skupiny (motor, efekty, hudba) v procentech; 80 je výchozí poměr. */
    hlasitost(co, proc) { const h = (proc / 80) ** 1.7; if (co === 'hudba') hudba.hlasitost(h); else { hlasitosti[co] = h; if (ctx) na(sbernice[co].gain, h); } },
    /** Krátké přidání plynu, ať je při nastavování slyšet, jak bude motor hlasitý. */
    ukazkaMotoru() { if (!ctx) return; const konec = ukazkaDo = performance.now() + 550; this.motor({ rychlost: 31, smyk: 0, veVzduchu: 0 }, 1); setTimeout(() => { if (ukazkaDo === konec) this.ticho(); }, 550); },
    get ztlumeno() { return ztlumeno; },
    prepni() { ztlumeno = !ztlumeno; localStorage.setItem('smyk.ticho', ztlumeno ? '1' : '0'); if (ctx) na(hlas.gain, ztlumeno ? 0 : 0.8); hudba.ztlum(ztlumeno); return ztlumeno; },
    /** Motor podle rychlosti: „převody“ dělají klesání otáček. Hlasitý je jen při zrychlování, jinak ustoupí do pozadí. */
    motor(a, plyn) {
      if (!ctx) return;
      const r = Math.abs(a.rychlost), prev = [0, 12, 24, 37, 50, 90], i = Math.max(0, prev.findIndex((x) => x > r) - 1), v = (r - prev[i]) / (prev[i + 1] - prev[i] || 1), hori = a.nitroJede || a.turbo > 0, t = ctx.currentTime, dt = t - motor.t;
      if (dt > 0.03) { const zr = omez(((r - motor.r) / dt) / 18, 0, 1); motor.zatez += (Math.max(zr, hori ? 0.4 : 0) * (plyn ? 1 : 0.2) - motor.zatez) * Math.min(1, dt * 3.5); motor.r = r; motor.t = t; }
      const Z = motor.zatez; na(motor.v.playbackRate, (0.95 + (0.3 + 0.7 * v) * 1.15 + i * 0.14 + (hori ? 0.15 : 0)) * (a.typ.hlas ?? 1), 0.07);
      na(motor.f.frequency, 190 + Z * 480 + r * 2.2, 0.12); na(motor.g.gain, 0.042 + Z * 0.066, 0.15);
      na(motor.guma.sg.gain, a.veVzduchu < 0.05 && r > 9 && !a.mimo ? omez(Math.abs(a.smyk) - 0.16, 0, 0.4) * 0.17 : 0, 0.1); na(motor.guma.sf.frequency, 520 + r * 3, 0.15);
      na(motor.vitr.sg.gain, omez(r / 80, 0, 1) ** 2 * 0.045 + (a.mimo && r > 5 ? 0.06 : 0) + (a.vak ?? 0) * 0.07 + (a.vakTah > 0 ? 0.06 : 0), 0.15); na(motor.vitr.sf.frequency, 420 + (a.vak ?? 0) * 500 + (a.vakTah > 0 ? 400 : 0), 0.15); na(motor.nitro.sg.gain, a.nitroJede ? 0.045 : a.turbo > 0 ? 0.035 : 0, 0.09);
    },
    ticho() { if (ctx) for (const g of [motor.g, motor.guma.sg, motor.vitr.sg, motor.nitro.sg]) na(g.gain, 0, 0.1); },
    /** Šum deště; 0 = neprší. Volá se každý snímek, mění se jen když je co. */
    dest(sila) {
      if (!ctx || (!dest && !sila)) return;
      if (!dest) { const s = ctx.createBufferSource(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = sumB; s.loop = true; a.type = 'highpass'; a.frequency.value = 500; b.type = 'lowpass'; b.frequency.value = 2600; g.gain.value = 0; s.connect(a).connect(b).connect(g).connect(sbernice.efekty); s.start(); dest = { g, ted: 0 }; }
      if (dest.ted !== sila) { dest.ted = sila; na(dest.g.gain, sila * 0.05, 0.5); }
    },
    nitro: () => smi('nitro', 250) && zvonky([523, 784], 0.13, 0.07, 0.35),
    /** Vtažení vakem: vzduch zhoustne a pustí. */
    vak: () => smi('vak', 600) && zavan(0.8, 240, 700, 0.26),
    retez: (n) => smi('retez', 300) && zvonek(330 * 2 ** (Math.min(n, 6) * 2 / 12), 0.1, { delka: 0.3 }),
    smykHotovo: (p) => smi('smyk', 400) && zvonky([392, 494, 587].slice(0, 1 + p), 0.1, 0.08, 0.4),
    odpocet: () => zvonek(392, 0.26, { delka: 0.4 }), zelena: () => zvonky([587, 784], 0.17, 0.03, 0.7),
    stupen: (s) => smi('stupen', 200) && zvonek([0, 392, 494, 587][s], 0.13, { delka: 0.3 }),
    turbo: (s) => { if (smi('turbo', 300)) { zavan(0.55 + s * 0.08, 220, 620, 0.26); buch(62, 0.28, 0.14); } },
    naraz: (s) => smi('naraz', 160) && buch(88, 0.24, omez(s / 40, 0.07, 0.42)), dopad: () => smi('dopad', 200) && buch(66, 0.24, 0.3),
    predjeti: (nahoru) => nahoru && smi('predjeti', 900) && zvonek(494, 0.09, { delka: 0.35 }),
    kolo: () => zvonky([523, 659], 0.13, 0.11), posledni: () => zvonky([523, 659, 784], 0.14, 0.12),
    cil: (vyhra) => zvonky(vyhra ? [392, 523, 659, 784, 659, 784] : [440, 392, 330], 0.17, 0.14, 0.75),
    mince: () => smi('mince', 60) && zvonek(880, 0.07, { delka: 0.16 }), koupeno: () => zvonky([392, 523, 659, 784], 0.2, 0.09, 0.6), nejde: () => buch(120, 0.14, 0.16), klik: () => zvonek(587, 0.07, { delka: 0.1 }),
  };
}
