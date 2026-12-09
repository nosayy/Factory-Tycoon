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
  phaseBriefings: [
    "RÁDIO // Trup modulu je poškodený. Dodaj železné a medené ingoty, aby sme obnovili jeho nosnú konštrukciu.",
    "RÁDIO // Konštrukcia drží. Potrebujeme rozvody a pláty; otvor medenú pláň a rozšír automatizovanú výrobu.",
    "RÁDIO // Napájanie modulu je kritické. Vyrob energetické cievky a kremíkové wafery zo severného hrebeňa.",
    "RÁDIO // Posledná príprava. Doplň finálne rozvody a energetické komponenty. Po dokončení bude modul pripravený na štart."
  ]
};
