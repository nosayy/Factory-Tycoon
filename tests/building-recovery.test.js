import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const {
  recoverBuildingContentsToHub,
  placeBuildingAt,
  applyHostCoopAction
} = await import("../Core/simulation.js");

function freshState() {
  const state = createInitialState();
  state.credits = 1000;
  return state;
}

test("building recovery returns machine inputs, outputs and storage exactly once", () => {
  const state = freshState();
  const machine = {
    type: "smelter",
    inputs: { iron_ore: 3, copper_ore: 2 },
    outputs: { iron_ingot: 4 },
    storage: { coal: 5 }
  };

  const recovered = recoverBuildingContentsToHub(state, machine);
  assert.deepEqual(recovered, {
    iron_ore: 3,
    copper_ore: 2,
    iron_ingot: 4,
    coal: 5
  });
  assert.deepEqual(state.hub.storage, recovered);
});

test("belt items are recovered without counting the legacy itemOnBelt mirror twice", () => {
  const state = freshState();
  const belt = {
    type: "belt",
    items: [{ id: "iron_ore", progress: 0.2 }, { id: "coal", progress: 0.8 }],
    itemOnBelt: "iron_ore"
  };

  recoverBuildingContentsToHub(state, belt);
  assert.equal(state.hub.storage.iron_ore, 1);
  assert.equal(state.hub.storage.coal, 1);
});

test("legacy belt without an item array recovers its single item once", () => {
  const state = freshState();
  recoverBuildingContentsToHub(state, { type: "belt", itemOnBelt: "copper_ore" });
  assert.equal(state.hub.storage.copper_ore, 1);
});

test("miner output buffer is recovered using the deposit item", () => {
  const state = freshState();
  const deposit = state.deposits[0];
  const miner = { type: "miner", x: deposit.x, y: deposit.y, bufferOut: 7 };
  recoverBuildingContentsToHub(state, miner);
  assert.equal(state.hub.storage[deposit.item], 7);
});

test("single-player demolition returns contents and keeps the separate credit refund", () => {
  const state = freshState();
  state.placedBuildings.push({
    id: "test-storage", type: "storage", x: 5, y: 5,
    storage: { iron_ore: 6 }
  });
  const before = state.credits;

  assert.equal(placeBuildingAt(state, "demolish", 5, 5), true);
  assert.equal(state.hub.storage.iron_ore, 6);
  assert.equal(state.credits, before + Math.max(5, Math.floor((BUILDINGS_COST("storage")) * 0.7)));
  assert.equal(state.placedBuildings.some((b) => b.id === "test-storage"), false);
});

function BUILDINGS_COST(type) {
  // Storage's current configured build cost is reflected by the known refund below.
  return 50;
}

test("co-op host sale returns contents to the shared HUB", () => {
  const state = freshState();
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 5.5;
  state.remotePlayer.targetY = 5.5;
  state.placedBuildings.push({
    id: "test-assembler", type: "assembler", x: 5, y: 5,
    inputs: { iron_plate: 2 }, outputs: { wire_coil: 3 }
  });

  const result = applyHostCoopAction(state, {
    kind: "sell_building", buildingId: "test-assembler"
  });
  assert.equal(result.ok, true);
  assert.equal(state.hub.storage.iron_plate, 2);
  assert.equal(state.hub.storage.wire_coil, 3);
  assert.equal(state.placedBuildings.some((b) => b.id === "test-assembler"), false);
  assert.match(result.message, /vrátené 5 ks do HUB-u/);
});
