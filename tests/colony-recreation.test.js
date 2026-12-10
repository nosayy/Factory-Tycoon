import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState, saveGame, loadGame, clearSave } = await import("../Core/state.js");
const { advanceColony, assignColonistProfession, assignColonistWorkplace, COLONIST_PROFESSIONS } = await import("../Core/simulation.js");

function recreationState() {
  const state = createInitialState();
  state.colony.rations = 8;
  state.placedBuildings.push({ id: "recreation-1", type: "recreation_hub", x: 5, y: 5, w: 1, h: 1, enabled: true });
  state.colony.colonists.push({ id: "entertainer-1", name: "Iva", profession: "technician", morale: 70, sick: false });
  return state;
}

test("entertainer is a supported profession with a clear morale role", () => {
  assert.ok(COLONIST_PROFESSIONS.entertainer);
  assert.match(COLONIST_PROFESSIONS.entertainer.effect, /morálku/);
});

test("entertainers can only staff recreation centers, one per center", () => {
  const state = recreationState();
  assert.equal(assignColonistProfession(state, "entertainer-1", "entertainer"), true);
  assert.equal(assignColonistWorkplace(state, "entertainer-1", "clinic-unknown"), false);
  assert.equal(assignColonistWorkplace(state, "entertainer-1", "recreation-1"), true);
  state.colony.colonists.push({ id: "entertainer-2", name: "Niko", profession: "entertainer", morale: 70 });
  assert.equal(assignColonistWorkplace(state, "entertainer-2", "recreation-1"), false);
  state.placedBuildings.push({ id: "recreation-2", type: "recreation_hub", x: 7, y: 7, w: 1, h: 1, enabled: true });
  assert.equal(assignColonistWorkplace(state, "entertainer-2", "recreation-2"), true);
  state.colony.colonists.push({ id: "entertainer-3", name: "Sana", profession: "entertainer", morale: 70 });
  assert.equal(assignColonistWorkplace(state, "entertainer-3", "recreation-2"), false);
});

test("staffed recreation center improves morale only when food upkeep succeeds", () => {
  const state = recreationState();
  assignColonistProfession(state, "entertainer-1", "entertainer");
  assignColonistWorkplace(state, "entertainer-1", "recreation-1");
  const before = state.colony.morale;
  advanceColony(state, 60);
  assert.equal(state.colony.rations, 8);
  assert.equal(state.colony.morale, before + 4);

  const hungry = recreationState();
  assignColonistProfession(hungry, "entertainer-1", "entertainer");
  assignColonistWorkplace(hungry, "entertainer-1", "recreation-1");
  hungry.colony.rations = 0;
  hungry.colony.colonists[0].profession = "technician";
  const hungryBefore = hungry.colony.morale;
  advanceColony(hungry, 60);
  assert.equal(hungry.colony.morale, hungryBefore - 6);
});

test("recreation service requires a healthy entertainer and an enabled center", () => {
  const state = recreationState();
  assignColonistProfession(state, "entertainer-1", "entertainer");
  assignColonistWorkplace(state, "entertainer-1", "recreation-1");
  state.placedBuildings[0].enabled = false;
  const before = state.colony.morale;
  advanceColony(state, 60);
  assert.equal(state.colony.morale, before + 2);
});

test("entertainer profession and workplace survive save/load", () => {
  const memory = new Map();
  globalThis.localStorage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key)
  };
  const state = recreationState();
  state.colony.colonists[1].profession = "entertainer";
  state.colony.colonists[1].workBuildingId = "recreation-1";
  assert.equal(saveGame(state), true);
  const loaded = loadGame();
  assert.equal(loaded.colony.colonists[1].profession, "entertainer");
  assert.equal(loaded.colony.colonists[1].workBuildingId, "recreation-1");
  clearSave();
  delete globalThis.localStorage;
});
