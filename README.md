# TurboSmyk

Arkádové 3D závody v prohlížeči. Driftuj v zatáčkách, nabíjej turbo a předjížděj. Zdarma, na počítači i na mobilu, nic se neinstaluje.

**[▶ Hrát](https://kojdad-alt.github.io/TurboSmyk/)**

![Závod na trati Slaná zátoka](docs/zavod.jpg)

## Ovládání

| | Klávesnice | Gamepad | Mobil |
|---|---|---|---|
| Řízení | šipky nebo WASD | levá páčka, RT, LT | šipky, posuvník nebo náklon, plyn drží sám |
| Drift | mezerník | A nebo RB | Drift |
| Nitro | Shift | X nebo B | Nitro |
| Kamera, pauza | C, P | Y, Start | ❚❚ |

Klávesy si můžeš změnit v Nastavení, záložka Ovládání. Hra umí česky a anglicky.

## Jak vyhrát

- **Drift:** drž ho, dokud jiskry nezmění barvu: modrá, oranžová, fialová. Čím déle vydržíš, tím větší turbo dostaneš po puštění. Za smyk jsou i body.
- **Raketový start:** plyn zmáčkni až chvilku po jedničce, na mobilu místo plynu chytni Drift.
- **Na trati:** šipky dají krátké turbo, modrý kanystr dolije nitro. Vteřinu těsně za soupeřem a vzduchový vak tě vtáhne dopředu.

## Co ve hře je

- **Pět tratí:** Slunečná smyčka, Neonová noc, Rudý kaňon, Ledový průsmyk a Slaná zátoka. Na některých občas prší a silnice klouže.
- **Závod:** pět soupeřů a tři obtížnosti. Na Pohodě vyhraje každý, kdo se naučí driftovat, na Legendách se zapotí i zkušený.
- **Na čas:** tři letmá kola proti vlastnímu duchovi a duchovi nejbližší medaile.
- **Šampionát:** všechny tratě za sebou, body za umístění, stupně vítězů. Ukládá se po každém závodě.
- **Šest aut:** hodný Cvrček, rallye Srnec, bugina Blecha, smykař Medojed, klín Břitva a dodávka Bochník. Kupují se za mince ze závodů, v garáži se dají přebarvit. Žádné skutečné peníze ve hře nejsou.
- **Bez internetu:** po prvním spuštění se hra uloží. V Nastavení je tlačítko **Nainstalovat hru**, na iPhonu ji přidáš přes Sdílet a Přidat na plochu.

## Pro vývojáře

Hra nemá žádné sestavování, stačí složku pustit přes libovolný webový server. Pravidla projektu jsou v [AGENTS.md](AGENTS.md).

- `src/jadro/`: fyzika, tratě, soupeři a pravidla. Bez grafiky, běží i v Node. `npm test` pustí testy.
- `src/kresleni/`: svět, auta a efekty v three.js. Všechny modely vznikají v kódu.
- `src/data/`: tratě, auta, obtížnosti a skladby. Nová trať nebo auto je jen nový záznam.
- `nastroje/`: `snimky.mjs` vyfotí hru a s `--vykon` změří kreslení, `obtiznost.mjs` ukáže, kolikátý dojede začátečník a kolikátý zkušený hráč, `vyvazeni.mjs` porovná auta, `medaile.mjs` po změně trati nebo fyziky přepočítá časy na medaile, `zvuky.mjs` změří hlasitost a ostrost zvuků i hudby a umí je uložit do WAV.

Používá [three.js](https://threejs.org) (licence MIT, viz `vendor/LICENSE-three.txt`).
