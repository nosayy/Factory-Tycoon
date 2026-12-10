# FACTORY TYCOON — HLAVNÝ PLÁN DOKONČENIA

> **Cieľ:** dokončiť zábavnú, zrozumiteľnú a vyváženú základnú hru AETHEL-4. Tento plán riadi herný vývoj; testovanie je podporná činnosť, nie hlavný projekt.
>
> Repo: `nosayy/Factory-Tycoon` · Branch: `main` · Aktualizované: 9. 12. 2026  
> Stav: aktívny prototyp, nie je pripravený na vydanie. Rozšírený svet a kolónia sú povinný obsah pred vydaním.

## 1. Vízia a hranice rozsahu

Factory Tycoon je pokojná 2.5D izometrická sci-fi budovateľská hra. Hráč ako inžinier opraví základňu na AETHEL-4, začne ručne ťažiť, vybuduje automatizovanú továreň, preskúma planétu a dosiahne energetickú nezávislosť.

Hlavné piliere:
- **Továreň:** ťažba, dopravníky, spracovanie, energia, sklady, automatizácia, drony a blueprinty.
- **Prieskum a príbeh:** päť plnohodnotných biómov, sektory, vzácne ložiská, ruiny, expedície, počasie, cyklus deň/noc, úlohy, obchod a finále.
- **Kolónia:** kolonisti s profesiami, živá osada, rozvoj a obsluha priemyselnej základne.
- **Spolupráca:** stabilný online co-op je súčasťou vydania; ďalšie online rozšírenia nad rámec funkčného co-opu môžu nasledovať neskôr.

Rozsah vydania:
- Dokončiť AETHEL-4 ako ucelenú hru s piatimi odlišnými a plnohodnotnými biómami.
- Pred vydaním implementovať kolonistov, profesie a živú osadu; ruiny a expedície; deň/noc a počasie; drony a blueprinty.
- Tieto systémy nesmú byť iba dekorácie alebo prázdne položky v menu: každý musí mať hernú funkciu, čitateľné odmeny a väzbu na hlavnú slučku továrne/prieskumu/kolónie.
- Stabilný co-op vrátane reconnectu a bezpečnej autoritatívnej simulácie patrí do release scope.
- Druhá planéta a ďalšie online rozšírenia nad rámec stabilného co-op základu zostávajú po vydaní.
- Uprednostniť súdržnú, dobre prepojenú hru pred izolovaným množstvom funkcií. Veľké systémy budovať postupne v závislostnom poradí, nie všetky naraz.

## 2. Aktuálny stav hry

### Už implementované
- Mapa 34 × 34, pohyb inžiniera, kamera, zoom a dotykové/klávesnicové ovládanie.
- Ručná ťažba, inventár, HUB, prenos surovín, oprava centrálnej pece.
- Stavanie a obnova budov; vrtáky, generátory, pásy, tavná pec, lis, rafinéria, splitter, merger a sklady.
- Energia, výkon strojov, opotrebovanie a opravy.
- Základné a pokročilé suroviny vrátane paliva, polyméru, titánu, kryštálu a uránových článkov.
- Obchodné zákazky, kredity, výskum a odomykanie sektorov.
- Kampaňové kapitoly 1–7 vrátane štartovacieho modulu, kompozitnej zákazky, prieskumu štyroch vzácnych ložísk, jednorazových odmien a finále s jadrovým reaktorom.
- Hlavné menu, päť slotov uloženia, pokračovanie, sprievodca a manažment továrne.
- Základná podpora telefónu, tabletu a desktopu; existuje co-op implementácia, ale nie je fyzicky overená na dvoch zariadeniach.

### Nedokončené alebo neoverené
- Úplné hranie kampane od novej hry po finále a overenie tempa bez externého vysvetľovania.
- Ekonomika a investície počas celej kampane; niektoré rozpočtové rezervy vyzerajú veľmi tesne.
- Zrozumiteľnosť a praktická hodnota všetkých sektorov a pokročilých výrobných reťazcov počas hrania.
- Fyzické ovládanie, čitateľnosť a výkon na reálnom telefóne/tablete.
- Co-op na dvoch zariadeniach, automatické opätovné pripojenie a produkčná prevádzka relay.
- Android balík a príprava vydania.

## 3. Nové pravidlá práce — menej testovania, viac hry

1. **Herný postup má prednosť.** Každý pracovný blok musí zlepšiť obsah, tempo, ekonomiku, zrozumiteľnosť alebo stabilitu hry. Samotné rozširovanie testov nie je cieľ.
2. **Test nie je úloha v pláne.** Test je iba nástroj na overenie konkrétnej rizikovej zmeny.
3. **Pridávať test len pri riziku regresie:** herné pravidlá, ekonomické výpočty, kampaňový progres, ukladanie/migrácia, logistika, bezpečnosť co-op. Nie pri obyčajnom texte, farbe, rozložení alebo statickom obsahu.
4. **Žiadne duplicitné testy ani opakované audity.** Existujúce výsledky používame, kým sa nezmení príslušná mechanika.
5. **Žiadne dlhé soak testy počas tvorby obsahu.** Rozsiahle regresné, integračné a záťažové testy patria do záverečnej fázy.
6. **CI nech beží automaticky na pozadí.** Nezastavovať herný návrh kvôli rozširovaniu testovacej sady; opraviť iba skutočné zlyhania, ktoré blokujú bezpečné nasadenie alebo dotknutú mechaniku.
7. **Nezamieňať automatický test s hraním.** CI nepotvrdzuje zábavnosť, tempo, ovládanie ani fyzickú priechodnosť.
8. **Chrániť uložené hry a autoritatívnu simuláciu.** Zachovať existujúce ID, formát uloženia a hostiteľské kontroly co-op.
9. **Plán aktualizovať po ucelenej hernej zmene**, nie zapisovať každý drobný commit do chronologického denníka.

## 4. Nové priority — pracovné poradie

### P0 — Dokončiť herný zážitok AETHEL-4

**1. Uzavrieť hlavnú slučku**
- [ ] Overiť, že nový hráč chápe prvé kroky bez externého návodu: oprava pece, ručná ťažba, prvá výroba, prvý predaj/zákazka.
- [ ] Znížiť zbytočné chodenie medzi ložiskami, HUB-om a strojmi; riešiť iba miesta, kde to brzdí zábavu.
- [ ] Zaistiť, aby hráč po každom míľniku vedel, čo má robiť ďalej a prečo.

**2. Prebalansovať ekonomiku a tempo**
- [ ] Prejsť reálny tok kreditov od štartu až po reaktor: nákupy, predaj surovín, zákazky, odmeny, odomykanie sektorov a opravy.
- [ ] Odstrániť nutnosť opakovaného grindovania alebo opakovať ľahké zákazky len kvôli hotovosti.
- [ ] Zachovať rozhodnutia: čo predať, čo spracovať, čo si ponechať a kedy investovať do stroja.
- [ ] Overiť, že hráč má pred povinnou investíciou primeranú rezervu, nie iba teoretickú možnosť získať peniaze.
- [ ] Až potom upraviť ceny stavieb, odmeny zákaziek, predajné ceny, náklady sektorov alebo kapitálové odmeny. Nerobiť izolované zmeny cien.

**Známe riziko na preverenie:** štart + základný výskum dáva približne 300 CR, základná zostava stojí približne 585 CR, takže úvod vyžaduje predaj surovín. Odmeny štartovacieho modulu spolu 2 450 CR sa rovnajú celkovým cenám piatich sektorov. Kampaň navyše udeľuje 500 CR za dokončenie kapitoly 1 (až po prvej obchodnej zákazke), 200 CR za kapitolu 2 a 700 CR za kapitoly 3–6. Samotné kapitoly 2–5 dávajú 650 CR; povinné stavby rozdeľovač + sklad + zlučovač + štyri vzácne vrtáky stoja 580 CR ešte pred rafinériou za 320 CR. Štyri odlišné zákazky vrátane kompozitnej môžu priniesť najmenej 2 160 CR pri jednom dokončení každého vybraného typu, ale kompozitná odmena príde až po financovaní jej výroby. Súhrnný kapitál vyzerá dostatočný, no skutočné tempo závisí od poradia príjmov, investícií, dodatočných generátorov, pásov a opráv. Toto je priorita balansu, nie dôkaz soft-locku.

**3. Dokončiť význam výroby a sektorov**
- [ ] Skontrolovať, že každý povinný recept má jasné využitie v zákazke, kampani alebo užitočnom vylepšení.
- [ ] Skontrolovať, že pokročilé reťazce ropa → palivo → polymér → kompozit, titánové rámy, kryštálový kondenzátor a uránové články dávajú zmysel a nie sú iba povinným čakaním.
- [x] Opravené ručné zásobovanie lisu: prenos do vstupov teraz prijíma iba suroviny aktuálnej receptúry a obmedzuje každú surovinu na štvornásobok receptúrnej dávky, rovnako ako dopravný pás. Predtým bolo možné vložiť nesúvisiaci materiál alebo prekročiť kapacitu, čím vznikal neprehľadný vstupný sklad a zbytočné prepínanie receptov. Zmena zachováva v batohu všetko, čo lis neprijme. Pridaný jeden cielený test neplatného vstupu, kapacity a odmietnutia ďalšej dávky. CI run `48386957116` a GitHub Pages deployment `48386955809` úspešne dokončené pre commit `ce40842`.
- [ ] Sektory musia prinášať suroviny alebo strategickú výhodu v správnom čase. Juh má zatiaľ najmä rezervné ložiská; nepridávať mu samoúčelnú mechaniku.
- [ ] Uistiť sa, že hráč má praktickú možnosť dopraviť a spracovať vzácne suroviny bez nejasných logistických prekážok.

**4. Dokončiť kampaňové finále**
- [ ] Zabezpečiť, aby kapitoly 1–7 tvorili súvislý oblúk: oprava → automatizácia → expanzia → obchod → prieskum → energetická nezávislosť.
- [ ] Finále s reaktorom musí byť jasným a uspokojivým vyvrcholením, nie iba ďalšou položkou v checklist-e.
- [x] Po dokončení planéty sa zobrazuje trvalý stav „AETHEL-4 — MISIA DOKONČENÁ“ a záverečné rádiové hlásenie; stav vychádza z uloženého `campaign.chapterSevenCompleted` v `getTutorialPrompt`. Zostáva subjektívne overiť, či finále pôsobí dostatočne uspokojivo pri skutočnom hraní.

**5. Rozšírený svet a kolónia — povinné pred vydaním**

Tieto systémy sú súčasťou cieľovej hry, nie post-launch bonus. Implementovať ich v poradí, ktoré umožní zdieľať dáta a herné slučky:

1. **Päť plnohodnotných biómov**
   - [x] Definovaná päťčlenná identita AETHEL-4: Planina železnej hrdze (štart + juh), Medené duny (východ), Kremíkové výšiny (sever), Uhoľná panva (západ) a Vulkanická roklina (hlboký juhovýchod).
   - [x] Každá oblasť má samostatnú paletu a charakteristický povrchový motív v rendereri; ide o prvú vizuálnu vrstvu, nie o dokončený biome gameplay.
   - [ ] Navrhnúť a implementovať pre každé prostredie vlastný terén, zdroje, prekážky, prieskumné nálezy a strategický dôvod na návštevu.
   - [ ] Každý bióm musí meniť spôsob prieskumu alebo výroby, nie iba farbu podlahy. Rozloženie zdrojov a výhody musia zapadať do kampane.
   - [ ] Prepojiť prechody medzi biómami, mapu, sektory, orientáciu a výkon na tablete.

2. **Ruiny a expedície**
   - [ ] Ruiny ako objaviteľné miesta s príbehom, rozhodnutiami, nálezmi a odmenami, ktoré podporujú rozvoj továrne/kolónie.
   - [ ] Expedície ako plánovateľná herná slučka: príprava, výber posádky alebo vybavenia, priebeh, riziko a návrat s konkrétnym výsledkom.
   - [ ] Napojenie na úlohy, biómy, výskum a dlhodobú progresiu; bez samoúčelného náhodného grindovania.

3. **Kolonisti, profesie a živá osada**
   - [ ] Kolonisti s potrebami, stavom a čitateľnou každodennou aktivitou; osada musí viditeľne reagovať na rozhodnutia hráča.
   - [ ] Profesie s konkrétnym prínosom (napr. obsluha, údržba, logistika, výskum, prieskum), obmedzeniami a možnosťou priradenia.
   - [ ] Ubytovanie, zásobovanie a kapacita osady ako zmysluplné rozhodnutia, nie mikromanažment každého kolonistu.
   - [ ] Jasné prepojenie profesií s automatizáciou, expedíciami a výrobou; nesmie vzniknúť povinná práca bez odmeny.

4. **Deň/noc a počasie**
   - [ ] Čitateľný cyklus deň/noc s viditeľným, ale nerušivým vplyvom na svet, osadu a plánovanie.
   - [ ] Počasie s niekoľkými zrozumiteľnými stavmi a predvídateľnými účinkami na prieskum, energiu alebo logistiku.
   - [ ] Vplyvy musia byť férové, vysvetlené a nesmú náhodne zastaviť kľúčovú výrobu alebo spôsobiť soft-lock.

5. **Drony a blueprinty**
   - [ ] Drony musia riešiť konkrétne opakované činnosti (preprava, servis, prieskum alebo výstavba) s jasnými limitmi a nákladmi.
   - [ ] Blueprinty umožnia ukladať, kopírovať a umiestňovať zostavy továrne; rešpektovať dostupné suroviny, kolízie, energiu a kompatibilitu zariadení.
   - [ ] Obe mechaniky musia znižovať repetitívnu prácu a podporovať veľké výrobné linky, nie nahrádzať všetky hráčove rozhodnutia.

6. **Prepojenie a obsahové dokončenie**
   - [ ] Každý systém dostať do kampane alebo jasnej progresnej línie: odomknutie, prvé použitie, rozšírenie a odmena.
   - [ ] Doplniť UI, tutoriály, ukladanie/migráciu a tabletové ovládanie pre všetky nové systémy.
   - [ ] Zredukovať duplicity: systémy majú zdieľať existujúcu ekonomiku, výskum, inventár, úlohy a mapu, kde je to vhodné.
   - [ ] Až po dokončení obsahu vykonať jednu spoločnú finálnu testovaciu fázu všetkých biómov a systémov.

**6. Grafika, animácie a zvuk — povinná kvalita pred vydaním**

Grafika a animácie sú súčasťou dokončenia každého biómu a veľkého systému. Tvoriť ich priebežne popri mechanikách.

- [ ] **Art direction:** jednotný top-down tile-based sci-fi štýl, paleta, materiály, mierka, siluety, svetlo a čitateľnosť.
- [ ] **Prostredia:** päť vizuálne odlišných biómov s vlastným terénom, atmosférou, vegetáciou/minerálmi a charakteristickými prvkami.
- [ ] **Assety:** konzistentná kvalita budov, strojov, pásov, HUB-u, ruín, kolonistov, dronov a objektov prieskumu; žiadne placeholdery v dôležitom vydávanom obsahu.
- [ ] **Postavy:** animácie pohybu hráča a kolonistov, pracovných profesií, oddychu a reakcií osady.
- [ ] **Výroba:** viditeľné cykly ťažby, spracovania, montáže, pásov, nakladania a vykladania.
- [ ] **Drony a expedície:** animácie prepravy, servisu, prieskumu, stavby a návratu.
- [ ] **Atmosféra:** deň/noc, svetlá, počasie, environmentálne efekty a charakteristické efekty jednotlivých biómov.
- [ ] **Herná spätná väzba:** efekty stavania, opráv, výskumu, objavov, zákaziek a kampaňového finále.
- [ ] **Zvuk:** zvuky strojov, ťažby, pásov, UI, prostredia a počasia; ambient a hudba s ovládaním hlasitosti.
- [ ] **Optimalizácia:** čitateľnosť pri bežnom zoome a na tablete, plynulosť pri veľkom počte strojov/kolonistov a možnosť obmedziť náročné efekty.

**7. UI a pohodlie**
- [ ] Upraviť iba konkrétne problémy zistené pri hraní: dotykové ciele, čitateľnosť, správa receptov, zásoby HUB-u, orientácia a nápoveda.
- [ ] Zabezpečiť, aby hráč rozumel stavu stroja, chýbajúcim vstupom, plnému výstupu, energii a zaseknutému pásu.
- [ ] Ukladanie a načítanie musí zachovať postup aj po aktualizácii hry.

### P1 — Stabilizácia a vydanie (až po dokončení všetkého obsahu P0)
- [ ] Opraviť chyby zistené pri súvislom hraní a z reálnych zariadení.
- [ ] Overiť výkon a dotykové ovládanie na telefóne a tablete.
- [ ] Overiť stabilný co-op na dvoch zariadeniach, reconnect a relay; ide o povinnú súčasť vydania.
- [ ] Pripraviť Android balík, oprávnenia, licencie, ikony a materiály na vydanie.
- [ ] Urobiť jednu ucelenú záverečnú testovaciu fázu: nová hra, stred kampane, finále, uloženie/načítanie, logistika, ekonomika, regresia a co-op.
- [ ] Nasadiť release kandidáta a overiť ho na cieľových zariadeniach.

### P2 — Až po vydaní
- Druhá planéta KALT-7 a ďalšie samostatné kampane.
- Online rozšírenia nad rámec stabilného, vydaného co-op základu.
- Nové planéty/kampane a rozšírenia existujúcich systémov nad dohodnutý rozsah vydania.

### Úprava obchodnej kampane — rozmanitosť zákaziek (9. 12. 2026)
- [x] Kapitola 5 už nepočíta štyri opakovania ľubovoľnej zákazky. Vyžaduje štyri rôzne typy dokončených zákaziek; samostatná povinná kompozitná zákazka zostáva zachovaná.
- [x] Postup v HUD teraz zobrazuje počet rôznych dokončených typov (napr. 2/4), nie celkový počet opakovaných dodávok. Opakované plnenie tej istej zákazky stále vypláca odmenu, ale samo neposúva tento kampaňový cieľ.
- [x] Používa sa už existujúce `orders.completedIds`, ktoré eviduje jedinečné ID zákaziek; bez zmeny formátu uloženia a bez nových herných systémov.
- [x] Cielené kampaňové overenie pokrýva opakovanie jednej zákazky, tri rôzne typy a splnenie štvrtého odlišného typu.

### Druhá úprava ekonomiky — kapitál po štarte (9. 12. 2026)
- [x] Audit toku kreditov potvrdil, že odmeny štyroch fáz Štartovacieho modulu (spolu 2 450 CR) presne pokrývajú odomknutie všetkých piatich sektorov (spolu 2 450 CR). Samotný štartovací míľnik teda nevytvára rezervu na ďalšiu infraštruktúru.
- [x] Presnejší audit povinných nákupov doplnil aj budovy, ktoré predchádzajúci hrubý odhad vynechal: Rozdeľovač 45 CR + Sklad 90 CR + Zlučovač 45 CR + štyri vzácne ťažobné vrtáky 400 CR = 580 CR. Samotné míľniky kapitol 2–5 dávajú 650 CR, takže po týchto nákupoch zostáva 70 CR, nie 250 CR. Rafinéria stojí ďalších 320 CR a musí byť dostupná pred dokončením kompozitnej zákazky.
- [x] Ekonomika však obsahuje aj povinné obchodné príjmy: štyri typy zákaziek majú pri aktuálnych cenách odmeny 216, 624, 528 a 792 CR (spolu 2 160 CR pri jednom dokončení každého typu). Najmä odmena 792 CR za kompozitnú zákazku prichádza až po investícii do jej výroby, preto ju nemožno počítať ako počiatočný kapitál na rafinériu. Ďalšie opakovanie zákaziek je možné, ale nemá byť nutnou stratégiou.
- [x] Odmena kapitoly 2 vo výške 200 CR zostáva primeranou prvou korekciou kapitálu po štarte; nezdvíhame ju naslepo. Ďalšie rozhodnutie o cenách rafinérie, vrtákov či reaktora odkladáme do uceleného priechodu kampane, pretože príjmy zo zákaziek a predaj surovín výrazne menia skutočný zostatok. Odmena nemení ceny surovín, budov ani zákaziek.
- [x] Odmena sa ukladá v `campaign.chapterTwoRewardClaimed`, udeľuje sa iba raz a bezpečne sa doplní aj v starších uloženiach, ktoré už majú dokončený štartovací modul.
- [x] Pridané jedno cielené kampaňové overenie jednorazového vyplatenia; existujúci finálový fixture označuje kapitolu 2 ako už vyplatenú, aby sa test sústredil na reaktorové finále.

### Prvá úprava ekonomiky (9. 12. 2026)
- [x] Stredné kapitoly teraz vyplácajú jednorazové míľnikové odmeny: kapitola 3 = 100 CR, kapitola 4 = 150 CR, kapitola 5 = 200 CR, kapitola 6 = 250 CR (spolu 700 CR). Odmeny sa udeľujú až po splnení skutočných cieľov danej kapitoly, nie za samotné odomknutie kapitoly. Znižujú tlak opakovať ľahké zákazky a vytvárajú prirodzený kapitál na ďalšiu expanziu; nemenia ceny surovín ani 20 % bonus zákaziek.
- [x] Príznaky dokončenia a vyplatenia sú uložené v `campaign`; každá odmena sa vyplatí iba raz. Staršie uloženia dostanú chýbajúci príznak bezpečne a pri už splnených kapitolách môžu získať jednorazovú odmenu pri najbližšom update simulácie.
- [x] Jedno cielené kampaňové overenie kontroluje všetky štyri odmeny aj ochranu pred opakovaným vyplatením. Nepridávali sa samostatné testy na jednotlivé kapitoly. Po prvom CI behu sa upravil neskorokampaňový testovací fixture, aby reprezentoval už vyplatené kapitoly 3–6; herná logika sa nemenila.

### Oprava úplného prehľadu kapitálových odmien a nasadenie (9. 12. 2026)
- [x] Overené nasadenie obchodnej kampane: GitHub Pages run `48375985685` úspešne publikoval commit `40a29c5532fcafeb5b536869334b226bb76b68fb`.
- [x] Pri rozšírení ekonomického auditu sa našla vynechaná odmena kapitoly 1: `CHAPTER_ONE.completionReward = 500 CR`, vyplácaná jednorazovo po dokončení prvej obchodnej zákazky. Predchádzajúci súhrn uvádzal iba kapitoly 2–5 (650 CR) a preto nepredstavoval všetky odmeny kampane.
- [x] Celkové jednorazové odmeny kapitol 1–6 sú 500 + 200 + 100 + 150 + 200 + 250 = **1 400 CR**. Samotné kapitoly 2–5 naďalej dávajú 650 CR; ich výpočet 650 − 580 = 70 CR pred rafinériou zostáva aritmeticky správny, ale nie je úplným obrazom cashflow, pretože nezahŕňa obchodné príjmy ani odmenu prvej kapitoly.
- [x] Hrubý súhrnný rozpočet: kapitoly 1–6 spolu vyplatia 1 400 CR. Štyri najlacnejšie odlišné zákazky, ktoré zahŕňajú aj povinnú kompozitnú zákazku (iron_start 216 + plates 528 + wires 624 + composites 792), prinesú 2 160 CR. Spolu tieto míľniky a zákazky predstavujú 3 560 CR.
- [x] Známe povinné kapitálové nákupy (Rozdeľovač 45 + Sklad 90 + Zlučovač 45 + štyri vzácne vrtáky 400 + Rafinéria 320 + Jadrový reaktor 900) stoja 1 800 CR. V agregovanom súčte zostáva 1 760 CR na ďalšie generátory, pásy a opravy. Odomknutie sektorov 2 450 CR je samostatne pokryté odmenami fáz štartovacieho modulu 2 450 CR.
- [x] Časová os pred kompozitnou zákazkou je priaznivejšia než hrubý odhad: prvá zákazka iron_start prinesie 216 CR a zároveň spustí odmenu kapitoly 1 vo výške 500 CR. Po dokončení štartovacieho modulu (+200 CR), kapitol 3–4 (+100 +150 CR) a ďalších dvoch najlacnejších nekompozitných typov zákaziek (plates 528 + wires 624 CR) predstavujú známe príjmy spolu 2 318 CR. Pred kompozitnou zákazkou treba z týchto kreditov kúpiť rozdeľovač, sklad, zlučovač a rafinériu spolu za 500 CR; zostáva 1 818 CR ešte pred započítaním štartovacieho zostatku a príjmov z predaja surovín. Štyri vzácne vrtáky a reaktor prichádzajú až v neskorších kapitolách, nie pred kompozitnou zákazkou.
- [ ] Toto je statický rozpočtový model, nie dôkaz skutočného priechodu: nezahŕňa dodatočné generátory, pásy, opravy, voliteľné nákupy ani čas a logistiku výroby. Z dostupných odmien a troch odlišných skorých zákaziek však nevyplýva potreba opakovať tú istú ľahkú zákazku kvôli kúpe rafinérie. Ceny ani odmeny zatiaľ nemeníme; treba potvrdiť praktickú priechodnosť výrobného toku pri hraní.

### Energetická rezerva a čitateľnosť siete (9. 12. 2026)
- [x] Energetický audit pokročilej linky: štyri vzácne vrtáky (4 × 4 MW), tavná pec (8 MW), rafinéria (16 MW) a lis (12 MW) predstavujú spolu 52 MW pri súčasnej prevádzke. Jeden generátor po výskume Energetická optimalizácia dodáva 40 × 1,3 = 52 MW; ide teda o nulovú rezervu, nie o pohodlnú kapacitu na ďalšie aktívne stroje.
- [x] Karta Energia v manažmente teraz pri presne nulovej rezerve zobrazuje stav „BEZ REZERVY“ a upozorňuje, že ďalší aktívny stroj môže spomaliť výrobu; pri preťažení používa výraznejšie varovanie.
- [x] Výkon generátorov a reaktora v rozpiske aj pri jednotlivých zariadeniach zohľadňuje výskumový násobiteľ +30 %, stav opotrebovania a palivovú podmienku reaktora. Predtým rozpis ukazoval základných 40 MW generátora aj po výskumnom zvýšení, čo bolo v rozpore s celkovou výrobou siete.
- [x] Briefingy všetkých štyroch vzácnych stanovíšť v kapitole 6 teraz vysvetľujú, že po prvej vyťaženej jednotke môže hráč vrták vypnúť v karte Energia. Cieľ prieskumu ostáva splnený, pretože sa kontroluje historické `minedTotal`, nie aktuálny stav zapnutia; vypnutie jedného vrtáka uvoľní 4 MW.
- [ ] Zatiaľ ide o zlepšenie diagnostiky a nápovedy, nie o zmenu výkonu alebo cien. Prakticky overiť pri súvislom hraní, či hráč rozumie tomu, ktoré stroje vytvárajú odber a kedy potrebuje ďalší generátor.
- [x] Opravený individuálny výkon v zozname strojov: generátor aj reaktor zobrazujú násobiteľ výskumu Energetická optimalizácia (+30 %) a stav opotrebovania; odstránený aj duplicitný údaj generátora, ktorý stále ukazoval základných 40 MW.
- [x] Karta Energia teraz pri jednotlivých strojoch aj v súhrne podľa typu používa rovnakú autoritatívnu podmienku zaťaženia ako simulácia. Nečinné stroje (napr. vrták s plným výstupným zásobníkom alebo lis bez kompletných vstupov) už nevykazujú falošnú spotrebu; pri nečinnom spotrebiči sa zobrazuje 0 MW. Pomocná funkcia `isBuildingUnderLoad` je zdieľaná medzi simuláciou a UI, aby sa pravidlá nerozchádzali. Bez zmeny hernej ekonomiky.

## 5. Rebalans — rozhodovacie pravidlá

Pri úprave ekonomiky posudzovať celý postup, nie iba jednu cenu.

| Oblasť | Čo musí byť pravda |
|---|---|
| Začiatok | Hráč sa naučí ťažbu a výrobu bez zdĺhavého opakovania ručných činností. |
| Kredity | Povinné stroje a odomykanie sektorov sú dostupné z prirodzeného hrania. |
| Zákazky | Odmena sa oplatí oproti alternatívnemu predaju, ale nevytvára nekonečný exploit. |
| Recepty | Spracovanie má zmysel v hodnote, čase a využití výstupu. |
| Energia | Rozšírenie výroby vyžaduje plánovanie, ale nevytvára skrytý soft-lock. |
| Stroje | Výrobný pomer ťažby, spracovania a montáže je čitateľný a rozšíriteľný. |
| Údržba | Opravy sú predvídateľné a nezoberú hráčovi všetku prevádzkovú hotovosť. |
| Sektory | Cena a cesta k sektoru zodpovedá hodnote zdrojov, ktoré odomkne. |
| Čas | Ťažšia fáza prináša nové rozhodnutia, nie iba väčšie počty surovín. |

**Cieľový pocit:** hráč má mať stále jasný ďalší krok, aspoň jednu rozumnú cestu k potrebným zdrojom a priestor na chybu. Nemá byť nútený opakovať tú istú najľahšiu zákazku alebo ručne ťažiť neprimerané množstvo materiálu.

## 6. Testovacia stratégia — úmyselne obmedzená

**Počas vývoja**
- Použiť existujúce CI a testy; nerozširovať ich bez konkrétneho rizika.
- Pri čisto obsahových, textových a vizuálnych úpravách nepridávať automatické testy.
- Pri zmene kritickej logiky pridať najviac potrebné cielené overenie alebo využiť existujúci test.
- Po každom ucelenom hernom update skontrolovať CI a Pages; pri nehernej dokumentačnej zmene stačí CI podľa potreby.
- Nevykonávať opakované dlhé soak testy ani kompletný campaign replay po každej zmene.

**Na konci**
- Jedna plánovaná testovacia fáza s pripravenými pozíciami začiatok/stred/finále.
- Kompletná regresia, ekonomika, uloženie/migrácia, logistika, výkon, mobil/tablet a co-op.
- Zaznamenať iba skutočné chyby a opraviť ich pred release.

## 7. Technická mapa

- `Core/state.js` — stav, uloženie, načítanie a migrácie.
- `Core/simulation.js` — herné pravidlá, ekonomika, stavanie, výskum a co-op akcie.
- `Core/logistics.js` — pásy, presun surovín, vstupy/výstupy strojov.
- `Data/items.js`, `buildings.js`, `research.js`, `orders.js`, `planets.js`, `quests.js` — herné dáta a balanc.
- `Ui/` — menu, ovládanie, inventár, manažment a sprievodca.
- `Coop/` — kooperácia a komunikácia.
- `tests/` — existujúce automatické testy; nerozširovať ich samoúčelne.
- `.github/workflows/ci.yml` — automatická kontrola, syntax a build.

## 8. Pracovný postup

1. Načítať aktuálny stav `main` a posledné CI/Pages.
2. Vybrať najbližší nedokončený herný cieľ z P0.
3. Navrhnúť a implementovať ucelenú zmenu, ktorá zlepšuje hranie.
4. Použiť primerané overenie; nepridávať test iba preto, že sa zmenil súbor.
5. Aktualizovať tento plán po tematickom bloku, commitnúť zmenu a overiť nasadenie.
6. Používateľovi povedať, čo sa reálne zmenilo a čo zostáva neoverené. Nikdy netvrdiť, že prebehlo fyzické hranie, ak sa nevykonalo.

## 9. Podmienky dokončenia AETHEL-4

Základná hra je pripravená na vydanie, keď:
- nový hráč dokončí kampaň bez soft-locku a bez externého vysvetľovania,
- všetkých päť biómov je plnohodnotných a má vlastnú hernú identitu a dôvod na prieskum,
- grafika má jednotný art direction a vydávaný obsah neobsahuje dočasné placeholdery,
- kľúčové postavy, kolonisti, stroje, drony, počasie a udalosti majú potrebné animácie,
- zvukové efekty, ambient a hudba podporujú atmosféru a majú ovládanie hlasitosti,
- grafika a animácie sú plynulé a čitateľné na cieľových telefónoch/tabletoch,
- ruiny a expedície tvoria funkčnú progresnú slučku,
- kolonisti, profesie a osada majú viditeľný a užitočný vplyv na hru,
- deň/noc a počasie fungujú férovo a zrozumiteľne,
- drony a blueprinty zmysluplne znižujú repetitívnu prácu,
- stabilný co-op je overený na dvoch zariadeniach,
- ekonomika umožňuje prirodzený postup bez nadmerného grindovania,
- všetky povinné výrobné reťazce a sektory majú jasný účel,
- finále je zrozumiteľné a uspokojivé,
- uloženie/načítanie zachová postup,
- mobilné ovládanie a výkon sú fyzicky overené,
- záverečná testovacia fáza a release kontrola sú úspešné.

## 10. Zmena rozsahu vydania — rozšírená vízia (9. 12. 2026)\n\n- [x] Na základe rozhodnutia používateľa sa päť plnohodnotných biómov, kolonisti/profesie/živá osada, ruiny/expedície, deň/noc/počasie, drony a blueprinty presúvajú z post-launch zoznamu do povinného rozsahu pred vydaním.\n- [x] Stabilný co-op je tiež povinný pre release; online rozšírenia nad jeho rámec a druhá planéta KALT-7 zostávajú po vydaní.\n- [x] P0 dostalo samostatnú závislostnú postupnosť pre tieto systémy. P1 stabilizácia a finálne testy sa začnú až po dokončení obsahu, nie namiesto neho.\n- [ ] Konkrétne návrhy piatich biómov, kolonistických profesií a prepojení expedícií s továrňou treba ešte navrhnúť a implementovať; toto je zmena záväzného rozsahu, nie tvrdenie, že systémy už existujú.\n\n## 11. Oprava zásobovania jadrového reaktora (9. 12. 2026)

- [x] Odhalený nedokončený herný tok: validácia vstupu reaktora už povoľovala uránový článok a kryštálový kondenzátor, ale chýbalo ich doručenie do reaktora cez výrobnú logistiku; zároveň hráč nemal interakčný cieľ ani transfer panel na ručné vloženie.
- [x] Dopĺňanie cez pásy: `deliverItemToTarget` teraz prijíma iba `uranium_cell` a `crystal_capacitor`, s celkovou kapacitou vstupu 12 kusov.
- [x] Ručné zásobovanie: reaktor sa dá otvoriť akčným tlačidlom, panel ukazuje stav článkov/kondenzátora a povoľuje vložiť iba tieto dva materiály. Hostiteľská validácia kontroluje vzdialenosť, identitu budovy, typ materiálu a kapacitu; podporený je aj co-op transfer.
- [x] Pridaný cielený test interakcie, ručného zásobovania, odmietnutia nesprávneho materiálu a logistického doručenia.
- [x] CI run `48389067446` na commite `daec2d1f` úspešný (vrátane testu ručného zásobovania a logistického doručenia).
- [ ] Praktické hranie na tablete a úplné fyzické prejdenie pásovej linky až do reaktora zostáva neoverené.

## 12. Spresnenie pokynov k finále reaktora (9. 12. 2026)

- [x] Briefing kapitoly 7 teraz priamo vysvetľuje otvorenie zásobovania cez AKCIA (E) pri reaktore a alternatívne zásobovanie pásmi.
- [x] Sprievodca opakuje ovládanie, opakovateľné použitie kondenzátora a spotrebu jedného uránového článku za 30 sekúnd.
- [ ] Overiť text a zásobovací panel pri reálnom hraní celej kapitoly 7 na tablete.

## 13. Prvý vizuálny základ piatich biómov (9. 12. 2026)

- [x] AETHEL-4 má v dátach explicitne pomenovaných päť biómov a každá zóna je priradená k biome ID; južný priemyselný sektor rozširuje centrálnu planinu, aby sa päť biómov neplietlo so šiestimi odomykateľnými sektormi.
- [x] Renderer používa pre jednotlivé biómy odlišné povrchové farby a ľahké deterministické motívy (vrstvy, duny, kryštály, močaristé škvrny a lávové praskliny). Kreslia sa iba viditeľné odomknuté dlaždice, bez náhodnosti pri každom frame.
- [ ] Toto je vizuálny základ. Plnohodnotné biómy ešte potrebujú vlastné objekty, prekážky, počasie/efekty, herné pravidlá a prieskumné odmeny.
- [ ] Výkon a čitateľnosť nových povrchov a environmentálnych objektov na tablete treba overiť fyzicky.

## 14. Posledný overený stav

- CI run `48389916625` pre commit `fea0e6cd` úspešný: testy, syntax a build prešli po oprave zásobovania reaktora a pridaní vizuálneho základu biómov.
- CI run `48389067446` pre commit `daec2d1f` úspešný: cielený test ručného a logistického zásobovania reaktora prešiel.
- Pages deployment run `48389915991` pre commit `fea0e6cd` bol pri poslednej kontrole vo fáze nasadzovania; finálny úspech ešte nepotvrdený.
- Predchádzajúca diagnostika logistiky: CI run `48369454995` a Pages run `48369454150` úspešne dokončili.
- Sektorové briefingy majú cielený test, ktorý overuje vysvetlenie surovinovej úlohy všetkých piatich sektorov.
- Fyzické hranie na telefóne/tablete a co-op na dvoch zariadeniach: nevykonané.



## 15. Environmentálne detaily biómov (9. 12. 2026)

- [x] Renderer doplnený o drobné charakteristické objekty podľa motívu biómu: pieskové vyvýšeniny v Medených dunách, kryštálové výrastky v Kremíkových výšinách, močaristé jazierka a trstina v Uhoľnej panve, kovové trosky na Planine železnej hrdze a žeravé pukliny vo Vulkanickej rokline.
- [x] Objekty sa generujú deterministicky z koordinátov dlaždíc, iba na odomknutom a práve viditeľnom teréne; nevytvárajú náhodné zmeny medzi snímkami ani nové uložené dáta.
- [x] Zachovaná herná mriežka, mierka a kontrast budov; detaily sú dekoratívne a neblokujú pohyb ani stavanie.
- [ ] Toto je environmentálna vizuálna vrstva, nie hotový biome gameplay. Ďalší krok: skutočné interaktívne terénne prvky/prekážky a jedinečné prieskumné nálezy s hernými dôsledkami.
- [ ] Overiť čitateľnosť a výkon na fyzickom tablete; automatické CI to nepotvrdzuje.

## 16. Posledné nasadenie a stav plánu

- [x] CI run `48390134465` a Pages deployment `48390133385` pre commit `314c2bce` úspešne dokončené.
- [x] Opravené doslovné escape sekvencie nových riadkov v pôvodnej kapitole 10; kapitola je teraz normálne formátovaný Markdown.
- [ ] Aktuálny environmentálny renderer update ešte čaká na CI a Pages kontrolu.


## 17. Prvé ruiny a objavovanie AETHEL-4 (9. 12. 2026)

- [x] Pridaných päť ruín, po jednej v každom bióme: Archív prvej kolónie, Medený komunikačný uzol, Kryštálové laboratórium, Opustená čerpacia stanica a Vulkanický dátový trezor. Každá má vlastný príbehový záznam a jednorazovú kreditovú odmenu (spolu 500 CR), rozdelenú podľa náročnosti a hodnoty biómu, aby ruiny nenarušili ekonomiku kampane.
- [x] Ruiny sa zobrazujú na mape až po odomknutí príslušného sektora; neobjavené miesto má vlastný kontrastný marker.
- [x] Hráč musí prísť do blízkosti ruiny a použiť AKCIA. Objav sa zaznamená, zobrazí krátky príbehový záznam a pripíše jednorazovú odmenu.
- [x] Každá ruina teraz obsahuje aj tematický jednorazový materiálový nález (železné pláty, medené drôty, kremíkové bloky, palivo alebo energetické jadro). Nález sa bezpečne pripíše do HUB skladu, takže sa nestratí ani pri plnom batohu; materiál sa ukladá spolu s objavením a opakovaná interakcia odmenu neudelí.
- [x] Kontextová akcia pri ruine zobrazuje „PRESKÚMAŤ (E)“. Po objavení zostáva lokalita na mape ako obnovené miesto s odlišným tyrkysovým vizuálom namiesto toho, aby marker zmizol.
- [x] Objavené ruiny sa ukladajú do save dát; staršie uložené hry dostanú nové lokality ako neobjavené.
- [x] Co-op klient nevykonáva odmenu lokálne; objavovanie zatiaľ vykonáva hostiteľ a stav sa následne synchronizuje. Plnohodnotná hostiteľská validácia samostatnej akcie objavenia zostáva otvorená.
- [x] Pridané cielené testy: jednorazová odmena, odmietnutie vzdialeného objavenia a zamknutého sektora.
- [ ] Ďalšia fáza ruín: vizuálne unikátne modely/animácie, zvuk objavu a interaktívne voľby s vetvenými následkami; aktuálna implementácia už dáva jednorazové kredity aj materiálové nálezy, ale ešte nemá vetvenie rozhodnutí ani výskumné odomykanie.
- [ ] Doplniť ruiny do kampane a tutoriálu tak, aby prvý objav bol prirodzenou súčasťou prieskumu.

## 18. Rozšírenie odmien a vizuálnej spätnej väzby ruín (9. 12. 2026)

- [x] Každá z piatich lokalít má vlastný materiálový cache nález, ktorý dopĺňa kreditovú odmenu a tematicky podporuje výrobu v danom bióme.
- [x] Nálezy sa ukladajú priamo do HUB skladu; plný inventár hráča neblokuje ani nestráca odmenu.
- [x] Kontextová akcia označuje blízku ruinu ako PRESKÚMAŤ a objavené lokality zostávajú vizuálne zachované na mape.
- [x] Cielený test overuje jednorazovosť materiálového nálezu spolu s kreditovou odmenou.
- [x] Ruina teraz otvára prieskumnú konzolu s dvoma jednorazovými voľbami: obnova zásob (pôvodné kredity + tematický materiál do HUB-u) alebo vedecký sken (o 50 % vyššia kreditová odmena bez materiálu + 1 archívny dátový záznam).
- [x] Archívne dáta sa ukladajú v stave výskumu, migrujú v existujúcich save súboroch a zobrazujú sa vo výskumnej konzole ako postup 0–5.
- [x] Cielené testy pokrývajú vedeckú voľbu, vyššiu odmenu, uloženie dát, jednorazovosť a odmietnutie neplatnej voľby.
- [ ] Archívne dáta zatiaľ slúžia ako zbierateľský prieskumný postup; neskoršie prepojenie na samostatnú archeologickú technológiu/expedície a hostiteľskú validáciu co-op akcie zostáva otvorené.


## 19. Rozhodnutia pri ruinách a vedecký prieskum (9. 12. 2026)

- [x] Interakcia s ruinou otvára samostatnú konzolu s príbehovým záznamom a voľbou medzi obnovou zásob a vedeckým skenom.
- [x] Obnova zachováva pôvodnú kreditovú odmenu a tematický materiálový nález v HUB-e; vedecký sken vymieňa materiál za 50 % vyššiu kreditovú odmenu a jeden archívny dátový záznam.
- [x] Zvolená vetva sa zapisuje do záznamu ruiny, preto lokalitu nemožno opätovne využiť na druhú odmenu.
- [x] Počet archívnych dát sa ukladá v stave výskumu, migruje do existujúcich uložených hier a zobrazuje v konzole výskumu.
- [x] Co-op klient má voľby zablokované; hostiteľská validácia samostatnej požiadavky objavenia zatiaľ nie je implementovaná a nesmie sa považovať za hotovú.
- [x] Archívne dáta sú teraz podmienkou výskumu Termálna ochrana: hráč musí zvoliť vedecký sken aspoň na troch z piatich lokalít a dokončiť Prieskumný radar.
- [x] Vulkanická roklina má prvý skutočný terénny efekt: bez termálnej ochrany sa hráč na jej povrchu pohybuje o 28 % pomalšie; efekt platí aj na prekrývajúcej sa hranici sektorov.
- [x] Termálna ochrana (10 titánových ingotov + 1 kryštálové jadro) odstráni spomalenie; výskumná požiadavka je kontrolovaná aj pri autoritatívnom spracovaní požiadavky hostiteľom.
- [x] Vizuálna vrstva zobrazuje na nechránenej vulkanickej pôde tepelné vlny; po výskume zmiznú.
- [x] Cielené testy pokrývajú požiadavku troch dát, účinok ochrany, bežný terén aj prekrývajúcu sa hranicu zón.
- [ ] Samostatné expedície a hostiteľská validácia objavovania ruín zostávajú otvorené.
- [x] CI run `48396773912` pre kódový commit `d4f3c575` úspešný (testy a kontrola syntaxe prešli).
- [ ] Pages deployment pre aktuálny plan commit `911a533e` je v poradí; úspešné nasadenie tejto vetvy zatiaľ nepotvrdené.


## 20. Archívny výskum a vulkanický terén (9. 12. 2026)

- [x] Nový výskum Termálna ochrana nadväzuje na Prieskumný radar a vyžaduje tri archívne dáta, 10 titánových ingotov a 1 kryštálové jadro.
- [x] Nechránený hráč sa vo vulkanickej rokline pohybuje na 72 % bežnej rýchlosti. Termálna ochrana odstráni penalizáciu.
- [x] Vulkanické dlaždice bez ochrany dostali jemný tepelný vizuálny efekt, ktorý sa po výskume vypne.
- [x] Kontrola dát je súčasťou lokálneho výskumu aj autoritatívneho hostiteľského spracovania požiadavky v co-ope.
- [x] Cielené testy pokrývajú dátovú podmienku, účinok ochrany a prekrytie hraníc zón.
- [ ] Rozšíriť rovnaký princíp na ďalšie biómy a skutočné expedície; overiť celý kooperatívny tok objavovania ruín.
- [ ] CI a Pages pre tento blok čakajú na dokončenie workflow.

## 22. Uhoľná panva – rašeliniská a ochrana expedícií (december 2026)

- **Nový herný efekt biómu:** v odomknutej Uhoľnej panve sa na deterministicky vybraných dlaždiciach generujú mäkké rašeliniská. Pohyb hráča je na nich spomalený na 82 %; pevný terén v tom istom sektore zostáva bez postihu.
- **Vizuál a mechanika používajú rovnaký výpočet dlaždíc**, takže hráč vidí, ktoré miesta sú zradné. Efekt je lokálny, nemení umiestňovanie stavieb ani priechodnosť a nevzťahuje sa na ostatné biómy.
- **Cielené testy:** rašelinisková dlaždica, dve susedné pevné dlaždice a uloženie/načítanie aktívnej expedície vrátane zostávajúceho času a počtu dokončených behov.
- Predchádzajúce Pages workflow pre plán 1b2548e7 (run 48399472184) bolo dodatočne potvrdené ako úspešné. Nové zmeny sú commitnuté v kóde: 991fee7 (pohybový efekt), 8360a61 (vykreslenie), 6aed47a (prvý testovací commit), e8ce37c (opravené testovacie súradnice) a bd38bf4 (test perzistencie expedície).
- CI pre renderer commit 8360a61 (run 48400552882) úspešné. CI pre testovací commit e8ce37c (run 48400591279) aj finálny kódový commit bd38bf4 (run 48400634595) úspešné. Pages workflow pre commit bd38bf4 (run 48400632460) bol nahradený novším deployom po aktualizácii plánu; Pages workflow pre aktuálny plan commit 3dd695d3 (run 48400700348) je pri zápise ešte v stave pending/queued.
- **Veľká testovacia kampaň zostáva odložená**, kým nebudú dokončené všetky biómy a ich mechaniky. Dovtedy sa pridávajú iba cielené testy nových funkcií.
- Ďalšie kroky: doplniť unikátny gameplay charakter zostávajúcich biómov (najmä medené duny a kremíkové výšiny), následne rozšíriť expedície o ďalšie samostatné misie a pokračovať vo vizuálnych/animovaných vrstvách. Co-op obmedzenia expedícií a ruín zostávajú nezmenené.

### 23. Gameplay identita ďalších troch biómov (9. 12. 2026)
- [x] Planina železnej hrdze: deterministické spevnené servisné pásy poskytujú pohybový bonus 8 %; vizuálne ich označujú dvojité kovové ryhy.
- [x] Medené duny: exponované pieskové koridory spomaľujú pohyb o 10 %; renderer zobrazuje na rovnakých dlaždiciach veterné prúdy.
- [x] Kremíkové výšiny: kryštálové rezonančné platne poskytujú pohybový bonus 12 %; jemné kruhové žiarenie zodpovedá presne hernému vzoru.
- [x] Všetky tri efekty používajú deterministické celočíselné vzory a aktivujú sa iba v odomknutej zóne daného biómu. Vulkanická roklina si zachováva termálny postih a Uhoľná panva rašeliniská.
- [x] Pridaný jeden cielený test pokrývajúci pozitívny aj neutrálny príklad pre každý nový bióm. Veľká regresná fáza je stále odložená do dokončenia všetkých piatich biómov.
- [ ] Zostáva obsahovo doplniť jedinečnú hernú identitu Vulkanickej rokliny a Uhoľnej panvy nad rámec terénnych modifikátorov, vrátane strategických zdrojov a prieskumných rozhodnutí; následne dokončiť ich finálnu grafiku/animácie/zvuk.

- [x] CI pre biome mechaniky, vizuálne značky a cielený test úspešne prešiel na commitoch `19941bd`, `738d500`, `420636d` a finálnom plánovacom commite `7963603` (run `48401510275`, `48401518328`, `48401528171`, `48401535238`). GitHub Pages deployment pre finálny commit `7963603` ešte prebieha (run `48401533274`).


### 24. Špecializované ložiská Uhoľnej panvy a Vulkanickej rokliny (december 2026)
- [x] Uhoľná panva poskytuje 20 % rýchlejšiu ťažbu ropy v jej odomknutej zóne. Odmeňuje vybudovanie ťažobnej infraštruktúry priamo pri ropných poliach.
- [x] Vulkanická roklina poskytuje 15 % rýchlejšiu ťažbu titánu, kryštálu a uránu. Výhoda je viazaná na konkrétne ložisko a odomknutý sektor, nie na ľubovoľný stroj.
- [x] Bonusy sa násobia existujúcim bonusom bohatosti ložiska a výskumným bonusom ťažby; ostatné suroviny a biómy ostávajú bez zmeny.
- [x] Pridaný cielený test všetkých štyroch strategických zdrojov, neutrálneho ložiska a uzamknutého sektora.
- [x] Špeciálne ložiská sú vizuálne označené farebným kruhovým okrajom: zeleným v Uhoľnej panve a oranžovým vo Vulkanickej rokline. Označenie sa zobrazuje iba v odomknutom sektore a zodpovedá rovnakému výpočtu ako bonus ťažby.
- [ ] Zostáva finálna zvuková identita špeciálnych ložísk a animácia biómových javov; veľký test až po kompletnom dokončení piatich biómov.

- CI pre špecializované ložiská a ich cielené testy prešiel úspešne (run `48402273642`); renderer s vizuálnym označením tiež prešiel (run `48402392312`). Finálne workflow pre aktuálny plan commit `f1376059` sú v čase zápisu ešte rozbehnuté (checks `48402417498`, Pages `48402415914`). Predchádzajúce nasadenie Pages pre commit `6a9d8ecc` bolo úspešné (run `48401625188`).


### 25. Strategické environmentálne javy Uhoľnej panvy a Vulkanickej rokliny (9. 12. 2026)
- [x] V Uhoľnej panve sa v okolí ropného ložiska zobrazujú tmavé ropné priesaky s jemným svetlým okrajom. Vizuálne prepájajú miestny terén s bonusom ťažby ropy.
- [x] Vo Vulkanickej rokline sa pri ložiskách titánu, kryštálu a uránu zobrazujú termálne prieduchy so žeravým jadrom a krátkymi výdychovými ryhami.
- [x] Efekty sa kreslia iba na odomknutom teréne, sú deterministické, statické a používajú existujúci tile renderer; nepridávajú particle slučky ani nové uložené dáta.
- [x] Zmeny sú commitnuté v Render/renderer.js (commit e824b098755fc6e9ba2a11681aa93fbd845b32fa).
- [ ] CI a Pages pre tento commit čakajú na potvrdenie; fyzická čitateľnosť na tablete zostáva neoverená.
- [ ] Biómy ako celok ešte nie sú dokončené: zostáva širší obsah, finálne animácie a zvuková identita; veľký test sa odkladá až po dokončení všetkých piatich.


### 26. Ekonomická identita všetkých piatich biómov (9. 12. 2026)
- [x] Planina železnej hrdze: ložiská železnej rudy poskytujú +10 % výkonu ťažby.
- [x] Medené duny: ložiská medenej rudy poskytujú +15 % výkonu ťažby.
- [x] Kremíkové výšiny: ložiská kremíkovej rudy poskytujú +15 % výkonu ťažby.
- [x] Uhoľná panva zachováva +20 % ťažby ropy; Vulkanická roklina +15 % ťažby titánu, kryštálu a uránu.
- [x] Bonusy sú viazané na správny typ suroviny a odomknutý sektor. Násobia sa s existujúcim bonusom bohatosti ložiska a výskumným bonusom ťažby.
- [x] Cielený test pokrýva podpisovú surovinu všetkých piatich biómov, nesprávny typ suroviny a uzamknutý sektor.
- [x] Kruhové značky bonusových ložísk majú odlišnú farbu podľa biómu (hrdzavá, piesková, azúrová, zelená, oranžová).
- [ ] CI a Pages pre tento blok čakajú na potvrdenie; treba ďalej dopracovať environmentálne udalosti, animácie a zvuk, takže päť biómov ešte nemožno označiť za dokončené.
- [ ] Veľký test hry zostáva odložený do dokončenia všetkých piatich biómov.
- Commity: mechanika 263b12d, cielený test e401ffe, vizuálne farby eb0291d.


### 27. Povrchové signály strategických ložísk v prvých troch biómoch (9. 12. 2026)
- [x] Planina železnej hrdze: pri ložiskách železnej rudy sa zobrazujú vrstvené kovové žily a spevnené ryhy v hrdzavých tónoch.
- [x] Medené duny: medené polia majú pieskový minerálny prstenec a zvlnenú medenú žilu.
- [x] Kremíkové výšiny: pri kremíkovej rude sa vykresľuje azúrový kryštálový obrys.
- [x] Všetky značky sú deterministické, obmedzené na odomknuté dlaždice do vzdialenosti jedného políčka od príslušného ložiska a používajú existujúci renderer bez animovaných častíc.
- [ ] Overiť čitateľnosť týchto detailov na tablete; finálne animácie a zvukové vrstvy biómov ešte nie sú hotové.
- [ ] Päť biómov preto ešte nie je možné vyhlásiť za dokončené. Veľký test zostáva odložený do ich kompletného dokončenia.
- Renderer commit: `7d76d630fc75e93d3ae7100438df45cfcc88cd94`.

- [x] Optimalizácia tabletu: dosah strategických ložísk sa predpočíta raz na vykresľovací rámec do množín dlaždíc; vykreslenie už pri každej dlaždici opakovane neprehľadáva celý zoznam ložísk. Rovnaký index používajú nové tri vizuály aj existujúce ropné a vulkanické efekty.
- Optimalizačný commit: `67834d116b0bd2f101bd6af3f13c448da4b759be`.


### 28. Pokrytie vedeckého prieskumu ruín vo všetkých biómoch (9. 12. 2026)
- [x] Rozšírený cielený test tak, aby vedecký sken overil každú z piatich ruín na AETHEL-4: odomknutý sektor, správnu odmenu +50 % kreditov, presne jedno archeologické dáta a žiadne odovzdanie materiálovej koristi.
- [x] Test zároveň overuje, že už preskúmanú ruinu nemožno znovu použiť na inú voľbu a získať druhú odmenu.
- [x] Ide o cielenú regresnú ochranu prieskumného obsahu, nie o veľký test hry; ten zostáva odložený do dokončenia všetkých piatich biómov.
- [ ] Zostáva doplniť bohatšie biómové udalosti/voľby a finálnu prezentáciu objavov, animácie a zvuk.
- Test commit: `3759a2ee2b1c15e1becc640cc3093b9860151f84`.

- [x] Druhý cielený test pokrýva aj materiálovú obnovu vo všetkých piatich ruinách: presné množstvo ich lokálnej koristi, základnú kreditovú odmenu a jednorazovosť rozhodnutia oproti vedeckému skenu.
- Recovery test commit: `467c7e4a5f7e10f037891383d9e7969aa5a7d55e`.


### 29. Biómovo rozlíšenie obnovených ruín (9. 12. 2026)
- [x] Obnovené ruiny už nepoužívajú jeden univerzálny tyrkysový symbol: ich značka preberá farebnú identitu príslušného biómu (hrdzavá, medená, azúrová, zelenošedá alebo vulkanická).
- [x] Výsledok rozhodnutia je čitateľný priamo na mape: S označuje vedecký sken a R materiálovú obnovu. Hráč tak aj po odchode z lokality rozozná, ako ruinu vyriešil.
- [x] Paleta je definovaná raz na úrovni modulu, nie vytváraná pri každej vykreslenej ruine; zmena nepridáva animované slučky ani nové výpočty pre jednotlivé dlaždice.
- [x] Predchádzajúce cielené testy pre vedecký sken aj materiálovú obnovu všetkých piatich ruín prešli úspešne (checks 48408106283, 48408140285, 48408150634).
- [ ] Kontroly renderer zmien a GitHub Pages pre commity f31e9d506fc0 a 520299219411 sú pri zápise ešte v poradí/rozbehnuté; nasadenie zatiaľ nepotvrdzovať.
- [ ] Vizuál treba ešte overiť na reálnom tablete. Päť biómov ešte nie je dokončených: zostávajú bohatšie udalosti, animácie, zvukové vrstvy a ďalšie finálne vizuály.
- [ ] Kontrola zdrojov projektu zatiaľ nenašla implementovaný audio systém ani zvukové súbory (iba jeden obrazový asset v public/assets/aistudio/). Zvuk preto zostáva otvorenou úlohou pred vydaním, nie hotovou funkciou.
- Veľký test hry zostáva odložený do dokončenia všetkých piatich biómov.
- Commity: f31e9d506fc090e05c040896babf307f366048e8 (značky podľa biómu a voľby), 5202992194112b5fa0ac3781adc257d5326743f1 (optimalizácia palety).


### 30. Terénne dominanty planiny a medených dún (9. 12. 2026)
- [x] Planina železnej hrdze dostala samostatné železité skalné výstupky s viditeľnou vrstvenou ryhou; nejde už o generický hranatý objekt z fallback vetvy.
- [x] Medené duny dostali vetrom ohladené skalné hrebene s druhou kontúrou, odlišné od jednoduchého pieskového oválu.
- [x] Opravená podmienka vykresľovania termálnych prieduchov: všetky tri typy vulkanických ložísk sú teraz správne obmedzené na odomknutý vulkanický bióm. Predtým sa časť kontroly kvôli priorite operátorov mohla vykresliť aj mimo vulkanickej zóny.
- [x] Vzory sú deterministické a používajú existujúce riedke dekorácie dlaždíc; nepridávajú particle slučky ani časové animácie, takže zostávajú vhodné pre tablet.
- [ ] Kremíkové výšiny majú už kryštálové motívy, ale potrebujú ďalšie výrazné terénne dominanty a hernú udalosť; všetkých päť biómov ešte nie je hotových.
- [ ] Po commite rendereru treba potvrdiť CI a Pages. Veľký test zostáva odložený až po dokončení všetkých piatich biómov.
- Commit rendereru: 9e11160fe697096992dde24c5071d1e61ce5edca.

- [x] Doplnené aj kremíkové výšiny: namiesto osamelého kryštálu sa na riedkych dekoratívnych dlaždiciach kreslí trojica kryštálových ihiel s odlišnou výškou, čím vzniká čitateľnejšia silueta vysokohorského kryštalického poľa.
- Kryštálový vizuálny commit: f747584427617bba12bd1b201af1375dbe0f7d6d.


### 31. Ľahké animácie kryštálových polí a vulkanických prieduchov (9. 12. 2026)
- [x] Kryštálové kruhy v Kremíkových výšinách jemne pulzujú; fáza sa odvodzuje zo súradníc dlaždice, takže susedné ložiská nepulzujú synchronizovane.
- [x] Termálne prieduchy vo Vulkanickej rokline dostali pomalú zmenu intenzity žiary, ktorá zvýrazňuje horúce strategické ložiská.
- [x] Čas animácie sa načíta iba raz na vykresľovací rámec a zdieľa sa aj s animáciou inžiniera. Nepribudli žiadne particle objekty, intervaly ani samostatné slučky.
- [ ] Animácie treba vizuálne skontrolovať na tablete pri rôznych veľkostiach viewportu; zatiaľ ide o implementáciu, nie potvrdený používateľský test.
- [ ] Ostatné biómy potrebujú ďalšie charakteristické animácie a udalosti; päť biómov ešte nie je dokončených. Audio systém stále chýba.
- Commity: 85971c096887ee1fc18927371a3c8751e87676b0 (kryštálový pulz), 3ff608811c9fa9b02fa81fe19250b384b69be28c (vulkanická žiara).


## 32. Viditeľnosť bonusov ťažby v rozhraní
- Manažment výroby teraz počíta zobrazenú rýchlosť ťažby minerov s rovnakým biome multiplikátorom ako simulácia, vrátane kombinácie s bohatým ložiskom. Predtým panel podhodnocoval výkon minerov v špecifických biómoch.
- Detail vybraného minera v inventárnom/kontextovom paneli zobrazuje samostatný riadok „Bonus biómu“ s percentom, iba ak má konkrétne ložisko platný bonus.
- Výpočet používa spoločnú funkciu `getBiomeMiningMultiplier`, takže UI sa nerozchádza s pravidlami simulácie; bežné ložiská neukazujú zavádzajúci bonus.
- Zmeny UI sú implementované, čaká sa na automatické CI/Pages overenie. Veľký test celej hry sa odkladá do dokončenia všetkých piatich biómov.

- Doplnila sa aj ľahká animácia vetra v medených dunách: pieskové ryhy sa pomaly posúvajú a menia intenzitu podľa zdieľaného času rámca a súradníc dlaždice. Zachováva sa deterministické rozmiestnenie efektov, bez particle systému a bez ďalších timerov. Commit: cce71d9082d60b9c2a3bf0ef1703dce92f98d7ab.

- CI výsledok tejto časti: kontrola kódu pre UI commity 716eb9ae9e8daa70cd95b3f9ff8598828d516d1e a 953dbfbf7b37fea34aec7085f22aad678d17589e prešla úspešne. Ich Pages behy boli zrušené novším nasadením. Kontrola kódu a Pages pre animáciu dún a poslednú aktualizáciu plánu (cce71d90…, 29103d42…) sú pri poslednej kontrole ešte vo fronte; úspešné nasadenie sa potvrdí až po ich dokončení.


## 33. Animácie železnej planiny a uhoľnej panvy
- [x] Železné servisné pásy a žilové ryhy v Planine železnej hrdze dostali jemný kovový záblesk. Intenzita sa mení plynulo podľa zdieľaného času rámca a súradníc dlaždice.
- [x] Ropné priesaky v Uhoľnej panve majú pomalý pulz a menšiu meniacu sa vnútornú vlnku, čím sa odlišujú od statických dekorácií a lepšie označujú strategické ropné polia.
- [x] Oba efekty používajú existujúce riedke dlaždicové vzory, bez časticových objektov, intervalov alebo nových render slučiek. Sú určené aj pre tabletový výkon.
- Commit: 8c35119e8be2569ebcee669949f91e7de9ae05e3. CI/Pages čakajú na potvrdenie.

## 34. Overenie predchádzajúceho nasadenia
- [x] Factory Tycoon checks a GitHub Pages deployment pre commit 5080c66b1a85ecc96bafc32a7784ca5e05e03d1c (aktualizácia plánu po UI a dune animáciách) skončili úspešne.
- [x] Kódové kontroly pre 29103d429c7475b6845d2bae77c90bb6a1127445 tiež skončili úspešne; Pages beh bol nahradený novším deploymentom, ktorý následne úspešne dokončil 5080c66….
- [ ] Nové animácie železnej planiny a ropných priesakov ešte čakajú na CI a Pages.

- [x] Dodato zosúladenie manažmentu s výskumným bonusom ťažby: zobrazovaná rýchlosť minera teraz násobí aj `miningMult` z výskumu, rovnako ako simulácia. Predchádzajúca úprava započítala bióm a bohaté ložisko, ale vynechávala výskumné vylepšenie. Commit: 4b7d073c7b61d7d3408739247258f32971fdf689.


## 35. Zrozumiteľnejšie rozhodnutia pri prieskume ruín
- [x] Okno ruiny teraz vždy uvádza konkrétny bióm a názov lokality, aby hráč vedel zasadiť nález do prostredia AETHEL-4.
- [x] Obe voľby jasne porovnávajú výsledok: materiálová obnova pridá miestnu korisť do HUB-u a základné kredity; vedecký sken pridá archívne dáta a o 50 % vyššiu kreditovú odmenu, ale neposkytne materiál.
- [x] Rozhranie výslovne upozorňuje, že rozhodnutie je trvalé a ruinu nemožno preskúmať druhýkrát. V kooperácii je vysvetlené, že potvrdenie musí vykonať hostiteľ.
- [x] Existujúce cielené testy už pokrývajú obe voľby, jednorazovosť a všetkých päť ruín; táto úprava mení prezentáciu, nie ekonomické pravidlá.
- Commit UI: 57bb702d7f2d7bc46a5a250f9d1ab58b79703fed.
- [x] Predchádzajúci blok: CI pre animácie železnej planiny (8c35119e), aktualizáciu plánu (bbcd4d28) a manažmentový výpočet ťažby (4b7d073c, a2201ae5) skončili úspešne. GitHub Pages deployment pre a2201ae5 skončil úspešne; staršie Pages behy boli zrušené novším nasadením.
- [ ] Nový commit s úpravou okna ruín čaká na automatické CI a Pages. Päť biómov ešte nie je dokončených; veľký test zostáva odložený.

## 36. Ukladanie rozhodnutí pri prieskume ruín
- [x] Overil som migráciu uložených dát: normalizeState zlučuje ruiny podľa ID a zachováva ich discovered aj choice hodnoty, pričom dopĺňa nové ruiny zo základnej definície.
- [x] Pridal som cielený regresný test pre vedecký sken kremíkovej ruiny: po uložení a načítaní zostane lokalita objavená, voľba survey zachovaná, kreditová odmena aj archeologické dáta sa nemenia a ruinu nemožno znovu obnoviť.
- [x] Test používa izolované localStorage a uprace testovací slot aj pri chybe.
- [ ] Čaká sa na CI; veľký test celej hry sa naďalej odkladá do dokončenia všetkých piatich biómov.

### Stav po bloku 36
- [x] Factory Tycoon checks pre úpravu okna ruín (commit 9382b4c6ff56976b6071aa799ab48d6c1908fa02) skončili úspešne.
- [x] GitHub Pages deployment pre commit 9382b4c6 skončil úspešne; starší Pages beh pre 57bb702d bol zrušený novším nasadením.
- [x] Nový regresný test ukladania ruín je commitnutý v 273bd2f839eeddeb91f345fe14cd06982e1082d9; jeho CI aj Pages sú pri poslednej kontrole vo fronte.
- [x] Aktualizácia tohto plánu je commitnutá v 87910aa43ddc6a96cf38838f14e69bbf6482b18a; Pages beh je vo fronte.
- [ ] Obsah AETHEL-4 stále potrebuje ďalšie biome-specific udalosti a herné interakcie; samotné definície piatich biómov, ich pasívne bonusy a dekorácie ešte neznamenajú dokončený obsah.

## 37. Oprava štartu hry – export akcie hráča
- [x] Opravil som chybu pri načítaní ES modulu: Ui/controls.js importuje triggerPlayerAction, ale Core/simulation.js ho mal deklarovaný iba ako lokálnu funkciu.
- [x] Funkcia triggerPlayerAction je teraz exportovaná; jej logika sa nemenila.
- [x] Oprava je commitnutá v 589507aa1eeb10e53a8a58b5530e1e0f25a28732.
- [x] Factory Tycoon checks pre opravu exportu (589507aa) skončili úspešne.
- [x] GitHub Pages deployment pre následný commit plánu 87d403e3 skončil úspešne a obsahuje aj opravu exportu; pôvodný Pages beh bol zrušený novším nasadením.
- [ ] Používateľské overenie načítania hry v Chrome zostáva súčasťou neskoršieho veľkého testu.


## 38. Terénny sprievodca v ruinách AETHEL-4
- [x] Okno každej ruiny teraz obsahuje krátky terénny sprievodca pre jej konkrétny bióm.
- [x] Sprievodca vysvetľuje relevantný bonus ťažby a pohybový efekt: železná hrdza (+10 % železo, +8 % servisné pásy), medené duny (+15 % meď, -10 % pieskové koridory), kremíkové výšiny (+15 % kremík, +12 % platne), uhoľná panva (+20 % ropa, -18 % rašeliniská) a vulkanická roklina (+15 % titán/kryštál/urán, -28 % pohyb bez termálnej ochrany).
- [x] Text je priamo v existujúcom okne ruiny, takže nemení ekonomiku, uložené dáta ani pravidlá jednorazového prieskumu.
- [x] Okno ruín je commitnuté v 0c60fa285ad1c65ee05ace8f5db457e6668f76cc; CI aj Pages pre následný commit c578883ecbcac65654d9e34cb6ae0be05cc09b33 skončili úspešne.
- [ ] Veľký test celej hry sa zámerne odkladá do dokončenia všetkých piatich biómov.


## 39. Presné vysvetlenie bonusov ťažiarne v biómoch
- [x] Spresnil som terénneho sprievodcu v ruinách: biome bonus nie je vyššia dávka suroviny za jeden cyklus, ale vyššia rýchlosť automatickej ťažiarne. Text teraz uvádza presné hodnoty +10 % / +15 % / +20 % podľa biómu.
- [x] V detaile každého ťažiarenského stroja sa teraz zobrazuje samostatný riadok s lokálnym biome bonusom, ak je na príslušnom ložisku aktívny.
- [x] Výpočet používa tú istú funkciu getBiomeMiningMultiplier ako simulácia a existujúci výpočet produkčnej rýchlosti; nevzniká druhý paralelný vzorec.
- [x] Zmeny UI sú commitnuté v 162477b9ddc909d675246b2860ca213cde317d35 (sprievodca) a cb00aaef523426ee64101051a87411166d592ad0 (detail ťažiarne); Factory Tycoon checks aj GitHub Pages deployment pre commit plánu 7117d9fd4e7166e88f5a198caf515860b1ad8b5e úspešne skončili (runy 48422266682 a 48422263804).
- [ ] Veľký test celej hry zostáva odložený do dokončenia všetkých piatich biómov.


## 40. Kontextová termálna ochrana v terénnom sprievodcovi
- [x] Sprievodca Vulkanickej rokliny teraz kontroluje skutočný stav výskumu Termálny oblek.
- [x] Pred odomknutím vysvetľuje presný postih pohybu -28 % a ako ho odstrániť; po odomknutí potvrdí, že termálna ochrana horúčavu neutralizuje.
- [x] Informácia tak reaguje na progres hráča a neukazuje zastarané varovanie po získaní ochrany. Nezmenil som samotné pravidlá pohybu ani výskumu.
- Commit UI: 3f98135a7fc51d7d8e1477e4cff67ab86488c67a.
- [x] Factory Tycoon checks a GitHub Pages deployment pre commit cd0264fa06bacbd1b085bf4f0bffc165857cb6ba úspešne skončili (runy 48423404234 a 48423401722).
- [ ] Päť biómov ešte nie je uzavretých ako hotový obsah; veľký test celej hry sa vykoná až po ich dokončení.


## 41. Cielené overenie termálnej ochrany vo Vulkanickej rokline
- [x] Sprievodca v okne ruiny rozlišuje stav pred/po výskume Termálny oblek (UI commit 3f98135a7fc51d7d8e1477e4cff67ab86488c67a).
- [x] Pridal som cielený test herného pravidla: v odomknutej Vulkanickej rokline je bez obleku rýchlosť pohybu 72 % a po odomknutí termálnej ochrany sa vráti na 100 %.
- [x] Test nemení ani nenahrádza veľký test hry; overuje iba priamo dotknuté pravidlo pohybu.
- Test commit: bf365d931d414a4e6c3716e3043cbfc528a1caf9.
- [ ] Čaká na CI a GitHub Pages deployment.
- [ ] Biómy zostávajú vo vývoji; veľký test až po ich dokončení.


## 42. Regresné pokrytie pohybových efektov všetkých biómov
- [x] Overil som presné deterministické súradnice terénnych efektov v piatich biómoch AETHEL-4.
- [x] Pridal som jeden cielený regresný test pre všetkých päť efektov: servisné pásy železnej hrdze (1,08×), pieskové koridory medených dún (0,90×), kryštálové platne kremíkových výšin (1,12×), rašeliniská uhoľnej panvy (0,82×) a Vulkanickú roklinu (0,72× bez ochrany; 1,00× s termálnym oblekom).
- [x] Test nemení herné pravidlá ani veľký test; iba chráni existujúce biome pohybové hodnoty pred regresiou.
- Test commit: d994325bc33637f498a04537dcb019a088a7de89.
- [x] Factory Tycoon checks a GitHub Pages deployment pre predchádzajúci commit cd0264fa06bacbd1b085bf4f0bffc165857cb6ba úspešne skončili (runy 48423404234 a 48423401722).
- [ ] Nový test čaká na automatické CI; nasledujúci Pages deployment bude obsahovať aj túto zmenu.
- [ ] Päť biómov ešte nie je dokončených ako celok. Veľký test zostáva odložený až po dokončení všetkých piatich.


## 43. Základ zvukového systému a nastavenia hlasitosti
- [x] Pridal som samostatný Web Audio manager v Core/audio.js bez externých audio súborov; prvé zvuky sú krátke syntetické potvrdenia rozhrania.
- [x] AudioContext sa vytvára až po používateľskom geste a pri nepodporovanom prehliadači alebo zablokovanom výstupe hra pokračuje bez zvuku.
- [x] Nastavenia obsahujú posuvník hlasitosti 0–100 % a samostatné stlmenie. Obe hodnoty sa ukladajú nezávisle od herného save slotu.
- [x] Ovládacie prvky sú upravené pre dotykové obrazovky.
- Implementačné commity: 36cfd748ba37dfa2d81b57605711c980eeb7c86a, c6dfde2192dfa9dc6e2db564082eba786d8dce5a, 7a86abc413ab0fa8635065187f38c6baf2cb8c2a a dbea1e65270a9a75259d976945b275aef21290ed.
- [ ] Zvuk nie je finálny: chýbajú samostatné zvuky strojov, ťažby, dopravníkov, počasia, ambient a hudba.
- [ ] Automatické CI a Pages deployment pre túto sériu zmien.
- [ ] Všetkých päť biómov ešte nie je dokončených; veľký test celej hry až po ich uzavretí.


## 44. Obnovenie zvuku po návrate do hry
- [x] Odstránil som jednorazové odomknutie audia: Chrome na tablete môže po prepnutí aplikácie alebo uspávaní stránky AudioContext pozastaviť.
- [x] Každý ďalší používateľský dotyk alebo klávesová interakcia teraz znova požiada o obnovenie pozastaveného kontextu; nevytvára nový kontext pri každom vstupe.
- [x] Zmena nemení hlasitosť, mute ani uložené nastavenia.
- Commit: 33923f1d3ff5c762318d66bb965e7b61fbe36356.
- [ ] CI a Pages sa vyhodnotia na najnovšom commite.


## 45. Herné zvukové signály
- [x] Rozšíril som syntetický audio manager o krátke odlišné motívy pre ručnú ťažbu, objavenie ruiny, postavenie budovy a dokončenie výskumu.
- [x] Zvuky sa spúšťajú iba pri zmene hernej stavovej správy s príslušným potvrdeným výsledkom; neopakujú sa v každom renderovacom snímku.
- [x] Zvukové motívy sú krátke, generované cez Web Audio a prechádzajú spoločným ovládaním hlasitosti/stlmenia.
- Commity: audio motívy ebb1f64049cb7ff6331e594b22de7501605adee8, prepojenie herných udalostí 8de481a45d0c7ca5285642294a24d046e7f7ea80.
- [ ] CI a Pages sa vyhodnotia na najnovšej aktualizácii plánu.
- [ ] Ďalšie zvukové kategórie (stroje, pásy, počasie, ambient a hudba) zostávajú súčasťou predvydanového rozsahu.


## 46. Zvuky výrobných cyklov strojov
- [x] Audio manager dostal dva krátke nízkofrekvenčné motívy: samostatný chod ťažiarne a spracovanie v taviarni, rafinérii, lise alebo jadrovom reaktore.
- [x] Prepojenie sleduje iba zmenu množstva výstupu stroja; ťažiarne používajú svoj výstupný buffer. Stav sa kontroluje v existujúcom synchronizačnom intervale 0,5 s, nie v každom renderovacom snímku.
- [x] Prvé načítanie iba založí referenčný stav, takže načítaná továreň nespustí falošný zvukový výbuch. Odstránené budovy sa vymažú zo sledovania.
- [x] Zvuky majú nízku hlasitosť a spoločný limit 0,28 s medzi motívmi, aby veľká továreň nezahltila zvuk ani tablet.
- Audio manager commit: e6c3457267e8558d780a5bc3c2f267f708e76023.
- Prepojenie výrobných udalostí commit: 152cae2326c6b33aefc630e1f53220878e0a4ecc.
- [ ] CI a GitHub Pages pre túto implementáciu sú rozbehnuté; úspešné nasadenie zatiaľ nepotvrdzovať.
- [ ] Zvukové vrstvy pásov, počasia, ambient a hudba zostávajú otvorené. Veľký test hry zostáva odložený do dokončenia všetkých piatich biómov.


## 47. Jemná zvuková odozva dopravníkov
- [x] Dopravníky dostali samostatný veľmi tichý dvojtónový mechanický signál.
- [x] Pohyb sa vyhodnocuje z postupu prvého predmetu alebo nárastu počtu predmetov na páse v existujúcom 0,5-sekundovom synchronizačnom intervale.
- [x] Globálny odstup 1,8 s medzi zvukmi pásov zabraňuje zahlteniu pri dlhých výrobných linkách; v jednom kontrolnom intervale má zvuk stroja prednosť pred zvukom pásu.
- [x] Sledovanie používa mapu podľa ID pásu a odstraňuje z nej zrušené dopravníky.
- Audio commit: 6180849659b3002c4e1f1757c5ac50926e48646e.
- Prepojenie pohybu pásov commit: 910832ce69733082572b78b901e5ed856ce81846.
- [ ] CI a Pages pre túto vrstvu a aktualizáciu plánu sa ešte vyhodnocujú.
- [ ] Zvuky počasia, ambient a hudba zostávajú otvorené; veľký test celej hry až po dokončení všetkých piatich biómov.


## 48. Planetárny cyklus dňa, noci a počasia
- [x] Nový Core/environment.js spravuje herný čas a deterministickú sekvenciu počasia (jasno, vietor, dážď, búrka); cyklus sa počíta zo simulovaného času, nie zo systémových hodín.
- [x] Denný cyklus trvá 240 herných sekúnd a plynulo mení intenzitu nočného prekrytia.
- [x] Počasie má vlastné dĺžky fáz a prechádza opakovateľnou sekvenciou; stav sa ukladá v save a staršie pozície dostanú bezpečné predvolené hodnoty.
- [x] Renderer pridáva lacné obrazovkové efekty noci, dažďa, búrky a vetra. Počet kvapiek/čiar je obmedzený podľa rozlíšenia, bez časticových objektov a bez samostatných časovačov.
- [x] Pridal som krátke, tiché zvukové signály pri prechode do vetra, dažďa alebo búrky; prehrávajú sa iba pri zmene počasia a rešpektujú globálnu hlasitosť/mute.
- [x] Cielené testy pokrývajú štart počasia, deterministický prechod, denný cyklus a neplatné časové kroky.
- Commity: prostredie f46dc79e6043384ba749ec25fb3d2ba0d3431226, save 6bf1dd1a48a1134066c367acf1806aefe1003b5b, simulácia df7372e5765b691e245df32d99bb9d4a1e448d55, renderer 16984b8d8e8800c4c04355de480788bde128fb51, test 56c39328bca72a5872edcb68913f79cc819e92fa, počasie audio 8997f9a32e806c89644268015f26378188eb0dd6, prepojenie 1ee99726da3c1894ce9254fd73e506089d109b70.
- [ ] CI a Pages pre túto vrstvu a plán sa vyhodnotia po poslednom commite.
- [ ] Ide o prvú vrstvu atmosféry: samostatné biome-špecifické poveternostné správanie a plnohodnotný ambient/hudba zostávajú otvorené. Veľký test celej hry až po dokončení všetkých piatich biómov.


## 49. Počasie ako lokálna mechanika biómov
- [x] Vietor teraz zosilňuje pohybový postih exponovaných pieskových koridorov v Medených dunách (násobiteľ 0,94 k bežnému terénnemu efektu).
- [x] Dážď a búrka rozmáčajú rašeliniská v Uhoľnej panve (násobiteľ 0,92); mimo príslušného biómu počasie nemení rýchlosť pohybu.
- [x] Existujúce efekty ostatných biómov zostávajú zachované a násobia sa s počasím iba tam, kde to dáva tematický zmysel. Termálny oblek naďalej odstraňuje základný tepelný postih vulkanickej rokliny.
- [x] Rozšíril som existujúci cielený biome test o kombinácie vietor/piesok a dážď/rašelina a o kontrolné prípady, že počasie neovplyvní železné pásy ani kremíkové platne.
- Commit mechaniky: aed9835ebeaa35230a73f62163a05246b49963e3; testy: 918dbc71724fdb21abda6b84e7dfb7d96347017a a ed72b47fba2785f72145b963eb0b0f9a911f94ce.
- [ ] CI a Pages pre posledný testovací commit a plán sa vyhodnotia po dokončení behov.
- [ ] Ďalšie biómy potrebujú vlastné aktívne udalosti a odmeny; samotné povrchové efekty, pasívne bonusy a táto prvá meteorologická interakcia ešte neuzatvárajú päťbiómový obsah. Veľký test zostáva odložený.


## 50. Ukladanie atmosféry a migrácia starších pozícií
- [x] Rozšíril som existujúce testy ukladania: čas planéty, index počasia, zostávajúca dĺžka fázy aj aktuálny stav sa po save/load obnovia bez straty.
- [x] Otestovaná je aj migrácia staršej pozície bez poľa environment; dostane čistý denný cyklus a počiatočné jasné počasie.
- [x] Test používa existujúci izolovaný MemoryStorage a nevyžaduje zmenu formátu save ani reset existujúcich slotov.
- Commit: 33a9ad4c43a67f8ed5f26ad2fe10352025d13373.
- [ ] CI a Pages sa vyhodnotia na najnovšom commite.


## 51. Oprava perzistencie planetárneho cyklu

- CI po pridaní počasia odhalilo, že `normalizeState()` vedel načítať `environment`, ale explicitný whitelist v `buildSavePayload()` ho pri ukladaní vynechával.
- Dôsledok: čas planéty a počasie sa po reload-e vracali na predvolený stav, hoci samotná migrácia starších pozícií fungovala.
- Oprava: do bezpečného save payloadu sa teraz zapisuje úplný normalizovaný environment objekt vrátane elapsed, weatherIndex, weatherRemaining a weather; staršie saves stále dostanú predvolené hodnoty.
- Zmena: commit `26de2a39888f669ee446478f8627179286ef2d94`.
- Cielený test, ktorý chybu odhalil: `persists planetary time and weather while migrating old saves` v `tests/state.test.js`. Po oprave čaká na nové CI potvrdenie.

## 52. Vulkanická búrka ako herný environmentálny efekt

- Vulkanická roklina dostala samostatnú interakciu počasia: počas búrky popol a nárazový vietor znižujú rýchlosť pohybu o ďalších 10 %.
- Bez tepelného obleku sa efekt násobí s existujúcim 28 % tepelným postihom (0,72 × 0,9 = 0,648). Tepelný oblek odstráni tepelný postih, ale nie fyzickú prekážku búrky (výsledok 0,9).
- Ostatné biómy ostávajú nezmenené; existujúce efekty vetra v Medených dunách a dažďa v Uhoľnej panve sa zachovávajú.
- Cielené regresné pokrytie je doplnené do existujúceho testu piatich biómov v `tests/exploration.test.js`, bez vytvárania duplicitnej testovacej sady.
- Zmeny: `Core/simulation.js` commit `3d382b244ab78c5900c8c05b9b964089c3cb25f1`; test commit `332ad5d215542b16d8a155420794455d6e3c474a`.
- Zostáva priebežne rozširovať rozdiely počasia medzi biómami; tento efekt sám osebe neznamená dokončenie piatich biómov.

- CI run `48429818718` prešiel úspešne pre commit `332ad5d215542b16d8a155420794455d6e3c474a`; tým je potvrdená aj oprava save payloadu (119/120 pôvodných testov sa zmenilo na úplný úspech vrátane nového vulkanického scenára).
- Pages run pre tento medzi-commit bol zrušený novším nasadením; nasledujúci Pages run `48429846635` pre aktualizovaný plán `d6cf02829cdde89b66e0401758b44ad610578cfe` bol pri poslednej kontrole ešte vo fronte. Nasadenie finálneho commitu preto zatiaľ nepotvrdzujem.


## 53. Počasie mení pohyb aj ťažobnú produktivitu vo všetkých piatich biómoch

- Rozšírené biome-weather pravidlá tak, aby počasie nebolo iba vizuálnou vrstvou. Každý bióm má teraz konkrétny vplyv na pohyb a/alebo výťažnosť zodpovedajúcej suroviny.
- **Planina železnej hrdze:** dážď znižuje pohyb po servisných pásoch (povrch je klzký) a znižuje produktivitu železnej ťažby o 5 %.
- **Medené duny:** vietor spomaľuje pohyb na odkrytých piesočných koridoroch, ale zvyšuje produktivitu medi o 10 %.
- **Kremíkové výšiny:** búrka znižuje rýchlosť pohybu po kryštálových platniach o 10 % a produktivitu kremíka o 10 %.
- **Uhoľná panva:** dážď/búrka rozmáča rašelinisko; samotný dážď zároveň zvyšuje výťažnosť ropy o 10 %.
- **Vulkanická roklina:** búrka znižuje pohyb o ďalších 10 % (kombinuje sa s tepelným postihom) a znižuje ťažbu titánu, kryštálu a uránu o 15 %.
- Biome bonus a počasie sa násobia, nie sčítavajú. Zmena sa automaticky premieta aj do UI rýchlosti vrtákov, pretože používa rovnakú funkciu `getBiomeMiningMultiplier()` ako simulácia.
- Cielené testy pokrývajú výťažnosť v daždi, vetre a búrke, ako aj pohyb v daždi na Planine železnej hrdze a počas búrky na Kremíkových výšinách.
- Zmeny: `Core/simulation.js` pohyb commit `4e4f2f15577cf508eb87e2bb347c26977e967fd6`; pohybové testy commit `a3a939ec7b1d22a0caec75a4d7e2418afba8f3ce`; produktivita commit `a64871d2b28876462f9f1b4cc02cceefc4f1c0fd`; testy produktivity commit `cdf7a6667b1bd7ef5a83e3d5d47d39f5995dd827`.
- Tento blok dopĺňa hernú vrstvu počasia naprieč všetkými piatimi biómami. Neznamená ešte úplné dokončenie biómov: stále zostáva obsah, vizuály, prieskum, prepojenie s kampaňou a finálne vyváženie.


## 54. Expedície sa menia na výber kontraktov s rizikom počasia

- Jediná opakovateľná výprava bola rozšírená na tri samostatné kontrakty s vlastnými nákladmi, časom, odmenami a podmienkami:
  - **Stopa starého signálu:** 4× palivo + 4× drôtová cievka, 120 s; odmena 4× kremíková doštička, 1× kryštálové jadro, 2× titánový ingot a 180 CR.
  - **Zber opusteného skladu:** 3× palivo + 2× drôtová cievka, 90 s; odmena 6× konštrukčný plát, 4× medený ingot a 110 CR.
  - **Vedecký prieskum kryštálov:** 5× palivo + 3× drôtová cievka, 160 s; vyžaduje odomknuté Kremíkové výšiny; odmena 3× kremíková doštička, 2× kryštálové jadro, 260 CR a 1 archívny dátový záznam.
- Riziko sa vyhodnotí pri vyslaní podľa aktuálneho počasia. Dážď/búrka môžu znížiť výťažok zberu skladu o 20 %, búrka môže znížiť výťažok signálovej výpravy o 25 % a vedeckého prieskumu o 15 %. Riziko aj počasie odchodu sa ukladajú do save stavu, takže reload nezmení výsledok výpravy.
- Výsledok sa vyhodnocuje deterministicky pri prevzatí; každá misia môže byť v jednom čase len jedna. Neznámy kontrakt ani nedostatok zásob nespotrebujú materiál.
- Expedičné centrum teraz zobrazuje tri kontrakty, náklady, odmeny, trvanie a rizikové počasie. Tlačidlá vyslania sú blokované pri nesplnených predpokladoch, nedostatku zásob, aktívnej výprave alebo na co-op klientovi (hostiteľská autorita ostáva zachovaná).
- Save normalizácia má explicitné predvolené polia pre ID kontraktu, počasie odchodu, riziko a posledný výsledok; staršie uložené pozície sa bezpečne migrujú.
- Zmeny: `Core/simulation.js` kontrakty commit `4fe50a9d4f0d9231c7f0efded7b4a30aac78ee5c`; časový krok commit `601b618746d6962091aeb4e5238e9684aef83d1c`; UI commit `505dd85fb81f85d25fb8663666cf74e4ffbf360d`; počiatočný save model commit `e62fcc81057eba2a708f0ba513eb67da6fce1434`; kontraktové testy commit `4fecc80d2bf5335232600ebbb673fce0ffd152b9`; save/load test commit `d5ecab1955666fb0925e4011d0b8a0e386abc41d`.
- Cielené testy pokrývajú rozdielne náklady a odmeny, požiadavku na bióm, počasie/riziko, neznámy kontrakt a zachovanie aktívnej misie po save/load. Veľký test hry zostáva odložený do dokončenia všetkých piatich biómov.

- CI run `48430760995` prešiel úspešne pre commit `b2b6bafa912deed64b00cfb0c9ba2e1233df47b8`, vrátane troch nových kontraktových testov a zachovania rizika po save/load. Pages deployment pre tento commit bol pri poslednej kontrole ešte `in_progress`; nasadenie zatiaľ neoznačujem za dokončené.


## 55. Živá osada, kolonisti a profesie

- Do herného stavu pribudla kolónia s obytnou kapacitou, populáciou, individuálnou a celkovou morálkou, zásobou potravín a časovačmi spotreby/produkcie. Predvolené osídlenie tvorí jedna kolonistka Mira – botanička – a kapacita prvého obytného modulu je 3 osoby.
- V manažmente pribudla samostatná karta **Kolónia** s prehľadom obyvateľov, morálky, potravín, voľných miest a počtu jednotlivých profesií.
- Nábor stojí 100 CR za druhého kolonistu a cena ďalších náborov rastie o 40 CR za každého už prijatého kolonistu. Verbovanie rešpektuje obytnú kapacitu a dostupné kredity.
- Obytný modul možno rozšíriť o 2 miesta za 180 CR + 6 konštrukčných plátov + 4 medené drôty; cena ďalších rozšírení rastie podľa existujúcej kapacity. Materiál sa odpočítava iba pri úspešnej kúpe.
- Štyri profesie majú priame účinky:
  - **Botanik:** každých 30 herných sekúnd vyprodukuje jednu dávku potravín.
  - **Baník:** každý zvyšuje výkon vrtákov o 12 % (maximálne tri bonusové pozície); nízka morálka znižuje pracovný výkon.
  - **Inžinier:** opravuje poškodené udržiavateľné stroje, najviac dvaja súčasne.
  - **Technik:** zvyšuje rýchlosť tavby, rafinácie a montáže o 5 % na osobu (maximálne dve osoby).
- Každý kolonista spotrebuje jednu dávku potravín za 60 herných sekúnd. Pri dostatočných zásobách morálka rastie, pri nedostatku potravín klesá individuálna aj celková morálka a tým aj produktivita baníkov. UI vysvetľuje produkciu a spotrebu potravín.
- Pracovné zaradenie je možné meniť priamo v karte Kolónia. Nábor, rozšírenie aj zmeny profesií sú autoritatívne operácie hostiteľa; klientské ovládanie je vypnuté alebo odmietnuté.
- Kolónia sa ukladá do save payloadu a staršie pozície sa bezpečne doplnia predvolenou osadou. Zachovávajú sa mená, profesie, morálka, zásoby a časovače.
- Cielené testy: nábor a cenotvorba, kapacita, zmena profesie, botanická produkcia a spotreba dávok, morálka pri nedostatku, opravy inžinierom, rozšírenie obytného modulu a save/load populácie.
- Súvisiace commity: stav a save `6659ea771ca20fa86303721a6c0f93d3a7d147cd`; profesie a simulácia `f3999b05f816dc3a7699dec045f8ab028016c2b7`; spracovanie času `ff5b676133efad2df1e55c3a908299eb2859210a`; UI `c56ff90c57a02e42a56a7e4c6e3571b3d5196a20`; kooperatívna ochrana a bonusy `72a3df6e7adde64a6fd96aeb9355af76519dba58`; migrácia morálky `e98eec0529404f56350051d4954403d54ef71b69`; rozšírenie kapacity `f41f2f933916bf88a9c58d2e3946266dc69a9193`; UI rozšírenia `4811826b80135efac2324de8a6a522e8848df9c6`; testy `68a964bd42fa183385a2a6e03a1b54aa0695cad6`; ochrana UI `00e0b650b2d09cc0ab7ba13f43ecd73495be69d5` a inicializácia `87209464a0f94a933683ed9736f700b1d3aa33d2`.
- Veľký integračný test celej hry sa naďalej odkladá do dokončenia všetkých piatich biómov.


## 56. Servisné drony a opakovateľné blueprinty továrne

- Herný stav a save/load teraz obsahujú servisnú flotilu dronov a archív až 12 výrobných blueprintov. Staršie uložené hry dostanú prázdnu flotilu a prázdny archív bez straty existujúcej kolónie či budov.
- Servisný dron sa obstará za 220 CR + 2 drôtové cievky + 1 energetickú cievku z HUB-u. Flotila je obmedzená na dva drony.
- Dron možno priradiť k jednému udržiavateľnému stroju; jeden stroj nemôžu súčasne servisovať dva drony. Pri práci obnovuje odolnosť o 0,22 percentuálneho bodu za sekundu a spotrebúva batériu. V HUB-e sa dobíja rýchlosťou 0,8 % za sekundu. Po dosiahnutí plnej odolnosti zostáva priradený a čaká na ďalší pokles odolnosti.
- Karta **Drony** zobrazuje stav batérie, cieľový stroj a jeho odolnosť; priraďovanie a nákup sú dostupné len hostiteľovi. V hernom svete sa pridelený dron zobrazuje ľahkou pulzujúcou značkou pri stroji, bez samostatných animačných slučiek alebo časovačov.
- Karta **Blueprinty** ukladá aktuálne rozloženie továrne do relatívnych súradníc. Zostava uchováva typy budov, smery pásov a recepty lisov, nie zásoby, rozpracované cykly ani poškodenie. Názov možno upraviť; archív má limit 12 zostáv.
- Umiestnenie blueprintu je transakčné: najprv sa overí celý footprint, odomknutie polí, výskum, ložiská pre vrtáky, kolízie a celková cena; až potom sa odpočítajú kredity a vytvoria všetky budovy. Neplatné alebo kolidujúce umiestnenie nezanechá čiastočne postavenú zostavu.
- Blueprinty aj drony sa ukladajú do hry a obnovujú pri načítaní. Ovládacie akcie sú hostiteľské; co-op klienti nemôžu kupovať drony, meniť ich ciele ani vytvárať/umiestňovať blueprinty.
- Cielené testy: obstaranie drona a odpočet surovín, priradenie stroja, automatická oprava a spotreba batérie, validácia cieľa, uloženie rozloženia, úspešné hromadné umiestnenie, odmietnutie kolízie bez čiastočnej stavby a save/load flotily aj blueprintov.
- Súvisiace commity: save model `9b0b619e7d628ecdcd75416df3c1115c98f35d3a`; simulácia dronov a blueprintov `fad7e99f2cae0933a3566bce657df58e56299814`; UI `dd66d68daa1bce13b90abd6b840a73d5b02c961c`; testy `fd8c674aaf92efc86256e0b1022396a19b7787a1`; vizuál dronov `8a92d28eadc5f99a22600205be70da95a9b7b97b`; vyváženie batérie a ochrana blueprintov `1613c343b8f0940a595db5cfa143988645cb4e12`; oprava podmienky nákupu v UI `038d8d7f7561ee0946d44ab3fa94de22aa28ed2b`.
- Veľký integračný test celej hry zostáva odložený do dokončenia všetkých piatich biómov.


## 57. Automatická logistika medzi skladmi a HUB-om

- Servisné drony získali druhý pracovný režim **Logistika**. V správe dronov možno prepínať medzi servisom strojov a prepravou surovín.
- Logistický dron sa priradí ku konkrétnemu postavenému skladu a surovine, ktorá je v ňom dostupná. Každých 10 sekúnd prepraví zo skladu do centrálneho HUB-u najviac 5 kusov vybratej suroviny.
- Jeden sklad + surovina môže mať iba jedného aktívneho logistického drona, aby sa flotila zbytočne neduplikovala. Dron pri každej úspešnej preprave spotrebuje 5 % batérie; pri nedostatočnej energii sa zastaví a dobíja.
- Servisná a logistická služba sa navzájom neprekrývajú: logistický dron počas prepravy nevykonáva opravy ani nezískava servisné dobíjanie. Po zmene režimu sa jeho predchádzajúci cieľ a časovač vymažú.
- Karta Drony teraz zobrazuje režim, zdrojový sklad, zvolenú surovinu, batériu a cieľ. Výber surovín vychádza z aktuálnych zásob v existujúcich skladoch. Všetky zmeny nastavenia sú hostiteľské.
- Logistické priradenia (režim, sklad, surovina, časovač a batéria) sa zachovávajú pri uložení a načítaní hry.
- Cielené testy pokrývajú časovanie prepravy, presun 5 kusov do HUB-u, odpočet zásob zdroja, spotrebu batérie, neplatný sklad, zákaz duplicitnej úlohy a persistenciu nastavenia.
- Súvisiace commity: simulácia `7d5299acf3166e93c688b4797a6cdef996aed873`; save migrácia `d9bd109b55b1fc56550d56d4b70fda520f217e79`; UI `3c9f9ee48298fd14457b29f80198e544b0cb64da`; oddelenie režimov a dobíjania `11fbe432f43891a968388cf2f7478fa457e06a0e`; testy `897a4299f4a2952d4e8b2cdc87ad5f2b4dc21bf9`.
- Veľký integračný test celej hry zostáva odložený do dokončenia všetkých piatich biómov.


## 58. Zásobovanie výrobných liniek logistickými dronmi

- Logistická flotila má tretí režim **Zásobovanie výroby**. Dron sa priradí k existujúcemu skladu, konkrétnemu stroju a vstupnej surovine.
- Podporované sú vstupy taviarne podľa definovaných receptov, vstupy rafinérie, všetky vstupy aktuálneho receptu montážneho lisu a dva schválené vstupy jadrového reaktora (uránový článok a kryštálový kondenzátor).
- Každých 10 sekúnd dron prepraví najviac 5 kusov priamo do vstupného zásobníka stroja. Zásobník má bezpečnostný limit 20 kusov na jednu surovinu; pri plnom zásobníku sa nič neodpočíta zo zdrojového skladu.
- Jeden stroj + vstupná surovina môže mať iba jeden zásobovací dron. Neplatný typ suroviny alebo cieľový stroj sa odmietne ešte pred uložením úlohy.
- Režimy servis / preprava do HUB-u / zásobovanie výroby sú oddelené. Servisný dron už nepreberá výrobné ani logistické ciele a naopak. Nové drony sa inicializujú explicitne v servisnom režime.
- UI správy dronov poskytuje výber skladu, stroja a vstupnej suroviny; výber skladu funguje pre oba logistické režimy. Stav zdroja a cieľa sa obnovuje po opätovnom otvorení správy. Servisný cieľ je aktívny výhradne v servisnom režime, aby sa ovládanie cieľa výroby nemiešalo so servisným priradením.
- Save migrácia zachováva režim `supply` aj identifikátor zdrojového skladu; staršie uloženia naďalej predvolene používajú servisný režim.
- Cielené testy: časovanie prepravy zo skladu priamo do vstupu taviarne, nulový pohyb pred uplynutím intervalu, odpočet zdroja, spotreba batérie, odmietnutie nesprávnej suroviny, výhradné pridelenie vstupu montážneho lisu a save/load priradenia.
- Súvisiace commity: simulácia `5c5c86b1a08f5853b7959b2309212cd569d70911`; save migrácia `210828d76379b7e1322a5e109d48734c1df5cc5f`; izolácia servisných cieľov `21bf94b39641cff1ee4e76df5f830feff739ae5b`; UI `6d1ae4f5b689b89b9d0103ff687a925abc26c060`; oprava výberu skladu `2d8c623a24bfa59e66e76b2071e94dc847503238`; inicializácia režimu `87edfddc83a731c0078af91fb92abce2c230c9fe`; testy `ce17b54204e104bdfd4addac370ded6e235b8994`; UI stav a vysvetlenie `2cdb435e858f2474c191477db42edd7b3dd364c8`; izolácia servisného výberu `5140e5b453fb2cc1ebab8a025d13e66f6124a3f3`.
- Veľký integračný test celej hry zostáva odložený do dokončenia všetkých piatich biómov.


## 59. Prepojenie zásobovania kolónie s botaníkmi a logistickými dronmi

- Pridaná skladová položka `ration_pack` (balená potravinová dávka), ktorá oddeľuje produkciu jedla od okamžitej spotreby osadou.
- Botanici každých 30 sekúnd produkujú dávky do prvého dostupného skladu, s limitom 20 balených dávok. Ak osada nemá sklad, zachováva sa pôvodná priama produkcia dávok do zásob kolónie, takže starý herný začiatok a menšie osady zostávajú funkčné.
- Nový režim dronu **Zásobovanie kolónie**: vyberie sa zdrojový sklad a dron každých 10 sekúnd prepraví najviac 5 balených dávok priamo do potravinovej rezervy kolonistov. Prenos odpočítava zásoby skladu, znižuje batériu a používa rovnaké limity simulačného kroku ako ostatná logistika.
- Priradenie je host-only, vyžaduje existujúcu kolóniu, kolonistov a skutočný sklad. Neplatná alebo zaniknutá kolónia preruší prepravu bez odpočtu zásob.
- UI správy dronov ponúka štvrtý režim, výber skladu a stav zásobovania kolónie; režim sa zachová pri save/load. Servisný cieľ nie je predvolene vybraný v logistických režimoch.
- Cielené testy pokrývajú produkciu botanika do skladu, časovaný prenos dávok do kolónie, spotrebu batérie a zachovanie úlohy v uloženom stave.
- Súvisiace commity: položka `ration_pack` `399cdb0deeb6bce92d45b60c8557dc912d5862da`; simulácia a botanici `a9eee408a8561f12c26b0942ce654b44c7b5155f`; save migrácia `3be8068ef02b935ce50ef1c6f619ff8fa18c7436`; UI `1346731a5cbd632c7a9cd12b8f793fd26924c344`; UI oprava výberu režimu/skladu `7d37593bbab2ee70ed70e689325f6f0bf86e3048`; testy `5aafd52fb699efc662dd7be38cf515f7e501cbae`, oprava dt cap testu `682035c75dad1db9bf4baac6b9995da57840cef6`.
- Veľký integračný test celej hry zostáva odložený do dokončenia všetkých piatich biómov.

## 60. Cielené pracoviská baníkov a technikov vo výrobe

- Baníci a technici už neposkytujú globálny bonus celej továrni. Každý pracovník musí mať pridelený konkrétny stroj, takže kolonisti teraz ovplyvňujú presne tú časť výrobnej linky, ku ktorej sú priradení.
- **Baník:** možno ho prideliť iba k existujúcemu vrtáku. Každý pridelený baník zvyšuje výkon daného vrtáka o 12 %; na jednom vrtáku sa uplatnia najviac traja baníci.
- **Technik:** možno ho prideliť iba k existujúcej taviarni, rafinérii alebo montážnemu lisu. Každý pridelený technik zrýchli iba tento konkrétny stroj o 5 %; limit sú dvaja technici na jeden stroj.
- Priradenie overuje profesiu, typ cieľa a kapacitu pracoviska. Co-op klient nemôže meniť pracoviská; prázdna voľba pracovníka bezpečne odoberie z konkrétneho stroja.
- Karta Kolónia teraz pri baníkoch a technikoch zobrazuje výber reálne postavených kompatibilných strojov. Po zmene profesie sa staré pracovisko automaticky uvoľní, aby sa pracovník nemohol omylom započítať do nesprávneho výrobného bonusu.
- Save/load zachováva identifikátor pracoviska; staršie pozície bez tohto poľa dostanú hodnotu null a fungujú bez migrácie/resetu.
- Cielené testy pokrývajú správne a nesprávne typy pracovísk, odobratie priradenia a uloženie/obnovenie pracoviska. CI pre commit testovacieho bloku `0dd8fcb94cd43eaa0e8ba05022f4c672d10dcecb` prešlo úspešne; následný save/load testovací commit `3b2f261a274260e4d22698b1c3c78cfb0cb94e34` čaká na nové CI potvrdenie.
- Súvisiace commity: simulácia `6755bf447a61a74f7d2f7dbe8aecfb55c479a140`; save normalizácia `3b5b2f3f3f90e7ec64d65fd379744960c62a5be7`; UI `e03b0542ebd6769623599af10c6d5baf53e3454f`; testy priradenia `0dd8fcb94cd43eaa0e8ba05022f4c672d10dcecb`; zrušenie starého pracoviska pri zmene profesie `5268b973bda1f47d9b00c8be562dc6db9a4f5d01`; test save/load `3b2f261a274260e4d22698b1c3c78cfb0cb94e34`.
- Nasadenie Pages sa vyhodnotí až po dokončení behov pre posledný commit. Veľký integračný test celej hry zostáva odložený do dokončenia všetkých piatich biómov.

## 61. Cielená údržba osady inžiniermi

- Inžinieri už automaticky neopravujú všetky budovy v továrni. Každý inžinier sa priraďuje ku konkrétnemu existujúcemu udržiavateľnému stroju alebo budove; oprava sa vykonáva výhradne na tomto cieli.
- Podporované ciele sú vrtáky, generátory, taviarne, rafinérie, montážne lisy a jadrové reaktory. Neplatný alebo neexistujúci cieľ sa odmietne. Na jednu budovu možno prideliť najviac dvoch inžinierov.
- Rýchlosť opravy zostáva 0,025 bodu životnosti za sekundu na jedného inžiniera. Dvaja inžinieri na jednom cieli sa sčítajú; životnosť sa nikdy nezvýši nad 100 %.
- Karta Kolónia ponúka inžinierom výber z reálne postavených udržiavateľných budov. Priradenie používa rovnakú host-only validáciu a uloženie pracoviska ako baníci a technici. Staršie pozície s inžiniermi bez pracoviska zostávajú kompatibilné, ale už nespúšťajú globálne opravy.
- Upravený je existujúci test opráv a pridaný test, ktorý overuje opravu iba prideleného stroja a odmietnutie neexistujúceho cieľa.
- Súvisiace commity: simulácia a cielené opravy `023e6980835a7d28fc464518743801b98e676f46`; UI pracoviska inžiniera `8593c5c0b53faa4b2eb48fafb7fb79164687249c`; testy `a2fc79d58d40731f27ce12d4ad82cb8aeaf3f344`; popis profesie `aecb423df68f946e41fc528fd123e4cade610a42`.
- CI a Pages sa kontrolujú pre najnovší commit dokumentácie. Veľký integračný test celej hry zostáva odložený do dokončenia všetkých piatich biómov.


## 62. Lokálne bonusy technikov pre všetky výrobné linky
- Opravené prepojenie profesie technika: bonus už nie je globálny pre všetky rafinérie a montážne lisy.
- Taviarne, rafinérie aj montážne lisy používajú jednotnú funkciu `getTechnicianProductionMultiplier`; do výpočtu vstupujú iba technici priradení ku konkrétnemu stroju.
- Zachovaný limit dvoch technikov na stroj a bonus 5 % za pracovníka; nepriradení technici neposkytujú skrytý globálny bonus.
- Cielený test overuje 10 % pri dvoch technikoch na taviarni, 5 % pri jednom technikovi na rafinérii a nulový bonus pre nepriradený lis aj vrták.
- Commits: simulácia `18161958cc6ad7a25886b66d25a05c36802f985e`, spoločný výpočet `ad0ac3cb33fe953c2d4bf5fa3abfed52d41d88cb`, test `408900ebc2a7c9844c1e146bcaaf9c82b7e80f6a`.
- Stav: implementované; čaká sa na CI. Nejde o finálny test celej hry.


## 63. Živá osada – viditeľní a animovaní kolonisti
- Renderer teraz zobrazuje každého kolonistu priamo vo svete: pracovníci s prideleným pracoviskom sa pohybujú okolo konkrétneho stroja, ostatní sa pohybujú v okolí HUB-u.
- Profesie majú vlastné farebné rozlíšenie a krátke označenie (botanik, baník, technik, inžinier); pohyb a pracovné pulzy používajú existujúci čas animácie bez samostatných timerov alebo ďalších objektov.
- Kolonisti mimo aktuálneho výrezu mapy sa nevykresľujú; pozície sa deterministicky odvodzujú od ID poradia a času, takže netreba ukladať nové súradnice ani migrovať save.
- Karta Kolónia zobrazuje pri každom kolonistovi aj jeho pracovisko alebo informáciu, že je bez prideleného stroja / pracuje v potravinovej osade.
- Commits: renderer `9d1939d89c303260cfa4da647224c9c7e7ee7428`, UI `d121445c747da5a0d65c6f6765a2f9ea53124dae`.
- Stav: CI pre renderer `9d1939d` a UI `d121445` prešlo; posledný commit plánu `9c7cc46` má úspešné CI aj Pages deployment. Veľký test celej hry zostáva odložený do dokončenia všetkých piatich biómov.


## 64. Skleníky a špecializovaná potravinová infraštruktúra osady
- Do katalógu stavieb pribudol **Skleník** za 160 CR. Je dostupný v kategórii budov, možno ho umiestniť na bežné odomknuté voľné pole a ukladá sa rovnakým spôsobom ako ostatné postavené budovy.
- Skleník má vlastný vizuálny vzhľad v hernom svete (zelená konštrukcia, presklená strecha a rastliny), aby sa od skladov a výrobných strojov dal rozpoznať aj na tablete.
- Botanika možno priradiť ku konkrétnemu skleníku cez kartu Kolónia. Neplatné pracoviská sa odmietajú; po zmene profesie sa existujúce pracovisko uvoľní podľa doterajších pravidiel.
- Každý botanik naďalej produkuje jednu dávku každých 30 sekúnd. Botanik pridelený ku skleníku produkuje navyše jednu dávku za cyklus; produkcia sa ukladá do prvého skladu (ako balené dávky), alebo priamo do rezervy kolónie, ak sklad nie je postavený.
- UI zobrazuje čitateľný názov pracoviska a vysvetľuje bonus skleníka. Simulácia ostáva deterministická a nepoužíva nové intervaly ani samostatné časovače.
- Cielené testy pokrývajú dostupnosť a cenu skleníka, jeho umiestniteľnosť, dvojnásobnú produkciu priradeného botanika a odmietnutie priradenia botanika k nesprávnemu stroju.
- Commits: katalóg budov `3663d7019ea404e32fdb0fa3b340362df3d3b75c`; build menu `3b16089f9e17cd446112ba45a0ca0d0a39ef0231`; simulácia a validácia pracoviska `f7b9c02073b0239d6565d8a116a83059af02ccd`, `32b7aa36f81e5c2bf100a0db84fff921b22f252d`; UI `42c2eec0e0850d8b262ff2be760d4242de0b079a`, `b94bc65deaf3428b45ecd71a4c73fbbbed6832a1`; vizuál `ad81c0afee27d7b65a27f15a4a94669527d1792a`; testy `ef5caf2a0daad6b29330d398192af8295febefaa`.
- Stav: implementované; CI a Pages pre tento blok sa práve vykonávajú. Veľký integračný test celej hry zostáva odložený do dokončenia všetkých piatich biómov.


## 65. Päťbiómový vedecký míľnik a odmena za úplný prieskum
- Vedecký sken ruín teraz eviduje aj konkrétny bióm. Zoznam pokrýva Rustlands, Copper Dunes, Silicon Highlands, Carbon Basin a Volcanic Rift; opakované alebo neznáme ID sa do postupu nezapočítajú.
- Po preskúmaní ruín vo všetkých piatich biómoch sa jednorazovo udelí 300 CR a jedno energetické jadro do HUB-u. Správa o objave oznámi počet zmapovaných biómov a míľnikovú odmenu.
- Výskumná konzola zobrazuje samostatný postup mapovania biómov 0–5, oddelene od počtu archívnych dát.
- Postup aj príznak uplatnenej odmeny sú súčasťou save/load. Migrácia starších pozícií bezpečne vytvorí prázdny zoznam a neudelený míľnik.
- Cielené testy pokrývajú dokončenie všetkých piatich biómov, jednorazovú odmenu, uloženie/načítanie postupu a migráciu starších save súborov.
- Commits: simulácia `6d3aa4fb8ebc6d14f726e71d18d314e33e3bddad`; save/load `0158246b15ec9a24fbd70c703d13b4fd7dfbee93`; UI `375192aa011bdc0b10dd240e4897d4d31681f2e3`, oprava textu `cd2fabb38a6cfe5a893168b4d8740dd2b800c0ac`; prieskumné testy `2f09ea848f8ebed63ef9ea9e0572cecc7ded09df`; testy migrácie `6f7944319ba49fb8723fc7d30216488be513c236`.
- Stav: implementované; čaká sa na CI a Pages deployment. Veľký test celej hry zostáva odložený do dokončenia všetkých piatich biómov.


## 66. Päť samostatných expedičných kontraktov a terénny prehľad
- Expedičný katalóg teraz pokrýva všetkých päť biómov vlastnou výpravou: Rustlands (Zber opusteného skladu), Copper Dunes (Obnova medeného relé), Silicon Highlands (Vedecký prieskum kryštálov), Carbon Basin (Prieskum ropnej studne) a Volcanic Rift (Stopa starého signálu).
- Každá výprava má vlastné trvanie, náklady, zásielku surovín, kreditovú odmenu a rizikové počasie. Riziko sa zaznamená pri odchode a zmena počasia počas misie ho spätne nemení.
- Spustenie kontroluje odomknutie príslušného biómu ešte pred odpočítaním zásob. Chybové hlásenie vypíše konkrétne chýbajúce materiály; už neexistujú iba tri pevne zakódované varianty textu.
- Nová karta **Expedície** v manažmente zobrazuje všetkých päť kontraktov, ich podmienky, náklady, odmeny, riziko počasia, počet dokončení v bióme, aktívny časovač a vyzdvihnutie návratovej zásielky. Klient co-op nemôže spustiť ani vyzdvihnúť hostiteľskú expedíciu.
- Simulácia eviduje počet dokončených výprav pre každý bióm aj celkový počet. Výskyt biómu v prehľade sa počíta ako počet rôznych biómov s aspoň jednou dokončenou výpravou, nie ako surový počet misií. Expedičná plocha v hernom svete mení farbu a štítok podľa stavu: výber, tím v teréne alebo pripravená zásielka; pri aktívnej misii zobrazuje zostávajúci čas.
- Záznamy sa ukladajú v research state a pri načítaní sa normalizujú: neznáme biómy sa zahodia, počty sa orežú na nezáporné celé čísla.
- Cielené testy pokrývajú odomknutie biómov pred spotrebou zásob, úspešné medené a uhoľné výpravy, odmeny, počítadlá, päťbiómový katalóg, riziko počasia a jeho nemenný snapshot počas misie; samostatný test pokrýva save/load počítadiel.
- Commits: katalóg a simulácia `b15dfd79907e248df503d6479f01769ed1cc3892`, oprava hlásenia `4752abc02a6d9dced852fc42a7de9d0ff1c2817e`, záznamy save/load `6e47d2944ae0f09a304410c87035bbb4e037aa9f`, UI `cfab02b84e1ec435396279aacfec75a6b19bcda1`, testy kontraktov a záznamov `864493b8dffadb3861f7ea5a8b2e67e9a9197923`, `c12cef46d7f7d3b4ef2dbd4490a9dd52ca89ff3b`; opravy prehľadu a výslednej správy `27fedf9fd6f6fe29796747d7f12591bfa38d2733`, `fa92e33ccab9a31783bc06cd92a2d248022d9749`; rozšírené testy `e48712f4aa0a482e22cee6bb17f29bd43961744d`; vizuálny stav expedičného centra `e9e827aa242474e298eb60735e6d2dfe6234a85c`.
- Stav: implementované; CI pre testovacie commity `27fedf9`, `fa92e33` a `e48712f` prešlo. CI a Pages pre finálny plán a vizuálny commit sa ešte vyhodnocujú. Veľký integračný test celej hry zostáva odložený do dokončenia obsahu všetkých piatich biómov.


## 67. Rotujúce anomálie a časovo obmedzené ťažobné okná v piatich biómoch
- Nový modul `Core/biome-events.js` spravuje deterministický cyklus terénnych anomálií. Po 90 sekundách pokoja sa spustí 60-sekundové okno; po jeho skončení nasleduje ďalší 90-sekundový interval. Poradie piatich biómov je stabilné a opakovateľné.
- Každý bióm má vlastnú udalosť a cieľovú surovinu: Rustlands – Železný dážď (železná ruda), Copper Dunes – Nabitý piesok (medená ruda), Silicon Highlands – Kryštálová rezonancia (kremíková ruda), Carbon Basin – Rašelinový výron (ropa), Volcanic Rift – Termálny výboj (titán).
- Počas príslušnej udalosti sa výťažnosť cieľovej suroviny v odomknutej zóne daného biómu zvýši o 35 %. Bonus sa násobí s existujúcim biome/weather bonusom; iné suroviny a iné biómy ostávajú bez zmeny.
- Udalosť sa oznamuje v hernom stave, výskumná konzola zobrazuje aktívnu anomáliu a odpočet; aktívna zóna má na teréne pulzujúci vizuálny efekt. Cyklus sa zachováva v save/load a vstupné hodnoty sa normalizujú.
- Cielené testy: deterministické striedanie a dĺžka udalosti, správna cieľová surovina a zóna, kombinácia s existujúcim bonusom ťažby, save/load, normalizácia chybných dát a úplnosť katalógu piatich udalostí.
- Commits: modul udalostí `9fea81014632962145d2d359277aa3ffb578557d`; save/load `1c3936384d1d1cad9adab22ec22b5957db7e86d9` a validácia `9c9ddda1b02ec630aec430601cd842283fc37deb`; simulácia `14871064b770fa6005738380e5198d109462cc5c`; UI `519bb6657073285c390417d23d04469b42eab5b3`; renderer `28fd96b69e33f6e4f184b6a7029645e03ef48a3c`; testy `3cd84fa2148e38a2d1f1105227326e8cfc6e6762`.
- Stav: implementované; CI pre modul, simuláciu, save/load, UI a renderer prešlo. CI testovacieho commitu `3cd84fa` a následný Pages deployment sa vyhodnocujú. Veľký integračný test celej hry zostáva odložený do dokončenia obsahu všetkých piatich biómov.


## 68. Vzácne náleziská a suroviny špecifické pre každý bióm
- Do katalógu AETHEL-4 pribudlo päť nových surovín, ktoré sa prirodzene vyskytujú iba v domovskom bióme: niklová ruda (Rustlands), malachit (Copper Dunes), prizmatický úlomok (Silicon Highlands), sírový kryštál (Carbon Basin) a geotermálne jadro (Volcanic Rift).
- Každý bióm dostal vlastnú dvojicu bohatých nálezísk 3. triedy. Ich pozície sú vnútri správnych zón a zachovávajú existujúce rozloženie mapy.
- Vzácne žily majú vlastnú hodnotu pri predaji (48–95 CR) a používajú existujúci inventár, sklad, dopravníky a ťažobné zariadenia; netreba špeciálny zberný systém. Vzácne ložiská dostávajú 1,5-násobnú základnú bohatostnú rýchlosť automatickej ťažby a ďalší 25 % bonus pri ťažbe v domovskom bióme.
- Renderer rozpoznáva nové druhy ložísk a vykresľuje ich cez spoločný systém surovinových žíl.
- Vzácne rudy majú aj vlastné tavbové recepty a spracované výstupy: niklový ingot, malachitový ingot, prizmatická šošovka, rafinovaná sírna zlúčenina a geotermálny článok. Každá nová tavba trvá 2 sekundy, čím zachováva existujúci cieľ 30 kusov/minútu pri plnom výkone. Predajné ceny spracovaných výstupov sú vyvážené na 1,2–1,45-násobok suroviny.
- Save migrácia existujúcich pozícií automaticky doplní nové definované náleziská bez resetovania kreditov ani ostatného postupu.
- Cielené testy: päť surovín a ich ceny, poloha nálezísk vo vlastnom bióme, bohatostná trieda, biome špecializácia, zamknuté zóny a migrácia existujúcich save súborov.
- Commits: náleziská `4f8266ee64c5640cfdd43e23890d947ef752220c`; katalóg surovín `445731056b714b5836adf7d8cf91aeacf83d7b53`; bonusy ťažby `8ae354befd07c5bfa6a10820ccdd89008c9b0966`; renderer `4a11198dcad28c84784b70977158b826f4671481`; tavbové recepty `a69648ea867117c4bbccf90784c888f22f84376c`; vyváženie rýchlosti a cien `afd4462acd40ac2fa88a03de32568f79483fca2d`; testy nálezísk `bd9d3c83f324ac3a8bed90ae4252c96d77152105` a receptov `c176af1f1c8c331d81a2854623aeead9c798be7a`.
- Stav: implementované; CI pre zmeny katalógu, simulácie a rendereru prešlo. CI testovacieho commitu nálezísk prešlo; Prvá kontrola nových receptov odhalila odchýlku od výrobnej rýchlosti a cenového limitu; obe hodnoty boli upravené v `afd4462`. Nová CI kontrola a Pages deployment sa vyhodnocujú.


## 69. Pokročilé výrobné reťazce z piatich biómov
- Vzácne výstupy z tavieb už nie sú iba predajné suroviny. Pridané tri viacstupňové recepty do existujúceho Assemblera:
  - Aethelová zliatina: 1× niklový ingot + 1× malachitový ingot + 1× rafinovaná sírna zlúčenina; 4 s.
  - Prizmatické pole: 1× prizmatická šošovka + 1× geotermálny článok + 1× medený drôt; 4 s.
  - Termálny kompozit: 1× Aethelová zliatina + 1× prizmatické pole + 1× titánový rám; 4 s.
- Výstupy sú nové komponenty v inventári a sklade a možno ich spracovať cez existujúce výrobné buffery, pásy a zásobovacie drony.
- Do HUB zákaziek pribudli tri neskoré kontrakty: Zliatina piatich biómov (3×), Kalibrované prizmatické polia (2×) a Termálne kompozity pre hlboký prieskum (2×). Odmeny sa počítajú existujúcim pravidlom 120 % hodnoty dodávky a dokončenia sa evidujú samostatne.
- Cielené testy overujú úplnosť a vstupy receptov, časy spracovania, kategórie výsledných komponentov, kontrakty a jednorazovú evidenciu typu zákazky.
- Commits: položky a katalóg receptov `5fc12748dce8a46135b6a8dc52d99cc78f2d4194`; kontrakty `72b7f7ddd6d3c0b522a4ca2d265e0ee3cf1ba98c`; testy `9f97067e46f225536323af88d112413b7546c820`; zapojenie receptov do Assemblera `66fc2581446687a0a912909925d2216641d63604`; oprava duplicitných definícií katalógu `20f8377956b60bcb613cceeb64566b667dd62412`; ekonomické vyváženie a rýchlosť `08ee059975cbff65a12ad81de1fd5cde1731846e`; aktualizácia testov receptov `c6316eb68b5b61d4fa0c3e04aa5e5c05e35b5668` a počtu kontraktov `f71be2c7cf9e48ebedb20936b46e3e2844609474`.
- Stav: implementované; CI odhalilo nesúlad cien a rýchlosti troch nových receptov s existujúcimi ekonomickými limitmi a starý test očakával iba päť kontraktov. Ceny boli nastavené na 20 % prirážku k vstupom, časy na 4 s (15 kusov/min) a test aktualizovaný na osem kontraktov. Výsledná CI a Pages kontrola sa vyhodnocujú.


## 70. Neskorý technologický strom zo vzácnych materiálov
- Po dokončení Termálnej ochrany a štartovacieho modulu sa odomyká trojstupňová výskumná vetva, ktorá spotrebúva nové pokročilé komponenty:
  - Metalurgia vzácnych zliatin: 2× Aethelová zliatina, 1× Prizmatické pole a 4× niklový ingot; zvyšuje rýchlosť tavieb o 10 %.
  - Inžinierstvo hlbokých jadier: 2× Prizmatické pole, 2× geotermálny článok a 1× Termálny kompozit; zvyšuje rýchlosť ťažby o 10 %.
  - Odolná priemyselná sieť: 2× Termálny kompozit, 1× Aethelová zliatina a 3× geotermálny článok; predlžuje servisné intervaly strojov o 20 %.
- Výskum má striktné nadväznosti a materiály sa odpočítajú z HUB-u/batohu až po úspešnej validácii všetkých požiadaviek. Staršie uloženia zostávajú kompatibilné vďaka existujúcej schéme `research.unlocked`.
- Assembler dostal podporu výskumného multiplikátora `assemblerSpeedMult`, aby ďalšie technológie mohli ovplyvňovať pokročilú výrobu bez obchádzania existujúcej výrobnej simulácie.
- Manažment výskumu zobrazuje nové technológie aj s vlastnými ikonami a požiadavkami.
- Cielené testy: postupnosť odomykania, požiadavky na vzácne komponenty, odpočet zásob, aplikovanie výskumných bonusov a bezpečné odmietnutie pri nedostatku materiálu.
- Commits: výskumná vetva `1d7e4d60f060acae7c31275e0980235471131f15`; assembler multiplikátor `f81122e3edc25ec52fe2d55032efaa7390cb2020`; ikony výskumu `e672bdfbdcc40d0773c2fe1ff362a418cfbc14c6`; cielené testy `765e8e5dfae79e2eacae2d3db4320682b60b735d`; oprava uzatváracej zátvorky výskumného stromu a assembler bonusu `2262ea2572819b72a9c1d8651c7dc7c2e9fab605`.
- Stav: implementované; prvá CI kontrola zachytila chýbajúcu uzatváraciu zátvorku pri poslednej pôvodnej technológii. Opravené v `2262ea2`; finálna CI a Pages kontrola sa vyhodnocujú.


## 71. Pokročilá obytná infraštruktúra kolónie
- Pridaná Obytná kupola ako neskorá špecializovaná budova: cena 320 CR, spotreba 3 MW, odomknutie po výskume Odolná priemyselná sieť a materiálové požiadavky 1× Termálny kompozit + 1× Prizmatické pole z HUB-u.
- Každá kupola pridáva +2 miesta pre kolonistov; maximálny počet kupol je 3 (+6 miest). Kapacita sa odvodzuje priamo z existujúcich postavených budov, takže sa neukladá duplicitná hodnota a staré uložené pozície si zachovávajú pôvodnú kapacitu.
- Nábor kolonistov používa spoločnú funkciu výpočtu kapacity. Rozhranie kolónie zobrazuje správny počet obyvateľov a voľných miest aj pri kupolách; popis vysvetľuje cenu, materiály a limit.
- Kupola je dostupná v dotykovom stavebnom menu. Výstavba kontroluje výskum, kredity, materiály a limit ešte pred odpočítaním zdrojov; nedostatok ľubovoľného materiálu nespôsobí čiastočnú spotrebu.
- Cielené testy: bonus kapacity, materiálová validácia a atomický odpočet, nábor do rozšírenej kapacity, limit troch kupol a kompatibilita starších pozícií.
- Commits: definícia budovy `54faf7e857e738f70d4899581ab975157cd540f8`; simulácia a kapacita `c42b073694ccfe12317e7a5171f10d054ffce9a3`; dotykové stavebné menu `ddeb0a22f6167ad83a5747d2fd0e919a50a49b20`; manažment kolónie `eaae59971582571b250555130c9559fd2bc4275b`; testy `f9158a4977fa1924a01710d5ae62f08a58fb5d3f`, úprava testovacích súradníc a rozpočtu `3eda01e4dfb45b3737e4aa8f0f9c37e813028f26`.
- Stav: implementované; čaká sa na výsledok automatických kontrol a následné overenie Pages deploymentu.


## 72. Špecializovaná logistika kolónie a profesia logistika
- Pridaná Logistická kancelária ako samostatná budova: 240 CR, spotreba 2 MW a odomknutie po výskume Expresné pásy. Je dostupná v dotykovom stavebnom menu a má vlastný vizuálny motív v rendereri.
- Pridaná profesia Logistik. Kolonista sa môže priradiť iba k Logistickej kancelárii; kancelária prijíma najviac dvoch logistikov. Rozhranie kolónie zobrazuje profesiu, pracovisko a jej efekt.
- Každý pridelený logistik zvyšuje dávku zásobovacieho dronu o 2 kusy za 10-sekundový cyklus; základná dávka 5 sa tak zvýši na 7 alebo 9 kusov. Bonus platí pre zásobovanie výrobných strojov, presun skladu do HUB-u aj zásobovanie kolónie, pričom existujúce limity vstupných bufferov a dostupných zásob ostávajú zachované.
- Simulácia zostáva hostiteľská: logistické bonusy sa počítajú v autoritatívnom kroku dronovej logistiky a klient nemôže meniť pracoviská kolonistov. Staré uloženia nevyžadujú migráciu; existujúce profesie a priradenia ostávajú platné.
- Cielené testy: odomknutie a parametre budovy, povolené/zakázané pracoviská, limit dvoch logistikov a dávka dronu 5/7/9 kusov.
- Commits: budova `d9800128cf68d0daed610526603d2c5362d6dadb`; simulácia a profesia `8ae47096b281b5686c15ff159e10d3e819e56caa`; dotykové stavebné menu `d4807f70dae2b0ea8372e37bfa3cc260e190c82c`; UI kolónie `abfc0d8c75bbc94b552343b3da2196450e3ad01f`; renderer `b38db1da0e326b39d172e6969dc4af70d7013c00`; testy `a86685cefd38847ac787fcc4257f9d1d1de10567`, oprava validácie a testovacích prípadov `ce651d4bc2baa0696561ef68eb7ad703e43ca721`, `0e258459a81af06de677bf64e01ea9fd0b201f60`, `ba5075cf45eddf5c78893b50cf9d06bcd593919d`.
- Stav: implementované; CI run `48447219113` úspešný. Následný Pages deployment run `48447297768` bol dokončený úspešne (nasadenie vetvy po zapracovaní logistickej kancelárie).

## 73. Prieskumníci a špecializované expedičné tímy
- Pridaná profesia Prieskumník s vlastným farebným označením a skratkou v rendereri. Kolonistu možno v správe kolónie preradiť na prieskumníka a priradiť ho k expedičnému centru; expedičné centrum prijíma najviac dvoch prieskumníkov.
- Každý pridelený prieskumník skracuje trvanie expedície o 10 %, najviac o 20 %. Výsledná dĺžka sa vypočíta pri odchode a uloží priamo do aktívnej misie, takže zmena pracoviska počas výpravy už jej čas nemení. UI zobrazuje upravené trvanie, počet pridelených prieskumníkov a správny priebeh časovača.
- Prieskumníci sú viditeľní pri expedičnom centre aj priamo vo svete. Simulácia zostáva autoritatívna na hostiteľovi, keďže používa existujúcu kontrolu priraďovania pracovísk a štartovania expedícií.
- Opravená aj migrácia uložených pozícií: profesie Logistik a Prieskumník sa zachovajú pri načítaní namiesto nežiaducej konverzie na Technika. Existujúce staršie profesie zostávajú podporované.
- Cielené testy: zmena profesie, platné/neplatné pracovisko, limit dvoch prieskumníkov, skrátenie výpravy o 10/20 %, snapshot času pri odchode a save/load kompatibilita profesií aj pracoviska.
- Commits: jadro expedícií a profesia 5381ee995bac893422d5c47ceda0bb1eb194cd0b; save/load migrácia e6457c698fc40984024752520824542edace8d0d; manažment kolónie 084750f939dc60a8a16cefb489f5d34b9f10a676; renderer cb520c0b55df6e4a12edfa9a9bbf0ecad495cd5d; testy f0a6c96c6941a12a1a324cb6111d2784c83fd753, 8301c8f034ab83907412c7cadbe37cd4b07b014d; oprava UI a ETA 2a77fb22b81a8996a4e74deb157e728e6a78e71f, 63c1d84da2fadba7647b78516b8f85244759596f.
- Stav: implementované; CI run `48447812547` a GitHub Pages deployment run `48447810587` dokončené úspešne pre commit `ebcab74ce368fa3c3f71d6f51844b339d6862f76`.


## 74. Zdravotná starostlivosť kolónie a Klinika
- Pridaná Klinika ako pokročilá kolonistická budova: cena 280 CR, spotreba 3 MW a odomknutie po výskume Odolná priemyselná sieť. Má vlastný vizuálny motív na mape a je dostupná cez existujúce dátovo riadené stavebné menu.
- Pridaná profesia Medik. Medika možno priradiť iba ku Klinike; jedna Klinika má kapacitu najviac dvoch medikov. Manažment kolónie zobrazuje profesiu, pracovisko, zdravotný stav a počet chorých kolonistov.
- Nedostatok potravín pri pravidelnom zásobovacom cykle môže spôsobiť ochorenie dosiaľ zdravého kolonistu. Chorý kolonista do vyliečenia neposkytuje profesijné bonusy (baníctvo, výroba, logistika, botanika, údržba ani expedície), takže zdravotný stav má priamy ekonomický dopad. Medik na Klinike ošetrí jedného chorého každých 30 sekúnd, obnoví mu časť morálky a mierne zlepší celkovú morálku kolónie. Bez medika pretrváva zdravotný problém; zásobovanie potravinami zostáva základnou prevenciou.
- Nové zdravotné polia kolonistov a časovač kliniky sa ukladajú. Migrácia starších pozícií dopĺňa bezpečné predvolené hodnoty a zachováva profesie Medik.
- Cielené testy: katalóg profesie, povolené a zakázané pracoviská, kapacita dvoch medikov, vznik ochorenia pri nedostatku potravín, liečenie v 30-sekundovom cykle a save/load zdravotného stavu.
- Commits: budova Klinika `0902d1e41e3e71719fd2485e3d4d17076753d582`; simulácia a profesia `13813ad45edbaf673a260b1fc02040b7a889046a`; migrácia uložených pozícií `e068a1f1ec7bf70447c14d2ea365987671319efc`; UI kolónie `3cd6bcdd6068d106512c270d68dd38b6d87e412a` a oprava šablóny `e170f422addda7a8da57c90845408bc677b7c92d`; renderer `048a3dab8d536637b1771ff0b582be7357907ad9`; oprava hlásenia pri nedostatku jedla `052a52a28929b811c5aa0d4d3f4562d2d1786bfc`; testy `3abb2962ba3bd6066100bf2a4817e3947477000c` a deterministická oprava testu `7e7e16b89932a2f8ac9499e98ac54a1ece6152d9`.
- Stav: implementované; CI run `48448584851` a GitHub Pages deployment run `48448584080` úspešne dokončené pre commit plánu `7125afe1792dc0c74c43e77974d7fcee4691ad39`.


## 75. Oddych a spokojnosť kolónie – Rekreačné centrum
- Pridaná budova Rekreačné centrum: cena 260 CR, spotreba 4 MW a odomknutie po výskume Odolná priemyselná sieť. Budova má vlastný vizuál na mape a používa existujúce dátovo riadené stavebné menu.
- Pridaná profesia Animátor. Možno ho priradiť iba do Rekreačného centra; jedno centrum má jedno pracovné miesto a celá kolónia môže mať najviac dvoch aktívnych animátorov.
- Mechanika je previazaná so zásobovaním: po úspešnom 60-sekundovom cykle spotreby potravín poskytuje každý zdravý animátor v zapnutom centre ďalšie +2 body morálky celej kolónie a všetkých kolonistov. Pri nedostatku potravín sa bonus neuplatní; chorý animátor ani vypnuté centrum službu neposkytujú. Hráč tak musí zvážiť investíciu 260 CR, energetickú spotrebu a pridelenie pracovníka namiesto výrobnej profesie.
- Manažment kolónie vysvetľuje podmienky služby a zobrazuje počet aktívnych animátorov. Save/load zachováva novú profesiu aj pracovisko; staršie pozície ostávajú kompatibilné.
- Cielené testy: profesia a povolené pracovisko, limit jedného pracovníka na centrum a dvoch v celej kolónii, morálka pri dostatku aj nedostatku jedla, vypnuté centrum a save/load.
- Commits: budova `4685ab981880945327ad873925594fff23cfb99d`; simulácia `e68998ade58ac3002b8ecae63b530ae8f615c6bf` a globálny limit pracovníkov `698307a38e6ac1f4bb7b99fdbf174635b9e9d694`; save/load `d175b6214f216c7893fa602e6ba04fea5e4540d8`; UI `42021814d3e9ee1b8e664c4d7282e21e0d99bd5a`; renderer `8ca5cc2789d44af7214f2da4e4a28d9434851fc2`; testy `819767284628116e0d575460b289c904e5f78472` a kontrola globálneho limitu `d979c16233dde2d9d7102adff45fc91737e7455d`.
- Stav: implementované; CI run `48452827358` a GitHub Pages deployment run `48452826225` úspešne dokončené pre commit `4cb05ab2b8138d816be9fd3a2c1281ac2b265276`.


## 76. Obytný komfort a tlak na kapacitu kolónie
- Pridaná dynamická funkcia komfortu bývania podľa obsadenosti aktuálnej obytnej kapacity (základné moduly aj obytné kupoly): pri obsadenosti do 50 % získava osada +1 morálku za úspešný 60-sekundový cyklus zásobovania; pri 50–75 % je stav neutrálny; pri 75–90 % sa uplatní -1 a pri 90 % a viac -3 morálky za cyklus.
- Zmena sa aplikuje na morálku celej kolónie aj jednotlivých kolonistov. Pri nedostatku potravín sa uplatňuje iba existujúci silnejší postih za hlad, aby sa tresty nesčítavali. Obytná kupola automaticky zvýši kapacitu a tým zníži tlak na preplnenosť.
- Morálka kolónie už ovplyvňuje výkon ťažby; komfort bývania preto nepriamo ovplyvňuje aj priemyselnú ekonomiku a motivuje investovať do obytných modulov skôr, než sa posádka preplní.
- Manažment kolónie zobrazuje percentuálnu obsadenosť a stav komfortu (priestranné / vyvážené / preplnené) a vysvetľuje prahové hodnoty.
- Cielené testy: prahové hodnoty 50/75/90 %, vplyv na morálku kolónie aj jednotlivca, priorita hladu pred komfortom a úľava po postavení obytnej kupoly. Nový systém nevyžaduje dodatočné save polia; stav sa počíta z aktuálnej populácie a kapacity.
- Commits: simulácia `c404e62f5388ab0e502973be4c76042f96111412`; UI `29ff5e10bac2ae317283968bbc5be44a1ddb845b`; testy `9736fe2bd1ab76dce5e95af8f93fc2af56fa4a0f` a rozšírenie testu kupoly `d38751980e8fe6c860901a48221252e89fa55143`.
- Stav: implementované; CI a GitHub Pages sa vyhodnocujú po aktualizácii plánu.


## 77. Osobná morálka a pracovný výkon kolonistov
- Osobná morálka každého zdravého kolonistu teraz určuje jeho pracovný prínos: pod 25 % prispieva na 50 %, od 25 do 49 % na 75 % a od 50 % vyššie na 100 %. Chorý kolonista neprispieva do pracovného výkonu.
- Mechanika je zapojená do bonusov baníkov na konkrétnych vrtákoch, technikov na taviarňach/rafinériách/montážnych lisoch a logistikov v logistických kanceláriách. Bonusy sa počítajú plynulo aj pri čiastočnom pracovnom prínose a zachovávajú existujúce limity profesií.
- Logistický prínos sa agreguje naprieč všetkými logistickými kanceláriami, nie iba prvou nájdenou budovou.
- Manažment kolónie pri každom kolonistovi zobrazuje percentuálny pracovný prínos, takže hráč vidí, komu nízka morálka znižuje produktivitu.
- Bez nových uložených polí; využíva sa existujúca osobná morálka a pracovisko, preto je systém spätne kompatibilný so staršími uloženými pozíciami. Cielené testy pokrývajú prahové hodnoty, chorobu, priradenie pracoviska a výpočet bonusu technika.
- Commits: simulácia `42281203f58014be4a72899b22e42a89c587dc33`; testy `b1838261501010470ba8b3b56bef3b5c33cba6e8` a oprava očakávaných hodnôt `99511d8cd1e1a838f59e58c450ab49b77cbbea2c`; UI `79ef0d0c5c7d303f72dd8c729aa15ea8c3d34ba4`; zachovanie podpory viacerých logistických kancelárií `4636627db8b137545de2f32f8e1e538f7a105bf5`; zaradenie nových cielených testov do CI `bab0c1d62e82dfd5b9b0774b46f62203723df9e6`.
- CI run `48454027365` pre commit `f3b0a710d4f2b250b043545a1652e39400ad8fce` úspešný (syntax a build, existujúca sada 123 testov a relay server). Nový cielený test pracovnej morálky bol následne pridaný do CI konfigurácie v commite `bab0c1d62e82dfd5b9b0774b46f62203723df9e6`; prvý beh `48454114863` odhalil nesprávne očakávané hodnoty v novom teste (implementácia bola správna); očakávania boli opravené a finálny CI run `48454187416` pre commit `99511d8cd1e1a838f59e58c450ab49b77cbbea2c` úspešne dokončil všetky cielené testy, syntax a build. GitHub Pages run `48454188900` pre rovnaký commit práve nasadzuje aktualizovanú hru.


## 78. Inteligentné triedenie materiálov a programovateľné rozdeľovače
- Rozšírený technologický strom o výskum **Inteligentné triedenie toku**, nadväzujúci na Odolnú priemyselnú sieť. Výskum vyžaduje 2 prizmatické polia, 2 termálne kompozity a 12 indukčných cievok.
- Rozdeľovač po odomknutí prijíma materiálový filter: jeden vybraný druh suroviny alebo komponentu sa odkloní do bočnej vetvy, všetky ostatné položky pokračujú priamo. Bez aktívneho filtra zostáva zachované pôvodné striedavé rozdeľovanie.
- Ak je preferovaný výstup plný alebo cieľ materiál neprijíma, položka zostáva v zásobníku rozdeľovača; simulácia ju nestratí ani nepresmeruje do nesprávnej vetvy.
- Manažment > Logistika zobrazuje každý rozdeľovač, aktuálny režim a dotykový výber materiálu. Klient v online co-op má nastavenie uzamknuté; zmenu vykonáva hostiteľ.
- Aktívny filter je vizuálne označený priamo na rozdeľovači. Blueprinty ukladajú aj konfiguráciu filtra a pri opätovnom postavení ju obnovia.
- Cielené testy: požiadavka výskumu, odmietnutie neznámeho materiálu, správne bočné a priame smerovanie, blokovaný preferovaný výstup a návrat k pôvodnému striedavému režimu. Pôvodné logistické testy naďalej chránia kompatibilitu starých rozdeľovačov.
- Commits: jadro smerovania `5e3caaa4a8c589ceeb660729b6f870baf4cceb8c`; výskum `f17d078622b58ff295d0fdb49e0d014b485cafc8`; blueprinty a konfigurácia `9a4eb3ce2c16244182d1eef82cf03e5709298cdc`; UI `6ddbd8439b5700ccdc4ea4cdce7d4aaf7790c7ce`; vizuálne označenie `b21f082216b80dd632186556dcc66759370cb975`; cielené testy `7b1814a48965c0db27df9e98b465307de4c91f1a`; zaradenie do CI `cde2b352da4ece29e3744b7b3be15571d567d4ab`.
- Stav: implementácia a cielené testy zapracované; CI run `48455103015` a GitHub Pages deployment run `48455101574` sa vyhodnocujú. Pred potvrdením vydania treba overiť oba výsledky.


## 79. Diagnostika výrobných liniek a identifikácia úzkych miest
- Do výrobnej vrstvy pribudla samostatná analýza aktuálneho stavu strojov: priechodný tok, chýbajúci vstup, plný výstup, nedostatok energie, porucha a vypnutý stroj. Diagnostika rešpektuje konkrétny recept lisu, vstupné množstvá, kapacity výstupných zásobníkov a stav napájacej siete.
- Manažment > Výroba teraz zobrazuje súhrn počtu strojov bez blokovania a počty jednotlivých typov problémov. Najvážnejšie zásahy sú zoradené podľa priority: porucha, energia, zablokovaný výstup, chýbajúci vstup a vypnutý stroj.
- Každé zistené úzke miesto má praktický ďalší krok: oprava, rozšírenie/uvoľnenie energetickej siete, odvoz materiálu z výstupu alebo doplnenie konkrétnej vstupnej suroviny. Panel sa prepočítava z aktuálneho stavu, neukladá odvodené údaje a nevyžaduje migráciu save.
- Diagnostika nezamieňa nečinný stroj bez vstupov s energetickým problémom; stav napájania označí iba pri reálnom odbere a zníženej účinnosti siete.
- Cielené testy pokrývajú plné výstupy a chýbajúce vstupy, prioritu poruchy a nedostatku energie, nečinné stroje a receptové požiadavky montážneho lisu.
- Commits: analytické jadro `e8a3b7b4ffda08e5cdff35dac8ace073bec2edf7`, korekcia diagnostiky nečinných strojov `80930729a3f4f134ad77907c317b8935f8043939`, manažment UI `9586352976879a8fc0a945d6b9d5989a2c91bb68`, cielené testy `be9b3e431a328c1da818aa8ebba01acdb10d1e5d`, CI konfigurácia `61be4050025e5041c3e79da8109c283518759ac6`.
- Stav: implementované; CI run `48467391488` a GitHub Pages deployment run `48467398320` sa vyhodnocujú. Nasadenie potvrdím až po úspešnom dokončení Pages workflow.


## 80. Dokončenie vedeckého prieskumu piatich biómov AETHEL-4
- Každý z piatich biómov má konkrétnu trvalú odmenu za vedecké zmapovanie jeho ruiny: +5 % výťažnosť charakteristickej vzácnej suroviny (nikel, malachit, prizmatické úlomky, sírne kryštály alebo geotermálne jadrá). Bonus sa uplatňuje iba na správny typ ložiska v odomknutom sektore daného biómu a násobí existujúce biome/weather/anomália modifikátory; bez vedeckého skenu zostáva pôvodná ekonomika nezmenená.
- Kampaňová kapitola 6 teraz vyžaduje vedecký sken všetkých piatich biómov. Ruiny a voľba „Skenovať“ tak nie sú voliteľnou odbočkou: sú priamo previazané s dokončením prieskumu planéty pred finálnou kapitolou.
- Výskumná konzola zobrazuje stav každého biómu a presný bonus, ktorý vedecký sken odomkne. Hráč tak vidí dôvod navštíviť konkrétnu ruinu a dlhodobý strategický prínos.
- Zachovaná kompatibilita uložených pozícií: používa sa existujúce pole `research.surveyedBiomes`, bez nových save polí a bez zmeny formátu. Hostiteľská simulácia naďalej udeľuje skeny a výťažnostné bonusy.
- Cielené overenie dopĺňa testy prínosu skenu, obmedzenia bonusu na správny bióm a postupu kampane cez všetkých päť skenov. Nasleduje CI a Pages kontrola.
- Commits: definície odmien v biómoch `07de46faa3bd0bba88511796208bbbfd54849703`; výpočet výťažnosti `a896b3a7f59e05a13e6662a0686e3c4df761c7ed`; kampaňová kapitola `9aacaa014c1da76060738d273367658d7be8f433`; výskumné UI `c6fa89257908ce68dcf85c42e67d658cac507277`; prieskumné testy `40bde0ab04570207a3a329269e7a0d87942f7daa`; kampaňové testy a opravy `30a037f6bb46f510e21e4f86cbfee33c5034d287`, `9cc5c98a6620c65c247fa59427a454eff10b5e64`, `51440ee4810bf0ca912c85aa3fc94d211bb9793f`, `08174d4c2437de9667c5a5aff16d5ea64bab26d2`.
- CI run `48469279485` úspešný (135/135 hlavných testov + 2/2 relay testov); GitHub Pages deployment run `48469278457` úspešne dokončený pre commit `08174d4c2437de9667c5a5aff16d5ea64bab26d2`.
- Stav: implementované, cielené testy úspešné a nasadenie potvrdené.


## 81. Archeologické lokality – päť jedinečných ruín AETHEL-4
- Nahradené pôvodné generické kruhové značky piatimi odlišnými siluetami priamo v izometrickom svete: železitý archív s rozpadnutým nosníkom (Rustlands), komunikačný relé s parabolou (Copper Dunes), kryštálové laboratórium obklopené prizmatickými ihlami (Silicon Highlands), opustená čerpacia stanica s nádržami a ramenom pumpy (Carbon Basin) a čadičový trezor s kruhovými pancierovými dverami (Volcanic Rift).
- Každá lokalita má spoločnú základňu a tieň, vlastnú biome paletu, jemný pulz a názov priamo na mape. Siluety sú kreslené z jednoduchých Canvas tvarov, bez externých obrázkov a bez nových asset súborov; ostávajú deterministické a lacné na vykreslenie.
- Vizuálny stav zodpovedá skutočnému stavu uloženému v hre: jantárová značka označuje neobjavenú ruinu, sivý akcent obnovenú lokalitu a azúrový sken vedecky zmapovanú lokalitu. Žiadne zmeny pravidiel objavovania, odmien ani save formátu.
- Výskumná konzola obsahuje kompaktný archív všetkých piatich lokalít s ich názvom, biómom a stavom (neobjavená / obnovená / vedecky zmapovaná). Hráč tak môže sledovať archeologický postup bez hľadania informácie v dlhom texte.
- Rozsah bloku je zámerne obsahový a prezentačný: posilňuje ruiny a identitu piatich biómov v existujúcej kampani, nepridáva novú mechaniku ani ďalší systém správy.
- Commits: päť siluet ruín `45a75c92cd1d1b8efd136eec81f0fd0144623070`; názvy lokalít na mape `f01bd468153b3aff98a07924b51a496654f4ebbc`; archív lokalít vo výskume `613403ca6a0a8048d6dbcc89522db13581a2f8e9`.
- CI run `48470051904` úspešný; GitHub Pages deployment run `48470051138` úspešne dokončený pre commit `49a182dab07b70f4f86692f05cbc11fe7fbd6ef0`.
- Stav: implementované, CI úspešné a herná verzia s blokom 81 nasadená.


## 82. Charakteristické geologické dominanty piatich biómov AETHEL-4
- Každý bióm dostal jednu väčšiu, ľahko rozpoznateľnú geologickú dominantu priamo v hernom svete: vrstvený železitý monolit (Rustlands), dvojitý vetrom vyhĺbený medený oblúk (Copper Dunes), vysoký prizmatický hrebeň (Silicon Highlands), zhluk rašelinových koreňov a výduchov (Carbon Basin) a rozštiepený čadičový zub so žeravou puklinou (Volcanic Rift).
- Dominanty dopĺňajú existujúce dlaždicové motívy, ložiskové povrchové signály a päť archeologických ruín; nenahrádzajú ich ani nemenia rozloženie surovín. Každý útvar má vlastnú siluetu a materiálovú paletu, takže identita biómu je čitateľná aj pri oddialenej kamere.
- Objekty sú kreslené Canvas primitívami na piatich pevných súradniciach mapy, zobrazujú sa až po odomknutí príslušnej oblasti a nevyžadujú asset súbory, nové save polia ani ďalšiu hernú mechaniku. Jemný pulz sa používa iba na detailoch rašeliniska a lávovej pukliny; bez particle slučiek a bez zásahu do simulácie.
- Zmena: renderer 640799748860a9d414e01f3c9eb1d8ae77995ae6.
- Stav: implementované; CI a GitHub Pages deployment pre herný commit sa vyhodnocujú. Ide o obsahové dokončenie prostredí v rámci existujúceho plánu, nie o rozšírenie rozsahu hry.


## 83. Atmosféra prostredia podľa aktuálneho biómu
- Herná obrazovka teraz dostáva jemné ambientné detaily podľa biómu, v ktorom stojí hráč: železitý prach v Rustlands, nízke pieskové prúdy v Copper Dunes, kryštálové záblesky v Silicon Highlands, pomaly sa vznášajúce spóry v Carbon Basin a tepelné vlnky nad Volcanic Rift.
- Efekty sa automaticky menia pri prechode medzi zónami a dopĺňajú existujúce denné svetlo a počasie. Nepridávajú nový herný systém, položky do save ani fyzikálne častice; deväť jednoduchých kresliacich prvkov sa počíta priamo v rendereri, bez samostatných objektov a časovačov.
- Vizuálna vrstva je zámerne jemná, aby neprekryla hráča, budovy, ložiská ani dotykové ovládanie na tablete. Nezasahuje do simulácie ani do online synchronizácie.
- Zmena: renderer `1f9a69d808072413407eaa3f1920203bb9b678ba`.
- Stav: implementované; CI a GitHub Pages deployment sa vyhodnocujú.


## 84. Praktický terénny sprievodca piatimi biómami a expanziou
- Sprievodca v hre dostal samostatnú kartu **Biómy** s praktickým prehľadom piatich prostredí AETHEL-4. Pre každý bióm vysvetľuje jeho sektor, charakteristické suroviny a existujúce bonusy ťažby, vplyv počasia/terénu a názov ruiny, ktorú hráč môže preskúmať.
- Sprievodca vysvetľuje aj trvalú odmenu vedeckého skenu (+5 % na vzácnu surovinu biómu) a úlohu expedícií. Doplnil som presné ceny odomknutia sektorov: Copper Dunes 220 CR, Silicon Highlands 360 CR, Carbon Basin 450 CR, južný priemyselný sektor 520 CR a Volcanic Rift 900 CR. Výslovne rozlišuje šesť sektorov a päť unikátnych biómov – južný sektor patrí do Rustlands.
- Obsah je odvodený z aktuálnych definícií planéty a existujúcich výpočtov v simulácii; nemení ekonomiku, pohyb, ťažbu, kampaň, save ani multiplayer. Cieľom je zlepšiť plánovanie expanzie a vysvetliť už implementované rozdiely bez pridávania novej mechaniky.
- Commits: terénny sprievodca `4f943c4d797eb6d1277e8ba2382078cf11740c4c`; ceny a plánovanie sektorov `0c4d0bac9cd9a4a07aba2a67d5df9edae2b7f5ad`.
- Stav: obsah zapracovaný; automatická CI a GitHub Pages kontrola sa vyhodnocujú.


## 85. Hráčska postava – čitateľná silueta skafandra a pohybové animácie
- Základný kruhový indikátor inžiniera bol nahradený detailnejšou Canvas siluetou skafandra: helma s priezorom, hrudný pancier a identifikačný panel, batoh, ruky, nohy a kontaktné tiene. Farby zostávajú odlíšené pre lokálneho hráča a spoluhráča; profesijné farby kolonistov naďalej používajú tú istú kresliacu funkciu.
- Animácia chôdze teraz strieda kroky a protismerný pohyb rúk, pri práci sa zdvíha predná ruka a existujúci indikátor postupu ťažby zostáva zachovaný. Orientácia celej postavy sleduje aktuálny smer hráča/spoluhráča.
- Zmena je výhradne prezentačná v `Render/renderer.js`: bez nových assetov, entít, save polí, fyziky či sieťových správ. Kreslenie používa existujúci čas renderera a Canvas primitívy, takže nevytvára samostatné animátory ani časovače.
- Commit rendereru: `f03103385d7c2d0ac5b1ac2e3035a78d26b02253`.
- Stav: implementované; čaká sa na CI a GitHub Pages kontrolu. Po nasadení treba vizuálne skontrolovať veľkosť postavy pri rôznych úrovniach priblíženia na tablete.


## 86. Jedinečné priemyselné siluety hlavných výrobných budov
- Šesť kľúčových výrobných objektov už nepoužíva iba farebný štvorček a skratku. V rendereri majú vlastné čitateľné tvary: vrták s centrálnou hlavou, generátor s ventilačnou mriežkou a indikátorom, tavná pec so žeravou komorou, rafinéria s dvojicou nádrží a potrubím, assembler s lisovacím piestom a jadrový reaktor s ochranným prstencom a dvoma chladiacimi komínmi.
- Zdieľaná priemyselná základňa, horná skosená hrana, bočný panel, podstavcové kontrolky a tieň držia vizuálnu jednotu; farebné akcenty a jemné pulzy odlišujú funkciu strojov. Výber budovy má stále jasný svetlý obrys.
- Zmena je prezentačná v `Render/renderer.js`; nemení výrobné cykly, výkon, kolízie, umiestnenie, save dáta ani sieťovú simuláciu. Pásy, rozdeľovače, zlučovače a ostatné pomocné budovy si zachovávajú doterajšie vykreslenie.
- Commit rendereru: `d6486c1a0f578f1060e57a9d176350a9ca2e5074`.
- Stav: implementované; čaká sa na CI a GitHub Pages kontrolu. Kontrola na tablete má overiť čitateľnosť strojov pri bežnom aj oddialenom zobrazení.


## 87. Pohyb materiálov a vizuálne dokončenie dopravníkov
- Dopravníkové pásy dostali priemyselnejšie spracovanie povrchu: tmavé vodiace lôžko, priečne valčeky a jemné smerové pohyblivé značky. Pohyb sa odvodzuje výhradne z existujúceho render času, takže nevznikajú nové simulačné entity ani časovače.
- Materiál na páse je vykreslený ako malý hranatý prepravovaný kus s tieňom a svetelným odleskom; jeho poloha naďalej presne vychádza z existujúceho simulačného progressu. Rýchlosť a smer hry sa nemenia.
- Rozdeľovač a zlučovač teraz zobrazujú materiál čakajúci v ich existujúcom bufferi. Jemné nadvihnutie položky zlepšuje čitateľnosť toku bez zmeny pravidiel smerovania, filtrov alebo kapacít.
- Úprava je sústredená v `Render/renderer.js`; nemení logistickú simuláciu, save dáta, multiplayerové správy ani ekonomiku. Používa existujúci `animationTime` a Canvas kreslenie, s orezaním valčekov do dlaždice.
- Herný commit: `923e370e857eeebeab30577f063657c27249f3e0`.
- Stav: implementované; CI a GitHub Pages deployment sa vyhodnocujú. Na tablete treba skontrolovať čitateľnosť pásov a veľkosť materiálov pri bežnom aj oddialenom zobrazení.


## 88. Finále kampane AETHEL-4 – obrazové a zvukové potvrdenie
- Po dosiahnutí existujúceho stavu `planetCompleted` sa nad herným svetom zobrazí kompaktný banner „AETHEL-4 • MISIA DOKONČENÁ“ s potvrdením obnovy planéty. Banner má jemný pulzujúci azúrový obrys, rešpektuje šírku obrazovky a neblokuje ovládanie ani hernú plochu.
- Pridaná samostatná zvuková fanfára kampane. Spúšťa sa pri zmene stavovej správy iba vtedy, keď text signalizuje dokončenie misie/obnovu planéty; existujúce nastavenie hlasitosti a stlmenia sa rešpektuje.
- Úpravy: `Render/renderer.js` commit `ff89bd41ef827fcbe7bc9525dd135e3f9392f1c1`; `Core/audio.js` commit `0bd038e1e8b218f8bd7ed2929e528c69349e9545`; `main.js` commit `7e3c7a1baf7bb79bc2fab0a83de7de3ef4bf0b97`.
- Blok uzatvára existujúcu kampaň AETHEL-4 prezentačne; nemení jej podmienky, odmeny, postup, save dáta ani sieťovú synchronizáciu. Nepridáva novú mechaniku.
- Stav: implementované; CI a GitHub Pages deployment sa vyhodnocujú. Treba skontrolovať banner aj fanfáru po dokončení kampane a pri stlmenom zvuku.


## 89. Optimalizácia vykresľovania a pozastavenie pri prepnutí aplikácie
- Na zariadeniach s dotykovým/coarse pointer ovládaním sa rozlíšenie herného canvasu obmedzí na DPR 1.5 namiesto doterajšieho maxima 2. Znižuje sa tým počet vykresľovaných pixelov pri zachovaní mierky CSS rozhrania; desktop si ponecháva limit 2.
- Herná slučka pri skrytej karte alebo prepnutí Chrome do pozadia nevykonáva simuláciu, renderovanie, synchronizáciu UI ani časovač ukladania. Po návrate pokračuje ďalším snímkom s bezpečne obmedzeným časovým krokom, bez dobiehania času stráveného na pozadí.
- Úprava je v `main.js`; nemení pravidlá simulácie počas aktívnej hry, rýchlosť výroby, save formát, sieťové správy ani ovládanie. Cieľom je znížiť záťaž GPU na tabletoch a zabrániť nečakanému posunu hry pri návrate do Chrome.
- Herný commit: `36705e8a7b4ae8dbe353e5c466975fbaae343ee0`.
- Stav: implementované; CI a GitHub Pages deployment sa vyhodnocujú. Na tablete treba porovnať ostrosť pri DPR limite 1.5 a overiť, že po prepnutí aplikácie hra nepokračuje na pozadí.


## 90. Hrateľné nastavenia grafiky
- V hlavnom menu → Nastavenia pribudla voľba kvality grafiky: **Výkon**, **Vyvážená** a **Vysoká**. Voľba mení limit rozlíšenia canvasu (DPR 1 / 1,5 / 2) a po zmene sa canvas okamžite prepočíta; nejde iba o textovú predvoľbu.
- Pribudol prepínač atmosférických efektov. Vypnutie odstráni ambientné častice a jemné pohybové detaily piatich biómov, pričom terén, objekty, budovy a herná simulácia zostávajú nezmenené.
- Nastavenia sa ukladajú samostatne do localStorage, nezávisle od uložených pozícií, a obnovia sa po opätovnom spustení hry. Predvolené nastavenie je Vyvážená kvalita a zapnutá atmosféra.
- Zmenené súbory: `Core/graphics-settings.js`, `Ui/menu-v2.js`, `index.html`, `main.js`, `Render/renderer.js`, `style.css`.
- Blok je súčasťou dokončenia grafiky a optimalizácie pre tablety; nepridáva hernú mechaniku ani nemení save formát, ekonomiku či multiplayer.
- Commits: nastavenia `4750142accd30735ba6e92af094ef9d883b3e542`; zapojenie a UI následne v histórii repozitára.
- Stav: implementované; CI a GitHub Pages deployment sa vyhodnocujú. Treba otestovať prepínanie všetkých troch profilov na tablete, návrat do hry a zachovanie voľby po obnovení stránky.


## 91. Obnova Co-op spojenia po výpadku siete
- Klient si počas aktívnej Co-op relácie uchová kód miestnosti a pri zatvorení P2P dátového kanála alebo definitívnom zlyhaní ICE automaticky spustí opätovné pripojenie.
- Obnova používa existujúcu cestu pripojenia: najprv WebRTC P2P a pri neúspechu existujúci HTTP/SSE relay. Po návrate do viditeľnej karty sa kontroluje stav klientského spojenia a prípadne sa spustí rovnaký proces obnovy.
- Opakovanie používa rastúci odstup 1, 2, 4 a 8 sekúnd (s horným limitom 8 sekúnd), aby výpadok nespôsobil nekonečnú rýchlu sériu pokusov. Po úspešnom spojení sa počítadlo vynuluje.
- Manuálne odpojenie zruší čakajúci reconnect a vymaže uložený kód miestnosti; hra sa teda sama znovu nepripojí po tom, čo hráč zvolí odpojenie.
- Pridané cielené testy plánovania, rastúceho intervalu a zrušenia reconnectu v `tests/coop-security.test.js`.
- Zmenené súbory: `Coop/coopManager.js`, `tests/coop-security.test.js`.
- Commits: reconnect `7d278267706f6320c7e0433cc31df1c6d9843159`; P2P/ICE a relay obnova `254d32173bd46edac4c5405cce4cbd30d34e99b6`; testy `feea76d90964fd196b4faf0535ecbfa4b049011a`.
- Stav: implementované; CI a GitHub Pages deployment sa vyhodnocujú. Reálne overenie na dvoch zariadeniach pri vypnutí/zapnutí Wi-Fi zostáva potrebné; serverový relay je pamäťový proces a pri reštarte hostingu sa miestnosť stratí.


## 92. Obnova Co-op relácie na strane hostiteľa (HTTP/SSE relay)
- Hostiteľ teraz pri definitívnom zavretí svojho relay streamu plánuje automatické obnovenie rovnakej miestnosti. Používa existujúci kód miestnosti a autentifikačný token, s odstupmi 1, 2, 4 a 8 sekúnd; po úspešnom obnovení sa počítadlo vynuluje.
- Pri opätovnom pripojení hostiteľa server zachová existujúci záznam miestnosti a oznámi klientovi udalosť `host_restored`. Klient obnoví stav relay spojenia a odošle pohybový heartbeat; hostiteľ dostane existujúce `peer_join` oznámenie a odošle aktuálny autoritatívny snapshot.
- Počas krátkeho výpadku klient zostáva v miestnosti; ak sa hostiteľ vráti skôr než vyprší životnosť miestnosti, nie je potrebné vytvárať nový kód ani ručne pripájať hosťa. Reštart serverového procesu naďalej znamená stratu pamäťových miestností a tokenov – táto zmena to neskrýva ani nerieši trvalým úložiskom.
- Manuálne odpojenie ruší čakajúci hostiteľský retry. P2P hostiteľské spojenie naďalej používa existujúci PeerJS reconnect.
- Pridané cielené testy rastúceho intervalu hostiteľského retry a jeho zrušenia pri odpojení.
- Zmenené súbory: `Coop/coopManager.js`, `server.js`, `tests/coop-security.test.js`.
- Commits: hostiteľská obnova `28b60e2e9639517fbf90bb915208dae90dfd918c`; serverová udalosť obnovenia `381c37137ff3bef528951bb274aa1a2479039f86`; cielené testy `7611b736d939332a4dfae4ceda299cd6823588bb`.
- Stav: implementované; CI a GitHub Pages deployment sa vyhodnocujú. Reálne overenie prerušenia Wi-Fi na dvoch zariadeniach zostáva potrebné.


## 93. Plynulejší pohyb a odľahčenie Co-op relay prenosu
- V `Coop/coopManager.js` sa vzdialený hráč vykresľuje cez plynulé približovanie pozície k poslednej prijatej sieťovej pozícii. Autoritatívny cieľ `targetX/targetY` zostáva oddelený a naďalej sa používa na serverové/hostiteľské kontroly pohybu a vzdialenosti; interpolácia mení iba zobrazovanú pozíciu.
- Relay prenos pohybu už nehádže všetky pakety, ktoré prídu počas prebiehajúceho HTTP POST. Uchováva najnovšiu čakajúcu pozíciu a po dokončení aktuálnej požiadavky odošle iba tento najnovší stav. Tým sa obmedzí front zastaraných pozícií pri vyššej latencii; nevytvára sa neobmedzený rad požiadaviek.
- Pri odpojení sa čakajúca relay pozícia vymaže.
- Pridané testy: konvergencia zobrazovanej pozície k cieľu a zlúčenie viacerých čakajúcich relay pohybov na posledný paket.
- Zmenené súbory: `Coop/coopManager.js`, `tests/coop-security.test.js`.
- Commits: interpolácia a coalescing `c401c4b21d5403b16e6fc2299bedadf444e8dfa2`; testy `d1268de02fcd5ee6a97adc1e2413ca864613be3b`; vyčistenie čakajúceho paketu pri odpojení `e155b469781db27cda936ccd0633611055b61e90`.
- Stav: implementované; CI a Pages sa vyhodnocujú. Reálne porovnanie P2P/Relay a test latencie na dvoch zariadeniach zostáva potrebné. Interpolácia zlepšuje vizuálnu plynulosť, ale neodstraňuje fyzickú latenciu siete.


### Blok 94 — Adaptívne vyhladzovanie pohybu pri kolísavej sieti
- V Co-op prijímaní pohybových paketov sa priebežne odhaduje priemerný interval a jitter (exponenciálne vyhladzovanie); hodnoty sú iba dočasné runtime údaje vzdialeného hráča.
- Vizuálne približovanie vzdialeného hráča dynamicky znižuje rýchlosť dobiehania cieľa pri vyššom jitteri (rozsah follow rate 9–18), čím tlmí náhle zmeny pri nepravidelnom príchode paketov. Autoritatívne cieľové súradnice, hostiteľské kontroly pohybu a sieťový protokol zostávajú nezmenené.
- Pridaný cielený test, ktorý simuluje pravidelný a následne oneskorený paket a overuje jemnejšie vyhladzovanie pri jitteri.
- Zmena nerieši fyzickú latenciu ani stratu paketov; môže zvýšiť vizuálne zaostávanie za vzdialeným hráčom pri nestabilnej sieti. Reálne porovnanie na dvoch zariadeniach zostáva potrebné.

## Kompletný audit pred vydaním — priebežný záznam (10. 12. 2026)
- Rozsah auditu: kampaň AETHEL-4 a postup kapitol, päť biómov a vzácne suroviny, produkčné reťazce a logistika, ekonomika a výskum, uložené pozície a migrácie, kolónia/drony/expedície, Co-op P2P/relay a obnova spojenia, UI/dotykové ovládanie, audio/grafika/výkon, build a nasadenie.
- Prvé zistenie: pôvodný .github/workflows/ci.yml spúšťal len vybraný zoznam testov a vynechával viaceré existujúce testovacie súbory (biómy, expedície, prieskum, klinika, bývanie, infraštruktúra, rekreácia, logistická profesia a výskum vzácnych surovín). Zelené CI preto nepokrývalo celú testovaciu sadu.
- Oprava auditu: CI teraz spúšťa npm test (node --test) a tým automaticky zahrnie všetky tests/*.test.js; kontrola syntaxe a statický build zostávajú samostatnými krokmi.
- Commit zmeny CI: 22756c86a507910f9823ebedf3074ad83b095412.
- Stav: audit prebieha. Výsledky úplnej testovacej sady a ďalšie zistenia sa doplnia po dokončení workflow; zatiaľ sa nevyhlasuje release-ready stav.
### Zistenia a opravy z prvej fázy kompletného auditu
- CI workflow bol zúžený na pevný zoznam súborov; testy biómov, prieskumu, expedícií, časti kolónie a dronov sa vôbec nespúšťali. Workflow teraz používa npm test / node --test a objaví všetky testy automaticky.
- Rozšírený beh odhalil zastarané testovacie predpoklady: staré časy receptúr, nesprávne vybrané ložiská mimo príslušného biómu, očakávania pred aktuálnymi cenami a chýbajúce odomknutie sektorov alebo mock localStorage. Testy boli zosúladené s aktuálnymi pravidlami a dátami.
- Skutočná chyba: pri nedostatku potravín sa súčasne uplatnila aj penalizácia za preplnené bývanie. Morálka tak klesala viac, než stanovuje pravidlo. Bývanie teraz upravuje morálku iba po úspešnom potravinovom upkeep cykle.
- Skutočná chyba: prekrývajúce sa hranice južného sektora a Vulkanickej rokliny mohli priradiť ložisko alebo hráča k nesprávnemu biómu. Výber zóny teraz uprednostňuje najmenšiu presnú oblasť pred širším susedným sektorom; rovnaké pravidlo platí pre ťažobné bonusy aj pohybové modifikátory.
- Skutočná chyba: klientský SSE heartbeat zapisoval doslovné spätné lomky namiesto platných nových riadkov. Hostiteľ aj klient teraz používajú spoločnú funkciu writeSseHeartbeat; pribudol test správneho SSE komentára.
- Po prvej aktualizácii testov sa počet neúspešných testov znížil z 19 na 3, potom na 1 (iba nepresná rovnosť desatinného čísla) a teraz sa používa tolerancia pre floating-point výpočet. Finálny beh úplnej sady pre commit aa4cd74 ešte čaká na výsledok.
- Zmeny auditu: CI 22756c86; relay heartbeat 99b656c3 a test 3966b0cb; morálka a zóny 8e31927b, eca4f220, 89aeeeaf; aktualizácia testov v commitoch f06978b8, 50a70a84, 60704e9d, 34e36a93, 94f534b3, 49a57ff2, 4930d557, 57e02f24, 455da639, aa4cd74a.
- Zostávajúce manuálne overenia: tablet/Chrome (orientácia, dotykové ovládanie, safe-area, čitateľnosť a výkon pri troch grafických profiloch), reálny P2P aj relay Co-op na dvoch zariadeniach pri výpadku Wi-Fi, prehratie kampane od začiatku do konca a zvukové správanie po obnovení karty. Automatické Node testy tieto kontroly nenahrádzajú.
- Audit UI/renderera nemá v projekte samostatné browser/E2E testy; build overuje syntax, importy a existenciu assetov, nie reálne vykreslenie a interakcie v Chrome. Toto zostáva otvorenou release kontrolou.
- Stav: audit pokračuje; hra sa zatiaľ neoznačuje ako release-ready.
### Výsledok automatizovanej kontroly
- Úplná testovacia sada: 234/234 úspešných (Node.js test runner); JavaScript syntax kontrola úspešná; statický build úspešný a overil 25 JavaScript modulov.
- CI run: 48480827548 — success pre herný/testovací commit aa4cd74a5bd9eba28d90765e80e95c4f2fd2daa5.
- Zostáva potvrdiť opakovaný CI a GitHub Pages deployment pre finálny auditový commit tejto fázy.
- Ďalšia release medzera z kontroly audia: Core/audio.js obsahuje procedurálne jednorazové UI, ťažobné, výskumné, strojové a poveternostné zvukové cue a ovládanie hlasitosti/stlmenia, ale neobsahuje hudobnú slučku ani samostatnú ambientnú zvukovú vrstvu. Keďže hudba/ambient sú v dohodnutom release rozsahu, treba ich pred vydaním buď doplniť, alebo explicitne zúžiť release scope; zatiaľ sa zvuk nepovažuje za kompletne hotový.
- Browser/E2E testy pre renderer, UI a tabletové dotykové interakcie v repozitári nie sú; Node testy a build preto nepreukazujú vizuálnu správnosť, čitateľnosť ani výkon v skutočnom Chrome.
### Druhá fáza auditu — mobilné ukladanie a navigácia späť
- Skutočná chyba ochrany save slotov: handler `pagehide`/`visibilitychange` v Ui/mobile.js volal `saveGame(state)` bez slotu, takže vždy zapisoval do slotu 1 bez ohľadu na aktívny slot. Opravené odovzdaním getteru aktívneho slotu z main.js; automatické mobilné uloženie teraz používa aktuálny slot.
- Skutočná chyba navigácie: `handleBack()` hľadal neexistujúce tlačidlo `btn-menu-close`, hoci hlavné menu používa `btn-menu-toggle`. Android/browser Back preto nevedel zavrieť otvorené hlavné menu. Opravený cieľ a pridaný test.
- Pridané testy v tests/mobile-save.test.js: uloženie pri pagehide do aktívneho slotu bez prepísania slotu 1 a zatvorenie hlavného menu cez Back.
- Commits: mobilný slot `6282b1fd`; napojenie aktívneho slotu `cfdfaf23`; Android Back `2831442a`; regresné testy `fe387f45`, `a77fa1d9`.
- CI pre commit a77fa1d9: 236/236 testov úspešných, syntax kontrola a build úspešné (25 JS modulov). GitHub Pages deployment sa ešte overuje.
- Stav: audit pokračuje. Manuálne tabletové a dvojzariadeniové Co-op skúšky zostávajú mimo automatizovaného Node testovania.
### Tretia fáza auditu — kampaň, finálny reaktor a integrita výrobných dát
- Preverená postupnosť kampane: kapitoly 0–7 nadväzujú na odomknutie základnej automatizácie, štyri fázy štartovacieho modulu, výskumné míľniky, obchodné kontrakty, odomknutie sektorov, štyri vzácne ťažobné stanovištia, päť vedeckých skenov a aktiváciu jadrového reaktora. Z dostupných definícií a kontrol sa nenašiel chýbajúci krok, ktorý by blokoval postup.
- Preverené kritické výrobné reťazce finále: energetický kryštál → energetické jadro → kryštálový kondenzátor; urán → uránový pellet + titánový ingot → uránové články. Vstupy aj výstupy majú definície v ITEMS a príslušné výrobné recepty.
- Skutočná chyba používateľského rozhrania: pri viacerých reaktoroch HUD zobrazoval palivo prvého postaveného reaktora, aj keď bol vypnutý a iný reaktor bol aktívny. HUD teraz uprednostňuje prevádzkyschopný reaktor a z neho zobrazuje stav paliva/kondenzátora. Commit `0d43dd20cc3dd40e7eabedea2b6690adde776bf8`.
- Pridaný regresný test pre viac reaktorov: `tests/campaign.test.js`, commit `aecfdd559d6a5d6a86651b01249b18b91314cfdd`.
- Pridaná dátová kontrola kampane a výroby: recepty odkazujú iba na existujúce položky, fázy štartovacieho modulu, výskum a zákazky majú platné materiály a päť biómov/štyri vzácne outposty majú platné ruiny, odmeny a ložiská. Súbor `tests/campaign-data-integrity.test.js`, commit `09639b22b117b5cc50efb293d74cb826eb026668`.
- Automatické overenie po HUD oprave: CI run `48481653118` úspešný. Úplná sada po pridaní dátovej integrity sa ešte vyhodnocuje.
- Ekonomika: odmena zákazky je definovaná ako 120 % hodnoty bežného predaja, čo zodpovedá zámeru obchodnej prémie; opakované zákazky zvyšujú počet dokončení, ale identifikátor typu zákazky sa pre kampaň počíta iba raz. Zatiaľ nebol potvrdený konkrétny exploit ani nemožná receptúra; ekonomické tempo treba ešte overiť hraním dlhšej kampane, nie iba statickým prepočtom.
- Stav: kampaňové a dátové kontroly pokračujú. Statická kontrola nepreukazuje, že päťhodinová kampaň je v praxi vyvážená alebo že všetky kroky sú intuitívne na tablete.

### Audit výroby, logistiky a energetickej siete (10. 12. 2026)
- [x] Skontrolovaný tok surovín cez pásy, rozdeľovače, zlučovače, sklady, tavnú pec, rafinériu, lis a jadrový reaktor. Existujúce cielené testy už overujú nezávislosť prenosu od poradia budov, správne vstupné smery, rotáciu všetkých štyroch smerov, priechod plnej výrobnej linky a zachovanie všetkých položiek pri plnom sklade.
- [x] Potvrdené spätné riadenie toku: plný sklad zastaví ďalší prenos bez straty položiek na páse; po uvoľnení kapacity sa položky doručia. Zablokovaný výstup rozdeľovača drží položku vo vyrovnávacej pamäti namiesto jej zahodenia.
- [x] Skontrolovaná energetická bilancia: generátor sa opiera o aktívnych spotrebiteľov, nečinné stroje neťahajú výkon a pri nedostatočnej výrobe sa výkon strojov proporcionálne spomalí cez powerEfficiency. Reaktor vyrába iba pri vloženom uránovom článku a kryštálovom kondenzátore; urán sa spotrebúva v 30-sekundových cykloch.
- [x] Zistené pokrytie testami pre nulovú výrobu, preťaženie siete, reaktorové palivo, opotrebovanie strojov a úplne nefunkčné generátory. V tejto fáze sa nenašla potvrdená chyba, ktorá by odôvodňovala zmenu herných pravidiel; ceny, spotreba ani rýchlosti preto neboli menené.
- [ ] Zostáva manuálne overiť čitateľnosť stavu nedostatku energie, plný výstup a zaseknutý tok v HUD na tablete. Automatické testy potvrdzujú zachovanie dát, nie to, či hráč príčinu zastavenia intuitívne pochopí.
- [ ] Pri súvislom hraní preveriť, či reálna veľká továreň poskytuje dostatočnú rezervu výkonu a či údržba/opravovanie nevyvoláva nečakané kaskádové zastavenie výroby.
- Záver tejto fázy: existujúce jadro logistiky a energetiky má dobré automatické pokrytie; ďalší zásah má vychádzať z pozorovateľného problému pri hraní, nie z pridávania ďalšej mechaniky alebo samoúčelného rozširovania testov.


### Oprava diagnostiky výrobných liniek
- [x] Odstránené falošné hlásenie nedostatku energie pri stroji, ktorý nemá vstupnú surovinu alebo už má plný výstup. Diagnostika teraz najprv vyhodnotí skutočnú pripravenosť výrobného cyklu a energetický problém priradí až stroju, ktorý má čo spracovať.
- [x] Zachované prioritné hlásenia poruchy, plného výstupu a chýbajúceho vstupu; pri aktívnom stroji a preťaženej sieti sa naďalej zobrazuje nedostatok energie.
- [x] Regresný test pokrýva súčasne nečinný stroj bez vstupu a aktívny stroj počas nedostatku energie.
- [ ] Vizuálne overiť čitateľnosť diagnostiky na tablete Chrome; automatický test neoveruje zalamovanie a veľkosť textu na dotykovej obrazovke.


### Expedície — bezpečné vyzdvihnutie návratovej zásielky
- [x] Odstránený nebezpečný fallback pri vyzdvihnutí expedície: neznáme alebo poškodené `missionId` už nevyplatí odmeny misie `signal`. Zásielka zostane v stave `ready`, stav kreditov a HUB skladu sa nemení a hráč dostane zrozumiteľnú správu.
- [x] Pridaný regresný test simulujúci poškodené ID misie; overuje, že nevzniknú cudzie kredity ani suroviny a zásielka sa nestratí.
- [x] Platné expedície nemenia náklady, trvanie, riziko počasia ani odmeny.
- [ ] Zostáva fyzicky prejsť všetkých päť typov expedícií na tablete a overiť čitateľnosť rizika počasia, stavu návratu a vyzdvihnutia.


### Ruiny a vedecký prieskum — bezpečná obnova uloženého stavu
- [x] Potvrdené prepojenie piatich ruín s piatimi biómami, kapitolou 6, archívnymi dátami pre Termálnu ochranu a trvalými +5 % bonusmi na charakteristické vzácne ložiská.
- [x] Opravené načítanie ruín: definície lokality z `Data/planets.js` (súradnice, bióm, odmena, korisť a príbeh) sa už nedajú prepísať obsahom uloženia. Ukladá sa a obnovuje iba stav `discovered` a platná voľba `survey`/`recover`; nepravdivé typy a nepodporované voľby sa normalizujú bezpečne.
- [x] Regresný test simuluje poškodené uloženie s pozmenenými súradnicami, odmenou a korisťou a overuje, že sa obnoví oficiálna definícia ruiny, pričom platný vedecký sken zostane zachovaný.
- [x] Bez zmeny cien, odmien, výskumných požiadaviek alebo kampane.
- [ ] Zostáva manuálne overiť na tablete čitateľnosť výberu Obnova materiálu/Vedecký prieskum a dokončiť kapitolu 6 v reálnom hraní.


### Expedície — bezpečné uloženie rozbehnutej výpravy
- [x] Opravená normalizácia `expeditionPad` pri načítaní: poloha a rozmery expedičného centra sa vždy obnovujú z oficiálneho stavu hry, nie z uloženého JSON.
- [x] Stav misie sa obnovuje cez povolené polia a bezpečné limity: status, ID misie, zostávajúci čas, trvanie, počet skautov, počasie pri odchode, riziková penalizácia a história dokončenia.
- [x] Platná aktívna výprava pokračuje po načítaní s rovnakým zostávajúcim časom a rizikom; neznáma pripravená zásielka zostane v stave `ready` a naďalej sa bezpečne odmieta namiesto vyplatenia cudzej odmeny.
- [x] Pridané regresné testy pre poškodenú geometriu expedičného centra, zachovanie aktívnej výpravy a neznámu návratovú zásielku.
- [ ] Zostáva manuálne overiť pozastavenie/obnovenie hry počas aktívnej expedície na tablete a čitateľnosť návratového stavu.


### Expedície — bezpečné vyzdvihnutie odmeny v staršom stave
- [x] Pri vyzdvihnutí návratovej zásielky sa teraz najprv inicializuje objekt výskumu a až potom sa zapisujú prípadné archívne dáta. Predtým mohol neúplný/legacy stav bez `research` vyvolať výnimku po začatí vyplácania odmien.
- [x] Pridaný regresný test: pripravená platná expedícia `salvage` sa dá vyzdvihnúť aj pri stave bez objektu `research`; kredity, materiály a počítadlá dokončenia sa zapíšu a misia sa vráti do `idle`.
- [x] Preverené väzby progresu: 3 archívne dáta pre Termálnu ochranu pochádzajú z vedeckých skenov ruín; expedície sa odomykajú až po Termálnej ochrane a odomknutom štartovacom module, preto ich požiadavka na 2 archívne dáta nevytvára cyklickú závislosť. Kapitola 6 priamo vyžaduje skeny všetkých piatich biómov, nie opakovanie expedícií.
- [x] Zistené, že expedície sú voliteľná zásobovacia/odmeňovacia slučka; ich počítadlá sa zatiaľ nepoužívajú ako podmienka kampane. Nepridával som umelé povinné úlohy ani nemenil ekonomiku.
- [ ] Zostáva manuálne overiť ekonomické tempo a užitočnosť odmien počas kompletnej kampane na tablete.


### Kampaň 4–7 — dostupnosť titánu a integrita sektorov
- [x] Preverená výrobná cesta kompozitnej zákazky v kapitole 5: 4 kompozitné panely potrebujú polymér z paliva/ropy a titánové rámy z titánových ingotov.
- [x] Potvrdené, že Vulkanická roklina sa dá odomknúť už počas kapitoly 5 (po prístupe k jej odomykaciemu bodu cez Južný priemyselný sektor); kapitola 6 ju síce uvádza medzi cieľmi, ale nie je technicky zamknutá až do tejto kapitoly. Nejde teda o skutočný soft-lock, ale pôvodné zadanie kapitoly 5 túto dôležitú prípravu nevysvetľovalo.
- [x] Doplnená nápoveda kompozitnej zákazky: vysvetľuje potrebu titánu, odomknutie Južného sektora a následne Vulkanickej rokliny už v kapitole 5.
- [x] Opravená obnova sektorov zo save: uloženie teraz obnovuje iba príznak `unlocked`; súradnice, bióm, cena a prístupový bod sa vždy berú z oficiálnej definície planéty. Predtým mohol poškodený alebo upravený save zmeniť geometriu/cenu sektora a narušiť pohyb aj kampaňové ciele.
- [x] Pridaný regresný test pre zachovanie odomknutia pri obnove oficiálnej geometrie, ceny a biómu sektora.
- [ ] Zostáva manuálne overiť, či hráč v kapitole 5 pochopí potrebu odomknúť Južný sektor a Vulkanickú roklinu, a či ekonomika poskytne 1 420 CR na ich otvorenie bez nepríjemného grindovania.


### Mobilná debug konzola pre hĺbkový audit
- [x] Pridaná malá plávajúca ikona húsenice 🐛 v ľavom dolnom rohu; po dotyku otvorí/zavrie diagnostický panel a neblokuje bežné herné ovládanie.
- [x] Konzola zachytáva `console.error`, `console.warn`, globálne JavaScript chyby, neošetrené Promise rejection a zlyhania načítania zdrojov.
- [x] Zachytáva aj chyby pri inicializácii herných modulov, ktoré sa predtým iba uložili do interného `fatalError`.
- [x] Panel zobrazuje čas, zdroj, úroveň a správu, rozlišuje chyby/upozornenia, uchováva posledných 120 udalostí a umožňuje vymazať alebo skopírovať diagnostiku.
- [x] Pridaný test úložiska diagnostických udalostí a limitu histórie.
- [ ] Konzola neznamená automatickú detekciu každej logickej/hernej chyby. Zobrazuje iba zachytené runtime, konzolové a resource udalosti; doménové kontroly (napr. nesplniteľné questy, zaseknutá výroba, chybná ekonomika) treba dopĺňať explicitnými diagnostickými kontrolami počas auditu.
- [ ] Otestovať na reálnom Chrome tablete: viditeľnosť ikony, otvorenie panelu, kopírovanie schránky a správanie pri otočení obrazovky.


### Oprava syntax chyby v management.js — debug konzola blokovaná parsovaním modulu
- [x] Na základe hlásenia z tabletu lokalizovaná chyba na `Ui/management.js:880`: nový template literal pre panel inteligentných rozdeľovačov obsahoval navyše escapované spätné apostrofy a interpolácie `\`\`` / `\${...}` mimo nadradeného reťazca.
- [x] Opravené delimitery a interpolácie tak, aby sa panel vykresľoval ako platný JavaScript template literal. Chyba parsovania modulu `management.js` zastavila načítanie `main.js` a preto sa nespustila ani debug konzola, ktorá sa inicializuje na začiatku hry.
- [ ] Čaká sa na CI kontrolu syntaxe/testov a Pages nasadenie opraveného commitu; následne overiť ikonu 🐛 v Chrome na tablete.


### Húsenica — nezávislé zobrazenie pri chybe a rozšírená diagnostika (10. 12. 2026)
- [x] Tlačidlo 🐛 a panel diagnostiky sú priamo v `index.html`, nie vytvárané až po načítaní `main.js`. Zostanú dostupné aj vtedy, keď sa hlavný modul alebo niektorý import nepodarí parsovať/načítať.
- [x] Skorý skript v HTML zachytáva chyby skriptov, JavaScriptu a neošetrené Promise rejection a zapisuje ich priamo do statického panelu ešte pred inicializáciou hry.
- [x] `Ui/debug-console.js` preberá existujúce HTML prvky namiesto vytvárania druhej húsenice; importuje aj chyby zachytené pred načítaním modulu a synchronizuje vymazanie histórie.
- [x] Pridaná doménová diagnostika: neplatné číselné hodnoty herného stavu, neplatná pozícia hráča/budovy, záporné alebo nečíselné zásoby inventára, duplicitné ID budov a výrobné úzke miesta (porucha, nedostatok energie, plný výstup).
- [x] Pridané upozornenia na dlhé úlohy hlavného vlákna, ak ich prehliadač podporuje; opakované rovnaké nálezy sa neduplikujú do nekonečna.
- [x] Diagnostika sa spúšťa priebežne každých 8 sekúnd počas aktívnej karty.
- [x] Regresné testy pokrývajú poškodený stav, duplicitné budovy, výrobnú poruchu a deduplikáciu opakovaných hlásení.
- [ ] Zostáva manuálne overiť na tablete Chrome: že húsenica ostáva v ľavom dolnom rohu pri úmyselnej chybe načítania skriptu, že zachytí reálnu výrobnú blokádu a že panel/kopírovanie fungujú v dotykovom režime. Diagnostika nevie automaticky rozpoznať každú hernú chybu; kontroluje konkrétne definované invarianty.

- Implementačné commity tejto časti: HTML fallback `573c321e`, rozšírená diagnostika `5e9bd8cf`, priebežné kontroly `7b2b5853`, regresné testy `7ebafe14`, CSS `ad1a9b35`, statické zachytávanie chýb `39e30e97`, synchronizácia UI `023a55ae` a `58c619b3`, zachovanie skorých chýb `ca9775e4`.


### Oprava nezobrazenej húsenice — vynútená viditeľnosť a cache busting (10. 12. 2026)
- [x] Overené v zdrojovom kóde: debug prvky boli prítomné v HTML, ale CSS sa načítavalo bez verzie URL. Používateľ potvrdil, že ich v nasadenej hre nevidí; stará cache CSS je pravdepodobná, nie potvrdená príčina.
- [x] Pridané kritické inline štýly na koreň húsenice a tlačidlo: fixed pozícia vľavo dole, safe-area odsadenie, vysoký z-index, explicitná viditeľnosť a dotykové ovládanie.
- [x] Pridaný cache-busting query parameter pre stylesheet aj hlavný modul, aby Chrome načítal aktuálne súbory.
- [ ] Čaká na CI a GitHub Pages deployment.
- [ ] Manuálne potvrdiť s používateľom na tablete, že tlačidlo 🐛 je viditeľné a otvorí panel.
- Commit: `7e203c20f385e13af26772beb8fe6fe93bb08b35`.


### Oprava syntax chyby management.js — listener odmeny expedície (10. 12. 2026)
- [x] Opravené nadbytočné uzatváracie `)` v event listeneri `[data-expedition-claim]` na riadku 1162; správne ukončenie volania `addEventListener` je `});`.
- [x] Príčina potvrdená priamo v zdrojovom kóde: parser zastavil načítanie modulu ešte pred spustením hry a debug konzoly.
- [ ] Čaká na CI a GitHub Pages deployment.
- [ ] Po nasadení manuálne overiť štart hry a viditeľnosť húsenice v Chrome na tablete.
- Commit opravy: `6724db76f0a3abffc8fcda8ccccd5dff8b2e7da9`.


### Oprava kopírovania mobilnej debug konzoly (10. 12. 2026)
- [x] Pridaná záložná cesta pre prehliadače, kde Clipboard API chýba alebo je blokované: vytvorenie textového poľa, označenie celého výpisu a pokus o `execCommand("copy")`.
- [x] Ak systémové kopírovanie zlyhá, výpis zostane viditeľne označený v textovom poli, aby ho bolo možné skopírovať podržaním prsta.
- [x] Opravený oddeľovač riadkov výpisu z doslovného `\\n` na skutočné nové riadky.
- [x] CI a GitHub Pages deployment pre commit `2d943fbcc13f5a32de541aa141cd1ff1def3ad6e` úspešné.
- [x] Používateľ potvrdil, že hra aj húsenica fungujú bez chýb; samotné kopírovanie na tablete týmto potvrdením nebolo samostatne izolovane otestované. fallback závisí od podpory systémového výberu textu v prehliadači.
- Commity: `319263a2b6c6ed87b6c58865375863d4a5b9b9bf`, `230308d8ccddd1f755695819dee3e947f569c4af`.


### Kampaň AETHEL-4 — presné počítanie ťažby na strategických ložiskách
- [x] Audit odhalil chybu: ciele kapitoly 6 kontrolovali všeobecný `miner.minedTotal` spolu s aktuálnou polohou vrtáka. Ak hráč najprv vyťažil suroviny inde a potom presunul vrták na ropu/titán/kryštál/urán, mohol sa cieľ splniť bez jedinej vyťaženej jednotky z daného ložiska.
- [x] Simulácia teraz popri celkovom počítadle eviduje aj `minedByDeposit[depositId]`; každá dokončená ťažobná jednotka sa priradí ku konkrétnemu ložisku.
- [x] Ciele ropy, titánu, kryštálu a uránu kontrolujú počítadlo príslušného ložiska, nie súhrnnú ťažbu vrtáka.
- [x] Uloženie hry aj Co-op snapshot prenášajú celý objekt budovy; nová mapa počítadiel preto zostáva súčasťou existujúcej serializácie bez zmeny formátu save.
- [x] Testovacie fixtures kampane aktualizované na per-deposit počítadlá; pridaný regresný test, že 99 jednotiek vyťažených inde nesplní ropný cieľ, aj test samotného prírastku počítadla v simulácii.
- [x] Prvá CI kontrola zachytila zastaraný testovací fixture pre obnovený kryštálový vrták; fixture doplnený o `minedByDeposit.dep_cr_1` v commite `0af0016f7ef62caa0be42b0e674af1b4129e56c4`.
- [ ] Čaká na opakovanú CI a Pages kontrolu po oprave fixture.
- [ ] Manuálne overiť v hre: vyťažiť inú surovinu, presunúť vrták na strategické ložisko a potvrdiť, že cieľ sa dokončí až po prvej jednotke z neho.
- Commity: `4e6c57bc2077a41e4d5d5585650d1e415c6f40dd`, `cbd32e301e477ddd7a0a3c617f8ecc82c14a195e`, `d509389fe30ab4f374d69acec23d14eeeaefdf25`, `1af27f6528742e27bb0e3c9c7d557230517d5471`, `0af0016f7ef62caa0be42b0e674af1b4129e56c4`, `0a4b1b460abcf90966f9d196462fd545e5399a5b`.


## Release audit — hrateľnosť, pohyb a úvodná ekonomika (10. 12. 2026)

### Zistenia z prvého prechodu
- [x] Potvrdené v kóde: kamera sleduje hráča a drží ho približne v strede obrazovky. Pri pohybe preto vizuálne cestuje svet okolo postavy; nejde o kruhovú trajektóriu hráča. Samotné ovládanie však doteraz nemalo alternatívu k joysticku/WASD.
- [x] Potvrdené v kóde: hráč vedel ovládať pohyb iba joystickom alebo klávesnicou; ťuknutie na voľné miesto na mape nespustilo presun.
- [x] Potvrdené v kóde: kolonisti sa vykresľovali na kružnici okolo HUB-u/pracoviska a nad postavou zobrazovali len skratku profesie, nie meno.
- [x] Potvrdené v kóde: servisné a logistické drony boli v mape zobrazené iba ako malé bodové indikátory bez mena a čitateľnej siluety.
- [x] Prvý audit potvrdil, že pôvodné 4 s/jednotku a náklad 8 plátov/8 drôtov/4 uhlia neposkytovali dostatočne dlhý začiatok. Tento pôvodný stav bol následne upravený.
- [x] Nový začiatok používa 8 s ručnej ťažby za jednotku a náklad 40 železných plátov, 40 medených drôtov a 20 uhlia pre Základnú automatizáciu.
- [x] Rozpočet zahŕňa opravu pece, suroviny a ručné spracovanie výskumu, tavenie, zostavenie komponentov a 22 železných rúd na pokrytie rozdielu ceny základných strojov. Model vychádza na približne 21,9 minúty čistej práce; presun po mape, predaj, stavba a obsluha liniek pridávajú ďalší čas.
- [ ] Reálne odohrať nový save od začiatku na tablete a zmerať čas. Cieľ je 20–30 minút aktívnej hry pred prvou plne automatizovanou továrňou; podľa merania doladiť ceny alebo ťažobný čas.

### Pohyb hráča — prvá implementačná časť
- [x] Pridaný presun ťuknutím na voľnú dlaždicu v režime pohybu.
- [x] Cesta sa hľadá cez odomknuté dlaždice a obchádza budovy; neplatný alebo zablokovaný cieľ je odmietnutý.
- [x] Manuálny joystick/WASD okamžite zruší automatický presun a prevezme ovládanie.
- [x] Kolízie pohybu teraz rešpektujú aj HUB, centrálnu pec, expedičný bod a štartovací modul, nielen dodatočne postavené stroje; cesta preto nevedie cez veľké pevné objekty.
- [x] Ošetrené aj staršie uloženia, v ktorých hráč stojí na novej kolíznej ploche: môže sa z nej vyslobodiť joystickom alebo zadaním cieľa; po opustení prekážky platia kolízie normálne.
- [x] Ručná ťažba na tablete už nevyžaduje nepretržité držanie 8 sekúnd: krátky dotyk pridá čas do ťažby, podržanie pokračuje a čiastočný postup sa nestratí pri pustení tlačidla, pokiaľ hráč zostane pri ložisku.
- [x] Úvodný návod a menu Nastavenia teraz vysvetľujú tap-to-move, joystick/WASD aj sčítavanie krátkych dotykov pri ťažbe; pridaný test textu návodu.
- [x] Ťuknutie na vzdialenú budovu alebo pevný objekt teraz hráča navedie na najbližšiu voľnú dlaždicu pri objekte; interakcia sa už nekončí iba hláškou „príď bližšie“. Pridaný test priblíženia k objektu.
- [x] BFS pri hľadaní cesty kontroluje priechodnosť susedných dlaždíc namiesto opakovaného vzorkovania celej hrany pre každý krok; znížená práca na hlavnom vlákne pri pohybe na tablete.
- [x] Správa po oprave pece odvodzuje požiadavky priamo z ceny výskumu, aby sa pokyn a skutočný náklad v budúcnosti nerozišli.
- [x] Na mape sa zobrazuje čiarkovaná trasa a cieľ presunu.
- [x] Pridané testy pre obchádzanie prekážok, odmietnutie uzamknutých cieľov, prevzatie ovládania joystickom a dokončenie cesty bez krúženia.
- [ ] Overiť na tablete v Chrome: ťuknutie na voľné miesto, pohyb cez úzke priechody, obchádzanie pevných objektov, zastavenie pri budove, okamžité prevzatie joystickom, vyslobodenie zo starého uloženia a kumuláciu ťažby krátkymi dotykmi.
- Commity: `78e09989942f5ac0c6445b4da994d7184c009b97`, `5c70d5edeef052aab9474c002ea61fbcd9892fde`, `9f739af6cb53108267e3404b7f2e3450effb9944`, `74bf3795a385d6d44620b3d4a2487e08c00a392e`, `2d5af91acf30207d9b23efe0280a6047d887d599`, `7e7f0a15ad2fedcd24bc3abd9060a156d04116f0`, `fbf01d71acd5ac811763d6d654d7ae2995b0baa6`, `a9a4e6ae16946666228016bf625def46fdff3f4f`, `c2eb8a29e9cc4710cbf715ab3d3835eaec25f5f8`, `4753bfa6f28199b4bf019b0b60308a64ae455890`, `202b27b1f9cb0fdd084407ee7ce0a66f0b6a3a07`, `85aeed05e57ccbfda7cc153f360ae04cadae9ccb`, `f1f2517de8926e7cd7c5f0b5f79835fff52dac8f`, `e319ef26f7230539613f5824f03014a8a3de9cae`, `e3e56af2a692c4b6b1e4718d04aaebd20c9072d2`, `132d19286632f4af51d69c76b9f937f15a06b55c`, `29d8f10673dc2ef537f659a75a472f577fa8f9b9`, `6e72719f96e1a4a86c961d3837f911fa81a81042`, `b7b468aba4dcc7f7fde9f4acf76a5271bb16a1c2`, `29f7036d9741a4095df4fc76ab6b8144a9305cd0`, `9da27a92c296d4a1a4ea05464bc221138bfc1b8d`.

### Roboti a kolonisti — vizuálna čitateľnosť
- [x] Servisné/logistické drony teraz dostávajú vykreslenú 3D-iluzívnu siluetu, pulzujúce rotory, polohu na trase medzi zdrojom a cieľom a viditeľný názov.
- [x] Nové drony dostávajú vlastné volacie mená ISKRA a BLIK; pre ďalšie ID je pripravené bezpečné pomenovanie DRON-03 atď. Mená sa ukladajú v existujúcom poli a zobrazujú sa priamo nad robotom.
- [x] Staršie uloženia s automatickými názvami „Servisný dron 1/2“ sa pri načítaní migrujú na ISKRA/BLIK; používateľské vlastné názvy ostávajú zachované.
- [x] Pridané testy nákupu dvoch dronov a migrácie mien v starom save.
- [x] Kolonisti už neobiehajú pracovisko po kružnici; vizuálne sa presúvajú medzi HUB-om a prideleným pracoviskom a pri stroji majú pracovnú animáciu.
- [x] Menovka kolonistu zobrazuje jeho meno a skratku profesie.
- [ ] Vizuálne overiť veľkosť a čitateľnosť mien, pohyb a výkon pri viacerých jednotkách na tablete.
- Commity: `46704df14bc6882b43916996e7e5092e20c7271a`, `d40cfba5fb6771cdf4f5cda6611878799ffff368`, `db8d8abd0f3f2ea90f849186d35875b3f0ac2c62`, `99ea851618fa629887b726b7c8fa3551ac89bf9a`, `98d4b8a4ae98837772b639cd62de2100227002b4`, `9d5e420a871d00bff58f1325bab3f33d6409205b`, `db862387e03ce9ab0239965dc0b6414c525d3187`.

### Ďalší postup auditu
1. Otestovať aktuálne zmeny v CI; opraviť všetky regresie pred ďalším rozšírením.
2. [x] Kompletný zdrojový rozpočet od štartu po prvú automatizovanú linku; výpočtový cieľ 20–30 minút je splnený modelom (~21,9 min), reálne meranie na tablete ešte čaká.
3. Pokračovať cez kapitoly 1–7: kredity, odmeny, odomknutia, recepty, surovinové bottlenecky, zóny a skryté soft-locky.
4. Až potom doladiť pohyb botov, menovky, úlohy a zvyšné vizuálne/ovládacie problémy v jednom súvislom priechode.
- [x] Doplnený regresný test celej kapitoly 1: generátor → vrták → pás → pec → lis → prvá zákazka; odmena 500 CR sa udelí presne raz.
- [x] Doplnený priechod všetkými štyrmi fázami štartovacieho modulu: presné množstvá, prechod medzi fázami, odmeny spolu 2 450 CR, jednorazové dokončenie a ochrana pred ďalším vkladom po dokončení.
- [x] Doplnená kontrola, že železná ruda, medená ruda a uhlie potrebné na nový úvodný grind sú všetky dostupné už v štartovacom sektore; ich taviteľné/ručné recepty sú priamo prepojené.
5. Plný tabletový a dvojzariadeniový Co-op test zostáva manuálny; automatické Node testy ho nenahrádzajú.


### Úvodný grind — prvá balansová úprava
- [x] Ručná ťažba na AETHEL-4 pred automatizáciou zvýšená zo 4 na 8 sekúnd za jednotku; exoskelet naďalej poskytuje zrýchlenie.
- [x] Cena Základnej automatizácie upravená na 40× železný plát, 40× medený drôt a 20× uhlie.
- [x] Pokyn po oprave pece aj živý tutorial teraz zobrazujú rovnaké presné požiadavky ako výskum.
- [x] Pridaný výpočtový test úvodného pracovného rozpočtu: oprava pece + ručná ťažba + tavenie + zostavenie komponentov + 22 železných rúd na pokrytie rozdielu ceny základných strojov vychádza približne na 21,9 minúty čistej práce (s cyklom opravenej centrálnej pece 1,6 s); presun po mape, predaj, stavba a obsluha liniek pridávajú ďalší čas.
- [ ] Po CI a nasadení manuálne odohrať nový save od začiatku a zmerať reálny čas. Cieľ je 20–30 minút aktívnej hry pred prvou plne automatizovanou továrňou; ak reálny priechod vyjde mimo cieľa, upraviť ceny alebo ťažobný čas podľa nameraných dát.
- Commity: `c8385f7ff0b8091f7701f9d5c1eced2b6c56eb3d`, `bbe135e7f9c52a6cf07ccc73e25e552f25f48992`, `95138fc69706e04b8910f3883368ef9142b0fc0d`, `f270abf25c94ed8e0283021d4ace281108922265`, `3808c2ddfb71060525bd84ce958c28aff3ab1db9`, `b2487a09b037a6377d8dbc422bae8ad78d58f20e`.


- [x] Prvé CI po zmene cien zachytilo dva zastarané testy: pôvodný výskumný náklad 8/8/4 a pôvodný výpočet 88 sekúnd na doplnenie štartovacieho rozpočtu. Testy boli zosúladené s novými hodnotami 40/40/20 a 176 sekundami.
- [x] CI 256/256 úspešné a GitHub Pages deployment úspešný pre commit `5c20c93c2feb34ef5af8e8a44168c6c60fca03ee`.
- [x] CI 255/255 úspešné pre výpočtový test celého úvodného rozpočtu; ďalší commit doplnil mená dronov a ich regresný test.
- [x] CI 256/256 a GitHub Pages deployment úspešné pre commit `5c20c93c2feb34ef5af8e8a44168c6c60fca03ee`.
- [x] CI 256/256 a Pages deployment úspešné pre commit `5e046031b8097a37af415e43c62897b4717038cb`.
- [x] Prvá CI po započítaní pevných objektov správne odhalila zastarané očakávania testov, ktoré predtým prechádzali cez expedičný bod a HUB; testy presunuté na voľný priechod a cieľ mimo expedičného bodu.
- [x] CI 257/257 úspešné pre commit `a9a4e6ae16946666228016bf625def46fdff3f4f`.
- [x] Pages deployment pre pohybové opravy úspešný; migrácia mien starších dronov a jej test čakajú na novú CI/Pages kontrolu.
