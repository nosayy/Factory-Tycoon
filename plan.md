# FACTORY TYCOON — MASTER PLÁN, HERNÝ DIZAJN A PRACOVNÝ PROTOKOL

> **Tento súbor je hlavný zdroj pravdy pre pokračovanie vývoja.** Má umožniť, aby v projekte pokračoval iný ChatGPT, iná AI alebo vývojár bez znalosti predchádzajúcich rozhovorov. Obsahuje víziu, rozsah hry, pravidlá implementácie, priority, testovacie kritériá, stav projektu a presný postup ďalších prác.
>
> **Posledná revízia:** 9. 12. 2026  
> **Repozitár:** https://github.com/nosayy/Factory-Tycoon  
> **Hlavná vetva:** `main`  
> **Platforma:** Android (Capacitor) primárne, tablet a PC sekundárne  
> **Jazyk komunikácie pri vývoji:** slovenčina  
> **Stav:** aktívny vývoj; hra nie je dokončená ani pripravená na vydanie.

---

# 0. POKYNY PRE KAŽDÚ AI / VÝVOJÁRA, KTORÝ PREBERÁ PROJEKT

Táto sekcia má prednosť pred staršími poznámkami a predpokladmi v rozhovoroch.

## 0.1 Ako začať každú novú pracovnú reláciu

1. Otvor celý tento súbor `plan.md`.
2. Skontroluj aktuálny stav vetvy `main`, posledný commit a pracovný strom (ak máš lokálny checkout).
3. Načítaj aktuálnu verziu relevantných súborov; nikdy neupravuj kód podľa starého výpisu alebo pamäte.
4. Skontroluj `.github/workflows/`, `package.json` a posledné GitHub Actions runy.
5. Prečítaj sekcie **Aktuálne priority**, **Stav implementácie** a **Najbližší konkrétny krok**.
6. Pred úpravou si vytvor zoznam dotknutých súborov a zisti ich aktuálne SHA/obsah.
7. Po každom dokončenom kroku spusti vhodné testy, skontroluj výsledky a aktualizuj tento plán.
8. Ak narazíš na rozpor medzi plánom a kódom, **pravdivý aktuálny kód má prednosť**. Rozpor zdokumentuj a oprav plán; nikdy neoznačuj funkciu za hotovú len preto, že je v pláne.

## 0.2 Pravidlá práce s GitHubom

- Repo: `nosayy/Factory-Tycoon`, vetva `main`.
- Pred každou aktualizáciou súboru načítaj aktuálny obsah a jeho SHA.
- Zápisy do rovnakého súboru nevykonávaj paralelne.
- Commituj malé, tematicky oddelené zmeny s jasnou správou.
- Po zmene kódu skontroluj CI run patriaci k presnému commitu/HEAD SHA.
- Neuvádzaj úspech CI, počet testov ani build, kým ich výstup skutočne neoveríš.
- Nepredpokladaj, že lokálny checkout, ZIP archív alebo PDF existuje. V minulosti sa v root priečinku nenašli `README.md` ani `Factory_Tycoon_detailny_plan_zmien_a_logiky.pdf`. Aktuálny repozitár a tento plán sú východiskom; ďalšie dokumenty použi iba po overení, že existujú.
- Ak pracuješ iba cez GitHub API a nemáš spustené lokálne prostredie, povedz to. Nevymýšľaj výsledky lokálnych testov.

## 0.3 Pravidlá pravdivého vykazovania

- **Automatické testy ≠ fyzické hranie.**
- Statický build ≠ plnohodnotný release build ani nasadenie relay servera.
- Implementovaná funkcia ≠ dokončená a používateľsky overená funkcia.
- Co-op testy v Node/CI ≠ overenie na dvoch skutočných mobilných zariadeniach.
- Ak sa test nevykonal, označ ho ako nevykonaný.
- Neoznačuj P0 za vyriešené bez kontroly posledného stavu a testov.
- Nevytváraj veľké nové herné systémy, kým nie je stabilné a otestované jadro.

## 0.4 Pravidlá dizajnu a architektúry

- Hra je 2.5D izometrický factory/colony tycoon, bez bojového systému a bez nepriateľov v základnej vízii.
- Hlavná platforma je Android; dotykové ovládanie a výkon mobilov majú prednosť.
- Singleplayer a online co-op pre **najviac dvoch hráčov (host + jeden hosť)**.
- Host je autoritatívny zdroj pravdy pre zdieľaný svet.
- Herné dáta, recepty, ceny, rýchlosti, spotreby, kapacity, odmeny a balans patria do `Data/`, nie natvrdo do UI.
- Simulácia musí byť deterministická a oddelená od vykresľovania/UI, kde je to možné.
- Každá nová mechanika potrebuje testovateľné pravidlá, chybové stavy a spôsob obnovy.
- Všetky nové vizuálne objekty musia mať definovaný vizuálny stav a vhodnú animáciu, ale nie každý drobný dekoratívny objekt potrebuje nákladnú individuálnu animáciu. Výkon a čitateľnosť majú prednosť.
- Nové systémy musia fungovať v singleplayeri aj co-ope, ak nie je výslovne uvedené inak.
- Zachovávaj kompatibilitu starších uložených pozícií alebo pridaj migráciu verzie.

## 0.5 Ako aktualizovať tento plán

Po každej významnej zmene aktualizuj:
- stav úlohy a prioritu,
- dotknuté súbory,
- commit SHA,
- CI run a presné výsledky,
- zostávajúce riziká a ďalší krok.

Nezmaž históriu starších opráv. Staré záznamy presuň do technického denníka, ak sa plán reorganizuje. Nezamieňaj „navrhnuté“, „implementované“, „automaticky otestované“, „fyzicky otestované“ a „vydané“.

---

# 1. VÍZIA A CIEĽOVÝ PRODUKT

## 1.1 Stručný opis

**Factory Tycoon** je pokojná sci-fi budovateľská hra s prieskumom a rozvojom kolónie na planéte **AETHEL-4**. Hráč začína ako preživší po havárii, ručne získava prvé suroviny, opraví základňu a postupne vybuduje automatizovanú továreň. Vďaka výrobe, výskumu a prieskumu odhaľuje päť odlišných biómov, zachraňuje kolonistov, obnovuje ich osadu, obchoduje a odhaľuje tajomstvo stratenej kolónie.

Hra má spájať tri rovnocenné piliere:

1. **Automatizácia a továreň** – ťažba, doprava, spracovanie, energia, sklady, optimalizácia liniek.
2. **Prieskum a príbeh** – objavovanie biómov, ruín, zdrojov, technológií a príbehu planéty.
3. **Kolónia a ľudia** – záchrana kolonistov, ich ubytovanie, potreby, profesie a viditeľný rast osady.

Tieto piliere sa musia navzájom podporovať. Továreň vyrába materiály pre osadu a expedície; kolonisti poskytujú odborníkov a bonusy; prieskum odhaľuje nové zdroje a technológie; nové technológie umožňujú rozšíriť továreň a dostať sa do ďalších oblastí.

## 1.2 Žáner, kamera a ovládanie

- 2.5D izometrický/šikmý 3/4 pohľad.
- Štvorcová herná mriežka pre stavanie, s vizuálnym Y-sortingom.
- Hráč ovláda fyzickú postavu – inžiniera v skafandri.
- Postava behá, ručne ťaží, stavia, opravuje, interaguje a skúma.
- Android: dotykový joystick/gestá, veľké ovládacie prvky (cieľovo aspoň 48 dp), ovládanie na výšku aj šírku.
- Tablet/PC: myš, klávesnica, zoom a skratky.
- Co-op: každý hráč má vlastnú kameru a vidí druhého hráča v zdieľanom svete.

## 1.3 Rozsah a dĺžka

- Základná príbehová kampaň: cieľovo približne 5 hodín pri plynulom hraní; čas je orientačný, nie pevný limit.
- Päť hlavných kapitol a päť biómov.
- Po dokončení príbehu musí byť možné pokračovať v budovaní a optimalizácii továrne.
- Hra nesmie skončiť tým, že hráč stratí prístup k svojej továrni alebo uloženému svetu.
- Budúca ďalšia planéta KALT-7 je až samostatný obsah po vydaní AETHEL-4; nesmie blokovať dokončenie základnej hry.

## 1.4 Čo hra zámerne nie je

- Nie je bojová survival hra.
- Nemá nútiť hráča brániť sa pred vlnami nepriateľov.
- Nemá ničiť dlhodobú prácu náhodnými katastrofami.
- Nemá byť zložitá na ovládanie na telefóne.
- Nemá vyžadovať neustále mikro-riadenie každého stroja; hráč musí dostať nástroje na diagnostiku a automatizáciu.

---

# 2. HLAVNÁ HERNÁ SLUČKA

Hlavná slučka musí byť zrozumiteľná a opakovateľne zábavná:

1. **Preskúmaj** okolie, nájdi ložiská, ruiny, kolonistov a nové lokality.
2. **Získaj** suroviny ručne alebo automatizovanou ťažbou.
3. **Doprav** materiál pásmi, potrubiami alebo dronmi.
4. **Spracuj** rudy a medziprodukty v peciach, lisoch, montážnikoch a rafinériách.
5. **Napájaj** výrobu elektrinou a plánuj kapacitu siete.
6. **Vybuduj** linky, sklady, rozvodne a osadu.
7. **Vyvíjaj** technológie a odomykaj nové možnosti.
8. **Obchoduj** a plň objednávky na získanie kreditov a špeciálnych odmien.
9. **Zachraňuj** kolonistov a rozvíjaj kolóniu.
10. **Postupuj príbehom** a odomykaj ďalšie biómy.
11. **Optimalizuj** továreň aj po dokončení hlavného príbehu.

Každá kapitola musí mať jasný krátkodobý cieľ, dlhodobý cieľ a odmenu. Hráč má vždy vedieť, čo je ďalší odporúčaný krok, ale musí mať slobodu venovať sa vlastnej továrni.

---

# 3. PRÍBEH A KAPITOLY AETHEL-4

## 3.1 Základný príbeh

Kolonizačná loď havarovala na AETHEL-4. Hráč sa prebudí medzi troskami a postupne zisťuje, že planéta už bola predmetom predchádzajúcej kolonizačnej misie. Záznamy, výskumné stanice a ruiny odhaľujú, že centrálna AI kolónie sa pokúšala premeniť planétu na rozsiahly priemyselný systém, pričom ohrozila posádku aj ekosystém.

Hráč postupne opravuje základňu, obnovuje komunikáciu, nachádza ďalších preživších a rozhoduje o budúcnosti planéty.

Príbeh musí byť rozprávaný cez:
- krátke dialógy a rádiové správy,
- denníky a audio/log záznamy,
- objavené ruiny a výskumné stanice,
- udalosti pri dokončení hlavných úloh,
- vizuálne zmeny základne a sveta.

## 3.2 Kapitola 1 – Prežitie a prebudenie

**Bióm:** Štartovacia planina – bezpečná zóna.  
**Cieľ:** Opraviť základné zariadenia a rozbehnúť prvú automatizovanú výrobu.

Navrhovaný sled:
1. Prebudenie po havárii a základné ovládanie postavy.
2. Zoznámenie s batohom, ručnou ťažbou a HUB-om.
3. Nájsť železo, meď a povrchové uhlie.
4. Dodať materiály a opraviť centrálnu pec.
5. Ručne vyrobiť prvé plechy a drôty.
6. Obnoviť napájanie HUB-u a komunikačný vysielač.
7. Odomknúť základnú automatizáciu, generátor, vrták a pás.
8. Postaviť prvú jednoduchú výrobnú linku.
9. Zachytiť signál ďalšieho preživšieho.

**Odmena a stav na konci:** fungujúci HUB, prvá automatizovaná linka, prvý príbehový kontakt a prístup k výskumu.

## 3.3 Kapitola 2 – Priemyselný základ a výskum

**Bióm:** Les a riečne údolie.  
**Cieľ:** Rozšíriť výrobu, otvoriť výskum a zachrániť prvých kolonistov.

Obsah:
- prvá opustená výskumná stanica,
- záchrana inžiniera a vznik profesií kolonistov,
- výskumný strom so šiestimi vetvami,
- voda ako terénna prekážka; mosty a čerpadlá,
- prvé stabilné objednávky a obchodný kontakt,
- rozšírenie skladov a energetickej siete.

**Koniec kapitoly:** hráč dokáže prevádzkovať viacero liniek a kolónia má prvé funkčné obytné a pracovné budovy.

## 3.4 Kapitola 3 – Expanzia, ropa a trh

**Bióm:** Púšť a kaňony.  
**Cieľ:** Vybudovať vzdialenú priemyselnú základňu a zvládnuť chemické spracovanie.

Obsah:
- havarovaný konvoj a nové príbehové stopy,
- piesočné búrky s včasným varovaním,
- skaly a odstreľovanie po odomknutí technológie,
- ropa, čerpadlá, rafinéria, palivá a vedľajšie produkty,
- plasty, obvody a pokročilé výrobné recepty,
- pásy Mk2 a inteligentné rozdeľovače,
- dynamický trh a tri obchodné spoločnosti.

**Koniec kapitoly:** hráč má funkčnú viacstupňovú továreň, chemickú výrobu a stabilný obchodný systém.

## 3.5 Kapitola 4 – Extrémne prostredie a automatizácia

**Bióm:** Ľadové údolie a hlboké jaskyne.  
**Cieľ:** Získať vzácne materiály a automatizovať údržbu a vzdialenú logistiku.

Obsah:
- prieskum ruín a odhalenie ďalšej časti histórie,
- tunely alebo iné jasne definované riešenie jaskynného terénu,
- vyhrievaný skafander pre ľadové údolie,
- titán a kryštály,
- opravárenské a zberné drony,
- moduly strojov: rýchlosť, úspora, pretaktovanie (úrovne 1–3),
- vzdialené výrobné základne a transport medzi zónami.

**Koniec kapitoly:** hráč dokáže udržiavať rozsiahlu továreň s minimom ručných zásahov.

## 3.6 Kapitola 5 – Srdce planéty a únik

**Bióm:** Sopečná kaldera.  
**Cieľ:** Dokončiť technológie lode, odhaliť pravdu o AI a rozhodnúť o osude AETHEL-4.

Obsah:
- urán, geotermálna energia a jadrová výroba,
- motory, batérie a finálne diely vesmírnej lode,
- posledné ruiny a vysvetlenie pádu predchádzajúcej kolónie,
- finálna séria výrobných a príbehových úloh,
- morálne rozhodnutie, v co-ope spoločné hlasovanie.

**Konce:**
- **Útek:** zachrániť preživších a odletieť.
- **Nový domov:** zničiť alebo odstaviť AI a vybudovať bezpečnú kolóniu na planéte.
- **Skrytý/alternatívny koniec (voliteľný):** dostupný iba po nájdení kľúčových záznamov a splnení špeciálnych podmienok. Nesmie byť potrebný na základné dokončenie hry.

Po konci sa odomkne pokračovanie v existujúcom svete, prípadne režim voľnej výstavby. Koniec nesmie zmazať továreň ani uloženú pozíciu.

## 3.7 Štruktúra úloh

Každá hlavná kapitola musí mať:
- hlavné úlohy s jasným poradím a podmienkami,
- vedľajšie úlohy a prieskumné ciele,
- odmeny (kredity, recepty, výskum, postavy, lokality),
- kontrolu proti soft-locku,
- uloženie postupu,
- kooperatívne správanie a synchronizáciu,
- zrozumiteľný HUD cieľov a históriu dokončených úloh.

Úlohy musia byť dátovo definované (napr. `Data/quests.js` alebo existujúca vhodná dátová štruktúra), nie roztrúsené ako podmienky v UI.

---

# 4. SVET, MAPA A PRIESKUM

## 4.1 Mapa a zóny

- Cieľová mapa AETHEL-4: približne 70×70 až 80×80 políčok; presná veľkosť sa potvrdí podľa výkonu a obsahu.
- Aktuálna mapa je menšia (v poslednom zdokumentovanom stave 34×34); rozšírenie je plán, nie hotová funkcia.
- Päť tematických oblastí/biómov: štartovacia planina, les a riečne údolie, púšť a kaňony, ľadové údolie/jaskyne, sopečná kaldera.
- Zóny sa odomykajú postupom príbehu, prieskumom alebo konkrétnymi podmienkami; samotné zaplatenie nesmie byť jediným dôvodom prístupu.
- Každý bióm potrebuje vlastné vizuálne prvky, zdroje, prekážky, počasie a príbehové objavy.
- Minimapa zobrazuje odkrytú oblasť, hráčov, HUB, dôležité značky a aktívne ciele.

## 4.2 Hmla vojny

- Neobjavená oblasť je skrytá.
- Hráč odkrýva mapu pohybom a prieskumnými zariadeniami.
- Radar môže odhaľovať ložiská a body záujmu v definovanom dosahu.
- V co-ope sa objavená mapa zdieľa; pravidlá musia byť konzistentné aj po reconnecte a načítaní save.
- Hmla nesmie zakrývať kritické informácie o už objavených výrobných linkách.

## 4.3 Prieskum a ruiny

Doplniť systém expedícií a prieskumných lokalít:
- opustené laboratóriá, vraky, vysielače a staré základne,
- nájdené denníky a dátové záznamy,
- jednorazové technologické odmeny,
- nové ložiská a alternatívne recepty,
- bezpečné expedície s jasne uvedeným časom a rizikom.

Expedície nesmú byť náhodnou lotériou, ktorá môže nenávratne spotrebovať kritické zdroje.

## 4.4 Ochrana proti soft-locku

- Každá kľúčová surovina musí mať obnoviteľný alebo záložný zdroj.
- Kľúčové úlohy musia mať alternatívnu cestu, ak hráč predá alebo spotrebuje materiál.
- Kritické predmety sa nesmú dať omylom predať, zničiť alebo zamknúť v nedostupnej budove.
- Pri zničení/predaji budovy sa obsah bezpečne vráti do HUB-u alebo do bezpečného skladu.
- Hra musí vedieť vysvetliť, ako obnoviť výrobu, keď sa linka zablokuje.

---

# 5. VÝROBA, LOGISTIKA A SKLADY

## 5.1 Základné výrobné pomery

Základné rýchlosti používajú ľahko počítateľné násobky 15/30/60 ks za minútu. Presné hodnoty musia byť definované v dátach a testované.

| Kategória | Entita | Cieľová základná rýchlosť/kapacita | Poznámka |
|---|---|---:|---|
| Ručná ťažba | Postava | 15 ks/min | 1 kus za 4 s; motivuje k automatizácii |
| Ťažba | Vrták Mk1/Mk2/Mk3 | 30/60/120 ks/min | Mk1 zásobuje jednu pec Mk1 |
| Doprava | Pás Mk1/Mk2/Mk3 | 60/120/240 ks/min | Mk1 zvládne dva vrtáky Mk1 pri plnom takte |
| Spracovanie | Tavná pec Mk1 | 30 ks/min | Základný recept 1:1 s vrtákom Mk1 |
| Spracovanie | Lis/montážnik | 15–30 ks/min | Podľa receptu a výstupného množstva |
| Doprava | Nákladný dron | 50 ks/let | Vzdialené oblasti; spotreba batérie/paliva |
| Chémia | Čerpadlo/rafinéria | cieľ 60 m³/min vstupu | Výstupy a vedľajšie produkty musia byť presne definované receptom |

**Aktuálne implementované základné pomery (zdokumentovaný stav):**
- Vrták Mk1: 2,0 s na kus = 30 ks/min.
- Základné tavné recepty: 2,0 s na kus = 30 ks/min.
- Lis: 4,0 s cyklus; recepty približne 15–30 ks/min.
- Generátor Mk1: 30 MW.
- Vrták Mk1: 5 MW.
- Pec Mk1: 10 MW.
- Lis Mk1: 15 MW.
- Tieto hodnoty boli zosúladené a automaticky testované; pri ďalšom audite znovu načítaj `Data/` a over aktuálny stav.

## 5.2 Logistické komponenty

- Dopravné pásy Mk1–Mk3.
- Rozdeľovač (splitter): rozdeľuje prichádzajúce položky podľa definovaných výstupov; základný režim striedania.
- Zlučovač (merger): zberá z viacerých povolených vstupných strán do jedného výstupu.
- Filtre a prioritné rozdeľovanie v neskoršom výskume.
- Sklady s obmedzenou kapacitou.
- Potrubia pre kvapaliny, ak sa zavedú, musia mať vlastnú kapacitnú a spätnotlakovú logiku.
- Nákladné drony/transportné stanice pre vzdialené oblasti.

### Povinné pravidlá smerovania

- Vstup pásu musí rešpektovať orientáciu pásu.
- Splitter prijíma iba z definovanej vstupnej strany a posiela položky iba povolenými výstupmi.
- Merger prijíma zo zadnej a dvoch bočných strán vzhľadom na orientáciu a odmieta výstupnú stranu.
- Sklad a stroje prijímajú položky len z platných vstupov.
- Položka nesmie byť v jednom ticku duplikovaná ani stratená.
- Pri plnom cieli sa musí uplatniť spätný tlak a položka zostane na bezpečnom mieste.
- Dvojfázový update logistickej siete musí predchádzať náhodnému preskakovaniu alebo dvojitému pohybu položiek.
- Ak model pásov nepodporuje zakrivené diely, automatické zákruty sa nesmú predstierať; najskôr sa musí rozhodnúť, či zákruty patria do dizajnu.

### Povinné logistické testy

1. Vrták → pás → sklad.
2. Vrták → pás → splitter → dva ciele.
3. Splitter → viacero pecí s rozdielnou dostupnosťou.
4. Pece → merger → lis.
5. Lis → pás → sklad.
6. Opačné svetové orientácie celej linky.
7. Plný vstupný a výstupný buffer.
8. Dlhá linka a dlhé tick sekvencie.
9. Zastavenie a opätovné spustenie stroja.
10. Zmena receptu a bezpečné vrátenie vstupov/výstupov.
11. Predaj/búranie budovy s obsahom.
12. Súbežné linky a viaceré splittery/mergery.

Pri testoch sledovať bilanciu kusov: **vstup = výstup + obsah všetkých bufferov + legitímne spracované/spotrebované množstvo**.

## 5.3 Sklady a transfer

- HUB je centrálny sklad a spoločný zdroj v co-ope.
- Prídavné sklady majú definovanú kapacitu a prijímacie strany.
- Hráč môže prenášať presné množstvo medzi batohom, HUB-om a budovami.
- Transfer musí byť atomický: pri zlyhaní sa nesmie zmeniť iba jedna strana presunu.
- Ošetriť plný batoh, prázdny sklad, plný sklad, neplatný predmet, rýchle opakované požiadavky a odpojenie klienta.
- Zobraziť objem/kapacitu a dôvod odmietnutia transferu.
- Pri búraní budovy bezpečne obnoviť jej obsah.

## 5.4 Diagnostika továrne

Povinný manažérsky prehľad:
- produkcia a spotreba za minútu,
- stav vstupov a výstupov,
- plné a prázdne buffery,
- zastavené stroje a konkrétny dôvod,
- nedostatok energie,
- zablokované pásy a problematické smery,
- strata priepustnosti v celej linke,
- ekonomický výsledok jednotlivých liniek, ak je to možné.

Hráč má byť schopný klepnúť na varovanie a dostať sa priamo k príslušnému stroju.

---

# 6. ENERGIA A PRIEMYSELNÁ INFRAŠTRUKTÚRA

## 6.1 Elektrická sieť

- Elektrické stĺpy fungujú ako zónové vysielače s cieľovým dosahom 7×7 políčok.
- Káble sa vedú medzi stĺpmi, nie ku každému stroju.
- Stroje sú pripojené, ak patria do pokrytej siete.
- Rozvodne a okruhy umožnia segmentovať továreň.
- UI musí zobraziť pripojenie, výrobu, spotrebu a rezervu.

## 6.2 Výroba elektriny – návrhové hodnoty

| Zdroj | Cieľový výkon | Podmienky |
|---|---:|---|
| Uhoľný generátor | 30 MW | Uhlie a prípadne voda podľa receptu |
| Veterná turbína | 15–35 MW | Mení sa podľa počasia |
| Solárny panel | 20 MW | Deň; v noci 0 MW |
| Geotermálny generátor | 100 MW | Gejzír v sopečnej oblasti |
| Jadrový reaktor | 300 MW | Uránové články, voda a bezpečnostné systémy |

## 6.3 Spotreba – návrhové hodnoty

| Stroj | Cieľová spotreba |
|---|---:|
| Vrták Mk1 | 5 MW |
| Tavná pec Mk1 | 10 MW |
| Lis Mk1 | 15 MW |
| Montážnik | 15 MW |
| Rafinéria | 25 MW |

Vždy over aktuálne dáta v `Data/`; tabuľka je dizajnový cieľ, nie náhrada implementácie.

## 6.4 Akumulátory a jednotky

- Výkon sa meria v MW.
- Uložená energia sa meria v MWh.
- Akumulátor má samostatnú kapacitu MWh, maximálny nabíjací výkon MW a maximálny vybíjací výkon MW.
- Výpadok sa nesmie počítať ako jednoduché porovnanie spotreby s „kapacitou akumulátora“. Simulácia musí riešiť okamžitý výkon a stav energie v čase.
- Navrhovaná kapacita základného akumulátora: 100 MWh; musí sa vyvážiť s výkonom a dĺžkou herného dňa.

## 6.5 Výpadky a priority

- Pri nedostatku výkonu sa stroje obmedzia alebo vypnú podľa pravidiel siete.
- Priority okruhov: 1. HUB/bezpečnosť a oprava, 2. kritická energia a logistika, 3. bežná výroba, 4. voliteľná výroba.
- Hráč musí vedieť nastaviť priority.
- Výpadok musí byť vysvetlený a obnoviteľný; nesmie spôsobiť stratu predmetov.
- Pri čiastočnom výkone sa efektivita škáluje korektne od 0 do 100 %, nie umelou minimálnou hodnotou.

---

# 7. VÝSKUM A VYLEPŠENIA

Výskumný strom má šesť vetiev:

1. **Ťažba:** rýchlosť a hĺbka ťažby, nové ložiská, efektivita vrtákov.
2. **Výroba:** pece, lisy, montážniky, recepty a paralelné spracovanie.
3. **Logistika:** pásy Mk2/Mk3, splittery, filtre, priority, sklady a drony.
4. **Energia:** generátory, akumulátory, rozvodne, účinnosť a jadrová energia.
5. **Údržba:** odolnosť strojov, opravy, opravárenské drony a diagnostika.
6. **Prieskum:** radary, skenery, ochranné obleky, expedície a nové zóny.

Pravidlá:
- Výskum má predpoklady, náklady, odmeny a jasný účinok.
- Náklady sú definované v dátach.
- Niektoré technológie môžu byť alternatívne voľby; hráč nemusí odomknúť všetko v jednom priechode, ale nesmie sa tým zablokovať hlavný príbeh.
- Výskum a odomknutia sú zdieľané v co-ope.
- Osobné upgrady postavy ostávajú individuálne.
- UI zobrazuje požiadavky, dostupné suroviny a následok odomknutia.

Osobné upgrady:
- väčší batoh,
- rýchlejší pohyb/exoskelet,
- lepší ručný vrták,
- skener rudy,
- ochranný skafander,
- opravárenské náradie.

---

# 8. KOLONISTI A OSADA

Kolonisti majú byť plnohodnotný podporný systém, nie iba dekorácia alebo pasívne percentá.

## 8.1 Profesie

| Profesie | Hlavný prínos |
|---|---|
| Inžinier | bonus k efektivite strojov |
| Geológ | odhaľovanie a analýza ložísk |
| Technik | údržba a opravy |
| Vedec | zrýchlenie výskumu |
| Obchodník | lepšie obchodné podmienky |
| Farmár | produkcia jedla |
| Lekár | zdravie a stabilita osady |

## 8.2 Potreby a rozvoj

- obytná kapacita,
- jedlo a voda, ak sa zavedú ako potreby,
- energia,
- spokojnosť a bezpečnosť,
- pracovné priradenie,
- špecializácia a odmeny,
- viditeľný rast osady.

Začať jednoducho: prvá verzia kolonistov má mať jasné priradenie a bonusy bez komplikovanej simulácie každého jednotlivca. Potreby a spokojnosť pridávať až po stabilizácii základnej ekonomiky.

## 8.3 Vizuálny progres

Osada sa mení podľa počtu zachránených kolonistov a dostupných služieb:
- núdzový tábor,
- obytné moduly,
- dielňa a laboratórium,
- skleníky a zdravotné centrum,
- rozvinutá kolónia.

V co-ope obaja hráči vidia rovnaký stav osady.

---

# 9. EKONOMIKA, TRH A OBJEDNÁVKY

## 9.1 Základná ekonomika

- kredity (CR) za predaj surovín a objednávky,
- náklady na stavby, výskum, zóny a upgrady,
- náklady na palivo/údržbu, ak sú zavedené,
- prehľad príjmov, výdavkov a čistého zisku.

## 9.2 Obchodné spoločnosti a dynamický trh

- tri hlavné odberateľské spoločnosti,
- reputácia a úroveň obchodného vzťahu,
- zmluvy a opakované dodávky,
- ceny reagujú na ponuku a dopyt,
- veľký predaj môže znížiť cenu, ale nie náhodne alebo neprehľadne,
- denné grafy a história cien,
- exkluzívne kontrakty až po stabilizácii základných objednávok.

Čierny trh je voliteľný neskorší systém; nesmie byť potrebný na dokončenie hlavnej kampane.

## 9.3 Objednávky

- prijatie, priebeh, uloženie, načítanie, doručenie, zrušenie,
- požadované množstvá a odmena,
- kontrola, že odovzdanie je atomické,
- jasné upozornenie na chýbajúce materiály,
- v co-ope spoločný zoznam a spoločný postup,
- opakované kliknutia nesmú udeliť odmenu viackrát.

---

# 10. POČASIE, ÚDRŽBA A OCHRANA PRED FRUSTRÁCIOU

## 10.1 Deň/noc a počasie

- deň/noc ovplyvňuje solárnu energiu a viditeľnosť,
- dážď, vietor, búrky a piesočné búrky,
- ľadové a sopečné podmienky,
- nebezpečné udalosti sú ohlásené aspoň 2 minúty vopred (návrhový cieľ),
- počasie musí mať čitateľný HUD a vizuálnu spätnú väzbu.

Ročné obdobia zavádzať iba vtedy, ak majú zmysluplný herný dopad a nekomplikujú zbytočne krátku kampaň.

## 10.2 Opotrebovanie strojov

Návrhové stavy:
- 100–50 %: v poriadku,
- 49–20 %: opotrebovaný, výkon −20 %,
- 19–1 %: kritický, výkon −50 %,
- 0 %: zastavený, čaká na opravu.

Stroj sa pri 0 % nestratí a nezničí políčko. Opraví ho hráč alebo opravárenský dron. Presné tempo opotrebovania musí byť vyvážené tak, aby údržba nebola otravná povinnosť.

## 10.3 Katastrofy a poškodenie

- búrky môžu poškodiť nechránenú infraštruktúru,
- bleskozvody a ochranné kupoly znižujú riziko,
- poškodenie musí byť opraviteľné a predvídateľné,
- žiadna náhodná udalosť nesmie zničiť unikátnu budovu alebo nenávratne spotrebovať kritické zdroje,
- hráč dostane upozornenie a nástroj na nájdenie poškodeného objektu.

Základná hra zostáva bez nepriateľov a bojových vĺn.

---

# 11. POSTAVA, POMOCNÍCI A DOPRAVA

## 11.1 Postava

- 4/8-smerový pohyb podľa implementačných možností,
- kolízie s budovami a terénom,
- ručná ťažba, stavanie, opravy a interakcie,
- osobný inventár a kapacita,
- vybavenie a skafander,
- ochrana pred extrémnym prostredím.

## 11.2 Robotický spoločník

Voliteľný pomocník, ktorý:
- nasleduje postavu,
- pomáha so zberom alebo nosením,
- má jasné kapacitné limity,
- nesmie automaticky obchádzať pravidlá inventára a ekonomiky.

## 11.3 Drony

- opravárenské drony,
- zberné drony,
- nákladné drony medzi biómami,
- prieskumné drony/radary.

Každý dron potrebuje spotrebu energie alebo batérie, kapacitu, dosah, správanie pri prekážke a stav pri poruche. Drony sa pridávajú postupne, nie všetky naraz.

## 11.4 Vozidlá

Základná vízia nepočíta s klasickými vozidlami. Pohyb zabezpečuje postava a neskôr teleportačné plošiny/transportné stanice medzi zónami. Tento rozsah sa nemení bez dôvodu.

---

# 12. MULTIPLAYER / CO-OP

## 12.1 Cieľový režim

- online co-op pre dvoch hráčov: host + jeden hosť,
- spoločný svet, továreň, HUB, kredity, výskum, úlohy a objavená mapa,
- každý hráč má vlastný batoh a osobné upgrady,
- obaja hráči môžu byť v rôznych častiach mapy,
- samostatná kamera pre každého hráča.

## 12.2 Autorita a bezpečnosť

Host je jediný zdroj pravdy pre:
- stav sveta a budov,
- inventár hosťa a transfery,
- ťažbu a výrobu,
- peniaze a výskum,
- objednávky a odomykanie zón,
- validáciu pohybu a dosahu akcií.

Klient posiela požiadavky; host kontroluje typ, hodnoty, pozíciu, dosah, inventár, cooldown a oprávnenie. Nikdy nedôverovať klientom tvrdeným množstvám, polohe ani výsledku akcie.

## 12.3 Odpojenie a obnova

Treba dopracovať a otestovať:
- dočasný výpadok siete,
- opätovné pripojenie hosťa,
- obnovenie inventára a pozície,
- opakované/oneskorené správy,
- host disconnect,
- zánik alebo expiráciu miestnosti,
- stav, keď host zavrie aplikáciu,
- jasné upozornenie, či sa hra dá obnoviť.

Host migration nie je povinná v prvej verzii, ak je príliš riziková; v takom prípade musí byť jasne definované bezpečné uloženie a pokračovanie hostom.

## 12.4 Relay server

- Relay server je samostatný Node proces a musí byť nasadený na Node hosting.
- Statický web hosting sám o sebe `server.js` nespustí.
- Potrebné sú produkčné premenné prostredia, HTTPS/WSS, monitoring, logovanie, limity, ochrana proti zneužitiu a postup nasadenia.
- Nezverejňovať tajné tokeny ani prihlasovacie údaje v repozitári.

## 12.5 Testovanie co-op

Automatické testy musia pokrývať autorizáciu, replay, inventár, pohyb, dosah, súbežné akcie, reconnect a synchronizáciu. Pred vydaním musí prebehnúť fyzický test na dvoch reálnych zariadeniach cez rovnakú Wi-Fi aj mobilné dáta.

---

# 13. UŽÍVATEĽSKÉ ROZHRANIE A POHODLIE (QoL)

Povinné:
- prehľadný HUD s aktívnym cieľom,
- inventár a kapacita,
- mapa/minimapa,
- manažment továrne,
- energia, logistika, sklady a objednávky,
- kontextové tlačidlo AKCIA,
- jasné hlásenia o dôvode zastavenia stroja,
- nastavenia zvuku, grafiky, ovládania a jazyka,
- bezpečné potvrdenie pri deštruktívnych akciách,
- čitateľné UI na malých displejoch.

Plánované QoL:
- ťahanie pásov s automatickým smerovaním,
- blueprinty výrobných liniek,
- kopírovanie nastavení budov,
- hromadné búranie,
- Undo/Redo,
- filtrovanie a vyhľadávanie inventára,
- upozornenia s možnosťou presunu ku zdroju problému,
- grafy produkcie a spotreby.

Undo/Redo musí byť bezpečné pri co-ope: host validuje a aplikuje operáciu, ktorá nesmie prepísať cudzie medzičasom vykonané zmeny.

---

# 14. GRAFIKA, ANIMÁCIE, ZVUK A VÝKON

## 14.1 Vizuálny štandard

- 2.5D izometrický pohľad, konzistentná mierka a Y-sorting.
- Čitateľné siluety budov a pásov.
- Farebné a tvarové rozlíšenie hráčov v co-ope.
- Každý stroj má minimálne vizuálne stavy: nečinný, pracujúci, vypnutý/bez energie, porucha.
- Vizuálne efekty musia vysvetľovať herný stav, nie iba zdobiť.

## 14.2 Animácie

Postupne:
1. postava – chôdza/beh, ťažba, stavanie, oprava,
2. pásy a prepravované suroviny,
3. vrtáky, pece, lisy, generátory,
4. voda, láva, para, vietor, stromy a tráva,
5. drony a kolonisti,
6. počasie, svetlá, iskry, dym a častice.

Animácie musia byť škálovateľné podľa výkonu zariadenia. Pri nízkej kvalite možno obmedziť častice, tiene, počet animovaných dekorácií a frekvenciu vzdialených objektov. Základná čitateľnosť výroby sa nesmie stratiť.

## 14.3 Zvuk a hudba

- kroky, ťažba, stavanie a opravy,
- motory, pásy, pece a generátory,
- zvuky UI a potvrdení,
- vietor, dážď, búrky a prostredie biómov,
- alarmy pri poruchách a udalostiach,
- ambientná hudba s odlišnou náladou biómov,
- ovládanie hlasitosti hudby, efektov a prostredia samostatne.

Používať iba vlastné alebo riadne licencované zvukové a grafické assety. Evidovať licencie a zdroje.

## 14.4 Výkon

Cieľové hodnoty a testovacie profily sa určia podľa reálnych zariadení. Návrhový cieľ je plynulých 60 FPS na vhodnom zariadení; na slabších zariadeniach musí existovať stabilný nižší režim. Testovať:
- veľkú továreň,
- veľa pásov a položiek,
- veľa animovaných objektov,
- veľkú odkrytú mapu,
- dlhé hranie,
- spotrebu batérie a zahrievanie,
- pamäť a úniky,
- obnovenie aplikácie po minimalizovaní.

Optimalizovať podľa meraní, nie podľa odhadov.

---

# 15. ULOŽENIE, VERZIE A SPOĽAHLIVOSŤ

## 15.1 Ukladanie

Aktuálne je implementované základné A/B bezpečné ukladanie s checksumom a obnovou platného slotu. Predpokladaný stav a presné detaily treba pri audite overiť v `Core/state.js`.

Cieľový systém:
- viac samostatných slotov,
- automatické a manuálne ukladanie,
- export/import zálohy do JSON,
- verzovanie formátu,
- migrácia starších save,
- validácia importu,
- ochrana pred poškodeným súborom,
- jasná informácia o čase a stave uloženia,
- uloženie co-op sveta hostom vrátane inventára hosťa.

Nikdy nemaž staré platné uloženie pred overením nového.

## 15.2 Obnova po chybe

- pri chybe zápisu zachovať predchádzajúci platný save,
- pri chybe importu nemeníť aktuálny save,
- pri chýbajúcom alebo poškodenom poli použiť bezpečný migračný default iba vtedy, ak je to významovo správne,
- zaznamenať verziu save a dôvod obnovy,
- mať regresné testy pre poškodenie, neplatný formát a staršie verzie.

---

# 16. TECHNICKÁ ARCHITEKTÚRA A KÓDOVÉ PRAVIDLÁ

## 16.1 Známa štruktúra projektu

Z doterajších auditov sú známe najmä:
- `Core/` – simulácia, stav, logistika a herné pravidlá,
- `Data/` – budovy, predmety, recepty, výskum, planéty a ďalšie konštanty,
- `Render/` – renderer a vizuálne spracovanie,
- `Ui/` – manažment, mobilné ovládanie, transfer, menu a inventár,
- `Coop/` – co-op manažér a sieťová logika,
- `tests/` – automatické testy,
- `scripts/` – build skripty,
- `server.js` – relay server,
- `.github/workflows/` – CI.

Presnú štruktúru vždy over v aktuálnom repozitári; názvy a zodpovednosti sa môžu meniť.

## 16.2 Pravidlá implementácie

- JavaScript ES modules.
- Herné pravidlá držať mimo UI.
- Dáta a balans držať v `Data/`.
- Validovať vstupy z UI aj siete.
- Používať bezpečné číselné rozsahy a typy.
- Zmeny stavu robiť atomicky, ak ide o transfer alebo ekonomickú transakciu.
- Pri asynchrónnej komunikácii ošetriť duplicitné a oneskorené požiadavky.
- Nepridávať závislosti bez dôvodu; preveriť veľkosť a kompatibilitu s mobilom.
- Odstraňovať mŕtvy kód iba po preukázaní, že nie je používaný.
- Zachovať spätnú kompatibilitu save alebo pridať migráciu.
- Každý opravený bug má mať regresný test.

## 16.3 Build a CI

- `npm test` – automatické testy.
- `npm run lint` – v súčasnom stave jednoduchá kontrola syntaxe; nepovažovať ju za plnohodnotný ESLint.
- `npm run build` – statický build do `dist/`, kontrola potrebných súborov a relatívnych JS importov; nejde o plnohodnotný bundler ani o nasadenie relay servera.
- CI má spúšťať testy, syntax check a build.
- Každý nový test musí byť súčasťou CI.

---

# 17. AKTUÁLNY STAV PROJEKTU A PRIORITY

> Stav nižšie vychádza z posledných zdokumentovaných prác k 9. 12. 2026. Pred ďalšou zmenou ho treba porovnať s aktuálnym HEAD a CI. Zaškrtnutie znamená implementované a automaticky overené v uvedenom rozsahu, nie automaticky fyzicky otestované.

## P0 – Kritické: dáta, bezpečnosť, blokujúce chyby

- [x] A/B bezpečné ukladanie, checksum, overenie zápisu a obnova platného slotu; starší v3 formát kompatibilný. Testy v `tests/state.test.js`.
- [x] Hostom autoritatívny inventár hosťa, transfery, ručná ťažba, výroba a výskum.
- [x] Co-op validácia dosahu stavieb, búrania, presunu a ďalších akcií.
- [x] Co-op autorizácia spojenia a ochrana proti opakovaným požiadavkám (replay).
- [x] Limit co-op na host + jedného hosťa.
- [x] Relay autentifikácia tokenmi, validácia rolí/správ, limity payloadu a rate limiting.
- [x] Validácia pohybových paketov, hraníc mapy, rýchlosti, frekvencie a celej trasy pohybu.
- [x] Kolízie postavy s budovami a ochrana proti prechádzaniu cez prekážky.
- [ ] Pri každej ďalšej zmene opätovne spúšťať CI a kontrolovať regresie.
- [ ] Pred vydaním vykonať fyzické testy ukladania a co-op na zariadeniach.

**Aktuálne P0:** podľa posledného zdokumentovaného auditu nebol otvorený potvrdený P0. Toto tvrdenie sa musí pri každom novom audite znovu overiť.

## P1 – Vysoká: správnosť jadra a vydávacie blokery

- [x] Základné výrobné pomery a energia zosúladené a automaticky testované.
- [x] Oprava efektivity pri nulovej a čiastočnej výrobe energie.
- [x] Round-robin spracovanie rôznych rúd v peci.
- [x] Obnova obsahu pri búraní budov – testy v `tests/building-recovery.test.js`.
- [x] Logistické pravidlá pre vstupné strany pásu, splittera a mergeru pokryté regresnými testami.
- [x] Statický build `dist/` a kontrola 17 JavaScript modulov.
- [ ] **End-to-end logistika pri dlhom a plnom zaťažení:** overiť celé výrobné trasy, opačné orientácie, kombinácie strojov a bilanciu surovín.
- [x] Integračné testy: vrták → rovné pásy → pec → lis → sklad a vetvená trasa vrták → splitter → dve pece → merger → lis → sklad; pri 180-sekundovej simulácii sa kontroluje bilancia všetkých 90 položiek. Splitter a merger sú otestované vo všetkých štyroch orientáciách.
- [x] 100-sekundový test spätného tlaku: plný sklad blokuje tri položky na páse počas 1 000 simulačných tickov; po uvoľnení kapacity sa všetky tri doručia bez straty.
- [x] 30-minútový soak reprezentatívnej vetvenej linky (vrták → splitter → dve pece → merger → lis → sklad) s opakovaným spätným tlakom a odberom hotových výrobkov; test sleduje skutočný počet vyťažených položiek a overuje úplnú bilanciu bez strát.
- [x] 30-minútový súbežný soak dvoch nezávislých ťažobných liniek (vrták → pásy → samostatné sklady) s nezávislým spätným tlakom a odberom hotovej suroviny; každá linka má vlastnú bilanciu a test potvrdzuje, že sa nič nestráca ani neduplikuje.
- [ ] Dlhodobý soak celej výrobnej siete zostáva otvorený, ale nie je aktuálnou vývojovou prioritou. Vrátiť sa k nemu iba pri konkrétnej chybe alebo pred vydávacou stabilizáciou.
- [~] **Co-op okrajové prípady:** automaticky overené odpojenie hosťa, prijatie náhradného spojenia hostom a obnovenie hostom autoritatívneho snapshotu (inventár hosťa, kapacita batohu, upgrady, rýchlosť, kredity a budovy). Zostávajú automatické opakovanie spojenia po výpadku siete, reconnect relay streamu, súbežné akcie a dlhšie relácie.
- [ ] **Relay deployment:** pripraviť samostatné produkčné nasadenie Node relay servera.
- [ ] **Kapitola 1 – dokončenie obsahu:** dotiahnuť dátovo definované ciele, príbehové správy, odmeny a jasné uzavretie prvej kapitoly.
- [ ] **Ekonomika a progres Kapitoly 1:** upraviť ceny/náklady a poradie odomykania tak, aby hráč neuviazol pri stavbe prvej linky.
- [ ] **Základné scenáre objednávok a transferov:** opravovať len konkrétne chyby, ktoré bránia postupu v kampani.

## P2 – Stredná: kompletnosť obsahu a použiteľnosť

- [~] Základ dátovo definovaných cieľov Kapitoly 1 je implementovaný v `Data/quests.js`; zostáva príbehový obsah, odmeny a dokončenie kapitoly.
- [ ] Rozšíriť quest/progress systém na päť kapitol.
- [ ] Rozšíriť mapu a dokončiť biómy.
- [ ] Výskumný strom so šiestimi vetvami.
- [ ] Kolonisti a rozvoj osady.
- [ ] Trh, obchodné spoločnosti a kontrakty.
- [ ] Počasie, deň/noc a údržba.
- [ ] Prieskumné lokality, ruiny a expedície.
- [ ] Blueprinty, Undo/Redo a diagnostika výroby.
- [ ] Drony a vzdialená logistika.
- [ ] Viac save slotov a export/import.
- [ ] Kompletné nastavenia a lokalizácia SK/EN.

## P3 – Produkčná kvalita a vydanie

- [ ] Kompletné vizuálne spracovanie a animácie.
- [ ] Zvukový dizajn a hudba.
- [ ] Optimalizácia podľa meraní na reálnych zariadeniach.
- [ ] Android balík cez Capacitor (.aab).
- [ ] Testovanie životného cyklu aplikácie, návratu z pozadia a Android back button.
- [ ] Privacy Policy, licencie assetov a store materiály.
- [ ] Uzavreté testovanie Google Play a produkčné vydanie.
- [ ] Podpora po vydaní a plán aktualizácií.

---

# 18. NAJBLIŽŠÍ KONKRÉTNY PRACOVNÝ POSTUP

Toto je odporúčané poradie práce. AI má pokračovať od prvého nedokončeného bodu; používateľ nemusí znovu vysvetľovať kontext ani schvaľovať každú malú technickú opravu.

## Krok 1 – Overiť posledné CI a stav vetvy
1. Skontrolovať posledné GitHub Actions runy.
2. Overiť dokumentačné commity po logistickej oprave.
3. Načítať aktuálny HEAD a potvrdiť, že plán zodpovedá repozitáru.

## Krok 2 – Dokončiť logistický audit
1. [x] Načítané a skontrolované aktuálne `Core/logistics.js`, `Core/simulation.js`, `Data/buildings.js`, `Data/items.js` a existujúce testy.
2. [x] Potvrdené, že súčasný dátový model má rovný pás s jedným zo štyroch smerov; samostatný diel zákruty/curve v `BUILDINGS` neexistuje. Zákruty preto zatiaľ nepovažovať za podporovanú funkciu.
3. [x] Pridané integračné trasy vrták → pásy → pec → lis → sklad aj vrták → splitter → dve pece → merger → lis → sklad.
4. [x] Splitter a merger otestované vo všetkých štyroch orientáciách; plný sklad blokuje tri položky na páse počas 1 000 tickov (100 sekúnd) a po uvoľnení miesta sa všetky doručia. Vetvená linka úspešne prešla aj 30-minútovým soak testom s opakovaným spätným tlakom. Dlhodobý soak viacerých nezávislých liniek súčasne zostáva otvorený.
5. [x] CI prešlo: 57/57 herných testov, 2/2 relay testov, syntax check a statický build.
6. [x] Pridané regresné testy a opravená kontrola bilancie tak, aby započítavala aj položky v medzibufferoch a na pásoch.
7. [x] Plán aktualizovaný; ďalšia práca pokračuje na súbežnom zaťažení viacerých nezávislých výrobných liniek.

## Krok 3 – Dokončiť hrateľnú Kapitolu 1 (hlavná priorita)
1. Rozšíriť dátové ciele v `Data/quests.js` o príbehové správy a odmeny.
2. Dokončiť slučku: oprava pece → ručná výroba → výskum → generátor/vrták/pás → pec/lis → prvá objednávka.
3. Doplniť jasný míľnik dokončenia kapitoly a odomknutie ďalšieho príbehového kontaktu.
4. Upraviť ekonomiku tak, aby bol celý postup dosiahnuteľný bez grindovania alebo soft-locku.
5. Save/load zachová rozpracovaný cieľ kapitoly.

## Krok 4 – Rozšíriť obsah AETHEL-4
Pred tvorbou všetkých piatich biómov dokončiť jednu kapitolu od začiatku do konca:
- nový save,
- úvodný príbeh a tutoriál,
- ručná ťažba,
- oprava pece/HUB-u,
- ručná výroba,
- výskum,
- prvý generátor, vrták a pás,
- prvá automatizovaná linka,
- prvá objednávka,
- prvý zachránený kolonista alebo príbehový kontakt,
- uloženie, načítanie a dokončenie kapitoly.

Kapitola 1 je akceptačná vzorka kvality pre zvyšok hry.

## Krok 5 – Stabilizovať progres a ekonomiku
- dátové definície questov, receptov, odmien a cien,
- výskumné vetvy,
- objednávky a trh,
- ekonomický prehľad,
- kontrola soft-lockov.

## Krok 6 – Rozšíriť svet a obsah
- mapa a biómy,
- zdroje a prekážky,
- ruiny a prieskum,
- kolonisti a osada,
- počasie a špeciálne prostredia,
- drony a vzdialená logistika.

## Krok 7 – Dokončiť co-op a relay prevádzku (po hlavnom obsahu)
- [x] Host prijme náhradné P2P spojenie po odpojení hosťa a odošle nový autoritatívny snapshot; test obnovuje inventár, upgrady, budovy a ekonomický stav.
- [ ] Automatické opakovanie spojenia klienta po sieťovom výpadku a reconnect relay streamu.
- [ ] Súbežné akcie a dlhšie relácie.
- relay hosting a monitoring,
- fyzické testy dvoch zariadení až v dohodnutej veľkej testovacej fáze.

## Krok 8 – Grafika, zvuk, mobilná optimalizácia a vydanie
- finálne assety a animácie,
- hudba a zvuky,
- nastavenia kvality,
- výkon a batéria,
- Android balenie a store proces.

---

# 19. AKCEPTAČNÉ KRITÉRIÁ – KEDY JE HRA SKUTOČNE HOTOVÁ

Hra sa nesmie označiť za dokončenú len preto, že existuje väčšina budov alebo mechaník. Vydanie je možné až po splnení týchto skupín kritérií.

## 19.1 Hrateľnosť
- [ ] Nový hráč dokáže začať bez externých inštrukcií.
- [ ] Tutoriál vysvetlí pohyb, ťažbu, stavanie, výrobu, energiu a skladovanie.
- [ ] Všetkých päť kapitol sa dá dokončiť bez soft-locku.
- [ ] Hlavný príbeh má zrozumiteľný začiatok, vývoj a záver.
- [ ] Po dokončení príbehu sa dá pokračovať v existujúcom svete.
- [ ] Hráč má počas hry zrozumiteľné ciele a spätnú väzbu.

## 19.2 Výroba a ekonomika
- [ ] Všetky základné recepty majú otestované vstupy, výstupy a časy.
- [ ] Logistika nestráca ani neduplikuje položky.
- [ ] Plné buffery vytvárajú správny spätný tlak.
- [ ] Energia správne pracuje s MW a MWh.
- [ ] Objednávky a obchodné transakcie sú atomické.
- [ ] Ekonomika neumožňuje ľahké nekonečné generovanie kreditov.
- [ ] Hlavný príbeh má alternatívny zdroj kritických surovín.

## 19.3 Ukladanie a spoľahlivosť
- [ ] Viac save slotov.
- [ ] Bezpečné uloženie a obnova poškodeného slotu.
- [ ] Migrácia starších verzií.
- [ ] Export/import zálohy.
- [ ] Save/load testy v rôznych bodoch kampane.
- [ ] Žiadna bežná chyba nevedie k strate celej uloženej pozície.

## 19.4 Co-op
- [ ] Dvaja hráči dokončia spoločnú reláciu.
- [ ] Obaja vidia konzistentný svet a stav výroby.
- [ ] Inventáre a osobné upgrady sa správne synchronizujú.
- [ ] Reconnect obnoví konzistentný stav.
- [ ] Host disconnect má jasné a bezpečné správanie.
- [ ] Test na dvoch fyzických zariadeniach cez Wi-Fi a mobilné dáta.
- [ ] Relay je nasadený a monitorovaný.

## 19.5 Mobilná kvalita
- [ ] UI je použiteľné na malých aj veľkých displejoch.
- [ ] Ovládanie funguje na výšku aj šírku podľa zvoleného dizajnu.
- [ ] Pozastavenie/minimalizovanie a návrat nestratia stav.
- [ ] Back button funguje podľa kontextu.
- [ ] Výkon a zahrievanie sú prijateľné pri veľkej továrni.
- [ ] Grafické nastavenia umožnia slabším zariadeniam hrať stabilne.

## 19.6 Produkčné vydanie
- [ ] Finálny Android AAB.
- [ ] Ikona, screenshoty, promo grafika a popis.
- [ ] Privacy Policy a kontrola povolení.
- [ ] Licencie všetkých assetov.
- [ ] Closed testing a opravy spätnej väzby.
- [ ] Produkčné vydanie a plán podpory.

---

# 20. TESTOVACIA STRATÉGIA

Testovanie prebieha v štyroch vrstvách:

1. **Unit testy:** čisté pravidlá, recepty, výpočty, validácia a pomocné funkcie.
2. **Integračné testy:** výrobná linka, transfer, save/load, questy, ekonomika a co-op.
3. **CI/build:** automatické testy, syntax check, build a kontrola modulov.
4. **Fyzické hranie:** Android telefón, tablet, dva co-op telefóny, dlhá relácia a reálne sieťové podmienky.

Fyzické hranie bolo používateľom zámerne odložené až po veľkom update, aby nemusel opakovane hrať začiatok hry. Toto rozhodnutie rešpektovať. Medzitým budovať automatické testy a pripraviť testovacie save/scenáre, aby sa neskôr nemusel opakovať celý začiatok kampane.

Pre fyzické testovanie pripraviť:
- save na začiatku každej kapitoly,
- save s veľkou továrňou,
- save s plnými buffermi,
- save s rozvinutou osadou,
- save pre co-op hosta a hosťa,
- kontrolný zoznam scenárov.

---

# 21. PLÁNOVANÉ FUNKCIE PO ZÁKLADNEJ HRE

Tieto funkcie nesmú odkloniť vývoj od dokončenia AETHEL-4:

- ďalšia planéta KALT-7,
- nové suroviny a recepty,
- zamŕzanie potrubí/pásov a nové extrémne podmienky,
- nové príbehové kampane,
- ďalšie obchodné spoločnosti,
- rozšírené sandbox možnosti.

KALT-7 sa začne riešiť až po vydaní a stabilizácii základnej hry AETHEL-4.

---

# 22. TECHNICKÝ DENNÍK – UŽ IMPLEMENTOVANÉ OPRAVY

Nasledujúce položky sú historický prehľad vykonaných prác. Pri ďalšom audite over ich aktuálny stav v kóde.

## 22.1 Bezpečné A/B ukladanie – `Core/state.js`
- A/B sloty sa striedajú, namiesto identického zápisu do oboch.
- Envelope obsahuje formát/verziu/sequence/checksum.
- FNV-1a kontrolný súčet.
- Zápis sa opätovne načíta a overí.
- `loadGame()` preskočí poškodený slot a načíta posledný platný.
- Staršie plain v3 save sú kompatibilné.
- `saveGame()` vracia false pri zlyhaní; `clearSave()` ošetruje výnimky.
- Inventár, carryMax a upgrady hosťa sa ukladajú.
- Testy v `tests/state.test.js`.
- Historické CI: run 48282577448 a predchádzajúce save CI runy.

## 22.2 Co-op validácia pozície a pohybu
- Host ignoruje klientom tvrdenú pozíciu pri herných akciách.
- Dosah sa kontroluje pri stavbe, búraní, presune, otočení, predaji, toggle stroja a zmene receptu.
- Pohybové pakety kontrolujú hranice mapy a rýchlosť.
- Celá trasa pohybu sa kontroluje proti zamknutým tiles a budovám.
- Testy v `tests/coop-security.test.js` a `tests/movement.test.js`.
- Historické CI runy: 48287609054, 48289879160, 48290784457 a 48290566396.

## 22.3 Hostom autoritatívny inventár a ťažba
- Host drží inventár, kapacitu a upgrady hosťa.
- Snapshot prenáša inventár a osobné upgrady.
- Transfer nepoužíva klientom tvrdené množstvá.
- Ručná výroba, výskum a upgrade overujú hostom držaný stav.
- Klientská ťažba sa vykoná až po hostiteľskej validácii.
- Testy v `tests/coop-security.test.js`.

## 22.4 Co-op akcie, replay protection a limit dvoch hráčov
- Host prijíma akcie iba z evidovaného otvoreného spojenia.
- Opakovaný reqId dostane pôvodný ack a akcia sa nevykoná druhýkrát.
- Cache reqId má limit.
- P2P aj relay odmietajú ďalšieho hosťa nad limit host + jeden klient.
- Testy neregistrovaného spojenia, replay požiadavky a druhého hosťa.

## 22.5 Relay autentifikácia a rate limiting
- Server generuje kryptograficky náhodné tokeny.
- Token je viazaný na peerId/role/room.
- Používa sa timing-safe porovnanie.
- Klient a host majú povolené iba určené typy správ.
- Payload má limit 64 KB.
- Rate limit: klient 30 správ/s, host 60 správ/s.
- Neautorizované požiadavky neobnovujú lastActive.
- Aktívne SSE spojenia udržiavajú miestnosť živú; prázdna miestnosť sa odstráni po časovom limite.
- Testy v `tests/relay-server.test.js`.
- Historické CI: run 48283745385.

## 22.6 Obnova obsahu pri búraní budov
- Obsah budovy sa obnoví do HUB-u pri búraní/predaji podľa implementovaných pravidiel.
- Testy v `tests/building-recovery.test.js`.

## 22.7 Logistika splitter/merger
- Splitter má definované vstupné strany a striedanie výstupov.
- Merger prijíma zo zadnej a dvoch bočných strán a odmieta výstupnú stranu.
- Obe validačné cesty používajú konzistentné pravidlá.
- Testy v `tests/logistics.test.js`.
- CI run 48291818507: 54 testov simulácie/hry + 2 relay testy; syntax check a statický build 17 JS modulov úspešné.
- Ďalšie end-to-end scenáre zostávajú otvorené.

## 22.8 Zmiešané rudy v peci
- Plný výstup jedného kovu nemá blokovať spracovanie inej rudy, ak má jej výstup miesto.

## 22.9 Energia a nulový výkon
- Efektivita pri nulovej výrobe je 0 %, pri čiastočnej výrobe úmerná pomeru výroby a spotreby, maximum 100 %.
- Pri nulovej výrobe stroje nespracúvajú vstupy.
- Testy v `tests/production.test.js`.
- Historické CI runy: 48286688926.

## 22.10 Kolízie postavy s budovami
- `isPlayerPositionBlocked()` kontroluje kruhový polomer proti footprintu budovy.
- Pohyb dovoľuje kĺzanie popri stene.
- Testy v `tests/movement.test.js`.
- Historické CI runy: 48287022758.

## 22.11 Férové poradie spracovania rúd v peci
- Round-robin `smeltCursor` a `activeOreKey`.
- Rozpracovaný recept zachová správny ore key a časovač.
- Po dokončení sa kurzor posunie na ďalší druh rudy.
- Testy v `tests/production.test.js`.
- Historické CI runy: 48287250746.

## 22.12 Produkčné takty a energia
- Základný vrták a tavná pec 30 ks/min.
- Lis 15–30 ks/min.
- Generátor 30 MW; spotreba základných strojov zosúladená.
- Testy dát a skutočného cyklu.
- CI run 48288805899: 42 herných testov + 2 relay testy úspešné.

## 22.13 Statický build
- `npm run build` vytvára `dist/`, kontroluje potrebné súbory a relatívne JS importy.
- `.gitignore` vylučuje `dist/` a `node_modules/`.
- CI kontroluje build; 17 JS modulov.
- Nejde o plnohodnotný bundler ani deploy relay servera.

## 22.14 Posledné zdokumentované logistické overenie
- Splitter odmieta položky z nesprávnej strany.
- Merger povoľuje tri vstupné strany a odmieta výstupnú stranu.
- Test commit a CI: run 48291818507, 54 herných testov + 2 relay testy.
- Dokumentačný commit pred touto revíziou: `4f8baa6f3f1b556e1dd3f5a137afd07d3cabe798`.
- Fyzické hranie na mobile/tablete a test dvoch zariadení neprebehli a zostávajú odložené.

## 22.15 Integračné testy logistiky a smerovania
- Pridaný test celej rovnej výrobnej trasy: vrták → pásy → pec → lis → sklad.
- Pridaný kombinovaný vetvený integračný test: vrták → splitter → dve pece → merger → lis → sklad. Simulácia trvá 180 sekúnd, rozdeľovač strieda dve vetvy a test overuje, že všetkých 90 vyťažených položiek zostane započítaných.
- Test simuluje 180 sekúnd výroby a kontroluje bilanciu: všetkých 90 vyťažených položiek musí byť v sklade, strojoch, bufferoch alebo na pásoch; žiadna sa nesmie stratiť ani zdvojiť.
- Splitter otestovaný pri vstupe a striedaní výstupov vo všetkých štyroch kardinálnych orientáciách.
- Merger otestovaný pri príjme z troch povolených vstupných strán vo všetkých štyroch orientáciách.
- Existujúce testy naďalej pokrývajú plnú kapacitu skladu, spätný tlak a dlhšiu rovno vedenú pásovú linku.
- Nový soak test drží tri položky na páse pred plným skladom počas 1 000 tickov pri dt=0,1 s (100 sekúnd); po uvoľnení troch miest sa všetky položky doručia a počet položiek sa zachová.
- Zostáva dlhodobý soak test pri plných bufferoch, spätnom tlaku a dlhších výrobných reláciách. Aktuálne integračné testy potvrdzujú správnosť dvoch reprezentatívnych trás, nie všetkých možných topológií.
- Test commit f2eb865f470732c53cdfec5cf9fc30c5984989ec najprv odhalil nesprávny predpoklad v teste o prázdnom buffri pece. Test bol upravený tak, aby započítal položky v procese.
- Opravný test commit: 146957aa7484297dc9261861047d4dc8db6aa6ae.
- Vetvený integračný test commit: 91938e3231412d82250be828617d3cd3bae30340.
- CI run 48294129575: 57/57 herných testov, 2/2 relay testov, JavaScript syntax OK a statický build OK.
- CI run 48294493082: 58/58 herných testov, 2/2 relay testov, JavaScript syntax OK a statický build OK; zahŕňa aj vetvenú linku splitter → dve pece → merger.
- Backpressure test commit: e0396ac4f81d6400f7fc10382ea0f7e8118bfcde.
- CI run 48294870412: 58/58 herných testov, 2/2 relay testov, syntax check OK a statický build OK.
- GitHub Pages build run 48294128479: success.

## 22.16 Dlhodobý spätný tlak pri plnom sklade
- Regresný test bol rozšírený na tri položky v plnom páse pred skladom s kapacitou 100/100.
- Simulácia beží 1 000 tickov pri dt=0,1 s, teda 100 sekúnd; položky musia zostať v páse a sklad sa nesmie zmeniť.
- Po uvoľnení troch skladových miest sa všetky tri položky doručia do skladu.
- Test commit: e0396ac4f81d6400f7fc10382ea0f7e8118bfcde.
- CI run 48294870412: 58/58 herných testov, 2/2 relay testov, syntax check a statický build úspešné.
- GitHub Pages run 48294869430: build aj deploy úspešné.
- Tento test pokrýva dlhšie blokovanie jednej linky. Vetvená linka má navyše 30-minútový soak test s opakovaným odberom; dlhodobý súbežný soak viacerých nezávislých liniek zostáva otvorený.

## 22.17 Tridsaťminútový soak vetvenej výrobnej linky
- Pridaný dlhý integračný test s 18 000 tickmi pri dt=0,1 s, čo predstavuje 30 minút simulovaného času.
- Trasa: vrták → splitter → dve pece → merger → lis → dva pásy → sklad.
- Každých päť minút test simuluje downstream odber 25 hotových výrobkov. Medzi odbermi sa 100-miestny sklad zapĺňa a vyvoláva spätný tlak do celej výrobnej trasy.
- Test sleduje skutočný počet vyťažených kusov podľa cyklov vrtáka; nepredpokladá teoretických 900 kusov, pretože plný sklad a spätný tlak prirodzene obmedzujú produkciu.
- Na konci sa overí bilancia: všetky vyťažené položky musia byť v miner buffri, splitter/merger buffri, pásoch, vstupoch/výstupoch pecí, lise, sklade alebo v downstream odbere.
- Prvý pokus odhalil nesprávny testovací predpoklad o pevnej produkcii 900 kusov pri spätnom tlaku; po úprave test meria skutočný počet ťažby. Následne sa opravila aj duplicitná deklarácia lokálnej premennej v teste.
- Finálny testovací commit: `19769710a46f7b2141991d34b6b9d3a94630d28b`.
- CI run 48295836625: 59/59 herných testov, 2/2 relay testov, JavaScript syntax OK a statický build OK.
- Súbežný soak dvoch nezávislých ťažobných/pásových liniek je pokrytý samostatným testom; súbežný soak viacerých kompletných výrobných liniek s pecami, vetvením a lisovaním zostáva otvorený.

## 22.18 Súbežný 30-minútový soak dvoch nezávislých liniek
- Pridaný druhý 30-minútový test s 18 000 tickmi pri dt=0,1 s.
- Simulujú sa dve samostatné trasy: vrták A → dva pásy → sklad A a vrták B → dva pásy → sklad B.
- Každá linka má vlastný sklad, vlastný downstream odber každých päť minút a vlastnú bilanciu položiek.
- Test sleduje reálny počet dokončených cyklov oboch vrtákov; nepredpokladá konštantnú výrobu pri spätnom tlaku.
- Overuje, že obidve linky pokračujú v ťažbe a že všetky vyťažené položky sú v buffri vrtáka, na pásoch, v sklade alebo v downstream odbere.
- Testovací commit: `65dddaef006e597843b10e4da6e7ff1ff97aaaa5`.
- CI run 48296064445: 60/60 herných testov, 2/2 relay testov, JavaScript syntax OK a statický build OK.
- Toto pokrýva súbeh dvoch ťažobných/pásových liniek; súbežná prevádzka viacerých kompletných liniek s pecami, splittermi, mergermi a lisovaním zostáva otvorená.

## 22.19 Co-op reconnect a obnovenie hostom autoritatívneho snapshotu
- Pridaný integračný test životného cyklu: prvý hosť sa pripojí, spojenie sa zavrie, host deaktivuje remotePlayer a odstráni staré spojenie; následne prijme náhradné spojenie.
- Pri novom spojení host odošle nový state_sync snapshot.
- Klient zo snapshotu obnoví kredity, inventár hosťa, kapacitu batohu, osobné upgrady, rýchlosť postavy a zoznam budov.
- Test commit: `dcfa381290c5eeff5461b1b6071aaa6ec8f41aa7`.
- CI run 48296268490: 61/61 herných testov, 2/2 relay testov, syntax check a statický build úspešné.
- Tento test pokrýva obnovu po tom, ako klient znovu nadviaže spojenie; automatické opakovanie pripojenia po sieťovom výpadku a reconnect relay streamu ešte nie sú implementované/overené.

## 22.20 Prvý dátovo definovaný postup Kapitoly 1
- Pridaný nový súbor `Data/quests.js` s definíciou Kapitoly 1 a poradím cieľov.
- Po odomknutí základnej automatizácie už HUD neukazuje iba všeobecné „rozširuj továreň“; vedie hráča po konkrétnych míľnikoch: generátor, vrták, pás, priemyselná pec, lis a prvá dokončená obchodná zákazka.
- Ciele sa odvodzujú z reálneho stavu sveta a počítadla dokončených objednávok, takže sa obnovia aj po načítaní existujúcej uloženej pozície.
- Ide o prvý krok k plnohodnotnému quest systému, nie o hotovú päťkapitolovú kampaň. Príbehové dialógy, odmeny, kapitola 2 a fyzické hranie ešte nie sú hotové.
- Herné commity: `6381f46fae0814cec410fec92d9dab576a84bcdf` (napojenie cieľov na tutoriál) a `5fd0039a1633e9a0dac7965417239b9d97e2c726` (dáta cieľov).
- Ďalší krok: dotiahnuť uzavretie kapitoly a nadviazať na prvú fázu štartovacieho modulu.

## 22.21 Príbehové vedenie a odmena za Kapitolu 1
- Ciele Kapitoly 1 teraz obsahujú samostatné krátke briefingy, ktoré sa zobrazujú v existujúcom HUD tutoriáli ako rádiové pokyny Centrály.
- Pridaný príbehový kontext AETHEL-4 a konkrétne inštrukcie ku generátoru, vrtáku, pásu, priemyselnej peci, lisu a prvej obchodnej zákazke.
- Po splnení všetkých šiestich cieľov sa kapitola automaticky označí ako dokončená a hráč dostane jednorazovú odmenu 500 CR.
- Stav dokončenia a vyplatenia odmeny sa ukladá v `state.campaign`; staršie uložené pozície dostanú predvolené hodnoty pri migrácii.
- Odmenu udeľuje iba autoritatívna simulácia singleplayer/host, nie hosťovský klient.
- Commity: `d9168b3` (rádiové briefingy a ciele), `5a05e82` (jednorazová odmena), `74d0759` (uloženie progresu), `068e00b` (jazykové doladenie).
- Ďalší obsahový krok: po dokončení Kapitoly 1 vytvoriť úvodný príbehový oblúk Kapitoly 2 a nové odomykateľné výrobné ciele. Nevracať sa k ďalším soak testom bez konkrétneho dôvodu.

## 22.22 Príbehová Kapitola 2 – obnova štartovacieho modulu
- Existujúce štyri fázy štartovacieho modulu teraz dostali vlastné rádiové briefingy: obnova trupu, rozvody a konštrukcia, energetické jadro a finálna príprava štartu.
- HUD pomenúva postup ako Kapitolu 2 a zachováva reálne počty požadovaných materiálov z `LAUNCH_PHASES`; nové texty nemenia ekonomické požiadavky ani existujúce odmeny fáz.
- Príbehové dáta sú v `Data/quests.js`, zobrazenie je napojené cez `Core/simulation.js`.
- Commity: `7bf136d` (príbehové texty), `958e840` (napojenie na fázy), `5f8c677` (doplnenie importu).
- Ďalší obsahový krok: rozšíriť svet AETHEL-4 a pridať ciele pre odomykanie ďalších oblastí, aby fázy štartovacieho modulu prirodzene viedli hráča po mape.

---

# 23. POSLEDNÁ ZNÁMA TECHNICKÁ BASELINE

- Repo: `nosayy/Factory-Tycoon`
- Vetva: `main`
- Aktuálny herný HEAD pred touto dokumentačnou úpravou: `5f8c677fd0f339af947f2e928f64345a90ddab3f`.
- Posledný potvrdený úspešný CI pre Kapitolu 2: [48298109790](https://github.com/nosayy/Factory-Tycoon/actions/runs/48298109790) – všetky kroky success (testy, relay, syntax aj statický build). Dokumentačný commit tohto plánu má samostatný CI run [48298146039](https://github.com/nosayy/Factory-Tycoon/actions/runs/48298146039), ktorý sa ešte dokončuje.
- GitHub Pages run [48296433399](https://github.com/nosayy/Factory-Tycoon/actions/runs/48296433399) – success pre commit `1aab3807287785b7e861bef5c2cdd867bba39a7e`.
- Logistika: 30-minútový soak vetvenej linky vrták → splitter → dve pece → merger → lis → sklad s opakovaným spätným tlakom a presnou bilanciou vyťažených kusov; samostatný 30-minútový test dvoch nezávislých ťažobných/pásových liniek. Splitter a merger otestované vo všetkých štyroch orientáciách. Zostáva súbežný soak viacerých kompletných výrobných liniek.
- Co-op: automatický regresný test overuje, že host prijme náhradné spojenie a odošle autoritatívny snapshot obnovujúci inventár, upgrady, budovy a ekonomický stav. Automatické opakovanie spojenia po výpadku siete zostáva otvorené.
- Fyzický playtest: nevykonaný.
- Co-op na dvoch fyzických zariadeniach: nevykonaný.
- Relay produkčné nasadenie: otvorené.
- Kapitola 1: šesť dátovo definovaných cieľov, rádiové briefingy a jednorazová odmena 500 CR implementované; fyzické hranie ešte neoverené.
- Kapitola 2: rádiové briefingy napojené na štyri existujúce fázy štartovacieho modulu; ďalší obsah a rozšírenie mapových cieľov zostávajú otvorené. Kapitoly 3–5 sú zatiaľ návrh.
- Hra: nie je pripravená na vydanie.

**Pred ďalšou prácou znovu over najnovší HEAD a CI.** Historické runy vyššie dokazujú iba stav v čase ich vykonania.

---

# 24. PRAVIDLO ROZHODOVANIA, KEĎ NIE JE JASNÉ, ČO ROBIŤ

Poradie rozhodovania:
1. Ochrana uložených dát a bezpečnosť.
2. Reprodukovateľné chyby a blokujúce chyby.
3. Hrateľný obsah a príbehový progres AETHEL-4.
4. Ekonomika a priechodnosť aktuálnej kapitoly.
5. Správnosť jadra iba v rozsahu potrebnom pre aktuálny obsah.
6. Co-op stabilita a obnova spojenia.
7. Mobilná použiteľnosť a výkon.
8. Grafika, animácie, zvuk a kozmetika.
9. Nový obsah po vydaní.

**Pravidlo proti nekonečnému testovaniu:** po úspešnom CI sa neplánujú ďalšie umelé soak/regresné testy bez konkrétneho dôvodu. Každá pracovná etapa má priniesť viditeľný herný obsah alebo funkciu; testovanie je podporná činnosť, nie cieľ vývoja.

Ak sa nájde chyba, ktorá môže spôsobiť stratu dát alebo nekonzistentný stav sveta, prerušiť menej dôležitú prácu a riešiť ju ako P0.

Ak plán navrhuje funkciu, ktorú súčasná architektúra nevie bezpečne podporiť, najprv navrhnúť a otestovať architektonický krok. Nepridávať iba UI, ktoré predstiera neexistujúcu mechaniku.

**Hlavný princíp:** Factory Tycoon sa považuje za hotovú až vtedy, keď je to ucelená, zrozumiteľná, stabilná a otestovaná hra – nie iba zbierka implementovaných systémov.


---

## 22.23 Vizuálna obnova HUD pre hru s ovládanou postavou — 9. 12. 2026

**Stav: prvá vizuálna implementačná vrstva dokončená; funkčné a fyzické overenie čaká.**

### Rozhodnutý smer
HUD sa navrhuje pre skutočný herný režim Factory Tycoon: hráč priamo ovláda inžiniera v 2.5D izometrickom svete AETHEL-4, pohybuje sa po mape, ručne ťaží, stavia a interaguje. Nejde o strategickú hru s kamerou výhradne nad továrňou.

### Zmeny v tejto etape
- `style.css`: zavedená jednotná sci-fi terénna/kolonizačná vizuálna identita HUD (tmavé sklenené panely, cyan akcenty, jantárové upozornenia a jemné odlesky).
- Horný pás zdrojov, kredity, inventár, energia a objednávka dostali jednotnejšiu hierarchiu a čitateľnosť.
- Panel aktuálneho cieľa dostal výraznejší quest/mission vzhľad.
- Joystick a akčné tlačidlo dostali výraznejšie dotykové spracovanie.
- Spodné kategórie pohybu, budov, logistiky a búrania a podponuka stavieb dostali jednotný vzhľad.
- Menu, inventár, manažment a transfer panely dostali zladený vizuálny základ.
- Pridané responzívne úpravy pre malé telefóny a väčšie obrazovky.
- Neboli pridané falošné prvky minimapy, navigácie ani rádio panelu, pretože ich aktuálny HUD/herná logika ešte neposkytuje. Tieto prvky sú samostatná budúca funkčná etapa, nie iba dekorácia.

### Zachované správanie
- `gameCanvas`, simulácia, kamera a ovládanie postavy sa nemenia.
- Existujúce DOM ID a dátové väzby HUD zostávajú zachované.
- Joystick, akčné tlačidlo, kategórie stavania, otočenie, položenie, zoom, menu a existujúce panely používajú pôvodné event handlery.
- Zmena je zatiaľ prevažne prezentačná; nejde o kompletný redizajn všetkých vnútorných obrazoviek.

### Overenie a otvorené úlohy
- Vykonaná kontrola zdrojového HTML/CSS/JS cez GitHub API; nebol spustený lokálny prehliadač ani fyzický Android/tablet playtest.
- Ďalší krok: overiť CI/build po commite a až potom dolaďovať prípadné prekrývanie prvkov na reálnych pomeroch obrazovky.
- Neskoršia etapa: doplniť skutočnú minimapu/navigáciu a rádio/kolónia skratky až po napojení na existujúce mapové a herné systémy.


---

## 22.24 Responzívne profily HUD pre telefóny a tablety — 9. 12. 2026

**Stav: implementované v CSS a klasifikácii viewportu; vizuálne overenie na fyzických zariadeniach čaká.**

- `style.css`: doplnené samostatné rozloženia pre telefón na výšku, telefón na šírku, tablet na výšku, tablet na šírku a desktop.
- Telefón na výšku: kompaktné zdrojové štítky, cieľ vľavo a ovládacie tlačidlá vpravo, väčšie dotykové ovládanie pri spodných rohoch a zúžené spodné menu.
- Telefón na šírku: menší joystick a akčné tlačidlo, nižšie kategórie stavby, kompaktný horný pás a rozdelenie priestoru tak, aby stred zostal voľný pre svet.
- Tablet a desktop: širšie informačné panely, väčšie ovládacie prvky a rozumnejšie obmedzenie šírky spodných ponúk.
- `main.js`: hranica pre rozpoznanie kompaktného landscape zariadenia sa opiera o kratšiu stranu viewportu (560 CSS px), nie iba o pevnú výšku. Reagovanie na resize, otočenie a `visualViewport` zostáva zachované.
- Zachované všetky existujúce ID, event handlery, joystick, akčné tlačidlo a stavba. Zmeny nemenia simuláciu ani kameru.

### Overenie
- Zdrojové zmeny sú commitnuté; treba vyčkať na GitHub Actions CI a Pages.
- Reálne rozlíšenia, safe-area výrezy a prekrývanie prvkov na iOS/Android/tablete ešte neboli fyzicky otestované. Pred vydaním treba krátku kontrolu na skutočných zariadeniach; dlhý soak test nie je potrebný.

- Dodato finálne doladenie úzkeho mobilného horného pásu: zdroje zostávajú v jednom horizontálne posúvateľnom riadku, takže sa na úzkych displejoch neodrežú pri zalomení do ďalšieho riadka.


---

## 22.25 Jednotný vizuál interných herných panelov — 9. 12. 2026

**Stav: vizuálna vrstva implementovaná; interakčné overenie na zariadeniach čaká.**

- style.css: zjednotený sci-fi vzhľad inventára, manažmentu továrne a transfer panelov s hlavnou AETHEL-4 HUD identitou.
- Hlavičky panelov majú jasnejšiu hierarchiu, výraznejšie názvy a jednotné zatváracie tlačidlá.
- Navigácia manažmentu má jednotné taby; aktívna sekcia je vizuálne odlíšená.
- Karty zásob, výrobných strojov, výskumu, energie, objednávok a vylepšení dostali spoločný povrch, okraje a kontrast.
- Akčné tlačidlá a zakázané/neaktívne akcie majú zreteľnejší stav.
- Panely sa na telefónoch roztiahnu takmer na celú bezpečnú plochu, na tabletoch využívajú väčší priestor a obsah zostáva v samostatnej posúvateľnej oblasti.
- Zmeny sú prezentačné; žiadne recepty, ceny, výskumné náklady, zásoby ani herné event handlery sa nemenili.

### Overenie
- Zmena je commitnutá v style.css; CI a Pages kontrola sa spúšťajú.
- Nebol vykonaný fyzický test na telefóne/tablete. Pred vydaním treba krátko skontrolovať čitateľnosť a scrollovanie panelov na reálnych pomeroch strán.


---

## 22.26 Holografický technologický strom AETHEL-4 — 9. 12. 2026

**Stav: implementované v obrazovke manažmentu; CI/Pages kontrola po commitoch čaká.**

- Záložka Výskum už nezobrazuje technológie ako obyčajný zvislý zoznam. Je prerobená na holografický technologický strom s koreňovou technológiou a nadväzujúcimi vetvami.
- Každý uzol zobrazuje názov, popis, výskumné náklady, prípadnú kreditovú odmenu a reálny stav technológie.
- Stavy sú odlíšené vizuálne: preskúmané (zelená), dostupné (cyan) a zamknuté (tlmená).
- Pridaný indikátor celkového postupu výskumu a legenda.
- Výskumné uzly aj ich závislosti sa naďalej generujú z `Data/research.js`; ceny, požiadavky, odomykanie a účinky výskumu sa nemenia.
- Existujúci `data-unlock-research` handler a volanie `unlockResearch()` zostávajú zachované.
- Strom má horizontálne posúvanie na úzkych displejoch; uzly si zachovávajú čitateľnú šírku namiesto stlačenia do nečitateľných kariet.
- Zmenené sú `Ui/management.js` a `style.css`; fyzické hranie na telefóne/tablete zatiaľ neprebehlo.

### Ďalší obsahový smer
- Preniesť rovnaký AETHEL-4 vizuálny jazyk do hlavného menu a stavebného rozhrania.
- Rozšíriť technologické vetvy až spolu s reálnymi novými technológiami a ich hernými efektmi; nepridávať dekoratívne uzly bez funkcie.


---

## 22.27 Voľný pohyb vo výskumnom strome a úprava HUD pre mobil na šírku — 9. 12. 2026

**Stav: implementované v kóde; CI a Pages kontrola čaká.**

- Výskumná mapa má samostatnú pracovnú plochu s veľkým 2D priestorom.
- Posúvanie funguje ťahaním prsta alebo myšou voľne horizontálne aj vertikálne.
- Priblíženie/oddialenie podporuje gesto dvoch prstov, koliesko myši a tlačidlá +/−; tlačidlo 100 % obnoví pôvodný pohľad.
- Zoom sa približuje k miestu kurzora/dotyku, aby sa nestrácal orientačný bod.
- Technologické uzly zostávajú interaktívne; výskumné akcie a herné náklady sa nemenia.
- HUD v režime phone-landscape má kompaktnejší horný pás a ovládacie tlačidlá, menšie rohové ovládače a vyhradený priestor pre spodné stavebné prvky.
- Cieľom je zmenšiť prekrytie hernej plochy pri hraní na šírku; presné správanie na konkrétnom fyzickom mobile ešte treba overiť pri najbližšom väčšom update.
- Zmenené sú `Ui/management.js`, `style.css` a tento plán.


---

## 22.28 AETHEL-4 hlavné menu a stavebná paleta — 9. 12. 2026

**Stav: vizuálne úpravy implementované; CI/Pages kontrola čaká.**

- Hlavné menu dostalo vzhľad riadiaceho terminálu kolónie: tmavý sci-fi panel, technické označenie, jemné svetelné akcenty a jednotné akčné tlačidlá.
- Co-op stav, kód miestnosti a vstup na pripojenie sú vizuálne oddelené a čitateľnejšie.
- Potvrdzovacia sekcia novej hry má samostatný varovný vzhľad.
- Stavebná paleta a spodné kategórie sú zjednotené s AETHEL-4 HUD: aktívna kategória aj vybraná stavba majú jasný stav.
- Stavebné tlačidlá sa môžu zalamovať a paleta má obmedzenú výšku so scrollovaním, aby na mobile nezaberala neprimeranú časť mapy.
- V landscape s nízkou výškou je hlavné menu kompaktnejšie.
- Zmeny sú prezentačné; existujúce ID, event handlery, multiplayer a herné pravidlá sa nemenili.
- Fyzické zariadenia sa priebežne overujú používateľom; neuvádzame ich ako nami otestované.

### Nasledujúce obsahové úlohy
- Pokračovať v hernom obsahu AETHEL-4 a v reálnych funkčných systémoch, nie pridávať dekoratívne ovládacie prvky.


---

## 22.29 Kapitola 3 — Expanzia kolónie po štarte modulu — 9. 12. 2026

**Stav: obsah a napojenie na rádiové ciele implementované; CI kontrola čaká.**

- Po dokončení všetkých fáz Štartovacieho modulu sa príbeh nekončí neurčitým pokynom na ďalšie rozširovanie.
- Nová kapitola 3 vedie hráča cez štyri konkrétne ciele založené na už existujúcich herných systémoch: Pokročilá ťažba, Zliatinové tavenie, Rozdeľovač a Sklad.
- Každý cieľ sa vyhodnocuje priamo zo skutočného stavu výskumu alebo postavených budov; nepridáva sa duplicitný stav postupu.
- Rádiový briefing sa mení podľa najbližšieho nesplneného cieľa. Po dokončení všetkých štyroch cieľov sa zobrazí záverečné hlásenie kapitoly.
- Existujúce recepty, ceny, odomykanie, fázy modulu a odmeny sa nemenia. Nová kapitola nepridáva neotestované odmeny ani fiktívne mechaniky.


---

## 22.30 Oprava voľného pohybu výskumnou mapou a zarovnanie dotykového HUD — 9. 12. 2026

**Stav: implementované v zdrojovom kóde; čaká sa na CI/Pages a kontrolu na zariadení.**

- Výskumný strom používa výhradne dvojrozmernú pracovnú plochu s vypnutým natívnym scrollovaním rodičovského panela, aby ťahanie prsta/myši nebolo zachytávané ako posun okolitého panelu.
- Opravené spracovanie pointer capture, ukončenia a zrušenia dotykov; pri prechode z gesta dvoch prstov na jeden zostáva možné pokračovať v posúvaní.
- Pinch zoom sa počíta podľa stredu oboch prstov; tlačidlá zoomu a koliesko zostávajú funkčné. Rozsah priblíženia je 35–250 %.
- Joystick hráča a akčné tlačidlo sú na telefónoch, tabletoch aj desktope posunuté tak, aby ich spodná hrana lícovala s hornou hranou spodnej lišty budovania. Bezpečné okraje zariadenia zostávajú započítané.
- Zmenené sú `Ui/management.js`, `style.css` a tento plán. Herná simulácia, stavebné akcie a vstupy hráča sa nemenia.
- Fyzické overenie na mobile/tablete vykonáva používateľ; v tejto etape sa neuvádza ako nami vykonaný test.


---

## 22.31 Kapitola 4 — Optimalizácia kolónie — 9. 12. 2026

**Stav: implementované v dátach kampane a napojené na rádiový cieľ.**

- Po dokončení kapitoly 3 sa odomkne pokračovanie kampane cez štyri existujúce technológie: Expresné pásy, Energetická optimalizácia, Údržba a opravárenské drony a Prieskumný radar.
- Každý cieľ sa vyhodnocuje priamo podľa príslušného príznaku v `state.research.unlocked`; nevzniká paralelný ani duplicitný stav postupu.
- Kapitola 4 sa zobrazí až po dokončení štartovacieho modulu a všetkých cieľov kapitoly 3. Rádiový briefing postupne ukazuje ďalší nesplnený cieľ.
- Po dokončení všetkých štyroch výskumov sa zobrazí záverečné hlásenie kapitoly 4.
- Používajú sa výhradne existujúce výskumné uzly a ich účinky, náklady a závislosti sa nemenia. Nepribudli fiktívne technológie, stavby ani odmeny.
- Zmenené sú `Data/quests.js`, `Core/simulation.js` a tento plán.

### Overenie
- Kontrola zdrojových dát potvrdila, že všetky štyri výskumné ID existujú v `Data/research.js` a nadväzujú na Základnú automatizáciu.
- CI/build sa kontroluje po commitoch; fyzický test na zariadení nebol vykonaný.


---

## 22.32 Kapitola 5 — Obchodná sieť — 9. 12. 2026

**Stav: implementované v dátach kampane a napojené na rádiový cieľ.**

- Po dokončení optimalizačných výskumov kapitoly 4 pokračuje kampaň budovaním obchodnej siete.
- Prvý cieľ vyžaduje postaviť existujúci Zlučovač (`merger`), ktorý je súčasťou stavebného systému a slúži na konsolidáciu výrobných vetiev.
- Druhý cieľ vyžaduje dokončiť aspoň štyri obchodné zákazky; postup sa číta z existujúceho čítača `state.orders.completed`.
- Ciele sa vyhodnocujú z aktuálneho herného stavu, bez pridávania duplicitných príznakov, nových cien, odmien alebo neexistujúcich herných systémov.
- Kapitola sa aktivuje až po dokončení kapitol 3 a 4. Po splnení oboch cieľov sa zobrazí záverečné rádiové hlásenie.
- Zmenené sú `Data/quests.js`, `Core/simulation.js` a tento plán.

### Overenie
- Zlučovač a obchodné zákazky existujú v aktuálnych herných dátach; cieľ používa existujúci čítač dokončených zákaziek.
- CI a Pages sa kontrolujú po commitoch. Fyzický test na zariadení nebol vykonaný.


---

## 22.33 Funkčný dosah prieskumného radaru — 9. 12. 2026

**Stav: radarové odhaľovanie ložísk implementované; overenie CI/build čaká.**

- `Render/renderer.js`: vykresľovanie ložísk teraz používa výskumný násobiteľ `radarRange`.
- Po odomknutí Prieskumného radaru sa zvýši dosah detekcie na 4 mapové polia od hráča (základný dosah 2 × výskumný násobiteľ 2.0).
- Ložiská v neodomknutých zónach sa v dosahu zobrazia ako slabé cyan radarové značky s prerušovaným obrysom; po odomknutí zóny sa zobrazujú štandardným spôsobom.
- Radar nemení pravidlá odomykania zón, staviteľnosť ani ťažbu. Ide o prieskumnú informáciu, nie o obídenie progresie.
- Bez výskumu zostáva vykresľovanie ložísk v neodomknutých zónach skryté.
- Účinok je odvodený z aktuálnej pozície hráča, takže funguje aj v uložených svetoch bez migrácie dát.
- **Údržba a opravárenské drony zostávajú otvorené:** súčasná simulácia nemá systém opotrebovania/poškodzovania budov, preto sa nesmie predstierať, že výskum už znižuje opotrebovanie. Pred implementáciou treba navrhnúť bezpečný, spätne kompatibilný model životnosti a opráv.

### Overenie a ďalší krok

- Zdrojová zmena commitnutá: `9e1f675a70f71f994be9313274fec9789ccf67eb`.
- Treba skontrolovať CI a Pages pre tento commit.
- Automatický ani fyzický test zatiaľ nie je deklarovaný ako vykonaný.
- Ďalší krok: navrhnúť a implementovať skutočný, nenásilný systém údržby budov s predvolenou plnou životnosťou pre staré uložené pozície.


---

## 22.34 Životnosť výrobných strojov a servis — 9. 12. 2026

**Stav: implementované; automatické CI a Pages overenie čaká.**

- Core/simulation.js: výrobné stroje (miner, generator, smelter, assembler) získali životnosť 0–100 %.
- Staršie uložené budovy bez poľa durability sa pri prvom simulačnom kroku inicializujú na 100 %. Nie je potrebná migrácia ani zmena verzie uloženého sveta.
- Opotrebovanie prebieha iba počas prevádzky pod záťažou. Vypnuté stroje a stroje čakajúce na vstupy alebo s plným výstupným zásobníkom sa neopotrebo­vávajú. Generátor sa opotrebúva, keď je zapnutý.
- Základná rýchlosť opotrebovania je 0,003 percentuálneho bodu za sekundu (10,8 bodu za hodinu nepretržitej prevádzky). Výskum maintenance_tech predlžuje servisný interval násobiteľom 1,5.
- Do 50 % životnosti zostáva výkon plný; pod 50 % sa výkon postupne znižuje až na nulu. Pri 0 % sa stroj zastaví a generátor prestane dodávať energiu.
- repairBuilding obnoví životnosť na 100 %. Cena je 25 % pomernej ceny stroja podľa chýbajúcej životnosti, minimálne 5 CR.
- applyHostCoopAction prijíma repair_building iba v dosahu hráča na hostiteľovi; klient posiela požiadavku hostovi, nemení autoritatívny stav sám.
- Ui/management.js: prehľad výroby zobrazuje aj generátory, stav stroja, ukazovateľ životnosti a tlačidlo OPRAVIŤ. Oprava odčíta kredity a okamžite obnoví stroj.
- Data/research.js: popis výskumu údržby zosúladený s reálnym účinkom (servisné intervaly výrobných strojov).
- Testy v tests/production.test.js pokrývajú opotrebovanie, výskumný bonus, opravu, poruchu generátora a neopotrebovanie nečinného stroja.
- Hlavné commity: 4d8173c (životnosť/opravy), d009f6f (opotrebovanie len pod záťažou), 4ae5d3b a 98dd8db (manažérske rozhranie), dfeff49 (popis výskumu), 25e596b a 170912e (testy údržby a servisný interval), 4fa4ce7 (co-op autorizácia opráv).
- Otvorené: automatické CI/Pages výsledky; fyzické overenie ovládania a rozhrania na mobiloch zostáva na neskoršiu spoločnú kontrolu.

### Nasledujúci krok

- Skontrolovať Actions pre najnovší commit a opraviť prípadné regresie.
- Následne pokračovať ďalším chýbajúcim funkčným výskumným bonusom alebo herným systémom; nerozširovať testovanie bez konkrétneho dôvodu.


---

## 22.35 Kapitola 6 — Kompletný prieskum mapy AETHEL-4 — 9. 12. 2026

**Stav: príbehové ciele a vyhodnocovanie implementované; automatická kontrola zmien čaká.**

- Po dokončení obchodnej siete sa aktivuje šiesta kapitola zameraná na dokončenie prieskumu mapy 1.
- Hráč postupne sprístupní všetkých päť uzamknutých sektorov: východnú medenú pláň, severný kremíkový hrebeň, južný priemyselný sektor, západnú uhoľnú panvu a vulkanickú roklinu.
- Následne vybuduje štyri konkrétne ťažobné stanovištia: ropa, titán, energetický kryštál a urán.
- Ciele sa vyhodnocujú z existujúcich zón, ložísk a umiestnených vrtákov; nepridáva sa duplicitný stav kampane ani fiktívne budovy.
- Vzácne suroviny už existujú v dátach planéty a katalógu predmetov. Vrták ich dokáže ťažiť ako ostatné ložiská a logistika ich môže prepravovať.
- Kapitola sa aktivuje až po dokončení štartovacieho modulu a kapitol 3, 4 a 5. Záverečné hlásenie označí mapu 1 za preskúmanú a priemyselne sprístupnenú.
- Zmenené sú `Data/quests.js`, `Core/simulation.js` a tento plán.

### Ďalší obsahový smer
- Rozšíriť spracovanie vzácnych surovín o špecializované recepty a nadväzujúce priemyselné technológie.
- Doplniť skutočné mapové objekty a environmentálne prekážky, aby jednotlivé sektory neboli iba odomykateľnou plochou.
- Reálne spoločné hranie singleplayer/co-op odložiť až po dokončení mapy 1; dovtedy len cielené automatické kontroly nových mechaník.


---

## 22.36 Pokročilé spracovanie vzácnych surovín — 9. 12. 2026

**Stav: implementované; CI kontrola prebieha.**

- Katalóg predmetov rozšírený o Titánový ingot, Energetické jadro, Uránový pellet a tri nadväzujúce komponenty.
- Tavná pec spracuje titánovú rudu na titánový ingot, energetický kryštál na energetické jadro a uránovú rudu na uránový pellet.
- Lis vyrába Titánový rám, Kryštálový kondenzátor a Uzavretý uránový článok z pokročilých materiálov a existujúcich komponentov.
- Vstupná logistika pece prijíma všetky rudy definované v SMELTER_RECIPES; manažérsky prehľad výroby používa rovnaké dáta receptúr.
- Zachovaná je existujúca rýchlosť tavby 1 kus za 2 sekundy a štandardná produkčná logika; recepty sú dátovo definované.
- Pridané cielené automatické testy pre katalóg receptúr a spracovanie troch vzácnych rúd. Fyzické hranie sa odkladá do dokončenia mapy 1.
- Zmenené: `Data/items.js`, `Core/logistics.js`, `Ui/management.js`, `tests/production.test.js` a tento plán.

### Ďalšie rozšírenie mapy 1
- Doplniť spracovanie ropy a rafinériu, pretože ropa zatiaľ nemá vlastný výrobný reťazec.
- Následne vytvoriť pokročilé energetické zariadenia a nové stavebné komponenty, ktoré budú používať tieto materiály.


---

## 22.37 Rafinácia ropy a palivový reťazec — 9. 12. 2026

**Stav: implementované; čaká sa na automatickú CI kontrolu.**

- Katalóg predmetov rozšírený o Rafinované palivo; ropa už nie je iba predajná surovina.
- Pridaná samostatná budova Rafinéria (320 CR, spotreba 20 MW, zásobník 20 ks), dostupná po základnej automatizácii.
- Rafinéria spracuje 1 kus surovej ropy na 1 kus paliva za 4 sekundy. Vstupná ropa môže prísť z vrtáka cez pás alebo ručným zásobovaním; palivo odchádza cez existujúcu výstupnú logistiku.
- Výrobný cyklus rešpektuje dostupnú energiu, životnosť stroja a plný výstupný zásobník. Rafinéria je zahrnutá do servisnej životnosti a manažérskeho prehľadu.
- Pridané cielené testy výroby paliva, energetickej spotreby a blokovania pri plnom výstupe.
- Zmenené: Data/items.js, Data/buildings.js, Core/simulation.js, Core/logistics.js, Ui/management.js, tests/production.test.js a tento plán.
- Ďalší krok: nadviazať na rafinériu výrobou polymérov a komponentov, potom pridať pokročilé energetické zariadenia, ktoré tieto materiály reálne spotrebujú.
- Fyzické hranie singleplayer/co-op zostáva odložené do dokončenia mapy 1.


---

## 22.39 Jadrový reaktor a palivová energetika — 9. 12. 2026

**Stav: implementované; čaká sa na CI.**

- Pridaná budova Jadrový reaktor (900 CR, výroba 120 MW, vlastná spotreba 5 MW, servisná životnosť), dostupná po výskume Energetická optimalizácia.
- Reaktor vyrába energiu iba vtedy, keď má v zásobníku aspoň jeden Kryštálový kondenzátor ako stabilizačný komponent a Uzavretý uránový článok ako palivo.
- Jeden uránový článok sa spotrebuje za 30 sekúnd aktívnej prevádzky; kondenzátor zostáva v reaktore ako trvalý komponent. Pri chýbajúcom komponente alebo palive sa výroba energie zastaví.
- Vstupná logistika prijíma iba oba definované materiály. Reaktor je zahrnutý do servisnej životnosti, manažmentu výroby a vykreslenia na mape; stavebná ponuka obsahuje aj rafinériu, ktorá predtým nebola v kategórii budov.
- Pridané cielené testy pre podmienky výroby energie, spotrebu paliva a povolené vstupy. Fyzické hranie singleplayer/co-op zostáva odložené do dokončenia mapy 1.

### Ďalší krok
- Zaviesť energetický buffer/akumulátor, ktorý využije kondenzátory a umožní vyrovnávať špičky spotreby bez priameho navýšenia výroby.
- Následne pokračovať mapovými objektmi a environmentálnymi prekážkami mapy 1.

---

## 22.38 Polyméry a kompozitné konštrukčné diely — 9. 12. 2026

**Stav: implementované; čaká sa na CI.**

- Pridané katalógové materiály Priemyselný polymér a Kompozitný panel.
- Lis získal recept na polymér: 1 rafinované palivo + 1 kremíková doštička → 2 polyméry za 5 sekúnd.
- Lis získal recept na kompozitný panel: 2 polyméry + 1 titánový rám → 1 panel za 6 sekúnd.
- Recepty využívajú existujúci výber receptu v detaile lisu, vstupnú/výstupnú logistiku, energetiku a systém životnosti bez zmeny simulačných pravidiel.
- Pridané cielené testy oboch výrobných krokov.
- Ďalší krok: pokročilé energetické zariadenie, ktoré spotrebuje kryštálový kondenzátor, uránový článok a kompozitný panel.
- Fyzické hranie singleplayer/co-op zostáva odložené do dokončenia mapy 1.


---

## 22.40 Vizuálne doladenie HUD-u podľa referenčného konceptu — 9. 12. 2026

**Stav: prezentačné úpravy implementované; automatická kontrola čaká.**

- Vizuál HUD-u bol priblížený referenčnému industriálnemu sci-fi konceptu, ale zachováva informačnú architektúru Factory Tycoon a ovládanie inžiniera na mape AETHEL-4.
- Zjednotené boli povrchy informačných kariet, horného pásu, rýchlych ovládacích prvkov, stavebnej lišty a interných panelov; použité sú tmavé kovové plochy, jemné orámovanie a zlaté/tyrkysové/zelené akcenty.
- Joystick dostal výraznejší zlatý ovládací prvok a akčné tlačidlo tyrkysový kontrast. V režime phone-landscape sú oba prvky posunuté nad hornú hranu spodnej stavebnej lišty, aby sa zlepšila ergonómia a znížilo prekrývanie.
- Zachované sú existujúce DOM ID, event handlery, zdroje, kredity, inventár, energia, ciele, stavebné kategórie, výber stavby, otáčanie, zoom a co-op indikácia v názve planéty.
- Neboli pridané neexistujúce HP/stamina, potrubia, čerpadlá, minimapa, fiktívne produkčné hodnoty ani nové herné akcie. Nezmenila sa simulácia, ekonomika, recepty ani multiplayer.
- Ide o CSS prezentačnú zmenu; fyzické overenie na telefónoch/tabletoch zatiaľ neprebehlo.


---

## 22.41 Mobilný horný pás surovín — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Horný pás s planétou, kreditmi, batohom, zásobami HUB-u, energiou a aktívnou zákazkou je na telefónoch v portrait aj landscape režime v jednom horizontálnom riadku.
- Pás sa dá posúvať prstom do strán; jednotlivé informačné položky sa nezalamujú ani nestrihajú do nečitateľnej výšky.
- Úprava ponecháva existujúce ID a dátové aktualizácie HUD-u. Nepridáva žiadne nové zdroje ani herné systémy a nemení ovládanie postavy.
- Desktop a tablet rozloženie zostáva nedotknuté. Fyzické overenie na telefóne ešte neprebehlo.


---

## 22.42 Presné zarovnanie mobilných ovládacích prvkov — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Spodná hrana joysticku a akčného tlačidla je výškovo zosúladená s hornou hranou spodnej stavebnej lišty.
- Odstup je nastavený osobitne pre phone-portrait a phone-landscape podľa reálnej výšky príslušnej lišty.
- Zmena je výhradne CSS; nedotýka sa joystick inputu, klávesnice, akcie, stavania, simulácie ani co-op.
- Fyzické overenie na mobilných zariadeniach ešte neprebehlo.


---

## 22.43 Čitateľnosť mobilnej karty cieľa — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Karta aktuálneho cieľa má na telefóne na výšku vyhradenú šírku vedľa pravého bloku rýchlych ovládacích prvkov.
- Dlhší text cieľa sa zobrazuje v obmedzenom počte riadkov, aby neprekrýval zbytočne veľkú časť hernej mapy.
- V režime phone-landscape je karta kompaktnejšia a text má najviac dva riadky; existujúce skrytie pri veľmi nízkej výške obrazovky zostáva zachované.
- Zmena je výhradne CSS. Text cieľa, jeho aktualizácia, ovládacie prvky, simulácia a co-op logika sa nemenia.
- Fyzické overenie na telefónoch zatiaľ neprebehlo.


---

## 22.44 Mobilná stavebná lišta a podponuka — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Kategórie stavania na telefónoch zostávajú v jednom horizontálnom riadku; pri úzkom displeji sa dajú posúvať prstom.
- Podponuka budov a logistiky je na mobile kompaktný horizontálny pás s vlastným posúvaním namiesto viacriadkovej plochy.
- Podponuka má na výšku aj na šírku obmedzenú výšku a šírku prispôsobenú priestoru medzi dotykovými ovládacími prvkami.
- Všetky existujúce tlačidlá, názvy, ceny, výber kategórie a výber stavby zostávajú generované pôvodnou logikou v Ui/controls.js.
- Zmena je výhradne CSS; nemení stavanie, ceny, odomykanie, joystick, akčné tlačidlo ani simuláciu.
- Desktop a tablet rozloženie sa nemení. Fyzické overenie na mobilných zariadeniach ešte neprebehlo.


---

## 22.45 Čitateľnejšie aktívne stavy mobilného stavania — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Aktívna kategória stavania má na telefónoch výrazný jantárový stav, odlíšený od ostatných kategórií.
- Vybraná budova alebo logistický nástroj má samostatný tyrkysový aktívny stav, aby sa neplietol s aktívnou kategóriou.
- Aktívny režim má aj spodný svetelný indikátor; zamknuté kategórie zostávajú vizuálne utlmené a odlíšené prerušovaným okrajom.
- Pridaný viditeľný focus stav pre ovládanie klávesnicou.
- Zmena je výhradne CSS; nemení výber nástroja, odomykanie, ceny, stavanie ani ovládacie handlery. Desktop a tablet zostávajú nedotknuté.
- Fyzické overenie na telefónoch ešte neprebehlo.


---

## 22.46 Čitateľnosť horného informačného pásu na mobile — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Horný pás zachováva horizontálne posúvanie a všetky existujúce živé údaje; nič sa neskrýva ani nezalamuje.
- Karty získali kompaktnejšie rozostupy, čitateľnejšiu hierarchiu popisov a hodnôt a číselné zarovnanie.
- Kredity majú jemný jantárový akcent, hodnota batoha svetlomodrý akcent a aktívna objednávka samostatný varovný povrch.
- Na šírku sa používajú menšie rozmery, aby zostalo viac priestoru pre hernú mapu.
- Pridané jemné zachytávanie posúvania po jednotlivých informačných kartách; inventár zostáva klikateľný.
- Zmena je výhradne CSS; ID, dátové aktualizácie HUD-u, inventár, energia a herná logika sa nemenia. Desktop/tablet rozloženie sa nemení.
- Fyzické overenie na telefónoch ešte neprebehlo.


---

## 22.47 Mobilné rýchle ovládacie prvky — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- V pravom hornom rohu je vyhradený priestor pre MENU, otočenie, položenie a zoom; horný informačný pás sa posúva v zostávajúcej šírke.
- V režime na výšku majú tlačidlá väčšiu výšku a dvojstĺpcové rozloženie; zoom má jasne odlíšené symboly.
- V režime na šírku zostáva trojstĺpcové kompaktné rozloženie, ale tlačidlá majú väčšiu dotykovú výšku.
- Text tlačidiel sa môže zalomiť namiesto odrezania; focus stav je viditeľný.
- Zachované pôvodné ID a handlery pre MENU, otočenie, položenie a zoom. Bez zmeny kamery, stavania alebo simulácie.
- Úprava je obmedzená na profily phone-portrait a phone-landscape. Fyzické overenie na zariadeniach ešte neprebehlo.


---

## 22.48 Mobilná ergonómia hlavného menu — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Hlavné menu na telefónoch využíva bezpečnú plochu obrazovky a pri nedostatku výšky sa posúva ako celok; obsah karty sa nestráca mimo viewportu.
- Na výšku sa co-op akcie skladajú do čitateľného rozloženia: vytvorenie miestnosti má vlastný riadok, kopírovanie kódu a odpojenie zostávajú samostatne dostupné a pripojenie má pružné pole kódu.
- Na šírku zostáva co-op riadok kompaktnejší, s menšími rozmermi prispôsobenými nízkej výške displeja.
- Tlačidlá potvrdenia novej hry a pokračovania majú zachované pohodlné dotykové plochy; doplnený je viditeľný focus stav aj pre vstup kódu.
- Zachované všetky existujúce DOM ID, texty, co-op handlery a reset hry. Zmena je výhradne CSS; nemení multiplayer, ukladanie ani hernú logiku.
- Fyzické overenie na telefónoch zatiaľ neprebehlo.


---

## 22.49 Mobilné herné ovládanie — dotykové ciele a stavebná lišta — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Joystick a akčné tlačidlo majú na telefónoch jasnejšie oddelený okraj a čitateľnejší kontrast voči mape.
- Akčné tlačidlo má stabilné centrovanie textu, výrazný focus stav a zachovaný dotykový vstup.
- Spodná kategorizácia a podponuka stavieb majú konzistentnú minimálnu výšku dotykových cieľov; horizontálne posúvanie a výber nástrojov zostávajú zachované.
- V nízkom landscape režime sa joystick, akčné tlačidlo a spodná lišta zmenšia, aby ostalo viac viditeľnej mapy.
- Zachované existujúce ID, event handlery, joystick input, akcie, stavanie, kamera a simulácia. Zmena je výhradne CSS a obmedzená na telefónne profily.
- Fyzické overenie na telefónoch zatiaľ neprebehlo.



---

## 22.50 Manažment kolónie – nová navigácia a dispečerský prehľad — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Hlavička manažmentu dostala novú identitu AETHEL-4 Command Interface, samostatnú navigáciu a výraznejšie zatváranie panelu.
- Osem existujúcich sekcií má vlastné farebné akcenty a ikonografiu; aktívna sekcia je čitateľná aj bez pôvodného inline farebného štýlu.
- Prehľad bol prestavaný na dispečerský dashboard: kreditná rezerva, hodnota kolónie, infraštruktúra, energetická sieť, sektorový stav a prevádzkový profil.
- Mobilné rozloženie používa dvojstĺpcové metriky a adaptívnu navigáciu; desktop zachováva štyri stĺpce navigácie a široký dashboard.
- Zachované ID panelu a zatváracieho tlačidla, data-mgmt-tab selektory, aktívne tab prepínanie, existujúce výpočty a všetky herné dáta. Bez zásahu do simulácie alebo ekonomiky.
- Výskumný strom zatiaľ zámerne nemením; jeho novú koncepciu navrhneme samostatne podľa predstavy používateľa.
- Fyzické testovanie na zariadeniach zatiaľ neprebehlo.



## 22.51 Výskumná konzola – strom na celú plochu a priame čítanie — 9. 12. 2026

**Stav: implementované; automatická kontrola čaká.**

- Výskum prepne manažment do širokého režimu a strom využije celú dostupnú plochu obsahu namiesto úzkeho výrezu s posúvaním a zoomovaním.
- Základná automatizácia je samostatný koreňový uzol; šesť nadväzujúcich technológií je zobrazených v prehľadnej mriežke (3 × 2 na širokých displejoch, 2 × 3 na telefónoch).
- Odstránené zbytočné označenia CORE/TECH s číslami a textové zátvorkové dodatky v názve základnej technológie.
- Materiálové náklady sú rozdelené do čitateľných štítkov; stav technológie a akcia sú viditeľné priamo v uzle.
- Odstránené nepotrebné ručné posúvanie a zoomovanie stromu; všetky uzly sú zobrazené naraz v rámci šírky panelu.
- Zachované existujúce ID technológií, podmienky, ceny, odmeny, odomykanie a event atribút data-unlock-research.
- Fyzické testovanie na zariadeniach zatiaľ neprebehlo.


---

## 22.52 Hlavné menu AETHEL-4 a päť samostatných save slotov — 9. 12. 2026

**Stav: implementované; automatická kontrola a nasadenie čakajú.**

- Pri spustení hry sa otvorí nové hlavné menu s identitou AETHEL-4, tmavým industriálnym sci-fi rozhraním, kovovými panelmi a tyrkysovo-zlatými akcentmi.
- Hlavné menu obsahuje Novú hru, Pokračovať, Multiplayer, Nastavenia a Ukončiť hru.
- Nová hra zobrazí päť slotov; obsadený slot vyžaduje potvrdenie prepísania. Pokračovať zobrazí rovnakých päť slotov, ale prázdne pozície sú neaktívne.
- Ukladanie je rozdelené do piatich nezávislých slotov, každý s dvoma striedajúcimi sa záložnými zápismi a kontrolným súčtom. Existujúce staršie uloženia sa zachovajú a zobrazia v slote 1.
- Automatické ukladanie používa práve vybraný slot. Simulácia aj automatické ukladanie sú pozastavené, kým je otvorené hlavné menu.
- Multiplayerová obrazovka využíva existujúci CoopManager: vytvorenie miestnosti, zobrazenie a kopírovanie kódu, pripojenie cez kód a odpojenie.
- Nastavenia obsahujú prepnutie celej obrazovky a prehľad existujúceho ovládania. Ukončenie sa pokúsi zavrieť okno; prehliadač môže takú požiadavku blokovať.
- Zachované existujúce formáty uložených dát, herná simulácia, kooperatívny autoritatívny model a existujúce multiplayerové spojenie.
- Fyzické testovanie na zariadeniach zatiaľ neprebehlo.


---

## 22.53 Samostatné a výrazné tlačidlo batoha v HUD — 9. 12. 2026

**Stav: implementované; CI a nasadenie čakajú.**

- Batoh už nie je iba malý textový ukazovateľ v hornej lište.
- Prístup do inventára je presunutý do samostatného, výrazne označeného tlačidla BATOH v skupine herných ovládacích prvkov.
- Tlačidlo zobrazuje aktuálny stav obsadenia inventára a zachováva pôvodné otvorenie/zatvorenie inventára.
- Zachované existujúce ID hud-inv, inventárny drawer, aktualizácia počtu predmetov a všetky funkcie inventára.
- Vizuálne zvýraznenie používa zlatý akcent, aby sa batoh odlíšil od bežných ovládacích prvkov.
- Fyzické testovanie rozložení na telefóne a desktope zatiaľ neprebehlo.


---

## 22.54 Interaktívny sprievodca pre nových hráčov — 9. 12. 2026

**Stav: implementované; CI a nasadenie čakajú.**

- Pridaný samostatný sprievodca AETHEL-4 v novom súbore `Ui/guide.js`.
- Pri založení prvej novej kolónie sa sprievodca automaticky otvorí; zobrazenie sa zapamätá v prehliadači.
- Tlačidlo „? POMOC“ zostáva dostupné v HUD a umožňuje otvoriť sprievodcu kedykoľvek počas hry.
- Osem tematických častí: Začíname, Ovládanie, Batoh, Stavanie, Výroba, Manažment, Energia a Ciele.
- Vysvetlené sú skutočné ovládacie prvky, inventár, HUB a prenos, kategórie stavieb, dopravné pásy, stroje, energia, kapitoly, objednávky a výskum.
- Sprievodca má navigáciu medzi témami, tlačidlá späť/ďalej, indikátor postupu a možnosť zavretia.
- Simulácia aj automatické ukladanie sa pozastavia počas otvoreného sprievodcu; herné klávesové skratky ho neovládajú na pozadí.
- Responzívne rozloženie pre telefón, tablet aj desktop.
- Texty popisujú existujúce herné funkcie; nepridávajú neexistujúce mechaniky.
- Fyzické testovanie na zariadeniach zatiaľ neprebehlo.


---

## 22.55 Pomalší a dôkladnejší úvod pred základnou automatizáciou — 9. 12. 2026

**Stav: implementované; CI a Pages kontrola čakajú.**

- Základná automatizácia už nevyžaduje iba 4 pláty, 4 drôty a 2 uhlia.
- Nová požiadavka je 8 konštrukčných plátov, 8 medených drôtov a 4 uhlia.
- Hráč tak musí absolvovať viac ručnej ťažby, tavenia a výroby komponentov pred otvorením automatizácie.
- Popis technológie vysvetľuje, že ide o prvý veľký krok po obnovení centrálnej pece.
- Výpočet požiadaviek v úvodnom tutoriáli a výskumnom paneli číta náklady priamo z definície technológie, preto sa zobrazené počty aktualizujú automaticky.
- Zmena sa týka nových výskumov; už odomknuté technológie v existujúcich uložených hrách zostávajú zachované.
- Cieľom je predĺžiť a spriehľadniť prvú fázu bez umelého časovača.


---

## 22.56 Výskumná progresia zosúladená s kapitolami — 9. 12. 2026

**Stav: implementované; CI a Pages kontrola čakajú.**

- Pokročilý výskum je uzamknutý až do dokončenia Štartovacieho modulu.
- Technológie majú nadväzujúce požiadavky podľa príbehových kapitol: Pokročilá ťažba → Zliatinové tavenie → Expresné pásy → Energetická optimalizácia → Údržba → Prieskumný radar.
- Výskumná konzola používa rovnakú autoritatívnu kontrolu dostupnosti ako simulácia.
- Rovnaké podmienky sa overujú aj na hostiteľovi pri kooperatívnom výskume; klient nemôže obísť poradie technológií.
- Pridaný test poradia odomykania a zámku pred dokončením modulu.
- Zachované ID technológií, ich účinky, materiálové náklady a uložené odomknutia. Už odomknuté technológie sa existujúcim hráčom spätne nezamykajú.


---

## 22.57 Ekonomický rebalans – predajné hodnoty a zákazky — 9. 12. 2026

**Stav: implementované; CI a Pages kontrola čakajú.**

- Znížené predajné hodnoty viacerých spracovaných komponentov, pri ktorých bol výnos z predaja neprimerane vyšší než súčet vstupných materiálov.
- Výstupné ceny receptúr Lisu sú teraz približne o 18–25 % vyššie než hodnota vstupov; odmena tak stále oceňuje spracovanie, ale obmedzuje jednoduché ekonomické zneužitie.
- Odmena opakovateľných zákaziek sa mení z 130 % na 120 % hodnoty požadovaných predmetov.
- Zákazky si zachovávajú prémiu oproti priamemu predaju a ich výpočet zostáva odvodený od aktuálnych cien predmetov.
- Pridaný test, ktorý kontroluje primeraný predajný násobok všetkých receptúr Lisu.
