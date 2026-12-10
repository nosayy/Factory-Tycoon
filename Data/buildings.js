export const BUILDINGS = {
  miner: {
    id: "miner",
    name: "Vrták",
    cost: 100,
    powerGen: 0,
    powerUse: 4,
    cycleSec: 2.0,
    bufferMax: 12,
    requiredResearch: "basic_automation",
    color: "#38bdf8"
  },
  generator: {
    footprintW: 2,
    footprintH: 2,
    id: "generator",
    name: "Generátor",
    cost: 120,
    powerGen: 40,
    powerUse: 0,
    cycleSec: 1.0,
    bufferMax: 0,
    requiredResearch: "basic_automation",
    color: "#4ade80"
  },
  smelter: {
    footprintW: 2,
    footprintH: 2,
    id: "smelter",
    name: "Tavná pec",
    cost: 150,
    powerGen: 0,
    powerUse: 8,
    cycleSec: 2.0,
    bufferMax: 20,
    requiredResearch: "basic_automation",
    color: "#f97316"
  },
  refinery: {
    footprintW: 2,
    footprintH: 2,
    id: "refinery",
    name: "Rafinéria",
    cost: 320,
    powerGen: 0,
    powerUse: 16,
    cycleSec: 4.0,
    bufferMax: 20,
    requiredResearch: "basic_automation",
    color: "#f59e0b"
  },
  nuclear_reactor: {
    footprintW: 2,
    footprintH: 2,
    id: "nuclear_reactor",
    name: "Jadrový reaktor",
    cost: 900,
    powerGen: 120,
    powerUse: 5,
    cycleSec: 30,
    bufferMax: 20,
    requiredResearch: "grid_optimization",
    color: "#22c55e"
  },
  assembler: {
    footprintW: 2,
    footprintH: 2,
    id: "assembler",
    name: "Lis",
    cost: 200,
    powerGen: 0,
    powerUse: 12,
    cycleSec: 4.0,
    bufferMax: 24,
    requiredResearch: "basic_automation",
    color: "#c084fc"
  },
  belt: {
    id: "belt",
    name: "Pás",
    cost: 15,
    powerGen: 0,
    powerUse: 0,
    speedTilesPerSec: 2.4,
    maxItems: 3,
    requiredResearch: "basic_automation",
    color: "#fbbf24"
  },
  splitter: {
    id: "splitter",
    name: "Rozdeľovač",
    cost: 45,
    powerGen: 0,
    powerUse: 0,
    maxItems: 1,
    requiredResearch: "basic_automation",
    color: "#38bdf8"
  },
  merger: {
    id: "merger",
    name: "Zlučovač",
    cost: 45,
    powerGen: 0,
    powerUse: 0,
    maxItems: 1,
    requiredResearch: "basic_automation",
    color: "#a855f7"
  },
  storage: {
    footprintW: 2,
    footprintH: 2,
    id: "storage",
    name: "Sklad",
    cost: 90,
    powerGen: 0,
    powerUse: 0,
    bufferMax: 100,
    requiredResearch: "basic_automation",
    color: "#14b8a6"
  },
  greenhouse: {
    footprintW: 2,
    footprintH: 2,
    id: "greenhouse",
    name: "Skleník",
    cost: 160,
    powerGen: 0,
    powerUse: 0,
    bufferMax: 20,
    color: "#65a30d"
  },
  habitat_dome: {
    footprintW: 2,
    footprintH: 2,
    id: "habitat_dome",
    name: "Obytná kupola",
    cost: 320,
    powerGen: 0,
    powerUse: 3,
    requiredResearch: "resilient_industry",
    requiredMaterials: { thermal_composite: 1, prism_array: 1 },
    housingBonus: 2,
    color: "#67e8f9"
  },
  recreation_hub: {
    footprintW: 2,
    footprintH: 2,
    id: "recreation_hub", name: "Rekreačné centrum", cost: 260, powerGen: 0, powerUse: 4, bufferMax: 0,
    requiredResearch: "resilient_industry", color: "#a78bfa"
  },
  clinic: {
    footprintW: 2,
    footprintH: 2,
    id: "clinic", name: "Klinika", cost: 280, powerGen: 0, powerUse: 3, bufferMax: 0,
    requiredResearch: "resilient_industry", color: "#fb7185"
  },
  logistics_office: {
    footprintW: 2,
    footprintH: 2,
    id: "logistics_office",
    name: "Logistická kancelária",
    cost: 240,
    powerGen: 0,
    powerUse: 2,
    bufferMax: 0,
    requiredResearch: "express_belts",
    color: "#fbbf24"
  }
};
