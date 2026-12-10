import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const {
  getColonistWorkContribution,
  getAssignedColonistWorkforce,
  getTechnicianProductionMultiplier
} = await import("../Core/simulation.js");

function worker(id, profession, morale, workBuildingId = "workshop", sick = false) {
  return { id, name: id, profession, morale, workBuildingId, sick };
}

test("personal morale scales individual work contribution", () => {
  assert.equal(getColonistWorkContribution(worker("a", "miner", 10)), 0.5);
  assert.equal(getColonistWorkContribution(worker("b", "miner", 24)), 0.5);
  assert.equal(getColonistWorkContribution(worker("c", "miner", 25)), 0.75);
  assert.equal(getColonistWorkContribution(worker("d", "miner", 49)), 0.75);
  assert.equal(getColonistWorkContribution(worker("e", "miner", 50)), 1);
  assert.equal(getColonistWorkContribution(worker("f", "miner", 100)), 1);
  assert.equal(getColonistWorkContribution(worker("g", "miner", 100, "workshop", true)), 0);
});

test("assigned workforce combines morale-weighted workers only at their workplace", () => {
  const state = createInitialState();
  state.colony.colonists = [
    worker("a", "technician", 10),
    worker("b", "technician", 40),
    worker("c", "technician", 80),
    worker("d", "technician", 100, "other"),
    worker("e", "technician", 100, "workshop", true)
  ];
  assert.equal(getAssignedColonistWorkforce(state, "technician", "workshop"), 1.25);
  assert.equal(getAssignedColonistWorkforce(state, "miner", "workshop"), 0);
});

test("technician production bonus scales with personal morale", () => {
  const state = createInitialState();
  const building = { id: "workshop", type: "smelter" };
  state.colony.colonists = [
    worker("a", "technician", 10),
    worker("b", "technician", 40),
    worker("c", "technician", 80)
  ];
  assert.equal(getTechnicianProductionMultiplier(state, building), 1.0625);
  state.colony.colonists[0].sick = true;
  assert.equal(getTechnicianProductionMultiplier(state, building), 1.05);
});
