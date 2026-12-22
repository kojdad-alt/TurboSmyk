# TurboSmyk

Arkádové 3D závody v prohlížeči. Driftuj v zatáčkách, nabíjej turbo a předjížděj. Hraje se zdarma, na počítači i na mobilu, nic se neinstaluje.

**[▶ Hrát](https://kojdad-alt.github.io/TurboSmyk/)**

| | Klávesnice | Gamepad |
|---|---|---|
| Řízení | šipky nebo WASD | levá páčka, RT, LT |
| Drift | mezerník | A nebo RB |
| Nitro | Shift | X nebo B |
| Kamera, pauza | C, P | Y, Start |
| Zvuk a hudba | M | |

Klávesy si můžeš změnit v Nastavení, záložka Ovládání.

Přejezd šipek na trati dá krátké turbo, modrý kanystr dolije nitro a za chvíli se vrátí. Drž se vteřinu těsně za soupeřem a vzduchový vak tě vtáhne dopředu.

**Raketový start:** plyn zmáčkni až chvilku po jedničce, na mobilu místo plynu chytni Drift.

Drž drift, dokud jiskry nezmění barvu: modrá, oranžová, fialová. Čím déle vydržíš, tím větší turbo dostaneš po puštění. Za smyk jsou i body: drifty krátce po sobě zvedají násobič, náraz do svodidla ho shodí. Rekord se pamatuje pro každou trať.

## Na plochu a bez internetu

Po prvním spuštění se hra uloží a příště jede i bez připojení. V Nastavení je tlačítko **Nainstalovat hru**, na iPhonu ji přidáš přes Sdílet a Přidat na plochu. S internetem se vždycky načte nejnovější verze.

## Režimy

- **Závod:** pět soupeřů, tři obtížnosti.
- **Na čas:** prázdná trať a tři letmá kola. Nejlepší kolo se zapíše a příště jede proti tobě jako modrý průsvitný duch. Druhý duch v barvě kovu ukazuje tempo na nejbližší medaili, kterou ještě nemáš.
- **Šampionát:** všechny tratě za sebou se stejnými soupeři, body za umístění a nakonec stupně vítězů. Ukládá se po každém závodě, takže jde kdykoli odejít a pokračovat.

## Auta

| Auto | Čím vyniká |
|---|---|
| Cvrček | hodný hatchback na první závody |
| Srnec | rallye speciál, zkratka přes trávu ho nezpomalí |
| Blecha | lehká bugina s nejlepším výjezdem ze zatáček |
| Medojed | rychlý na rovince, v driftu nejširší skluz |
| Břitva | klín s nejvyšší rychlostí a přilnavostí, turbo nabíjí pomalu |
| Bochník | pekařská dodávka: těžká, ale turbo nabíjí jako nikdo |

Za závody dostáváš mince: za umístění, za body za smyk, za čistá kola, za první výhru na trati, za medaile a za pohár. V garáži za ně koupíš další auta. Cvrček je zdarma. Žádné skutečné peníze ve hře nejsou.

## Pro vývojáře

Hra nemá žádné sestavování, stačí složku pustit přes libovolný webový server.

- `src/jadro/`: fyzika, tratě, soupeři a pravidla závodu. Bez grafiky, běží i v Node.
- `src/kresleni/`: svět, auta a efekty v three.js. Všechny modely vznikají v kódu.
- `src/data/trate.js`: tratě jako seznam bodů. Nová trať je jen nový záznam.
- `src/garaz.js`: garáž, vybrané auto a jeho vzhled.
- `src/data/auta.js` a `modely.js`: jízdní vlastnosti a recept na vzhled každého auta. Po změně pusť `node nastroje/vyvazeni.mjs`.
- `src/jadro/odmeny.js`: za co jsou mince. `node nastroje/postup.mjs` spočítá, kdy si nový hráč na které auto vydělá.
- `npm test`: testy jádra, `node nastroje/trat.mjs`: přehled zatáček, `node nastroje/medaile.mjs`: přepočítá časy na medaile (po změně trati nebo fyziky).
- `src/hudba.js` a `src/data/skladby.js`: hudba hraná syntetizérem, noty jsou text. `node nastroje/hudba.mjs snimky` ji vykreslí do WAV a změří.

Používá [three.js](https://threejs.org) (licence MIT, viz `vendor/LICENSE-three.txt`).
