import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { advanceColony, assignColonistWorkplace, canPlaceBuilding } = await import("../Core/simulation.js");
const { BUILDINGS } = await import("../Data/buildings.js");

test("greenhouse is a placeable colony facility with its own build definition", () => {
  const state = createInitialState();
  assert.equal(BUILDINGS.greenhouse.cost, 160);
  assert.equal(canPlaceBuilding(state, "greenhouse", 5, 5), true);
});

test("a botanist assigned to a greenhouse doubles that worker's ration output", () => {
  const state = createInitialState();
  state.placedBuildings = [{ id: "green-1", type: "greenhouse", x: 5, y: 5 }];
  assert.equal(assignColonistWorkplace(state, "colonist-1", "green-1"), true);
  advanceColony(state, 30);
  assert.equal(state.colony.rations, 10);
});

test("botanists cannot be assigned to production machines as greenhouse specialists", () => {
  const state = createInitialState();
  state.placedBuildings = [{ id: "smelter-1", type: "smelter", x: 5, y: 5 }];
  assert.equal(assignColonistWorkplace(state, "colonist-1", "smelter-1"), false);
  assert.equal(state.colony.colonists[0].workBuildingId, undefined);
});
