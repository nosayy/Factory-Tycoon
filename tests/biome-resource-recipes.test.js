import test from "node:test";
import assert from "node:assert/strict";
import { ITEMS, SMELTER_RECIPES } from "../Data/items.js";

const rareRecipes = [
  ["nickel_ore", "nickel_ingot", 4],
  ["malachite", "malachite_ingot", 4],
  ["prism_shard", "prism_lens", 5],
  ["sulfur_crystal", "sulfur_compound", 4.5],
  ["geothermal_core", "geothermal_cell", 6]
];

test("every biome-exclusive rare ore has a distinct smelter product and processing time", () => {
  const outputs = new Set();
  for (const [ore, output, time] of rareRecipes) {
    assert.equal(SMELTER_RECIPES[ore]?.input, ore);
    assert.equal(SMELTER_RECIPES[ore]?.output, output);
    assert.equal(SMELTER_RECIPES[ore]?.time, time);
    assert.equal(ITEMS[ore]?.category, "ore");
    assert.ok(ITEMS[output], output + " must exist in the item catalog");
    assert.ok(!outputs.has(output), "rare smelter outputs must be unique");
    outputs.add(output);
  }
});
