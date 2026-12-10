import test from "node:test";
import assert from "node:assert/strict";
import { getBuildingSpriteHitboxTypes, isPointInBuildingSpriteHitbox } from "../Data/buildingHitboxes.js";

test("sprite hitboxes cover the visible ground platform for every authored building", () => {
  const types = getBuildingSpriteHitboxTypes();
  assert.deepEqual(types.sort(), ["assembler", "generator", "hub", "miner", "refinery", "smelter"]);
  for (const type of types) {
    // Atlas cell point (200,270), the centre of the shared ground platform.
    const hit = isPointInBuildingSpriteHitbox(type, 12 - 0.48 + 200 / 400 * 1.96, 8 - 0.86 + 270 / 400 * 1.96, 12, 8);
    assert.equal(hit, true, type);
  }
});

test("sprite hitboxes reject transparent atlas corners and distant taps", () => {
  for (const type of getBuildingSpriteHitboxTypes()) {
    const transparentCorner = isPointInBuildingSpriteHitbox(type, 12 - 0.48 + 10 / 400 * 1.96, 8 - 0.86 + 10 / 400 * 1.96, 12, 8);
    const distantTap = isPointInBuildingSpriteHitbox(type, 40, 40, 12, 8);
    assert.equal(transparentCorner, false, type);
    assert.equal(distantTap, false, type);
  }
});

test("non-sprite building types return null to preserve rectangular footprint selection", () => {
  assert.equal(isPointInBuildingSpriteHitbox("storage", 12.5, 8.5, 12, 8), null);
  assert.equal(isPointInBuildingSpriteHitbox("belt", 12.5, 8.5, 12, 8), null);
});
