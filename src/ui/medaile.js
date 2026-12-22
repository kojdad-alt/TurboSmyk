// Medaile kreslená jako low-poly mince na stužce. 1 = bronz, 2 = stříbro, 3 = zlato, 0 = prázdné místo.
const KOV = { 1: ['#f3b587', '#c97a42', '#8d4a1f'], 2: ['#ffffff', '#c3ccd8', '#838e9e'], 3: ['#ffe88a', '#ffc21a', '#c07c00'] };
/** Sytější odstíny pro průsvitného ducha ve scéně. */
export const KOV_DUCHA = ['#fff', '#d9691e', '#a9bdd6', '#ffb300'];
export const BARVA_MEDAILE = ['#fff', '#e79a62', '#dfe6ef', 'var(--zluta)'];

const roh = (r, i, n = 8, od = Math.PI / 8) => `${(24 + r * Math.sin(od + (i * 2 * Math.PI) / n)).toFixed(1)},${(36 - r * Math.cos(od + (i * 2 * Math.PI) / n)).toFixed(1)}`;
const HVEZDA = Array.from({ length: 10 }, (_, i) => roh(i % 2 ? 4.1 : 9.2, i, 10, 0)).join(' ');
export function medaile(stupen, trida = '') {
  const k = KOV[stupen];
  if (!k) return `<svg class="medaile prazdna ${trida}" viewBox="0 0 48 56" aria-hidden="true"><polygon points="${Array.from({ length: 8 }, (_, i) => roh(16, i)).join(' ')}" fill="rgba(12,14,20,.35)" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3" opacity=".6"/></svg>`;
  // osm plošek okraje, každá jinak osvětlená, uprostřed líc s hvězdou
  const plosky = Array.from({ length: 8 }, (_, i) => `<polygon points="${roh(18, i)} ${roh(18, i + 1)} ${roh(13.4, i + 1)} ${roh(13.4, i)}" fill="${[k[0], k[1], k[2], k[2], k[2], k[1], k[0], '#fff'][i]}"/>`).join('');
  return `<svg class="medaile ${trida}" viewBox="0 0 48 56" aria-hidden="true"><path d="M10 0h12l8 20H18z" fill="#e5383b"/><path d="M38 0H26l-8 20h12z" fill="#fff"/><path d="M38 0h-5l-8 20h5z" fill="#1e90ff"/>${plosky}<polygon points="${Array.from({ length: 8 }, (_, i) => roh(13.4, i)).join(' ')}" fill="${k[1]}"/><polygon points="${HVEZDA}" fill="${k[0]}"/></svg>`;
}
