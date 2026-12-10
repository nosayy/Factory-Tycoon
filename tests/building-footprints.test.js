import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { canPlaceBuilding, getBuildingAt } = await import("../Core/simulation.js");

function unlockedState() {
  const state = createInitialState();
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;
  state.deposits = [{ id: "ore", item: "iron_ore", x: 25, y: 25, richness: 2 }];
  state.ruins = [{ id: "ruin", x: 30, y: 30, discovered: false }];
  return state;
}

test("large production buildings reserve their full 2x2 ground footprint", () => {
  const state = unlockedState();
  assert.equal(canPlaceBuilding(state, "smelter", 20, 20), true);
  state.placedBuildings.push({ id: "smelter-a", type: "smelter", x: 20, y: 20, w: 2, h: 2 });
  assert.equal(getBuildingAt(state, 21, 21)?.id, "smelter-a");
  assert.equal(canPlaceBuilding(state, "generator", 21, 21), false);
  assert.equal(canPlaceBuilding(state, "generator", 22, 20), true);
});

test("large buildings cannot cover deposits, ruins, locked tiles or leave map bounds", () => {
  const state = unlockedState();
  assert.equal(canPlaceBuilding(state, "refinery", 24, 24), false, "must not cover the adjacent ore deposit");
  assert.equal(canPlaceBuilding(state, "assembler", 29, 29), false, "must not cover a ruin");
  assert.equal(canPlaceBuilding(state, "generator", 32, 33), false, "must not cross into a locked region");
  assert.equal(canPlaceBuilding(state, "smelter", 79, 79), false, "must fit inside the map");
});

test("miners remain single-tile and can be placed directly on an ore deposit", () => {
  const state = unlockedState();
  assert.equal(canPlaceBuilding(state, "miner", 25, 25), true);
  state.placedBuildings.push({ id: "miner-a", type: "miner", x: 25, y: 25, w: 1, h: 1 });
  assert.equal(canPlaceBuilding(state, "miner", 25, 25), false);
});

test("legacy machines without saved dimensions use their current authored footprint", () => {
  const state = unlockedState();
  state.placedBuildings.push({ id: "legacy-refinery", type: "refinery", x: 40, y: 40 });
  assert.equal(getBuildingAt(state, 41, 41)?.id, "legacy-refinery");
  assert.equal(canPlaceBuilding(state, "generator", 41, 41), false);
});
