import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { canPlaceBuilding, getBuildingAt, startMoveSelectedBuilding, cancelMoveSelectedBuilding, isPlayerPositionBlocked, setPlayerMoveTarget, getPlayerInteractionTarget } = await import("../Core/simulation.js");
const { getBuildingRenderRotation } = await import("../Render/renderer.js");

function unlockedState() {
  const state = createInitialState();
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;
  state.deposits = [{ id: "ore", item: "iron_ore", x: 10, y: 30, richness: 2 }];
  state.ruins = [{ id: "ruin", x: 30, y: 30, discovered: false }];
  state.zones.find((zone) => zone.id === "deep_volcano_zone").unlocked = true;
  return state;
}

test("large production buildings reserve their full 2x2 ground footprint", () => {
  const state = unlockedState();
  assert.equal(canPlaceBuilding(state, "smelter", 2, 30), true);
  state.placedBuildings.push({ id: "smelter-a", type: "smelter", x: 2, y: 30, w: 2, h: 2 });
  assert.equal(getBuildingAt(state, 3, 31)?.id, "smelter-a");
  assert.equal(canPlaceBuilding(state, "generator", 3, 31), false);
  assert.equal(canPlaceBuilding(state, "generator", 4, 30), true);
});

test("large buildings cannot cover deposits, ruins, locked tiles or leave map bounds", () => {
  const state = unlockedState();
  assert.equal(canPlaceBuilding(state, "refinery", 9, 30), false, "must not cover the adjacent ore deposit");
  assert.equal(canPlaceBuilding(state, "assembler", 29, 29), false, "must not cover a ruin");
  assert.equal(canPlaceBuilding(state, "generator", 40, 40), false, "must not cross into a locked silicon field");
  assert.equal(canPlaceBuilding(state, "smelter", 79, 79), false, "must fit inside the map");
});

test("miners remain single-tile and can be placed directly on an ore deposit", async () => {
  const { BUILDINGS } = await import("../Data/buildings.js");
  const { getBuildingFootprint } = await import("../Core/simulation.js");
  assert.equal(BUILDINGS.miner.footprintW, 1);
  assert.equal(BUILDINGS.miner.footprintH, 1);
  assert.deepEqual(getBuildingFootprint("miner"), { w: 1, h: 1 });
  const state = unlockedState();
  assert.equal(canPlaceBuilding(state, "miner", 10, 30), true);
  state.placedBuildings.push({ id: "miner-a", type: "miner", x: 10, y: 30, w: 1, h: 1 });
  assert.equal(canPlaceBuilding(state, "miner", 10, 30), false);
});

test("legacy machines without saved dimensions use their current authored footprint", () => {
  const state = unlockedState();
  state.placedBuildings.push({ id: "legacy-refinery", type: "refinery", x: 2, y: 30 });
  assert.equal(getBuildingAt(state, 3, 31)?.id, "legacy-refinery");
  assert.equal(canPlaceBuilding(state, "generator", 3, 31), false);
});

test("rectangular structures rotate their footprint and reject blocked rotated placements", async () => {
  const { BUILDINGS } = await import("../Data/buildings.js");
  const { getBuildingFootprint } = await import("../Core/simulation.js");
  BUILDINGS.test_rotatable = { id: "test_rotatable", footprintW: 3, footprintH: 2, cost: 0 };
  try {
    assert.deepEqual(getBuildingFootprint("test_rotatable", { dx: 1, dy: 0 }), { w: 3, h: 2 });
    assert.deepEqual(getBuildingFootprint("test_rotatable", { dx: 0, dy: 1 }), { w: 2, h: 3 });
    const state = unlockedState();
    state.deposits = [];
    assert.equal(canPlaceBuilding(state, "test_rotatable", 2, 30, null, { dx: 1, dy: 0 }), true);
    assert.equal(canPlaceBuilding(state, "test_rotatable", 2, 30, null, { dx: 0, dy: 1 }), true);
    state.placedBuildings.push({ id: "blocker", type: "miner", x: 3, y: 32, w: 1, h: 1 });
    assert.equal(canPlaceBuilding(state, "test_rotatable", 2, 30, null, { dx: 1, dy: 0 }), true);
    assert.equal(canPlaceBuilding(state, "test_rotatable", 2, 30, null, { dx: 0, dy: 1 }), false);
  } finally {
    delete BUILDINGS.test_rotatable;
  }
});


test("machine artwork rotation follows all four cardinal building directions", () => {
  assert.equal(getBuildingRenderRotation({ dx: 1, dy: 0 }), 0);
  assert.equal(getBuildingRenderRotation({ dx: 0, dy: 1 }), Math.PI / 2);
  assert.equal(getBuildingRenderRotation({ dx: -1, dy: 0 }), Math.PI);
  assert.equal(getBuildingRenderRotation({ dx: 0, dy: -1 }), -Math.PI / 2);
  assert.equal(getBuildingRenderRotation({ dx: 0, dy: 0 }), 0);
});

test("player collision silhouette rotates with asymmetric building sprites", () => {
  const horizontal = unlockedState();
  horizontal.placedBuildings.push({
    id: "wide-smelter", type: "smelter", x: 10, y: 10, w: 3, h: 2,
    dir: { dx: 1, dy: 0 }
  });
  assert.equal(isPlayerPositionBlocked(horizontal, 10.78, 11), true,
    "solid side of the horizontal smelter must block the player");

  const vertical = unlockedState();
  vertical.placedBuildings.push({
    id: "tall-smelter", type: "smelter", x: 10, y: 10, w: 2, h: 3,
    dir: { dx: 0, dy: 1 }
  });
  assert.equal(isPlayerPositionBlocked(vertical, 11, 10.78), true,
    "the same silhouette must rotate with the vertical footprint");
  assert.equal(isPlayerPositionBlocked(vertical, 12.35, 11.5), false,
    "the side outside the rotated silhouette must remain traversable");
});


test("every fixed starter facility is reachable from an adjacent interaction tile", () => {
  const cases = [
    { kind: "hub", tile: [9, 8] },
    { kind: "furnaceSite", tile: [13, 8] },
    { kind: "market", tile: [13, 11] },
    { kind: "expedition", tile: [15, 6] },
    { kind: "launchPad", tile: [8, 16] }
  ];

  for (const entry of cases) {
    const state = createInitialState();
    state.deposits = [];
    state.ruins = [];
    const [tileX, tileY] = entry.tile;
    assert.equal(setPlayerMoveTarget(state, tileX, tileY), true,
      entry.kind + " must have a walkable approach from the starter spawn");
    state.player.x = tileX + 0.5;
    state.player.y = tileY + 0.5;
    assert.equal(getPlayerInteractionTarget(state)?.kind, entry.kind,
      entry.kind + " must be interactable from its reachable approach tile");
  }
});

test("ore and ruin bases block walking but leave adjacent interaction positions", () => {
  const state = unlockedState();
  state.deposits = [{ id: "ore", item: "iron_ore", x: 10, y: 30, richness: 2 }];
  state.ruins = [{ id: "ruin", x: 14, y: 30, discovered: false }];

  assert.equal(isPlayerPositionBlocked(state, 10.5, 30.5), true,
    "the player cannot stand inside the ore deposit");
  assert.equal(isPlayerPositionBlocked(state, 14.5, 30.5), true,
    "the player cannot stand inside the ruin");

  state.player.x = 9.5;
  state.player.y = 30.5;
  assert.equal(isPlayerPositionBlocked(state, state.player.x, state.player.y), false);
  assert.equal(getPlayerInteractionTarget(state)?.kind, "deposit");

  state.player.x = 13.5;
  state.player.y = 30.5;
  assert.equal(isPlayerPositionBlocked(state, state.player.x, state.player.y), false);
  assert.equal(getPlayerInteractionTarget(state)?.kind, "ruin",
    "the player can discover the ruin without walking through its base");
});

test("cancelling a building move leaves its original map position unchanged", () => {
  const state = unlockedState();
  const building = { id: "move-test", type: "smelter", x: 4, y: 30, w: 2, h: 2 };
  state.placedBuildings.push(building);
  state.selectedBuildingId = building.id;
  assert.equal(startMoveSelectedBuilding(state), true);
  assert.equal(state.movingBuildingId, building.id);
  assert.equal(cancelMoveSelectedBuilding(state), true);
  assert.equal(state.movingBuildingId, null);
  assert.deepEqual({ x: building.x, y: building.y }, { x: 4, y: 30 });
  assert.equal(state.selectedBuildingId, building.id);
  assert.equal(cancelMoveSelectedBuilding(state), false);
});
