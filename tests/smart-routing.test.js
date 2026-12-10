import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { updateBelts, setSplitterFilter } = await import("../Core/logistics.js");

function routingState() {
  const state = createInitialState();
  state.research.unlocked.smart_routing = true;
  const splitter = {
    id: "smart-splitter", type: "splitter", x: 1, y: 1,
    dir: { dx: 1, dy: 0 }, enabled: true, bufferItem: null, splitToggle: 0
  };
  const forwardBelt = { id: "forward-belt", type: "belt", x: 2, y: 1, dir: { dx: 1, dy: 0 }, items: [] };
  const sideBelt = { id: "side-belt", type: "belt", x: 1, y: 2, dir: { dx: 0, dy: 1 }, items: [] };
  const forward = { id: "forward", type: "storage", x: 3, y: 1, storage: {} };
  const side = { id: "side", type: "storage", x: 1, y: 3, storage: {} };
  state.placedBuildings = [splitter, forwardBelt, sideBelt, forward, side];
  return { state, splitter, forward, side, forwardBelt, sideBelt };
}

test("smart routing requires research and rejects unknown materials", () => {
  const { state, splitter } = routingState();
  state.research.unlocked.smart_routing = false;
  assert.equal(setSplitterFilter(state, splitter.id, "iron_ore"), false);
  state.research.unlocked.smart_routing = true;
  assert.equal(setSplitterFilter(state, splitter.id, "unknown_item"), false);
  assert.equal(splitter.splitFilter, undefined);
});

test("selected material is diverted sideways while all other materials continue forward", () => {
  const { state, splitter, forward, side } = routingState();
  assert.equal(setSplitterFilter(state, splitter.id, "copper_ore"), true);
  splitter.bufferItem = "copper_ore";
  updateBelts(state, 0);
  updateBelts(state, 1);
  assert.equal(side.storage.copper_ore, 1);
  assert.equal(splitter.bufferItem, null);

  splitter.bufferItem = "iron_ore";
  updateBelts(state, 0);
  updateBelts(state, 1);
  assert.equal(forward.storage.iron_ore, 1);
  assert.equal(side.storage.iron_ore || 0, 0);
});

test("smart routing holds a filtered item when its preferred side output is blocked", () => {
  const { state, splitter, side, forward, sideBelt } = routingState();
  setSplitterFilter(state, splitter.id, "silicon_ore");
  sideBelt.items = [
    { id: "iron_ore", progress: 0 },
    { id: "iron_ore", progress: 0 },
    { id: "iron_ore", progress: 0 }
  ];
  splitter.bufferItem = "silicon_ore";
  updateBelts(state, 0);
  assert.equal(splitter.bufferItem, "silicon_ore");
  assert.equal(forward.storage.silicon_ore || 0, 0);
});

test("clearing a smart filter restores alternating splitter behavior", () => {
  const { state, splitter, forward, side } = routingState();
  setSplitterFilter(state, splitter.id, "iron_ore");
  assert.equal(setSplitterFilter(state, splitter.id, ""), true);
  for (let i = 0; i < 2; i++) {
    splitter.bufferItem = "iron_ore";
    updateBelts(state, 1);
  }
  updateBelts(state, 1);
  assert.equal(forward.storage.iron_ore, 1);
  assert.equal(side.storage.iron_ore, 1);
});
