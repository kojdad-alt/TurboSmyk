# TurboSmyk

Arkádové 3D závody v prohlížeči. Driftuj v zatáčkách, nabíjej turbo a předjížděj. Hraje se zdarma, na počítači i na mobilu, nic se neinstaluje.

**[▶ Hrát](https://kojdad-alt.github.io/TurboSmyk/)**

| | Klávesnice | Gamepad |
|---|---|---|
| Řízení | šipky nebo WASD | levá páčka, RT, LT |
| Drift | mezerník | A nebo RB |
| Nitro | Shift | X nebo B |
| Kamera, pauza | C, P | Y, Start |

Drž drift, dokud jiskry nezmění barvu: modrá, oranžová, fialová. Čím déle vydržíš, tím větší turbo dostaneš po puštění.

## Pro vývojáře

Hra nemá žádné sestavování, stačí složku pustit přes libovolný webový server.

- `src/jadro/`: fyzika, tratě, soupeři a pravidla závodu. Bez grafiky, běží i v Node.
- `src/kresleni/`: svět, auta a efekty v three.js. Všechny modely vznikají v kódu.
- `src/data/trate.js`: tratě jako seznam bodů. Nová trať je jen nový záznam.
- `npm test`: testy jádra, `node nastroje/trat.mjs`: přehled zatáček.

Používá [three.js](https://threejs.org) (licence MIT, viz `vendor/LICENSE-three.txt`).
