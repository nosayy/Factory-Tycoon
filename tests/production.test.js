import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { updateSimulation } = await import("../Core/simulation.js");
const { BUILDINGS } = await import("../Data/buildings.js");

test("smelter skips an ore whose output buffer is full and processes another ore", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
    {
      id: "smelter", type: "smelter", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0,
      inputs: { iron_ore: 1, copper_ore: 1 },
      outputs: { iron_ingot: BUILDINGS.smelter.bufferMax }
    }
  ];

  updateSimulation(state, 2.5);

  const smelter = state.placedBuildings.find((b) => b.id === "smelter");
  assert.equal(smelter.inputs.iron_ore, 1);
  assert.equal(smelter.inputs.copper_ore, 0);
  assert.equal(smelter.outputs.iron_ingot, BUILDINGS.smelter.bufferMax);
  assert.equal(smelter.outputs.copper_ingot, 1);
});

test("machine output does not enter a belt from its forbidden side", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
    {
      id: "smelter", type: "smelter", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0,
      inputs: {}, outputs: { iron_ingot: 1 }
    },
    {
      id: "belt", type: "belt", x: 4, y: 2,
      dir: { dx: 0, dy: 1 }, items: []
    }
  ];

  updateSimulation(state, 0);

  const smelter = state.placedBuildings.find((b) => b.id === "smelter");
  const belt = state.placedBuildings.find((b) => b.id === "belt");
  assert.equal(smelter.outputs.iron_ingot, 1);
  assert.equal(belt.items.length, 0);
});
