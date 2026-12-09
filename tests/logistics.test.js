import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { updateBelts, deliverItemToTarget, acceptsItemAtTile } = await import("../Core/logistics.js");

function stateWithTwoBelts(downstreamFirst = false) {
  const state = createInitialState();
  const upstream = {
    id: "upstream", type: "belt", x: 0, y: 0,
    dir: { dx: 1, dy: 0 }, items: [{ id: "iron_ore", progress: 0.99 }]
  };
  const downstream = {
    id: "downstream", type: "belt", x: 1, y: 0,
    dir: { dx: 1, dy: 0 }, items: []
  };
  state.placedBuildings = downstreamFirst ? [downstream, upstream] : [upstream, downstream];
  return { state, upstream, downstream };
}

test("belt item transfer is independent of placedBuildings order", () => {
  for (const downstreamFirst of [false, true]) {
    const { state, upstream, downstream } = stateWithTwoBelts(downstreamFirst);
    updateBelts(state, 0.1);
    assert.equal(upstream.items.length, 0);
    assert.equal(downstream.items.length, 1);
    assert.equal(downstream.items[0].id, "iron_ore");
    assert.equal(downstream.items[0].progress, 0);
  }
});

test("belt rejects an item entering from a side other than its configured input", () => {
  const state = createInitialState();
  const upstream = {
    id: "upstream", type: "belt", x: 0, y: 0,
    dir: { dx: 1, dy: 0 }, items: [{ id: "iron_ore", progress: 1 }]
  };
  const downstream = {
    id: "downstream", type: "belt", x: 1, y: 0,
    dir: { dx: 0, dy: 1 }, items: []
  };
  state.placedBuildings = [upstream, downstream];
  updateBelts(state, 0);
  assert.equal(upstream.items.length, 1);
  assert.equal(upstream.items[0].progress, 1);
  assert.equal(downstream.items.length, 0);
  assert.equal(deliverItemToTarget(state, "iron_ore", 1, 0, 0, 0), false);
  assert.equal(acceptsItemAtTile(state, "iron_ore", 1, 0, 0, 0), false);
});

test("belt accepts an item from the side opposite its travel direction", () => {
  const state = createInitialState();
  const target = {
    id: "target", type: "belt", x: 1, y: 0,
    dir: { dx: 1, dy: 0 }, items: []
  };
  state.placedBuildings = [target];
  assert.equal(deliverItemToTarget(state, "copper_ore", 1, 0, 0, 0), true);
  assert.equal(target.items.length, 1);
  assert.equal(target.items[0].id, "copper_ore");
});
