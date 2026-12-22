// Rozvede nastavení hráče do hry: hlasitosti, kvalitu, otřesy a klidnější pohyb.
import { pri, chceKlid } from './nastaveni.js';

export function propojNastaveni({ kamera, zvuk, kvalita }) {
  pri('hlasMotor', (v) => zvuk.hlasitost('motor', v)); pri('hlasEfekty', (v) => zvuk.hlasitost('efekty', v)); pri('hlasHudba', (v) => zvuk.hlasitost('hudba', v));
  pri('kvalita', (v) => kvalita.volba(v));
  pri('otresy', (v) => { kamera.otresy = v; });
  const klid = () => { kamera.klid = chceKlid(); document.body.classList.toggle('klid', kamera.klid); };
  pri('klid', klid); matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', klid);
}
