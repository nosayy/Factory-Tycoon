// Príbehový postup prvej kapitoly. Ciele sa vyhodnocujú zo skutočného stavu sveta.
export const CHAPTER_ONE = {
  id: "chapter_1",
  title: "KAPITOLA 1 — PRIEMYSELNÝ ZÁKLAD",
  radioIntro: "RÁDIO // Centrála: Obnov výrobnú sieť na AETHEL-4.",
  completionText: "RÁDIO // Výborne. Základná výrobná sieť AETHEL-4 je opäť funkčná. Centrála potvrdzuje prémiu za obnovenie výroby.",
  completionReward: 500,
  objectives: [
    { id: "generator", label: "Postav Generátor", briefing: "Najprv potrebujeme energiu. Postav Generátor, aby továreň dokázala napájať výrobné stroje.", complete: (s) => s.placedBuildings?.some((b) => b.type === "generator") },
    { id: "miner", label: "Postav Vrták na ložisko", briefing: "Energia je pripravená. Umiestni Vrták priamo na ložisko rudy a spusti automatickú ťažbu.", complete: (s) => s.placedBuildings?.some((b) => b.type === "miner") },
    { id: "belt", label: "Polož prvý dopravný pás", briefing: "Ruda sa musí dostať k spracovaniu. Prepoj Vrták s ďalšou časťou výroby dopravným pásom.", complete: (s) => s.placedBuildings?.some((b) => b.type === "belt") },
    { id: "smelter", label: "Postav priemyselnú Tavnú pec", briefing: "Ťažba aj doprava fungujú. Postav priemyselnú Tavnu pec a priprav miesto na spracovanie rudy.", complete: (s) => s.placedBuildings?.some((b) => b.type === "smelter") },
    { id: "assembler", label: "Postav Lis na výrobu komponentov", briefing: "Potrebujeme hotové komponenty, nie iba ingoty. Postav Lis a priprav výrobu súčiastok.", complete: (s) => s.placedBuildings?.some((b) => b.type === "assembler") },
    { id: "order", label: "Dokonči prvú obchodnú zákazku", briefing: "Prvá linka je pripravená. Vyrob požadovaný materiál, prijmi zákazku v HUB-e a odovzdaj hotový tovar.", complete: (s) => (Number(s.orders?.completed) || 0) > 0 }
  ]
};

export function getChapterOneObjective(state) {
  if (!state?.research?.unlocked?.basic_automation) return null;
  return CHAPTER_ONE.objectives.find((item) => !item.complete(state)) || null;
}

// Druhá kapitola nadväzuje na existujúce štyri fázy štartovacieho modulu.
export const CHAPTER_TWO = {
  id: "chapter_2",
  title: "KAPITOLA 2 — ŠTARTOVACÍ MODUL",
  completionText: "RÁDIO // Štartovací modul úspešne opustil povrch AETHEL-4. Centrála uvoľňuje rozvojový kapitál na vybudovanie priemyselnej kolónie.",
  completionReward: 200,
  phaseBriefings: [
    "RÁDIO // Trup modulu je poškodený. Dodaj železné a medené ingoty, aby sme obnovili jeho nosnú konštrukciu.",
    "RÁDIO // Konštrukcia drží. Potrebujeme rozvody a pláty; otvor medenú pláň a rozšír automatizovanú výrobu.",
    "RÁDIO // Napájanie modulu je kritické. Vyrob energetické cievky a kremíkové wafery zo severného hrebeňa.",
    "RÁDIO // Posledná príprava. Doplň finálne rozvody a energetické komponenty. Po dokončení bude modul pripravený na štart."
  ]
};


// Pokračovanie po dokončení štartovacieho modulu. Ciele vychádzajú z existujúcich
// technológií a stavieb, preto nevyžadujú nové nefunkčné herné systémy.
export const CHAPTER_THREE = {
  id: "chapter_3",
  title: "KAPITOLA 3 — EXPANZIA KOLÓNIE",
  radioIntro: "RÁDIO // Centrála: Štartovací modul je pripravený. Teraz premeň základňu na sebestačnú priemyselnú kolóniu.",
  completionText: "RÁDIO // Kolónia AETHEL-4 má stabilnú logistiku a optimalizovanú výrobu. Dobrá práca, inžinier.",
  completionReward: 100,
  objectives: [
    {
      id: "advanced_mining",
      label: "Preskúmaj Pokročilú ťažbu",
      briefing: "Rozšír ťažobnú kapacitu kolónie výskumom Pokročilá ťažba.",
      complete: (s) => Boolean(s.research?.unlocked?.advanced_mining)
    },
    {
      id: "alloy_smelting",
      label: "Preskúmaj Zliatinové tavenie",
      briefing: "Zrýchli spracovanie surovín. Dokonči výskum Zliatinové tavenie.",
      complete: (s) => Boolean(s.research?.unlocked?.alloy_smelting)
    },
    {
      id: "splitter",
      label: "Postav Rozdeľovač",
      briefing: "Rozdeľ výrobný tok a priprav paralelné linky. Postav Rozdeľovač.",
      complete: (s) => s.placedBuildings?.some((b) => b.type === "splitter")
    },
    {
      id: "storage",
      label: "Postav Sklad",
      briefing: "Vybuduj rezervu materiálu pre ďalšiu expanziu. Postav Sklad.",
      complete: (s) => s.placedBuildings?.some((b) => b.type === "storage")
    }
  ]
};

export function getChapterThreeObjective(state) {
  if (!state?.launchPad?.completed) return null;
  return CHAPTER_THREE.objectives.find((item) => !item.complete(state)) || null;
}


// Kapitola 4 nadväzuje na stabilizáciu kolónie a využíva zostávajúce
// existujúce výskumy na rozšírenie logistiky, energetiky a prieskumu.
export const CHAPTER_FOUR = {
  id: "chapter_4",
  title: "KAPITOLA 4 — OPTIMALIZÁCIA KOLÓNIE",
  radioIntro: "RÁDIO // Centrála: Výrobná základňa je stabilná. Teraz optimalizuj energetiku, logistiku a prieskum planéty.",
  completionText: "RÁDIO // Všetky dostupné optimalizačné protokoly sú aktívne. AETHEL-4 je pripravená na ďalšiu fázu expanzie.",
  completionReward: 150,
  objectives: [
    {
      id: "express_belts",
      label: "Preskúmaj Expresné pásy",
      briefing: "Zvýš priepustnosť výrobných liniek výskumom Expresné pásy.",
      complete: (s) => Boolean(s.research?.unlocked?.express_belts)
    },
    {
      id: "grid_optimization",
      label: "Preskúmaj Energetickú optimalizáciu",
      briefing: "Zvýš výkon energetickej siete výskumom Energetická optimalizácia.",
      complete: (s) => Boolean(s.research?.unlocked?.grid_optimization)
    },
    {
      id: "maintenance_tech",
      label: "Preskúmaj Údržbu a opravárenské drony",
      briefing: "Zlepši odolnosť a údržbu strojov výskumom Údržba a opravárenské drony.",
      complete: (s) => Boolean(s.research?.unlocked?.maintenance_tech)
    },
    {
      id: "exploration_radar",
      label: "Preskúmaj Prieskumný radar",
      briefing: "Rozšír možnosti prieskumu AETHEL-4 výskumom Prieskumný radar.",
      complete: (s) => Boolean(s.research?.unlocked?.exploration_radar)
    }
  ]
};

export function getChapterFourObjective(state) {
  if (!state?.launchPad?.completed || getChapterThreeObjective(state)) return null;
  return CHAPTER_FOUR.objectives.find((item) => !item.complete(state)) || null;
}


// Kapitola 5 prepája optimalizovanú výrobu s obchodnou sieťou a pokročilou logistikou.
export const CHAPTER_FIVE = {
  id: "chapter_5",
  title: "KAPITOLA 5 — OBCHODNÁ SIEŤ",
  radioIntro: "RÁDIO // Centrála: Výroba je optimalizovaná. Rozšír logistiku a preukáž, že kolónia dokáže spoľahlivo zásobovať externých partnerov.",
  completionReward: 200,
  completionText: "RÁDIO // Obchodná sieť AETHEL-4 je aktívna. Kolónia zvláda konsolidovať materiál aj plniť opakované kontrakty. Ďalšia expanzia je povolená.",
  objectives: [
    {
      id: "merger",
      label: "Postav Zlučovač",
      briefing: "Zjednoť paralelné výrobné vetvy do jedného toku. Postav Zlučovač.",
      complete: (s) => s.placedBuildings?.some((b) => b.type === "merger")
    },
    {
      id: "trade_network",
      label: "Dokonči štyri obchodné zákazky",
      briefing: "Vybuduj dôveryhodnú obchodnú sieť. Dokonči spolu aspoň štyri zákazky v HUB-e.",
      complete: (s) => new Set(Array.isArray(s.orders?.completedIds) ? s.orders.completedIds : []).size >= 4
    },
    {
      id: "composite_contract",
      label: "Splň zákazku na kompozitné panely",
      briefing: "Preukáž zvládnutie pokročilej výroby: vyrob polymér a titánové rámy, zostav 4 kompozitné panely a splň zákazku v HUB-e. Titán ťažíš vo Vulkanickej rokline; ak ju ešte nemáš, najprv odomkni Južný priemyselný sektor a potom samotnú roklinu. Túto prípravu môžeš urobiť už počas kapitoly 5.",
      complete: (s) => (Array.isArray(s.orders?.completedIds) && s.orders.completedIds.includes("composites"))
    }
  ]
};

export function getChapterFiveObjective(state) {
  if (!state?.launchPad?.completed || getChapterThreeObjective(state) || getChapterFourObjective(state)) return null;
  return CHAPTER_FIVE.objectives.find((item) => !item.complete(state)) || null;
}


// Kapitola 6 uzatvára prieskum mapy AETHEL-4.
export const CHAPTER_SIX = {
  id: "chapter_6",
  title: "KAPITOLA 6 — KOMPLETNÝ PRIESKUM AETHEL-4",
  radioIntro: "RÁDIO // Centrála: Obchodná sieť je stabilná. Potrebujeme kompletný prieskum povrchu a ťažobné stanovištia na strategických ložiskách.",
  completionReward: 250,
  completionText: "RÁDIO // Všetkých päť biómov AETHEL-4 je zmapovaných, strategické stanovištia získali prvé vzorky a ich vzácne zdroje sú pripravené pre priemysel. Mapa 1 je kompletná.",
  objectives: [
    { id: "east_sector", label: "Odomkni Východnú medenú pláň", briefing: "Odomkni Východnú medenú pláň. Jej bohaté medené ložiská rozšíria prísun ingotov pre drôty a indukčné cievky.", complete: (s) => Boolean(s.zones?.find((z) => z.id === "east_copper_zone")?.unlocked) },
    { id: "north_sector", label: "Odomkni Severný kremíkový hrebeň", briefing: "Odomkni Severný kremíkový hrebeň. Kremík je potrebný na energetické cievky, polymér aj ďalšie pokročilé komponenty.", complete: (s) => Boolean(s.zones?.find((z) => z.id === "north_silicon_zone")?.unlocked) },
    { id: "south_sector", label: "Odomkni Južný priemyselný sektor", briefing: "Odomkni Južný priemyselný sektor. Nájdeš tu ďalšie ložiská železa, medi a kremíka — vytvor si rezervné ťažobné kapacity, keď hlavné linky nestíhajú.", complete: (s) => Boolean(s.zones?.find((z) => z.id === "south_industrial_zone")?.unlocked) },
    { id: "west_sector", label: "Odomkni Západnú uhoľnú panvu", briefing: "Odomkni Západnú uhoľnú panvu. Uhlie pomáha pri oprave centrálnej pece a výskume; ropa je základom paliva a polyméru.", complete: (s) => Boolean(s.zones?.find((z) => z.id === "west_coal_zone")?.unlocked) },
    { id: "volcano_sector", label: "Odomkni Vulkanickú roklinu", briefing: "Odomkni Vulkanickú roklinu. Titán slúži na rámy a uránové články, energetický kryštál na kondenzátor pre jadrový reaktor.", complete: (s) => Boolean(s.zones?.find((z) => z.id === "deep_volcano_zone")?.unlocked) },
    { id: "oil_outpost", label: "Vyťaž prvú dávku ropy", briefing: "Umiestni Vrták na ropné ložisko v západnej panve a počkaj, kým vyťaží aspoň jednu jednotku ropy. Potom ho môžeš vypnúť v karte Energia — prieskumný cieľ zostane splnený a uvoľníš 4 MW pre ďalšie stroje.", complete: (s) => s.placedBuildings?.some((b) => b.type === "miner" && (Number(b.minedByDeposit?.["dep_oil_1"]) || 0) >= 1 && s.deposits?.some((d) => d.id === "dep_oil_1" && d.x === b.x && d.y === b.y)) },
    { id: "titanium_outpost", label: "Vyťaž prvú dávku titánu", briefing: "Umiestni Vrták na titánové ložisko vo vulkanickej rokline a počkaj, kým vyťaží aspoň jednu jednotku titánu. Potom ho môžeš vypnúť v karte Energia — prieskumný cieľ zostane splnený a uvoľníš 4 MW pre ďalšie stroje.", complete: (s) => s.placedBuildings?.some((b) => b.type === "miner" && (Number(b.minedByDeposit?.["dep_ti_1"]) || 0) >= 1 && s.deposits?.some((d) => d.id === "dep_ti_1" && d.x === b.x && d.y === b.y)) },
    { id: "crystal_outpost", label: "Vyťaž prvú dávku kryštálu", briefing: "Umiestni Vrták na energetický kryštál a počkaj, kým vyťaží aspoň jeden kryštál. Potom ho môžeš vypnúť v karte Energia — prieskumný cieľ zostane splnený a uvoľníš 4 MW pre ďalšie stroje.", complete: (s) => s.placedBuildings?.some((b) => b.type === "miner" && (Number(b.minedByDeposit?.["dep_cr_1"]) || 0) >= 1 && s.deposits?.some((d) => d.id === "dep_cr_1" && d.x === b.x && d.y === b.y)) },
    { id: "uranium_outpost", label: "Vyťaž prvú dávku uránu", briefing: "Umiestni Vrták priamo na uránové ložisko a počkaj, kým vyťaží aspoň jednu jednotku uránu. Potom ho môžeš vypnúť v karte Energia — prieskumný cieľ zostane splnený a uvoľníš 4 MW pre ďalšie stroje.", complete: (s) => s.placedBuildings?.some((b) => b.type === "miner" && (Number(b.minedByDeposit?.["dep_ur_1"]) || 0) >= 1 && s.deposits?.some((d) => d.id === "dep_ur_1" && d.x === b.x && d.y === b.y)) },
    { id: "biome_surveys", label: "Zmapuj všetkých päť biómov", briefing: "Navštív ruiny v každom prostredí a pri každej zvoľ vedecký sken. Získané dáta odhalia vzácne ložiská a zvýšia ich výťažnosť.", complete: (s) => ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"].every((id) => (s.research?.surveyedBiomes || []).includes(id)) }
  ]
};

export function getChapterSixObjective(state) {
  if (!state?.launchPad?.completed) return null;
  if (getChapterThreeObjective(state) || getChapterFourObjective(state) || getChapterFiveObjective(state)) return null;
  return CHAPTER_SIX.objectives.find((item) => !item.complete(state)) || null;
}


// Záverečná kapitola premieňa prieskum na funkčný jadrový zdroj s úvodnou palivovou rezervou.
// Aktivácia reaktora je skutočný herný míľnik: vyžaduje hotový prieskum a oba
// prevádzkové vstupy, nie iba odomknutú technológiu.
export const FINAL_REACTOR_FUEL_RESERVE = 6;

export const CHAPTER_SEVEN = {
  id: "chapter_7",
  title: "KAPITOLA 7 — ENERGETICKÁ NEZÁVISLOSŤ",
  radioIntro: "RÁDIO // Centrála: AETHEL-4 je zmapovaná. Zostáva posledný krok — uviesť jadrový reaktor do prevádzky a zabezpečiť kolónii stabilnú energiu.",
  completionText: "RÁDIO // Jadrový reaktor je aktívny a jeho zásobník obsahuje úvodnú rezervu šiestich uránových článkov. AETHEL-4 má funkčný vlastný zdroj energie; pravidelné dopĺňanie paliva udrží kolóniu v prevádzke. Misia na AETHEL-4 je dokončená.",
  completionReward: 3000,
  objectives: [
    {
      id: "activate_reactor",
      label: "Spusti jadrový reaktor s palivovou rezervou",
      briefing: "Postav Jadrový reaktor, pristúp k nemu a stlač AKCIA (E) / REAKTOR (E), aby sa otvorilo zásobovanie. Vlož Kryštálový kondenzátor a zásobu aspoň šiestich Uránových článkov; môžeš ich privádzať aj dopravníkom. Šesť článkov predstavuje približne tri minúty prevádzky, potom treba palivo priebežne dopĺňať.",
      complete: (s) => s.placedBuildings?.some((b) =>
        b.type === "nuclear_reactor" &&
        b.enabled !== false &&
        (!Number.isFinite(Number(b.durability)) || Number(b.durability) > 0) &&
        (Number(b.inputs?.crystal_capacitor) || 0) > 0 &&
        (Number(b.inputs?.uranium_cell) || 0) >= FINAL_REACTOR_FUEL_RESERVE
      )
    }
  ]
};

export function getChapterSevenObjective(state) {
  if (!state?.launchPad?.completed || getChapterSixObjective(state)) return null;
  if (state.campaign?.chapterSevenCompleted) return null;
  return CHAPTER_SEVEN.objectives.find((item) => !item.complete(state)) || null;
}
