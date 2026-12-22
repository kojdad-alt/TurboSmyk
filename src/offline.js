// Instalace hry a hraní bez internetu. Co přesně se ukládá a proč se nemůže zaseknout stará verze, je popsané v sw.js.
const dotaz = new URLSearchParams(location.search);
let vyzva = null, hotovo = false; const hlidaci = [];
const dej = () => hlidaci.forEach((f) => f());
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); vyzva = e; dej(); });
addEventListener('appinstalled', () => { vyzva = null; dej(); });

const nainstalovana = () => ['fullscreen', 'standalone'].some((d) => matchMedia(`(display-mode: ${d})`).matches) && !document.fullscreenElement;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const offline = {
  /** Je hra celá uložená v zařízení? */ get hotovo() { return hotovo; },
  /** 'tlacitko' = prohlížeč umí instalaci nabídnout, 'rucne' = iPhone, kde se přidává ze sdílení, '' = není co nabízet. */
  get instalace() { return nainstalovana() ? '' : vyzva ? 'tlacitko' : iphone() ? 'rucne' : ''; },
  async nainstaluj() { const v = vyzva; vyzva = null; await v?.prompt(); dej(); },
  priZmene(f) { hlidaci.push(f); },
};

/** Volá se, až když hra opravdu běží: uloží se tím jen verze, která jde spustit. */
export function zapniOffline() {
  const doma = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!('serviceWorker' in navigator) || (doma && !dotaz.has('offline'))) return;
  setTimeout(async () => {
    try {
      // na opakovanou registraci se nečeká: Chrome ji umí podržet, dokud hledá novější sw.js, a hra by se neuložila
      const S = navigator.serviceWorker, reg = S.register('sw.js', { updateViaCache: 'none' }); if (!S.controller) await reg; else reg.catch(() => {});
      const komu = S.controller ?? (await S.ready).active, zaklad = new URL('./', location.href).href, k = new MessageChannel();
      const nactene = performance.getEntriesByType('resource').map((r) => r.name.split(/[?#]/)[0]).filter((u) => u.startsWith(zaklad) && !u.endsWith('/sw.js'));
      const odkazy = [...document.querySelectorAll('link[href]')].map((l) => l.href);
      k.port1.onmessage = (e) => { hotovo = e.data; dej(); };
      komu.postMessage({ typ: 'uloz', soubory: [...new Set([zaklad, ...odkazy, ...nactene])] }, [k.port2]);
    } catch { /* bez zásoby se hraje dál, jen je potřeba internet */ }
  }, 2500);
}
