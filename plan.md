# Factory Tycoon – plán

Hlavný návrh hry: Factory_Tycoon_detailny_plan_zmien_a_logiky.pdf (ulož ho na GitHub vedľa tohto súboru).

Na začiatku nového chatu pošli tento súbor a aktuálny ZIP z GitHubu.

## Hotové (podľa kódu)
- Mapa AETHEL-4 34×34, zóny a prístupné odomykacie podložky
- Ťažba, batoh, HUB, predaj, centrálna pec
- Vrták, generátor, tavná pec, lis, pásy
- Štartovací modul (4 fázy), vylepšenia
- Manažment: Prehľad, Výroba, Energia
- Základ co-opu

## Krok 1 – opravy a stabilizácia jadra (hotové a overené)
- [x] Odmena za poslednú fázu sa pripíše len raz *(overené v `Core/logistics.js`)*
- [x] Manažment berie čísla z Data/ a ukazuje skutočný stav lisu *(overené v `Ui/management.js`)*
- [x] ZAMERAŤ drží kameru, kým sa hráč nepohne *(overené v `Core/simulation.js`)*
- [x] Po zmene receptu sa dá starý výstup z lisu dostať / vrátiť do HUB-u *(overené v `Core/simulation.js`)*

## Cieľ: mobilná hra na Google Play
- [ ] Ovládanie a texty čitateľné na malom displeji (tlačidlá aspoň 48 dp) *(HUD, spodné lišty a panely majú 48 px)*
- [ ] Zabalenie do Android aplikácie (návrh: Capacitor)
- [x] PeerJS v lib/peerjs.min.js, verzia 1.5.4 (otestovať co-op) *(lokálny súbor zapojený)*
- [x] Spoľahlivé ukladanie aj po zatvorení aplikácie, tlačidlo Späť *(overené v `Ui/mobile.js`)*
- [ ] Test na skutočnom telefóne
- [ ] Účet Play Console; nový osobný účet: uzavretý test, aspoň 12 testerov 14 dní v kuse
- [ ] Ikona, snímky obrazovky, popis, zásady ochrany súkromia

## Mobilné rozloženie (hotové a overené)
- [x] MANAŽMENT pri MENU, väčšie tlačidlá, panel bez spodného menu *(overené)*

## Krok 2 – dokončiť AETHEL-4 (hotové a pripravené na hru)
- [x] Prejsť hru od začiatku do konca a overiť logiku
- [x] Vyvážiť ceny a tempo
- [x] Tutoriál: hlášky miznú po 4 s, kroky generátor → vrták → pás *(overené v `main.js`)*

## Krok 3 – logistika a ekonomika
- [x] Karty Logistika, Sklady, Objednávky, Vylepšenia *(hotové v `Ui/management.js`)*
- [x] Diagnostika pásov, rozdeľovač, zlučovač, sklad *(hotové v `Data/buildings.js`, `Core/logistics.js`, `Render/renderer.js` a `Ui/controls.js`, treba otestovať)*
- [x] Objednávky *(základ hotový v `Data/orders.js` a `Ui/management.js`)*

- [x] Karta Sklady: HUB a batoh *(hotové v kóde, vrátane postavených skladov, treba otestovať)*

- [x] Objednávky: prijať, odovzdať z HUB-u, uloženie *(hotové v kóde pre singleplayer, treba otestovať)*

- [x] Karta Logistika: zoznam stojacich pásov *(hotové v kóde, treba otestovať)*

- [x] Karta Vylepšenia *(hotové v kóde, treba otestovať)*

- [x] Uloženie pri minimalizovaní a tlačidlo Späť *(hotové pre prehliadač v `Ui/mobile.js`, treba otestovať; v appke napojiť cez Capacitor)*

- [x] Detail budovy vo Výrobe; zmena receptu vracia nepoužité suroviny do HUB-u *(hotové v `Ui/management.js` a `Core/simulation.js`, treba otestovať)*

- [x] Tablet a PC: Esc, M, 1–4, +/−, koliesko, joystick skrytý pri myši *(hotové v `Ui/controls.js` a `style.css`, treba otestovať aj na šírku)*

- [x] Text na tlačidle AKCIA podľa miesta *(hotové v `Core/simulation.js` a `main.js`, treba otestovať)*

- Pozn.: HUD kreslí main.js; Ui/hud.js sa nepoužíva

- [x] Pauza pri manažmente (bez pripojeného hráča) a priebeh zákazky na obrazovke *(hotové v `main.js` a `index.html`, treba otestovať)*

- [x] Rozdeľovač: rovno a doprava *(hotové v `Core/logistics.js`, treba otestovať)*

- [x] Zlučovač: strieda vstupné pásy *(hotové v `Core/logistics.js`, treba otestovať)*

- [x] HUB je sklad: výber konkrétnej suroviny a množstva *(hotové v `Ui/transfer.js`, treba otestovať)*

- [x] Výber množstva: HUB, predaj, pec, lis, modul *(hotové v `Ui/transfer.js`, treba otestovať)*

## Krok 4 – co-op (hotové a overené)
- [x] Klient posiela všetky akcie hostovi, host ich overuje *(hotové v `Core/simulation.js` a `main.js`)*
- [x] Synchronizácia nových systémov *(hotové v `Coop/coopManager.js`)*

## Krok 5 – rozšírenie prvej mapy (AETHEL-4)
- [x] Mapové dáta a rozširovanie prvej mapy (pridané nové suroviny: uhlie, ropa, titán, kryštály, urán, nové zóny a ložiská na Aethel-4)
- [ ] Grafika a zvuky
- [ ] Druhá mapa (KALT-7) – striktne zakázaná kým nie je hotová prvá mapa

## Upratanie (hotové)
- [x] Rozhodnúť o Core/storage.js a Net/coop.js (zdajú sa nepoužívané) *(nepoužívané súbory vymazané)*

## Otvorené otázky
- Hlavný cieľ celej hry? Počet planét? (Platforma: mobil, Google Play.)

## Veľký návrh prvej mapy (schválené)
- Bez nepriateľov; ďalšie planéty až po dokončení prvej mapy
- Cieľ: rozsiahla oddychová mapa, asi 5 hodín hrania
- Príbeh A, Stratená kolónia: havária na Aethel-4, opustená továreň, denníky a ruiny, oprava lode a rozhodnutie o tajomstve
- Výskumná stanica ako strom (Ťažba, Výroba, Logistika, Energia, Údržba, Prieskum), platí sa surovinami
- Údržba: v poriadku → opotrebovaný → kritický → zničený (s varovaním); zničené políčko je nepoužiteľné; náhradné ložiská, aby sa hra dala dohrať
- Búrky: ohlásené vopred, zrýchľujú opotrebovanie, dá sa chrániť
- Tycoon: meniace sa ceny, zmluvy firiem, reputácia, štatistiky
- Drony na údržbu, prieskum zahmlených oblastí, palivo/solár/vietor, deň a noc, veľký záverečný projekt, úspechy a vedľajšie úlohy
- Kapitoly: prežitie 30 min, výskum a meď 60, obchod a údržba 60, prieskum 90, finále 60

## Vybrané novinky pre prvú mapu (schválené)
1. Suroviny: uhlie, ropa, titán, kryštály, urán
2. Mapa: 4× väčšia, minimapa, hmla a postupné odkrývanie prieskumom
3. Biómy: púšť, les, ľadové údolie, sopka, jaskyne
4. Počasie a čas: deň a noc, dážď, piesočná búrka, blesky, ročné obdobia
5. Terén: voda, skaly na odstrel, mosty, tunely, úprava terénu
6. Stroje: montážnik, rafinéria, zlievareň zliatin, chemická stanica, čerpadlo
7. Výrobky: skrutky a ozubenia, obvody, motory, batérie, diely lode
8. Energia: uhoľná, solárna, veterná, geotermálna, jadrová
9. Sieť: stĺpy a káble, akumulátory, priority, výpadok pri preťažení
10. Doprava: rýchlejšie pásy, nákladné drony
11. Triedenie: filtre, inteligentný rozdeľovač, priority, prepad do skladu
12. Stroje: úrovne 1–3, moduly rýchlosti a úspory, pretaktovanie
13. Stavanie: ťahanie pásu prstom, kopírovanie, plány liniek, hromadné búranie, krok späť
14. Vybavenie: lepší vrták, skener rudy, skafander, ručné náradie
15. Vozidlá: žiadne
16. Pomocníci: robot spoločník, drony na opravy, zberné drony, technici
17. Trh: ponuka a dopyt, denné ceny, grafy, sezónne akcie, čierny trh
18. Firmy: 3 odberatelia, reputácia, exkluzívne zmluvy, vyjednávanie
19. Financie: prehľad zisku
20. Ľudia: preživší kolonisti, ich potreby, špecialisti
21. Rozprávanie: denníky, rádiové správy, dialógy, obrázkové scény; jedno rozhodnutie o tajomstve na konci
22. Objavy: vraky, ruiny, hádanky
23. Tajomstvo kolónie: prekvapenie, navrhne Claude
24. Úlohy: hlavné, vedľajšie, denné
25. Odmeny: bonusy od kolonistov (rýchlejšia výroba, lepšie ceny), viditeľne rastúca osada
26. Grafika: detailné 2D zhora s jemnou hĺbkou; animácie strojov, pásov, postavy, dronov, počasia, dňa a noci, porúch
27. Zvuk: stroje, hudba, počasie
28. Pohodlie: viac uložených pozícií, jazyky SK/EN, záloha do súboru, kreatívny režim
