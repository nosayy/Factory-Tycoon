import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { canPlaceBuilding, isPlayerPositionBlocked } = await import("../Core/simulation.js");
const { getIndustrialRoadAt, getIndustrialWorkAreaAt, getIndustrialLogisticsRouteAt } = await import("../Data/planets.js");

test("starter campaign facilities remain separated and their access tiles stay walkable", () => {
  const state = createInitialState();
  const structures = [state.hub, state.furnaceSite, state.expeditionPad, state.marketPost, state.launchPad];
  for (let i = 0; i < structures.length; i++) {
    for (let j = i + 1; j < structures.length; j++) {
      const a = structures[i], b = structures[j];
      const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      assert.equal(overlap, false, "fixed campaign facilities must not overlap");
    }
  }
  for (const point of [[12, 9], [16, 10], [17, 12], [15, 17], [12, 17]]) {
    assert.equal(getIndustrialRoadAt(state.planetId, point[0], point[1]), true);
    assert.equal(isPlayerPositionBlocked(state, point[0] + 0.5, point[1] + 0.5), false);
  }
});

test("old road and logistics guide tiles no longer restrict player construction", () => {
  const state = createInitialState();
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;
  assert.equal(canPlaceBuilding(state, "smelter", 12, 9), true);
  assert.equal(canPlaceBuilding(state, "belt", 16, 10), true);
  assert.equal(canPlaceBuilding(state, "belt", 11, 12), true);
});

test("ore deposits and story ruins remain protected while miners require a deposit", () => {
  const state = createInitialState();
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;
  const deposit = state.deposits.find((item) => item.item === "iron_ore");
  const ruin = state.ruins[0];
  assert.equal(canPlaceBuilding(state, "smelter", deposit.x, deposit.y), false);
  assert.equal(canPlaceBuilding(state, "smelter", ruin.x, ruin.y), false);
  assert.equal(canPlaceBuilding(state, "miner", deposit.x, deposit.y), true);
  assert.equal(canPlaceBuilding(state, "miner", deposit.x + 5, deposit.y + 5), false);
});

test("legacy starter work-area and logistics metadata are no longer used as placement guidance", () => {
  const state = createInitialState();
  assert.ok(getIndustrialWorkAreaAt(state.planetId, 9, 12));
  assert.ok(getIndustrialLogisticsRouteAt(state.planetId, 11, 12));
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;
  assert.equal(canPlaceBuilding(state, "generator", 9, 12), true);
  assert.equal(canPlaceBuilding(state, "belt", 11, 12), true);
});
