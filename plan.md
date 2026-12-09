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
- Príbehové ciele v `Data/quests.js`: prvá výrobná kapitola, štartovací modul a nadväzujúce ciele kapitol 3 až 7.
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
- Kampaň má doplnené finále v kapitole 7; jej priechodnosť a tempo ešte neboli overené úplným fyzickým hraním od novej hry po záver.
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


- [x] Audit ekonomiky objednávok a montáže (9. 12. 2026): všetkých päť opakovateľných kontraktov vypláca približne 20 % nad priamou predajnou hodnotou dodaného tovaru. Všetkých osem receptov lisu má predajnú hodnotu výstupu o 15–30 % vyššiu než predajnú hodnotu spotrebovaných vstupov; pokročilá výroba tak nie je stratová už na úrovni cien predmetov. Pridané automatické kontroly odmien kontraktov a marží receptov. Ide o cenový audit, nie o úplný výpočet času, energie, opotrebovania a príležitostných nákladov pri hraní.

## 4. Aktuálne priority — podľa tohto poradia pokračovať

> **Zmena priority podľa požiadavky hráča (9. 12. 2026):** najprv dokončiť hru a jej kampaň, až potom vykonať kompletnú záverečnú testovaciu fázu. Cielené testy sa naďalej dopĺňajú priebežne pri konkrétnych zmenách, aby sa nerozbíjala existujúca funkčnosť.

### P0 — Dokončiť základnú hru AETHEL-4

1. [x] **Audit kampane a finále:** preverené kapitoly 1–6; doplnená kapitola 7 s cieľom aktivovať reaktor a jednorazovou odmenou 3 000 CR. Zostáva overiť celú priechodnosť pri súvislom hraní.
2. [ ] **Audit herného obsahu:** dokončiť kontrolu účelu výskumov, stavieb, receptov, zdrojov, sektorov a zákaziek. Kompozitná výroba už má povinnú zákazku v kapitole 5; vzácne suroviny vstupujú do pokročilých výrobkov a jadrového finále. Zostáva posúdiť tempo, ekonomickú hodnotu a zrozumiteľnosť jednotlivých sektorov.
3. [ ] **Implementovať chýbajúci obsah:** dokončiť a prepojiť pokročilé výrobné reťazce, ekonomické ciele a príbehové uzavretie; doplniť len mechaniky potrebné na funkčný a uspokojivý hlavný postup.
4. [ ] **Dokončiť mapu a progres:** zabezpečiť význam všetkých šiestich sektorov, dostupnosť kritických surovín a zrozumiteľný začiatok, stred a koniec kampane.
5. [ ] **Dokončiť používateľské rozhranie:** tabletové a mobilné ovládanie, zrozumiteľné ciele a tutoriál, prehľad výroby a spoľahlivé ukladanie/načítanie.
6. [ ] **Finálny balans:** až po uzavretí obsahu doladiť čas postupu, ekonomiku, výrobné reťazce, energiu, odmeny a ceny.
7. [ ] **Záverečné testovanie a vydanie:** po dokončení hry pripraviť testovacie pozície pre začiatok/stred/koniec, vykonať kompletné automatické regresné, integračné a kampaňové testy, fyzické hranie na telefóne/tablete, co-op testy, opravy a kontrolované nasadenie.

- [x] Kapitola 6 vyžaduje skutočnú ťažbu: každý zo štyroch vzácnych vrtákov musí vyťažiť aspoň jednu jednotku. Simulácia ukladá kumulatívny `minedTotal` priamo na stavbe; cieľ kontroluje konkrétne ložisko aj vyťažený kus. Texty nepredstierajú logistické prepojenie. Cielené testy kampane pokrývajú postup aj briefingy. CI run `48358183228` a Pages deploy `48358176945` pre commit `f2294a5a08467c60979f9bebc208dc054e93353f` úspešne prešli.

### Priebežná ochrana existujúcej funkčnosti

- Cielené automatické testy pridávať pri zmenách, ktoré upravujú pravidlá, ukladanie, ekonomiku, progres alebo co-op. Nejde o záverečnú testovaciu fázu.
- [x] Overiť, že základný výskum nie je soft-locknutý pred odomknutím strojov: pláty a drôty majú ručné recepty a ich ingoty sa dajú vytaviť v opravenej centrálnej peci.
- [x] Znížiť ceny základných výrobných strojov a preveriť štartovací rozpočet; celý prvý balík vrátane pásu stojí 585 CR oproti 300 CR štartovaciemu a výskumnému rozpočtu.
- [x] Overiť dostupnosť surovín pre fázy štartovacieho modulu a pokrytie cien sektorov jeho odmenami.
- [x] Opraviť ochranu opakovateľných zákaziek proti opakovanému získaniu odmeny bez dodania tovaru.
- [x] Skontrolovať ekonomické prirážky spracovania a montáže.
- [x] Overiť priepustnosť základnej aj pokročilej výroby a upraviť čas kompozitného panelu na 5 s.
- [x] Overiť energetickú bilanciu základnej siete, jadrového reaktora a jeho palivového reťazca vrátane kombinovanej kapacity.
- [x] Opraviť predčasné označenie planéty ako dokončenej: dokončenie Štartovacieho modulu už iba uzatvára úvodnú fázu a odomyká expanziu. `planetCompleted` sa nastaví až po aktivácii reaktora v kapitole 7. Doplnený cielený regresný test pre poslednú fázu štartovacieho modulu a následné vyhodnotenie kampane.
- [x] Pridať opakovateľnú zákazku na kompozitné panely, aby pokročilý výrobný reťazec mal odberateľa.
- [x] Uložiť stav dokončenia prvej kapitoly a odmeny; migrácia starších uložených hier zabraňuje opätovnému získaniu odmeny po načítaní.

- [x] Audit kapitol 1–6: po štartovacom module nasledujú výskumné a logistické míľniky, obchodné kontrakty a prieskum všetkých sektorov vrátane štyroch vzácnych ťažobných stanovíšť. Pôvodný stav však končil iba textom „kapitola 6 dokončená“ bez samostatného finálneho herného míľnika.
- [x] Pridaná kapitola 7 „Energetická nezávislosť“: po dokončení kapitol 3–6 musí hráč postaviť jadrový reaktor a vložiť doň kryštálový kondenzátor aj uránový článok. Až potom sa uloží dokončenie planéty a jednorazová odmena 3 000 CR.
- [x] Záverečný cieľ je uložený v kampani, vyhodnocuje sa v autoritatívnej simulácii a je zobrazený v tutoriálovom paneli. Predčasné dokončenie je blokované, ak niektorá predchádzajúca kapitola nie je hotová.
- [x] Kapitola 5 už neumožňuje splniť obchodnú sieť iba opakovaním najľahšej zákazky: vyžaduje aj samostatne dokončenú zákazku na kompozitné panely. Simulácia ukladá typy dokončených zákaziek do `orders.completedIds`; staršie uloženia sa bezpečne doplnia prázdnou históriou.
- [x] Priebežné testy pokrývajú záznam typu zákazky, požiadavku kompozitnej zákazky v kampani, finálne poradie kapitol a jednorazovú odmenu.
- [x] Finále teraz vyžaduje zapnutý reaktor s kladnou životnosťou a oboma vstupmi; vypnutý alebo zničený reaktor misiu neukončí.
- [x] Audit výskumu: všetkých šesť efektov má aktívne použitie v simulácii, logistike alebo vykreslení (rýchlosť ťažby/tavenia/pásov, výkon, údržba a dosah radaru).
- [x] Spresnenie kampane v HUD: počas obchodnej siete sa pri cieli štyroch zákaziek zobrazuje živý počet dokončených kontraktov (napr. 2/4), namiesto samotného všeobecného pokynu. Doplnený cielený test zobrazenia priebehu; finálne testovanie celej kampane zostáva odložené do dokončenia obsahu.
- [x] Spresnenie kapitoly 6 v HUD: panel prieskumu zobrazuje živý súčet splnených sektorových a ťažobných cieľov (napr. 7/9), takže hráč vidí rozsah celej prieskumnej fázy. Doplnený cielený test aktualizácie počítadla pri dokončení ďalšieho stanovišťa.
- [x] Mobilný HUD v režime telefónu na šírku: pri nízkom displeji sa panel aktuálnej úlohy už úplne neschová; zostáva viditeľný v kompaktnej výške, aby hráč nestratil cieľ kampane.
- [x] Audit účelu surovín: uhlie sa v aktuálnej hre nepoužíva v generátore ani ako palivo výrobných strojov; slúži na opravu centrálnej pece a výskum základnej automatizácie. Opravený zavádzajúci popis suroviny, aby hráč nehľadal neexistujúci uhoľný generátor. Samostatná uhoľná energetika sa nepridáva, pretože by rozširovala rozsah mimo dokončenia základnej kampane.
- [x] Spevnenie finále: pôvodne stačil jediný uránový článok, ktorý reaktor spotrebuje za 30 sekúnd. Záverečný cieľ teraz vyžaduje šesť článkov (približne tri minúty počiatočnej prevádzky) a kryštálový kondenzátor; text finále otvorene uvádza, že palivo treba priebežne dopĺňať. Pridaný test hranice 5/6 článkov a upravené testy jednorazového dokončenia kampane.
- [x] Oprava CI: `tests/campaign.test.js` sa predtým nespúšťal v automatickom workflow. Teraz je zahrnutý v hlavnom testovacom kroku, takže poradie kapitol, ciele prieskumu a záverečné podmienky sa kontrolujú pri každom pushi. Testovacie uloženie teraz korektne reprezentuje dokončenú úvodnú kapitolu a jej už vyplatenú odmenu; opravené aj očakávania po dosiahnutí 4/4 zákaziek, keď sa kampaň posúva na kompozitný kontrakt. CI po zapojení kampanových testov prešlo.
- [x] Oprava evidencie zákaziek: sólo odovzdanie cez panel manažmentu zvyšovalo celkový počet splnených zákaziek, ale nezapisovalo ID konkrétnej zákazky do `completedIds`. Tým sa dala zablokovať kapitola 5 pri kompozitnom kontrakte. Evidencia je teraz centralizovaná v `markOrderCompleted()` a používa sa pri sólo aj autoritatívnom/co-op spracovaní. Pridané testy jedinečnosti histórie a obnovy chýbajúceho poľa; nový test je zapojený do CI. Celkový počet opakovaných zákaziek zostáva oddelený od histórie typov.
- [ ] Overiť celú kampaň od novej hry po finále, vrátane ekonomiky a uloženia/načítania počas jednotlivých kapitol.
- [x] Ekonomický audit kreditov a odomykania sektorov: štyri odmeny štartovacieho modulu spolu dávajú 2 450 CR a súčet cien piatich uzamknutých sektorov je presne 2 450 CR. Je to rozpočet na úplné odomknutie mapy, nie voľná rezerva na ďalšie stroje. Následné príjmy preto musia pochádzať z obchodných zákaziek a predaja prebytkov; zákazka na kompozitné panely má odmenu 792 CR, ale jej vstupy predstavujú celý reťazec ropa → palivo → polymér, kremík, titánové rámy a železné pláty. Hrubé odmeny zákaziek nemožno zamieňať za čistý zisk, pretože nezohľadňujú vstupné suroviny, stroje, energiu ani čas.
- [x] Rozpis obchodných zákaziek podľa aktuálnych dát `Data/orders.js` a `Data/items.js`: odovzdávané položky majú priamu predajnú hodnotu 180/520/440/800/660 CR (železné ingoty/drôty/pláty/cievky/kompozity) a odmeny sú 216/624/528/960/792 CR. Každá zákazka teda dáva presne 20 % nad alternatívnu priamu predajnú hodnotu odovzdávaného hotového tovaru; rozdiel je +36/+104/+88/+160/+132 CR. To je skutočná príležitosť oproti predaju už vyrobeného tovaru, nie čistý zisk výroby. Pri kompozitoch má samotná cenová reťaz vstupov hodnotu 2× polymér (2×34) + 1× titánový rám (65) = 133 CR na panel oproti predajnej cene 165 CR; zákazka na 4 panely spotrebuje vstupy s trhovou hodnotou 532 CR a vyplatí 792 CR, rozdiel 260 CR oproti predaju vstupných komponentov. Tento rozdiel stále nezahŕňa stroje, energiu, opotrebovanie, čas ani alternatívnu hodnotu všetkých surovín. Predaj surovín je dostupný cez akciu `transfer` na Expedícii; okrem jednorazových odmien kampane ide o opakovateľný zdroj hotovosti. Kapitola 1 vypláca 500 CR, základný výskum 150 CR, štartovací modul 2 450 CR a finále 3 000 CR; odmeny kapitol 3–6 v dátach nie sú definované.
- [x] Predbežný kapitálový rozpočet kampane: povinné minimum podľa cieľov kapitol a cien stavieb je približne 2 285 CR: 4 súčasne potrebné vrtáky (400), generátor (120), pás (15), tavná pec (150), lis (200), rafinéria pre polymér (320), splitter (45), sklad (90), merger (45) a jadrový reaktor (900). Štyri vrtáky sú potrebné súčasne, pretože každý cieľ kapitoly 6 kontroluje existujúci vrták na konkrétnom ložisku; jeden premiestňovaný vrták by predchádzajúci cieľ prestal spĺňať. Ide o spodnú hranicu: nezahŕňa ďalšie generátory, paralelné stroje, pásy, opravy ani vylepšenia. Známe pevné príjmy pred dokončením finále sú 150 CR štart, 150 CR za základný výskum, 500 CR za kapitolu 1 a 2 450 CR za štartovací modul, spolu 3 250 CR. Po odomknutí všetkých sektorov (2 450 CR) ostáva z týchto zdrojov 800 CR; oproti uvedenému minimálnemu kapitálovému balíku je teda pred započítaním opakovaných zákaziek a predaja prebytkov rozdiel najmenej 1 485 CR. Odmena 3 000 CR za kapitolu 7 prichádza až po aktivácii reaktora, preto nemôže financovať jeho kúpu. Toto je rozpočtový signál na preverenie dostupnosti hotovosti v priebehu kampane, nie dôkaz soft-locku: opakované zákazky a predaj surovín môžu rozdiel pokryť.
- [x] Časový rozpis kapitálového toku a skorých zákaziek: štart + základný výskum dáva 300 CR, základná sada stavieb (generátor 120 + vrták 100 + pás 15 + pec 150 + lis 200) stojí 585 CR, takže pred dokončením prvej zákazky chýba 285 CR. Predaj 22 železnej rudy po 13 CR prinesie 286 CR a umožní kúpiť presne túto základnú sadu s 1 CR zostatkom. Prvá zákazka na 10 ingotov vyplatí 216 CR a dokončenie kapitoly 1 pridá 500 CR; po tom, čo sa 2 450 CR z modulu minie na sektory za presne 2 450 CR, ostáva orientačne 717 CR. Z minimálneho balíka 2 285 CR už bolo na štartovacie stavby použitých 585 CR; ďalšie povinné investície sú tri dodatočné vrtáky 300 CR (štvrtý je ten zo štartovacej sady), rafinéria 320, splitter 45, sklad 90, merger 45 a reaktor 900, spolu 1 700 CR. Rozdiel po prvých pevných príjmoch a štartovacom predaji je teda 983 CR.
- [x] Overenie, že zákazky môžu tento rozdiel preklenúť: po prvej zákazke možno dokončiť zákazky na 20 drôtov (624 CR), 20 plátov (528 CR) a 8 cievok (960 CR), spolu 2 112 CR hrubých odmien. Ich vstupy pri priamom predaji surovín majú alternatívnu hodnotu približne 320 CR medi + 260 CR železa + 424 CR pre cievky (16 medi + 8 kremíka) = 1 004 CR. Marža týchto troch kontraktov oproti predaju základných surovín je približne 1 108 CR; po odpočítaní kapitálového rozdielu 983 CR ostáva iba 125 CR pred údržbou a časom. Požiadavka kapitoly 5 na štyri zákazky sa počíta z celkového počtu dokončení (aj opakovaných), pričom samostatne musí byť zaznamenaný typ `composites`; prvá zákazka sa teda započítava a tri uvedené typy vytvoria štyri dokončenia ešte pred kompozitným kontraktom. Kompozitná zákazka následne vyplatí 792 CR; jej štyri panely spotrebujú suroviny s alternatívnou hodnotou približne 326 CR (4 ropa, 4 kremíková ruda, 4 titánová ruda a 2 železná ruda), teda ďalších približne 466 CR pred údržbou a časom. Z toho vyplýva, že z dát nevyplýva priamy kreditový soft-lock, ale rezerva pred kompozitnou zákazkou je veľmi úzka a závisí od možnosti predať 22 železných rúd a priebežne plniť tri skoršie zákazky. Model nezapočítava materiály spotrebované výskumom a štartovacím modulom, opravy, ďalšie pásy/stroje, energiu ani čas ručnej ťažby; preto je to kontrola dostupnosti hotovosti, nie potvrdenie dobrej hernej ekonomiky.
- [x] Prevádzkový model údržby podľa `Core/simulation.js`: stroj stráca 0,0025 bodu životnosti za sekundu iba vtedy, keď je pod záťažou, teda 100 bodov vydrží približne 400 sekúnd (6 min 40 s) súvislej aktívnej prevádzky; výskum údržby predĺži interval 1,5× na približne 600 sekúnd. Oprava z 0 % stojí 25 % obstarávacej ceny (zaokrúhlené nahor, minimum 5 CR): vrták 25, generátor 30, pec 38, rafinéria 80, lis 50 a reaktor 225 CR. Orientačný servisný náklad pri nepretržitej záťaži bez výskumu je teda asi 3,75 / 4,50 / 5,70 / 12,00 / 7,50 / 33,75 CR za minútu podľa uvedeného poradia; v skutočnej hre bude nižší, ak stroj stojí alebo čaká na vstupy. Model preto potvrdzuje, že pri dlhých výrobných linkách treba do čistého zisku započítať údržbu, najmä rafinérie a reaktora. Zatiaľ nemeníme ceny ani opotrebovanie bez overenia reálneho tempa pri hraní.
- [x] Audit kapacity pokročilej linky (9. 12. 2026): pri cieľovej výrobe 12 kompozitných panelov/min potrebuje linka 24 polymérov, 12 titánových rámov, 12 paliva, 12 kremíkových blokov, 12 titánových ingotov a 6 železných ingotov/min. Výrobné kapacity rafinérie a taviacich pecí tieto potreby pokrývajú; titánová vetva má po započítaní paliva reaktora dopyt 13 ingotov/min oproti kapacite 30/min. Súbežná linka s piatimi vrtákmi, štyrmi pecami, rafinériou, piatimi lismi a reaktorom odoberá 133 energie. Bez bonusu by generátor + reaktor dodali 160; po povinnom výskume Energetická optimalizácia oba zdroje dostávajú +30 %, teda 208 energie a rezervu 75. Ide o dátový kapacitný model pri plnom napájaní a dostupných vstupoch, nie o časovo simulované fyzické hranie.
- [x] Audit účelu vzácnych surovín a sektorov podľa aktuálnych dát: západná panva sprístupňuje ropu pre palivo a polymér; vulkanická roklina sprístupňuje titán pre rámy/uránové články, kryštál pre kondenzátor a urán pre palivo reaktora. Severný kremík vstupuje do štartovacieho modulu, cievok a polyméru; východná meď do drôtov a cievok. Južný sektor poskytuje ďalšie železné, medené a kremíkové ložiská, teda kapacitnú rezervu, nie jedinečný recept. Všetky sektory majú účel, ale južný sektor je zatiaľ najmenej výrazný a potrebuje odlišnejšiu odmenu alebo jasnejšie vysvetlenie pri ďalšom balanse.

**Najbližší konkrétny krok:** preveriť výrobnú a energetickú uskutočniteľnosť kampane v poradí kapitol: koľko aktívnych strojov a pásov je naozaj potrebných pre tri skoré zákazky, či hráč dokáže bez ďalších investícií vyrobiť suroviny na ich vstupy a či 125 CR pred údržbou nie je príliš tesná rezerva. Potom skontrolovať, či pokročilá linka a reaktor vyžadujú ďalšie generátory alebo paralelné stroje nad rámec minimálneho rozpočtu. Zatiaľ nemeníme ceny, lebo kompozitná zákazka a predaj prebytkov poskytujú ďalší príjem; potrebujeme overiť skutočné úzke miesto.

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

- Predchádzajúci plánovací commit `c4d9e268237b5a2dd0ed1ad750d357547e8faa1d` — kapitálový tok a financovanie opakovaných kontraktov; CI run `48361753951` a Pages run `48361750973` následne úspešne dokončili.
- Posledné úpravy HUD prieskumu a obchodného panela: CI aj Pages pre commit `00ef7a8` úspešne dokončili. Obchodný panel zobrazuje stav zásob pred prijatím zákazky, odmenu voči priamemu predaju a predtým splnené typy zákaziek.
- Fyzické hranie na telefóne/tablete a co-op na dvoch zariadeniach: **nevykonané**.

Pri ďalšej práci vždy znovu over HEAD a Actions; uvedené SHA sú orientačný historický bod, nie náhrada aktuálnej kontroly. Najnovšia zmena evidencie zákaziek je v commitoch `4dffd601`, `cad8ab99`, `cd060506`, `551f6a51` a `a012062c`; CI a Pages workflow pre finálny commit `a012062c` boli pri poslednej kontrole zaradené do fronty, preto ich výsledok zatiaľ nie je potvrdený.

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

- [x] Praktický kapacitný audit troch skorých výrobných zákaziek (9. 12. 2026): podľa aktuálnych receptov vyžaduje 20 drôtov 20 medených ingotov; 20 plátov 20 železných ingotov; 8 indukčných cievok 16 drôtov a 8 kremíkových blokov. Spolu teda 36 medených, 20 železných a 8 kremíkových rúd (64 tavných cyklov). Jedna tavná pec pri 2 s/cyklus potrebuje približne 128 s čistého času; jeden lis pri 4 s/cyklus potrebuje 10 + 10 + 8 = 28 cyklov, približne 112 s čistého času, ak hráč prepína recepty a podáva vstupy po dávkach. Súčasná spotreba štyroch aktívnych vrtákov (16) + pece (8) + lisu (12) = 36 výkonových jednotiek, takže jeden základný generátor s výkonom 40 túto zostavu kapacitne unesie s rezervou 4. Je to výpočtová kapacita pri súčasnej prevádzke, nie dôkaz fyzického hrania; ručné prenášanie, vstupné zásobníky, poloha ložísk a skutočný tok na pásoch zostávajú na overenie. Záver: prvé tri kontrakty nie sú podľa samotnej výrobnej rýchlosti soft-locknuté a nevyžadujú druhú pec ani lis, ale energetická rezerva je malá.

- [x] Aktualizovaný herný sprievodca (`Ui/guide.js`): opravená nepravdivá informácia, že generátor potrebuje palivo; vysvetlená oprava pri opotrebovaní; spresnené, že výskum sa platí materiálmi (nie kreditmi); doplnený návod na výber všetkých receptúr lisu cez MANAŽMENT → VÝROBA a upozornenie, že štartovací modul nie je koniec kampane. Ide o zjednotenie nápovedy s aktuálnou implementáciou, nie o zmenu ekonomiky alebo simulácie.


- [x] Zlepšenie čitateľnosti finále kampane: HUD kapitoly 7 teraz zobrazuje živý stav uránovej rezervy `x/6` a informáciu, či je v reaktore vložený kryštálový kondenzátor. Hráč tak vidí presne, čo ešte chýba, namiesto opakovania všeobecného pokynu. Pridaný cielený test pre 5/6, 6/6 a stav kondenzátora.

- [x] Oprava a spresnenie testu finálneho HUD: konštanta rezervy sa importuje priamo z `Data/quests.js` (commit `5003b003`). Následný CI beh odhalil, že po vložení šiesteho článku a kondenzátora sa cieľ okamžite splní a panel správne prejde na správu dokončenia misie, takže test už nesmie očakávať medzistav `6/6`. Test teraz overuje prechod na dokončenú misiu a jednorazovú odmenu (commit `1c72bcb`); CI následne odhalilo iba nesúlad regexu s presným slovenským textom dokončenia, opravený v commite `1afd812`. Výsledok CI/Pages pre tento commit ešte treba potvrdiť.

- [x] Spresnenie HUD kapitoly 6: celkový postup prieskumu teraz rozdeľuje 5 sektorových odomknutí a 4 ťažobné stanovištia do samostatných počítadiel (napr. `sektory 5/5, ťažobné stanovištia 2/4`). Hráč tak vie rozlíšiť, či mu chýba prístup do oblasti alebo skutočná ťažba vzácnej suroviny. Cielený test overuje obe hodnoty pred a po aktivácii ďalšieho stanovišťa. Implementácia `c513ae4`, test v nadväzujúcom commite.

- [x] Spresnenie obchodného panelu: každá zákazka teraz stále zobrazuje dostupnosť požadovaných položiek priamo v HUB-e (napr. `Medený drôt: 12 / 20 v HUB-e`), nielen po prijatí kontraktu. Panel zároveň transparentne uvádza rozdiel odmeny oproti priamemu predaju už hotového tovaru a označí typ zákazky, ktorý už bol v kampani splnený a možno ho opakovať. Výpočty používajú ceny a odmeny z `Data/items.js` a `Data/orders.js`; nejde o tvrdenie o čistom zisku po výrobných nákladoch.

- [x] Diagnostika logistiky: pri zaseknutom páse manažment teraz identifikuje konkrétny prijímací cieľ a jeho súradnice (stroj, HUB, centrálna pec alebo štartovací modul). Hráč dostane pokyn skontrolovať smer vstupu, kompatibilitu predmetu a kapacitu cieľa bez neovereného tvrdenia o presnej príčine.

- [x] Spresnené briefingy všetkých sektorov v kapitole 6: východ vysvetľuje meď pre drôty a cievky, sever kremík pre cievky a polymér, juh rezervné ložiská železa/medi/kremíka, západ uhlie pre opravy/výskum a ropu pre palivo/polymér, vulkanická roklina titán a kryštál pre pokročilé komponenty a reaktor. Pridaný kampaňový test, ktorý kontroluje, že každý sektor vysvetľuje svoju surovinovú úlohu.
