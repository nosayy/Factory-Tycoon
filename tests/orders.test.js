import test from "node:test";
import assert from "node:assert/strict";
import { markOrderCompleted } from "../Data/orders.js";

test("completed order types are recorded once while repeatable order count stays separate", () => {
  const state = { orders: { completed: 0, completedIds: [] } };
  assert.equal(markOrderCompleted(state, "composites"), true);
  assert.equal(markOrderCompleted(state, "composites"), false);
  assert.equal(markOrderCompleted(state, "wires"), true);
  assert.deepEqual(state.orders.completedIds, ["composites", "wires"]);
  state.orders.completed += 3;
  assert.equal(state.orders.completed, 3);
});

test("completed order type history is repaired when missing", () => {
  const state = { orders: {} };
  assert.equal(markOrderCompleted(state, "composites"), true);
  assert.deepEqual(state.orders.completedIds, ["composites"]);
});
