export const RESEARCH_NODES = {
  advanced_mining: {
    id: "advanced_mining",
    name: "Pokročilá ťažba",
    desc: "Zvyšuje rýchlosť všetkých vrtákov o 25 %.",
    cost: { iron_ingot: 20, copper_ingot: 10 },
    effect: { miningSpeedMult: 1.25 }
  },
  alloy_smelting: {
    id: "alloy_smelting",
    name: "Zliatinové tavenie",
    desc: "Znižuje čas tavenia v peci o 20 %.",
    cost: { iron_ingot: 30, copper_ingot: 20 },
    effect: { smelterSpeedMult: 1.2 }
  },
  express_belts: {
    id: "express_belts",
    name: "Expresné pásy",
    desc: "Zvyšuje rýchlosť prepravy na pásoch o 35 %.",
    cost: { iron_plate: 25, wire_coil: 25 },
    effect: { beltSpeedMult: 1.35 }
  },
  grid_optimization: {
    id: "grid_optimization",
    name: "Energetická optimalizácia",
    desc: "Zvyšuje efektivitu generátorov o 30 %.",
    cost: { power_coil: 10, silicon_wafer: 10 },
    effect: { powerGenMult: 1.3 }
  }
};
