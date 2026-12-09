import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { updateSimulation, isPlayerPositionBlocked } = await import("../Core/simulation.js");

test("player cannot move through a placed building", () => {
  const state = createInitialState();
  state.player.x = 4.5;
  state.player.y = 4.5;
  state.input.joyX = 1;
  state.input.joyY = 0;
  state.placedBuildings = [{ id: "wall", type: "storage", x: 5, y: 4 }];

  updateSimulation(state, 0.1);

  assert.equal(state.player.x, 4.5);
  assert.equal(state.player.y, 4.5);
  assert.equal(isPlayerPositionBlocked(state, 5.1, 4.5), true);
});

test("player can slide along the side of a building", () => {
  const state = createInitialState();
  state.player.x = 4.5;
  state.player.y = 4.5;
  state.input.joyX = 1;
  state.input.joyY = 1;
  state.placedBuildings = [{ id: "wall", type: "storage", x: 5, y: 4 }];

  updateSimulation(state, 0.1);

  assert.equal(state.player.x, 4.5);
  assert.ok(state.player.y > 4.5);
  assert.equal(isPlayerPositionBlocked(state, 4.5, state.player.y), false);
});

test("collision uses the configured building footprint", () => {
  const state = createInitialState();
  state.placedBuildings = [{ id: "large", type: "storage", x: 5, y: 5, w: 2, h: 2 }];
  assert.equal(isPlayerPositionBlocked(state, 6.5, 6.5), true);
  assert.equal(isPlayerPositionBlocked(state, 4.5, 5.5), false);
});
