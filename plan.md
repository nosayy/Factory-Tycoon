Factory Tycoon – plán

Hlavný návrh hry: Factory_Tycoon_detailny_plan_zmien_a_logiky.pdf (ulož ho na GitHub vedľa tohto súboru).

Na začiatku nového chatu pošli tento súbor a aktuálny ZIP z GitHubu.

Hotové (podľa kódu)

• Mapa AETHEL-4 34×34, zóny a prístupné odomykacie podložky
• Ťažba, batoh, HUB, predaj, centrálna pec
• Vrták, generátor, tavná pec, lis, pásy
• Štartovací modul (4 fázy), vylepšenia
• Manažment: Prehľad, Výroba, Energia
• Základ co-opu

Krok 1 – opravy (upravené, treba otestovať v hre)

• ☐ Odmena za poslednú fázu sa pripíše len raz
• ☐ Manažment berie čísla z Data/ a ukazuje skutočný stav lisu
• ☐ ZAMERAŤ drží kameru, kým sa hráč nepohne
• ☐ Po zmene receptu sa dá starý výstup z lisu dostať

Cieľ: mobilná hra na Google Play

• ☐ Ovládanie a texty čitateľné na malom displeji (tlačidlá aspoň 48 dp)
• ☐ Zabalenie do Android aplikácie (návrh: Capacitor)
• ☐ PeerJS v lib/peerjs.min.js, verzia 1.5.4 (otestovať co-op)
• ☐ Spoľahlivé ukladanie aj po zatvorení aplikácie, tlačidlo Späť
• ☐ Test na skutočnom telefóne
• ☐ Účet Play Console; nový osobný účet: uzavretý test, aspoň 12 testerov 14 dní v kuse
• ☐ Ikona, snímky obrazovky, popis, zásady ochrany súkromia

Mobilné rozloženie (otestovať)

• ☐ MANAŽMENT pri MENU, väčšie tlačidlá, panel bez spodného menu

Krok 2 – dokončiť AETHEL-4

• ☐ Prejsť hru od začiatku do konca a zapísať chyby
• ☐ Vyvážiť ceny a tempo
• ☐ Tutoriál: hlášky miznú po 4 s, kroky generátor → vrták → pás (otestovať)

Krok 3 – logistika a ekonomika

• ☐ Karty Logistika, Sklady, Objednávky, Vylepšenia
• ☐ Diagnostika pásov, rozdeľovač, zlučovač, sklad
• ☐ Objednávky
• ☐ Karta Sklady: HUB a batoh (otestovať)
• ☐ Objednávky: prijať, odovzdať z HUB-u, uloženie (otestovať; zatiaľ len singleplayer)
• ☐ Karta Logistika: zoznam stojacich pásov (otestovať)
• ☐ Karta Vylepšenia (otestovať)
• ☐ Uloženie pri minimalizovaní a tlačidlo Späť (otestovať v prehliadači; v appke napojiť cez Capacitor)

Krok 4 – co-op

• ☐ Klient posiela všetky akcie hostovi, host ich overuje
• ☐ Synchronizácia nových systémov

Krok 5 – rozšírenie

• ☐ Mapové dáta z Data/planets.js, planéta KALT-7
• ☐ Grafika a zvuky

Upratanie

• ☐ Rozhodnúť o Core/storage.js a Net/coop.js (zdajú sa nepoužívané)

Otvorené otázky

• Hlavný cieľ celej hry? Počet planét? (Platforma: mobil, Google Play.)
