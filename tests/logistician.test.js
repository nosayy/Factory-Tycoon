import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { advanceDroneLogistics, assignColonistWorkplace, canPlaceBuilding } = await import("../Core/simulation.js");
const { BUILDINGS } = await import("../Data/buildings.js");

function logisticsState(logisticians = 0) {
  const state = createInitialState();
  state.colony.rations = 0;
  state.colony.colonists = logisticians > 0
    ? Array.from({ length: logisticians }, (_, i) => ({ id: "log-" + (i + 1), name: "Worker " + i, profession: "logistician", morale: 80 }))
    : [{ id: "resident-1", name: "Resident", profession: "technician", morale: 80 }];
  state.placedBuildings = [
    { id: "office-1", type: "logistics_office", x: 5, y: 5 },
    { id: "storage-1", type: "storage", x: 7, y: 5, storage: { ration_pack: 20 } }
  ];
  for (const person of state.colony.colonists) person.workBuildingId = "office-1";
  state.drones.units = [{
    id: "drone-1", name: "D-1", mode: "colony_supply",
    sourceStorageId: "storage-1", itemId: "ration_pack",
    timer: 9, battery: 100
  }];
  return state;
}

test("logistics office is a powered specialist workplace unlocked by express belts", () => {
  const state = createInitialState();
  assert.equal(BUILDINGS.logistics_office.cost, 240);
  assert.equal(BUILDINGS.logistics_office.powerUse, 2);
  assert.equal(BUILDINGS.logistics_office.requiredResearch, "express_belts");
  state.research.unlocked.express_belts = true;
  assert.equal(canPlaceBuilding(state, "logistics_office", 7, 7), true);
});

test("logistician assignment is restricted to a logistics office", () => {
  const state = createInitialState();
  state.colony.colonists.push({ id: "log-2", name: "Iva", profession: "logistician", morale: 80 });
  state.placedBuildings = [
    { id: "office-1", type: "logistics_office", x: 5, y: 5 },
    { id: "green-1", type: "greenhouse", x: 7, y: 5 }
  ];
  assert.equal(assignColonistWorkplace(state, "log-2", "green-1"), false);
  assert.equal(assignColonistWorkplace(state, "log-2", "office-1"), true);
  state.colony.colonists.push({ id: "log-3", name: "Oren", profession: "logistician", morale: 80 });
  assert.equal(assignColonistWorkplace(state, "log-3", "office-1"), true);
  state.colony.colonists.push({ id: "log-4", name: "Sana", profession: "logistician", morale: 80 });
  assert.equal(assignColonistWorkplace(state, "log-4", "office-1"), false);
});

test("each assigned logistician adds two units to drone transfer batch, capped at two specialists", () => {
  const baseline = logisticsState(0);
  advanceDroneLogistics(baseline, 1);
  assert.equal(baseline.colony.rations, 5);

  const one = logisticsState(1);
  advanceDroneLogistics(one, 1);
  assert.equal(one.colony.rations, 7);

  const two = logisticsState(2);
  advanceDroneLogistics(two, 1);
  assert.equal(two.colony.rations, 9);
  assert.equal(two.placedBuildings[1].storage.ration_pack, 11);
});
