import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { advanceColony, getColonyHousingComfort } = await import("../Core/simulation.js");

function stateWithPopulation(count, capacity = 3) {
  const state = createInitialState();
  state.colony.housing = capacity;
  state.colony.rations = 20;
  state.colony.morale = 70;
  state.colony.colonists = Array.from({ length: count }, (_, i) => ({
    id: "colonist-" + (i + 1), name: "Colonist " + (i + 1),
    profession: i === 0 ? "botanist" : "technician", morale: 70, sick: false
  }));
  return state;
}

test("housing comfort rewards spacious housing and penalizes overcrowding", () => {
  assert.equal(getColonyHousingComfort(stateWithPopulation(1)), 1);
  assert.equal(getColonyHousingComfort(stateWithPopulation(2)), 0);
  assert.equal(getColonyHousingComfort(stateWithPopulation(3)), -3);
  assert.equal(getColonyHousingComfort(stateWithPopulation(4, 5)), -1);
  const dome = stateWithPopulation(3, 3);
  dome.placedBuildings.push({ id: "dome-1", type: "habitat_dome", x: 8, y: 8 });
  assert.equal(getColonyHousingComfort(dome), 0);
  assert.equal(getColonyHousingComfort(stateWithPopulation(0, 0)), 0);
});

test("housing comfort changes colony and individual morale after successful food upkeep", () => {
  const spacious = stateWithPopulation(1);
  const spaciousBefore = spacious.colony.morale;
  advanceColony(spacious, 60);
  assert.equal(spacious.colony.morale, spaciousBefore + 3);
  assert.equal(spacious.colony.colonists[0].morale, 73);

  const full = stateWithPopulation(3);
  const fullBefore = full.colony.morale;
  advanceColony(full, 60);
  assert.equal(full.colony.morale, fullBefore - 1);
  assert.equal(full.colony.colonists[0].morale, 69);
  assert.match(full.statusMessage, /preplnené/i);
});

test("housing comfort is not applied on top of a food shortage penalty", () => {
  const state = stateWithPopulation(3);
  state.colony.rations = 0;
  state.colony.colonists[0].profession = "technician";
  const before = state.colony.morale;
  advanceColony(state, 60);
  assert.equal(state.colony.morale, before - 6);
  assert.match(state.statusMessage, /Nedostatok potravín/i);
});
