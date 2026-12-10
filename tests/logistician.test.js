import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { advanceDroneLogistics, assignColonistWorkplace, assignColonistProfession } = await import("../Core/simulation.js");
const { BUILDINGS } = await import("../Data/buildings.js");

function logisticsState(logisticians = 0) {
  const state = createInitialState();
  state.colony.colonists = [
    { id: "log-1", name: "Iva", profession: "logistician", morale: 80 },
    ...Array.from({ length: logisticians - 1 }, (_, i) => ({ id: "log-" + (i + 2), name: "Worker " + i, profession: "logistician", morale: 80 }))
  ];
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
});

test("each assigned logistician adds two units to drone transfer batch, capped at two specialists", () => {
  const baseline = logisticsState(0);
  baseline.colony.colonists = [];
  advanceDroneLogistics(baseline, 1);
  assert.equal(baseline.colony.rations, 0);

  const one = logisticsState(1);
  advanceDroneLogistics(one, 1);
  assert.equal(one.colony.rations, 7);

  const two = logisticsState(2);
  advanceDroneLogistics(two, 1);
  assert.equal(two.colony.rations, 9);
  assert.equal(two.placedBuildings[1].storage.ration_pack, 11);
});
