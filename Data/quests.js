// Dátovo definovaný postup prvej príbehovej kapitoly.
// Ciele používajú existujúce herné systémy; nepredstierajú obsah, ktorý ešte nie je implementovaný.
export const CHAPTER_ONE = {
  id: "chapter_1",
  title: "KAPITOLA 1 — PRIEMYSELNÝ ZÁKLAD",
  description: "Prvý rádiový signál vedie k obnoveniu priemyselnej siete na AETHEL-4.",
  objectives: [
    { id: "generator", label: "Postav Generátor", complete: (s) => s.placedBuildings?.some((b) => b.type === "generator") },
    { id: "miner", label: "Postav Vrták na ložisko", complete: (s) => s.placedBuildings?.some((b) => b.type === "miner") },
    { id: "belt", label: "Polož prvý dopravný pás", complete: (s) => s.placedBuildings?.some((b) => b.type === "belt") },
    { id: "smelter", label: "Postav priemyselnú Tavnú pec", complete: (s) => s.placedBuildings?.some((b) => b.type === "smelter") },
    { id: "assembler", label: "Postav Lis na výrobu komponentov", complete: (s) => s.placedBuildings?.some((b) => b.type === "assembler") },
    { id: "order", label: "Dokonči prvú obchodnú zákazku", complete: (s) => (Number(s.orders?.completed) || 0) > 0 }
  ]
};

export function getChapterOneObjective(state) {
  if (!state?.research?.unlocked?.basic_automation) return null;
  const objective = CHAPTER_ONE.objectives.find((item) => !item.complete(state));
  return objective || null;
}
