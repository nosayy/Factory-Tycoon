import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const {
  placeBuildingAt,
  recruitColonist,
  getColonyHousingCapacity
} = await import("../Core/simulation.js");
const { BUILDINGS } = await import("../Data/buildings.js");

function preparedState() {
  const state = createInitialState();
  state.research.unlocked.resilient_industry = true;
  state.credits = 10000;
  state.hub.storage.thermal_composite = 5;
  state.hub.storage.prism_array = 5;
  return state;
}

test("habitat dome is a late-game facility with a bounded +2 housing bonus", () => {
  const state = preparedState();
  assert.equal(BUILDINGS.habitat_dome.cost, 320);
  assert.equal(BUILDINGS.habitat_dome.housingBonus, 2);
  assert.equal(getColonyHousingCapacity(state), 3);
  state.player.x = 3.5;
  state.player.y = 30.5;
  assert.equal(placeBuildingAt(state, "habitat_dome", 3, 30), true);
  assert.equal(getColonyHousingCapacity(state), 5);
  assert.equal(state.hub.storage.thermal_composite, 4);
  assert.equal(state.hub.storage.prism_array, 4);
  assert.equal(state.credits, 9680);
});

test("dome placement rejects missing materials without spending credits or partial stock", () => {
  const state = preparedState();
  state.hub.storage.prism_array = 0;
  assert.equal(placeBuildingAt(state, "habitat_dome", 12, 12), false);
  assert.equal(state.credits, 10000);
  assert.equal(state.hub.storage.thermal_composite, 5);
  assert.equal(state.placedBuildings.length, 0);
});

test("colonists can be recruited into dome capacity and the three-dome cap is enforced", () => {
  const state = preparedState();
  for (const [x, y] of [[3, 30], [6, 30], [9, 30]]) {
    state.player.x = x + 0.5;
    state.player.y = y + 0.5;
    assert.equal(placeBuildingAt(state, "habitat_dome", x, y), true);
  }
  assert.equal(getColonyHousingCapacity(state), 9);
  while (state.colony.colonists.length < 9) assert.equal(recruitColonist(state), true);
  assert.equal(recruitColonist(state), false);
  assert.equal(placeBuildingAt(state, "habitat_dome", 12, 30), false);
  assert.equal(getColonyHousingCapacity(state), 9);
});

test("older saves without habitat domes retain their original colony capacity", () => {
  const state = createInitialState();
  assert.equal(getColonyHousingCapacity(state), state.colony.housing);
});
