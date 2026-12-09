export const BUILDINGS = {
  miner: {
    id: "miner",
    name: "Vrták",
    cost: 120,
    powerGen: 0,
    powerUse: 10,
    cycleSec: 1.5,
    bufferMax: 12,
    requiredResearch: "basic_automation",
    color: "#38bdf8"
  },
  generator: {
    id: "generator",
    name: "Generátor",
    cost: 150,
    powerGen: 45,
    powerUse: 0,
    cycleSec: 1.0,
    bufferMax: 0,
    requiredResearch: "basic_automation",
    color: "#4ade80"
  },
  smelter: {
    id: "smelter",
    name: "Tavná pec",
    cost: 180,
    powerGen: 0,
    powerUse: 15,
    cycleSec: 1.8,
    bufferMax: 20,
    requiredResearch: "basic_automation",
    color: "#f97316"
  },
  assembler: {
    id: "assembler",
    name: "Lis",
    cost: 240,
    powerGen: 0,
    powerUse: 20,
    cycleSec: 2.2,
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
    id: "storage",
    name: "Sklad",
    cost: 90,
    powerGen: 0,
    powerUse: 0,
    bufferMax: 100,
    requiredResearch: "basic_automation",
    color: "#14b8a6"
  }
};
