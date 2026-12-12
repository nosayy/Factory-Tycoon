import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ITEMS } from "../Data/items.js";
import { getItemSpriteIndex } from "../Render/item-sprite-renderer.js";

test("every inventory item has a unique stable fallback icon index", () => {
  const ids = Object.keys(ITEMS);
  const indices = ids.map(getItemSpriteIndex);
  assert.equal(ids.length, 37);
  assert.equal(new Set(indices).size, ids.length);
  assert.ok(indices.every((index) => index >= 0));
});

test("item atlas rejects unknown item ids without drawing a false sprite", () => {
  assert.equal(getItemSpriteIndex("not_a_real_item"), -1);

});
