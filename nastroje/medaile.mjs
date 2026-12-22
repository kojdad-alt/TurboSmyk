// Spočítá časy na medaile pro všechny tratě a uloží je do src/data/medaile.js: node nastroje/medaile.mjs
// Spusť po přidání nebo úpravě trati a po změně fyziky. Hra funguje i bez toho, jen si časy spočítá až v prohlížeči.
import fs from 'node:fs'; import path from 'node:path';
import { vytvorTrat } from '../src/jadro/trat.js';
import { spocitejMedaile } from '../src/jadro/medaile.js';
import { TRATE } from '../src/data/trate.js';
const radky = TRATE.map((def) => { const m = spocitejMedaile(vytvorTrat(def)); console.log(`${def.id}: bronz ${m.casy[0]} s, stříbro ${m.casy[1]} s, zlato ${m.casy[2]} s`); return `  ${JSON.stringify(def.id)}: { otisk: '${m.otisk}', casy: [${m.casy.join(', ')}] },\n`; });
fs.writeFileSync(path.join(import.meta.dirname, '../src/data/medaile.js'), `// Časy na kolo pro bronz, stříbro a zlato. Vygenerováno: node nastroje/medaile.mjs\nexport const MEDAILE = {\n${radky.join('')}};\n`);
