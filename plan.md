# 🏭 Factory Tycoon – Master Plán Vývoja & Herný Dizajn (AETHEL-4)

## 🚦 Aktuálne priority a pracovný backlog (živý stav)

> Tento prehľad má prednosť pri výbere ďalšej práce. Priority sa prehodnocujú po každom audite a väčšej oprave. Automatické CI testy nie sú náhradou fyzického hrania.

### P0 – Kritické (strata dát, bezpečnosť, blokujúce chyby)
- [x] **Co-op pohybové pakety – kritická oprava:** host prijíma pohyb iba od aktuálne registrovaného otvoreného spojenia; pakety s odstupom pod 30 ms odmieta a povolený posun počíta podľa reálneho času a úrovne exoskeletu. Aj prvý paket sa overuje od deterministickej spawn pozície hosťa (11,5; 12,2), takže nemožno teleportovať pri pripojení. Regresné testy pokrývajú neautorizované spojenie, rýchle pakety a prvý pohyb. CI: [run 48290566396](https://github.com/nosayy/Factory-Tycoon/actions/runs/48290566396) – 51 herných testov + 2 relay testy úspešné.
- [x] **Co-op dosah stavieb – kritická oprava:** host pri stavbe/búraní používa autoritatívnu pozíciu hosťa; pri presune overuje dosah pôvodnej aj cieľovej pozície. Smer budovy je obmedzený na štyri platné svetové smery a neplatný smer nemení stav hosta. Regresné testy pokrývajú hosta vzdialeného od hosťa, vzdialený/cieľový presun aj neplatný smer. CI: [run 48289879160](https://github.com/nosayy/Factory-Tycoon/actions/runs/48289879160) – 48 herných testov + 2 relay testy úspešné.
- [x] **Základná ochrana uložených pozícií:** A/B sloty, checksum, overenie zápisu a obnova z platného slotu – implementované; regresné testy v `tests/state.test.js`.
- [x] **Základná co-op bezpečnosť:** hostiteľská autorita inventára a akcií, autentifikácia relay, ochrana proti replay a validácia celej trasy pohybu – automatické testy úspešné.
- [ ] **Regresný dohľad:** pri každej ďalšej zmene spustiť CI; pri chybe save/security okamžite zastaviť menej dôležitú prácu.
- **Aktuálny stav:** momentálne nie je potvrdený žiadny otvorený P0. Opravy dosahu stavieb a autorizácie/rýchlosti pohybových paketov sú uzavreté automatickými regresnými testami; fyzické hranie zostáva odložené.

### P1 – Vysoká priorita (správnosť herného jadra a vydávacie blokery)
- [x] **Základné výrobné pomery a energia zosúladené** – `Data/buildings.js`, `Data/items.js`: vrták Mk1 2,0 s = 30 ks/min; všetky základné tavné recepty 2,0 s = 30 ks/min; lis má 4,0 s cyklus a recepty dávajú 15–30 ks/min; generátor 30 MW, vrták 5 MW, pec 10 MW, lis 15 MW. Pridané regresné testy dátových pomerov, skutočného cyklu vrtáka a priepustnosti všetkých receptov lisu. Richness 2 na ložisku stále dáva bonus 25 % a výskum môže rýchlosť ďalej zvýšiť; tieto bonusy sú zámerné nadstavby nad základným taktom. CI po poslednom doladení lisu: [run 48288805899](https://github.com/nosayy/Factory-Tycoon/actions/runs/48288805899) – úspešný; 42 herných testov + 2 relay testy.
- [ ] **Logistika end-to-end pri plnom zaťažení** – automatické testy pokrývajú smerovanie, dvojfázový update, splitter/merger, dlhú šesťpásovú linku s tromi položkami a spätný tlak pri plnom sklade. Testy overujú výstup skladu podľa vstupnej strany pásu, vstup rozdeľovača zo správnej strany a tri vstupy zlučovača pri odmietnutí jeho výstupnej strany. CI: [run 48291818507](https://github.com/nosayy/Factory-Tycoon/actions/runs/48291818507), 54 testov simulácie/hry + 2 relay testy úspešné; syntax check aj statický build (17 JS modulov) prešli. Zostáva pokryť zákruty (ak ich herný model podporuje), opačné orientácie celých liniek, dlhodobé plné zaťaženie a kombináciu viacerých strojov/splitterov/mergerov.
- [ ] **Rozšíriť co-op okrajové testy** – automatické testy teraz pokrývajú dosah stavby/búrania/presunu, validáciu smeru, autorizáciu pohybových paketov, obmedzenie ich frekvencie a prvý pohyb po pripojení. Zostávajú okrajové prípady ostatných akcií, súbežné požiadavky, odpojenie a obnova spojenia; reálny test dvoch zariadení je odložený do veľkého update.
- [x] **Skutočný produkčný build** – `scripts/build.js` balí browserové súbory do `dist/`, kontroluje povinné assety aj relatívne JS importy. CI vykonáva `npm run build`; úspešné overenie: [run 48289023360](https://github.com/nosayy/Factory-Tycoon/actions/runs/48289023360), 17 JS modulov skontrolovaných.
- [ ] **Nasadenie co-op relay** – relay vyžaduje samostatný Node hosting; samotný statický hosting `server.js` nespustí.

### P2 – Stredná priorita (obsah, použiteľnosť, kvalita)
- [ ] Dokončiť automatické scenáre transferu, objednávok, úvodu hry a všetkých štyroch fáz modulu.
- [ ] Optimalizovať hlavný render/HUD cyklus až po zachovaní správnosti simulácie.
- [ ] Rozšíriť obsah mapy, výskum, progres kapitol a ekonomické systémy podľa návrhu.

### P3 – Neskoršia priorita (produkčná prezentácia)
- [ ] Animácie a vizuálne spracovanie všetkých objektov, zvuky, efekty, finálne UI a príprava publikovania.
- [ ] Finálne mobilné/tabletové fyzické hranie a co-op test dvoch zariadení vykonať až po veľkom update; dovtedy sa spoliehať na automatické testy a jasne označovať ich rozsah.

### Posledné overenie
- **GitHub Actions:** [run 48291818507](https://github.com/nosayy/Factory-Tycoon/actions/runs/48291818507) – úspešný beh po validácii vstupných strán zlučovača; 54 testov simulácie/hry, 2 relay testy, syntax check a statický build (17 JS modulov), všetko úspešné.
- **Build:** úspešný statický build v CI [run 48289242291](https://github.com/nosayy/Factory-Tycoon/actions/runs/48289242291); 17 JS modulov a vstupné assety skontrolované.
- **Fyzický playtest:** nevykonaný, zámerne odložený podľa dohody.
- **Posledné logistické opravy:** splitter odmieta položky prichádzajúce z nesprávnej strany; zlučovač povoľuje iba tri definované vstupné strany a odmieta výstupnú stranu. Regresné testy overujú platné aj neplatné smery. Kód: `Core/logistics.js`; test: `tests/logistics.test.js`.

---

> **🤖 INŠTRUKCIE PRE AI ASISTENTA (Pracovný protokol):**
> 1. **Kontext repozitára:** Tento dokument je hlavný plán vývoja hry *Factory Tycoon*. Vždy ho čítaj spolu s priloženým ZIP archívom kódu a technickým dokumentom `Factory_Tycoon_detailny_plan_zmien_a_logiky.pdf` (uloženým v root priečinku repozitára).
> 2. **Architektúra kódu:** Hra je postavená v čistom JavaScripte (ES moduly) pre mobilné zariadenia (Android / Capacitor) s podporou PC/Tabletu. Kľúčové priečinky: `Core/` (simulácia, logistika), `Data/` (konštanty, recepty, budovy), `Render/` (2.5D canvas s Y-sortom a animačným enginom), `Ui/` (manažment, mobilné ovládanie, transfer), `Net/` (PeerJS co-op).
> 3. **Zlaté pravidlo mechaník a animácií:**
>    - Pri pridávaní nových strojov, surovín alebo mechaník vždy dodržuj **Matematické pomery** a **Kapitolový progres** definovaný v tomto pláne. Všetky čísla (rýchlosti, ceny, spotreba energie) musia byť definované v `Data/`, nikdy nie natvrdo (hardcoded) v UI alebo logike.
>    - **Pravidlo „Nič statické“ (Povinné animácie pri grafickej fáze):** Keď sa budeme venovať grafike (krok po kroku podľa plánu), každý jeden vizuálny prvok, ktorý sa do hry pridá (strom, skala, voda, stroj, budova, postava, dron, UI efekt), **MUSÍ mať vlastnú plynulú animáciu** (napr. reakciu na vietor, pracovný cyklus stroja, dym, iskry, svetlá). Žiadny objekt nesmie byť len nehybný obrázok.
> 4. **Aktuálny fokus:** Vždy pracuj prioritne na sekcii **🔥 Prednostne dokončiť** a drž sa postupnosti krokov.

---

## 🎯 Vízia, Jadro a Herná Slučka
* **Žáner & Kamera:** Oddychový **2.5D budovateľský tycoon v šikmom 3/4 pohľade pod uhlom** (ako *Factorio* / *Stardew Valley* – budovy a postavy majú viditeľnú prednú stenu a strechu, vykresľujú sa s hĺbkovým radením / Y-sortingom na zachovanej štvorcovej mriežke pre presné stavanie na mobile).
* **Živý a plne animovaný svet:** Celá hra bude pôsobiť živo do posledného detailu – stromy a tráva sa kývu vo vetre (podľa aktuálneho počasia), voda sa vlní, každý stroj má vlastnú unikátnu pracovnú animáciu (pohybujúce sa piesty, rotujúce vrtáky, žeravá láva v peci, para, dym) a každá nová vec pridaná do hry dostane pri grafickom spracovaní okamžite vlastnú animáciu. Hrateľné v **Singleplayeri aj online Co-ope pre 2 hráčov** (bez nepriateľov a boja).
* **Fyzická prítomnosť na mape (Avatar):** Hráč nie je len „neviditeľná kamera“ – priamo po mape ovláda **svoju fyzickú postavu (inžiniera v skafandri)**, s ktorou behá po svete, fyzicky prichádza k ložiskám či strojom, ťaží, opravuje a stavia v dosahu svojej postavy. V režime **Co-op** behajú po rovnakej mape **obe postavy súčasne** (Host aj pripojený hráč), vidia sa navzájom v reálnom čase, môžu sa rozdeliť do rôznych častí mapy (každý má vlastnú kameru) a spolupracovať na ťažbe či stavbe.
* **Platforma:** Primárne Android (Google Play cez Capacitor, ovládanie dotykom, min. veľkosť prvkov 48 dp/px), sekundárne Tablet a PC (myš + klávesnica).
* **Herný čas (Mapa AETHEL-4):** ~5 hodín plynulého progresu rozdeleného do 5 príbehových kapitol.
* **Príbeh (Stratená kolónia):** Havária na planéte AETHEL-4. Hráč (alebo dvojica hráčov) začína s holými rukami, ručne ťaží prvé suroviny, postupne buduje automatizovanú továreň, odhaľuje hmlu mapy, zachraňuje preživších kolonistov, obchoduje s orbitálnymi firmami a opravuje únikovú loď (Štartovací modul) – s jedným veľkým morálnym rozhodnutím na samom konci.

---

## ✅ 1. Dokončené (Hotové a overené v kóde)
*Tieto systémy tvoria funkčné jadro hry a sú plne integrované:*

- [x] **Základná mapa a pohyb postavy:** Mapa AETHEL-4 (aktuálne 34×34), zóny, odomykacie podložky za peniaze, pohyb postavy po mape, kamera s plynulým sledovaním postavy (`ZAMERAŤ` drží kameru na postave, kým sa hráč nepohne – `Core/simulation.js`).
- [x] **Základná herná slučka:** Ručná ťažba surovín pri postave, osobný inventár (batoh), centrálny HUB, predaj surovín za kredity, centrálna pec.
- [x] **Prvé výrobné budovy:** Vrták, generátor, tavná pec, lis, dopravné pásy.
- [x] **Hlavný cieľ (Prototyp):** Štartovací modul rozdelený do 4 fáz opravy + systém vylepšení (`Core/logistics.js` – odmena za poslednú fázu sa pripíše korektne len raz).
- [x] **Manažment UI (`Ui/management.js`):** Prehľad továrne, Výroba (čerpá reálne dáta z `Data/`, zobrazuje stav lisu), Energia, Logistika, Sklady, Objednávky, Vylepšenia.
- [x] **Bezpečná správa receptov (`Core/simulation.js`):** Pri zmene receptu na stroji sa nepoužité vstupy aj hotový výstup bezpečne vrátia do HUB-u (žiadna strata surovín).
- [x] **Mobilná optimalizácia (`Ui/mobile.js`, `style.css`):** Tlačidlá veľkosti min. 48 px, tlačidlo `MANAŽMENT` vedľa `MENU`, skrytie spodnej lišty pri otvorenom paneli, spoľahlivé ukladanie pri minimalizovaní prehliadača a obsluha tlačidla `Späť`.
- [x] **PC a Tablet ovládanie (`Ui/controls.js`):** Pohyb postavy klávesmi, skratky (`Esc`, `M`, `1–4`, `+/−`), zoom kolieskom myši, automatické skrytie virtuálneho joysticku pri použití myši.
- [x] **Tutoriál a tempo (`main.js`):** Hlášky miznú po 4 sekundách, základné kroky navádzajú hráča, ceny a tempo prototypu sú vyvážené.
- [x] **Základ Co-op knižnice:** Lokálny súbor `lib/peerjs.min.js` (v1.5.4) zapojený do projektu.

---

## 🔄 2. Rozpracované (Hotové v kóde, čaká na dôkladné otestovanie)
*Kód je napísaný, ale pred ďalším rozširovaním je nutné prejsť tieto mechaniky v hre a overiť, že neobsahujú chyby:*

- [ ] **Pokročilá logistika (`Core/logistics.js`, `Data/buildings.js`, `Render/renderer.js`):**
  - *Ako to funguje:* **Rozdeľovač** posiela prichádzajúce suroviny striedavo rovno a doprava. **Zlučovač** striedavo odoberá suroviny zo vstupných pásov do jedného výstupu. Karta *Logistika* v manažmente vypisuje zoznam stojacich (zaseknutých) pásov pre rýchlu diagnostiku.
  - *Úloha:* Otestovať priepustnosť pri plnom zaťažení a vizuálne vykreslenie smerov.
- [ ] **Skladový systém a presný transfer (`Ui/transfer.js`, `Ui/management.js`):**
  - *Ako to funguje:* HUB funguje ako centrálny sklad. Hráč môže stavať prídavné sklady a cez transfer okno presúvať presne zvolené množstvo konkrétnej suroviny medzi svojím batohom, HUB-om, pecou, lisom a štartovacím modulom.
  - *Úloha:* Otestovať hraničné prípady (plný batoh, prázdny sklad, rýchle klikanie).
- [ ] **Systém objednávok (`Data/orders.js`, `Ui/management.js`):**
  - *Ako to funguje:* Hráč prijме zákazku, sleduje jej priebeh priamo na HUD obrazovke (`main.js`, `index.html`) a odovzdá tovar priamo z HUB-u za kredity. Stav objednávok sa ukladá.
  - *Úloha:* Overiť kompletný cyklus prijatia, uloženia, načítania hry a odovzdania.
- [ ] **Kontextové tlačidlo AKCIA a Pauza (`Core/simulation.js`, `main.js`):**
  - *Ako to funguje:* Text na hlavnom akčnom tlačidle sa dynamicky mení podľa toho, pri akom objekte postava hráča stojí. Otvorenie manažmentu v singleplayeri hru zapauzuje (v co-ope beží svet ďalej, aby druhý hráč nie je zaseknutý).
  - *Úloha:* Otestovať na rôznych rozlíšeniach (najmä tablet/mobil na šírku – landscape).

---

## 🔥 3. Prednostne dokončiť (Kritické úlohy pred veľkou expanziou)
*Tieto kroky musia byť hotové ako prvé, aby bol základ čistý, stabilný a pripravený na 5-hodinový obsah v Singleplayeri aj Co-ope:*

- [x] **1. Upratanie a audit kódu:**
  - *Postup:* Skontrolovať súbory `Core/storage.js`, `Net/coop.js` a `Ui/hud.js` (HUD momentálne vykresľuje `main.js`). Ak sú nepoužívané, bezpečne ich odstrániť alebo zlúčiť, aby v projekte nezostával mŕtvy kód mätúci pri ďalšom vývoji. *(Hotovo: `Core/storage.js`, `Net/coop.js` aj nepoužívané `Ui/hud.js` odstránené).*
- [ ] **2. Kompletná Co-op synchronizácia postáv a sveta (Host-Klient architektúra):**
  - *Ako to funguje:*
    - **Pohyb a prítomnosť oboch postáv:** Obaja hráči majú na mape svoju fyzickú postavu (`player1` a `player2`), vlastný batoh a nezávislú kameru. Pozícia `[x, y]`, smer natočenia a aktuálna animácia (beh, ťažba, stavanie) sa posielajú cez PeerJS (~20× za sekundu) s plynulou interpoláciou pohybu druhého hráča na obrazovke (plus ukazovateľ smeru/vzdialenosti na okraji obrazovky, ak je spoluhráč mimo záber).
    - **Autorita Hosta:** Host je jediná autorita (source of truth) pre svet, budovy a HUB. Klient neposiela zmeny stavu priamo, ale posiela *požiadavky na akciu* (napr. `MINE_TILE`, `BUILD_REQUEST`, `TRANSFER_ITEM`, `ACCEPT_ORDER`). Host overí vzdialenosť postavy klienta a suroviny, vykoná akciu a rozpošle aktualizovaný stav.
    - **Zdieľaná ekonomika vs. Osobné vybavenie:** HUB, peniaze, výskum, odomknuté zóny a objavená hmla mapy sú **spoločné pre oboch hráčov**. Každý hráč má však **vlastný batoh** a vlastné vylepšenia skafandra/vrtáka.
  - *Stav implementácie:* Základná hostiteľsko-klientská synchronizácia a bezpečnostné mechanizmy sú implementované a pokryté automatickými testami (`Core/state.js`, `Coop/coopManager.js`, `Core/simulation.js`, `Ui/management.js`, `Ui/transfer.js`, `Ui/menu.js`, `Ui/controls.js`, `Ui/inventory.js`, `Ui/mobile.js`, `Render/renderer.js`, `main.js`, `index.html`, `style.css`, `server.js`). **Fyzické hranie na mobile/tablete ani test dvoch zariadení zatiaľ neprebehli**; sú zámerne odložené do veľkého update.
- [ ] **3. Úprava úvodu hry na „Ručnú drinu“ (Kapitola 0):**
  - *Ako to funguje:* Hráč (aj jeho co-op parťák) začína **bez akýchkoľvek strojov a pásov**. Na začiatku má len postavu s ručným krompáčom a malým batohom. Železo, meď a povrchové uhlie musí fyzicky dobehnúť vyťažiť ručne, odniesť v batohu do centrálnej pece v HUB-e a ručne vyrobiť prvé plechy a drôty. Až splnením úvodnej opravy/výskumu získa recepty na prvý generátor, vrták a pásy.
  - *Stav implementácie:* Implementované v kóde (`Data/planets.js`, `Data/items.js`, `Data/buildings.js`, `Data/research.js`, `Core/state.js`, `Core/simulation.js`, `Coop/coopManager.js`, `Render/renderer.js`, `Ui/controls.js`, `Ui/inventory.js`, `Ui/transfer.js`, `Ui/management.js`, `main.js`, `style.css`) — povrchové ložisko uhlia v štartovacej zóne, štartovací batoh 12 slotov, ručná ťažba 15 ks/min (4.0 s), oprava Centrálnej pece (4× železná ruda + 2× uhlie), ručná výroba plátov a drôtov v Batohu a HUB-e (Singleplayer aj Co-op), uzamknutie stavby strojov/pásov do výskumu `Základná automatizácia (+12 slotov batohu, +150 CR)` a migrácia starších uložených pozícií. **Zostáva otestovať** v reálnej hre (SP aj Co-op) na mobile/tablete.

---

## ❌ 4. Nedokončené (Čaká na implementáciu – Jadro veľkej mapy AETHEL-4)
*Kompletný návrh 5-hodinovej hry. Všetky systémy sú matematicky previazané a rozdelené do kapitol.*

### A. Matematický model výroby a logistiky (Zlaté pomery)
Aby hra pôsobila prehľadne ako *Satisfactory* a hráč si vedel linky ľahko spočítať na displeji telefónu, všetky základné takty sú nastavené na násobky **15 / 30 / 60 kusov za minútu (ks/min)**:

| Kategória | Entita / Stroj | Rýchlosť / Kapacita | Pomer a logika fungovania |
| :--- | :--- | :--- | :--- |
| **Ťažba** | Ručná ťažba (Postava) | **15 ks/min** (1 ks / 4 s) | Pomalý štart (v co-ope vedia dvaja hráči ťažiť 30 ks/min spolu), motivuje k stavbe prvého vrtáka. |
| **Ťažba** | Vrták Mk1 / Mk2 / Mk3 | **30 / 60 / 120 ks/min** | Mk1 presne zásobí 1 Tavnú pec Mk1. |
| **Doprava** | Pás Mk1 / Mk2 / Mk3 | **60 / 120 / 240 ks/min** | Pás Mk1 utiahne presne **2× Vrták Mk1** (30+30=60). |
| **Doprava** | Nákladný dron | **50 ks / let** | Lieta medzi vzdialenými biómami (napr. Sopka → HUB), spotrebúva batérie/palivo. |
| **Spracovanie** | Tavná pec Mk1 | **30 ks/min** (1 ingot / 2 s) | Pomer 1:1 s Vrtákom Mk1. |
| **Spracovanie** | Lis / Montážnik Mk1 | **15 – 30 ks/min** | Z ingotov vyrába plechy, drôty, skrutky, ozubenia a obvody. |
| **Chémia** | Čerpadlo + Rafinéria | **60 m³/min → 30 paliva + 15 zvyšku** | **Logika vedľajšieho produktu:** Ak sa naplní zásobník zvyšku (plast/ťažký olej), rafinéria sa zastaví. Hráč ho musí spracovať alebo spáliť. |

### B. Elektrická sieť a energetická matematika
* **Zjednodušenie pre mobil:** Namiesto ťahania káblov ku každému stroju zvlášť fungujú **Elektrické stĺpy** ako zónové vysielače (dosah **7×7 políčok**). Káble sa ťahajú len medzi stĺpmi.
* **Výkon a spotreba (MW):**
  * *Výroba:* Uhoľný generátor (**30 MW**), Veterná turbína (**15–35 MW** podľa počasia), Solárny panel (**20 MW** cez deň, **0 MW** v noci), Geotermálny generátor (**100 MW** – len na gejzíroch v Sopke), Jadrový reaktor (**300 MW** – vyžaduje uránové články a vodu).
  * *Spotreba:* Vrták Mk1 (**5 MW**), Pec Mk1 (**10 MW**), Lis (**10 MW**), Montážnik (**15 MW**), Rafinéria (**25 MW**).
  * *Akumulátory:* Ukladajú prebytočnú energiu (kapacita **100 MWh**) na pokrytie noci alebo špičiek.
  * *Výpadok pri preťažení:* Ak `Spotreba > Výroba + Akumulátory`, sieť vypadne (ističe). Hráč musí dobehnúť k rozvodni alebo HUB-u, odpojiť časť továrne (alebo nastaviť **priority okruhov**: 1. Obrana/Oprava, 2. Energie, 3. Výroba) a manuálne nahodiť istič.

### C. Logika mapy AETHEL-4 a kapitolový progres (~5 hodín = 300 minút)
Mapa sa zväčší **4× (na cca 70×70 až 80×80 políčok)**, pribudne **minimapa** (zobrazujúca aj polohu co-op spoluhráča) a **Hmla vojny (Fog of War)**, ktorú odkrývajú postavy hráčov svojím pohybom alebo pomocou prieskumných radarov. Mapa nie je otvorená naraz – je rozdelená do **5 logických zón (biómov)** prepojených s kapitolami a príbehom:

1. **Kapitola 1: Prežitie a prebudenie (0 – 30 min) | Bióm: Štartovacia planina (Bezpečná zóna)**
   * *Príbeh:* Havária lode, prvé rádiové šumy a denníky stratenej kolónie.
   * *Progres:* Ručná ťažba železa, medi a uhlia → oprava centrálneho HUB-u → odomknutie prvého uhoľného generátora, vrtáka Mk1 a pásov Mk1.
2. **Kapitola 2: Priemyselný základ a výskum (30 – 90 min) | Bióm: Les a Riečne údolie**
   * *Príbeh:* Objav prvej opustenej výskumnej stanice a záchrana prvého kolonistu (Inžinier).
   * *Progres:* Stavba **Výskumného stromu** (6 vetiev: *Ťažba, Výroba, Logistika, Energia, Údržba, Prieskum* – odomyká sa za vyrobené suroviny). Voda bráni prechodu postáv → hráč musí vyrobiť **mosty** (po ktorých postavy prebehnú) a **vodné čerpadlá**. Začiatok obchodu s 1. firmou.
3. **Kapitola 3: Expanzia, ropa a trh (90 – 150 min) | Bióm: Púšť a Kaňony**
   * *Príbeh:* Nález havarovaného konvoja kolónie. Prvé piesočné búrky (spomaľujú pohyb postavy vonku bez ochrany).
   * *Progres:* Skaly blokują cestu → výskum **výbušnín na odstrel skál**. Ložiská **ropy** → rafinéria, plasty, obvody, rýchlejšie pásy Mk2 a **inteligentné rozdeľovače** (filtre, priority, prepad do skladu). Odomknutie dynamického trhu (ponuka/dopyt, grafy, exkluzívne zmluvy s 3 firmami).
4. **Kapitola 4: Extrémne prostredie a automatizácia (150 – 240 min) | Bióm: Ľadové údolie a Hlboké jaskyne**
   * *Príbeh:* Rozlúštenie dát z ruín o skutočnom dôvode pádu pôvodnej kolónie.
   * *Progres:* Do jaskýň treba vyraziť **tunely**, do ľadového údolia musí mať postava oblečený **vyhrievaný skafander** (inak mrzne a spomaľuje). Ťažba **titánu** a **kryštálov**. Nasadenie **opravárenských a zberných dronov**, modulov rýchlosti/úspory do strojov (úrovne 1–3) a pretaktovania.
5. **Kapitola 5: Srdce planéty a Únik (240 – 300 min) | Bióm: Sopečná kaldera**
   * *Príbeh:* Odhalenie tajomstva kolónie (AI jadro kolónie chcelo planétu premeniť na stroj na úkor posádky) a **finálne morálne rozhodnutie** (Zničiť jadro a zachrániť planétu vs. Prevziať kontrolu pre maximálny zisk; v co-ope hlasujú obaja hráči).
   * *Progres:* Ťažba **uránu**, geotermálna a jadrová energia, výroba motorov, batérií a finálnych dielov vesmírnej lode. Nastúpenie postáv do lode a štart = dokončenie hry.

### D. Údržba, počasie a obrana proti frustrácii
* **Cyklus času a počasia:** Deň a noc (ovplyvňuje solárne panely a viditeľnosť okolo postavy – v noci postava svieti baterkou), ročné obdobia, dážď, piesočné búrky a blesky. Nebezpečné búrky sú vždy **ohlásené 2 minúty vopred** varovaním na HUD.
* **Stavy strojov (Matematika opotrebovania):**
  * Každý stroj má odolnosť `100 % → 0 %`: **V poriadku** (100–50 %) → **Opotrebovaný** (49–20 %, výkon −20 %) → **Kritický** (19–1 %, iskrenie, výkon −50 %) → **Zaseknutý / Zničený** (0 %, výroba stojí).
  * *Dôležité pravidlo (anti-frustrácia):* Stroj na 0 % nezmizne a nezničí políčko natrvalo – len sa zastaví, kým k nemu postava nedobehne a neopraví ho náradím, alebo kým ho automaticky neobslúži **Opravárenský dron**. Proti búrkam sa stavajú **Bleskozvody a ochranné kupoly**.
  * *Ochrana proti „soft-locku“:* Mapa obsahuje záložné ložiská surovín, aby hráč nikdy nemohol zostať bez kľúčovej suroviny na dohratie.

### E. Tycoon ekonomika, Osada, Postava a Ovládanie (QoL)
* **Dynamický trh:** Ceny surovín kolíšu podľa ponuky a dopytu (predaj veľkého množstva zrazí cenu). Hráč sleduje denné grafy, využíva sezónne akcie alebo riskuje na **čiernom trhu**.
* **Firmy a financie:** 3 odberateľské korporácie, budovanie reputácie, vyjednávanie cien, exkluzívne zmluvy, prehľad čistého zisku a nákladov.
* **Preživší kolonisti a osada:** Hráč zachraňuje kolonistov na mape, stavia im ubikácie a dodáva jedlo/energiu. Osada okolo HUB-u **vizuálne rastie** a špecialisti dávajú pasívne bonusy (napr. `+10 % rýchlosť pecí`, `+15 % výkupné ceny`).
* **Osobné vybavenie postavy (RPG prvky bez vozidiel):**
  * Hráč si vylepšuje priamo svoju postavu: **Rýchlejšie topánky / exoskeleton** (rýchlejší beh po mape), **Lepší vrták** (rýchlejšia ručná ťažba), **Väčší batoh**, **Skener rudy** (ukazuje ložiská pod hmlou), **Ochranný skafander** (odolnosť voči chladu v ľadovom údolí a teplu v sopke), **Ručné náradie** na rýchle opravy. *(Žiadne vozidlá – pohyb zabezpečuje beh postavy a neskôr teleportačné plošiny medzi zónami).*
* **Pomocníci:** Robot spoločník (nasleduje postavu a pomáha ťažiť/niesť náklad), drony na opravy, zberné drony, technici.
* **Pohodlie stavania (QoL na mobil):**
  * Ťahanie pásu jedným ťahom prsta s automatickými zákrutami.
  * Kopírovanie nastavení stroja, ukladanie **plánov liniek (blueprints)**, hromadné búranie označením oblasti a tlačidlo **Krok späť (Undo)** pre poslednú akciu.

---

## 🎨 5. Grafika, Plná Animácia Sveta a Publikovanie (Produkcia & Google Play)
*Grafická fáza sa bude realizovať **krok po kroku podľa postupu v pláne** (od jadra a prvých strojov až po ďalšie biómy). Vizuálna stránka hry je postavená na **2.5D šikmom 3/4 pohľade pod uhlom** s Y-sortingom (aby postava mohła prirodzene prejsť pred budovami aj za nimi) a **100 % animovanom prostredí**.*

### Povinný animačný štandard (`Render/renderer.js` – Postupne pre súčasný aj budúci obsah)
* **Krok 5.1 – Základný Animačný Engine & Postavy:**
  - Zavedenie globálneho animačného časovača (`animTime`), systému vetra (`windStrength`) a Y-sortingu pre 2.5D pohľad pod uhlom.
  - **Hráči (Singleplayer aj Co-op):** Plynulé 4-smerové/8-smerové animácie behu (vrátane vírenia prachu pod nohami), animácia mávania krompáčom pri ručnej ťažbe, animácia zvárania/opravy kľúčom pri stavbe a oprave strojov, kužeľ svetla z baterky v noci. Co-op postavy sú odlíšené farbou skafandra a menovkou nad hlavou.
* **Krok 5.2 – Základné stroje, HUB a príroda štartovacej zóny:**
  - **Stromy, kríky a vysoká tráva:** Plynulé kývanie korún vo vetre (sínusová deformácia / snímková animácia). Rýchlosť a uhol naklonenia stromov sa dynamicky menia podľa sily vetra.
  - **Vrták, Pec, Lis, Generátor, Pásy:** Každý stroj má **3 vizuálne stavy** (*Nečinný*, *Pracujúci* s rotujúcim vrtákom/piestom/plameňmi/dymom, *Porucha* s iskrením a tmavým dymom). Pásy majú plynulý pohyb textúry aj surovín. HUB a Štartovací modul menia vzhľad podľa fázy opravy.
* **Krok 5.3 – Pokročilé stroje, biómy, počasie a drony:**
  - **Voda, láva a ložiská:** Animované vlnky na riekach, bublajúca láva v sopke, para nad gejzírmi, trblietanie kryštálov a žiara uránu.
  - **Veterné turbíny, Rafinéria, Elektrické stĺpy:** Rotujúce lopatky podľa vetra, bublajúce nádrže, elektrické výboje na stĺpoch a ukazovatele nabitia na akumulátoroch.
  - **Drony a Kolonisti:** Vznášanie sa dronov s animovaným tieňom a laserovým lúčom pri oprave/zbere; pohyb kolonistov v osade.
* **Pravidlo pre všetky budúce prvky:** Pri akomkoľvek ďalšom rozširovaní hry (nový stroj, nová ozdoba, nový bióm) **musí byť súčasťou grafického kroku aj definícia jeho animácie** v rendereri – žiadny nový objekt nesmie zostať bez pohybu alebo časticového efektu.

### Ďalšie produkčné kroky:
- [ ] **Zvukový dizajn a hudba:** Zvuky krokov, ťažby, bzučania strojov, šumenia vetra v stromoch, praskania bleskov, varovných sirén a pokojný ambientný soundtrack.
- [ ] **Systémové funkcie pre hráčov:**
  - Viac uložených pozícií (Save slots) + export/import zálohy do `.json` súboru.
  - Kompletná lokalizácia jazykov (**Slovenčina / Angličtina**).
  - **Kreatívny režim (Sandbox):** Neobmedzené suroviny a energia na voľné testovanie a stavanie.
  - Systém úspechov (Achievements), denných úloh a obrázkových príbehových scén.
- [ ] **Balenie do Android aplikácie (Capacitor):**
  - Prevod webového projektu do natívneho Android balíka (`.aab`).
  - Napojenie životného cyklu aplikácie (`App.addListener('appStateChange')` a `backButton`) na automatické ukladanie a navigáciu.
- [ ] **Testovanie na reálnom hardvéri:** Kontrola výkonu (stabilných 60 FPS pri veľkej továrni aj s animáciami stromov a strojov), latencie co-op pohybu postáv cez mobilné dáta/Wi-Fi, spotreby batérie a presnosti dotykov na rôznych veľkostiach displejov.
- [ ] **Publikovanie na Google Play Console:**
  - Príprava grafiky a textov: Ikona aplikácie (512×512), propagačná grafika, snímky obrazovky z hrania, popis hry a Zásady ochrany súkromia (Privacy Policy).
  - **Uzavretý test (Closed Testing):** Splnenie podmienky Google Play pre nové účty – nazbierať minimálne **12 aktívnych testerov na 14 dní nepretržite**.
  - Produkčné vydanie hry na Google Play.

---

## 🌌 6. Plán do budúcna po kompletnom spravení hry
*Tieto nápady sa nebudú riešiť skôr, kým nebude prvá mapa AETHEL-4 na 100 % dokončená, plne naanimovaná, vyladená a vydaná na Google Play:*

- [ ] **Rozšírenie o novú planétu (KALT-7):** Využitie pripravenej štruktúry v `Data/planets.js` na vytvorenie novej ľadovej/extrémnej planéty s vlastnými unikátnymi surovinami, zamŕzaním potrubí/pásov, novými animáciami snehových víchric a novým príbehom pre hráčov, ktorí dohrali základnú hru.


---

## 🧪 7. Technický audit – 9. 12. 2026

*Audit bol vykonaný nad zdrojovým kódom vetvy `main` (commit `097dba0`). V tejto etape neboli menené herné mechaniky. Ide o statickú kontrolu kódu; hranie na dvoch fyzických zariadeniach sa musí otestovať samostatne.*

### 🟢 Prvá oprava – bezpečné ukladanie (implementované, CI úspešné)

- [x] **A/B rotácia:** nové uloženie zapisuje iba do druhého slotu, takže posledný platný slot ostáva zachovaný.
- [x] **Kontrola integrity:** envelope obsahuje verziu formátu, poradové číslo a FNV-1a kontrolný súčet; zápis sa po uložení znovu načíta a overí.
- [x] **Obnova:** načítanie skúša oba sloty, preskočí poškodený/neplatný obsah a obnoví najnovšiu platnú pozíciu.
- [x] **Spätná kompatibilita:** existujúce neobalené v3 uloženia sa stále načítajú; pri ďalšom ukladaní prejdú do nového formátu.
- [x] **Testy:** pridané testy pre rotáciu slotov, poškodený najnovší slot, zlyhanie zápisu, starý formát a úplne neplatné uloženia.
- [x] **CI:** pridaný GitHub Actions workflow na `npm test` a `npm run lint`.
- [x] **Overenie CI:** GitHub Actions prešiel úspešne na commite `1867809c0d84642d061eb9f691f7871a17a62519` — `npm test` aj `npm run lint` úspešné. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48281649023).

Súbory: `Core/state.js`, `tests/state.test.js`, `package.json`, `.github/workflows/ci.yml`.

### 🟠 Druhá oprava – co-op validácia pozície (implementované, CI úspešné)

- [x] **Ignorovanie sfalšovanej polohy v akcii:** host používa remotePlayer.targetX/targetY a ignoruje payload.clientPos.
- [x] **Dosah stavebných akcií:** host kontroluje dosah pri stavaní, búraní, presune, otočení, predaji, zapnutí/vypnutí stroja a zmene receptu.
- [x] **Ochrana zmeny receptu:** kontrola typu a dosahu lisu sa vykoná pred zmenou receptu.
- [x] **Validácia pohybu:** host odmieta nečíselné a mimo-mapové súradnice, ako aj skoky nezodpovedajúce povolenej rýchlosti; obmedzuje rozsah animácie a zobrazovaných údajov o batohu.
- [x] **Regresné testy:** pridané testy sfalšovanej pozície, legitímnej akcie v dosahu a teleportu.
- [x] **Overenie CI:** GitHub Actions prešiel úspešne — testy ukladania aj co-op pozície a kontrola syntaxe. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48282029639).

Súbory: Core/simulation.js, Coop/coopManager.js, tests/coop-security.test.js.
### 🟠 Tretia oprava – hostom riadený inventár hráča 2 (implementované, CI úspešné)

- [x] **Hostom vlastnený inventár:** hráčov inventár 2, kapacita batohu a osobné upgrady sú uložené v stave hosta a prenášajú sa v snapshot-e.
- [x] **Transfery:** host počíta vloženie/vybratie/predaj podľa vlastného inventára; hodnoty clientHave a clientFreeBag už neurčujú množstvo.
- [x] **Ručná výroba a výskum:** vstupné suroviny a kapacita sa overujú z inventára uloženého na hostovi, nie z clientInv/clientCarryMax.
- [x] **Ručná ťažba:** klient posiela požiadavku na ťažbu; host kontroluje ložisko, vzdialenosť, kapacitu a minimálny čas medzi ťažbami.
- [x] **Obnova spojenia:** inventár a osobné upgrady hráča 2 sa synchronizujú zo snapshotu hosta a ukladajú do hernej pozície.
- [x] **Regresné testy:** overené falšované množstvá pri vkladaní aj vyberaní a zachovanie kapacity batohu.
- [x] **Overenie CI:** GitHub Actions prešiel — automatické testy aj kontrola syntaxe. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48282577448).

Súbory: Core/state.js, Core/simulation.js, Coop/coopManager.js, tests/coop-security.test.js.
### 🟠 Štvrtá oprava – ochrana co-op požiadaviek a limit hráčov (implementované, CI úspešné)

- [x] **Autorizácia na úrovni klienta hosta:** host prijíma herné akcie iba od otvoreného spojenia evidovaného v jeho zozname spojení.
- [x] **Ochrana proti replay útokom:** reqId sa ukladá per spojenie; opakovaná požiadavka dostane pôvodné potvrdenie a nespustí akciu druhýkrát.
- [x] **Limit hráčov:** P2P host odmieta ďalšie spojenie; relay server odmieta druhého klienta. Limit je host + jeden hosť.
- [x] **Regresné testy:** neregistrované spojenie, opakovaný reqId a odmietnutie druhého P2P hosťa.
- [x] **Overenie CI:** GitHub Actions úspešné — testy aj syntax. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48283027933).
- [x] **Relay autentifikácia servera:** dokončené v piatej oprave nižšie; serverové tokeny sú viazané na session a peerId.

Súbory: Coop/coopManager.js, server.js, tests/coop-security.test.js.
### 🟠 Piata oprava – relay autentifikácia a životnosť miestnosti (implementované, CI úspešné)

- [x] **Serverom vydané tokeny:** host a klient dostanú kryptograficky náhodný token; server ho overuje pri každom POSTe.
- [x] **Väzba identity:** token je viazaný na rolu, peerId a miestnosť; cudzie peerId a pokus o prevzatie host role sú odmietnuté.
- [x] **Povolené správy:** klient môže posielať iba player_move/client_action; host iba state_sync/client_action_ack/room_full.
- [x] **Veľkosť dát:** relay odmieta payloady nad 64 KB.
- [x] **Obnova hosta:** host sa môže znovu pripojiť iba s pôvodným tokenom a peerId.
- [x] **Heartbeat:** aktívne SSE spojenia udržiavajú miestnosť živú; neaktívna miestnosť sa odstráni po 2 minútach bez účastníkov.
- [x] **Integračné testy:** overené tokeny, falšovanie peerId/role, zakázané typy správ, limit miestnosti a rate limiting.
- [x] **Overenie CI:** GitHub Actions prešiel vrátane relay integračných testov, rate limitu a syntaxe. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48283745385).
- [x] **Rate limiting:** 30 správ/s na klientsku session a 60 správ/s na host session; prekročenie vráti HTTP 429. Integračný test overuje limit klienta.

Súbory: server.js, Coop/coopManager.js, tests/relay-server.test.js, .github/workflows/ci.yml.
### 🟠 Šiesta oprava – bezpečné vrátenie obsahu pri búraní (implementované, CI úspešné)

- [x] **Spoločná obnova zásob:** `recoverBuildingContentsToHub()` presunie všetky kladné položky skladov, vstupov a výstupov do HUB-u pred odstránením stavby.
- [x] **Logistické buffery:** vráti predmety z pásov, splitter/merger bufferov a miner `bufferOut`; legacy `itemOnBelt` sa nezapočíta druhýkrát oproti `items`.
- [x] **Všetky cesty odstránenia:** opravené singleplayer búranie, predaj vybratej stavby aj co-op predaj spracovaný hostom.
- [x] **Refundácia:** vrátené suroviny sa nepripočítavajú ku kreditovej refundácii; idú samostatne do HUB-u.
- [x] **Regresné testy:** stroje a sklad, pásy a spätná kompatibilita, buffer vrtáka, splitter/merger buffery, singleplayer búranie, predaj vybratej stavby a co-op predaj.
- [x] **Overenie CI:** všetky testy a kontrola syntaxe prešli. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48284721827).

Súbory: `Core/simulation.js`, `tests/building-recovery.test.js`, `.github/workflows/ci.yml`.

### 🔴 Kritické opravy pred ďalším rozširovaním

- [ ] **Co-op – autorita hosta a validácia akcií:** `Core/simulation.js / applyHostCoopAction(), Coop/coopManager.js`. **Opravené:** host vlastní inventár hráča 2 a jeho osobné upgrady, ukladajú sa do hostiteľskej pozície; transfery, predaj, ručná výroba, výskum a ručná ťažba používajú hostom overené údaje. `clientPos` sa ignoruje; stavebné a strojové akcie kontrolujú dosah; pohybové pakety kontrolujú hranice mapy, rýchlosť, priechod odomknutými dlaždicami a kolízie s budovami po celej trase. Host odmieta akcie z neregistrovaných spojení a opakované `reqId` spracuje iba raz. P2P aj relay obmedzujú miestnosť na jedného hosťa (spolu max. 2 hráči). **Zostáva:** úplná validácia okrajových prípadov všetkých typov akcií a reálne testy spojenia na dvoch zariadeniach (odložené do veľkého update podľa dohody).
- [x] **Stavanie a búranie – dosah postavy:** `Core/simulation.js / isPlayerWithinBuildRange(), placeBuildingAt(), sellSelectedBuilding()`. Singleplayer kontroluje dosah 3,2 políčka pri stavbe, búraní, presune (hráč musí byť pri pôvodnej aj cieľovej pozícii) a predaji vybratej budovy. Co-op host už nezávisle kontroluje dosah podľa poslednej hostom prijatej pozície hosťa. **Regresné testy:** odmietnutie vzdialenej stavby, búrania, presunu aj predaja; existujúce testy co-op dosahu ostávajú. **CI:** úspešné na commite `89a607ed35ed66e353445b26f66efe0090ddf5e7` — [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48285154226).
- [x] **Búranie – strata obsahu:** `Core/simulation.js / recoverBuildingContentsToHub(), placeBuildingAt(), sellSelectedBuilding(), applyHostCoopAction()`. Pred odstránením sa sklad, vstupy a výstupy strojov, položky pásu, buffer rozdeľovača/zlučovača a zásoba vrtáka vrátia do HUB-u. Staršie `itemOnBelt` sa považuje za zrkadlo poľa `items`, aby sa predmet nevrátil dvakrát. Kreditová refundácia za budovu zostáva oddelená od vrátených surovín; HUB ich prijme aj pri plnej kapacite batohu. **Regresné testy:** pec/strojové zásoby, pás vrátane legacy poľa, buffer vrtáka, singleplayer búranie a co-op predaj. **CI:** úspešné na commite `d26d825579814c9e695af388b880389263fba933` — [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48284876827).
- [x] **Ukladanie – obnova zo zálohy:** `Core/state.js / saveGame(), loadGame()`. A/B sloty sa striedajú, ukladajú poradové číslo a kontrolný súčet, zápis sa overuje opätovným načítaním a poškodený slot sa preskočí v prospech poslednej platnej pozície. Staršie v3 uloženia sú kompatibilné.

### 🟠 Siedma oprava – dosah stavania a búrania v singleplayeri (implementované, CI úspešné)

- [x] **Stavanie:** nemožno postaviť budovu mimo dosahu postavy.
- [x] **Búranie a predaj:** nemožno odstrániť ani predať vzdialenú budovu.
- [x] **Presun:** hráč musí byť v dosahu pôvodnej stavby aj cieľového miesta.
- [x] **Co-op:** host naďalej nezávisle overuje dosah podľa svojej autoritatívnej pozície hosťa.
- [x] **Regresné testy:** vzdialená stavba, búranie, presun a predaj; testy co-op dosahu.
- [x] **Overenie CI:** všetky testy a kontrola syntaxe prešli. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48285154226).

Súbory: `Core/simulation.js`, `tests/building-recovery.test.js`.

### 🟠 Ôsma oprava – smerovanie a deterministický pohyb pásov (implementované, CI úspešné)

- [x] **Kontrola vstupnej strany:** pás neprijme automaticky dopravený predmet z nesprávnej strany; neplatný transfer zachová predmet na zdrojovom páse.
- [x] **Dvojfázový update:** pohyb existujúcich predmetov je oddelený od odovzdávania; nový predmet sa v tom istom tik-u neposunie znova na ďalší pás.
- [x] **Regresné testy:** rovnaká linka pri oboch poradiach `placedBuildings`, odmietnutie nesprávneho vstupu a prijatie zo správnej strany.
- [x] **Overenie CI:** 25 testov simulácie a hry úspešných, 2 relay testy úspešné, syntax check úspešný. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48285875778).

Súbory: `Core/logistics.js`, `tests/logistics.test.js`, `.github/workflows/ci.yml`.

### 🟠 Deviata oprava – priechodnosť zmiešaných rúd v peci (implementované, CI úspešné)

- [x] **Výber rudy:** pec vyberá iba vstupnú rudu, ktorej zodpovedajúci výstupný buffer ešte nie je plný. Plný buffer železných ingotov preto nezastaví spracovanie medi alebo kremíka.
- [x] **Smerovanie výstupu:** miner, pec a lis odovzdávajú predmety pásom s informáciou o zdrojovej pozícii; pás tak vie overiť vstupnú stranu aj pri výstupe stroja.
- [x] **Regresné testy:** plný výstup železa a dostupná meď; odmietnutie výstupu pece do pásu s nesprávnou vstupnou stranou.
- [x] **Overenie CI:** testy simulácie/logistiky, relay testy a syntax check úspešné. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48286122353).

Súbory: `Core/simulation.js`, `tests/production.test.js`, `.github/workflows/ci.yml`.

### 🟠 Desiata oprava – priechodnosť výstupných bufferov (implementované, CI úspešné)

- [x] **Pec a lis:** pri odovzdávaní výstupu skúšajú dostupné položky postupne; nekompatibilný prvý typ už neblokuje ďalší typ, ktorý cieľový stroj vie prijať.
- [x] **Sklad:** rovnako skúša ďalšie uložené položky, ak cieľ neprijíma prvý typ.
- [x] **Smerovanie:** výstupy strojov odovzdávajú zdrojovú pozíciu, aby sa pri pásoch uplatnila kontrola vstupnej strany.
- [x] **Regresné testy:** pec → lis, lis → lis a sklad → lis s nekompatibilným prvým výstupom.
- [x] **Overenie CI:** 32 testov simulácie/hry úspešných, 2 relay testy úspešné, syntax check úspešný. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48286531036).

Súbory: `Core/logistics.js`, `Core/simulation.js`, `tests/production.test.js`.

### 🟠 Jedenásta oprava – správne správanie pri nedostatku energie (implementované, CI úspešné)

- [x] **Nulová energia:** stroje majú 0 % efektivitu a nespracúvajú vstupy; odstránený predchádzajúci núdzový výkon 20 %.
- [x] **Čiastočná energia:** efektivita sa vypočíta ako výroba/spotreba, ohraničená na 0–100 %.
- [x] **Regresné testy:** nulová výroba zastaví pec; čiastočná výroba 45/60 jednotiek energie dáva 75 % efektivitu a zodpovedajúci postup výroby.
- [x] **Overenie CI:** 34 testov simulácie/hry úspešných, 2 relay testy úspešné, syntax check úspešný. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48286688926).

Súbory: `Core/simulation.js`, `tests/production.test.js`.

### 🟠 Dvanásta oprava – kolízie postavy s budovami (implementované, CI úspešné)

- [x] **Kolízie:** pohyb postavy kontroluje kruhový polomer voči pôdorysu každej postavenej budovy vrátane väčších footprintov.
- [x] **Plynulý pohyb:** pohyb po osiach sa vyhodnocuje samostatne, takže postava sa môže kĺzať pozdĺž steny namiesto úplného zaseknutia pri diagonálnom pohybe.
- [x] **Regresné testy:** blokovanie pohybu cez budovu, kĺzanie popri budove a kolízia väčšieho pôdorysu.
- [x] **Overenie CI:** 37 testov simulácie/hry úspešných, 2 relay testy úspešné, syntax check úspešný. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48287022758).

Súbory: `Core/simulation.js`, `tests/movement.test.js`, `.github/workflows/ci.yml`.

### 🟠 Trinásta oprava – férové poradie spracovania rúd v peci (implementované, CI úspešné)

- [x] **Round-robin výber:** pri viacerých dostupných rudách sa po dokončení receptu posunie kurzor na ďalší druh, takže železo nemôže trvalo vytláčať meď a kremík.
- [x] **Stabilný časovač:** `activeOreKey` drží rovnaký recept počas celého cyklu; čiastočne odpracovaný čas sa neprenesie na inú rudu s odlišným časom tavenia.
- [x] **Plné buffery:** výber preskakuje rudy, ktorých príslušný výstup je plný.
- [x] **Regresné testy:** čiastočný cyklus železa pokračuje bez zmeny receptu, potom sa spracuje meď; predchádzajúci test plného výstupného buffra zostáva.
- [x] **Overenie CI:** 38 testov simulácie/hry úspešných, 2 relay testy úspešné, syntax check úspešný. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48287250746).

Súbory: `Core/simulation.js`, `tests/production.test.js`.

### 🟠 Štrnásta oprava – serverom kontrolovaná trasa pohybu v co-ope (implementované, CI úspešné)

- [x] **Kontrola celej trasy:** host vzorkuje pohybovú trasu a odmietne pohyb cez uzamknuté dlaždice alebo budovy, aj keď koncová pozícia je už za prekážkou.
- [x] **Singleplayer:** rovnaká kontrola trasy sa používa pri lokálnom pohybe; rýchlejší krok nemôže preskočiť cez budovu.
- [x] **Co-op autorita:** klientská kolízia nie je jedinou ochranou; host opakuje kontrolu podľa svojho stavu sveta.
- [x] **Regresné testy:** priechod cez budovu s cieľom za ňou je odmietnutý, krátky voľný pohyb je prijatý; pokryté aj kĺzanie pri stene.
- [x] **Overenie CI:** 40 testov simulácie/hry úspešných, 2 relay testy úspešné, syntax check úspešný. [Výsledok CI](https://github.com/nosayy/Factory-Tycoon/actions/runs/48287609054).

Súbory: `Core/simulation.js`, `Coop/coopManager.js`, `tests/movement.test.js`, `tests/coop-security.test.js`.

### 🟠 Funkčné chyby a nesúlad mechaník

- [x] **Logistika – smer prijímania pásov:** `Core/logistics.js / acceptsBeltInput(), deliverItemToTarget(), acceptsItemAtTile()`. Pri automatickom presune pás odovzdá predmet iba pásu, ktorého vstupná strana susedí so zdrojom a zodpovedá jeho smeru. Neplatný vstup predmet nezmaže ani nepresunie.
- [x] **Logistika – závislosť od poradia stavania:** `Core/logistics.js / updateBelts()`. Aktualizácia má dve fázy: najprv posunie iba predmety, ktoré boli na pásoch na začiatku tik-u, potom vykoná odovzdanie vedúceho predmetu. Novo prijatý predmet sa začne pohybovať až v ďalšom tik-u, takže výsledok nezávisí od poradia `placedBuildings`.
- [x] **Tavná pec – priorita surovín:** `Core/simulation.js / updateSimulation()`. Výber rudy používa round-robin kurzor; rozpracovaný recept si drží `activeOreKey`, takže časovač sa nemieša medzi rôznymi časmi tavenia. Po dokončení receptu sa priorita posunie na ďalší druh rudy, ktorý má vstup aj miesto vo výstupnom buffri.
- [x] **Energia – núdzová prevádzka 20 %:** `Core/simulation.js / updateSimulation()`. Odstránené umelé minimum 20 %: pri nulovej výrobe je efektivita 0 % a stroje nespracúvajú vstupy; pri čiastočnej výrobe sa výkon škáluje pomerom výroba/spotreba (max. 100 %).
- [x] **Základné výrobné pomery a energia:** `Data/buildings.js`, `Data/items.js`. Vrták Mk1: 2,0 s = 30 ks/min; bohatšie ložisko a výskum sú samostatné bonusy. Tavná pec: všetky základné rudy 2,0 s = 30 ks/min. Lis: recepty 4,0 s, výstup 15–30 ks/min podľa množstva. Výkon: generátor 30 MW, vrták 5 MW, pec 10 MW, lis 15 MW. Regresné testy kontrolujú tieto pomery a skutočný cyklus vrtáka; po doladení lisu čaká posledné CI potvrdenie.
- [x] **Kolízie postavy:** `Core/simulation.js / isPlayerPositionBlocked(), updateSimulation()`. Postava už neprechádza cez umiestnené budovy; kolízia zohľadňuje obdĺžnikový pôdorys stavby a umožňuje kĺzanie pozdĺž steny pri diagonálnom pohybe.

### 🟡 Výkon a infraštruktúra testovania

- [ ] **Výkon hlavnej slučky:** `main.js`. Každý snímok sa volá `resizeCanvas()` a `updateHud()`; zbytočne sa opakujú merania rozloženia a DOM aktualizácie. **Oprava:** reagovať na skutočnú zmenu rozmerov a prekresľovať HUD len pri zmene dát.
- [ ] **Co-op prenos dát:** `Coop/coopManager.js / sendStateSnapshot()`. Celé pole `placedBuildings` sa posiela približne každých 0,12 s. Pri veľkej továrni to bude zbytočne zaťažovať sieť. **Oprava:** najprv stabilizovať správnosť, potom zaviesť zmenové/delta správy a obmedzené snapshoty.
- [x] **Počet hráčov:** P2P aj relay vynucujú limit host + jeden hosť; ďalší klient je odmietnutý.
- [x] **Relay server – falšovanie rolí a neautorizované správy:** `server.js /api/coop/stream`, `/api/coop/send`. Server vydáva náhodné session tokeny hostovi aj klientovi, viaže ich na peerId/rolu, overuje token pri každom odoslaní a povoľuje iba očakávané typy správ. Hostiteľský token chráni aj opätovné pripojenie hosta. Payload je limitovaný na 64 KB. **Opravené:** rate limiting na 30 správ/s pre klienta a 60 správ/s pre hosta.
- [x] **Relay server – životnosť aktívnej miestnosti:** `server.js` obnovuje `lastActive` pri každom heartbeat-e, keď je host alebo klient pripojený; miestnosť sa odstráni až po odpojení všetkých účastníkov a uplynutí 2 minút.
- [x] **Build a základná automatická testovacia infraštruktúra:** `scripts/build.js` vytvára statický balík v `dist/` a overuje lokálne importy/asset-y; CI build prešiel. Testy pokrývajú save, co-op, logistiku a základné výrobné pomery. **Otvorené:** rozšíriť integračné testy kompletných výrobných reťazcov a logistiku pri plnom zaťažení.
- [ ] **Co-op relay pri statickom hostingu:** `server.js` poskytuje relay cez Express, ale pri nasadení iba na GitHub Pages sa tento Node server nespúšťa. Záložné `/api/coop/*` spojenie preto vyžaduje samostatný Node hosting; pri statickom hostingu zostáva dostupné iba priame P2P, ak sieť dovolí spojenie.

### Overovacie scenáre pred uzavretím auditu

- [ ] Singleplayer: nová hra → ručná ťažba → oprava pece → ručná výroba → výskum → prvý generátor/vrták/pás → všetky 4 fázy modulu.
- [ ] Ukladanie: uložiť, načítať, poškodiť primárny slot, obnoviť záložný slot, otestovať plné úložisko a staršiu verziu uloženia.
- [ ] Logistika: rovné pásy, zákruty, opačné smery, plný výstup, splitter, merger a sklad (zostáva širšie integračné testovanie pri plnom zaťažení). [x] Automatické testy už overujú striedanie výstupov splitteru a príjem zo všetkých troch správne orientovaných vstupov mergeru. [x] Zmiešané rudy v peci: plný výstup jedného kovu už neblokuje spracovanie inej rudy, ak má jej výstup miesto.
- [ ] Transfer: prázdny/plný batoh, prázdny/plný sklad, každá surovina, rýchle opakované kliknutia a zmena receptu.
- [ ] Co-op P2P aj relay: host/klient, všetky akcie, súčasné akcie oboch hráčov, odpojenie, obnovenie spojenia, neplatná pozícia a prekročené množstvo.
- [ ] Zariadenia: Android telefón, tablet na výšku aj šírku, desktop; dotyk, klávesnica, zoom, bezpečné okraje a návrat z pozadia.

*Poznámka: starší súbor `public/assets/aistudio/audit_33d2a479.txt` obsahuje aj už opravené zistenia (napr. potvrdenie Novej hry, klikateľnosť inventára a safe-area). Tento nový audit je kontrolou aktuálneho commitu a staršie zistenia sa nesmú automaticky považovať za stále platné.*
