export const BUILDINGS = {
  miner: {
    id: "miner",
    name: "Vrták",
    cost: 120,
    powerGen: 0,
    powerUse: 5,
    cycleSec: 2.0,
    bufferMax: 12,
    requiredResearch: "basic_automation",
    color: "#38bdf8"
  },
  generator: {
    id: "generator",
    name: "Generátor",
    cost: 150,
    powerGen: 30,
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
    powerUse: 10,
    cycleSec: 2.0,
    bufferMax: 20,
    requiredResearch: "basic_automation",
    color: "#f97316"
  },
  refinery: {
    id: "refinery",
    name: "Rafinéria",
    cost: 320,
    powerGen: 0,
    powerUse: 20,
    cycleSec: 4.0,
    bufferMax: 20,
    requiredResearch: "basic_automation",
    color: "#f59e0b"
  },
  nuclear_reactor: {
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
    id: "assembler",
    name: "Lis",
    cost: 240,
    powerGen: 0,
    powerUse: 15,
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
