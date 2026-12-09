# 🏭 Factory Tycoon – Master Plán Vývoja & Herný Dizajn (AETHEL-4)

> **🤖 PRACOVNÝ PROTOKOL:**
> - Postupujeme striktne podľa tohto master plánu.
> - Druhá mapa (KALT-7) je striktne zakázaná, kým nebude prvá mapa AETHEL-4 na 100 % dokončená, naanimovaná a vydaná.
> - Aktuálny fokus: Sekcia **🔥 Prednostne dokončiť**.

## 🎯 Vízia, Jadro a Herná Slučka
* **Žáner & Kamera:** Oddychový **2.5D budovateľský tycoon v šikmom 3/4 pohľade pod uhlom** (Factorio / Stardew Valley – budovy a postavy majú viditeľnú prednú stenu a strechu, Y-sorting na štvorcovej mriežke).
* **Živý a plne animovaný svet:** Kývajúce sa stromy, vlniacia sa voda, animované stroje (piesty, vrtáky, plamene, dym, para).
* **Fyzická prítomnosť na mape (Avatar):** Hráč ovláda postavu inžiniera v skafandri. V Co-ope behajú obaja hráči súčasne na rovnakej mape.
* **Platforma:** Android (Capacitor, dotyk, min. 48 px), Tablet, PC (myš + klávesnica).
* **Herný čas:** ~5 hodín (5 kapitol).

## ✅ 1. Dokončené (Hotové a overené v kóde)
- [x] Základná mapa a pohyb postavy (AETHEL-4 34×34, zóny, odomykanie, kamera s `ZAMERAŤ`).
- [x] Základná herná slučka (ručná ťažba, batoh, HUB, predaj, centrálna pec).
- [x] Prvé výrobné budovy (vrták, generátor, tavná pec, lis, pásy).
- [x] Štartovací modul (4 fázy opravy + systém vylepšení).
- [x] Manažment UI (`Ui/management.js`) a bezpečná správa receptov (vrátenie surovín do HUB-u).
- [x] Mobilná optimalizácia (`Ui/mobile.js`, veľké tlačidlá 48 px, tlačidlo Späť, ukladanie).
- [x] PC/Tablet ovládanie (klávesy, skratky, zoom kolieskom, skrytý joystick pri myši).
- [x] Tutoriál (hlášky miznú po 4 s) a základ PeerJS co-op knižnice (`lib/peerjs.min.js`).
- [x] Ochrana uložených dát (Etapa 1: A/B sloty, potvrdenie Nová hra, normalizácia zón a ložísk).
- [x] Rozšírenie prvej mapy – nové suroviny (uhlie, ropa, titán, kryštály, urán) a nové zóny/ložiská na Aethel-4.

## 🔄 2. Rozpracované (Testovanie)
- [ ] Pokročilá logistika (rozdeľovač, zlučovač, diagnostika pásov).
- [ ] Skladový systém a presný transfer (`Ui/transfer.js`, `Ui/management.js`).
- [ ] Systém objednávok (`Data/orders.js`, `Ui/management.js`).
- [ ] Kontextové tlačidlo AKCIA a pauza v manažmente.

## 🔥 3. Prednostne dokončiť (Aktuálny fokus)
- [ ] **1. Upratanie a audit kódu:** Odstránenie nepoužívaných súborov (napr. `Ui/hud.js`, nakoľko HUD vykresľuje `main.js`).
- [ ] **2. Kompletná Co-op synchronizácia postáv a sveta:** Host-Klient architektúra, pozície oboch postáv, autorita Hosta, zdieľaná ekonomika vs osobný batoh.
- [ ] **3. Úprava úvodu hry na „Ručnú drinu“ (Kapitola 0):** Hráč začína bez strojov a pásov, len s krompáčom a batohom, s nutnosťou ručnej ťažby a tavenia v peci pred odomknutím prvých strojov.

## ❌ 4. Nedokončené (Jadro veľkej mapy AETHEL-4 – 5 kapitol)
- [ ] Výskumný strom (6 vetiev platených surovinami).
- [ ] Elektrická sieť, stĺpy, akumulátory, výpadky pri preťažení.
- [ ] Cyklus dňa a noci, počasie (búrky, piesočné búrky) a opotrebovanie/údržba strojov.
- [ ] Dynamický trh, firmy, zmluvy a preživší kolonisti.
- [ ] Animovaný render (`Render/renderer.js` – všetky objekty plne naanimované).
- [x] **Druhá mapa (KALT-7):** **Striktne zakázaná, kým nie je hotová prvá mapa.**
