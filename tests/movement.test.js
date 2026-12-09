import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { updateSimulation, isPlayerPositionBlocked, isPlayerPathAllowed } = await import("../Core/simulation.js");

test("player cannot move through a placed building", () => {
  const state = createInitialState();
  state.player.x = 11.5;
  state.player.y = 12.5;
  state.input.joyX = 1;
  state.input.joyY = 0;
  state.placedBuildings = [{ id: "wall", type: "storage", x: 12, y: 12 }];

  updateSimulation(state, 0.2);

  assert.equal(state.player.x, 11.5);
  assert.equal(state.player.y, 12.5);
  assert.equal(isPlayerPositionBlocked(state, 12.1, 12.5), true);
});

test("player can slide along the side of a building", () => {
  const state = createInitialState();
  state.player.x = 11.5;
  state.player.y = 12.5;
  state.input.joyX = 1;
  state.input.joyY = 1;
  state.placedBuildings = [{ id: "wall", type: "storage", x: 12, y: 12 }];

  updateSimulation(state, 0.2);

  assert.equal(state.player.x, 11.5);
  assert.ok(state.player.y > 12.5);
  assert.equal(isPlayerPositionBlocked(state, 11.5, state.player.y), false);
});

test("collision uses the configured building footprint", () => {
  const state = createInitialState();
  state.placedBuildings = [{ id: "large", type: "storage", x: 5, y: 5, w: 2, h: 2 }];
  assert.equal(isPlayerPositionBlocked(state, 6.5, 6.5), true);
  assert.equal(isPlayerPositionBlocked(state, 4.5, 5.5), false);
});


test("movement path detects a building even when the destination is beyond it", () => {
  const state = createInitialState();
  state.placedBuildings = [{ id: "wall", type: "storage", x: 12, y: 12 }];
  assert.equal(isPlayerPositionBlocked(state, 13.5, 12.5), false);
  assert.equal(isPlayerPathAllowed(state, 11.5, 12.5, 13.5, 12.5), false);
});
