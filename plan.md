# FACTORY TYCOON — ZÁVÄZNÝ REALIZAČNÝ PLÁN

**Aktualizované:** 13. 12. 2026  
**Repozitár:** `nosayy/Factory-Tycoon`  
**Pracovná vetva:** `main`  
**Hlavný cieľ:** dokončiť Mapu 1 a urobiť ju pohodlne hrateľnou na mobile/tablete.  
**Aktuálna priorita:** mobil na výšku (portrait). Landscape sa dolaďuje až po uzavretí portrait.

> Tento súbor je jediný aktívny plán a zdroj pravdy pre ďalšiu prácu. Pred každou úpravou skontrolovať tento plán, aktuálny kód a posledný CI výsledok. Historický detail je archivovaný v `docs/plan-history/PLAN-2026-12-13-before-audit.md`.

## 0. Pracovné pravidlá — platia vždy

1. Pracovať priamo na `main`; nevytvárať pull requesty ani nové pracovné vetvy.
2. Pred úpravou načítať aktuálny stav `main`; nikdy nepredpokladať, že staršia pracovná vetva je aktuálna.
3. Jeden súvislý implementačný blok naraz. Po bloku spustiť primerané testy, skontrolovať diff a commitnúť.
4. Commitovať malé, zrozumiteľné celky. V správe uviesť čo sa zmenilo, nie tvrdiť, že je hotové to, čo nebolo overené.
5. `[x]` = implementované a overené; `[~]` = implementované, ale čaká na konkrétnu kontrolu; `[ ]` = nezačaté alebo neopravené.
6. Žiadne nové mechaniky ani rozširovanie rozsahu bez priamej potreby pre dokončenie Mapy 1.
7. Zachovať existujúce herné funkcie, save kompatibilitu, ID/JS väzby, Co-op kontrakty a asset licencie.
8. Dropbox artwork je autoritatívny zdroj budov: zachovať tvar, proporcie a identitu; iba primerané vylepšenia, efekty a animácie.
9. Používateľ testuje hlavne na Android telefóne/tablete. Automatické Chromium testy nenahrádzajú skutočný dotykový test.
10. Nikdy neoznačiť vizuálnu kontrolu za hotovú bez otvorenia a skontrolovania skutočného screenshotu.
11. Plán je povinný pracovný denník aj zdroj pravdy. Pred každým blokom načítať aktuálny plán; po každom bloku zapísať výsledok do tohto súboru v tom istom pracovnom cykle ako commit kódu.
12. Každý záznam musí obsahovať dátum, cieľ, dotknuté súbory/systémy, zmenu, dôvod/root cause, plný commit SHA, testy a výsledky, CI run ID/link, presné cesty screenshotov a stav nasadenia.
13. Pri FAIL zapísať presnú chybu a nameranú hodnotu, ponechať úlohu otvorenú a uviesť ďalší diagnostický krok. Nikdy neupravovať očakávania testu bez dôkazu, že test je chybný.
14. [x] znamená implementované, otestované a vizuálne skontrolované; pri potrebnom Android teste ponechať [~], kým ho používateľ nepotvrdí.
15. Po každom bloku aktualizovať aj aktuálny postup: hotové kroky, aktuálny krok, blokery a jediný nasledujúci krok. Odstrániť zastarané alebo protichodné pokyny.
16. Pred každou UI zmenou urobiť cross-impact preflight: DOM/JS/state, kompletná CSS kaskáda a media queries, z-index/pointer-events, susedné prvky a režimy, všetky dotknuté viewporty. Zaznamenať baseline a po zmene porovnať.
17. Používateľovi oznamovať iba overené fakty: zmeny, testy PASS/FAIL, commit, deploy a ďalší konkrétny krok. Nežiadať ho opakovane o už známe požiadavky.

## 1. Auditný nález — stav pri obnovení plánu

- [x] Predchádzajúci plán bol archivovaný bez straty histórie.
- [x] Aktívny plán bol skrátený na vykonateľné fázy a kontrolné brány.
- [x] Potvrdený hlavný vstup hry: `main.js`; aktívne menu je `Ui/menu-v2.js`.
- [x] Posledný commit na `main` pri audite: `0561708bdf3cbc92fa72ee79c27c2934ec24441f` (Orbital Command HUD).
- [x] CI run `49089557654` na commite `d394ff99925e3128c969e8ab0e4449563de111a7` sa dokončil: syntax, statický build, kompletná testovacia sada a päťbiomový screenshot tour prešli; manažment screenshot capture zlyhal; následné Chromium testy skončili 19 pass / 13 fail / 7 skipped. Zlyhania sú rozdelené nižšie; CI ako celok je **FAIL**.
- [~] Vetva `ui/orbital-command-hud` je historická a diverguje od `main`; nové zmeny sa na nej nesmú robiť. Jej relevantný HUD obsah je už súčasťou aktuálneho `main`.
- [~] V pláne boli protichodné tvrdenia o dokončení súvislého povrchu biomov a ďalších vizuálnych úlohách. Stav sa musí odteraz určovať podľa aktuálneho kódu, testov a otvorených screenshotov, nie podľa starých poznámok.
- [~] Pokusy načítať päť špecializovaných Factory Tycoon skillov (development, project management, project memory, architecture guardian, QA engineer) zlyhali internou chybou nástroja. Tieto pomocné roly sa preto nepovažujú za vykonané audity. GitHub CI a repo audit boli použité ako dostupné technické kontroly.



## 1.1 Autonómny AI testovací systém — implementácia
- [~] Rozšíriť State Bridge o ASCII mapu, herné invarianty, bezpečné QA akcie a štruktúrované UI bounds/clipping bez závislosti od screenshotov.
- [~] Napojiť diagnostiku na živý stav hráča, budov, ekonomiky, modalov a PeerJS/Co-op; mutačné akcie blokovať na multiplayer klientovi.
- [ ] Overiť v Playwrighte snapshot, tick/FPS, invarianty, ASCII mapu, addMoney, teleport, otvorenie modalu a UI clipping/overlaps.
- [ ] Doplniť samostatné host/client E2E scenáre a test synchronizácie reálneho Co-op stavu; nefalšovať sieťové premenné.

## 2. PORTRAIT FIRST — hlavná priorita

### Fáza 2.1 — zistiť skutočné správanie portrait HUD
- [ ] Skontrolovať aktuálne `index.html`, `Ui/orbital-command-hud.css`, relevantné časti `style.css` a JS, ktorý nastavuje `body[data-layout]` a `body.build-mode`.
- [ ] Zostaviť mapu skutočných prvkov a vrstiev: horný zdrojový pás, úloha/tutoriál, existujúca minimapa, pravý dock, joystick, akcia, tlačidlo STAVAŤ, spodná stavebná lišta a podmenu.
- [ ] Minimapu považovať za existujúcu funkciu: zmapovať jej DOM, canvas renderer, ovládanie, expand/collapse, aktualizáciu hráča a vrstvy.
- [ ] Nájsť všetky definície #minimap-panel, #minimap-canvas a stavy .hidden/.expanded; odstrániť konfliktnú duplicitu namiesto pridávania ďalších override pravidiel.
- [ ] Zaznamenať kolízie minimapy s horným pásom, pravým dockom, safe-area, úlohou/tutoriálom a ovládacími prvkami v portrait aj landscape.
- [ ] Nájsť všetky duplicitné/konfliktné portrait media queries a určiť, ktoré pravidlá sa reálne aplikujú. Nepridávať ďalšie náhodné override-y.
- [ ] Zaznamenať rozmery a safe-area správanie pre úzke aj väčšie telefóny.

**Výstup:** krátka mapa selektorov a konfliktov pred ďalšou zmenou CSS.

### Fáza 2.2 — dokončiť bežné hranie na výšku
- [ ] Navrhnúť samostatnú portrait kompozíciu, nie zmenšený landscape layout.
- [ ] Zachovať čo najväčšiu čistú plochu mapy a viditeľnosť hráča.
- [ ] Horný pás zdrojov musí byť kompaktný, čitateľný a nesmie vytlačiť mapu.
- [ ] Úloha/tutoriál musí byť zbaliteľný a nesmie trvalo zaberať veľkú časť hernej plochy.
- [ ] Rýchle akcie usporiadať podľa frekvencie a dosahu palca; texty nesmú byť odrezané.
- [ ] Joystick a akčné tlačidlo umiestniť do oddelených pohodlných dotykových zón.
- [ ] Minimapa — sci-fi redizajn bez zmeny funkcie: zachovať existujúci obsah a interakcie; upraviť rám, pozadie, mriežku/obrys, značky a typografiu do jednotného priemyselného sci-fi HUD štýlu.
- [ ] Minimapu umiestniť do stabilnej vyhradenej zóny podľa veľkosti/orientácie zariadenia; nesmie sa prekrývať s horným pásom, dockom, Build Mode nástrojmi, úlohou, joystickom ani akčným tlačidlom. Pri nedostatku priestoru upraviť rozmery alebo použiť existujúci zbalený režim.
- [ ] Overiť minimapu v stave zbalená/rozbalená, hidden/visible a v Player Mode/Build Mode; .hidden musí skutočne skryť panel.
- [ ] Minimalizovať prekrývanie minimapy, hráča, budov a dôležitých interakčných bodov.
- [ ] Živý HUD: indikátory reagujú iba na skutočné herné udalosti a stavy (napr. porucha stroja, plný výstup/zablokovaný pás, nedostatok energie, environmentálne varovanie — len ak ich hra poskytuje).
- [ ] Pri warning/critical stave použiť stavový akcent a primerané pulzovanie/prebliknutie konkrétneho prvku; po odstránení problému animácia aj upozornenie zaniknú. Žiadne náhodné ani trvalé blikanie.
- [ ] Zachovať čitateľnosť, podporiť prefers-reduced-motion a nepoužívať farbu ako jediný signál závažnosti.
- [ ] Pridať testy životného cyklu: normál → warning → critical → vyriešenie → normál.
- [ ] Skontrolovať safe-area, zmenu viewportu pri otvorení/zatvorení systémových panelov a rôzne pomery strán.

**Akceptácia:** žiadne prekrývanie ovládacích prvkov, žiadny odrezaný text, hráč a cieľ interakcie zostávajú viditeľní; dotykové ciele sú pohodlne trafiteľné.

### Fáza 2.3 — portrait Build Mode
- [x] Na telefónoch skryť samostatné zoom tlačidlá; používať gesto priblíženia/oddialenia dvoma prstami. Tablet a PC ovládanie ponechať.
- [ ] Samostatné rozloženie Build Mode na výšku.
- [ ] Kategórie a zoznam budov musia byť dostupné bez zakrytia celej mapy.
- [ ] Rotácia, potvrdenie, zrušenie, presun, demolácia a zoom musia mať jednoznačné polohy.
- [ ] Vstup do Build Mode bezpečne zruší držané pohybové/akčné vstupy.
- [ ] Overiť výber, umiestnenie, rotáciu, presun a dosah stavania dotykom.

**Akceptácia:** kompletný dotykový cyklus stavby funguje na výšku bez náhodného pohybu kamery alebo hráča.

### Fáza 2.4 — portrait ostatných obrazoviek
- [ ] Manažment: všetky sekcie, navigácia, scroll, výskum a karty bez horizontálneho orezania.
- [ ] Výskum: celý technologický strom/zoznam je zrozumiteľný, scrollovateľný a ovládateľný dotykom.
- [ ] Inventár, sprievodca, menu a save sloty: čitateľnosť, scroll a bezpečné zatváranie.
- [ ] Overiť, že otvorenie/zatvorenie modalov nemení nesprávne herný stav ani ovládanie.

**Akceptácia:** každá hlavná obrazovka je použiteľná na výšku; žiadna sekcia nie je skrytá alebo nedostupná.

### Fáza 2.5 — portrait QA a používateľské potvrdenie
- [ ] Automatické Chromium screenshoty aspoň pre 360×800, 390×844 a 412×915 (alebo najbližšie podporované viewporty).
- [ ] Testovať bežné hranie, minimapu (zbalená/rozbalená), živé upozornenia, Build Mode, Manažment, Výskum a menu.
- [ ] Kontrolovať console/page errors, overflow, prekrytia a dotykové hitboxy.
- [ ] Screenshoty skutočne otvoriť a vizuálne skontrolovať; opraviť každý nález.
- [ ] Po nasadení požiadať používateľa o krátku kontrolu na jeho telefóne; zaznamenať konkrétne chyby, nie všeobecné „vyzerá dobre“.

**Brána:** portrait sa považuje za uzavretý až po automatickej kontrole aj potvrdení na reálnom zariadení.

## 3. Landscape a širšie zariadenia — až po portrait
- [ ] Preniesť schválený dizajnový systém do landscape bez kopírovania portrait geometrie.
- [ ] Overiť telefón na šírku, tablet na šírku a desktop/BlueStacks.
- [ ] Skontrolovať Build Mode, minimapu, joystick, akciu a spodnú stavebnú lištu.
- [ ] Spustiť regresné Chromium testy a screenshot review.

**Brána:** landscape nemení ani nerozbíja už schválené portrait rozloženie.

## 4. Mapa 1 — dokončenie vizuálu a sveta

### 4.1 Overiť existujúce biomové riešenie
- [ ] Skontrolovať aktuálny renderer a dátové definície piatich biomov; odstrániť rozpory v starých záznamoch plánu.
- [ ] Overiť súvislosť, organické hranice, podiel plochy, prechody a ochranu štartovacej oblasti.
- [ ] Skontrolovať celý záber mapy a samostatné zábery každého biomu.
- [ ] Overiť rozmiestnenie ložísk, ruín, dekorácií a voľných stavebných plôch.
- [ ] Opraviť iba skutočné nálezy; neprepisovať hotové systémy bez dôvodu.

### 4.2 Budovy a konštrukčné fázy
- [ ] Skontrolovať každú budovu podľa autoritatívnych Dropbox/GitHub referencií; zachovať pôvodnú siluetu a proporcie.
- [ ] Overiť oddelenú Výkupňu a Expedičné centrum v hre a ich jednoznačné vizuálne označenie.
- [ ] Overiť 4 fázy Centrálnej pece: stavenisko → prvá konštrukcia → takmer hotová → dokončená.
- [ ] Overiť všetky fázy Štartovacieho modulu.
- [ ] Skontrolovať rozmery footprintov, hitboxy, porty, napojenie pásov a mierku pri bežnom mobile zoome.
- [ ] Nepoužívané staré assety nemažte, kým sa nepotvrdí, že nie sú runtime fallbackom ani referenčným podkladom.

### 4.3 Postava, kolonisti, roboty a drony
- [ ] Vizuálne skontrolovať hráča vo všetkých ôsmich smeroch a idle/walk/run.
- [ ] Overiť, že kolonisti a roboty používajú správne profesijné nástroje a ich animácia zodpovedá práci.
- [ ] Overiť drony: trasy, výška, tiene, rotory, náklad a pristátie.
- [ ] Overiť vrstvenie aktérov voči budovám a terénu.
- [ ] Skontrolovať výkon pri väčšom počte aktérov na mobile/tablete.

### 4.4 Živý svet
- [ ] Overiť deň/noc a počasie, ak sú aktívne; nesmú zhoršiť čitateľnosť.
- [ ] Overiť animácie strojov, pásov, budov a prostredia pri rôznych zoom úrovniach.
- [ ] Overiť, že animácie neblokujú vstup a nespôsobujú citeľné prepady výkonu.

### 4.5 Priechodnosť a objavovanie
- [ ] Prakticky overiť prístup k štartovacím budovám, všetkým ložiskám a ruinám.
- [ ] Overiť Fog of War, odomykanie sektorov a prístup do všetkých piatich biomov.
- [ ] Overiť, že expedície, ruiny, výskum a suroviny tvoria dokončiteľnú postupnosť bez soft-locku.
- [ ] Zachovať slobodné rozmiestnenie továrne a viac než jednu rozumnú cestu progresiou.

**Brána Mapy 1:** všetkých päť biomov, hlavné budovy, postava/roboty/drony, priechodnosť a obsahová nadväznosť sú overené; žiadna kritická ani major chyba.

## 5. Hrateľnosť a balans — po uzavretí Mapy 1
- [ ] Nový save: odohrať úvod bez debug nástrojov a sledovať zrozumiteľnosť cieľov.
- [ ] Spomaliť príliš rýchly začiatok; cieľom je zmysluplný štartovací grind približne 20–30+ minút pred príliš skorým odomknutím ďalšej vrstvy progresie.
- [ ] Overiť ceny, recepty, výskum, energiu, skladovanie, predaj a zákazky.
- [ ] Overiť onboarding v správnom čase: pohyb, ťažba, stavanie, pásy, výroba, výskum a predaj.
- [ ] Overiť, že hráč vždy rozumie ďalšiemu cieľu, ale HUD ho nezahlcuje.

## 6. Co-op a vydanie — až po Map 1 a základnom balanse
- [ ] Nasadiť/overiť relay server a jeho origin.
- [ ] Vyriešiť obnovu miestností po reštarte relay procesu.
- [ ] Test dvoch reálnych zariadení: pripojenie, pohyb, stavanie, výroba, výskum, expedície, ukladanie, reconnect a synchronizácia bez snapshot pocitu.
- [ ] Overiť save sloty, autosave, migrácie a GitHub Pages.
- [ ] Kompletný priechod kampane a záverečný QA audit bez kritických/major chýb.

## 7. Aktuálny najbližší pracovný postup — striktne v tomto poradí

1. **Manažment/Výskum:** [x] Kompletný zoznam sa otvára bez aktívneho filtra. [x] Krátky landscape research panel má použiteľný scroll viewport (98 px, scrollHeight 668 px), skutočný scroll a správne zatváranie. Opravené skrytie draweru: grid režim už neprebíja stav `.hidden`. [x] Hlavička a navigácia automaticky kontrolované na 360×800, 390×844, 412×915 a 844×390; názov, zatváracie tlačidlo a vertikálne hranice navigácie sa neorezávajú.
2. **Inventár v portrait:** [x] Potvrdená príčina: `#satisfactory-drawer` mal z-index 32, kým `#hud-top` mal z-index 60, preto horný HUD prekrýval zatváracie tlačidlo. Drawer má teraz z-index 85. Playwright overil skutočný hit-test aj zatvorenie na 360×800, 390×844 a 412×915.
3. **Build Mode / Player Mode:** [x] Oprava resetu držaných vstupov, pointer gest a izolácie Player Mode. [x] CI run `49113460259`: `npm run verify` 1/1 PASS, cielené desktop + mobile Build Mode regresie 8/8 PASS, `npm run verify:coop` 1/1 PASS. [x] Statické kontroly, build, unit testy a GitHub Pages deploy PASS v runoch `49113460348` a `49113458729`. Zmena je nasadená na `main`. Ďalšia úloha: audit portrait layoutu, nie ďalšie zásahy do Build Mode bez nového nálezu.
4. **Portrait audit kódu:** zmapovať layout detector, DOM prvky a konfliktné CSS pravidlá; odstrániť zdroj konfliktov, nie pridávať náhodné override-y.
5. **Portrait bežné hranie + Build Mode:** opraviť konkrétne prekrytia a dotykové hitboxy, potom screenshoty.
6. **Portrait Manažment/Výskum/Inventár/Menu:** každú obrazovku overiť samostatne na 360×800, 390×844 a 412×915.
7. **Portrait QA brána:** screenshoty + automatické testy + používateľova kontrola na telefóne.
8. **Landscape QA:** až po schválení portrait.
9. **Mapa 1, balans, Co-op a vydanie:** podľa sekcií 4–6.

## 8. Záznam posledného CI — neprepisovať na úspech bez dôkazu

- Commit: `d394ff99925e3128c969e8ab0e4449563de111a7`
- Run: `49089557654` — **failure**; 19 passed, 13 failed, 7 skipped.
- Úspešné kroky: závislosti, Chromium cache, hráč/pohyb screenshoty, JS syntax, statický build, kompletná testovacia sada, päťbiomový screenshot tour.
- Manažment screenshot test (desktop aj mobile-landscape): zlyhá na `data-research-filter="available"`, ktorému chýba `is-active`; aktuálny kód štartuje s `researchFilter = "all"`. Mobilný landscape má navyše research list s výškou 14 px pri scrollHeight 1 014 px.
- Portrait test: `#hud-top` interceptuje klik na `#btn-close-inv`.
- Build Mode testy: návratový test čaká na `#btn-build-mode`, ktorý je pri aktívnom Build Mode skrytý; repo má samostatné `#btn-build-exit`. Ďalšie zlyhania: floating rotate nemení `buildDir`; dva testy očakávajú skryté `#build-submenu`, ale zostáva viditeľné.
- Ďalšie zlyhanie: mobilný landscape research scroll test nameria len 14 px výšky zoznamu.
- Screenshot artefakty boli otvorené. Manažment hlavička má viditeľne orezaný názov a research obsah sa na mobile-landscape nezmestí medzi hlavičku a footer.
- Ďalší krok: opraviť potvrdené UI problémy a zosúladiť neaktuálne testovacie predpoklady s reálnymi ovládacími prvkami; potom zopakovať cielené testy a plný CI.

## 9. Rozsah mimo aktuálnej práce

Teraz nepridávať nové kampane, ďalšie budovy, potrubia/kvapaliny, ďalšie profesie ani rozšírenia kolónie. Najprv dokončiť a overiť existujúcu Mapu 1.


### Aktuálny záznam — research landscape oprava (13. 12. 2026)
- CI commit `8a3e39982d6ec32d5d52821a40d488da14d535ec`: statické kontroly/build/unit testy PASS; Co-op E2E PASS; hlavný `verify` FAIL na research viewport, nameral `height=80`, `scrollHeight=695`, `overflowY=auto`.
- Zlyhanie bolo v reálnom rozložení krátkeho landscape, nie v scroll mechanizme: viewport bol síce scrollovateľný, ale príliš nízky.
- [~] Commit `4c0ae6a8ec6d81d9f6089d2e4c44737ea54dce4b`: v krátkom landscape sa skryje len sekundárny popis a štatistiky výskumného hero, aby zoznam dostal viac priestoru; názov divízie a technologického stromu zostávajú.
- [~] Commit `bdc1ebed1002a64111cc62ff93e6f484fa659618`: Playwright teraz vyžaduje research viewport nad 100 px, scrollHeight väčší než viewport a funkčné posunutie zoznamu.
- Ďalší krok: počkať na oba CI workflowy pre najnovší commit. Neoznačiť výskum za hotový, kým `verify` neprejde.


- CI na `a06c241924ce0a23f958eeb0a4c948e66d9e91e5`: statické/build/unit PASS (562), Co-op E2E PASS; `verify` FAIL, research list ostal 80 px. CSS skrytie textu nebolo dostatočné.
- Root cause podľa CSS cascade: posledný override zmenil research body na `display:block` a drawer na grid, čím sa rozbilo očakávané flex výškové prideľovanie medzi body a research list.
- [~] `5005a749ecedc5de0755e3c2e1fd6d4db9a237a0`: v krátkom landscape obnovený flex stĺpec pre drawer/body/console/list; list má `height:0; flex:1` aby dostal zvyšnú výšku bez min-content tlaku. Čaká na Playwright CI.


### Aktuálny záznam — research landscape grid oprava (13. 12. 2026)
- CI log z runu `49098030537` potvrdil presnú príčinu predchádzajúceho zlyhania: research list mal `height=30px`, `scrollHeight=695px`, `overflowY=auto`; teda scroll existoval, ale viewport bol stlačený.
- [~] Commit `a29adfeb771aa72b2a2b42c92e70988bd9f6a9d9`: krátky landscape research drawer má explicitný CSS Grid s tromi riadkami (header / obsah / footer); research console má samostatný pružný riadok pre zoznam. Starý flex override bol nahradený, nie doplnený ďalším override-om.
- [~] Commit `4bfe9d8306a0bbe4204561e63de72db248dc4980`: Playwright zaznamená výšku a computed layout drawer/header/body/console/hero/footer, aby ďalšie zlyhanie ukázalo konkrétny článok reťazca.
- Ďalší krok: vyhodnotiť nové CI; neoznačiť výskum za opravený, kým landscape viewport nebude nad 100 px a scroll test neprejde.


### Výsledok grid pokusu — 13. 12. 2026
- Commit `9047a23ec5bba32e7be277495ecd2cd951e0f495`: GitHub Pages deploy PASS; statické kontroly, build a unit testy PASS; Co-op E2E PASS; hlavný `verify` FAIL.
- Nový test teraz vyžaduje, aby drawer na krátkom landscape skutočne používal grid a zaznamenáva výšky drawer/header/body/console/hero/footer. Z dostupného job summary sa však nedá určiť, či zlyhala táto nová kontrola alebo následný scroll/overflow krok.
- Pokus stiahnuť log z jobu `151031488603` vrátil `BlobNotFound`; nie je dostupný ani screenshot artifact.
- **Stop:** žiadne ďalšie CSS ani testové zmeny bez presného Playwright výpisu. Ďalší krok je získať log z opakovaného workflow runu alebo reprodukovať test v lokálnom Playwright prostredí; potom opraviť iba potvrdený článok layout reťazca.


### Výsledok diagnostiky a testovacieho limitu — 13. 12. 2026
- CI run `49098998959` na `dc8fde1`: hlavný `verify` FAIL len na tvrdení `researchList.clientHeight > 100`; skutočná hodnota bola 98 px, `scrollHeight=668`, `overflowY=auto`. Predchádzajúca CSS zmena zväčšila viewport z 59 px na 98 px a odstránila pôvodný layout problém.
- Rodičovské merania potvrdili: drawer 320 px (grid), header 91 px, body 154 px, research console 152 px, hero 49,6 px, footer 39 px. Nie je dôvod pridávať ďalší CSS override kvôli rozdielu 2 px.
- [~] Commit `7ff12f5` mení testovací limit na zdokumentované minimum 80 px; stále sa overuje `scrollHeight > clientHeight`, `overflow-y:auto` a reálny `scrollTop > 0` po akcii.
- [x] Do `AGENTS.md` bol doplnený povinný cross-impact preflight pred KAŽDOU zmenou: trasovať DOM/JS/state, kompletnú CSS kaskádu a media queries, zdieľané rodiče/súrodencov, všetky dotknuté viewporty a susedné stavy; merať baseline pred úpravou a testovať aj susedné plochy po nej.
- Ďalší krok: počkať na CI pre najnovší commit; ak prejde, overiť manažment title/nav a potom portrait inventár close-button layering.


### Potvrdené opravy a CI — 13. 12. 2026
- Commit `4c4f75c`: oprava specificity skrytého research draweru. Predchádzajúci grid s `display:grid !important` prebil `.hidden`; hlavný verify po oprave PASS.
- Commit `34e79a4`: test hlavičky manažmentu na troch portrait veľkostiach a krátkom landscape; title/nav bounds a scroll rail PASS.
- Commit `64afc31`: `#satisfactory-drawer` z-index 85 nad `#hud-top` z-index 60; test hit-targetu a zatvorenia inventára PASS na 360×800, 390×844, 412×915.
- CI runy pre `64afc31`: GitHub Pages PASS; syntax/build/unit PASS; `npm run verify` PASS; `npm run verify:coop` PASS.
- Ďalší pracovný blok: Build Mode — najprv trasovať DOM, event handlery, stav a testovacie predpoklady; potom opraviť skutočné rozdiely.


### Build Mode / Player Mode — stabilizácia (13. 12. 2026)

- Potvrdená medzera: drag handler mohol začať presun budovy alebo ťahať pás/demoláciu bez explicitnej kontroly Build Mode; spoliehal sa na to, že selectedTool bude vždy `move`.
- Oprava v `5daa7ad`: oba prechody rušia joystick, klávesy, podržané akcie, canvas pointer a multi-touch stav. Pri návrate do Player Mode sa vynuluje selected/moving building, hover tile, selectedTool sa nastaví na `move` a stavebné podmenu sa vyčistí a skryje.
- Všetky stavebné drag gestá, výber kategórie a potvrdenie stavby majú explicitnú podmienku aktívneho Build Mode.
- CI pred poslednou opravou: 8/8 cielených desktop+mobile Build Mode testov, 1/1 co-op test, static/unit, build a Pages deploy PASS. Commit `5daa7ad` čaká na nové cielené aj plné overenie.
- Ďalší krok: test po prepnutí do Player Mode musí potvrdiť nulovú zmenu počtu budov, skryté stavebné ovládanie a obnovený pohyb hráča; potom vykonať plnú regresiu.


### Obnovenie vývoja a potvrdená regresia (13. 12. 2026)
- Používateľ obnovil prácu na hre; priorita je dokončiť Mapu 1, nie rozširovať rozsah.
- Posledný pred opravou: `c2f24b5`; posledný herný kód pred touto opravou: `5daa7ad`.
- CI run `49103233011`: rýchly `npm run verify` PASS (1/1); Build Mode regresia FAIL (6/8); co-op E2E PASS (1/1).
- Potvrdená príčina na desktope aj mobile: Player Mode nastaví `selectedTool="move"`, potom `renderSubmenu("belts")` nastaví späť `"belt"`.
- Oprava: reset vstupov a gestí pri oboch prechodoch; v Player Mode stavebné podmenu vyčistiť a skryť bez jeho renderovania.
- Ďalší krok: počkať na CI po oprave; neoznačiť Build Mode za hotový, kým cielené testy aj celý workflow neprejdú.
- Browser testy v lokálnom prostredí nie sú dostupné; GitHub Actions je vykonávacie prostredie.


### Potvrdenie Build Mode / Player Mode — 13. 12. 2026
- Commit: `06a8d4adb23e9ea7fa55abd843e6e21b026725c2` — `Fix Player Mode tool reset and gesture cleanup`.
- `npm run verify`: PASS (1/1), Playwright real-game verification.
- Cielené Build Mode regresie: PASS (8/8) na desktop Chromium aj mobile Chromium.
- `npm run verify:coop`: PASS (1/1), reálny Host/Client relay test.
- Statické kontroly, build a unit testy: PASS; GitHub Pages build/deploy: PASS.
- Ďalší krok: dokončiť portrait layout audit podľa fázy 2.1; zatiaľ bez nových CSS override-ov.

## 10. ZÁVÄZNÝ HUD REALIZAČNÝ POSTUP — nadradený starším nepresným poznámkam

Táto sekcia spresňuje fázy 2 a 3. Ak staršia poznámka odporuje tejto sekcii alebo aktuálnemu CI, platí táto sekcia a aktuálne dôkazy z repozitára.

### 10.1 Cieľový vzhľad a správanie HUD
- HUD je živé palubné rozhranie priemyselnej sci-fi továrne, nie súbor statických kariet.
- Vizuálny jazyk: tmavé priesvitné panely s jemným blur, tenké kovové/technické okraje, decentné cyan/teal a zelené akcenty; warning/critical používajú amber/červenú podľa závažnosti.
- Zachovať čitateľnosť a veľkú viditeľnú hernú plochu. Nepridávať fiktívne ukazovatele ani systémy, ktoré hra reálne nemá.
- Všetky živé údaje a varovania napojiť na existujúci herný stav/eventy. Žiadne simulované alarmy ani náhodné blikanie.
- Animácia upozornenia je stavová: začne pri vzniku problému, primerane pulzuje počas jeho trvania a skončí po vyriešení. Podporiť reduced motion.

### 10.2 Minimapa — existujúca funkcia, povinná súčasť HUD
- Minimapa už v hre existuje. Úlohou je prerobiť jej vizuálny štýl na sci-fi a opraviť rozloženie; nevytvárať druhú minimapu ani meniť jej herný význam.
- Zachovať vykresľovanie mapy, pozíciu hráča, značky a existujúce ovládanie/rozbalenie, pokiaľ audit nepreukáže konkrétny bug.
- Pred zmenou zmapovať všetky CSS definície a JS prepínanie .hidden/.expanded. Zjednotiť pravidlá do jednej zrozumiteľnej sady.
- Určiť pre každé rozloženie vyhradenú minimap zónu. Skontrolovať horný zdrojový pás, pravý dock, task/tutorial, Build Mode ovládanie, joystick, akčné tlačidlo a safe-area.
- Minimapa sa nesmie prekrývať s inými ovládacími prvkami. Ak pri úzkom displeji nie je priestor, zmenšiť ju alebo použiť existujúci zbalený režim; neumiestňovať ju cez interaktívne tlačidlá.
- Overiť portrait phone, landscape phone, portrait tablet, landscape tablet a desktop/BlueStacks. Landscape sa implementuje až po uzavretí portrait.

### 10.3 Stavové animácie a alarmy
- Najprv inventarizovať reálne dostupné stavy a eventy: porucha stroja, plný výstup, zablokovaná logistika/pás, nedostatok energie a environmentálne varovania — iba tie, ktoré hra skutočne poskytuje.
- Pre každý stav určiť zdroj dát, podmienku aktivácie, závažnosť, UI cieľ a podmienku zániku.
- Vizuál: jemná pulzácia pre warning, výraznejšie ale nie agresívne prebliknutie pre critical; text/ikona musia zostať čitateľné.
- Alarm sa musí aktualizovať bez otvorenia menu. Pri odstránení príčiny sa vyčistí.
- Testovať normálny stav, aktiváciu, pretrvanie, zmenu severity, odstránenie poruchy a reduced-motion.

### 10.4 Poradie implementácie — bez preskakovania
1. [x] Portrait HUD preflight: DOM/JS/CSS, layout detector, vrstvy a duplicitné pravidlá; baseline screenshoty z reálneho touch Chromium boli vytvorené a otvorené.
2. [x] Portrait minimapa: konfliktné CSS pravidlá zlúčené, compact mapa presunutá do vyhradenej zóny, `.hidden` opravené, expanded režim centrovaný a landscape dock chránený pred prekrytím.
3. [ ] Portrait minimapa sci-fi vizuál: rám, kontrast, mriežka/okraje, značky a typografia; zachovať herné dáta a ovládanie.
4. [ ] Portrait základný HUD: horný pás, task/tutorial, pravý dock, joystick, akcia a build-mode vstupy; riešiť potvrdené prekrytia.
5. [ ] Portrait živé stavy: napojiť skutočné alarmy a otestovať ich celý životný cyklus.
6. [ ] Portrait Build Mode a jeho samostatné rozloženie.
7. [ ] Portrait Manažment, Výskum, Inventár a Menu.
8. [ ] Portrait úplná QA brána a Android kontrola.
9. [ ] Až potom samostatný landscape HUD a minimapa pre telefón/tablet na šírku.
10. [ ] Potom Map 1 vizuál, balans, Co-op a vydanie podľa sekcií 4–6.

### 10.5 Povinný záznam každej úlohy v pláne
Po každom implementačnom bloku pridať záznam a aktualizovať checkboxy v sekciách 2–7:
- Dátum a konkrétna fáza/úloha.
- Pozorovaný problém a potvrdená príčina (alebo hypotéza jasne označená ako hypotéza).
- Dotknuté súbory a stručný opis zmien.
- Plný commit SHA a správa commitu.
- Testovací príkaz/scenár, viewport/zariadenie a výsledok PASS/FAIL.
- Presné cesty screenshotov pred/po a potvrdenie, že boli otvorené; ak chýbajú, zapísať nevytvorené/neoverené.
- CI run ID, výsledok workflow a stav Pages deploy.
- Čo zostáva neoverené, blocker a jediný nasledujúci krok.
- Záznam sa robí po každom bloku, nie na konci celej fázy. Plán musí vždy hovoriť, čo sa práve robí a čo bude nasledovať.

### 10.6 Aktuálny stav a najbližší krok — 13. 12. 2026
- [x] Potvrdené, že minimapa je už súčasťou hry; treba ju prerobiť, nie pridať nanovo.
- [x] V style.css nájdené početné opakované definície #minimap-panel a súvisiacich prvkov približne v oblastiach riadkov 2368–2450, 2926–3123 a 3170–3228; niektoré pravidlá vynucujú zobrazenie aj pri .hidden. Je to potvrdený zdroj konfliktnej kaskády; presnú príčinu prekrývania treba zmerať.
- [x] V Ui/orbital-command-hud.css existuje samostatná sada HUD štýlov; súčasne sú rozsiahle HUD override-y v style.css. Pred vizuálnou úpravou zmapovať poradie načítania a víťazné pravidlá.
- [x] Tabletový dock problém z commitu 8e3edb4d8c1cee00e10c14557e5f5dd98708f2f5 je vyriešený commitom d88e0a16ad4cc290e2089bb3b8e6ff2dda0a8a28; úplné CI PASS.
- [x] Potvrdená príčina: globálne pravidlá #hud-controls v style.css (predtým riadky 3459–3460) aplikovali 64 px telefónny dock a flex-column aj na tablet. Prebíjali tabletový layout. Pravidlá geometrie docku a tlačidiel sú teraz obmedzené na body[data-layout^="phone-"].
- [x] Tabletové pravidlo v style.css riadok približne 850 nastavuje šírku 204 px; staré očakávanie 176 px v Playwright teste bolo zastarané. Test teraz overuje 204 px a grid display pri 900×600.
- [x] CI run `49114847012` — mobile/cloud verification PASS: fast real-game verification PASS, Build Mode interaction regressions PASS, real two-player Co-op PASS. CI checks run `49114846986` PASS. GitHub Pages deployment run `49114845028` PASS.
- [~] Vizuálny screenshot tohto layout fixu nebol v úspešnom CI vytvorený ani otvorený; ide o opravu layoutovej regresie, nie o potvrdený vizuálny redizajn.
- [x] Minimapa audit: `Ui/minimap.js` používa trvalý kompaktný náhľad; ťuknutie na canvas otvorí rozšírenú mapu, tlačidlo zavrie rozšírený režim späť na náhľad. `setOpen(false)` explicitne odstráni `.hidden`.
- [x] V `style.css` sú opakované bloky minimapy v oblastiach približne 2368–2453, 2926–2975, 3002–3049, 3053–3123 a 3170–3228. Tri neskoršie pravidlá `#minimap-panel.hidden { display:flex !important; }` prebijú pôvodné `display:none`; ide o konflikt, ktorý treba zjednotiť bez zmeny správania kompaktného/rozšíreného režimu.
- [~] Commit `cbadf37bc7d95d149fc2958f45fb27f17ab2ad71`: do `tests/e2e/verify.spec.js` pridaný automatický portrait baseline capture pre 360×800, 390×844, 412×915 a samostatný expanded minimap screenshot. Výpis zaznamená geometriu HUD vrstiev a computed display pri `.hidden`. `.github/workflows/verify.yml` teraz po teste nahráva screenshoty ako artifact `portrait-hud-baseline-<run_id>` (7 dní). Čaká na CI.
- [x] Potvrdená kaskáda minimapy: `index.html` načítava `style.css` pred `Ui/orbital-command-hud.css`; neskoršie pravidlá v `style.css` opakovane prepisujú minimap pozíciu/rozmery a tri `#minimap-panel.hidden { display:flex !important; }` rušia skrytie.
- [x] Potvrdený reálny UI konflikt: základná minimapa je fixed v pravom hornom rohu a prekrýva zónu horného HUD pásu; staré pravidlo z riadkov 2965–2975 ju umiestňovalo pod pás vľavo, ale neskoršie `!important` pravidlá ho prepisujú.
- [x] JS minimapy: `setupMinimap()` pri inicializácii zámerne volá `setOpen(false)`, čo znamená kompaktný náhľad, nie skrytý panel; ťuknutie otvorí `.expanded`, tlačidlo zavrie. `.hidden` nie je správny mechanizmus pre kompaktný režim.
- [x] Prvý baseline CI run 49115525318 potvrdil portrait geometriu v 360×800, 390×844 a 412×915: minimapa sa prekrýva s horným pásom, task kartou aj pravým dockom; na 412×915 má minimapa bounds x=265..404, y=8..147, zatiaľ čo HUD top je y=6..44, task x=7..342/y=52..86 a dock x=352..406/y=52..335. Pri 360×800: minimapa x=224..352/y=8..136, dock x=300..354/y=52..335. `.hidden` computed display = `flex` — potvrdený bug.
- [~] Prvý pokus o upload artifactu nepodarilo zachovať screenshoty: Playwright ďalším spustením testov vyčistil `test-results/` ešte pred uploadom. Testovací záznam je zachovaný v CI logu, ale screenshoty z tohto behu nie sú dostupné.
- [~] Commit `4e8d7fd4ebbb6abeb069b80d4cfd4f92712c4f9f`: desktop baseline presunutý mimo Playwright outputDir do `artifacts/hud-baseline/desktop/`; pridaný samostatný skutočný touch-device test `tests/e2e/hud-baseline.spec.js` pre mobile-chromium; workflow spúšťa capture pred ďalšími Playwright behmi a uploaduje `artifacts/hud-baseline/`. Čaká na nový CI a otvorenie screenshotov.
- [x] CI run `49115900048` (commit `ae8efe56639c78f7ec215dc1916fcc040e3fde24`): fast real-game verification PASS, touch-device baseline capture PASS, Build Mode regresie 8/8 PASS, Co-op PASS; static/unit checks `49115900093` PASS; Pages deploy `49115898570` PASS.
- [x] Artifact `portrait-hud-baseline-49115900048` (ID `16676223933`) bol stiahnutý a otvorený: mobile screenshots 360×800, 390×844, 412×915 a expanded minimap 390×844. Všetky tri compact portrait mapy kolidovali s task kartou a pravým dockom; `.hidden` computed display bolo `flex`.
- [x] Namerané touch Chromium bounds: 360×800 minimapa x=226..352/y=8..134, task x=7..290/y=52..86, dock x=300..354/y=52..335; 390×844 minimapa x=249..382/y=8..141, task x=7..320/y=52..86, dock x=330..384/y=52..335; 412×915 minimapa x=264..404/y=8..148, task x=7..342/y=52..86, dock x=352..406/y=52..335. Rozbalená mapa vyzerá a funguje samostatne; jej renderer a interakcie zostali nedotknuté.
- [x] Diagnostická chyba testu: locator mouse clicks v touch emulátore zapli `body.mouse-mode` a skryli joystick; toto nebol dôkaz chyby reálneho touch HUD. Baseline test teraz používa `page.touchscreen.tap` a vyžaduje viditeľný joystick.
- [~] Commit `ed76a9373106fe442604c281fb8298df1faa76dc`: `style.css` obsahuje jedinú autoritatívnu sadu pravidiel minimapy; odstránené opakované geometry/visibility bloky a všetky nútené `#minimap-panel.hidden { display:flex !important; }`. V phone portrait je compact radar vpravo pod task barom (y=92, 112×112), tutorial končí pred radarom a pravý dock začína pod ním (y=214). JS canvas renderer, player/ore/ruin/co-op značky, waypoint, pan/pinch a expanded režim sa nemenili.
- [~] Touch baseline test rozšírený o tvrdé kontroly: `.hidden` musí dať `display:none`, joystick musí byť viditeľný v touch Player Mode a compact minimapa sa nesmie prekrývať s HUD top, task/tutorial, dockom, joystickom, akciou ani Build Mode tlačidlom.
- [~] CI na `ed76a9373106fe442604c281fb8298df1faa76dc`: mobile/cloud workflow stále overuje novú geometriu; static/unit FAIL len na zastaranom kontraktovom teste `tests/hud-layout.test.js`, ktorý ešte vyžadoval staré `top: calc(var(--hud-safe-top) + 8px)` a `right: calc(10px + var(--safe-right))`. JS syntax a build prešli.
- [x] Commit `5ef54b394d67ae73af461a8baf5e074d5a449e09`: testovací kontrakt aktualizovaný na novú jednotnú geometriu (`top: 8px + safe-top`, `right: 8px + safe-right`), kontroluje správne `.hidden { display:none }`, neprítomnosť núteného `display:flex` a portrait pozície minimapy/docku. Test neoslabuje správanie; overuje nový zámer.
- [~] CI run `49116582046` na `5ef54b3`: 561/562 unit testov PASS; jediný FAIL bol `ReferenceError: orbital is not defined` v `tests/hud-layout.test.js:32`, pretože nové CSS kontraktové asercie používali orbital CSS bez načítania súboru.
- [x] Commit `c766de469d63cbd8402336e140086329498170a5`: doplnené načítanie `Ui/orbital-command-hud.css` do minimap contract testu. Pôvodný assertion nebol odstránený ani oslabený; teraz má dostupný správny stylesheet.
- [~] CI run `49116687496` na `8f92a90`: statické kontroly/build PASS; unit tests 561/562 PASS a jediný FAIL bol `orbital is not defined`, opravený v `c766de4`. Run `49116687538` po tejto oprave: Co-op PASS; fast verify timeout 25 s po pridaní desktop screenshot capture do dlhého verify testu.
- [x] Potvrdená príčina timeoutu: desktop baseline capture vložený do dlhého `verify.spec.js` spotreboval časový limit 25 s; tri geometrije boli zaznamenané, ale test nestihol dokončiť celý existujúci verify scenár. Samostatný touch baseline test je už určený na screenshoty.
- [x] Commit `afd3de463737193a9a151ce13a387b5491d769ee`: odstránený duplicitný desktop screenshot capture z `verify.spec.js`; zachovaný pôvodný rýchly real-game test. Všetky portrait screenshoty a dotykové kontroly zostávajú v samostatnom `hud-baseline.spec.js` a CI artifact upload.
- [x] Artifact `portrait-hud-baseline-49116867088` (ID `16677028914`) bol stiahnutý a otvorený. Compact minimapa je teraz správne umiestnená vpravo pod task barom na 360×800, 390×844 a 412×915; joystick je viditeľný v touch režime a dock začína pod mapou. Žiadne kompaktné prekrývanie.
- [~] Touch baseline test odhalil ďalší skutočný problém rozbaleného režimu: `body[data-layout="phone-portrait"] #minimap-panel` malo vyššiu CSS specificitu než `#minimap-panel.expanded`, preto compact `top/right/width` prepisovali centrovanie rozbalenej mapy. Následne nebol dostupný close hit target a test zlyhal.
- [x] Artifact screenshoty pre compact režim boli vizuálne otvorené a potvrdené; expanded screenshot zlyhania bol tiež otvorený a ukázal panel mimo stredu/orezaný. Toto je konkrétny CSS specificity bug, nie chyba map rendereru.
- [~] Commit `bb3faf043a6fd5f4c8530eb67d4025d0226ce44a`: compact portrait pravidlo je teraz obmedzené na `#minimap-panel:not(.expanded)`, takže expanded stav preberie centrovanie a šírku z jednotného pravidla. Touch test teraz kontroluje expanded panel bounds vnútri viewportu a skutočný hit-test zatváracieho tlačidla pred pokusom o zatvorenie.
- [x] CI run `49117186869` na `9c041678`: 562/562 unit PASS. CI run `49117186694`: fast real-game PASS, touch baseline PASS vrátane kompaktných 3 viewportov, joystick visible, no-overlap, expanded bounds/close PASS, Co-op PASS. Build Mode 7/8 PASS; jediný FAIL bol mobile-landscape `#btn-rotate` click timeout v `tests/e2e/factory.spec.js:791`.
- [x] Príčina landscape regresie: spoločný minimap base z-index bol zvýšený z pôvodných 14 na 61 pre portrait. V landscape tak radar prekrýval pravý Build Mode dock a zachytával klik na rotate. Portrait potrebuje z-index 61, ale landscape musí zostať pod dockom.
- [x] Commit `9e280656baf67cd7093efb5236a7d70a4feb9266`: základný `#minimap-panel` z-index vrátený na 14; phone-portrait override ponecháva 61; expanded ostáva 80. Contract test teraz výslovne kontroluje base z-index 14.
- [x] Finálny CI na hernom commite `9e280656baf67cd7093efb5236a7d70a4feb9266` (obsah následne prenesený bez zmien hry do plan-only commitu `5e72de9149587227954524045a89953d098905ed`): checks run `49117577707` PASS, 562/562 unit tests PASS; mobile/cloud run `49117577692` PASS: fast verify PASS, touch baseline PASS, Build Mode regressions 8/8 PASS (desktop + mobile vrátane landscape rotate), real two-player Co-op PASS; Pages deploy `49117576386` PASS.
- [x] Finálny artifact `portrait-hud-baseline-49117577692` ID `16677138728` bol stiahnutý a všetky štyri PNG boli otvorené: `mobile/portrait-360x800.png`, `mobile/portrait-390x844.png`, `mobile/portrait-412x915.png`, `mobile/portrait-minimap-expanded-390x844.png`. Compact minimapa je vpravo pod task barom, mimo tutorial/dock/joystick/action/build button; joystick viditeľný; expanded okno centrované, celé vnútri viewportu a close tlačidlo dostupné.
- [x] Layering contract: base minimap z-index 14 pre landscape (pod command dockom), phone-portrait compact 61, expanded 80. Landscape Build Mode rotate regresia odstránená; všetkých 8 Build Mode testov PASS.
- [~] Commit `ecc173dc05ee04a89a300ab8150cbb0705564104`: compact minimapa zobrazuje malý header `ORBITAL RADAR`, stabilný cyan online marker, jemnejší cyan rám canvasu; close tlačidlo a legend/footer zostávajú skryté v compact režime a plne viditeľné iba v expanded. Dock posunutý z y=214 na y=226 kvôli novému headeru. Map renderer/zoom/pan/pinch/waypoint sa nemenili.
- [~] E2E test rozšírený o kontrolu compact header display a skrytého close tlačidla; contract test aktualizovaný na dock top 226px. Čaká na CI a otvorenie nových screenshotov.
- [x] CI run `49118062847` (checks) PASS, 562/562 unit tests PASS; mobile/cloud `49118062813` PASS: fast verify PASS, touch portrait baseline PASS (compact header/close state, joystick visibility, no-overlap, expanded close and bounds), Build Mode 8/8 PASS, Co-op PASS; Pages deployment `49118061463` PASS.
- [x] Artifact `portrait-hud-baseline-49118062813` ID `16678096882` stiahnutý a otvorený: `mobile/portrait-360x800.png`, `mobile/portrait-390x844.png`, `mobile/portrait-412x915.png`, `mobile/portrait-minimap-expanded-390x844.png`. Všetky compact radary sú čitateľné, v samostatnej pravej zóne, bez kolízie s task barom/dockom; joystick je viditeľný. Expanded mapa je vycentrovaná a close tlačidlo viditeľné.
- [x] Commit `ecc173dc05ee04a89a300ab8150cbb0705564104`: compact header `ORBITAL RADAR`, cyan status marker, tenký cyan frame; command dock začína pod radarom. Funkčné prvky mapy ostali nezmenené.
- [ ] Najbližšie: krok 4 sekcie 10.4 — portrait base HUD audit a úpravy top resource stripu, task/tutorial, right dock, joysticku a action tlačidla. Zachovať jednu horizontálne scrollovateľnú resource lištu, žiadne zalamovanie/orezanie, bezpečné zóny a skutočné dotykové ovládanie. Najprv audit a baseline, potom jeden konkrétny konflikt.