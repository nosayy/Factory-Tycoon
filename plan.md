# 🏭 Factory Tycoon – Master Plán Vývoja & Herný Dizajn (AETHEL-4)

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
  - *Stav implementácie:* Kód kompletne napojený (`Core/state.js`, `Coop/coopManager.js`, `Core/simulation.js`, `Ui/management.js`, `Ui/transfer.js`, `Ui/menu.js`, `Ui/controls.js`, `Ui/inventory.js`, `Ui/mobile.js`, `Render/renderer.js`, `main.js`, `index.html`, `style.css`, `server.js`) — opravené ICE servery a záložný SSE+POST Relay, koalescencia `move`/`sync` HTTP požiadaviek, zámky `isPending`, `reqId`-chránené optimistické patche pre rýchle viacnásobné otáčanie/presun/receptúru u klienta, vkladaný `clientPos` priamo do `client_action`, opravené `OTOČIŤ (R)` aj pre postavené budovy, zdieľaný `getTileSize(state, vw, vh)` + presný `setTransform(targetW/vw, ..., targetH/vh)` + `getBoundingClientRect()` prepočet bez odchýlky pri rôznych DPI a rozlíšeniach, presné otváranie konkrétneho kliknutého objektu (HUB/Pec/Expedícia/Modul/Sklad/Lis) namiesto zámeny so susedným objektom, ochrana pred nechtene stlačenými novými plávajúcimi tlačidlami a 2-prstovým pinchom, adaptívne profily rozloženia (`phone-portrait`, `phone-landscape`, `tablet-portrait`, `tablet-landscape`, `desktop`) s dynamickým `--hud-safe-top` a `viewport-fit=cover`, klikateľný `#hud-inv`, automatický výber postavenej budovy u klienta, väčšie dotykové tlačidlá (`r: 20`), 2-prstový pinch-to-zoom, ochrana SP saveu a tlačidlo `ODPOJIŤ`. **Zostáva otestovať** v reálnej 2-hráčskej relácii na mobile a tablete.
- [ ] **3. Úprava úvodu hry na „Ručnú drinu“ (Kapitola 0):**
  - *Ako to funguje:* Hráč (aj jeho co-op parťák) začína **bez akýchkoľvek strojov a pásov**. Na začiatku má len postavu s ručným krompáčom a malým batohom. Železo, meď a povrchové uhlie musí fyzicky dobehnúť vyťažiť ručne, odniesť v batohu do centrálnej pece v HUB-e a ručne vyrobiť prvé plechy a drôty. Až splnením úvodnej opravy/výskumu získa recepty na prvý generátor, vrták a pásy.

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
