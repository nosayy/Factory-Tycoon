import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { purchaseServiceDrone } = await import("../Core/simulation.js");

test("purchased service drones receive distinct persistent callsigns", () => {
  const state = createInitialState();
  state.credits = 1000;
  state.hub.storage.wire_coil = 4;
  state.hub.storage.power_coil = 2;

  assert.equal(purchaseServiceDrone(state), true);
  assert.equal(purchaseServiceDrone(state), true);
  assert.deepEqual(state.drones.units.map((drone) => drone.name), ["ISKRA", "BLIK"]);
});
