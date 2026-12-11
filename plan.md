# FACTORY TYCOON — PLÁN DOKONČENIA

**Hlavný cieľ:** dokončiť AETHEL-4 ako ucelenú, vizuálne profesionálnu a stabilnú 2.5D sci-fi industriálnu tycoon hru pre mobil/tablet aj PC. AETHEL-4 je jedna mapa 80 × 80 dlaždíc s piatimi biómami — nie päť samostatných planét.

**Repo:** `nosayy/Factory-Tycoon` · **Branch:** `main` · **Hra:** https://nosayy.github.io/Factory-Tycoon/

## 1. Implementované základy (nie automaticky finálne overené)

- [x] Základná ekonomika a herné systémy: ťažba, výroba, energia, logistika, obchod, výskum, zákazky a kampaňové kapitoly 1–7 s finále.
- [~] Obsah mapy AETHEL-4: svet rozšírený z 34 × 34 na 80 × 80 dlaždíc (6 400 polí); päť biómov a existujúce orientačné body si zachovávajú pôvodné súradnice; sektory sa rozširujú smerom do nového priestoru v rámci jednej súvislej mapy. Staré pozície sa pri načítaní migrujú vrátane hráča, stavieb, kamery a objavených dlaždíc. Zostáva doplniť nový obsah do rozšíreného priestoru a preveriť výkon na tablete.
- [x] Deň/noc, počasie a biómové udalosti.
- [x] Kolónia, kolonisti a profesie; drony, pracovné režimy a blueprinty.
- [x] Päť slotov, automatické ukladanie, záložné zápisy, kontrola integrity a migrácia starších pozícií.
- [x] Co-op základ: P2P, relay klient/server, hostiteľská autorita, bezpečnostné kontroly a reconnect logika.
- [x] Pohyb hráča: joystick/WASD, ťuknutie na mapu, hľadanie cesty, obchádzanie budov a prevzatie ovládania joystickom.
- [x] Základné vektorové vykreslenie aktuálnych budov, strojov, pásov, kolonistov a dronov.
- [x] Etapová výstavba centrálnej pece (4 stavy) a štartovacieho modulu (4 fázy).
- [x] Oddelená výkupňa surovín a expedičné centrum; migrácia starších uložených pozícií.
- [x] Debug konzola dostupná cez `?debug`, v bežnej hre skrytá.
- [x] Základné grafické nastavenia: výkon/kvalita a atmosférické efekty.
- [x] Úvodný grind upravený podľa výpočtového modelu na približne 20–30 minút; reálny čas ešte treba potvrdiť hraním.

**Dôležité:** tieto položky znamenajú, že existuje implementácia a automatické testy. Neznamenajú, že sú všetky vizuálne finálne alebo manuálne otestované na tablete.

## Slobodné stavanie — presný náhľad a orientácia

### Priame dotykové presúvanie a bezpečné zrušenie
- [x] V režime POHYB možno budovu chytiť priamo na mape a potiahnutím premiestniť; zachová sa offset dotyku voči pôdorysu.
- [x] Počas presunu sa zobrazuje rovnaký farebný náhľad kolízií a presný pôdorys.
- [x] Tlačidlo sa mení na POTVRDIŤ PRESUN a samostatné ZRUŠIŤ PRESUN je dostupné počas presunu.
- [x] Escape zruší rozpracovaný presun namiesto otvorenia hlavného menu; pôvodná pozícia budovy zostáva nedotknutá až do potvrdenia.
- [x] Automatický test overuje, že zrušenie presunu nemení súradnice stavby a zachová jej výber.
- [ ] Manuálne overiť ťahanie na dotykovej obrazovke, pinch zoom a správanie v Co-op.


### Vizuálna rotácia modelov a náhľad stavby
- [x] Výrobné modely atlasu sa pri otočení stavby vizuálne otáčajú okolo stredu jej pôdorysu; animované časti stroja sa otáčajú spolu s modelom.
- [x] Náhľad umiestnenia zobrazuje aj priesvitnú siluetu modelu v zvolenom smere, nie iba mriežku a šípku.
- [x] Automatický test pokrýva všetky štyri svetové smery vizuálnej rotácie modelov.
- [ ] Overiť orientáciu všetkých modelov a hitboxov na tablete; niektoré asymetrické sprite-y môžu po otočení potrebovať vlastnú orientačnú grafiku.


- [x] Náhľad stavby teraz zobrazuje celý skutočný pôdorys budovy (nie iba jednu dlaždicu), rozdelenie dlaždíc, rozmer a smer výstupu.
- [x] Zelený/červený náhľad kontroluje všetky dlaždice pôdorysu vrátane odomknutia sektora, kolízií, ruín a ložísk.
- [x] Otočenie neštvorcových budov vymení šírku a výšku; rovnaké rozmery sa ukladajú do stavby a synchronizujú v Co-op.
- [x] Otočenie existujúcej stavby sa odmietne, ak by nový pôdorys narazil do iného objektu alebo uzamknutého terénu.
- [x] Rozmery po otočení sa zachovajú aj pri presune, hostiteľskom overení Co-op a rozmiestňovaní blueprintov.
- [ ] Zostáva vizuálne otestovať na tablete a preveriť rotáciu každého finálneho modelu/kolízneho hitboxu.

## Voľné vedenie dopravníkov
- [x] Vstupy do skladov, tavných pecí, rafinérií, jadrových reaktorov a lisov sa vyhľadávajú v celej obsadenej ploche budovy, nie iba na jej ľavom hornom kotevnom políčku.
- [x] Kontrola rešpektuje uložené `w/h` po otočení budovy a pri starších uložených stavbách použije rozmery z definície.
- [x] Testy overujú dodanie suroviny do vzdialeného rohu viacdlaždicového skladu aj stroja.

- [x] Opravený aj samotný prenos položky v `deliverItemToTarget`; predtým zostala v tejto funkcii stará kontrola smeru, hoci predbežná kontrola už zákrutu povoľovala.
- [x] Pridaný regresný test, ktorý overuje skutočné vloženie suroviny do pásu po 90° zákrute.
- [x] Predĺžené vizuálne lôžko a bočné koľajnice dopravníka až po okraj dlaždice, aby nadväzujúce diely nepôsobili ako oddelené ostrovčeky.


- [x] Dopravník už nevyžaduje, aby susedný pás smeroval rovnakým smerom; vstup prijme od susedného pásu, ktorého výstup fyzicky smeruje do jeho dlaždice.
- [x] Jednotlivé pásy možno orientovať nezávisle, takže hráč môže vytvárať pravouhlé zákruty a vlastné trasy bez predpísanej logistickej siete.
- [x] Zachované je odmietnutie toku zo susedného pásu, ktorý do cieľovej dlaždice v skutočnosti nesmeruje.
- [x] Automatické testy pokrývajú zalomenú trasu aj nesprávny smer vstupu.
- [ ] Zostáva doplniť vizuálne spojovacie diely zákrut a otestovať dlhšie linky na tablete/Co-op.

## Zmena smeru — slobodné stavanie hráča

- [x] Odstránené pravidlo, ktoré zakazovalo stavať na predtým vyznačených servisných cestách a logistických trasách. Staré odporúčané trasy už nie sú stavebnou prekážkou.
- [x] Z renderera odstránené umelé farebné pracovné plochy, prerušované logistické vodiace čiary a pevne vykreslené servisné cesty. Terén sa zobrazuje bez predstierania hotovej továrenskej infraštruktúry.
- [x] Hráč môže stavať na ľubovoľnom odomknutom a voľnom mieste mapy; naďalej platia skutočné pravidlá: rozmery stavby, kolízie s existujúcimi objektmi, ložiská pre vrtáky, ruiny a hranice mapy/sektora.
- [~] Príbehové objekty (HUB, centrálna pec, expedície, výkupňa a štartovací modul) zatiaľ zostávajú samostatnými kampaňovými objektmi na svojich kotvách. Nasledujúci krok má oddeliť ich príbehovú funkciu od stavebnej mriežky a umožniť premiestňovanie tam, kde to neporuší kampaň.
- [ ] Doplniť pre hráča presné zobrazenie footprintu, otočenia a kolíznej validity pri náhľade stavby; potom preveriť stavanie na dotykovej obrazovke.

## 2. Aktuálne rozpracované

- [~] **Grafika a animácie:** všetky aktuálne typy budov majú vlastné vektorové vykreslenie; HUB má vlastnú siluetu. Hráč, spoluhráč a roboti majú technický základ ôsmich smerových póz a plynulého otáčania. Stroje, drony a biómové častice majú čiastočné animácie. Zostáva profesionálne doladenie, skutočné vizuálne overenie a dokončenie chýbajúcich animácií.
- [~] **Biómy:** herné dáta a základné efekty všetkých piatich biómov existujú. Za dokončené ich budeme považovať až po odlišnej a kvalitnej vizuálnej identite, správnom obsahu/ložiskách, pohybe v teréne a overení v hre.
- [~] **Co-op:** klientsky pohyb a synchronizácia majú technické optimalizácie. Relay server a konfigurácia `render.yaml` sú pripravené, ale externý server ešte nie je nasadený. Relay miestnosti sú momentálne uložené iba v pamäti procesu; reštart servera ich vymaže.
- [~] **Zvuk:** procedurálny ambient reaguje na bióm, počasie a denný cyklus; sú testy hlasitosti, stlmenia a odomknutia audia. Zostáva posluchové doladenie a vyváženie na mobile/tablete.

## 3. Zostávajúce úlohy — záväzné poradie

### FÁZA A — Hrateľný základ, pohyb a odkrývanie mapy
- [~] **Smerovanie postáv:** automatické testy pokrývajú osem smerových póz, pohyb hráča vo všetkých osiach, plynulé otáčanie a zachovanie posledného smeru pri zastavení (bez samovoľného otočenia doprava). Zostáva reálne overenie ovládania a profesionálna animácia/silueta postavy — procedurálne zrkadlenie nie je finálna grafika.
- [~] **Skutočný Fog of War — prvá implementačná vrstva:** samostatná mapa objavených dlaždíc, kruhové odhaľovanie okolo hráča a zákaz odhaliť zamknutý sektor. Zostáva doladiť plynulosť hranice, správanie po odomknutí sektora a manuálne overenie v hre. Odomykacie majáky zostávajú viditeľné nad hmlou bez odhalenia skrytého obsahu.
- [~] Objavené dlaždice sa ukladajú do save a synchronizujú z hostiteľa v Co-op snapshotoch; pridané testy persistencie a kompatibility starších save. Zostáva otestovať reálne dve zariadenia a dlhšiu reláciu.
- [~] Hmla zakrýva terén aj objekty; hranica dostala viacvrstvový mäkký prechod a teraz preberá vlastný farebný signál z posledného preskúmaného biómu (železitý, medený, kryštálový, rašelinový alebo vulkanický okraj). Neznámy terén, ložiská a stavby zostávajú úplne zakryté; odomykacie majáky ostávajú čitateľné nad hmlou. Automatické testy kontrolujú päť odlišných profilov. Zostáva vizuálne overenie plynulosti a intenzity na tablete.
- [ ] Overiť smerovanie hráča a hmlu na reálnej 80 × 80 mape pri pohybe, zoomovaní a zmene biómu; preveriť výkon pri presune kamery a minimapu.

### FÁZA B — Profesionálne dokončenie grafiky piatich biómov
- [~] **Reorganizácia AETHEL-4 (80 × 80):** zachovaný je funkčný pôvodný štartovací sektor a úvodné surovinové trasy; svet sa rozširuje do nových východných a južných oblastí bez prázdnych okrajov. Šesť príbehových/ekonomických sektorov teraz obsluhuje 13 jednoznačne definovaných terénnych regiónov. Pôvodné malé výskumné lokality ostali zachované, no dostali väčšie pokračovania v novom priestore. Ruiny a ložiská sú rozdelené podľa skutočného biómu; do rozšírených oblastí pribudli nové žily. Renderer, Fog of War, minimapa, ťažobné bonusy, terénne modifikátory a udalosti používajú spoločný resolver regiónov. Pevné príbehové objekty si zatiaľ zachovávajú overené štartovacie kotvy, aby sa nemenil úvod kampane ani staršie uloženia. Ich finálne premiestnenie spolu s rozmiestnením výrobných strojov, servisnými plochami, koridormi a logistickými trasami bude samostatný ďalší krok po zosúladení terénu a zdrojov. Staršie uloženia z dočasnej verzie 2 sa bezpečne prevedú späť do kompatibilného štartovacieho sektora; staré 34 × 34 uloženia si zachovajú pozície a odhalené dlaždice. Regresné testy navyše overujú úplné pokrytie mapy, 13 regiónov, neprekrývanie pevných stavieb a správne priradenie ruín a vzácnych žíl. Zostáva zosúladiť dekorácie, dopravníky, kolízie, navigáciu a výkon a preveriť celý layout automaticky aj na tablete.
- [~] **Art direction / prvá terénna vrstva:** pridané jemné horné osvetlenie, spodné kontaktné tienenie a deterministická materiálová zrnitosť dlaždíc; každý motív piatich biómov má vlastný odtieň svetla, tieňa a povrchového detailu. Každý bióm dostal aj vlastný jemný ambientný bloom a vzdialený farebný opar, zosilnený počas dažďa/búrky. Ide iba o základné zjednotenie povrchu, nie o finálnu profesionálnu grafiku. Drobné objekty dostali kontaktné tiene a svetelné fazety podľa materiálu biómu; pridané sú testy piatich odlišných odleskov. Výrobné stroje dostali zjednotené horné hranové osvetlenie, servisné pásy a šesť samostatných farebných identít (ťažba, generátor, tavenie, rafinácia, montáž, jadrový reaktor); ich rozlíšenie pokrývajú automatické testy. Zostáva výraznejší reliéf, kvalitnejšie veľké objekty/dekorácie, konzistentná perspektíva a manuálne overenie pri rôznych úrovniach zoomu. Posledný blok navyše vizuálne doplnil štartovací modul o servisné panely a pulzujúci maják, expedičné centrum o pohyblivý radarový sken a vstupné vodiace svetlá a výkupňu o pásovú markízu a čitateľnejšiu váhovú plošinu; herná logika sa nemenila. Aktuálny blok zjednotil základné vykreslenie svetových stavieb: vrstvený materiálový prechod, kontaktný tieň a základňu, zapustený vnútorný rám, zosilnené rohy a čitateľnejšiu titulkovú lištu. Zmena sa týka spoločného vizuálneho základu, nie hernej logiky; treba ju ešte skontrolovať pri rôznych veľkostiach budov a úrovniach zoomu. Nasledujúci blok prepracoval vykreslenie dopravníkov: orientované bočné koľajnice, kovové valčeky s pohybom, smerové šípky a kotviace prvky zostávajú čitateľné pri každom smere pásu; samotná logistická simulácia sa nemenila. Automatický test kontroluje oddelené materiály pásu, koľajníc, valčekov a pohybu.
- [~] Každý z piatich biómov má odlišné farby, základný materiál, deterministické mikroreliéfy a teraz aj samostatný jazyk povrchových detailov: vrstvené sedimenty, pieskové vlnky, kryštálové fazety, mokraďové steblá a lávové trhliny. Detaily sú stabilné voči pohybu kamery a vykresľujú sa iba pri dostatočnom zoome; automatické testy kontrolujú päť profilov. Zostáva doplniť/overiť väčšie terénne siluety, dekorácie, ložiská a vizuálnu kvalitu v hre na tablete.
- [~] **Pokrytie modelmi budov:** atlas má 15 izometrických buniek — HUB a všetkých 14 stavieb okrem pásu; pás má samostatné orientované animované vykreslenie. Zostáva finálne vizuálne doladenie mierky, kontrastu, svetiel, materiálov a čitateľnosti na tablete.
- [~] **Nový 2.5D smer budov — pokrytie modelmi:** SVG atlas teraz obsahuje pätnásť izometrických modelov: HUB a všetkých štrnásť stavieb okrem pásu. Najnovší blok doplnil jadrový reaktor, rozdeľovač a zlučovač; logistické uzly majú rozdielne smerové vizuály, reaktor má vlastnú kontajnmentovú siluetu. Pás si ponecháva samostatné orientované animované vykreslenie. Všetky atlasové stavby majú výberové a fyzické kolízne siluety; reaktorová kolízia bola zúžená na viditeľný obal, nie dekoratívnu platformu. Sklad si zachováva živý ukazovateľ naplnenia a prevádzkové svetlá ostávajú animované. Procedurálny fallback ostáva pri nedostupnom atlase. Pokrytie modelmi je implementované, no mierku, prekrytie, čitateľnosť a výkon treba ešte posúdiť priamo v hre na tablete.
- [~] **Robotickí pracovníci — profesijná vizuálna vrstva:** osem profesií má vlastné farebné profily panciera a servisného panelu; doplnené kĺbové kolená, kovové chodidlá a pulzujúca komunikačná anténa. Pri pracovnom stave majú profesie vlastné nástroje (vrták, zváračka, skener, zdravotnícky modul, nákladový úchyt či signálny modul) s krátkou pohybovou animáciou. Zachované sú smerové pózy a existujúce pracovné cykly. Ide o vykresľovaciu vrstvu bez zásahu do správania kolonistov. Automatické testy kontrolujú jedinečnosť všetkých ôsmich profilov; zostáva tabletové vizuálne overenie.\n- [~] **Drony — presné pristávanie pri budovách:** letové trasy sa odvodzujú z celého pôdorysu cieľového objektu, nie z ľavého horného rohu. Zásobovanie smeruje zo stredu skladu do stredu výrobného stroja, logistika zo skladu do stredu HUB-u, servis z HUB-u k stroju a kolónia zo skladu do HUB-u. Pridané testy pre 1×1 aj viacdlaždicové pôdorysy a všetky štyri režimy. Zostáva tabletová kontrola vizuálneho dosadnutia a overenie synchronizácie s Co-op.\n- [~] **Drony — viditeľný náklad:** na zásobovacích a logistických letoch sa zobrazuje farebný nákladový modul s identifikátorom priradenej suroviny; na spiatočnej trase je dron vizuálne prázdny. Servisné drony náklad nezobrazujú. Stav sa odvodzuje z priradeného režimu a smeru letu, nemení ekonomické dávkovanie ani okamih skutočného presunu zásob. Opravené aj odovzdávanie prevádzkového stavu pri vykreslení otočených výrobných strojov. Pridané testy obsadeného/prázdneho nákladu; tabletová čitateľnosť čaká na manuálne overenie.\n- [~] **Drony — letová animácia a pracovné štítky:** drony lietajú po plynulej oblúkovej trase s výškovým zdvihom, jemným zrýchlením/spomalením a rozlíšením odletu/návratu. Nad menom sa zobrazuje kontext úlohy (servis, doručenie, návrat, nakládka/vykládka alebo dobíjanie). Používa sa existujúci režim a batéria; nemení sa skutočná logistika ani rýchlosť prepravy. Pridané testy pre trasu, koncové body a NaN/nekorektné súradnice. Zostáva vizuálne overiť čitateľnosť na tablete a synchronizáciu v Co-op.\n- [~] **Priamy detail výrobných strojov:** panel po ťuknutí na stroj používa rovnaký prevádzkový stav ako kontrolka na modeli. Zjednotené štítky a farby pre výrobu, čakanie, plný výstup, energiu, poruchu a vypnutie; detail obsahuje aj jednoznačný stavový riadok. Akčné tlačidlá zapnutia/vypnutia, opravy, zamerania a zmeny receptu zostávajú v existujúcom detaile. Zostáva E2E overenie otvorenia panelu na skutočnej výrobnej stavbe a manuálny tabletový test.\n- [~] **Výrobné stroje — živý prevádzkový stav:** renderer číta skutočný stav stroja zo simulácie a zobrazuje stavovú kontrolku: výroba/ťažba, čakanie na suroviny alebo palivo, plný výstup, nízka dostupnosť energie, vypnutie, porucha a pohotovosť generátora. Pri neaktívnom stave sa pracovné animačné efekty zastavia; výrobná simulácia sa nemení. Pridané regresné testy pre stavy pece, vrtáka, generátora a reaktora. Zostáva manuálna kontrola čitateľnosti na tablete a preverenie všetkých receptúr.\n- [~] **Výrobné stroje — rozšírené animácie:** atlasové modely dostali odlišné pohybové vrstvy: vrták má rotujúcu hlavu a vibračné kruhy, generátor rotor a elektrický oblúk, pec plameň a iskry, rafinéria pohybujúce sa impulzy v potrubí, lis cyklus ramena a jadrový reaktor stabilizačný prstenec s obiehajúcou kapsulou. Ide o vizuálnu vrstvu bez zásahu do výrobných výpočtov. Automatický test overuje šesť samostatných animačných profilov. Zostáva manuálne skontrolovať mierku a prekrytie na tablete a doplniť vizuálne stavy zastavenia/poruchy podľa skutočného stavu stroja.\n- [~] **HUB — živé jadro a skladový stav:** atlasový model teraz dostáva aj samostatnú animovanú prevádzkovú vrstvu (pulzujúci reaktorový kruh, rotujúci skenovací oblúk a tri stavové kontrolky). Kontrolky reagujú na skutočne obsadené skladové položky; pri prázdnom sklade zostáva HUB v pohotovostnom režime. Procedurálny fallback ostáva zachovaný. Pridané testy deterministického pohybu, stavu skladu a chybných hodnôt. Zostáva vizuálne skontrolovať prekrytie atlasu a čitateľnosť na tablete.\n- [~] **Animácie dronov — ďalšia vrstva:** samostatné vizuálne profily opravy, zásobovania a logistiky; rotory majú pohybové rozmazanie, stavový priezor pulzuje, náklad sa kýve na závese a opravárenský nástroj vytvára pracovné iskry. Ide o čisto vykresľovaciu vrstvu bez zmeny simulácie trás alebo zásob. Zostáva doladiť pohyb a čitateľnosť na tablete.
- [~] **Robotickí pracovníci — vizuálne doladenie:** doplnené čitateľné kĺbové kryty nôh a ramien, protichodný pohyb rúk pri chôdzi a pulzujúci hrudný indikátor, ktorý mení rytmus a farbu pri práci. Zostáva overiť čitateľnosť na tablete.
- [~] **Robotickí pracovníci — pracovné animácie podľa profesie a budovy:** pri pracovisku sa už nezastavia do neutrálnej pózy; dostávajú odlišný vizuálny nástroj a farebný pracovný signál pre ťažbu, spracovanie, montáž, pestovanie, zdravotnú službu a všeobecný servis. Pohyb nástroja a indikátora pulzuje s pracovným cyklom. Ide o vizuálnu vrstvu bez zmeny produkčnej simulácie; automatické testy pokrývajú profily, tabletové overenie zostáva otvorené.
- [ ] Dokončiť animácie výrobných cyklov, pásov, postáv, počasia a prostredia. Animácie musia fungovať počas skutočného pohybu a práce, nie iba ako statická dekorácia.
- [ ] Doladiť mierku a kontrast ložísk, menoviek robotov a dronov aj pri veľkej továrni a bežnom zoome.
- [ ] Overiť grafické nastavenia výkon/kvalita a atmosféru na slabšom aj výkonnejšom zariadení.

- [~] **Robotickí pracovníci — profesijné pracovné nástroje:** pri pracovnej animácii sa teraz zobrazí odlišný nástroj podľa profesie (vrták, zváračský hrot, servisný kľúč, skener, prieskumný skener, zdravotnícky modul, nákladový úchyt alebo signálny modul). Nástroj sa hýbe spolu s ramenom a používa profesijný farebný profil; nemení pracovné úlohy ani produkciu. Testy kontrolujú jedinečné vybavenie všetkých ôsmich profesií.

- [~] **Kontrola robotických pracovných profilov:** test teraz importuje aj profil pracoviska `getBotWorkVisualProfile` a kontroluje ťažbu, spracovanie, montáž, pestovanie, zdravotnú službu a všeobecnú obsluhu. Oprava importu odstránila zlyhanie testu; ďalšie CI overenie je potrebné po poslednej úprave.

### FÁZA C — Rozhranie, onboarding a herný balans
- [~] **Prepracovať odomykanie nových biómov na kombináciu príbehu a slobodného objavovania (zvolený smer C):** päť príbehových línií je naviazaných na skutočné ruiny a expedície; unikátne stopy sa ukladajú do save a neduplikujú. Príbehové požiadavky blokujú priame platené odomknutie štyroch hlavných sektorov a validujú sa aj na hostiteľovi v Co-op. Výskumný panel teraz obsahuje terénny denník so stavom stôp, stručným príbehom a odhalením dokončenej línie. Úvodná expedícia je správne naviazaná na misiu `salvage`. **Nový blok:** po príbehovom odomknutí sa uloží krátka udalosť `biomeDiscoveryReveal` s herným časom a sektorom; renderer zobrazí cez novú oblasť tri rozbiehajúce sa signálne kruhy a lúče, ktoré prirodzene vyhasnú po 7,5 s herného času. Udalosť sa spúšťa pri lokálnom aj hostiteľskom odomknutí a nemení ekonomiku ani obsah mapy. **Zostáva:** priestorové odhaľovanie počas ďalšieho pohybu, atmosférické signály pred odomknutím a vizuálne overenie v hre na tablete; preveriť celý postup na čistej hre a v Co-op. Zachovať jednu súvislú mapu, Fog of War a kompatibilitu starších save.\n  - [~] **Predchádzajúci signálny maják:** teraz nad hmlou vysielajú pulzujúci signál s rozširujúcimi sa vlnami; jeho farba a rytmus sa menia podľa počtu nájdených stôp a označenie ukazuje priebeh 0/2 až potvrdený signál. Bežné platené rozšírenie si ponecháva cenu. Skrytý terén, ložiská a budovy zostávajú zakryté. Automatický test kontroluje tri stavy signálu a to, že južný priemyselný sektor nedostane príbehový profil. **Nový blok:** päť existujúcich biómových anomálií teraz dostalo vlastný atmosférický prejav pri aktivácii v bióme hráča — železitý dážď, elektrostatické piesky, kryštálovú rezonanciu, rašelinové bubliny a termálne iskry. Efekty rešpektujú nastavenie atmosféry, sú časovo deterministické a nemenia ťažbu ani herné pravidlá. Pridaný test piatich odlišných vizuálnych profilov. Vizuál odhalenia sektora už používa rozširujúcu sa vlnu a lúče počas 7,5 sekundy. **Nový blok – prvý pohľad do nového sektora:** pri príbehovom odomknutí sa teraz odkryje malý kruhový priestor okolo relé/pad-u (2,15 dlaždice); zvyšok sektora ostáva zahalený a odkrýva sa až bežným pohybom hráča. Odkrytie prebieha až po označení zóny ako odomknutej, rešpektuje hranice zóny a používa existujúci uložený `exploredTiles`, takže pretrváva v save a zdieľa sa cez hostiteľský stav. Bežné platené rozšírenia nemenia správanie. Pridaný test vstupnej plochy, okolitej hmly a zamknutej zóny. **Zostáva:** doladiť intenzitu na tablete a preveriť celý objavovací postup na čistej hre a v Co-op. Zachovať jednu súvislú mapu, Fog of War a kompatibilitu starších save.
  - [~] **Príbehová kostra piatich biómov:** nový `Data/biome-discovery.js` definuje prológ Planiny železnej hrdze a samostatné príbehové oblúky Medených dún, Kremíkových výšin, Uhoľnej panvy a Vulkanickej rokliny. Každý oblúk prepája úvodný prenos, záhadu, existujúcu ruinu, existujúcu expedíciu a text veľkého odhalenia oblasti. Južný priemyselný sektor ostáva obyčajným rozšírením, nie ďalším biómom. Pridané automatické testy pokrytia piatich biómov a väzieb na sektory. **Zatiaľ ide iba o obsahový základ:** existujúce odomykanie kreditmi sa ešte nemení; ďalší blok napojí stopy na stav hry, uloženie postupu, UI a hostiteľskú autoritu.
- [ ] Overiť výskum, inventár, manažment, obchod, expedície, menu, päť slotov a všetky akčné tlačidlá na telefóne aj tablete.
- [~] **Minimapa — prvá implementačná vrstva:** samostatný sci-fi panel s polohou hráča, spoluhráča, HUB-om, hlavnými budovami, známymi ložiskami a objavenými ruinami. Zobrazuje iba preskúmané dlaždice v odomknutých sektoroch; ťuknutím možno nastaviť orientačný cieľ. Panel je teraz predvolene viditeľný počas hry, možno ho zavrieť a znovu otvoriť tlačidlom MAPA; tlačidlo má zvýraznený kontrast a panel má obmedzenú výšku pre landscape. Zostáva manuálne overiť čitateľnosť, dotyk a polohu panelu na mobile/tablete.
- [~] **HUD — druhá vrstva rozloženia:** horné zdroje sú zoskupené do čitateľnej dvojstĺpcovej telemetrie, rýchly prístup má vlastnú zónu, batoh je samostatný hlavný prvok a spodná stavbová lišta má zjednotenú výšku a dotykové ciele. Pridané finálne pravidlo kaskády, ktoré vracia rýchly prístup na skutočný CSS grid (staršie vizuálne pravidlo ho omylom prepínalo na flex), nastavuje samostatné rozloženie portrait/landscape a chráni šírky prvkov. Zostáva manuálne overenie prekrytia na rôznych telefónoch/tabletoch a doladenie podľa hrania.
- [~] **Kontextové panely budov a svetových objektov — rozšírená vrstva:** ťuknutie na umiestnenú budovu otvorí jej detail; výber funguje cez celý pôdorys viac-dlaždicových stavieb. Detaily pomocných aj výrobných budov zobrazujú pridelených pracovníkov, profesiu, morálku, zdravotný stav a pracovný prínos. HUB, výkupňa, expedičné centrum, dokončená pec a štartovací modul otvárajú existujúce prevádzkové panely priamo po ťuknutí aj z väčšej vzdialenosti; nedokončené stavenisko pece si zachováva fyzickú interakciu. Zostáva manuálne overenie dotyku a čitateľnosti.
- [ ] Skontrolovať HUD a dotykové ovládanie v landscape aj portrait orientácii, bezpečné okraje displeja, veľkosť dotykových cieľov a súbežné ovládanie klávesnicou/myšou; osobitne preveriť otvorenú minimapu oproti rýchlemu prístupu.
- [~] **Onboarding / sprievodca — obsahová vrstva:** rozšírený manuál o minimapu, Fog of War, orientačný cieľ, priame otváranie detailov budov, predaj priamo z batoha, ovládanie dotykom/klávesnicou a správny postup stavby. Opravené zavádzajúce pokyny, ktoré vyžadovali prenášať tovar do HUB-u pred predajom. Pridané automatické testy obsahu a počtu sekcií. Zostáva prakticky overiť prvý vstup do hry a zrozumiteľnosť pokynov pri hraní.
- [ ] Nový save odohrať od začiatku a zmerať skutočný čas po prvú automatizovanú továreň; upraviť tempo iba podľa reálneho hrania, nie odhadu.
- [ ] Skontrolovať, že žiadna kapitola, odmena, recept, výskum ani zákazka nevytvára soft-lock alebo nejasný cieľ.

### FÁZA D — Co-op pripravenosť
- [ ] Nasadiť Node relay podľa `render.yaml`, nastaviť jeho origin do meta `factory-coop-relay` a overiť health endpoint.
- [ ] Rozhodnúť a implementovať obnovu miestností po reštarte relay procesu (alebo bezpečné obnovenie relácie cez hostiteľa); aktuálna `Map` v pamäti servera sa po reštarte vymaže.
- [ ] Otestovať dve zariadenia: vytvorenie/pripojenie miestnosti, pohyb oboch hráčov, stavanie, inventár, výskum, výrobu, zákazky, expedície a ukladanie.
- [ ] Otestovať výpadok Wi‑Fi, reconnect klienta aj hostiteľa, reštart relay, opätovné pripojenie a konzistentný stav sveta.
- [ ] Optimalizovať vykresľovanie, snapshoty, animované objekty, pamäť a dlhé hranie na slabších tabletoch.

### FÁZA E — Záverečný test a vydanie
- [ ] Po dokončení obsahu a grafiky všetkých piatich biómov vykonať kompletné súvislé hranie kampane 1–7 od nového save až po finále.
- [ ] Otestovať uloženie/načítanie každého slotu, návrat po zatvorení prehliadača, poškodený save a migráciu staršej pozície.
- [ ] Urobiť manuálny test v Chrome na tablete: dotykové ovládanie, všetky smery pohybu, hmla, zoom, HUD, zvuk, výkon a dlhšia herná relácia.
- [ ] Urobiť kompletný dvojzariadeniový Co-op test vrátane výpadkov siete a obnovy spojenia.
- [ ] Opraviť všetky nájdené chyby, zopakovať automatické testy, syntax kontrolu a statický build; overiť úspešné nasadenie GitHub Pages aj relay.
- [ ] Hru označiť za dokončenú až po splnení manuálnych testov — zelené CI samo osebe nestačí.

## 4. Až po vydaní — teraz na tom nepracovať
- [ ] KALT-7 a ďalšie samostatné kampane.
- [ ] Rozšírenia Co-op nad rámec stabilnej hry pre dvoch hráčov.
- [ ] Nové mechaniky, ďalšie budovy a ďalšie rozširovanie kolónie.

## 5. Pravidlá práce
1. Držať sa aktuálnej fázy a poradia A → B → C → D → E. Neodbočovať a nepridávať feature creep.
2. V jednej práci dokončiť ucelený blok, nie iba drobné kozmetické zmeny.
3. Automatické testy spúšťať priebežne; veľký manuálny test robiť až po dokončení piatich biómov a ich obsahu.
4. Označiť ako hotové iba implementované a overené veci. Vizuálne a zariadeniové overenie nepredstierať, ak sa nevykonalo.
5. Po každom bloku aktualizovať tento plán a zachovať stručný stav pre ďalšie pokračovanie.
6. Keď používateľ napíše „pokračuj“, pokračovať ďalšou najvyššou nedokončenou úlohou v aktuálnej fáze; neotvárať nové vedľajšie projekty.
7. Pred vydaním musí byť hra otestovaná na tablete a v Co-op na dvoch zariadeniach.

## 6. Stav poslednej kontroly — 10. 12. 2026
- [x] Prvý 2.5D sprite atlas (HUB + šesť výrobných siluet) je v `Assets/building-atlas.svg`; renderer používa atlas s procedurálnym fallbackom. Commit `bd34fa8a`: CI úspešné — kompletná sada 303 testov, syntax kontrola aj statický build. Tabletové vizuálne overenie ešte čaká.
- [~] Presnejšie klikacie hitboxy pre 2.5D budovy: pridané obrysové polygóny zodpovedajúce atlasovým spriteom (vrátane základne) a výber teraz testuje presnú pozíciu dotyku v kontinuálnych world súradniciach; ostatné budovy si ponechávajú pôvodný pôdorys. Potrebné overiť priamo na tablete pri rôznych úrovniach zoomu a prekrytí budov.
- [~] **Fyzické kolízie budov:** deväť atlasových 2.5D stavieb používa obrysové polygóny viditeľného tela bez dekoratívnej podlahovej platformy; HUB má vlastnú mierku a transformáciu. Procedurálny jadrový reaktor má samostatný profil podľa skutočného inset základu. Nové obytná kupola, skleník a sklad majú vlastné siluety pre dotykový výber aj fyzickú kolíziu; testy kontrolujú stred, voľný okraj a trasu tap-to-move okolo každej z nich. Zostáva manuálne overiť presnosť obrysov na tablete pri rôznom zoome a prekrytí stavieb.
- [x] **Kolízie ložísk rúd:** ložiská teraz blokujú hráča kruhovým obrysom okolo stredu dlaždice. Platí to pre joystick aj tap-to-move/BFS trasovanie; automatická cesta ložisko obíde a hráč sa k nemu dostane z priľahlej dlaždice. Pridané regresné testy priameho pohybu a obchádzania. Vizuálny polomer bude možné doladiť po kontrole na tablete.
- [x] **Kolízie archeologických ruín:** kamenné základne ruín majú vlastný kruhový kolízny obrys. Ruiny blokujú joystick aj automatickú trasu; hráč ich môže stále skenovať/objavovať z existujúcej interakčnej vzdialenosti. Pridané testy priameho pohybu aj obchádzania.
- [~] **Presná kolízia jadrového reaktora:** procedurálny reaktor používa vlastný profil zodpovedajúci vykreslenej základni; joystick aj tap-to-move rešpektujú užší fyzický obrys a ponechávajú voľný priestor vedľa modelu. Automatické regresné testy sú pridané.
- [x] Repo `main`: CI pre rozšírený atlas budov prešlo — všetkých 318 testov úspešných, kontrola JavaScript syntaxe aj statický build úspešné. Vizuálne overenie na tablete stále čaká.
- [x] Testy zahŕňajú pohyb, kampane, biómy, expedície, save/migráciu, mobilné správanie, Co-op bezpečnosť, relay API, smerové pózy, regresné kontroly HUD/onboardingu a odlišné materiálové, atmosférické, dekoratívne a výrobno-strojové profily.
- [x] Automatické testy pokrývajú perzistentné odkrývanie jednotlivých dlaždíc, hranice odomknutých sektorov a skrytie nepreskúmaných ložísk na minimape; vizuálne overenie v hre ešte chýba.
- [ ] Relay miestnosti sú iba v pamäti procesu; reštart servera ich vymaže.
- [ ] Tabletové vizuálne overenie a dvojzariadeniové hranie neboli vykonané.


- [x] **Kontrola rozšírenia atlasu služobných budov:** CI pre commit `b41889f7` prešlo — 320/320 testov, kontrola JavaScript syntaxe aj statický build úspešné. Vizuálne overenie na tablete zostáva otvorené.


- [x] **Reaktor a logistické uzly — vizuálny blok:** jadrový reaktor, rozdeľovač a zlučovač majú nové izometrické modely v atlase, prevádzkové svetlá, vlastné výberové/kolízne siluety a cache refresh rendereru. Reaktorová fyzická kolízia kopíruje obal stavby, nie celú dekoratívnu platformu. Automatické testy pokrývajú zásah, priechod okolo aj fyzickú kolíziu; tabletové overenie zostáva otvorené.

- [x] **CI po doplnení reaktora a logistických uzlov:** 322/322 testov úspešných, kontrola JavaScript syntaxe aj statický build úspešné (run `48623686744`).


- [~] **Drony — vizuálne pracovné stavy:** rozlíšené farebné profily opravy, zásobovania a logistiky; doplnené rotorové blur, pulzujúce stavové svetlo, kývanie nákladu a iskry opravárenského nástroja. Automatické testy kontrolujú odlišné profily; tabletové overenie zostáva otvorené.


- [~] **Robotickí pracovníci — animácia a silueta:** spevnené vizuálne kĺby nôh a ramien, synchronizovaný protichodný pohyb končatín počas chôdze a pulzujúci pracovný indikátor na hrudníku. Bez zásahu do simulácie kolonistov, trás alebo profesií; tabletové overenie ostáva otvorené.
\n- [~] **Robotickí pracovníci — vizuálny blok:** doplnené profesijne odlíšené pancierové panely pre osem profesií, kĺbové detaily nôh, kovové chodidlá a pulzujúca anténa; pri práci sa zobrazujú profesijne odlišné nástroje s animovaným pohybom. Zachovaná existujúca smerová animácia a herné pracovné cykly. Testy kontrolujú osem jedinečných farebných profilov. Tabletové overenie zostáva otvorené.\n

- [~] **Robotické pracovné animácie:** doplnené profesijne a pracoviskovo špecifické profily nástrojov/indikátorov; testy rozlišujú ťažbu, spracovanie, montáž, pestovanie, zdravotnú službu a servis. Herná simulácia a produkčné časy sa nemenili.


- [~] **Výrobné stroje — animované mechanizmy na atlasových modeloch:** sprite verzia už nezostáva iba pri pulzujúcom stavebnom svetle; doplnené sú malé typovo odlišné pohyblivé mechanizmy pre ťažbu, generátor, pec, rafinériu, montáž a jadrový reaktor. Animácia je časovo deterministická a nemení produkciu ani spotrebu. Automatické testy kontrolujú šesť rozdielnych profilov; čitateľnosť a mierka čakajú na tabletové overenie.

- [~] **Priestorové pôdorysy výrobných stavieb:** veľké výrobné a servisné budovy (generátor, taviaca pec, rafinéria, lis, sklad, reaktor a kolónske služby) rezervujú pôdorys 2 × 2 dlaždice; vrták a pásové/logistické uzly zostávajú 1 × 1. Kontrola umiestnenia preveruje každú dlaždicu pôdorysu, hranice odomknutého sektora, ostatné stavby, ložiská a ruiny. Staršie uložené stroje bez rozmerov dostanú pôdorys podľa aktuálnej definície a nové stroje ukladajú rozmery explicitne. Toto je prvý stavebný krok reorganizácie priemyselného areálu; presné rozloženie výrobných liniek a dopravníkov v jednotlivých sektoroch bude nasledovať. Tabletové overenie zostáva otvorené.

- [~] **Štartovací výrobný areál – priestorová osnova:** pevné objekty dostali nové neprekrývajúce sa kotvy: HUB (10,8), pec (14,8), expedície (18,8), výkupňa (18,12) a štartovací modul (10,18). Rozloženie rešpektuje pôvodné úvodné ložiská a ruiny. Pridaná je súvislá sieť servisných koridorov medzi HUB-om, výrobnou pecou, expedičným centrom, výkupňou a štartovacím modulom. Koridory majú samostatný priemyselný povrchový vizuál, sú priechodné a stavebný systém na nich nedovolí umiestniť stroje ani pásy. Uloženia zachovávajú postup a obsah, no pevné príbehové objekty sa pri načítaní zarovnajú na nové kanonické pozície. Automatické regresné testy a tabletové vizuálne overenie ešte treba dokončiť.

- **Spresnenie štartovacieho areálu:** kotvy expedície, výkupne a štartovacieho modulu sú posunuté tak, aby všetky pevné budovy zostali celé v odomknutej štartovacej oblasti a neprekrývali pôvodné ložiská ani ruiny. Servisná cesta bola upravená mimo medenej a niklovej žily. Testy Co-op umiestňovania, expedícií, kolízií a pevného layoutu používajú nové kotvy.

- **Dokončenie kotiev štartovacieho areálu:** expedičné centrum je na (16,6) a výkupňa na (14,11). Obe stavby sú v štartovacom sektore, majú samostatné prístupy a neprekrývajú sa s pecou ani surovinovými žilami. Migrácia starých pozícií zachováva aktívnu expedíciu a zarovnáva budovu na novú kotvu.

- **Kontrola kolízií pevnej infraštruktúry:** stavebný systém teraz rešpektuje aj HUB, pec, výkupňu, expedičné centrum a štartovací modul, nielen hráčom postavené stroje. Veľký pôdorys nesmie zasiahnuť ani jedinú dlaždicu ich plochy. Južný servisný koridor bol odsunutý vedľa štartovacieho modulu, aby nekreslil ani nerezervoval jeho podlahu.


- [~] **Štartovacie výrobné ostrovy — prvé rozmiestnenie:** do priemyselného areálu pribudli dve vizuálne vyznačené odporúčané plochy 2×2: energetika (9,12) pre generátor a spracovanie (13,13) pre tavnú pec/ďalší spracovací stroj. Plochy sú mimo servisných ciest, ložísk, ruín a pevných príbehových budov; renderer ich odlišuje jemným farebným lemovaním. Nie sú povinnými stavebnými zónami, takže hráč nestráca slobodu rozmiestnenia. Automatické testy kontrolujú čistotu plôch a možnosť umiestniť na ne 2×2 stroje. Ďalší krok: nadviazať ťažobné body a krátke dopravníkové napojenie bez blokovania pohybu. Tabletové vizuálne overenie zostáva otvorené.


- [~] **Štartovacie výrobné napojenie — ťažba, logistika a sklad:** doplnené odporúčané pracovné plochy pre skladovanie (6,12) a budúce rozšírenie (6,16), mimo ložísk, ruín, pevných budov a servisných ciest. Pridané dve označené logistické trasy: železná ruda smerom k spracovaniu a uhlie smerom k skladu. Pásy možno stavať na vyznačených trasách; na jedinom križovaní servisnej cesty (12,13) je vyznačený nadjazdový priechod. Ostatné cestné dlaždice zostávajú chránené pred stavbou pásov. Trasy sú odporúčané a nezakladajú automaticky stroje ani nemenia ekonomiku. Automatické testy pokrývajú dostupnosť pásov, ochranu ciest a čistotu skladových plôch. Zostáva overiť orientáciu pásov a čitateľnosť značenia priamo na tablete.


### Priame dotykové presúvanie budov
- [x] V režime Pohyb možno chytiť existujúcu hráčom postavenú budovu a potiahnuť ju priamo na nové miesto na mape.
- [x] Zachováva sa bod uchopenia vo vnútri pôdorysu, takže budova pri ťahaní neskáče pod prst.
- [x] Uvoľnenie prsta používa existujúcu validáciu celého pôdorysu, kolízií, ložísk, ruín a odomknutých polí; Co-op presun ide cez existujúcu požiadavku hostiteľovi.
- [x] Krátke ťuknutie na budovu naďalej vyberá budovu a otvára jej detaily; presun sa začne až po potiahnutí.
- [ ] Manuálne overiť dotykové ťahanie na tablete, najmä pri priblížení a pri okrajoch veľkých sprite-ov.


### Rozšírené testovanie výrobných napojení
- [~] Výstupné porty strojov a skladov sa počítajú z vonkajšej hrany celého pôdorysu vrátane otočenia; zdrojová dlaždica je posledná obsadená dlaždica budovy. Tým sa odstráni posielanie materiálu do vlastného pôdorysu 2×2.
- [x] Testovacie zostavy rozdeľovačov a výroby používajú neprekrývajúce sa pôdorysy; neplatné staré testovacie rozmiestnenia boli nahradené reálnymi pásmi a skladmi.
- [x] Pridané testy výstupov skladov a pecí vo všetkých štyroch smeroch a test rotovaného obdĺžnikového pôdorysu zo staršieho uloženia.
- [ ] Po úspešnom CI doplniť samostatné prehliadačové smoke/E2E testy menu, nového uloženia, hrania, dotykového ovládania a obnovy po reload; následne manuálne overiť na tablete a v dvoch zariadeniach Co-op.


## Automatizované hranie v reálnom Chromium prehliadači
- [x] Pripravená Playwright infraštruktúra pre desktop Chromium a mobilný profil Pixel 7.
- [x] Testovacie scenáre skutočne otvárajú hru a klikajú na menu, päť slotov, nastavenia, multiplayer formulár, inventár, minimapu, sprievodcu, HUD a všetkých 12 kariet manažmentu.
- [x] Debug konzola sa v testovacom režime otvára a zatvára cez skutočné tlačidlá.
- [x] Test scenár overuje uloženie a opätovné načítanie slotu po obnovení stránky.
- [x] Debug režim poskytuje iba read-only snímku herného stavu, aby test vedel overiť skutočný pohyb hráča, rotáciu a zoom bez zásahu do hry.
- [x] GitHub Actions spúšťa Chromium testy a ukladá screenshoty, video, trace a konzolové chyby ako artefakty pri zlyhaní.
- [x] Prvý úspešný CI beh: 7 reálnych Chromium scenárov prešlo, 1 desktopový skipol mobilný-only test; 363 jednotkových testov, syntax a build tiež prešli.
- [x] Opravené testovacie mazanie localStorage pri reload-e; uloženie sa teraz kontroluje naprieč obnovením stránky.
- [x] Všetkých 12 kariet manažmentu sa v prehliadači otvorí a vykreslí; debug konzola sa otvára a zatvára bez chyby.
- [~] Rozšírené hranie cez prehliadač: pridaný test reálneho kliknutia na ložisko, pohybu postavy k nemu, ťažby cez tlačidlo AKCIA a výberu suroviny v batohu; pridaný test uzamknutej výstavby pred opravou pece a reálneho verbovania kolonistu so zmenou kreditov. Ďalšie scenáre: oprava pece, odomknutie automatizácie, umiestnenie/rotácia/presun/búranie budov, výrobný tok, obchod, expedície, výskum, drony, blueprinty a biómy.
- [ ] Samostatne vykonať manuálny test na fyzickom tablete a dvojzariadenový Co-op test; automatizácia prehliadača ich nenahrádza.


## Ovládanie výskumných kariet – oprava a regresný test
- [x] Výskumné karty majú vlastnú zvislú posúvateľnú oblasť, aby sa zoznam nezrezával vnútri manažmentu.
- [x] Výskumný zoznam podporuje koliesko myši, fokus/klávesnicu a dotykové zvislé posúvanie (touch-action: pan-y).
- [x] Pridaný Chromium E2E test, ktorý overuje reálnu výšku obsahu, overflow, zmenu scroll pozície kolieskom a klávesou End, dostupnosť poslednej karty a mobilné touch CSS.
- [ ] Manuálne overiť na fyzickom tablete/telefóne, že swipe prstom po kartách výskumu plynulo posúva obsah.


### Pohyb a posúvanie výskumných kariet — reálny dotykový test
- [x] Rozšírený Chromium E2E scenár: desktop skúša koliesko myši, klávesy End/Home a návrat na prvú kartu.
- [x] Mobilný Chromium posiela skutočné dotykové udalosti cez emulované zariadenie; testuje potiahnutie prstom nahor aj nadol a overuje zmenu scroll pozície.
- [x] Overuje sa, že prvá aj posledná karta sú po posunutí reálne viditeľné vnútri výskumného panela.
- [x] Opravený nezávislý E2E problém: pred testom ručnej ťažby sa zatvorí predvolene otvorená minimapa, ktorá prekrývala tlačidlo AKCIA.
- [ ] Čakať na CI; úspešnosť dotykového gesta sa označí až po zelenom behu Chromium.

### Výskum — priame ťahanie kariet prstom
- [x] Výskumný zoznam má explicitné pointer-drag posúvanie; potiahnutie mimo tlačidiel mení scroll pozíciu priamo.
- [x] Počas ťahania sa vypne výber textu a karta sa neaktivuje omylom; klikacie tlačidlá výskumu zostávajú interaktívne.
- [x] Dotykový E2E scenár overuje pohyb hore aj dole; desktop scenár overuje koliesko a Home/End.
- [ ] Čakať na CI nového commitu; následne opraviť prípadné zlyhania a overiť ručne na tablete.

## Hĺbkový QA audit — 10. 12. 2026

### Rozsah a vykonanie
- [x] Statická kontrola udržiavaných JS/HTML súborov (runtime, UI, multiplayer, server, testy); dodávateľský minifikovaný `lib/peerjs.min.js` nebol ručne auditovaný.
- [x] Kontrola listenerov, intervalov/timeoutov, RAF slučky, delta-time, NaN/undefined, async multiplayer operácií a dotykových konfliktov.
- [x] Dočasný Node.js QA skript: 1 000 simulačných tickov, nulové suroviny, vysoký upgrade tier, poškodené A/B uloženia a neplatné delta-time.
- [x] Dočasný Node skript odstránený; užitočné regresné testy presunuté do `tests/state.test.js`, `tests/movement.test.js` a `tests/production.test.js`.
- [x] V CI prešlo 368/368 Node testov: 1 000 tickov, nulové suroviny, tier 100, obnova po poškodenom JSON, manuálna ťažba a ostatné existujúce testy; hard cap úrovní upgrade systému nie je v kóde definovaný.
- [x] Opravené neplatné delta-time: `updateSimulation` teraz normalizuje undefined/NaN/Infinity/záporné hodnoty na nulu.
- [x] Opravená normalizácia starých uložených pozícií hráča/kamery a úrovní upgrade, aby reťazce `NaN`/`Infinity` nepoškodili stav.
- [x] Opravené posúvanie výskumu: manažmentový drawer má pevné hranice viewportu, `#mgmt-scroll-body` je flex scroll oblasť a `.research-list` dostáva reálnu výšku; odstránený chybný vlastný drag handler, ponechané natívne `overflow-y:auto` a `touch-action:pan-y`.
- [x] Výskumný archív a denník majú limitovanú výšku; na nízkej landscape obrazovke sa zároveň zmenší navigácia na 6 stĺpcov a zmenší sa horný panel, aby technologické karty dostali použiteľnú výšku.
- [x] Opravené prekrývanie HUD tlačidiel minimapou: v portréte je pod tutoriálom doľava, v landscape je hore na stred, mimo batohu, joysticku a AKCIA.
- [x] Playwright headless Chromium cez lokálny server `127.0.0.1:3000`: 390×844 portrét + 844×390 landscape, štart, pohyb, AKCIA, inventár, manažment, minimapa, pauza, reštart, posúvanie výskumu myšou/klávesnicou/dotykom; zachytávanie `console.error` a `pageerror` — 15 passed, 1 mobile-only skip, bez chýb.
- [x] Dočasný portrétny E2E súbor odstránený; jeho scenár je súčasťou `tests/e2e/factory.spec.js`.
- [x] Finálny CI beh `48672458018`: 368/368 Node testov, syntax/build úspešné, Chromium E2E 15 passed + 1 mobile-only skip; dôkazy: [browser artifacts](https://github.com/nosayy/Factory-Tycoon/actions/runs/48672458018/artifacts/16467367645).

### Nájdené chyby podľa závažnosti
- [~] **MAJOR — Co-op zrušenie pripájania:** doplnený session token pre `joinRoom()` a `_connectClientRelay()`; neskorý `relay_ready` po `disconnect()` už nesmie obnoviť spojenie. Pridaný regresný test oneskorenej udalosti. Čaká sa na zelené CI. Súbory: `Coop/coopManager.js`, `tests/coop-security.test.js`.
- [x] **MAJOR — výskumné karty nebolo možné posúvať:** drawer nemal obmedzenú výšku a zoznam sa roztiahol na celú výšku obsahu (bez scroll viewportu); navyše vlastný drag handler mieril nesprávne a `touch-action:none` blokovalo gesto. Opravené viewportovým layoutom draweru, flex výškami a natívnym scrollom `.research-list` v `style.css`/`Ui/management.js`.
- [x] **MAJOR — minimapa blokovala AKCIA v mobile na 390×844:** minimapa prekrývala rýchle ovládacie prvky aj AKCIA v kompaktnom landscape. Opravené umiestnením mimo ovládacích zón v portréte aj landscape v `style.css`; Playwright teraz kontroluje zásahové body batohu a AKCIA.
- [x] **MAJOR — poškodený starý save mohol načítať NaN/Infinity pozíciu hráča a nekonečný batoh:** normalizácia preberala číselné polia bez validácie. Opravené v `Core/state.js`.
- [x] **MINOR — neplatné delta-time mohlo zmeniť súradnice hráča na NaN:** `updateSimulation` používal delta bez vstupnej validácie. Opravené v `Core/simulation.js`.
- [ ] **CRITICAL — nič potvrdené v tomto audite.**

### Pamäť a životný cyklus
- [x] Nenašiel sa potvrdený opakovaný listener/timer leak pri bežnom single-page životnom cykle. Globálne handlery a RAF slučka sa registrujú pri štarte aplikácie; menu timer má cleanup a serverový sweep timer je `unref()`.
- [ ] Co-op asynchrónna operácia po `disconnect()` zostáva otvoreným lifecycle/race problémom vyššie.

### Počasie — búrkový blesk a svetelná odozva
- [x] Búrka dostala deterministický cyklus krátkych zábleskov s druhým slabším dozvukom; blesk má vlastnú kreslenú siluetu a studenú svetelnú žiaru.
- [x] Záblesk je iba renderovacia vrstva, nezasahuje do simulácie, poškodenia ani ekonomiky; nepoužíva nové intervaly, timery ani alokované particle entity.
- [x] Pridané testy vrcholu záblesku, dozvuku, opakovateľnej pozície a bezpečného spracovania NaN/záporného času.
- [ ] Overiť intenzitu a čitateľnosť blesku na tablete pri dennom aj nočnom cykle a pri zníženej grafickej kvalite.


### Vizuálne spojenie pravouhlých dopravníkov
- [x] Renderer rozpozná skutočný kolmý prívod z predchádzajúceho pásu podľa jeho smeru výstupu; neoznačí ako zákrutu obyčajné susedstvo ani pás smerujúci mimo cieľa.
- [x] Pri 90° napojení vykreslí zaoblený transferový žľab s tmavým kovovým lemom a pohyblivým svetelným signálom, ktorý opticky spojí bočný vstup s výstupným smerom.
- [x] Zmena je výhradne vizuálna; fyzický tok surovín a pravidlá smerovania zostávajú v Core/logistics.js.
- [x] Regresný test pokrýva oba smery bočného vstupu, rovný prívod a nepripojený pás.
- [ ] Vizuálne overiť na tablete pri všetkých štyroch smeroch a pri rôznych úrovniach zoomu.


### Robotickí pracovníci — skutočný pracovný cyklus a stavové menovky
- [x] Robot už netrávi iba krátky okamih na pracovisku: vizuálny cyklus má cestu na pracovisko, dlhšiu pracovnú fázu a návrat k HUB-u.
- [x] Pracovná fáza používa existujúce profesijné nástroje a pracovné animácie; simulácia produkcie, úlohy kolonistov a ekonomika sa nemenia.
- [x] Nad robotom sa zobrazuje meno a profesia, pod menom stavová menovka PRACUJE / PRESUN / VOĽNÝ.
- [x] Testy pokrývajú odchod, pracovnú fázu, návrat aj neplatný/negatívny čas.
- [ ] Overiť čitateľnosť menoviek a pohyb robotov na tablete pri rôznych úrovniach zoomu.

### HUB — pristávacia plocha a navádzacie svetlá
- [x] Atlasové aj procedurálne vykreslenie HUB-u majú čitateľnú pristávaciu plochu pred vstupom; plocha je súčasťou renderovacej vrstvy a nemení kolízie ani stavebný priestor.
- [x] Štyri navádzacie segmenty pulzujú postupným svetelným signálom, aby bolo jasné, kde drony pristávajú.
- [x] Pridaný deterministický profil dokovacej plochy s ošetrením neplatného času a počtu obsadených stanovíšť.
- [x] Regresný test pokrýva pulz, fázu navádzacieho majáka, kapacitu štyroch stanovíšť a chybné vstupy.
- [ ] Overiť čitateľnosť plochy na tablete pri minimálnom a maximálnom zoome a pri zapnutej hmle vojny.

### HUB — živý stav dokovania dronov
- [x] Dokovacie svetlá odrážajú počet dronov, ktoré sa podľa aktuálnej letovej fázy skutočne nachádzajú pri HUB-e; priblíženie k HUB-u dostáva samostatný svetelný signál.
- [x] Profil rozlišuje stav DOCKED / APPROACHING / IN_FLIGHT / IDLE a bezpečne spracúva chýbajúce dronové dáta aj neplatný čas.
- [x] Rovnaký stav sa vykresľuje v atlasovej aj procedurálnej verzii HUB-u.
- [x] Pridaný regresný test pre prázdnu flotilu, dokovaný dron a poškodené vstupy.
- [ ] Overiť synchronizáciu svetiel s vizuálnym pristátím na tablete a v Co-op; súčasné dronové letové cykly sú renderované vizuálne, nejde o nový ekonomický stav nakladania.

### HUB — svetelný obvod základne
- [x] Za budovou sa vykresľuje samostatný obvodový navigačný okruh podľa skutočného pôdorysu HUB-u.
- [x] Štyri rohové/smerové majáky pulzujú a postupne vysielajú svetelný signál; vnútorný obrys jemne reaguje na čas.
- [x] Efekt je iba na renderovacej vrstve: nevytvára cesty, kolízie, zakázané stavebné miesta ani povinné logistické trasy.
- [x] Efekt sa kreslí pod HUB-om, takže zostáva správne prekrytý budovou a funguje s atlasovým aj procedurálnym vzhľadom.
- [x] Pridaný test deterministického pulzu, obiehania majáka a neplatného času.
- [ ] Overiť vizuálnu čitateľnosť na tablete pri rôznych úrovniach zoomu a počas počasia.

### Vizuálne rozlíšenie hráčových výrobných a servisných budov
- [x] Sklad dostal modrý obrys a vnútorné deliace značky, ktoré vizuálne evokujú skladové sloty.
- [x] Výrobné stroje dostali tlmenú pracovnú zónu s centrálnym pracovným označením.
- [x] Energetické budovy majú žlté výstražné značenie a bezpečnostný prstenec.
- [x] Kolonistické budovy majú zelené servisné/ekologické označenie.
- [x] Značenie sa viaže na skutočný pôdorys vrátane otočených budov; pásy a neznáme typy nemení.
- [x] Ide výhradne o dekoráciu pod budovou. Nepridáva kolízie, rezervované miesta, povinné rozmiestnenie ani logistické cesty.
- [x] Pridané regresné testy kategórií a výnimiek.
- [ ] Overiť kontrast a čitateľnosť na tablete pri malom zoome a pri prekrývaní viacerých budov.

### Priemyselné podlahové základy pod hráčovými budovami
- [x] Rozšírené farebné identifikačné značky o nízky tmavý montážny podklad, aby budovy vizuálne sedeli do terénu.
- [x] Pridaný jemný obrys a štyri rohové montážne body podľa kategórie budovy.
- [x] Podklad používa skutočný uložený pôdorys budovy; otočené a staršie budovy bez rozmerov dostanú správne bezpečné rozmery.
- [x] Značenie sa kreslí pod sprite a nezasahuje do stavebnej mriežky, kolízií, pohybu, pásov ani logistiky.
- [x] Pridaný test geometrie pri otočení, starých uložených rozmeroch a nepodporovaných typoch.
- [ ] Overiť, či sa podklady pri hustom zoskupení budov vizuálne nezlievajú a či sú čitateľné na tablete.

### Jemnejšie prechody medzi biómami
- [x] Vykresľovacia vrstva zisťuje susedné biómy na severnej, východnej, južnej a západnej hrane dlaždice.
- [x] Pri skutočnej zmene biómu pridáva krátky farebný prechod z akcentovej farby terénu; rovnaké biómy zostávajú bez dodatočného prekrytia.
- [x] Prechod je deterministický a nemení vlastníctvo dlaždíc, Fog of War, odomykanie sektorov, pohyb, kolízie ani stavanie.
- [x] Pridané testy výberu hraničných strán vrátane rovnakých biómov a chýbajúcich susedov.
- [ ] Vizuálne overiť všetkých päť biómov na skutočných hraniciach mapy v Chrome/tablete a pri odomykaní nového územia.

### Jemná vegetácia a vietor v prirodzenom teréne
- [x] Pridané riedke suché trsy do skalnatých/vrstevnatých oblastí a mokraďové steblá do močiarneho terénu.
- [x] Steblá sa jemne kývu podľa času a deterministickej fázy dlaždice; nevznikajú nové particle objekty ani časovače.
- [x] Dekorácie sa kreslia iba na odomknutom teréne a vynechávajú vybrané strategické ložiská.
- [x] Kryštálové a vulkanické oblasti zostávajú bez nevhodnej vegetácie.
- [x] Pridané testy deterministického kývania, limitov animácie a bezpečného spracovania neplatného času.
- [ ] Skontrolovať hustotu vegetácie a čitateľnosť pri zoomovaní na tablete; vizuálne porovnať všetkých päť biómov.

### Ruiny — terénny signál objavovania
- [x] Okolo neobjavených ruín sa kreslí jemný pulzujúci archeologický signál s obiehajúcim skenovacím oblúkom a tromi orientačnými bodmi.
- [x] Po objavení sa signál prepne na tlmený azúrový obvod; rešpektuje stav ruiny.
- [x] Signál sa vykresľuje na zemi pod siluetou ruiny, nezasahuje do kolízií, pohybu, interakcie ani odomykania.
- [x] Pridané testy oboch stavov, deterministického profilu a neplatných vstupov.
- [ ] Overiť čitateľnosť signálu pri rôznych úrovniach zoomu a počas odhaľovania Fog of War na tablete.

### Ložiská — čitateľnosť bohatosti zdrojov
- [x] Veľkosť povrchového ložiska teraz rozlišuje tri úrovne bohatosti.
- [x] Počet jemných obvodových kruhov priamo zodpovedá richness 1–3; halo pulzuje deterministicky podľa času a súradníc.
- [x] Zachované sú odlišné materiálové siluety, radarové zvýraznenie a biome bonusový prstenec.
- [x] Neplatné alebo chýbajúce richness hodnoty bezpečne spadnú na základnú úroveň; pridané regresné testy.
- [ ] Overiť čitateľnosť malých ložísk a prstencov pri minimálnom zoome na tablete; skontrolovať, že sa signály nestrácajú pod budovami.

### Ťažobné stroje — viditeľný cyklus extrakcie
- [x] Vrták má samostatný rotujúci kontaktný mechanizmus a pulzujúcu stopu pri mieste ťažby.
- [x] Ukazovateľ cyklu vychádza zo skutočného `building.timer` a kapacity `bufferOut`; plný výstup alebo vypnutý stroj vizuálne zastaví aktívny efekt.
- [x] Profil rešpektuje skutočné ložisko a jeho bohatstvo, bezpečne ošetruje poškodené hodnoty.
- [x] Opravené zarovnanie kontaktnej hlavy vrtáka: jej stred sa počíta z celého uloženého pôdorysu (vrátane otočených a starších stavieb bez explicitných rozmerov), nie z ľavého horného dlaždicového bodu.
- [x] Pridané regresné testy priebehu cyklu, plného bufferu, vypnutého stroja a neplatných vstupov.
- [ ] Overiť čitateľnosť vrtáka, kontaktnej stopy a výstupného ukazovateľa na tablete pri rôznych zoomoch.
- [x] Vizuálne prepojenie výstupu vrtáka s dopravníkom: renderer overuje skutočný výstupný port a susedný pás so správnym smerom; spoj je zelený a animovaný pri platnom napojení, žltý pri chýbajúcom/nesprávnom páse. Logistika a ekonomika zostávajú nezmenené; regresné testy pokrývajú správny smer aj nesprávnu orientáciu/vzdialenosť.
- [x] Dopravníky zobrazujú stav toku podľa reálneho obsahu pásu a susedného pásu: pohyb, rad materiálu, blokovanie pri plnom nadväzujúcom páse a nepripojený koniec; stav je označený farebným štítkom. Ide o čisto vizuálnu diagnostiku bez zásahu do logistiky.
- Poznámka: ložiská sa v aktuálnej simulácii nevyčerpávajú; vizuál preto zobrazuje skutočný cyklus a buffer stroja, nie vymyslený úbytok zásoby.


### Výrobné linky — stav vstupu a výstupu strojov
- [x] Taviareň, rafinéria a montážna linka zobrazujú stav vstupného a výstupného bufferu podľa skutočných počtov v simulácii.
- [x] Výstupný pás sa identifikuje podľa skutočného výstupného portu a smeru budovy; profil rozlišuje pripravený výstup, plný výstup a nepripojený pás.
- [x] Pridané regresné testy pre počty vstupov/výstupov, plný buffer, správne napojenie aj odpojenie.
- [ ] Manuálne overiť čitateľnosť štítkov a dvoch stavových pruhov na tablete pri rôznych úrovniach zoomu a hustote továrne.


### Logistické uzly — sklad, rozdeľovač a zlučovač
- [x] Sklad zobrazuje stav zásob, naplnenie kapacity a dostupnosť reálneho výstupného portu.
- [x] Rozdeľovač a zlučovač zobrazujú, či držia materiál v medzipamäti a či majú platný nadväzujúci cieľ; vypnutý uzol má vlastný stav.
- [x] Výstup sa kontroluje podľa skutočného smeru a portu; pri pásoch sa vyžaduje správna orientácia, ostatné cieľové budovy sa rozpoznávajú na susednej dlaždici.
- [x] Pridané testy pre sklad s/bez odberu, prázdny sklad, naložený a zablokovaný rozdeľovač, zlučovač a vypnutý uzol.
- [ ] Manuálne overiť prekrytie štítkov na tablete pri viacerých susediacich skladoch a rozbočovačoch.


### Logistické porty — vstupy, výstupy a odbočky
- [x] Rozdeľovač kreslí samostatný vstup, priamy výstup a bočný výstup podľa jeho aktuálnej orientácie.
- [x] Zlučovač kreslí tri fyzické vstupy a jeden výstup; pripojenie vstupu sa overuje podľa smeru prichádzajúceho pásu.
- [x] Sklad zobrazuje výstupný port a reálne prichádzajúce pásy po obvode celej plochy skladu.
- [x] Porty majú zelené potvrdenie platného napojenia a tlmený/žltý signál chýbajúceho napojenia; legacy otočené footprinty sú rešpektované.
- [x] Regresné testy pokrývajú splitter, merger, sklad, nesprávne/chýbajúce odbočky a otočený uzol.
- [ ] Manuálne overiť čitateľnosť spojovacích čiar pri zoomovaní a hustých výrobných zhlukoch na tablete.


### Odovzdávanie nákladu v rozdeľovačoch a zlučovačoch
- [x] Vstupný port kontroluje pás na susednom políčku, ktorý je orientovaný priamo do uzla (opravená chyba detekcie napojenia).
- [x] Pri skutočne uloženom bufferItem sa zobrazuje farebný pulz konkrétnej suroviny smerom k výstupu, len keď cieľ dokáže prijať ďalší kus.
- [x] Rozdeľovač vyberá výstup podľa splitFilter/splitToggle a rešpektuje fallback na druhú vetvu, ak prvá vetva nemá kapacitu.
- [x] Pri filtrovaní sa náklad nepokúša vizuálne poslať nesprávnou vetvou.
- [x] Regresné testy pokrývajú plný pás, fallback vetvu, filtrovaný tok a výstup zlučovača.
- [ ] Manuálne overiť čitateľnosť animácie pri rôznych úrovniach zoomu na tablete.


### Výrobné stroje — viditeľné odovzdávanie hotových surovín
- [x] Taviareň, rafinéria a montážna linka sledujú skutočný obsah výstupného bufferu.
- [x] Výstupný vizuálny kanál používa rovnaký port z Core/logistics.js ako ekonomická simulácia, vrátane otočeného footprintu.
- [x] Animovaný kus materiálu sa objaví iba vtedy, keď susedný pás zodpovedá orientácii a má voľnú kapacitu.
- [x] Chýbajúci pás a plný pás majú odlišný stav; prázdny buffer nevytvára falošný tok.
- [x] Regresné testy pokrývajú pripravený výstup, chýbajúcu trasu, plný pás a otočený stroj.
- [ ] Manuálne overiť čitateľnosť pri rôznych zoomoch a na tablete.


### Výrobné stroje — viditeľný prísun vstupných surovín
- [x] Taviareň, rafinéria a montážna linka rozpoznávajú skutočné pásy, ktoré smerujú do ich footprintu.
- [x] Zobrazujú sa iba materiály prijateľné pre recept danej budovy; montážna linka rešpektuje vybraný recept.
- [x] Pulz vychádza z reálneho itemu na páse a jeho progress hodnoty, nie z vymysleného výrobného stavu.
- [x] Fungujú viacpolíčkové a otočené stroje; nesprávny smer, cudzí materiál a prázdny pás nevytvárajú tok.
- [x] Regresné testy pokrývajú taviareň, montážnu linku, rafinériu, nesprávny smer a otočený pôdorys.
- [ ] Manuálne overiť čitateľnosť viacerých súčasných vstupov na tablete.


### Diagnostika celej výrobnej linky — fyzické napojenia a miesto blokovania
- [x] Diagnostika sleduje reálny výstupný port stroja a pokračuje po pásoch v ich smere.
- [x] Rozlišuje chýbajúci prvý pás, medzeru v trase, plný pás, slučku a dosiahnutý cieľový uzol.
- [x] Vstupná diagnostika kontroluje pásy, ktoré fyzicky smerujú do footprintu stroja, a identifikuje prázdny alebo nesprávny materiál.
- [x] Montážna linka naďalej rešpektuje vybraný recept a chýbajúcu surovinu pomenúva priamo.
- [x] Prioritné zásahy v manažmente zobrazujú presné súradnice stroja na mape.
- [x] Regresné testy pokrývajú chýbajúci vstup, prívodný pás, medzeru vo výstupe, funkčné napojenie na sklad a plný pás.
- [ ] Manuálne overiť diagnostiku na tablete v reálnej továrni s viacerými vetvami a rozdeľovačmi.


### Diagnostika skladov, rozdeľovačov a zlučovačov
- [x] Výrobný report teraz zahŕňa aj logistické uzly; samostatný súhrn zachováva pôvodný počet výrobných strojov.
- [x] Sklad kontroluje skutočné prichádzajúce pásy po obvode celého footprintu, zásobu, kapacitu a výstupný port.
- [x] Rozdeľovač kontroluje zadný vstup, priamu aj bočnú výstupnú vetvu; zlučovač kontroluje tri vstupné smery a jeden výstup.
- [x] Rozlišuje chýbajúci vstup, chýbajúci výstup, plný sklad a zablokovaný výstupný uzol; uvádza konkrétny zásah a súradnice.
- [x] Manažment zobrazuje spoločný zoznam priorít pre stroje, sklady, rozdeľovače a zlučovače.
- [x] Regresné testy pokrývajú správne porty, chýbajúce vetvy, plný downstream pás, kapacitu skladu a zachovanie pôvodného počtu strojov.
- [ ] Manuálne overiť diagnostiku v hustej továrni na tablete; najmä otočené uzly a viacnásobné vetvy.


### Celá výrobná sieť — trasovanie vetiev
- [x] Diagnostika sleduje výstupné trasy výrobných strojov cez pásy, rozdeľovače a zlučovače až po koncové budovy.
- [x] Rozdeľovač rozvetví trasovanie na priamu a bočnú vetvu; sklad a ďalší stroj sa evidujú ako koncové uzly.
- [x] Report počíta pripojené/izolované/neúplné trasy, počet dosiahnutých uzlov a počet vetiev.
- [x] Manažment zobrazuje súhrn siete vedľa diagnostiky strojov a logistických uzlov.
- [x] Pri prerušenej/izolovanej trase vypíše konkrétny zdroj, súradnice, počet chýbajúcich úsekov alebo slučku a odporúčaný zásah.
- [x] Regresné testy overujú dve vetvy končiace v skladoch, chýbajúci úsek, pravouhlé odbočenie pásu a spätnú slučku do zdrojového stroja.
- [x] Trasovanie uchováva samostatnú históriu každej vetvy, takže opakovaná súradnica v tej istej vetve odhalí slučku bez zamieňania dvoch legitímnych vetiev.
- [x] Pravouhlé odbočky rešpektujú existujúcu logistickú logiku: vstupný pás musí fyzicky končiť na cieľovom políčku, jeho vlastný smer môže pokračovať iným smerom.
- [ ] Manuálne overiť zložité siete s viacerými rozdeľovačmi, slučkami a otočenými strojmi na tablete.
- Poznámka: ide o diagnostické trasovanie topológie; neprepisuje herný transport surovín ani nerozhoduje o ekonomickom toku.


### Zjednodušenie herného obrazu a manažmentu
- [x] Odstránené technické štítky a diagnostické prekrytia z pásov, výrobných strojov, ťažobných vrtákov a logistických uzlov v hlavnom svete.
- [x] Skutočný pohyb surovín na dopravníkoch, animácie strojov a jednoduchý prevádzkový signál stroja zostávajú zachované.
- [x] Rozšírená diagnostika výroby a logistiky je v manažmente zbalená a otvorí sa iba na požiadanie.
- [x] Podrobné kontroly a testy zostávajú v kóde; hráč ich nemusí sledovať počas bežného hrania.
- [ ] Manuálne overiť čitateľnosť sveta a manažmentu na tablete pri bežnom hraní.
- **Pravidlo ďalšieho vývoja:** nepridávať ďalšie diagnostické vrstvy ani mechaniky bez jasnej potreby hrateľnosti alebo opravy chyby. Prioritou je dokončiť existujúcu Mapu 1.
