import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { canPlaceBuilding, isPlayerPositionBlocked, isTileUnlocked } = await import("../Core/simulation.js");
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
  const deposit = state.deposits.find((item) => item.item === "iron_ore" && canPlaceBuilding(state, "miner", item.x, item.y));
  assert.ok(deposit, "at least one iron deposit must have a clear 2x2 miner footprint");
  const ruin = state.ruins[0];
  assert.equal(canPlaceBuilding(state, "smelter", deposit.x, deposit.y), false);
  assert.equal(canPlaceBuilding(state, "smelter", ruin.x, ruin.y), false);
  assert.equal(canPlaceBuilding(state, "miner", deposit.x, deposit.y), true);
  assert.equal(canPlaceBuilding(state, "miner", 2, 2), false);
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

test("every biome sector keeps walkable natural terrain and room for a 2x2 factory", async () => {
  const { getBiomeRegionAt } = await import("../Data/planets.js");
  const state = createInitialState();
  state.zones.forEach((zone) => { zone.unlocked = true; });
  state.furnaceSite.completed = true;
  state.research.unlocked.basic_automation = true;

  for (const zone of state.zones) {
    let walkableTiles = 0;
    let buildableSites = 0;

    for (let y = zone.y1; y <= zone.y2; y++) {
      for (let x = zone.x1; x <= zone.x2; x++) {
        const region = getBiomeRegionAt(state.planetId, x, y);
        if (region?.zoneId !== zone.id) continue;

        if (!isPlayerPositionBlocked(state, x + 0.5, y + 0.5)) {
          walkableTiles++;
        }

        if (x + 1 >= 80 || y + 1 >= 80) continue;
        const footprintBelongsToSector = [
          [x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]
        ].every(([tileX, tileY]) =>
          getBiomeRegionAt(state.planetId, tileX, tileY)?.zoneId === zone.id
        );
        if (footprintBelongsToSector && canPlaceBuilding(state, "smelter", x, y)) {
          buildableSites++;
        }
      }
    }

    assert.ok(
      walkableTiles >= 10,
      `Sector ${zone.id} should retain walkable natural terrain (found ${walkableTiles})`
    );
    assert.ok(
      buildableSites >= 10,
      `Sector ${zone.id} should retain multiple 2x2 factory sites (found ${buildableSites})`
    );
  }
});

test("natural terrain and visual decoration do not become hidden movement obstacles", () => {
  const state = createInitialState();
  state.zones.forEach((zone) => { zone.unlocked = true; });
  const samples = [
    [38, 8],   // Copper Dunes
    [10, 36],  // Silicon Highlands
    [40, 42],  // Rustlands industrial extension
    [35, 65],  // Carbon Basin
    [60, 65]   // Volcanic Rift
  ];

  for (const [x, y] of samples) {
    assert.equal(
      isPlayerPositionBlocked(state, x + 0.5, y + 0.5),
      false,
      `Unoccupied terrain at ${x},${y} must remain traversable`
    );
  }
});

test("every fixed starter facility has a reachable interaction side", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const base = createInitialState();
  const structures = [
    ["HUB", base.hub],
    ["furnace", base.furnaceSite],
    ["market", base.marketPost],
    ["expedition center", base.expeditionPad],
    ["launch pad", base.launchPad]
  ];
  const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  for (const [name, structure] of structures) {
    const reachableSides = [];
    for (const [dx, dy] of directions) {
      const x = dx < 0 ? structure.x - 1 : dx > 0 ? structure.x + structure.w : structure.x;
      const y = dy < 0 ? structure.y - 1 : dy > 0 ? structure.y + structure.h : structure.y;
      if (x < 0 || y < 0 || x >= base.mapSize || y >= base.mapSize) continue;
      const state = createInitialState();
      if (isPlayerPositionBlocked(state, x + 0.5, y + 0.5)) continue;
      if (setPlayerMoveTarget(state, x, y)) reachableSides.push([x, y]);
    }

    assert.ok(
      reachableSides.length >= 1,
      `${name} must have at least one reachable side for player interaction`
    );
  }
});

test("starter facilities stay inside the initial unlocked sector", () => {
  const state = createInitialState();
  const structures = [
    state.hub,
    state.furnaceSite,
    state.marketPost,
    state.expeditionPad,
    state.launchPad
  ];

  for (const structure of structures) {
    for (let y = structure.y; y < structure.y + structure.h; y++) {
      for (let x = structure.x; x < structure.x + structure.w; x++) {
        assert.equal(
          isTileUnlocked(state, x, y),
          true,
          `Fixed starter structure at ${x},${y} must not cross into a locked sector`
        );
      }
    }
  }
});
