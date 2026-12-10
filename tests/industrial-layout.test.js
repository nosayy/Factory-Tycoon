import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { canPlaceBuilding, isPlayerPositionBlocked } = await import("../Core/simulation.js");
const { getIndustrialRoadAt, getIndustrialWorkAreaAt, getIndustrialLogisticsRouteAt } = await import("../Data/planets.js");

test("starter yard fixed facilities have separated service access", () => {
  const state = createInitialState();
  const structures = [state.hub, state.furnaceSite, state.expeditionPad, state.marketPost, state.launchPad];
  for (let i = 0; i < structures.length; i++) {
    for (let j = i + 1; j < structures.length; j++) {
      const a = structures[i], b = structures[j];
      const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      assert.equal(overlap, false, "fixed structures must not overlap");
    }
  }
  for (const point of [[12, 9], [16, 10], [17, 12], [15, 17], [12, 17]]) {
    assert.equal(getIndustrialRoadAt(state.planetId, point[0], point[1]), true);
    assert.equal(isPlayerPositionBlocked(state, point[0] + 0.5, point[1] + 0.5), false);
  }
});

test("industrial service roads remain clear for walking and cannot be occupied by machines", () => {
  const state = createInitialState();
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;
  assert.equal(canPlaceBuilding(state, "smelter", 12, 9), false);
  assert.equal(canPlaceBuilding(state, "belt", 16, 10), false);
  assert.equal(canPlaceBuilding(state, "smelter", 13, 13), true);
});

test("starter road network does not cross original deposits or story ruins", () => {
  const state = createInitialState();
  for (const deposit of state.deposits) {
    assert.equal(getIndustrialRoadAt(state.planetId, deposit.x, deposit.y), false, deposit.id);
  }
  for (const ruin of state.ruins) {
    assert.equal(getIndustrialRoadAt(state.planetId, ruin.x, ruin.y), false, ruin.id);
  }
});


test("starter production pads are clear, unlocked and suitable for 2x2 machinery", () => {
  const state = createInitialState();
  const power = getIndustrialWorkAreaAt(state.planetId, 9, 12);
  const processing = getIndustrialWorkAreaAt(state.planetId, 13, 13);
  assert.equal(power?.id, "power");
  assert.equal(processing?.id, "processing");
  for (const area of [power, processing]) {
    for (let x = area.x; x < area.x + area.w; x++) {
      for (let y = area.y; y < area.y + area.h; y++) {
        assert.equal(getIndustrialRoadAt(state.planetId, x, y), false);
        assert.equal(state.deposits.some((deposit) => deposit.x === x && deposit.y === y), false);
        assert.equal(state.ruins.some((ruin) => ruin.x === x && ruin.y === y), false);
      }
    }
  }
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;
  assert.equal(canPlaceBuilding(state, "generator", 9, 12), true);
  assert.equal(canPlaceBuilding(state, "smelter", 13, 13), true);
});


test("starter production yard has storage and expansion pads clear of resources and fixed infrastructure", () => {
  const state = createInitialState();
  const storage = getIndustrialWorkAreaAt(state.planetId, 6, 12);
  const expansion = getIndustrialWorkAreaAt(state.planetId, 6, 16);
  assert.equal(storage?.id, "storage");
  assert.equal(expansion?.id, "expansion");
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;
  assert.equal(canPlaceBuilding(state, "storage", 6, 12), true);
  assert.equal(canPlaceBuilding(state, "storage", 6, 16), true);
  for (const area of [storage, expansion]) {
    for (let x = area.x; x < area.x + area.w; x++) {
      for (let y = area.y; y < area.y + area.h; y++) {
        assert.equal(getIndustrialRoadAt(state.planetId, x, y), false);
        assert.equal(state.deposits.some((deposit) => deposit.x === x && deposit.y === y), false);
        assert.equal(state.ruins.some((ruin) => ruin.x === x && ruin.y === y), false);
      }
    }
  }
});

test("marked starter logistics lanes accept belts while other service-road tiles stay protected", () => {
  const state = createInitialState();
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;
  const ironRoute = [[9,11],[10,11],[11,11],[11,12],[11,13],[12,13]];
  const coalRoute = [[7,14],[8,14],[8,13],[8,12]];
  for (const [x, y] of [...ironRoute, ...coalRoute]) {
    assert.ok(getIndustrialLogisticsRouteAt(state.planetId, x, y));
    assert.equal(canPlaceBuilding(state, "belt", x, y), true);
  }
  assert.equal(getIndustrialLogisticsRouteAt(state.planetId, 12, 12), null);
  assert.equal(canPlaceBuilding(state, "belt", 12, 12), false);
  assert.equal(getIndustrialLogisticsRouteAt(state.planetId, 8, 10), null);
  assert.equal(canPlaceBuilding(state, "belt", 8, 10), false);
});
