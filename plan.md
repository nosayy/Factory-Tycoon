# FACTORY TYCOON — JEDINÝ PRACOVNÝ PLÁN

> **Účel:** stručne a pravdivo povedať, čo hra už obsahuje, čo ešte chýba a v akom poradí pokračovať. Tento súbor je pracovný plán, nie kronika každého commitu ani kompletná technická dokumentácia.
>
> **Repozitár:** `nosayy/Factory-Tycoon` · **Vetva:** `main` · **Aktualizované:** 9. 12. 2026  
> **Stav projektu:** aktívny vývoj prototypu AETHEL-4. Hra nie je dokončená ani pripravená na vydanie.

---

## 1. Vízia hry

Factory Tycoon je pokojná 2.5D izometrická sci-fi budovateľská hra. Hráč priamo ovláda inžiniera na planéte AETHEL-4, zbiera suroviny, opravuje základňu a postupne buduje automatizovanú továreň.

Hru tvoria tri piliere:
1. **Továreň:** ťažba, pásy, spracovanie, energia, sklady a optimalizácia.
2. **Prieskum a príbeh:** odomykanie sektorov, vzácne ložiská, úlohy a rádiové správy.
3. **Kolónia:** rozvoj základne a neskôr obyvatelia, profesie a osada.

Cieľová platforma je Android; telefón má prioritu, tablet a PC sú podporované. Online co-op je plánovaný pre dvoch hráčov (host + hosť).

**Zásady rozsahu**
- Základná hra je AETHEL-4. Ďalšia planéta a rozšírenia patria až po dokončení základnej hry.
- Nepridávať boj, nepriateľov ani survival mechaniky, ktoré nepatria do pokojnej budovateľskej vízie.
- Nepridávať do UI systémy, ktoré v hre reálne neexistujú.
- Prednosť má funkčný a zábavný herný postup pred ďalšími dekoráciami a veľkými novými systémami.

## 2. Čo už hra obsahuje

Toto je orientačný prehľad podľa aktuálneho repozitára. „Implementované“ znamená, že kód existuje; neznamená to automaticky fyzické otestovanie na zariadení.

### Hrateľné jadro
- Izometrická mapa 34 × 34, pohyb inžiniera, kamera, zoom a dotykové/klávesnicové ovládanie.
- Ručná ťažba, batoh, HUB, prenos materiálov, oprava centrálnej pece.
- Stavanie a výber stavieb, presun/demontáž a obnova obsahu budovy.
- Výroba vŕtačom, pásoch, tavnej peci, lise a rafinérii; splitter, merger a sklad.
- Energetická bilancia, výkon strojov a ich životnosť s opravami.
- Základné suroviny a pokročilé materiály vrátane ropy/paliva, polymérov, titánu, kryštálov a uránových článkov.
- Objednávky, kredity, zóny a odomykanie technológií.

### Progres a rozhranie
- Príbehové ciele v `Data/quests.js`: prvá výrobná kapitola, štartovací modul a nadväzujúce ciele kapitol 3 až 6.
- Výskumný strom so základnou automatizáciou a šiestimi nadväzujúcimi technológiami.
- Výskum po štartovacom module má vynútené poradie aj na strane hostiteľa v co-ope.
- Hlavné menu, päť save slotov, pokračovanie a potvrdenie prepísania uloženia.
- Samostatné tlačidlo batoha a osem tém interaktívnej pomoci.
- Manažment kolónie s prehľadom, výrobou, energiou, logistikou, objednávkami, vylepšeniami a výskumom.
- Responzívne rozhranie pre telefón, tablet a desktop.

### Spoľahlivosť a automatické testy
- Bezpečné A/B ukladanie a kompatibilita starších uložených dát.
- Hostom autoritatívne spracovanie dôležitých co-op akcií, validácia pohybu a akcií, ochrana proti opakovaniu požiadaviek.
- Testy stavu/ukladania, pohybu, výroby, logistiky, obnovy budov, co-op bezpečnosti a relay servera.
- CI kontroluje testy, syntax JavaScriptu a statický build.

### Čo ešte nie je hotové
- Hra nemá dokončenú finálnu kampaň ani finálny príbeh a záver.
- Mapa je zatiaľ 34 × 34 s jednou planétou a šiestimi odomykateľnými sektormi; nie je to päť hotových biómov.
- Kolonisti, profesie a živá osada nie sú implementované ako plnohodnotný systém.
- Nie sú hotové ruiny, expedície, deň/noc, počasie, environmentálne prekážky a plnohodnotná minimapa.
- Nie je dokončená vzdialená logistika/drony, blueprinty ani pokročilá diagnostika výroby.
- Co-op nebol fyzicky otestovaný na dvoch zariadeniach; automatické opätovné pripájanie a produkčná prevádzka relay zostávajú otvorené.
- Nebolo vykonané systematické fyzické hranie na Android telefóne a tablete.
- Nie je pripravený Android release balík ani vydanie v obchode.

## 3. Rozhodnutia a pravidlá vývoja

1. **Aktuálny kód je pravda.** Ak sa plán a implementácia rozchádzajú, najprv prever kód a potom oprav plán.
2. **Dáta patria do `Data/`.** Ceny, recepty, časy, spotreby, odmeny, výskum a úlohy neduplikovať v UI.
3. **Simulácia je autoritatívna.** UI iba zobrazuje stav; nesmie obchádzať kontroly simulácie ani hostiteľa.
4. **Uložené hry chrániť.** Zachovať existujúce ID a formát dát, pri nutnosti pridať bezpečnú migráciu. Nemeníme spätne stav existujúcich hráčov bez jasného dôvodu.
5. **Najprv dokončiť existujúce systémy.** Nepridávať nové mechaniky len preto, že sú v starom návrhu.
6. **Testovať primerane zmene.** Nová mechanika alebo oprava dôležitej logiky potrebuje cielený test. Umelé dlhé soak testy bez konkrétneho rizika nie sú prioritou.
7. **Oddeliť automatické a fyzické testy.** CI úspech nie je dôkaz, že hra dobre funguje na telefóne alebo pri dvoch hráčoch.
8. **Po každej tematickej zmene** aktualizovať tento plán, commitnúť zmenu a overiť CI. Pri hernom kóde overiť aj GitHub Pages deploy.

## 4. Aktuálne priority — podľa tohto poradia pokračovať

### P0 — Vyvážiť a dokončiť základný herný postup

**Toto je najbližšia hlavná etapa.** Nepridávať ďalší veľký obsah, kým nie je jasné, že existujúca hra má dobrý rytmus a hráč sa nezasekne.

- [ ] Prejsť celú cestu nového hráča: štart → ručná ťažba → oprava pece → ručná výroba → základná automatizácia → prvá výrobná linka → prvá zákazka.
- [ ] Prepočítať čas, množstvá, náklady a kredity každej úvodnej úlohy; odstrániť zbytočné opakovanie a hluché miesta.
- [x] Overiť, že základný výskum nie je soft-locknutý pred odomknutím strojov: pláty a drôty majú ručné recepty a ich ingoty sa dajú vytaviť v opravenej centrálnej peci; pokryté regresným testom.
- [x] Znížiť ceny štyroch základných výrobných strojov tak, aby prvá dvojica (generátor + vrták) bola dostupná zo štartovacích a výskumných kreditov a celý základný výrobný set nevyžadoval neprimeraný grind; pokryté ekonomickým testom.
- [x] Rozšíriť ekonomické testy o celý prvý stavebný balík vrátane pásu (585 CR oproti 300 CR štartovaciemu + výskumnému rozpočtu) a kontrolu 20 % prémie všetkých štyroch opakovateľných zákaziek; prvá zákazka za 10 železných ingotov vypláca 216 CR.
- [x] Vyčísliť úvodný finančný rozdiel: na celý prvý balík chýba 285 CR, čo zodpovedá predaju 22 železných rúd; pri 4 s na kus ide o 88 s čistej ťažby. Výpočet je chránený testom; reálny čas presunov a vykladania treba ešte overiť hraním.
- [x] Upraviť odmenu poslednej fázy štartovacieho modulu tak, aby súčet štyroch odmien pokryl aj súčet cien všetkých piatich sektorov; chránené ekonomickým testom.
- [x] Overiť dostupnosť surovín pre každú fázu štartovacieho modulu cez skutočné ložiská a výrobné recepty: fázy 1–2 sa dajú zásobovať zo štartovacej zóny; pred fázou 3 už odmeny prvých dvoch fáz (650 CR) umožňujú odomknúť severný kremíkový hrebeň za 360 CR. Kontroluje to regresný test.
- [ ] Preveriť ceny stavieb, predajné ceny, odmeny výskumu, odmeny zákaziek, vylepšenia a ceny odomykania sektorov ako jeden ekonomický celok.
- [x] Overiť opakovateľné zákazky proti bezplatnému generovaniu kreditov: odmena sa vyplatí iba pri aktívnej zákazke, vyžaduje celý skladový objem a pri odovzdaní sa všetok tovar odpočíta; opakované odovzdanie bez nového tovaru odmenu nepridelí. Pokryté regresným testom.
- [x] Zaviesť kontrolovaný cenový rozdiel medzi surovinami a spracovanými výstupmi: tavenie/rafinácia 20–45 %, montáž najviac 30 %; automatický test pokrýva všetky recepty.
- [x] Overiť priepustnosť štartovacej linky: vrták 1 ruda/2 s, pec 1 ingot/2 s a lis 2 komponenty/4 s; tok je vyvážený a celá linka odoberá 24 zo 40 jednotiek generátora. Pokryté automatickým testom.
- [x] Overiť priepustnosť všetkých nadväzujúcich montážnych receptov voči výstupu ich predchádzajúcich stupňov; kompozitný panel bol spomalený zo 4 s na 5 s, aby spotreba polyméru neprekračovala jeho výrobu. Automatický test teraz kontroluje dopyt každého vstupu za minútu oproti kapacite jeho výrobcu.
- [x] Overiť energetickú bilanciu jadrového reaktora a jeho palivového reťazca: reaktor vyrába 120 energie, pri prevádzke spotrebuje 5 (čistý prírastok 115), potrebuje uránový článok aj kondenzátor; článok spotrebuje každých 30 s a kondenzátor je opakovane použiteľný. Jeden montážny lis vyrobí 30 článkov/min oproti spotrebe reaktora 2/min; samostatná pec na urán aj titán zvládne po 30 vstupov/min, kým lis potrebuje 15/min z každého. Cielené regresné testy kontrolujú palivové podmienky, spotrebu a kapacitu reťazca.
- [x] Doplniť kombinovanú kontrolu energetickej kapacity: štartovacia linka (vrták + pec + lis = 24) spolu s jednou rafinériou (16) presne vyťaží generátor 40; ďalší aktívny stroj už spôsobí pomerné zníženie výkonu. S funkčným reaktorom (120 výroby, 5 vlastnej spotreby) má táto zostava spolu 160 výroby a 45 spotreby. Test kontroluje aj vypnutie reaktora pri chýbajúcom kondenzátore.
- [x] Audit pokročilých výstupov odhalil slepú vetvu kompozitného panelu: titánový rám a polymér mali jediný účel v jeho výrobe, ale panel nemal odberateľa. Pridaná opakovateľná zákazka na 4 kompozitné panely s odmenou 792 CR (20 % nad priamou predajnou hodnotou); test kontroluje počet zákaziek aj výpočet odmeny. Cievky zostávajú použité v štartovacom module/výskume/objednávkach a uránové články s kondenzátorom v jadrovom reaktore.\n- [x] Doplniť integrovaný kapacitný a energetický test: pri cieli 12 kompozitných panelov/min potrebuje polymér 24/min, palivo 12/min, kremík 12/min, titán 12/min a železo 6/min. Reaktor spotrebuje 2 uránové články/min; uránová linka potrebuje 1 pellet/min a spoločná spotreba titánu ostáva 13/min oproti kapacite 30/min. Modelovaná zostava (5 vrtákov, 4 pece, rafinéria, 5 lisov a reaktor) odoberá 133 energie oproti kombinovanej výrobe 160. Test je kapacitný model receptov, nie časová simulácia pásov ani fyzický test hry.
- [x] Zrebalansovať základnú energetickú sieť: generátor 40 jednotiek; vrták 4, pec 8, lis 12 a rafinéria 16. Spotrebu majú iba stroje, ktoré práve spracúvajú vstupy alebo ťažia do voľného výstupného bufferu; nečinné stroje energiu neodoberajú.
- [x] Zjemniť opotrebovanie na 0,0025 bodu životnosti za sekundu aktívnej prevádzky; generátor sa opotrebúva iba pri skutočnom odbere energie. Výskum údržby naďalej predlžuje životnosť 1,5× a oprava stojí 25 % pomernej ceny stroja podľa chýbajúcej životnosti.
- [x] Uložiť stav dokončenia prvej kapitoly a odmeny; migrácia starších uložených hier zabraňuje opätovnému získaniu 500 CR po načítaní. Pokryté testami.
- [ ] Po zmenách doplniť testy pre konkrétne nájdené ekonomické chyby a znovu skontrolovať existujúce save dáta.

**Známe východiskové hodnoty — pred úpravou vždy načítať aktuálne dáta:**
- Začiatok: 150 CR, batoh 12 miest; oprava pece potrebuje 4 železné rudy a 2 uhlia.
- Základná automatizácia: 8 plátov, 8 medených drôtov, 4 uhlia; odmena +150 CR a +12 miest batoha.
- Základné stavby: generátor 120 CR (40 energie), vrták 100 CR (4), pec 150 CR (8), lis 200 CR (12), rafinéria 320 CR (16), pás 15 CR, sklad 90 CR, splitter/merger 45 CR.
- Štartovací modul má štyri materiálové fázy; odmeny spolu 2 450 CR pokrývajú 2 450 CR za odomknutie všetkých piatich sektorov (bez započítania ostatných výdavkov).
- Sektory majú rozdielne ceny definované v `Data/planets.js`.
- Predajné ceny sú v `Data/items.js`; suroviny sú nastavené tak, aby tavenie/rafinácia priniesli približne 20–45 % prirážku a montáž najviac 30 %. Opakovateľné zákazky počítajú odmenu z hodnoty materiálov; prémia je 20 %.

Tieto hodnoty nie sú cieľ, ktorý sa musí zachovať. Sú len kontrolný bod pre systematický rebalans.

### P1 — Urobiť z AETHEL-4 ucelenú hrateľnú mapu

Po stabilizácii progresu:
- [ ] Dokončiť význam a účel všetkých šiestich sektorov; každý musí mať jasný dôvod, prečo ho hráč odomyká.
- [ ] Doplniť skutočné mapové objekty, orientačné body a environmentálne rozdiely. Zatiaľ nevytvárať päť samostatných biómov, ak ich súčasná mapa a herné systémy nepodporujú.
- [ ] Zabezpečiť, aby každá kritická surovina mala dostupný zdroj a hráč sa nemohol zablokovať jej predajom alebo spotrebovaním.
- [ ] Prepojiť kapitoly 1 až 6 do zrozumiteľného a uloženého postupu; jasne označiť, ktoré kapitoly sú len technologické míľniky a ktoré príbehové kapitoly.
- [ ] Dokončiť príbehové briefingy, odmeny a jasné uzavretie aktuálnej kampane.
- [ ] Rozšíriť mapu až vtedy, keď bude známy obsah a výkon; cieľová veľkosť nie je pevne stanovená.

### P2 — Obsah, ktorý rozširuje základnú hru

Realizovať postupne, vždy po dokončení a otestovaní súvisiaceho základu:
- [ ] Ruiny, prieskumné lokality a bezpečné expedície.
- [ ] Kolonisti, profesie, bývanie a viditeľný rozvoj osady.
- [ ] Deň/noc a počasie, ak budú mať jasný herný účel a férové varovanie.
- [ ] Diagnostika výrobných liniek a pohodlnejšie riadenie veľkej továrne.
- [ ] Drony a vzdialená logistika.
- [ ] Ďalšie výskumy a výrobné reťazce iba vtedy, ak podporujú kampaň.

### P3 — Stabilizácia, co-op a vydanie

- [ ] Dokončiť automatické opätovné pripojenie co-op klienta a obnovu relay spojenia.
- [ ] Overiť relay server a pripraviť jeho samostatné produkčné nasadenie.
- [ ] Pripraviť testovacie uložené pozície pre začiatok, stred a koniec kampane, veľkú továreň a co-op.
- [ ] Po dokončení hlavného obsahu vykonať fyzické testovanie na telefóne a tablete.
- [ ] Otestovať co-op na dvoch fyzických zariadeniach cez lokálnu Wi-Fi aj mobilné dáta.
- [ ] Opraviť mobilné problémy zistené pri hraní; optimalizovať podľa meraní, nie odhadov.
- [ ] Pripraviť Capacitor/Android balík, životný cyklus aplikácie, Android back button, povolenia, licencie, privacy policy a store materiály.
- [ ] Až potom uzavreté testovanie a vydanie.

## 5. Rebalans — čo presne kontrolovať

Pri každej zmene ekonomiky posudzovať celý reťazec, nie izolovanú cenu.

| Oblasť | Kontrolná otázka |
|---|---|
| Čas postupu | Koľko aktívnej hry zaberie cieľ bez umelého čakania? |
| Ručná práca | Je ručná ťažba a výroba úvodná lekcia, alebo zdĺhavé klikanie? |
| Batoh a HUB | Musí hráč robiť zbytočné cesty? Má kapacita zmysel? |
| Kredity | Vie si hráč dovoliť nevyhnutné stavby a zároveň má dôvod obchodovať? |
| Recepty | Má spracovanie pridanú hodnotu a zodpovedá jej čas a spotreba? |
| Stroje | Je pomer ťažby, spracovania, pásov a energie čitateľný a rozšíriteľný? |
| Výskum | Odomyká technológia v správnom momente a má zmysluplný efekt? |
| Štartovací modul | Je každá fáza dosiahnuteľná s dostupnými zdrojmi a bez grindovania? |
| Sektory | Zodpovedá cena odomknutia novým zdrojom a možnostiam? |
| Údržba | Je opotrebovanie predvídateľné a oprava primerane nákladná? |

**Pravidlo balansu:** hráč má mať stále jasný ďalší cieľ, primeranú rezervu zdrojov a možnosť zotaviť sa z chyby. Ťažšia fáza má priniesť nové rozhodnutia, nie iba väčšie počty surovín.

## 6. Čo zámerne odkladáme

Aby sa vývoj nerozbiehal do strán, tieto veci teraz nie sú prioritou:
- druhá planéta KALT-7 a ďalšie kampane,
- päť plnohodnotných biómov, kým nebude hotová a vyvážená mapa AETHEL-4,
- boj, nepriatelia a náhodné ničenie továrne,
- rozsiahle nové výrobné systémy bez konkrétnej potreby kampane,
- kozmetické prerábky už čitateľného UI,
- opakované dlhé soak testy bez konkrétneho rizika,
- fyzické hranie každého malého commitu; používateľ chce väčšie testovanie až po ucelenom update.

## 7. Technická mapa projektu

- `Core/state.js` — počiatočný stav, uloženie, načítanie a migrácia.
- `Core/simulation.js` — herné pravidlá, stavanie, výskum, ekonomické a co-op akcie.
- `Core/logistics.js` — presun položiek, pásy, splitter, merger a vstupy/výstupy strojov.
- `Data/items.js` — predmety, recepty, štartovacie náklady a fázy štartovacieho modulu.
- `Data/buildings.js` — ceny, výkon, spotreba a definície stavieb.
- `Data/research.js` — technologický strom a náklady výskumu.
- `Data/orders.js` — opakovateľné obchodné zákazky.
- `Data/planets.js` — mapa, zóny a ložiská.
- `Data/quests.js` — príbehové kapitoly a ciele.
- `Render/renderer.js` — vykresľovanie sveta.
- `Ui/` — menu, ovládanie, inventár, manažment, transfer a sprievodca.
- `Coop/` — kooperatívna komunikácia.
- `tests/` — automatické testy.
- `.github/workflows/ci.yml` — CI: testy, syntax a build.
- `plan.md` — tento stručný plán a jediný zoznam priorít.

## 8. Pracovný postup pri každom pokračovaní

1. Skontrolovať posledný commit na `main` a GitHub Actions.
2. Načítať aktuálne verzie dotknutých súborov; nikdy neupravovať podľa starej pamäte.
3. Vybrať **prvú nedokončenú úlohu z P0**. Ak je P0 hotové, pokračovať P1.
4. Zmeniť iba súbory potrebné na danú úlohu; zachovať existujúce ID a uložené hry.
5. Pridať alebo upraviť cielené testy pre zmenenú logiku.
6. Overiť CI pre presný commit. Pri hernom kóde overiť aj Pages deploy.
7. Aktualizovať iba príslušné odrážky v tomto pláne. Nepridávať ďalší chronologický denník.
8. Používateľovi stručne oznámiť, čo sa zmenilo, čo prešlo testami a čo ešte nie je fyzicky overené.

### Stav poslednej overenej verzie

- Posledný overený obsahový commit pred aktuálnou prácou: `0f96c14` — testy jadrového reaktora a jeho palivovej bilancie; CI aj GitHub Pages úspešné.
- Nový test kombinovanej energetickej kapacity je v commite `ac3733f`; CI a Pages sa spustia po aktualizácii plánu.
- Fyzické hranie na telefóne/tablete a co-op na dvoch zariadeniach: **nevykonané**.

Pri ďalšej práci vždy znovu over HEAD a Actions; uvedené SHA sú orientačný historický bod, nie náhrada aktuálnej kontroly.

---

## 9. Kedy je AETHEL-4 pripravená na vydanie

Hru nepovažovať za hotovú, kým:
- nový hráč dokáže dokončiť celý hlavný postup bez externého vysvetľovania a bez soft-locku,
- ekonomika a všetky výrobné reťazce sú vyvážené a otestované,
- mapa, ciele a príbeh majú jasný začiatok, stred a koniec,
- uloženie a načítanie funguje naprieč kapitolami a staršími verziami,
- mobilné ovládanie a výkon sú fyzicky overené,
- co-op je otestovaný na dvoch zariadeniach a relay je prevádzkovaný,
- Android balík, povolenia, licencie a materiály na vydanie sú pripravené.

**Hlavné pravidlo:** dokončiť a vyvážiť to, čo už v hre je, skôr než začneme pridávať ďalšie veľké systémy.