import { BUILDINGS } from "../Data/buildings.js";
import { SMELTER_RECIPES, REFINERY_RECIPES, ASSEMBLER_RECIPES } from "../Data/items.js";

const MACHINE_TYPES = new Set(["miner", "smelter", "refinery", "assembler"]);

function classifyMachine(state, building) {
  const name = BUILDINGS[building.type]?.name || building.type;
  if (building.enabled === false) return { status: "disabled", label: "VYPNUTÝ", action: "Zapni stroj, ak ho výrobná linka potrebuje." };
  if (Number(building.durability) <= 0) return { status: "broken", label: "PORUCHA", action: "Oprav stroj; pri nulovej životnosti nevyrába." };
  const powerStarved = () =>
    (Number(state?.powerUsed) || 0) > 0 &&
    (Number(state?.powerEfficiency) || 0) < 1 &&
    (Number(BUILDINGS[building.type]?.powerUse) || 0) > 0;
  const powerBottleneck = () => ({
    status: "power",
    label: "NEDOSTATOK ENERGIE",
    action: "Pridaj zdroj energie alebo dočasne vypni menej dôležitý odber."
  });
  if (building.type === "miner") {
    const cap = BUILDINGS.miner.bufferMax || 12;
    if ((Number(building.bufferOut) || 0) >= cap) return { status: "output", label: "PLNÝ VÝSTUP", action: "Uvoľni výstup vrtáka alebo zrýchli odvoz pásom/dronom." };
    if (powerStarved()) return powerBottleneck();
    return { status: "running", label: "PRIECHODNÝ TOK", action: "Ťažba má voľnú kapacitu." };
  }
  const recipes = building.type === "smelter" ? SMELTER_RECIPES : building.type === "refinery" ? REFINERY_RECIPES : null;
  if (recipes) {
    const available = Object.entries(recipes).filter(([input]) => (Number(building.inputs?.[input]) || 0) > 0);
    if (!available.length) return { status: "input", label: "CHÝBA VSTUP", action: "Doplň vstupnú surovinu alebo skontroluj predchádzajúci stroj." };
    const canProcess = available.some(([, recipe]) => (Number(building.outputs?.[recipe.output]) || 0) < (BUILDINGS[building.type].bufferMax || 20));
    if (!canProcess) return { status: "output", label: "PLNÝ VÝSTUP", action: "Odober výstup alebo uvoľni nadväzujúci pás/sklad." };
    if (powerStarved()) return powerBottleneck();
    return { status: "running", label: "PRIECHODNÝ TOK", action: "Vstup aj výstup majú voľnú kapacitu." };
  }
  const recipe = ASSEMBLER_RECIPES[building.recipeId || "wire_coil"];
  if (!recipe) return { status: "input", label: "NEPLATNÝ RECEPT", action: "Vyber platný recept lisu." };
  if ((Number(building.outputs?.[recipe.output]) || 0) >= (BUILDINGS.assembler.bufferMax || 24)) {
    return { status: "output", label: "PLNÝ VÝSTUP", action: "Odober hotový výrobok alebo uvoľni nadväzujúci pás/sklad." };
  }
  const missing = Object.entries(recipe.inputs).filter(([item, amount]) => (Number(building.inputs?.[item]) || 0) < amount);
  if (missing.length) {
    const item = missing[0][0];
    return { status: "input", label: "CHÝBA VSTUP", action: "Doplň " + item + " (" + missing[0][1] + " ks na cyklus)." };
  }
  if (powerStarved()) return powerBottleneck();
  return { status: "running", label: "PRIECHODNÝ TOK", action: "Recept má potrebné vstupy aj voľný výstup." };
}

export function analyzeProductionLines(state) {
  const machines = (Array.isArray(state?.placedBuildings) ? state.placedBuildings : [])
    .filter((building) => MACHINE_TYPES.has(building?.type))
    .map((building) => ({ id: building.id, type: building.type, name: BUILDINGS[building.type]?.name || building.type, ...classifyMachine(state, building) }));
  const counts = { running: 0, input: 0, output: 0, power: 0, broken: 0, disabled: 0 };
  for (const machine of machines) counts[machine.status] = (counts[machine.status] || 0) + 1;
  const priority = ["broken", "power", "output", "input", "disabled"];
  const bottlenecks = machines.filter((machine) => machine.status !== "running")
    .sort((a, b) => priority.indexOf(a.status) - priority.indexOf(b.status));
  return { total: machines.length, counts, bottlenecks };
}
