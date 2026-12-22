// Body za smyk: čím rychleji a čím víc bokem, tím víc bodů. Drifty krátce po sobě tvoří řetěz a každý další zvedne násobič.
// Řetěz se připíše, až když skončí. Tvrdý náraz do svodidla násobič shodí, proto se vyplatí nepřehánět to.
import { omez } from './matika.js';

/** okno = kolik vteřin je na navázání dalšího driftu, zapocet = jak dlouhý drift se počítá, naraz = síla rány, která řetěz rozbije */
export const SMYK = { okno: 2.4, zapocet: 0.35, nejvic: 6, naraz: 7 };

export const novySmyk = () => ({ celkem: 0, retez: 0, nasobic: 0, zbyva: 0, kus: 0, kusBody: 0, nejRetez: 0, driftu: 0 });

function zapis(s, jezdec, udalosti, druh) {
  const body = Math.round(s.retez * (druh === 'rozbity' ? 1 : s.nasobic));
  s.celkem += body; s.nejRetez = Math.max(s.nejRetez, body);
  udalosti.push({ typ: 'smyk', druh, jezdec, body, nasobic: s.nasobic });
  s.retez = 0; s.nasobic = 0; s.zbyva = 0; s.kus = 0; s.kusBody = 0;
}

export function krokSmyku(jezdci, udalosti, dt) {
  for (const j of jezdci) {
    const s = j.smykBody, a = j.auto;
    if (j.cil) { if (s.retez) zapis(s, j, udalosti, 'konec'); continue; }
    if (s.retez && a.udalosti.some((u) => u.typ === 'naraz' && u.sila > SMYK.naraz)) { zapis(s, j, udalosti, 'rozbity'); continue; }
    if (a.drift && !a.mimo && a.veVzduchu < 0.1) {
      const body = dt * a.rychlost * (0.5 + 2.4 * omez(Math.abs(a.smyk), 0, 0.6)), pred = s.kus;
      s.kus += dt;
      // ťuknutí do driftu se nepočítá, jinak by šlo násobič vyklikat na rovince
      if (s.kus < SMYK.zapocet) { s.kusBody += body; if (s.retez) s.zbyva -= dt; } else {
        if (pred < SMYK.zapocet) { s.driftu++; s.nasobic = Math.min(SMYK.nejvic, s.nasobic + 1); s.retez += s.kusBody; s.kusBody = 0; udalosti.push({ typ: 'smyk', druh: 'drift', jezdec: j, body: 0, nasobic: s.nasobic }); }
        s.retez += body; s.zbyva = SMYK.okno;
      }
    } else {
      if (!a.drift) { s.kus = 0; s.kusBody = 0; }
      if (s.retez) s.zbyva -= dt;
    }
    if (s.retez && s.zbyva <= 0) zapis(s, j, udalosti, 'konec');
  }
}
