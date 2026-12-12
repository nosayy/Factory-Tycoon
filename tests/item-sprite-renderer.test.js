import test from "node:test";
import assert from "node:assert/strict";
import { ITEMS } from "../Data/items.js";
import { TEXTURE_ATLASES, getAtlasCellRect } from "../Render/textureAtlases.js";
import { getItemSpriteIndex } from "../Render/item-sprite-renderer.js";

test("every inventory item has one unique cell in the shared SVG atlas", () => {
  const ids = Object.keys(ITEMS);
  const indices = ids.map(getItemSpriteIndex);
  assert.equal(ids.length, 37);
  assert.equal(new Set(indices).size, ids.length);
  assert.ok(indices.every((index) => index >= 0 && index < TEXTURE_ATLASES.items.count));
  assert.equal(TEXTURE_ATLASES.items.columns, 5);
  assert.equal(TEXTURE_ATLASES.items.rows, 8);
  assert.deepEqual(getAtlasCellRect(TEXTURE_ATLASES.items, 36), {
    x: 160, y: 1120, width: 160, height: 160
  });
});

test("item atlas rejects unknown item ids without drawing a false sprite", () => {
  assert.equal(getItemSpriteIndex("not_a_real_item"), -1);
  assert.equal(getAtlasCellRect(TEXTURE_ATLASES.items, -1), null);
  assert.equal(getAtlasCellRect(TEXTURE_ATLASES.items, 37), null);
});
