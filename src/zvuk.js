// Všechny zvuky se počítají za běhu (WebAudio), hra nestahuje žádné nahrávky.
import { omez } from './jadro/matika.js';
import { vytvorHudbu, omezovac } from './hudba.js';

export function vytvorZvuk() {
  const hudba = vytvorHudbu();
  const sbernice = {}, hlasitosti = { motor: 1, efekty: 1 };
  let ukazkaDo = 0, dest = null;
  let ctx = null, hlas, motor, ztlumeno = localStorage.getItem('smyk.ticho') === '1';
  const sum = () => { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  let sumB;

  function start() {
    if (ctx) { ctx.resume(); return; }
    const A = window.AudioContext ?? window.webkitAudioContext; if (!A) return;
    ctx = new A(); hlas = ctx.createGain(); hlas.gain.value = ztlumeno ? 0 : 0.8;
    const komp = ctx.createDynamicsCompressor(); const konec = omezovac(ctx); hlas.connect(komp).connect(konec);
    hudba.ztlum(ztlumeno); hudba.pripoj(ctx, konec);
    for (const k in hlasitosti) { sbernice[k] = ctx.createGain(); sbernice[k].gain.value = hlasitosti[k]; sbernice[k].connect(hlas); }
    sumB = sum();
    // motor: dvě pily a obdélník přes dolní propust; pneumatiky a vítr = filtrovaný šum
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 1.2; f.connect(g).connect(sbernice.motor);
    const osc = [['sawtooth', 1, 0.5], ['square', 0.5, 0.35], ['sawtooth', 1.503, 0.22]].map(([typ, nas, hl]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = typ; og.gain.value = hl; o.connect(og).connect(f); o.start(); return { o, nas }; });
    const sumak = (typ, fr, q) => { const s = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain(); s.buffer = sumB; s.loop = true; sf.type = typ; sf.frequency.value = fr; sf.Q.value = q; sg.gain.value = 0; s.connect(sf).connect(sg).connect(sbernice.motor); s.start(); return { sf, sg }; };
    motor = { g, f, osc, guma: sumak('bandpass', 950, 5), vitr: sumak('lowpass', 700, 0.5), nitro: sumak('bandpass', 1900, 0.8) };
  }

  const na = (p, v, t = 0.05) => p.setTargetAtTime(v, ctx.currentTime, t);
  function ton(fr, delka, { typ = 'square', hl = 0.2, do: doFr = fr, za = 0 } = {}) {
    if (!ctx) return; const t = ctx.currentTime + za, o = ctx.createOscillator(), g = ctx.createGain(); o.type = typ; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, doFr), t + delka);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hl, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + delka); o.connect(g).connect(sbernice.efekty); o.start(t); o.stop(t + delka + 0.05);
  }
  function rana(delka, fr, hl) {
    if (!ctx) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = sumB; f.type = 'lowpass'; f.frequency.setValueAtTime(fr, t); f.frequency.exponentialRampToValueAtTime(90, t + delka);
    g.gain.setValueAtTime(hl, t); g.gain.exponentialRampToValueAtTime(0.001, t + delka); s.connect(f).connect(g).connect(sbernice.efekty); s.start(t, Math.random()); s.stop(t + delka);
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
    /** Motor podle rychlosti: „převody“ dělají klesání otáček, i když auto žádnou převodovku nemá. */
    motor(a, plyn) {
      if (!ctx) return;
      const r = Math.abs(a.rychlost), prev = [0, 12, 24, 37, 50, 90], i = Math.max(0, prev.findIndex((x) => x > r) - 1), v = (r - prev[i]) / (prev[i + 1] - prev[i] || 1), ot = (48 + (0.35 + 0.65 * v) * 92 + i * 9 + (a.nitroJede || a.turbo > 0 ? 22 : 0)) * (a.typ.hlas ?? 1);
      for (const { o, nas } of motor.osc) na(o.frequency, ot * nas, 0.04);
      na(motor.f.frequency, 320 + plyn * 900 + r * 14); na(motor.g.gain, 0.075 + plyn * 0.06);
      na(motor.guma.sg.gain, a.veVzduchu < 0.05 && r > 9 && !a.mimo ? omez(Math.abs(a.smyk) - 0.12, 0, 0.5) * 0.42 : 0); na(motor.guma.sf.frequency, 780 + r * 7 + Math.abs(a.smyk) * 250);
      na(motor.vitr.sg.gain, omez(r / 80, 0, 1) ** 2 * 0.16 + (a.mimo && r > 5 ? 0.12 : 0) + (a.vak ?? 0) * 0.22 + (a.vakTah > 0 ? 0.16 : 0)); na(motor.vitr.sf.frequency, 700 + (a.vak ?? 0) * 1500 + (a.vakTah > 0 ? 1300 : 0)); na(motor.nitro.sg.gain, a.nitroJede ? 0.13 : a.turbo > 0 ? 0.07 : 0);
    },
    ticho() { if (ctx) for (const g of [motor.g, motor.guma.sg, motor.vitr.sg, motor.nitro.sg]) na(g.gain, 0, 0.1); },
    /** Šum deště; 0 = neprší. Volá se každý snímek, mění se jen když je co. */
    dest(sila) {
      if (!ctx || (!dest && !sila)) return;
      if (!dest) { const s = ctx.createBufferSource(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = sumB; s.loop = true; a.type = 'highpass'; a.frequency.value = 900; b.type = 'lowpass'; b.frequency.value = 5200; g.gain.value = 0; s.connect(a).connect(b).connect(g).connect(sbernice.efekty); s.start(); dest = { g, ted: 0 }; }
      if (dest.ted !== sila) { dest.ted = sila; na(dest.g.gain, sila * 0.055, 0.5); }
    },
    nitro: () => { [740, 988, 1319].forEach((f, i) => ton(f, 0.13, { typ: 'triangle', hl: 0.2, za: i * 0.055 })); rana(0.22, 5200, 0.12); },
    /** Vtažení vakem: vzduch zhoustne a pustí. */
    vak: () => { rana(0.65, 6200, 0.34); ton(150, 0.45, { typ: 'sine', hl: 0.22, do: 520 }); },
    retez: (n) => { [0, 7].forEach((p, i) => ton(392 * 2 ** ((n * 2 + p) / 12), 0.12, { typ: 'triangle', hl: 0.2, za: i * 0.06 })); },
    smykHotovo: (p) => { [0, 4, 7, 12].slice(0, 2 + p).forEach((x, i) => ton(523 * 2 ** (x / 12), 0.16, { typ: 'triangle', hl: 0.18, za: i * 0.07 })); },
    odpocet: () => ton(440, 0.22, { hl: 0.22 }), zelena: () => ton(880, 0.6, { hl: 0.25 }),
    stupen: (s) => { ton([0, 620, 820, 1080][s], 0.14, { typ: 'triangle', hl: 0.28, do: [0, 760, 1040, 1500][s] }); },
    turbo: (s) => { rana(0.5, 3200, 0.3); ton(180 + s * 60, 0.4, { typ: 'sawtooth', hl: 0.13, do: 620 + s * 160 }); },
    naraz: (s) => rana(0.28, 900, omez(s / 26, 0.08, 0.6)), dopad: () => rana(0.2, 420, 0.4),
    predjeti: (nahoru) => { (nahoru ? [587, 880] : [440, 330]).forEach((f, i) => ton(f, 0.11, { typ: 'triangle', hl: 0.2, za: i * 0.07 })); },
    kolo: () => { [660, 880].forEach((f, i) => ton(f, 0.16, { typ: 'triangle', hl: 0.24, za: i * 0.1 })); },
    posledni: () => { [660, 660, 990].forEach((f, i) => ton(f, 0.15, { hl: 0.16, za: i * 0.13 })); },
    cil: (vyhra) => { (vyhra ? [523, 659, 784, 1047, 784, 1047] : [440, 392, 349, 392]).forEach((f, i) => ton(f, 0.28, { typ: 'triangle', hl: 0.28, za: i * 0.13 })); },
    mince: () => { ton(1568, 0.05, { typ: 'triangle', hl: 0.1 }); ton(2093, 0.12, { typ: 'triangle', hl: 0.12, za: 0.045 }); },
    koupeno: () => { [523, 784, 1047, 1319].forEach((f, i) => ton(f, 0.24, { typ: 'triangle', hl: 0.26, za: i * 0.075 })); rana(0.45, 2600, 0.22); }, nejde: () => ton(196, 0.16, { typ: 'square', hl: 0.12, do: 147 }),
    klik: () => ton(520, 0.07, { typ: 'triangle', hl: 0.16, do: 720 }),
  };
}
