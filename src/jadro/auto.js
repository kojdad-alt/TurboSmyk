// Arkádová fyzika auta. Žádné DOM ani three.js: stejný kód pohání hráče, soupeře i testy v Node.
// Auto má směr kapoty (smer) a směr pohybu (pohyb). Rozdíl = smyk. Přilnavost říká, jak rychle se pohyb srovná s kapotou.
import { omez, uhel, tlum, hladce } from './matika.js';

export const G = 30;
export const POLOMER = 1.55;
/** Kolik náboje driftu je potřeba na 1., 2. a 3. stupeň turba a jak dlouho turbo trvá. */
export const STUPNE = [0.75, 1.65, 2.8];
export const TURBO = [0, 0.7, 1.25, 2.0];

export const ZAKLAD = {
  id: 'zaklad', max: 58, zrychleni: 27, brzdy: 46, zataceni: 1.75, prilnavost: 9, driftPrilnavost: 3.3, vaha: 1,
};

export function noveAuto(typ = ZAKLAD, misto = { x: 0, y: 0, z: 0, smer: 0 }) {
  return {
    typ, x: misto.x, y: misto.y ?? 0, z: misto.z, vy: 0, smer: misto.smer, pohyb: misto.smer, rychlost: 0,
    drift: 0, naboj: 0, stupen: 0, turbo: 0, turboSila: 0, nitro: 0.35, nitroJede: false, veVzduchu: 0, mimo: false,
    smyk: 0, naraz: 0, misto: null, zataceniTed: 0, udalosti: [],
  };
}

const vektor = (a) => [Math.sin(a.pohyb) * a.rychlost, Math.cos(a.pohyb) * a.rychlost];
function zVektoru(a, vx, vz) {
  const r = Math.hypot(vx, vz);
  if (r < 0.01) { a.rychlost = 0; a.pohyb = a.smer; return; }
  const p = Math.atan2(vx, vz);
  if (Math.abs(uhel(p - a.smer)) > 1.9) { a.rychlost = -r; a.pohyb = uhel(p + Math.PI); } else { a.rychlost = r; a.pohyb = p; }
}

/** Zapálí turbo (z driftu, startu nebo šipky na trati). */
export function zapalTurbo(a, sekund, stupen = 1) {
  a.turbo = Math.max(a.turbo, sekund);
  a.turboSila = Math.max(a.turboSila, stupen);
  a.udalosti.push({ typ: 'turbo', stupen });
}

/**
 * Jeden krok fyziky.
 * @param vstup {{plyn:number, brzda:number, zatac:number, drift:boolean, nitro:boolean}} zatac: -1 vlevo, +1 vpravo
 */
export function krokAuta(a, vstup, trat, dt) {
  const T = a.typ, m0 = a.misto ?? trat.najdi(a.x, a.z);
  const zem = a.veVzduchu < 0.08;
  a.zataceniTed += (vstup.zatac - a.zataceniTed) * tlum(vstup.zatac === 0 ? 14 : 10, dt);
  const zat = a.zataceniTed, r = Math.abs(a.rychlost);

  // --- drift: začne v zatáčení se stisknutým tlačítkem, směr se pak drží, zatáčením se jen utahuje nebo povoluje
  if (!a.drift && vstup.drift && zem && a.rychlost > 15 && Math.abs(vstup.zatac) > 0.25) {
    a.drift = Math.sign(vstup.zatac); a.naboj = 0; a.stupen = 0;
    a.udalosti.push({ typ: 'drift' });
  }
  if (a.drift && (!vstup.drift || a.rychlost < 11)) {
    if (a.stupen > 0 && a.rychlost >= 11) {
      zapalTurbo(a, TURBO[a.stupen], a.stupen);
      a.nitro = Math.min(1, a.nitro + 0.09 * a.stupen);
    }
    a.drift = 0; a.naboj = 0; a.stupen = 0;
  }

  // --- zatáčení
  let toc;
  if (a.drift) {
    toc = a.drift * (1.02 + 0.72 * zat * a.drift) * (0.75 + 0.25 * hladce(15, 40, r));
  } else {
    const nabeh = omez(r / 11, 0, 1), vRychlosti = 1 - 0.42 * omez(r / T.max, 0, 1);
    toc = zat * T.zataceni * nabeh * vRychlosti * (a.rychlost < 0 ? -1 : 1);
  }
  if (!zem) toc *= 0.35;
  a.smer = uhel(a.smer - toc * dt);

  // --- smyk: směr pohybu dohání kapotu
  const pril = !zem ? 0.4 : a.drift ? T.driftPrilnavost : a.mimo ? T.prilnavost * 0.55 : T.prilnavost;
  a.pohyb = uhel(a.pohyb + uhel(a.smer - a.pohyb) * tlum(pril, dt));
  a.smyk = uhel(a.smer - a.pohyb);
  if (a.drift && zem) {
    a.naboj += dt * (0.55 + Math.min(0.75, Math.abs(a.smyk) * 1.6)) * (a.mimo ? 0.3 : 1);
    const st = STUPNE.filter((x) => a.naboj >= x).length;
    if (st > a.stupen) { a.stupen = st; a.udalosti.push({ typ: 'stupen', stupen: st }); }
  }

  // --- podélná síla
  a.nitroJede = !!vstup.nitro && a.nitro > 0 && vstup.plyn > 0;
  if (a.nitroJede) a.nitro = Math.max(0, a.nitro - dt * 0.36);
  a.turbo = Math.max(0, a.turbo - dt);
  if (a.turbo === 0) a.turboSila = 0;
  const pohon = a.turbo > 0 || a.nitroJede;
  let max = T.max * (a.nitroJede ? 1.3 : 1) * (a.turbo > 0 ? 1.12 + 0.05 * a.turboSila : 1);
  max = Math.min(max, T.max * 1.42);
  if (a.mimo && zem) max *= pohon ? 0.72 : 0.42;
  if (zem) {
    if (vstup.plyn > 0 && a.rychlost > -0.5) {
      const zbyva = 1 - omez(a.rychlost / max, 0, 1) ** 2;
      a.rychlost += (T.zrychleni * vstup.plyn * zbyva + (pohon ? 26 * zbyva + 5 : 0)) * dt;
    } else if (vstup.plyn > 0) a.rychlost += T.brzdy * dt;
    if (vstup.brzda > 0) {
      if (a.rychlost > 0.5) a.rychlost = Math.max(0, a.rychlost - T.brzdy * vstup.brzda * dt);
      else a.rychlost = Math.max(-13, a.rychlost - 15 * vstup.brzda * dt);
    }
    if (!vstup.plyn && !vstup.brzda) a.rychlost -= Math.sign(a.rychlost) * Math.min(Math.abs(a.rychlost), (3.5 + r * 0.16) * dt);
    if (a.rychlost > max) a.rychlost += (max - a.rychlost) * tlum(a.mimo ? 3.2 : 1.1, dt);
    a.rychlost *= 1 - Math.min(0.5, Math.abs(Math.sin(a.smyk)) * (a.drift ? 0.16 : 0.5) * dt);
    a.rychlost -= m0.sklon * 7 * dt * (Math.cos(a.pohyb) * m0.tz + Math.sin(a.pohyb) * m0.tx);
  }

  // --- pohyb a mantinel
  const [vx, vz] = vektor(a);
  a.x += vx * dt; a.z += vz * dt;
  let m = trat.najdi(a.x, a.z, m0.i);
  const lim = m.sirka / 2 + trat.okraj - POLOMER;
  a.naraz = Math.max(0, a.naraz - dt * 3);
  if (Math.abs(m.bok) > lim) {
    const strana = Math.sign(m.bok), zpet = Math.abs(m.bok) - lim;
    a.x -= m.nx * strana * zpet; a.z -= m.nz * strana * zpet;
    const ven = (vx * m.nx + vz * m.nz) * strana;
    if (ven > 0) {
      const tece = vx * m.tx + vz * m.tz;
      zVektoru(a, m.tx * tece * 0.94 - m.nx * strana * ven * 0.28, m.tz * tece * 0.94 - m.nz * strana * ven * 0.28);
      // kapota se kousek natočí podél zdi, ať se auto nezasekne čelem
      const podel = Math.atan2(m.tx * Math.sign(tece || 1), m.tz * Math.sign(tece || 1));
      a.smer = uhel(a.smer + uhel(podel - a.smer) * tlum(5, dt));
      if (ven > 4) { a.naraz = Math.min(1, ven / 22); a.udalosti.push({ typ: 'naraz', sila: ven }); if (ven > 9) { a.drift = 0; a.naboj = 0; a.stupen = 0; } }
    }
    m = trat.najdi(a.x, a.z, m.i);
  }
  a.misto = m;
  a.mimo = Math.abs(m.bok) > m.sirka / 2 + 0.6;

  // --- výška a skoky
  const podelSklon = m.sklon * (Math.sin(a.pohyb) * m.tx + Math.cos(a.pohyb) * m.tz) * a.rychlost;
  a.vy -= G * dt;
  a.y += a.vy * dt;
  if (a.y <= m.y || (a.veVzduchu === 0 && a.y - m.y < 0.14)) {
    if (a.veVzduchu > 0.35) a.udalosti.push({ typ: 'dopad', cas: a.veVzduchu });
    a.y = m.y; a.vy = podelSklon; a.veVzduchu = 0;
  } else a.veVzduchu += dt;
  return a;
}

/** Srážka dvou aut jako dvou koulí. Těžší auto se odsune míň. */
export function srazka(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = POLOMER * 2;
  if (d >= min || d === 0 || Math.abs(a.y - b.y) > 2) return false;
  const nx = dx / d, nz = dz / d, wa = b.typ.vaha / (a.typ.vaha + b.typ.vaha), pr = min - d;
  a.x -= nx * pr * wa; a.z -= nz * pr * wa;
  b.x += nx * pr * (1 - wa); b.z += nz * pr * (1 - wa);
  const [ax, az] = vektor(a), [bx, bz] = vektor(b);
  const proti = (ax - bx) * nx + (az - bz) * nz;
  if (proti <= 0) return true;
  const j = proti * 1.25;
  zVektoru(a, ax - nx * j * wa, az - nz * j * wa);
  zVektoru(b, bx + nx * j * (1 - wa), bz + nz * j * (1 - wa));
  if (proti > 5) { a.udalosti.push({ typ: 'tuk', sila: proti }); b.udalosti.push({ typ: 'tuk', sila: proti }); }
  return true;
}
