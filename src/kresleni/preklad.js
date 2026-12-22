// Překlad shaderů bokem. Každé prostředí má jiná světla, takže po výměně trati překládá karta většinu materiálů znovu.
// Kdyby se to nechalo na první snímek, obraz by na vteřinu i dvě zamrzl; takhle se to stihne za pruhem přes obraz.
const NEJDYL = 8000;   // kdyby se ovladač zasekl, ať se hráč do hry aspoň dostane

export function vytvorPreklad(r, scena, kamera) {
  let kolikaty = 0, bezi = false;
  return {
    /** Dokud se překládá, nemá se kreslit: první snímek by na zbytek čekal a všechno zdržel. */
    get bezi() { return bezi; },
    /** Slib, že je scéna připravená (i to, co je teď schované). */
    async hotovo() {
      const ja = ++kolikaty; bezi = true;
      let casovac = 0;
      try { await Promise.race([r.compileAsync(scena, kamera), new Promise((ok) => { casovac = setTimeout(ok, NEJDYL); })]); } catch { /* přeloží se až při kreslení */ }
      clearTimeout(casovac); if (ja === kolikaty) bezi = false;
    },
  };
}
