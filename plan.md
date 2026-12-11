# FACTORY TYCOON — PLÁN DOKONČENIA

**Cieľ:** dokončiť hrateľnú, prehľadnú 2.5D sci-fi továrenskú tycoon hru pre Android/tablet aj PC. Jedna súvislá mapa AETHEL-4 má 80 × 80 polí a päť biómov.

- Repo: `nosayy/Factory-Tycoon` · Branch: `main`
- Hra: https://nosayy.github.io/Factory-Tycoon/
- Pravidlo: dokončujeme existujúcu hru. Nepridávame nové systémy len preto, aby ich bolo viac.

## Hotové základy

- [x] Ťažba, výroba, energia, dopravníky, sklady, obchod, výskum, zákazky a kampaň.
- [x] Voľné stavanie na odomknutom teréne; hráč si určuje vlastné rozloženie továrne.
- [x] Otočenie stavieb, kontrola celého pôdorysu, presun a zrušenie presunu.
- [x] Päť slotov, automatické ukladanie, zálohy a migrácia starších save.
- [x] Základ pohybu, kolízie s budovami/rudami/ruinami, minimapa a Fog of War.
- [x] Základ Co-op s hostiteľskou autoritou, P2P a relay klientom.
- [x] HUB, robotickí pracovníci, drony, kolonisti, expedície a výskumné systémy.
- [x] Päť biómov má herné dáta, vlastné povrchové motívy a základné atmosférické efekty.
- [x] Samostatná výkupňa a expedičné centrum; etapová výstavba štartovacích príbehových objektov.
- [x] Mobilné ovládanie, menu, nastavenia grafiky a debug režim skrytý v bežnej hre.

## Aktuálny stav

- [~] **Fáza A — hrateľný základ:** pohyb, kolízie, odkrývanie mapy a ukladanie sú implementované. Zostáva finálne overenie ovládania a výkonu na tablete; rozsiahly manuálny test odložený do dokončenia Mapy 1.
- [~] **Fáza B — dokončenie Mapy 1 a vizuálov:** všetkých päť biómov, ich zdroje, ruiny, základné terénne motívy a budovy existujú. Vizuál a animácie sú stále prvá implementačná verzia, nie finálne schválené spracovanie.
- [~] **Fáza C — UX a balans:** hlavné panely, onboarding a príbehové odomykanie sú implementované. Skutočný čas úvodnej progresie a zrozumiteľnosť sa ešte musia potvrdiť hraním.
- [~] **Fáza D — Co-op:** základ je pripravený. Relay ešte nie je nasadený; miestnosti relay servera sú zatiaľ iba v pamäti procesu.
- [ ] **Fáza E — vydanie:** kompletné hranie kampane, tabletový test a dvojzariadeniový Co-op test sa vykonajú až po dokončení obsahu Mapy 1.

## Záväzné poradie ďalšej práce

### 1. Dokončiť Mapu 1
- [~] Doplniť a vizuálne odlíšiť veľké terénne prvky piatich biómov bez preplnenia mapy: pridané sú riedke, deterministické nízke formácie (vrstvené skaly, dunové hrebene, kryštálové zhluky, mokraďové vyvýšeniny a lávové platne). Sú iba dekoráciou pod objektmi, neblokujú pohyb/stavanie a nevznikajú pri ložiskách. Čaká sa na CI a neskoršie tabletové vizuálne overenie.
- [~] Animácie postavy, robotov, strojov, pásov a prostredia sa postupne dokončujú. Opravené odovzdanie pracovného profilu robotovi: pri pracovnej animácii už renderer nesiahne na nedefinovanú premennú. Zostáva vizuálne overenie na tablete.
- [ ] Skontrolovať vizuálnu mierku budov, ložísk, ruín, robotov a dronov.
- [~] Rozšírený obsah 80 × 80 mapy sa kontroluje po regiónoch. Všetky konkrétne herné regióny okrem zámerného štartovacieho výplňového regiónu majú ložiská; každé ložisko aj všetkých päť príbehových ruín musí patriť do správneho biómu. Doplnená je aj železná žila v priemyselnom prepojení. Regresné testy kontrolujú pokrytie, ložiská a ruiny; zostáva vizuálna kontrola orientačných bodov a tabletové overenie.
- [ ] Zachovať príbehové odomykanie cez ruiny/expedície a slobodné objavovanie s Fog of War.

### 2. Dokončiť UX a progresiu
- [ ] Uistiť sa, že stavanie, výber budov, presun, rotácia a predaj sú zrozumiteľné na dotykovej obrazovke.
- [ ] Skontrolovať, že výskum, recepty, odmeny a zákazky nevedú k soft-locku.
- [ ] Po dokončení mapy odohrať nový save a zmerať reálny čas po prvú automatizovanú továreň; balans upravovať podľa hrania, nie odhadu.
- [ ] Doladiť HUD, minimapu, onboarding a panely na mobile/tablete.

### 3. Co-op a vydanie
- [ ] Nasadiť relay server a nastaviť jeho origin.
- [ ] Vyriešiť obnovu miestností po reštarte relay procesu.
- [ ] Otestovať dve zariadenia: pripojenie, pohyb, stavanie, výrobu, výskum, expedície, save a reconnect.
- [ ] Až po dokončení piatich biómov urobiť kompletný priechod kampane 1–7 a záverečný QA audit.
- [ ] Overiť GitHub Pages, save sloty, výkon a ovládanie v Chrome na tablete.

## Zjednodušenie hry

- [x] Z hlavného sveta odstránené technické diagnostické štítky a prekrytia na pásoch, strojoch a logistických uzloch.
- [x] Rozšírená diagnostika v manažmente je zbalená a dostupná iba na požiadanie.
- [x] Skutočný pohyb surovín, animácie strojov a jednoduché prevádzkové signalizovanie zostali zachované.
- [ ] Manuálne overiť čitateľnosť zjednodušeného sveta na tablete.
- **Zásada:** žiadne ďalšie diagnostické vrstvy ani nové mechaniky bez jasného prínosu pre hrateľnosť alebo opravu chyby.

## Automatické overenie a známe obmedzenia

- [x] CI na commite `e542dd73dfae92d6f3369e698418065dc3faab6f` úspešne dokončilo kompletnú testovaciu sadu, kontrolu syntaxe, statický build aj reálne Chromium gameplay testy.
- [x] Opravená Co-op race condition: zrušené pripájanie už nesmie byť obnovené oneskorenou relay/P2P udalosťou; regresný test je súčasťou sady.
- [ ] Automatické testy nenahrádzajú manuálne hranie na tablete ani dvojzariadeniový Co-op test.
- [ ] Relay miestnosti sa pri reštarte procesu stratia, kým sa nedokončí obnova relácie.

## Pravidlá práce

1. Pokračovať v poradí: Mapa 1 → UX/balans → Co-op → záverečné testovanie.
2. Jeden ucelený blok práce naraz; žiadne vedľajšie projekty ani feature creep.
3. Po každom bloku spustiť dostupné automatické testy a aktualizovať tento plán.
4. Označiť ako hotové iba to, čo je skutočne implementované a overené.
5. „Pokračuj“ znamená ďalšiu najvyššiu nedokončenú úlohu podľa tohto plánu.
6. Hru neoznačiť za dokončenú bez reálneho testu na tablete a v Co-op na dvoch zariadeniach.

## Až po vydaní — teraz nerobiť

- KALT-7 a ďalšie kampane.
- Nové budovy, ďalšie mechaniky a ďalšie rozširovanie kolónie.
- Rozšírenia Co-op nad rámec stabilnej hry pre dvoch hráčov.
