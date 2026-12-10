import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { canUnlockResearch, unlockResearch, getResearchMultiplier } = await import("../Core/simulation.js");
const { RESEARCH_NODES } = await import("../Data/research.js");

function prepareLateGameState() {
  const state = createInitialState();
  state.launchPad.completed = true;
  state.research.unlocked = {
    thermal_suit: true
  };
  state.hub.storage = {
    aethel_alloy: 10,
    prism_array: 10,
    thermal_composite: 10,
    nickel_ingot: 10,
    geothermal_cell: 10
  };
  return state;
}

test("rare-material research forms a gated three-step endgame branch", () => {
  const state = prepareLateGameState();
  assert.equal(canUnlockResearch(state, "rare_metallurgy"), true);
  assert.equal(canUnlockResearch(state, "deep_core_engineering"), false);
  assert.equal(canUnlockResearch(state, "resilient_industry"), false);
  assert.deepEqual(RESEARCH_NODES.rare_metallurgy.cost, {
    aethel_alloy: 2, prism_array: 1, nickel_ingot: 4
  });
  assert.deepEqual(RESEARCH_NODES.deep_core_engineering.cost, {
    prism_array: 2, geothermal_cell: 2, thermal_composite: 1
  });
  assert.deepEqual(RESEARCH_NODES.resilient_industry.cost, {
    thermal_composite: 2, aethel_alloy: 1, geothermal_cell: 3
  });
});

test("rare-material research consumes HUB resources and unlocks its production bonuses in sequence", () => {
  const state = prepareLateGameState();
  assert.equal(unlockResearch(state, "rare_metallurgy"), true);
  assert.equal(state.hub.storage.aethel_alloy, 8);
  assert.equal(state.hub.storage.prism_array, 9);
  assert.equal(getResearchMultiplier(state, "smelterSpeedMult"), 1.1);
  assert.equal(unlockResearch(state, "deep_core_engineering"), true);
  assert.equal(getResearchMultiplier(state, "miningSpeedMult"), 1.1);
  assert.equal(unlockResearch(state, "resilient_industry"), true);
  assert.equal(getResearchMultiplier(state, "maintenanceDurability"), 1.2);
  assert.equal(unlockResearch(state, "resilient_industry"), false);
});

test("late-game research rejects missing rare materials without consuming partial stock", () => {
  const state = prepareLateGameState();
  state.hub.storage.aethel_alloy = 1;
  const before = structuredClone(state.hub.storage);
  assert.equal(unlockResearch(state, "rare_metallurgy"), false);
  assert.deepEqual(state.hub.storage, before);
  assert.equal(state.research.unlocked.rare_metallurgy, undefined);
});
