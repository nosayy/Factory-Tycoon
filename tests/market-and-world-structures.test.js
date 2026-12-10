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

