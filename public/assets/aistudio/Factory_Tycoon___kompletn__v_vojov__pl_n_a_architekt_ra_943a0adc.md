# Factory Tycoon – Kompletný vývojový plán a architektúra

## 🧭 Navigačná karta projektu pre AI

### Aktuálny stav (Status Tracker)
- **Aktuálna verzia:** `v0.1`
- **Práve sa rieši:** `[ ] Krok 1 – Stabilizácia jadra, ukladania a základných opráv`
- **Posledný funkčný stav:** Základná hrateľná slučka s pohybom postavy, stavaním, logistikou, manažmentom a PeerJS co-opom.

### Pravidlá práce pre AI (Ako má kódovať)
1. **Žiadne duplicitné súbory:** Upravuj existujúce súbory podľa mapy nižšie. Nové systémy pridávaj ako samostatné moduly v príslušnom priečinku (`Core/`, `Data/`, `Ui/`, `Render/`, `Coop/`).
2. **Výstupný formát:** Keďže vývoj prebieha na mobile/tablete, pri úpravách kódu poskytuj prehľadné, kompletné súbory alebo presné, jednoznačné bloky zmien pripravené na uloženie / commit bez skratiek typu `// zvyšok kódu ostáva`.
3. **Technické mantinely:**
   - Čistý HTML5 Canvas + natívne ES moduly + Capacitor (žiadne ťažké frameworky ani zložité externé build nástroje, pokiaľ to nie je vyslovene potrebné).
   - Single Source of Truth: živý stav patrí do `state` v `/Core/state.js` (žiadne DOM elementy, `Canvas` objekty ani obrázky vnútri `state`).
   - Nikdy nemeň existujúce názvy kľúčov v uloženom stave (`save`) bez spätne kompatibilnej migrácie verzií.
   - Zohľadňuj fyzické postavy (`players[id]`), dosah stavania/interakcie od postavy a autoritu hosta v co-ope.
4. **Aktualizácia plánu:** Po dokončení a overení kroku aktualizuj status a zaškrtni príslušnú položku `[x]` v `plan.md`.

### Presná mapa súborov v repozitári
- **Koreň projektu:**
  - `/index.html` – Štruktúra obrazovky, kontajnery pre HUD, modálne okná a načítanie modulov.
  - `/main.js` – Hlavná herná slučka (`requestAnimationFrame`), koordinácia vykresľovania, kamery a rozhrania.
  - `/style.css` – Štýly pre mobilné/tabletkové/PC rozloženie, dotykové prvky (`>= 48 dp`) a panely.
  - `/plan.md` – Tento vývojový dokument a sledovač postupu.
- **Jadro simulácie a ukladania (`/Core/`):**
  - `/Core/state.js` – Počiatočný `state`, slovník hráčov/postáv (`players`), ukladanie/načítanie do `localStorage` a migrácia verzií.
  - `/Core/storage.js` – Záložná správa úložiska, export/import záloh, ochrana dát.
  - `/Core/simulation.js` – Továrenské tiky (`Tick Loop`), budovy, výroba, energia, úpravy zón, pohyb postavy a zameranie kamery (`ZAMERAŤ`).
  - `/Core/logistics.js` – Pásy, detekcia stojacich pásov, rozdeľovače, zlučovače, sklady (HUB) a doručovanie surovín do modulu.
- **Vykresľovanie (`/Render/`):**
  - `/Render/renderer.js` – 2.5D top-down vykresľovanie terénu, biómov, hmly, budov, pásov, predmetov, postáv a Y-sort vrstvenie.
- **Rozhranie a mobilné správanie (`/Ui/`):**
  - `/Ui/controls.js` – Klávesnica, myš, zoom, dotykový joystick, režim stavania a kontextové tlačidlo `AKCIA`.
  - `/Ui/hud.js` – Horný a spodný HUD, stav energie, aktívna zákazka, minimapa a tutoriálové hlášky.
  - `/Ui/inventory.js` – Batoh a výbava postavy.
  - `/Ui/management.js` – Manažérske centrum (karty pre prehľady, logistiku, sklady, zákazky, vylepšenia a ďalšie systémy).
  - `/Ui/menu.js` – Hlavné / herné menu, nastavenia, ukladanie a spúšťanie/pripájanie co-opu.
  - `/Ui/mobile.js` – Reakcia na minimalizovanie/pozadie aplikácie (`visibilitychange` / Capacitor) a obsluha tlačidla `Späť`.
- **Multiplayer (`/Coop/`, `/Net/` a `/lib/`):**
  - `/Coop/coopManager.js` – Správa miestností, životný cyklus relácie, host/klient roly, spracovanie a odosielanie stavov/akcií.
  - `/Net/coop.js` – Sieťová vrstva komunikácie cez PeerJS (odosielanie/prijímanie správ, dávkovanie, riešenie odpojenia).
  - `/lib/peerjs.min.js` – Lokálna knižnica PeerJS 1.5.4.
- **Statické herné dáta (`/Data/`):**
  - `/Data/buildings.js` – Parametre budov, strojov, rozmerov, odberu/výroby, opotrebovania a vylepšení.
  - `/Data/items.js` – Suroviny, medziprodukty/ingoty, recepty výroby a požiadavky fáz modulu.
  - `/Data/orders.js` – Obchodné zákazky, podmienky splnenia a odmeny.
  - `/Data/planets.js` – Konfigurácie planét (`AETHEL-4`, `KALT-7`), biómy, ložiská a ciele.

---

## 🧍 Fyzické postavy, ovládanie a Co-op pravidlá

1. **Samostatné postavy v spoločnom svete (`players[peerId]`):**
   - Každý pripojený hráč má vlastnú fyzickú postavu na mape (`x, y`, smer, vlastný batoh, vlastnú výbavu/skafander, vlastnú kameru).
   - Svet, budovy, pásy, energetická sieť, centrálny HUB, objednávky a odhalená hmla (Fog of War) sú zdieľané.
   - Lokálne UI stavy (zvolené množstvo `1, 5, 10, MAX`, text a stav tlačidla `AKCIA`, aktívny nástroj) sú nezávislé pre každého hráča.
2. **Dosah stavania a interakcie:**
   - Stavanie, búranie, ťažba, oprava či interakcia so strojmi/HUB-om prebieha v dosahu postavy (rozšíriteľnom výbavou/náradím).
   - Tlačidlo `ZAMERAŤ` presunie vlastnú kameru hráča na cieľ (napr. stojaci pás, ložisko, modul) a drží ju tam, kým sa nepohne **práve táto postava** (pohyb druhého hráča kameru neodpája).
3. **2.5D Y-sort a pohyb po pásoch:**
   - Všetky postavy a vertikálne objekty (budovy, stromy, skaly) sa radia spoločne podľa Y-súradnice v 2.5D vrstve.
   - Pásy neťahajú chodiacu postavu do strany, aby sa na mobile ľahko a presne ovládalo chodenie aj stavanie.
4. **Co-op synchronizácia, pauza a odpojenie:**
   - Klient odosiela cielené `INTENT` správy (nie celý stav každý snímok); host overuje, mení `state` a posiela efektívne aktualizácie/snapshoty.
   - Pohyb sa dávkuje (cca 10–20×/s) a plynulo interpoluje na druhej strane.
   - Pri súbežných akciách na tom istom objekte rozhoduje host (prvý platný príkaz vyhrá, druhý dostane spätnú väzbu bez duplikácie).
   - Počas aktívneho co-opu otvorenie manažmentu jedným hráčom nezastavuje chod hry druhému hráčovi.
   - Pri odpojení klienta sa jeho postava bezpečne odstráni zo scény a jej položky v batohu sa presunú do HUB-u (alebo bezpečne ošetria).
   - V co-ope zdieľajú hráči spoločnú aktívnu planétu a kľúčové finálne rozhodnutia potvrdzuje host.

---

## ⚙️ Logika simulácie (`Tick Loop`) a ochrana pred zaseknutím

1. **Poradie krokov v simulácii (`updateSimulation`):**
   - **Čas, bióm a počasie:** posun času, výstrahy a efekty počasia.
   - **Energetická sieť:** súčet výroby a spotreby, nabíjanie/vybíjanie batérií, prioritné odpájanie vetiev a istič pri preťažení.
   - **Údržba a opotrebovanie:** nárast opotrebovania podľa prevádzky/podmienok, stavy (`0–49 %` OK, `50–79 %` opotrebované, `80–99 %` kritické, `100 %` zničené), prípadná údržba dronmi.
   - **Ťažba a výroba:** beh len pri napájaní, nepoškodenom stave, dostupných vstupoch a voľnom výstupe; pri zmene receptu sa nespotrebované vstupy vrátia do HUB-u a hotové kusy ostanú v zbernom slote.
   - **Logistika:** vyhodnocovanie od konca liniek smerom k zdroju (pásy + detekcia stojacich pásov, rozdeľovače, zlučovače, sklady, doručovanie do modulu).
   - **Postup a odmeny:** kontrola cieľov, zákaziek, fáz a jednorazové pripísanie odmeny po dokončení finálnej fázy.
2. **Ochrana pred soft-lockom a výkon na veľkej mape:**
   - Ručná základná výroba / núdzový zber pri nedostatku surovín alebo výpadku siete.
   - Pri veľkých mapách (`136×136`): camera culling (kreslenie len viditeľnej oblasti + okraj) a plynulý beh bez prehrievania.
   - Pri zatvorenej/minimalizovanej hre bezpečné uloženie stavu a prehľadné pravidlo správania po návrate.
   - Vstavaný debug režim (`?debug=1`) pre rýchle testovanie stavov, surovín, času, počasia a preskokov bez hrania od nuly.

---

## 🗺️ Postup skladania (7 etáp)

- `[ ]` **Krok 1 – Stabilizácia jadra, ukladania a základných opráv:** ukladanie pri minimalizácii/odchode, tlačidlo `Späť`, oprava zmeny receptu bez straty výstupu, jednorazová odmena za poslednú fázu, správne správanie `ZAMERAŤ` kým sa nepohne postava, základná ochrana pred soft-lockom.
- `[ ]` **Krok 2 – Základná slučka AETHEL-4:** priechodnosť mapy `34×34`, vyváženie cien/tempa, tutoriál (`generátor → vrták → pás` s krátkym automatickým skrývaním hlášok).
- `[ ]` **Krok 3 – Logistika a sklady:** pásy, zoznam stojacich pásov v manažmente, rozdeľovač (rovno/doprava), zlučovač (striedanie), HUB sklad, jednotný výber množstva (`1, 5, 10, MAX`).
- `[ ]` **Krok 4 – Ekonomika, HUD a ovládanie:** zákazky, sklady, vylepšenia, mobilný HUD (`>= 48 dp`, `MANAŽMENT` pri `MENU`, skryté spodné menu v otvorenom paneli), pauza v singleplayeri, ovládanie na mobile aj PC.
- `[ ]` **Krok 5 – Co-op cez PeerJS:** stabilné pripojenie cez `lib/peerjs.min.js` (1.5.4), `INTENT` synchronizácia, dve fyzické postavy, riešenie odpojenia a súbežných akcií.
- `[ ]` **Krok 6 – Mobilný balík (Capacitor) a Google Play:** natívne udalosti (`backButton`, zmena stavu aplikácie), záloha podpisovacieho kľúča (`keystore`), zásady ochrany súkromia, testovanie na zariadeniach a 14-dňový uzavretý test.
- `[ ]` **Krok 7 – Veľká expanzia (2.5D + 28 noviniek):** skladanie po malých kompletných reťazcoch (2.5D vrstvy a animácie, údržba/počasie/ročné obdobia, výskumný strom a nové suroviny/stroje, 4× mapa a biómy, trh/firmy/kolonisti/príbeh, planéta `KALT-7`).

---

## 🚀 Zoznam 28 rozširujúcich noviniek (pre postupné dopĺňanie)

1. Viac biómov (púšť, les, ľadové údolia, sopečná zóna, močiar).
2. Dynamické počasie (piesočná búrka, dážď, sneženie, búrka s bleskami).
3. Striedanie dňa a noci + ročné obdobia.
4. Úpravy terénu (zasypávanie, kopanie, mosty/rampy).
5. Nové suroviny a spracovanie (uhlie, ropa, kremík, urán, pokročilé zliatiny/komponenty).
6. Nové stroje (rafinéria, chemická/montážna linka, pokročilé zdroje energie).
7. Údržba a opotrebovanie strojov (`0–100 %`, poruchy, opravy).
8. Logistické a opravné drony + hangáre.
9. Triedenie a filtrovanie na linkách / rozdeľovačoch.
10. Vylepšovania budov a technológií (Tier 1–3, výskumný strom).
11. Trh a dynamické ceny surovín/výrobkov.
12. Štatistiky a grafy výroby, energie a financií.
13. Rýchlejšie stavanie (ťahanie pásu, kopírovanie, hromadné búranie, undo).
14. Výbava a vylepšenia postavy (skafander, náradie, dosah/rýchlosť/ochrana).
15. Viac planét a postup medzi nimi (`AETHEL-4`, `KALT-7`...).
16. Kolonisti / posádka, potreby, morálka a priraďovanie rolí.
17. Konkurenčné firmy alebo obchodné kontrakty.
18. Náhodné udalosti a výzvy počas hry.
19. Denné / týždenné úlohy a míľniky.
20. Štatistiky hráča a úspechy.
21. Príbehové kapitoly, denníky a rozhodnutia.
22. Hádanky, vraky/ruiny a prieskum na mape.
23. Zvukové efekty a hudba na pozadí.
24. Viac jazykov (SK / EN).
25. Kreatívny / sandbox režim.
26. Prepracované 2.5D vykresľovanie a animácie.
27. Vylepšený mobilný HUD a ergonomické ovládanie.
28. Dodatočné herné režimy a modifikátory.