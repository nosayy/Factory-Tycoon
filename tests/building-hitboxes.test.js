import test from "node:test";
import assert from "node:assert/strict";
import { getBuildingSpriteHitboxTypes, isPointInBuildingSpriteHitbox, isCircleOverlappingBuildingSprite } from "../Data/buildingHitboxes.js";

test("sprite hitboxes cover the visible ground platform for every authored building", () => {
  const types = getBuildingSpriteHitboxTypes();
  assert.deepEqual(types.sort(), ["assembler", "generator", "hub", "miner", "refinery", "smelter"]);
  for (const type of types) {
    // Atlas cell point (200,270), the centre of the shared ground platform.
    const isHub = type === "hub";
    const hit = isPointInBuildingSpriteHitbox(
      type,
      (isHub ? 12 - 0.34 : 12 - 0.48) + 200 / 400 * (isHub ? 2.68 : 1.96),
      (isHub ? 8 - 0.34 : 8 - 0.86) + 270 / 400 * (isHub ? 2.68 : 1.96),
      12, 8, 2, 2
    );
    assert.equal(hit, true, type);
  }
});

test("sprite hitboxes reject transparent atlas corners and distant taps", () => {
  for (const type of getBuildingSpriteHitboxTypes()) {
    const isHub = type === "hub";
    const transparentCorner = isPointInBuildingSpriteHitbox(
      type,
      (isHub ? 12 - 0.34 : 12 - 0.48) + 10 / 400 * (isHub ? 2.68 : 1.96),
      (isHub ? 8 - 0.34 : 8 - 0.86) + 10 / 400 * (isHub ? 2.68 : 1.96),
      12, 8, 2, 2
    );
    const distantTap = isPointInBuildingSpriteHitbox(type, 40, 40, 12, 8);
    assert.equal(transparentCorner, false, type);
    assert.equal(distantTap, false, type);
  }
});

test("non-sprite building types return null to preserve rectangular footprint selection", () => {
  assert.equal(isPointInBuildingSpriteHitbox("storage", 12.5, 8.5, 12, 8), null);
  assert.equal(isPointInBuildingSpriteHitbox("belt", 12.5, 8.5, 12, 8), null);
});


test("physical collision follows solid sprite silhouettes and ignores decorative platform edges", () => {
  // A point inside each building's solid central body must block the player.
  for (const type of getBuildingSpriteHitboxTypes()) {
    const isHub = type === "hub";
    const insideBody = isCircleOverlappingBuildingSprite(
      type,
      (isHub ? 12 - 0.34 : 12 - 0.48) + 200 / 400 * (isHub ? 2.68 : 1.96),
      (isHub ? 8 - 0.34 : 8 - 0.86) + 210 / 400 * (isHub ? 2.68 : 1.96),
      0.01, 12, 8, 2, 2
    );
    assert.equal(insideBody, true, type);
  }

  // A point far outside the solid silhouette must remain walkable.
  for (const type of getBuildingSpriteHitboxTypes()) {
    const isHub = type === "hub";
    const outside = isCircleOverlappingBuildingSprite(
      type,
      (isHub ? 12 - 0.34 : 12 - 0.48) + 10 / 400 * (isHub ? 2.68 : 1.96),
      (isHub ? 8 - 0.34 : 8 - 0.86) + 10 / 400 * (isHub ? 2.68 : 1.96),
      0.01, 12, 8, 2, 2
    );
    assert.equal(outside, false, type);
  }
});

test("non-sprite structures retain their existing footprint collision fallback", () => {
  assert.equal(isCircleOverlappingBuildingSprite("storage", 12.5, 8.5, 0.22, 12, 8), null);
});


test("HUB collision transform matches its larger 2x2 atlas draw bounds", () => {
  const x = 10, y = 8, w = 2, h = 2;
  const bodyX = x - 0.34 + 200 / 400 * (w + 0.68);
  const bodyY = y - 0.34 + 210 / 400 * (h + 0.68);
  assert.equal(isCircleOverlappingBuildingSprite("hub", bodyX, bodyY, 0.02, x, y, w, h), true);
  const outsideX = x - 0.34 + 10 / 400 * (w + 0.68);
  const outsideY = y - 0.34 + 10 / 400 * (h + 0.68);
  assert.equal(isCircleOverlappingBuildingSprite("hub", outsideX, outsideY, 0.02, x, y, w, h), false);
});
