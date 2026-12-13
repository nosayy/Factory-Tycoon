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

## 1. Auditný nález — stav pri obnovení plánu

- [x] Predchádzajúci plán bol archivovaný bez straty histórie.
- [x] Aktívny plán bol skrátený na vykonateľné fázy a kontrolné brány.
- [x] Potvrdený hlavný vstup hry: `main.js`; aktívne menu je `Ui/menu-v2.js`.
- [x] Posledný commit na `main` pri audite: `0561708bdf3cbc92fa72ee79c27c2934ec24441f` (Orbital Command HUD).
- [~] CI run `49089327209` pre tento commit stále beží. Syntax, statický build a kompletná unit sada skončili úspešne; päťbiomový screenshot tour skončil úspešne. Manažment screenshot capture zlyhal a zostávajúce Chromium gameplay testy ešte bežia. Pred ďalšou zmenou treba vyhodnotiť konečný výsledok a príčinu zlyhania manažment screenshotov.
- [~] Vetva `ui/orbital-command-hud` je historická a diverguje od `main`; nové zmeny sa na nej nesmú robiť. Jej relevantný HUD obsah je už súčasťou aktuálneho `main`.
- [~] V pláne boli protichodné tvrdenia o dokončení súvislého povrchu biomov a ďalších vizuálnych úlohách. Stav sa musí odteraz určovať podľa aktuálneho kódu, testov a otvorených screenshotov, nie podľa starých poznámok.
- [~] Pokusy načítať päť špecializovaných Factory Tycoon skillov (development, project management, project memory, architecture guardian, QA engineer) zlyhali internou chybou nástroja. Tieto pomocné roly sa preto nepovažujú za vykonané audity. GitHub CI a repo audit boli použité ako dostupné technické kontroly.

## 2. PORTRAIT FIRST — hlavná priorita

### Fáza 2.1 — zistiť skutočné správanie portrait HUD
- [ ] Skontrolovať aktuálne `index.html`, `Ui/orbital-command-hud.css`, relevantné časti `style.css` a JS, ktorý nastavuje `body[data-layout]` a `body.build-mode`.
- [ ] Zostaviť mapu skutočných prvkov: horný zdrojový pás, úloha/tutoriál, minimapa, pravý dock, joystick, akcia, tlačidlo STAVAŤ, spodná stavebná lišta a podmenu.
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
- [ ] Minimalizovať prekrývanie minimapy, hráča, budov a dôležitých interakčných bodov.
- [ ] Skontrolovať safe-area, zmenu viewportu pri otvorení/zatvorení systémových panelov a rôzne pomery strán.

**Akceptácia:** žiadne prekrývanie ovládacích prvkov, žiadny odrezaný text, hráč a cieľ interakcie zostávajú viditeľní; dotykové ciele sú pohodlne trafiteľné.

### Fáza 2.3 — portrait Build Mode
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
- [ ] Testovať bežné hranie, Build Mode, Manažment, Výskum a menu.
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

1. **Vyhodnotiť CI run 49089327209:** počkať na dokončenie Chromium gameplay testov, otvoriť zlyhanie manažment screenshot capture a určiť, či ide o chybu hry, testu alebo screenshot fixture.
2. **Portrait audit kódu:** zmapovať layout detector, všetky reálne DOM prvky a konfliktné CSS pravidlá. Zatiaľ nepridávať ďalšie náhodné CSS override-y.
3. **Portrait bežné hranie:** upraviť len potrebné selektory a geometriu; spustiť portrait screenshoty a opraviť konkrétne prekrytia.
4. **Portrait Build Mode:** dokončiť dotykové stavanie a jeho ovládacie zóny.
5. **Portrait Manažment/Výskum/Inventár/Menu:** každú obrazovku overiť samostatne.
6. **Portrait QA brána:** screenshoty + automatické testy + používateľova kontrola na telefóne.
7. **Landscape QA:** až po schválení portrait.
8. **Mapa 1:** pokračovať podľa sekcie 4, iba na základe potvrdených nálezov.
9. **Balans, Co-op, vydanie:** podľa sekcií 5–6.

## 8. Záznam posledného CI — neprepisovať na úspech bez dôkazu

- Commit: `0561708bdf3cbc92fa72ee79c27c2934ec24441f`
- Run: `49089327209` — pri audite `in_progress`.
- Úspešné kroky: inštalácia závislostí, cache Chromium, screenshoty hráča/pohybu, syntax, statický build, kompletná unit sada, päťbiomový screenshot tour.
- Zlyhanie: `Capture every management section on desktop and mobile`.
- Ešte bežalo: `Run remaining real Chromium gameplay tests`.
- Ďalší krok: otvoriť job logy a príslušné screenshot artefakty; zlyhanie neopravovať naslepo a neskrývať oslabením testu.

## 9. Rozsah mimo aktuálnej práce

Teraz nepridávať nové kampane, ďalšie budovy, potrubia/kvapaliny, ďalšie profesie ani rozšírenia kolónie. Najprv dokončiť a overiť existujúcu Mapu 1.
