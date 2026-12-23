# Pravidla pro úpravy

## Jak je hra poskládaná

- `src/jadro/` je čistá logika bez DOM a three.js. Musí běžet v Node a být opakovatelná: žádné `Math.random()` ani `Date`, jen `nahoda(seminko)`. Krok je vždy 1/60 s.
- `src/kresleni/` jen čte stav jádra a kreslí. Nikdy ho nemění.
- `src/ui/` je HTML a CSS nad plátnem. `src/main.js` všechno spojuje, drž ho krátký: novou věc dej do vlastního modulu a do `main.js` přidej jen pár řádků.
- `src/data/` jsou tratě, auta a další obsah. Nový obsah má být nový záznam, ne nová větev v kódu.
- Prostředí trati: barvy a světlo jsou záznam v `src/kresleni/barvy.js`, stavby navíc (mrakodrapy, tunel, déšť) moduly v `src/kresleni/prostredi/` zapsané v jeho `index.js`. Zvláštní kusy trati (most, tunel) jsou `useky` v datech trati. Trať doladíš přes `node nastroje/trat.mjs <id>` a `snimky.mjs --mista=120,480`.
- Souřadnice: `x`, `z` půdorys, `y` výška, směr `h` míří na `(sin h, cos h)`. Kladný `bok` i kladná `krivost` znamenají vlevo. Vstup `zatac` je +1 vpravo.

## Pravidla

- Žádné sestavování, žádné závislosti za běhu kromě `vendor/three.min.js`. Žádné stahované obrázky, modely, písma ani nahrávky, všechno vzniká v kódu.
- Všechno vlastní: žádná jména, postavy, tratě ani vzhled z existujících her.
- Texty pro hráče patří do `src/texty/cs.js` a `en.js` (vždy do obou), kód je bere přes `t('klíč')`.
- Komentáře a názvy česky, jako ve zbytku kódu. Komentář vysvětluje proč, ne co.
- Hra musí jít ovládat klávesnicí, gamepadem i dotykem a musí se vejít na mobil na šířku (844×390).
- Volby hráče (hlasitost, kvalita, otřesy, méně pohybu) jsou v `src/nastaveni.js`: čti `nastaveni.x`, měň přes `zmen`, sleduj přes `pri`. Nová volba je záznam ve `VOLBY` a řádek ve `STRANKY` (`src/ui/nastaveni.js`).
- Jazyk se přepíná za běhu. Text, který se sám nepřekresluje (třeba popisek v HUD), má `data-t="klíč"`. Pohybové efekty v CSS vypni pro `body.klid`.
- Hromadné ozdoby (`InstancedMesh`) označ `userData.ozdoba = true`, nižší kvalita jich kreslí míň.
- Hra funguje bez internetu (`sw.js`). Seznam souborů ani číslo verze se neudržuje, uloží se to, co se při startu opravdu načetlo. Proto se všechno načítá hned na začátku, žádné `import()` za běhu.
- Zvuky musí být měkké a v pozadí: žádné vlny `square` a `sawtooth` nahlas, tóny pod 1 kHz, časté zvuky tiše a s brzdou proti opakování. Hudba je klidné pozadí: jen sinus a trojúhelník, tempo do 120, melodie nejvýš po D5 a mezi díly s melodií díl bez ní. Po změně spusť `node nastroje/zvuky.mjs`, limity hlídá sám: „ostrost“ do 10 % (hudba do 5 %), stálé zvuky pod −30 dB(A), jednorázové pod −20, hudba pod −38.
- Uložená data mají předponu `smyk.` a stará uložená data se nesmí rozbít.
- Za jízdy nealokovat v každém snímku velké objekty. Do 200 kreslicích volání a 250 tisíc trojúhelníků, hlídá to `node nastroje/snimky.mjs --vykon`.

## Než pošleš PR

1. `npm test` projde. Nová logika v jádru má vlastní test v `tests/<modul>.test.mjs`.
2. `node nastroje/snimky.mjs snimky` skončí s „konzole bez chyb“ a snímky si prohlédni.
3. Jeden PR = jedna funkce, kterou hráč pozná, nebo jedna oprava. Titulek česky, v popisu co to dá hráči.
