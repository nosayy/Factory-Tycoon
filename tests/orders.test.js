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


test("contract rewards stay 20% above the direct-sale value of delivered goods", async () => {
  const { ORDERS } = await import("../Data/orders.js");
  const { ITEMS } = await import("../Data/items.js");
  for (const contract of ORDERS) {
    const saleValue = Object.entries(contract.needs).reduce(
      (sum, [itemId, quantity]) => sum + ITEMS[itemId].sellPrice * quantity, 0
    );
    assert.equal(contract.reward, Math.round(saleValue * 1.2), contract.id);
    assert.ok(contract.reward >= saleValue * 1.2 - 0.5, contract.id);
  }
});

test("every assembler recipe sells above the value of its consumed ingredients", async () => {
  const { ITEMS, ASSEMBLER_RECIPES } = await import("../Data/items.js");
  for (const recipe of Object.values(ASSEMBLER_RECIPES)) {
    const inputValue = Object.entries(recipe.inputs).reduce(
      (sum, [itemId, quantity]) => sum + ITEMS[itemId].sellPrice * quantity, 0
    );
    const outputValue = ITEMS[recipe.output].sellPrice * recipe.outputQty;
    const premium = outputValue / inputValue - 1;
    assert.ok(premium >= 0.15 && premium <= 0.30,
      `${recipe.id} ingredient-to-output premium ${(premium * 100).toFixed(1)}% is outside 15–30%`);
  }
});
