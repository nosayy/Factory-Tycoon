# FACTORY TYCOON — KRÁTKY PLÁN DOKONČENIA

**Cieľ:** dokončiť AETHEL-4 ako plnohodnotnú, čitateľnú a plynulú hru. Najbližší cieľ je spustiť stabilný Co-op na dvoch zariadeniach a začať súvislé hranie, pri ktorom sa budú odhaľovať posledné chyby.

**Repo:** `nosayy/Factory-Tycoon` · **Branch:** `main` · **Hra:** https://nosayy.github.io/Factory-Tycoon/

## 1. Hotové — implementované

- [x] Základná hra AETHEL-4: ťažba, výroba, energia, logistika, obchod, výskum a kampaňové kapitoly 1–7 s finále.
- [x] Päť biómov, sektory, vzácne ložiská, ruiny, archeologické skeny a expedície.
- [x] Deň/noc, počasie a biómové udalosti.
- [x] Kolónia, kolonisti a profesie; drony, ich mená a pracovné režimy; blueprinty.
- [x] Ukladanie, päť slotov, automatické ukladanie a obnova po návrate do hry.
- [x] Co-op základ: P2P, HTTP/SSE relay fallback, hostiteľská autorita, bezpečnostné kontroly a automatický reconnect.
- [x] Pohyb hráča: joystick/WASD, ťuknutie na mapu, hľadanie cesty, obchádzanie budov a prevzatie ovládania joystickom.
- [x] Úvodný grind upravený na približne 20–30 minút podľa výpočtového modelu; reálny čas ešte treba zmerať hraním.
- [x] Základné vektorové vizuály všetkých aktuálnych typov budov, výrobných strojov, pásov, kolonistov a dronov.
- [x] Debug konzola zachytáva runtime chyby a diagnostiku herného stavu.
- [x] **Etapová výstavba centrálnych stavieb:** centrálna pec má 4 vizuálne stavy (stavenisko → oceľová konštrukcia po prvom materiáli → takmer hotová pec → funkčná pec); štartovací modul má 4 vizuálne etapy priamo naviazané na 4 fázy kampane.
- [x] **Samostatný obchod a expedície:** výkupňa surovín (obchodná markíza, symbol CR) a expedičné centrum (radarová anténa) sú dve oddelené budovy. Predaj sa vykonáva len vo výkupni; menu vysvetľuje ceny a predaj, úvodný cieľ aj sprievodca hráča upozorňujú na výkupňu. Staré uloženia sa automaticky migrujú bez straty rozbehnutej expedície. Etapy pece aj modulu majú automatické regresné testy.

## 2. Práve dokončujeme

- [x] **Grafika — prvý uzatvárací priechod:** HUB má samostatnú siluetu s dokovacím prstencom a jadrom; všetkých 15 typov budov má vlastné vykreslenie; ložiská železa, medi, kremíka, niklu, malachitu, prizmy, síry, geotermálneho jadra, uhlia, ropy, titánu, kryštálu a uránu majú odlišné tvary, farby a skratky. Robotickí pracovníci a drony sú vizuálne odlíšení. Zostáva finálne vizuálne doladenie a tabletové overenie.
- [~] **Animácie:** hráč a robotickí pracovníci majú chôdzu/pracovnú animáciu; drony majú rotory a nákladový modul; vrták, generátor, pec, rafinéria, lis a reaktor majú samostatné pohyblivé časti; logistická kancelária, rekreačné centrum, klinika, skleník, kupola a sklad majú jemné prevádzkové animácie. Atmosféra piatich biómov má teraz odlišné pohyby prachu, piesku, kryštálových odleskov, spór a žeravých úlomkov a reaguje na vietor/búrku. Zostáva vizuálne overenie na zariadeniach a dokončenie ostatných animácií prostredia.
- [x] **Co-op klientsky pohyb:** odstránená dvojitá interpolácia, doplnená krátka predikcia medzi paketmi, reset predikcie pri reconnecte a automatické prepnutie do idle pri strate paketov; snapshoty sú menej časté (P2P 4 Hz, relay 2 Hz), pohyb je 25 Hz P2P / približne 15 Hz relay a idle pakety iba ako heartbeat.
- [~] **Co-op server:** GitHub Pages je iba statický hosting a nevie spustiť `/api/coop`. Pripravený je samostatný Node relay, CORS a `render.yaml`; externú službu treba ešte nasadiť a jej URL nastaviť v meta `factory-coop-relay`. Kým sa to neurobí, relay fallback na Pages nie je dostupný a Co-op závisí od priameho P2P.
- [x] **Výskum:** neprehľadný široký strom nahradený responzívnym zoznamom kariet s jasným stavom, požiadavkami a cenou; zostáva overiť na reálnom displeji.
- [x] **Ovládanie:** odstránené otáčanie celého modelu podľa smeru pohybu; postava zostáva vzpriamená a priezor ukazuje smer.
- [x] **Mobilné/tabletové HUD:** horná lišta prerobená na kompaktné dvojstĺpcové karty namiesto neprehľadného horizontálneho pásu.
- [x] **Debug:** húsenica a panel sú skryté v bežnej hre a zobrazia sa iba pri otvorení s parametrom `?debug`.
- [x] **Plán:** tento súbor je skrátený na stavový prehľad: hotové, rozpracované, zostáva a neskôr.

**Posledná automatická kontrola:** 271/271 testov úspešných; vizuál etapových stavieb, samostatná výkupňa a migrácia uložených pozícií sú zahrnuté v CI. Tabletové a dvojzariadeniové hranie stále čaká na manuálne overenie.

## 3. Zostáva dokončiť pred súvislým hraním

### Grafika a animácie
- [ ] Vizuálne doladiť mierku, kontrast, svetlá a materiály všetkých 15 typov budov a HUB-u na reálnom tablete.
- [ ] Na tablete doladiť čitateľnosť mien, mierku a trasovanie robotických pracovníkov a dronov pri veľkej továrni.
- [x] Ložiská všetkých aktuálnych rúd a minerálov majú odlišné tvary, farby a skratky aj pri bežnom zoome.
- [ ] Vizuálne doladiť mierku a kontrast rúd na reálnom tablete.
- [ ] Dokončiť animácie všetkých výrobných cyklov, pásov, postáv, dronov, počasia a prostredia.
- [ ] **Smerová animácia postáv:** hráč, spoluhráč aj roboti musia prirodzene reagovať na 8 smerov pohybu vrátane ľavého a diagonálnych smerov; pri zastavení si zachovať posledný smer, pri práci sa natočiť k cieľu a nesmú sa neprirodzene prevracať ani strácať snímky.
- [ ] Zjednotiť profesionálny art direction piatich biómov; odstrániť dôležité placeholdery.
- [ ] **Fog of War:** nepreskúmané územie zakryť nepriehľadnou atmosférickou hmlou, ktorá skryje terén aj objekty; mapu plynulo odkrývať podľa postupu prieskumu a už objavené územia ponechať odkryté.
- [ ] **Prvý technický priechod (10. 12.):** renderer už používa osem smerových póz s plynulým prechodom medzi smermi (vrátane hráča, spoluhráča a robotických pracovníkov) a záverečnú hmlovú vrstvu, ktorá zakrýva aj objekty v uzamknutých zónach. Zostáva skutočné postupné odkrývanie, biome-špecifická atmosféra okrajov hmly a vizuálne overenie priamo v hre na tablete.
- [ ] Doplniť plynulé prechody okraja hmly, jemné vrstvenie oparu a samostatné farebné ladenie hmly pre každý bióm.
- [ ] Udržať jednotný profesionálny 2.5D sci-fi industriálny štýl: konzistentná mierka, perspektíva, materiály, svetelné akcenty, tiene a čitateľnosť pri oddialení aj na tablete.
- [~] Doplniť chýbajúcu ambientnú vrstvu a hudbu; zachovať ovládanie hlasitosti. Procedurálny podklad a atmosférický šum už reagujú na aktuálny bióm, počasie a denný cyklus, používajú existujúcu hlasitosť/stlmenie a stíchnu pri pozastavení. Pridané automatické testy odomknutia audia, hlasitosti, stlmenia, ambientnej vrstvy a zvukových signálov. Zostáva posluchové doladenie na mobile/tablete a overenie vyváženia hlasitosti.

### Co-op a výkon
- [ ] Nasadiť externý Node relay z `render.yaml`, skopírovať jeho origin do meta `factory-coop-relay` a overiť health endpoint.
- [ ] Dvojzariadeniový test: hostiteľ + klient, pohyb oboch hráčov, stavanie, inventár, výskum, výroba, zákazky a uloženie.
- [ ] Overiť plynulý pohyb a animácie vzdialeného hráča pri P2P aj externom relay; pri kolísaní siete nesmie zamrznúť na poslednej snímke.
- [ ] Overiť výpadok Wi-Fi, reconnect, návrat hostiteľa a stav miestnosti.
- [ ] Optimalizovať vykresľovanie, snapshoty a počet animovaných objektov pre slabšie tablety.
- [ ] Vyriešiť produkčné nasadenie relay tak, aby reštart servera nestrácal aktívne miestnosti.

### Hrateľnosť a UI
- [ ] Opraviť a vizuálne overiť výskum na telefóne aj tablete.
- [ ] Overiť hornú lištu, ovládacie prvky, inventár, manažment a menovky pri rôznych orientáciách displeja.
- [ ] Nový save: odohrať úvod, zmerať skutočný čas po prvú automatizovanú továreň a upraviť grind podľa reálneho hrania.
- [ ] Súvisle prejsť kapitoly 1–7 a opraviť každý soft-lock, nejasný cieľ, chybnú odmenu alebo nefunkčnú interakciu.
- [ ] Manuálne otestovať Chrome na tablete; automatické testy nenahrádzajú skutočné hranie.

## 4. Až po vydaní

- [ ] KALT-7 a ďalšie samostatné kampane.
- [ ] Rozšírenia Co-op nad rámec stabilnej hry pre dvoch hráčov.
- [ ] Nové mechaniky a ďalšie rozširovanie kolónie.

## 5. Pravidlá dokončenia

1. Nepridávať nové systémy ani feature creep; dokončiť už začaté veci.
2. Vizuál, animácie, zvuk a výkon sú súčasťou dokončenia, nie post-release doplnok.
3. Grafika musí pôsobiť ako jednotná profesionálna hra; samotné splnenie technických testov nestačí — vyžaduje sa aj vizuálna kontrola v reálnej hre.
4. Každú animáciu kontrolovať počas skutočného pohybu a ovládania vo všetkých smeroch, pri státí, práci, zmene smeru a na rôznych veľkostiach displeja; statický pekný obrázok nie je dôkaz funkčnosti.
5. Po každom ucelenom bloku aktualizovať tento krátky prehľad.
6. Označiť ako hotové iba skutočne implementované a nasadené veci.
7. Hru neoznačiť za release-ready bez reálneho tabletového a dvojzariadeniového Co-op testu.
