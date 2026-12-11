import test from "node:test";
import assert from "node:assert/strict";
import { TEXTURE_ATLASES, getAtlasCellRect } from "../Render/textureAtlases.js";

test("building atlas layout describes all authored sprite cells", () => {
  const atlas = TEXTURE_ATLASES.buildings;
  assert.equal(atlas.columns, 3);
  assert.equal(atlas.rows, 5);
  assert.equal(atlas.cellWidth, 400);
  assert.equal(atlas.cellHeight, 400);
  assert.equal(atlas.count, 15);
  assert.deepEqual(getAtlasCellRect(atlas, 0), { x: 0, y: 0, width: 400, height: 400 });
  assert.deepEqual(getAtlasCellRect(atlas, 3), { x: 0, y: 400, width: 400, height: 400 });
  assert.deepEqual(getAtlasCellRect(atlas, 14), { x: 800, y: 1600, width: 400, height: 400 });
});

test("atlas cell lookup rejects invalid and out-of-range indices", () => {
  const atlas = TEXTURE_ATLASES.buildings;
  for (const index of [-1, 15, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(getAtlasCellRect(atlas, index), null);
  }
  assert.equal(getAtlasCellRect(null, 0), null);
  assert.equal(getAtlasCellRect({ columns: 0, rows: 1, cellWidth: 10, cellHeight: 10 }, 0), null);
});
