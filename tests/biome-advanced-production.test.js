import test from "node:test";
import assert from "node:assert/strict";
import { ITEMS, ASSEMBLER_RECIPES } from "../Data/items.js";
import { ORDERS, markOrderCompleted } from "../Data/orders.js";

test("rare biome materials combine into three advanced cross-biome components", () => {
  const recipes = [
    ["aethel_alloy", { nickel_ingot: 1, malachite_ingot: 1, sulfur_compound: 1 }, 4],
    ["prism_array", { prism_lens: 1, geothermal_cell: 1, wire_coil: 1 }, 4],
    ["thermal_composite", { aethel_alloy: 1, prism_array: 1, titanium_frame: 1 }, 4]
  ];
  for (const [id, inputs, time] of recipes) {
    const recipe = ASSEMBLER_RECIPES[id];
    assert.ok(recipe, id);
    assert.deepEqual(recipe.inputs, inputs);
    assert.equal(recipe.output, id);
    assert.equal(recipe.outputQty, 1);
    assert.equal(recipe.time, time);
    assert.equal(ITEMS[id].category, "component");
  }
});

test("three late-game contracts accept the new advanced components and reward above raw resale", () => {
  const expected = [
    ["aethel_alloy", 3],
    ["prism_array", 2],
    ["thermal_composite", 2]
  ];
  for (const [id, quantity] of expected) {
    const order = ORDERS.find((entry) => entry.id === id);
    assert.ok(order, id);
    assert.deepEqual(order.needs, { [id]: quantity });
    assert.ok(order.reward > ITEMS[id].sellPrice * quantity);
  }
  const state = { orders: { completedIds: [] } };
  assert.equal(markOrderCompleted(state, "aethel_alloy"), true);
  assert.equal(markOrderCompleted(state, "aethel_alloy"), false);
  assert.deepEqual(state.orders.completedIds, ["aethel_alloy"]);
});
