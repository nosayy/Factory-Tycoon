import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { getPlayerInteractionTarget, getActionButtonLabel, triggerPlayerAction } = await import("../Core/simulation.js");

function clearNearbyWorldTargets(state) {
  state.deposits = [];
  state.ruins = [];
  state.zones = state.zones.filter((zone) => zone.unlocked);
}

test("market post and expedition center are separate world buildings", () => {
  const state = createInitialState();
  assert.notDeepEqual(state.marketPost, state.expeditionPad);
  assert.notEqual(state.marketPost.x, state.expeditionPad.x);
  assert.equal(state.marketPost.w, 2);
  assert.equal(state.expeditionPad.w, 2);

  clearNearbyWorldTargets(state);
  state.player.x = state.marketPost.x + 0.5;
  state.player.y = state.marketPost.y + 0.5;
  assert.equal(getPlayerInteractionTarget(state)?.kind, "market");
  assert.equal(getActionButtonLabel(state), "PREDAŤ SUROVINY (E)");

  state.player.x = state.expeditionPad.x + 0.5;
  state.player.y = state.expeditionPad.y + 0.5;
  assert.equal(getPlayerInteractionTarget(state)?.kind, "expedition");
  assert.equal(getActionButtonLabel(state), "EXPEDÍCIE (E)");
});

test("selling at the market post converts carried resources into credits", () => {
  const state = createInitialState();
  clearNearbyWorldTargets(state);
  state.player.x = state.marketPost.x + 0.5;
  state.player.y = state.marketPost.y + 0.5;
  state.player.inventory.iron_ore = 2;
  state.player.activeItem = "iron_ore";
  const before = state.credits;

  triggerPlayerAction(state, 0.016);

  assert.equal(state.player.inventory.iron_ore, 0);
  assert.equal(state.credits, before + 2 * 13);
  assert.match(state.statusMessage, /Výkupňa/);
});


test("central furnace visuals advance through four construction stages", async () => {
  const { getFurnaceConstructionStage } = await import("../Render/renderer.js");
  const furnace = { requiredIron: 4, requiredCoal: 2, deliveredIron: 0, deliveredCoal: 0, completed: false };
  assert.equal(getFurnaceConstructionStage(furnace), 0);
  furnace.deliveredIron = 1;
  assert.equal(getFurnaceConstructionStage(furnace), 1);
  furnace.deliveredIron = 2;
  furnace.deliveredCoal = 1;
  assert.equal(getFurnaceConstructionStage(furnace), 2);
  furnace.completed = true;
  assert.equal(getFurnaceConstructionStage(furnace), 3);
});

test("launch module visual stage follows all four campaign phases", async () => {
  const { getLaunchModuleVisualStage } = await import("../Render/renderer.js");
  for (let phaseIndex = 0; phaseIndex < 4; phaseIndex++) {
    assert.equal(getLaunchModuleVisualStage({ phaseIndex, completed: false }), phaseIndex);
  }
  assert.equal(getLaunchModuleVisualStage({ phaseIndex: 3, completed: true }), 4);
});
