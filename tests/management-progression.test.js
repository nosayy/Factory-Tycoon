import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { canUnlockResearch, unlockResearch } = await import("../Core/simulation.js");
const { getResearchMultiplier } = await import("../Core/logistics.js");
const { RESEARCH_NODES } = await import("../Data/research.js");

test("research unlocks in strict prerequisite order when every resource is available", () => {
  const state = createInitialState();

  assert.equal(canUnlockResearch(state, "basic_automation"), false);
  assert.equal(canUnlockResearch(state, "advanced_mining"), false);
  assert.equal(unlockResearch(state, "basic_automation"), false);

  state.furnaceSite.completed = true;
  assert.equal(canUnlockResearch(state, "basic_automation"), true);
  assert.equal(canUnlockResearch(state, "advanced_mining"), false);

  // The launch module is required for every technology after basic automation.
  state.launchPad.completed = true;
  state.research.archaeologyData = 3;

  const order = Object.keys(RESEARCH_NODES);
  for (const id of order) {
    const node = RESEARCH_NODES[id];
    assert.equal(canUnlockResearch(state, id), true, id + " should unlock only after its prerequisite");
    for (const [itemId, quantity] of Object.entries(node.cost || {})) {
      state.hub.storage[itemId] = (Number(state.hub.storage[itemId]) || 0) + quantity;
    }
    const before = structuredClone(state.hub.storage);
    assert.equal(unlockResearch(state, id), true, id + " should complete with all required stock");
    assert.equal(state.research.unlocked[id], true);
    for (const [itemId, quantity] of Object.entries(node.cost || {})) {
      assert.equal(state.hub.storage[itemId], before[itemId] - quantity, id + " must consume " + itemId);
    }
    assert.equal(canUnlockResearch(state, id), false, id + " must not be researchable twice");
  }

  assert.equal(Object.keys(state.research.unlocked).length, order.length);
  assert.equal(getResearchMultiplier(state, "miningSpeedMult"), 1.375);
  assert.equal(getResearchMultiplier(state, "smelterSpeedMult"), 1.32);
  assert.equal(getResearchMultiplier(state, "beltSpeedMult"), 1.35);
  assert.equal(getResearchMultiplier(state, "powerGenMult"), 1.3);
});

test("research rejects missing materials without consuming partial HUB stock or backpack stock", () => {
  const state = createInitialState();
  state.furnaceSite.completed = true;
  state.hub.storage.iron_plate = 39;
  state.hub.storage.wire_coil = 40;
  state.hub.storage.coal = 20;
  state.player.inventory.iron_plate = 0;
  const beforeHub = structuredClone(state.hub.storage);
  const beforeBag = structuredClone(state.player.inventory);

  assert.equal(unlockResearch(state, "basic_automation"), false);
  assert.deepEqual(state.hub.storage, beforeHub);
  assert.deepEqual(state.player.inventory, beforeBag);
  assert.equal(state.research.unlocked.basic_automation, undefined);
});

test("research prerequisites cannot be bypassed by sufficient materials", () => {
  const state = createInitialState();
  state.furnaceSite.completed = true;
  state.launchPad.completed = false;
  state.research.unlocked.basic_automation = true;
  state.hub.storage.iron_ingot = 100;
  state.hub.storage.copper_ingot = 100;

  assert.equal(canUnlockResearch(state, "advanced_mining"), false);
  assert.equal(unlockResearch(state, "advanced_mining"), false);
  assert.equal(state.research.unlocked.advanced_mining, undefined);

  state.launchPad.completed = true;
  assert.equal(canUnlockResearch(state, "advanced_mining"), true);
});
