import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ITEMS } from "../Data/items.js";
import { TEXTURE_ATLASES, getAtlasCellRect } from "../Render/textureAtlases.js";
import { getItemSpriteIndex } from "../Render/item-sprite-renderer.js";

test("every inventory item has one unique cell in the shared SVG atlas", async () => {
  const ids = Object.keys(ITEMS);
  const indices = ids.map(getItemSpriteIndex);
  assert.equal(ids.length, 37);
  const svg = await readFile(new URL("../Assets/item-sprite-atlas.svg", import.meta.url), "utf8");
  for (const id of ids) assert.match(svg, new RegExp(`<g id="item-${id}"`));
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
