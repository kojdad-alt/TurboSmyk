// Arkádová fyzika auta. Žádné DOM ani three.js: stejný kód pohání hráče, soupeře i testy v Node.
// Auto má směr kapoty (smer) a směr pohybu (pohyb). Rozdíl = smyk. Přilnavost říká, jak rychle se pohyb srovná s kapotou.
import { omez, uhel, tlum, hladce, michej } from './matika.js';

export const G = 30;
export const POLOMER = 1.55;
/** Auto se s ostatními sráží jako dva kruhy (předek a záď), takže se nezaklíní do sebe a bokem se vejde i do těsné mezery. */
export const KRUHY = { posun: 1.12, polomer: 1.04 };
/** Kolik náboje driftu je potřeba na 1., 2. a 3. stupeň turba a jak dlouho turbo trvá. */
export const STUPNE = [0.65, 1.45, 2.5];
export const TURBO = [0, 0.7, 1.25, 2.0];

/** Zatáčení v driftu (rad/s): základ a o kolik ho volant utáhne nebo povolí. */
export const DRIFT = { zaklad: 1.02, volant: 0.72 };
/** Jak ochotně zatáčí auto bez driftu při dané rychlosti (rad/s na plný volant). */
export const zataceniPri = (T, r) => T.zataceni * omez(r / 11, 0, 1) * (1 - 0.42 * omez(r / T.max, 0, 1));

export const ZAKLAD = {
  id: 'zaklad', max: 58, zrychleni: 27, brzdy: 46, zataceni: 1.75, prilnavost: 9, driftPrilnavost: 3.3, vaha: 1,
};

export function noveAuto(typ = ZAKLAD, misto = { x: 0, y: 0, z: 0, smer: 0 }) {
  return {
    typ, x: misto.x, y: misto.y ?? 0, z: misto.z, vy: 0, smer: misto.smer, pohyb: misto.smer, rychlost: 0,
    drift: 0, naboj: 0, stupen: 0, turbo: 0, turboSila: 0, nitro: 0.35, nitroJede: false, veVzduchu: 0, mimo: false,
    smyk: 0, prilTed: typ.prilnavost, povrch: 1, rotace: 0, vak: 0, vakTah: 0, naraz: 0, misto: null, zataceniTed: 0, udalosti: [],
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
export function zapalTurbo(a, sekund, stupen = 1, zdroj = 'drift') {
  a.turbo = Math.max(a.turbo, sekund);
  a.turboSila = Math.max(a.turboSila, stupen);
  a.udalosti.push({ typ: 'turbo', stupen, zdroj });
}

/**
 * Jeden krok fyziky.
 * @param vstup {{plyn:number, brzda:number, zatac:number, drift:boolean, nitro:boolean}} zatac: -1 vlevo, +1 vpravo
 */
export function krokAuta(a, vstup, trat, dt) {
  const T = a.typ, m0 = a.misto ?? trat.najdi(a.x, a.z);
  const zem = a.veVzduchu < 0.08;
  a.zataceniTed += (vstup.zatac - a.zataceniTed) * tlum(vstup.zatac === 0 ? 14 : 10, dt);
  const zat = a.zataceniTed, r = Math.abs(a.rychlost), povrch = (m0.povrch ?? 1) * a.povrch;

  // --- drift: začne v zatáčení se stisknutým tlačítkem, směr se pak drží, zatáčením se jen utahuje nebo povoluje
  if (!a.drift && vstup.drift && zem && a.rychlost > 15 && Math.abs(vstup.zatac) > 0.25) {
    a.drift = Math.sign(vstup.zatac); a.naboj = 0; a.stupen = 0;
    a.rotace += a.drift * 0.9;   // škubnutí volantem: záď se utrhne hned, ne až za půl vteřiny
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
    toc = a.drift * (T.driftToceni ?? 1) * (DRIFT.zaklad + DRIFT.volant * zat * a.drift) * (0.75 + 0.25 * hladce(15, 40, r));
  } else toc = zat * zataceniPri(T, r) * (a.rychlost < 0 ? -1 : 1);
  if (!zem) toc *= 0.35;
  a.smer = uhel(a.smer - (toc + a.rotace) * dt);
  a.rotace -= a.rotace * tlum(7, dt);

  // --- smyk: směr pohybu dohání kapotu. Přilnavost se mění plynule: při vjezdu do driftu by auto jinak
  // na chvíli přestalo zatáčet a po puštění by sebou trhlo.
  a.prilTed += ((a.drift ? T.driftPrilnavost : T.prilnavost) - a.prilTed) * tlum(a.drift ? 5 : 6, dt);
  const teren = T.teren ?? 0, pril = !zem ? 0.4 : a.mimo && !a.drift ? a.prilTed * michej(0.55, 0.9, teren) : a.prilTed;
  // na ledu se kapota točí stejně ochotně, ale dráha ji dohání pomalu; drift tam nesmí utéct úplně
  a.pohyb = uhel(a.pohyb + uhel(a.smer - a.pohyb) * tlum(zem ? pril * (a.drift ? michej(0.45, 1, povrch) : povrch) : pril, dt));
  a.smyk = uhel(a.smer - a.pohyb);
  if (a.drift && zem) {
    a.naboj += dt * (0.55 + Math.min(0.75, Math.abs(a.smyk) * 1.6)) * (a.mimo ? 0.3 : 1) * (T.nabijeni ?? 1);
    const st = STUPNE.filter((x) => a.naboj >= x).length;
    if (st > a.stupen) { a.stupen = st; a.udalosti.push({ typ: 'stupen', stupen: st }); }
  }

  // --- podélná síla
  a.nitroJede = !!vstup.nitro && a.nitro > 0 && vstup.plyn > 0;
  if (a.nitroJede) a.nitro = Math.max(0, a.nitro - dt * 0.36);
  a.turbo = Math.max(0, a.turbo - dt);
  if (a.turbo === 0) a.turboSila = 0;
  a.vakTah = Math.max(0, a.vakTah - dt);
  const pohon = a.turbo > 0 || a.nitroJede || a.vakTah > 0;
  let max = T.max * (a.nitroJede ? 1.3 : 1) * (a.turbo > 0 ? 1.12 + 0.05 * a.turboSila : 1) * (a.vakTah > 0 ? 1.13 : 1 + 0.03 * a.vak);
  max = Math.min(max, T.max * 1.42);
  // kousek kola v trávě jen přibrzdí, naplno zpomaluje až jízda hluboko mimo
  const hloubka = hladce(0.4, 3.4, Math.abs(m0.bok) - m0.sirka / 2);
  if (a.mimo && zem) max *= 1 - (pohon ? 0.28 : 0.58) * (0.3 + 0.7 * hloubka) * (1 - teren);
  if (zem) {
    if (vstup.plyn > 0 && a.rychlost > -0.5) {
      const zbyva = 1 - omez(a.rychlost / max, 0, 1) ** 2;
      a.rychlost += (T.zrychleni * vstup.plyn * zbyva * michej(0.45, 1, povrch) + (pohon ? 26 * zbyva + 5 : 0)) * dt;
    } else if (vstup.plyn > 0) a.rychlost += T.brzdy * dt;
    if (vstup.brzda > 0) {
      if (a.rychlost > 0.5) a.rychlost = Math.max(0, a.rychlost - T.brzdy * povrch * vstup.brzda * dt);
      else a.rychlost = Math.max(-13, a.rychlost - 15 * vstup.brzda * dt);
    }
    if (!vstup.plyn && !vstup.brzda) a.rychlost -= Math.sign(a.rychlost) * Math.min(Math.abs(a.rychlost), (3.5 + r * 0.16) * dt);
    if (a.rychlost > max) a.rychlost += (max - a.rychlost) * tlum(a.mimo ? 2.6 : 1.1, dt);
    // zatáčení bez driftu ubírá rychlost, v driftu skoro ne: proto se vyplatí driftovat
    a.rychlost *= 1 - (a.drift ? 0.16 * Math.abs(Math.sin(a.smyk)) : 0.17 * zat * zat * omez(r / T.max, 0, 1) + 0.3 * Math.abs(Math.sin(a.smyk))) * dt;
    a.rychlost -= m0.sklon * 7 * dt * (Math.cos(a.pohyb) * m0.tz + Math.sin(a.pohyb) * m0.tx);
  }

  // --- pohyb a mantinel
  const [vx, vz] = vektor(a);
  a.x += vx * dt; a.z += vz * dt;
  let m = trat.najdi(a.x, a.z, m0.i);
  const lim = m.sirka / 2 + m.okraj - POLOMER;
  a.naraz = Math.max(0, a.naraz - dt * 3);
  if (Math.abs(m.bok) > lim) {
    const strana = Math.sign(m.bok), zpet = Math.abs(m.bok) - lim;
    a.x -= m.nx * strana * zpet; a.z -= m.nz * strana * zpet;
    const ven = (vx * m.nx + vz * m.nz) * strana;
    if (ven > 0) {
      const tece = vx * m.tx + vz * m.tz, kam = tece < -0.4 * ven ? -1 : 1, kZdi = uhel(Math.atan2(m.tx * kam, m.tz * kam) - a.smer);
      // tření bere rychlost podle toho, jak kolmo auto narazí; opřít se o svodidlo zpomalí jen trochu
      const zbyde = Math.sign(tece) * Math.max(0, Math.abs(tece) - ven * 0.32 - 6 * dt), odraz = ven > 5 ? ven * 0.24 : 0;
      zVektoru(a, m.tx * zbyde - m.nx * strana * odraz, m.tz * zbyde - m.nz * strana * odraz);
      // kapota se srovná podél zdi, aby auto nezůstalo zapíchnuté čelem; po tvrdém nárazu se dotočí i v odrazu
      a.smer = uhel(a.smer + kZdi * tlum(8, dt));
      if (ven > 4) {
        a.rotace = -kZdi * Math.min(1, ven / 24) * 4.6;
        a.naraz = Math.min(1, ven / 22); a.udalosti.push({ typ: 'naraz', sila: ven });
        if (ven > 9) { a.drift = 0; a.naboj = 0; a.stupen = 0; }
      }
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

/** Srážka dvou aut. Těžší auto se odsune míň; rána mimo střed auto trochu natočí. */
export function srazka(a, b) {
  if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 9 || Math.abs(a.y - b.y) > 2) return false;
  const { posun, polomer } = KRUHY, as = Math.sin(a.smer), ac = Math.cos(a.smer), bs = Math.sin(b.smer), bc = Math.cos(b.smer);
  let nej = polomer * 2, nx = 0, nz = 0, ka = 0, kb = 0;
  for (const i of [posun, -posun]) for (const k of [posun, -posun]) {
    const x = b.x + bs * k - a.x - as * i, z = b.z + bc * k - a.z - ac * i, d = Math.hypot(x, z);
    if (d < nej && d > 0) { nej = d; nx = x / d; nz = z / d; ka = i; kb = k; }
  }
  if (!ka) return false;
  const wa = b.typ.vaha / (a.typ.vaha + b.typ.vaha), pr = polomer * 2 - nej;
  a.x -= nx * pr * wa; a.z -= nz * pr * wa;
  b.x += nx * pr * (1 - wa); b.z += nz * pr * (1 - wa);
  const [ax, az] = vektor(a), [bx, bz] = vektor(b);
  const proti = (ax - bx) * nx + (az - bz) * nz;
  if (proti <= 0) return true;
  const j = proti * 1.25;
  zVektoru(a, ax - nx * j * wa, az - nz * j * wa);
  zVektoru(b, bx + nx * j * (1 - wa), bz + nz * j * (1 - wa));
  // rameno síly: ťuknutí do rohu natočí, čelní rána do zadku ne
  a.rotace = omez(a.rotace + (nx * ac - nz * as) * ka * j * wa * 0.11, -1.4, 1.4);
  b.rotace = omez(b.rotace - (nx * bc - nz * bs) * kb * j * (1 - wa) * 0.11, -1.4, 1.4);
  if (proti > 5) { a.udalosti.push({ typ: 'tuk', sila: proti }); b.udalosti.push({ typ: 'tuk', sila: proti }); }
  return true;
}
