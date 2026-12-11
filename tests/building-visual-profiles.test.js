import test from "node:test";
import assert from "node:assert/strict";
import { getBuildingRenderRotation } from "../Render/machine-profiles.js";
import { getBuildingAtlasSpriteTransform } from "../Render/visual-profiles.js";

test("building render rotation covers cardinal directions", () => {
  assert.equal(getBuildingRenderRotation({ dx: 1, dy: 0 }), 0);
  assert.equal(getBuildingRenderRotation({ dx: -1, dy: 0 }), Math.PI);
  assert.equal(getBuildingRenderRotation({ dx: 0, dy: 1 }), Math.PI / 2);
  assert.equal(getBuildingRenderRotation({ dx: 0, dy: -1 }), -Math.PI / 2);
});

test("building atlas transform keeps footprint centered and scaled", () => {
  const transform = getBuildingAtlasSpriteTransform(16, { w: 2, h: 3 }, { w: 2, h: 3 }, { dx: 0, dy: 1 });
  assert.equal(transform.angle, Math.PI / 2);
  assert.equal(transform.centerX, 16);
  assert.equal(transform.centerY, 24);
  assert.ok(Math.abs(transform.width - 30.72) < 1e-9);
  assert.ok(Math.abs(transform.height - 46.08) < 1e-9);
});
