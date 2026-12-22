// Vibrace gamepadu a telefonu. Telefon umí jen zapnuto a vypnuto, sílu tam nahrazuje délka.
import { nastaveni } from './nastaveni.js';
import { omez } from './jadro/matika.js';

/** Co udělá která událost: ms, silny (pomalý motor, rány) a slaby (rychlý motor, brnění), telefon v ms. */
export function chveni(u) {
  switch (u.typ) {
    case 'naraz': case 'tuk': { if (!(u.sila > 4)) return null; const s = omez(u.sila / 26, 0.15, 1); return { ms: 90 + 150 * s, silny: s, slaby: s * 0.5, telefon: Math.round(15 + 55 * s) }; }
    case 'turbo': return { ms: 160 + 110 * u.stupen, silny: 0.25 + 0.2 * u.stupen, slaby: 0.35 + 0.2 * u.stupen, telefon: 20 + 16 * u.stupen };
    case 'stupen': return { ms: 45, silny: 0, slaby: 0.25 + 0.2 * u.stupen, telefon: 6 + 5 * u.stupen };   // cvaknutí, když jiskry změní barvu
    case 'dopad': return { ms: 130, silny: 0.55, slaby: 0.2, telefon: 28 };
    case 'nitro': return { ms: 70, silny: 0, slaby: 0.45, telefon: 14 };
    case 'start': return { ms: 180, silny: 0.4, slaby: 0.4, telefon: 30 };
    default: return null;
  }
}

/** @param ovl ovládání: podle něj se pozná, jestli hráč drží gamepad, nebo se dotýká displeje */
export function vytvorVibrace(ovl) {
  let do_ = 0, sila = 0;
  function pust(v) {
    if (!v || !nastaveni.vibrace) return;
    const ted = performance.now(), s = v.silny + v.slaby;
    if (ted < do_ && s < sila) return;   // tření o svodidlo nesmí přebít ránu, která ještě doznívá
    const pad = ovl.pad();
    if (pad) pad.vibrationActuator?.playEffect?.('dual-rumble', { startDelay: 0, duration: v.ms, strongMagnitude: Math.min(1, v.silny), weakMagnitude: Math.min(1, v.slaby) })?.catch?.(() => {});
    else if (ovl.dotykem()) navigator.vibrate?.(v.telefon);
    else return;
    do_ = ted + v.ms; sila = s;
  }
  return { udalost: (u) => pust(chveni(u)), ukazka: () => pust(chveni({ typ: 'turbo', stupen: 3 })) };
}
