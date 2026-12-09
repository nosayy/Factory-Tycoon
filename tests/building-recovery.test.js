import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { BUILDINGS } = await import("../Data/buildings.js");
const {
  recoverBuildingContentsToHub,
  isPlayerWithinBuildRange,
  placeBuildingAt,
  sellSelectedBuilding,
  applyHostCoopAction
} = await import("../Core/simulation.js");

function freshState() {
  const state = createInitialState();
  state.credits = 1000;
  return state;
}

test("single-player building actions reject targets outside player range", () => {
  const state = freshState();
  state.player.x = 0;
  state.player.y = 0;
  state.research.unlocked.basic_automation = true;
  assert.equal(isPlayerWithinBuildRange(state, 10, 10), false);

  assert.equal(placeBuildingAt(state, "belt", 10, 10), false);
  assert.match(state.statusMessage, /bližšie/);

  state.placedBuildings.push({ id: "far", type: "storage", x: 10, y: 10, storage: { iron_ore: 2 } });
  assert.equal(placeBuildingAt(state, "demolish", 10, 10), false);
  assert.equal(state.hub.storage.iron_ore, 0);
  state.movingBuildingId = "far";
  assert.equal(placeBuildingAt(state, "belt", 12, 12), false);
  state.selectedBuildingId = "far";
  assert.equal(sellSelectedBuilding(state), false);
  assert.equal(state.placedBuildings.some((b) => b.id === "far"), true);
});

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
  for (const [itemId, qty] of Object.entries(recovered)) {
    assert.equal(state.hub.storage[itemId], qty);
  }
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

test("splitter and merger buffers are returned to HUB", () => {
  const state = freshState();
  recoverBuildingContentsToHub(state, { type: "splitter", bufferItem: "iron_ore" });
  recoverBuildingContentsToHub(state, { type: "merger", bufferItem: "copper_ore" });
  assert.equal(state.hub.storage.iron_ore, 1);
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
  state.player.x = 5;
  state.player.y = 5;
  state.placedBuildings.push({
    id: "test-storage", type: "storage", x: 5, y: 5,
    storage: { iron_ore: 6 }
  });
  const before = state.credits;

  assert.equal(placeBuildingAt(state, "demolish", 5, 5), true);
  assert.equal(state.hub.storage.iron_ore, 6);
  assert.equal(state.credits, before + Math.max(5, Math.floor(BUILDINGS.storage.cost * 0.7)));
  assert.equal(state.placedBuildings.some((b) => b.id === "test-storage"), false);
});


test("selling the selected building returns its inventory before removal", () => {
  const state = freshState();
  state.player.x = 4;
  state.player.y = 4;
  state.placedBuildings.push({
    id: "selected-smelter", type: "smelter", x: 4, y: 4,
    inputs: { iron_ore: 2 }, outputs: { iron_ingot: 1 }
  });
  state.selectedBuildingId = "selected-smelter";
  const before = state.credits;

  sellSelectedBuilding(state);
  assert.equal(state.hub.storage.iron_ore, 2);
  assert.equal(state.hub.storage.iron_ingot, 1);
  assert.equal(state.credits, before + Math.max(5, Math.floor(BUILDINGS.smelter.cost * 0.7)));
  assert.equal(state.placedBuildings.some((b) => b.id === "selected-smelter"), false);
});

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
