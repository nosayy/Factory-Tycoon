export const BUILDINGS = {
  miner: {
    id: "miner",
    name: "Ťažobný vrták",
    cost: 120,
    powerUse: 15,
    powerGen: 0,
    cycleSec: 1.4,
    spriteKey: "b_miner"
  },
  belt: {
    id: "belt",
    name: "Dopravník",
    cost: 15,
    powerUse: 0,
    powerGen: 0,
    speedTilesPerSec: 2.2,
    spriteKey: "b_belt"
  },
  generator: {
    id: "generator",
    name: "Generátor",
    cost: 140,
    powerUse: 0,
    powerGen: 40,
    spriteKey: "b_generator"
  },
  assembler: {
    id: "assembler",
    name: "Lis / Montáž",
    cost: 220,
    powerUse: 25,
    powerGen: 0,
    cycleSec: 2.5,
    spriteKey: "b_assembler"
  }
};
