import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState, saveGame, loadGame, clearSave } = await import("../Core/state.js");
const { advanceColony, assignColonistProfession, assignColonistWorkplace, COLONIST_PROFESSIONS, getTechnicianProductionMultiplier } = await import("../Core/simulation.js");

function clinicState() {
  const state = createInitialState();
  state.colony.rations = 0;
  state.colony.colonists[0].profession = "technician";
  state.placedBuildings.push({ id: "clinic-1", type: "clinic", x: 4, y: 4, w: 1, h: 1, enabled: true });
  state.colony.colonists.push({ id: "medic-1", name: "Medic", profession: "technician", morale: 80, sick: false });
  return state;
}

test("medic is a supported colony profession with a clear treatment role", () => {
  assert.ok(COLONIST_PROFESSIONS.medic);
  assert.match(COLONIST_PROFESSIONS.medic.effect, /Klinike/);
});

test("medics can only work at a clinic and clinic staffing is capped at two", () => {
  const state = clinicState();
  assert.equal(assignColonistProfession(state, "medic-1", "medic"), true);
  assert.equal(assignColonistWorkplace(state, "medic-1", "missing-building"), false);
  assert.equal(assignColonistWorkplace(state, "medic-1", "clinic-1"), true);
  for (let i = 0; i < 2; i++) {
    state.colony.colonists.push({ id: "medic-extra-" + i, name: "Medic " + i, profession: "medic", morale: 80 });
  }
  assert.equal(assignColonistWorkplace(state, "medic-extra-0", "clinic-1"), true);
  assert.equal(assignColonistWorkplace(state, "medic-extra-1", "clinic-1"), false);
});

test("food shortages create illness and a clinic medic treats a patient after 30 seconds", () => {
  const state = clinicState();
  advanceColony(state, 60);
  assert.equal(state.colony.colonists[0].sick, true);
  assert.equal(assignColonistProfession(state, "medic-1", "medic"), true);
  assert.equal(assignColonistWorkplace(state, "medic-1", "clinic-1"), true);
  advanceColony(state, 30);
  assert.equal(state.colony.colonists[0].sick, false);
  assert.ok(state.colony.colonists[0].morale > 62);
});

test("illness and medic profession survive save/load normalization", () => {
  const memory = new Map();
  globalThis.localStorage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key)
  };
  const state = clinicState();
  state.colony.colonists[0].sick = true;
  state.colony.colonists[0].sicknessTimer = 45;
  state.colony.colonists[1].profession = "medic";
  state.colony.colonists[1].workBuildingId = "clinic-1";
  assert.equal(saveGame(state), true);
  const loaded = loadGame();
  assert.equal(loaded.colony.colonists[0].sick, true);
  assert.equal(loaded.colony.colonists[0].sicknessTimer, 45);
  assert.equal(loaded.colony.colonists[1].profession, "medic");
  assert.equal(loaded.colony.medicalTimer, 0);
  clearSave();
  delete globalThis.localStorage;
});

test("sick workers pause their profession bonuses until treated", () => {
  const state = clinicState();
  const machine = { id: "smelter-1", type: "smelter" };
  state.placedBuildings.push(machine);
  state.colony.colonists[0].profession = "technician";
  state.colony.colonists[0].workBuildingId = machine.id;
  assert.equal(getTechnicianProductionMultiplier(state, machine), 1.05);
  state.colony.colonists[0].sick = true;
  assert.equal(getTechnicianProductionMultiplier(state, machine), 1);
});
