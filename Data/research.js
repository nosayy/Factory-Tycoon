export const RESEARCH_NODES = {
  basic_automation: {
    id: "basic_automation",
    name: "Základná automatizácia (Kapitola 0 → 1)",
    desc: "Odomyká Generátor, Vrták, Tavnú pec, Lis a Dopravné pásy. Vyžaduje obnovenú pec a rozsiahle zásoby prvých ručne vyrobených komponentov (+12 slotov batohu a +150 CR).",
    cost: { iron_plate: 40, wire_coil: 40, coal: 20 },
    rewardCredits: 150,
    requiresFurnace: true,
    effect: { unlockAutomation: true, carryMaxBonus: 12 }
  },
  advanced_mining: {
    id: "advanced_mining",
    name: "Pokročilá ťažba",
    desc: "Zvyšuje rýchlosť všetkých vrtákov o 25 %.",
    requires: "basic_automation",
    requiresLaunchPad: true,
    cost: { iron_ingot: 20, copper_ingot: 10 },
    effect: { miningSpeedMult: 1.25 }
  },
  alloy_smelting: {
    id: "alloy_smelting",
    name: "Zliatinové tavenie",
    desc: "Znižuje čas tavenia v peci o 20 %.",
    requires: "advanced_mining",
    requiresLaunchPad: true,
    cost: { iron_ingot: 30, copper_ingot: 20 },
    effect: { smelterSpeedMult: 1.2 }
  },
  express_belts: {
    id: "express_belts",
    name: "Expresné pásy",
    desc: "Zvyšuje rýchlosť prepravy na pásoch o 35 %.",
    requires: "alloy_smelting",
    requiresLaunchPad: true,
    cost: { iron_plate: 25, wire_coil: 25 },
    effect: { beltSpeedMult: 1.35 }
  },
  grid_optimization: {
    id: "grid_optimization",
    name: "Energetická optimalizácia",
    desc: "Zvyšuje výkon generátorov aj jadrových reaktorov o 30 %.",
    requires: "express_belts",
    requiresLaunchPad: true,
    cost: { power_coil: 10, silicon_wafer: 10 },
    effect: { powerGenMult: 1.3 }
  },
  maintenance_tech: {
    id: "maintenance_tech",
    name: "Údržba a opravárenské drony",
    desc: "Znižuje opotrebovanie výrobných strojov a predlžuje ich servisné intervaly.",
    requires: "grid_optimization",
    requiresLaunchPad: true,
    cost: { iron_plate: 30, wire_coil: 20 },
    effect: { maintenanceDurability: 1.5 }
  },
  exploration_radar: {
    id: "exploration_radar",
    name: "Prieskumný radar",
    desc: "Rozširuje dosah skenera a odhaľuje skryté ložiská pod hmlou.",
    requires: "maintenance_tech",
    requiresLaunchPad: true,
    cost: { silicon_wafer: 15, power_coil: 10 },
    effect: { radarRange: 2.0 }
  },
  thermal_suit: {
    id: "thermal_suit",
    name: "Termálna ochrana",
    desc: "Využíva archívne poznatky starých kolonistov na stabilizáciu obleku. Odstraňuje spomalenie pri pohybe po vulkanickom teréne.",
    requires: "exploration_radar",
    requiresLaunchPad: true,
    requiresArchaeologyData: 3,
    cost: { titanium_ingot: 10, crystal_core: 1 },
    effect: { volcanicTerrainMult: 1.0 }
  },
  rare_metallurgy: {
    id: "rare_metallurgy",
    name: "Metalurgia vzácnych zliatin",
    desc: "Aethelová zliatina stabilizuje tavné procesy a zvyšuje výkon taviarní o 10 %.",
    requires: "thermal_suit",
    requiresLaunchPad: true,
    cost: { aethel_alloy: 2, prism_array: 1, nickel_ingot: 4 },
    effect: { smelterSpeedMult: 1.1, assemblerSpeedMult: 1.1 }
  },
  deep_core_engineering: {
    id: "deep_core_engineering",
    name: "Inžinierstvo hlbokých jadier",
    desc: "Prizmatické polia synchronizujú vrtné hlavy a zvyšujú rýchlosť ťažby o 10 %.",
    requires: "rare_metallurgy",
    requiresLaunchPad: true,
    cost: { prism_array: 2, geothermal_cell: 2, thermal_composite: 1 },
    effect: { miningSpeedMult: 1.1 }
  },
  resilient_industry: {
    id: "resilient_industry",
    name: "Odolná priemyselná sieť",
    desc: "Termálne kompozity chránia kritické uzly pred opotrebovaním a predlžujú životnosť strojov o 20 %.",
    requires: "deep_core_engineering",
    requiresLaunchPad: true,
    cost: { thermal_composite: 2, aethel_alloy: 1, geothermal_cell: 3 },
    effect: { maintenanceDurability: 1.2 }
  },
  smart_routing: {
    id: "smart_routing",
    name: "Inteligentné triedenie toku",
    desc: "Odomyká materiálové filtre na rozdeľovačoch. Vybraný materiál sa odkloní do bočnej vetvy, ostatné pokračujú priamo.",
    requires: "resilient_industry",
    requiresLaunchPad: true,
    cost: { prism_array: 2, thermal_composite: 2, power_coil: 12 },
    effect: { smartRouting: true }
  }
};
