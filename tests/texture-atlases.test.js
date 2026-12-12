import test from "node:test";
import assert from "node:assert/strict";
import { TEXTURE_ATLASES, getAtlasCellRect } from "../Render/textureAtlases.js";

test("only retained biome atlases are registered as image-backed texture atlases", () => {
  assert.deepEqual(Object.keys(TEXTURE_ATLASES), ["decorations", "terrain"]);
  assert.equal(TEXTURE_ATLASES.decorations.count, 15);
  assert.equal(TEXTURE_ATLASES.terrain.count, 5);
  assert.deepEqual(getAtlasCellRect(TEXTURE_ATLASES.decorations, 14), {
    x: 1792, y: 0, width: 128, height: 128
  });
  assert.deepEqual(getAtlasCellRect(TEXTURE_ATLASES.terrain, 4), {
    x: 1024, y: 0, width: 256, height: 256
  });
});

test("atlas cell lookup rejects invalid and out-of-range indices", () => {
  const atlas = TEXTURE_ATLASES.terrain;
  for (const index of [-1, 5, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(getAtlasCellRect(atlas, index), null);
  }
  assert.equal(getAtlasCellRect(null, 0), null);
  assert.equal(getAtlasCellRect({ columns: 0, rows: 1, cellWidth: 10, cellHeight: 10 }, 0), null);
  assert.equal(TEXTURE_ATLASES.buildings, undefined);
});
