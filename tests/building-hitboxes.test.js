import test from "node:test";
import assert from "node:assert/strict";
import { getBuildingSpriteHitboxTypes, isPointInBuildingSpriteHitbox, isCircleOverlappingBuildingSprite } from "../Data/buildingHitboxes.js";

function spritePoint(type, x, y, cellX, cellY, w = 1, h = 1) {
  if (type === "hub") return [x - 0.34 + cellX / 400 * (w + 0.68), y - 0.34 + cellY / 400 * (h + 0.68)];
  if (["furnaceSite", "launchPad", "expeditionPad", "marketPost"].includes(type)) {
    const bounds = {
      furnaceSite: { x: x - .04, y: y + .44, w: w + .08, h: 1.58 },
      launchPad: { x: x - .02, y: y + .44, w: w + .04, h: 1.58 },
      expeditionPad: { x, y: y + .44, w, h: 1.58 },
      marketPost: { x, y: y + .44, w, h: 1.58 }
    }[type];
    const px = cellX === 200 && cellY === 300 ? 160 : cellX;
    const py = cellX === 200 && cellY === 300 ? 226 : cellY;
    return [bounds.x + px / 320 * bounds.w, bounds.y + py / 320 * bounds.h];
  }
  const width = w * 0.96;
  const height = h * 0.96;
  return [x + (w - width) / 2 + cellX / 400 * width, y + (h - height) / 2 + cellY / 400 * height];
}

test("sprite hitboxes cover the visible ground platform for every authored building", () => {
  const types = getBuildingSpriteHitboxTypes();
  assert.deepEqual(types.sort(), ["assembler", "clinic", "expeditionPad", "furnaceSite", "generator", "greenhouse", "habitat_dome", "hub", "launchPad", "logistics_office", "marketPost", "merger", "miner", "nuclear_reactor", "recreation_hub", "refinery", "smelter", "splitter", "storage"]);
  for (const type of types) {
    // Atlas cell point (200,270), the centre of the shared ground platform.
    const [worldX, worldY] = spritePoint(type, 12, 8, 200, 300, 2, 2);
    const hit = isPointInBuildingSpriteHitbox(type, worldX, worldY, 12, 8, 2, 2);
    assert.equal(hit, true, type);
  }
});

test("sprite hitboxes reject transparent atlas corners and distant taps", () => {
  for (const type of getBuildingSpriteHitboxTypes()) {
    const [cornerX, cornerY] = spritePoint(type, 12, 8, 10, 10, 2, 2);
    const transparentCorner = isPointInBuildingSpriteHitbox(type, cornerX, cornerY, 12, 8, 2, 2);
    const distantTap = isPointInBuildingSpriteHitbox(type, 40, 40, 12, 8);
    assert.equal(transparentCorner, false, type);
    assert.equal(distantTap, false, type);
  }
});

test("non-sprite building types return null to preserve rectangular footprint selection", () => {
  assert.equal(isPointInBuildingSpriteHitbox("belt", 12.5, 8.5, 12, 8), null);
  assert.equal(isPointInBuildingSpriteHitbox("belt", 12.5, 8.5, 12, 8), null);
});


test("physical collision follows solid sprite silhouettes and ignores decorative platform edges", () => {
  // A point inside each building's solid central body must block the player.
  for (const type of getBuildingSpriteHitboxTypes()) {
    if (["furnaceSite", "launchPad", "expeditionPad", "marketPost"].includes(type)) continue;
    const [bodyX, bodyY] = spritePoint(type, 12, 8, 200, 240, 2, 2);
    const insideBody = isCircleOverlappingBuildingSprite(type, bodyX, bodyY, 0.01, 12, 8, 2, 2);
    assert.equal(insideBody, true, type);
  }

  // A point far outside the solid silhouette must remain walkable.
  for (const type of getBuildingSpriteHitboxTypes()) {
    const [cornerX, cornerY] = spritePoint(type, 12, 8, 10, 10, 2, 2);
    const outside = isCircleOverlappingBuildingSprite(type, cornerX, cornerY, 0.01, 12, 8, 2, 2);
    assert.equal(outside, false, type);
  }
});

test("non-sprite structures retain their existing footprint collision fallback", () => {
  assert.equal(isCircleOverlappingBuildingSprite("unknown", 12.5, 8.5, 0.22, 12, 8), null);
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


test("nuclear reactor uses its procedural foundation dimensions for tap and collision", () => {
  const x = 14, y = 9;
  assert.equal(isPointInBuildingSpriteHitbox("nuclear_reactor", x + 0.5, y + 0.5, x, y), true);
  assert.equal(isCircleOverlappingBuildingSprite("nuclear_reactor", x + 0.5, y + 0.5, 0.02, x, y), true);
  // The sprite silhouette leaves a walkable margin outside its visible base.
  assert.equal(isCircleOverlappingBuildingSprite("nuclear_reactor", x - 0.46, y + 0.5, 0.02, x, y), false);
});


test("habitat dome, greenhouse and storage use authored solid-body hitboxes", () => {
  for (const type of ["habitat_dome", "greenhouse", "storage"]) {
    const [centerX, centerY] = spritePoint(type, 20, 20, 200, 220, 2, 2);
    assert.equal(isPointInBuildingSpriteHitbox(type, centerX, centerY, 20, 20, 2, 2), true, type);
    assert.equal(isCircleOverlappingBuildingSprite(type, centerX, centerY, 0.02, 20, 20, 2, 2), true, type);
    const [cornerX, cornerY] = spritePoint(type, 20, 20, 10, 10, 2, 2);
    assert.equal(isCircleOverlappingBuildingSprite(type, cornerX, cornerY, 0.02, 20, 20, 2, 2), false, type);
  }
});


test("recreation hub, clinic and logistics office have solid authored silhouettes", () => {
  for (const type of ["recreation_hub", "clinic", "logistics_office"]) {
    const [centerX, centerY] = spritePoint(type, 20, 20, 200, 220, 2, 2);
    assert.equal(isPointInBuildingSpriteHitbox(type, centerX, centerY, 20, 20, 2, 2), true, type);
    assert.equal(isCircleOverlappingBuildingSprite(type, centerX, centerY, 0.02, 20, 20, 2, 2), true, type);
    const [cornerX, cornerY] = spritePoint(type, 20, 20, 10, 10, 2, 2);
    assert.equal(isCircleOverlappingBuildingSprite(type, cornerX, cornerY, 0.02, 20, 20, 2, 2), false, type);
  }
});


test("splitter and merger use their own solid isometric junction hitboxes", () => {
  for (const type of ["splitter", "merger"]) {
    const [centerX, centerY] = spritePoint(type, 20, 20, 200, 220, 2, 2);
    assert.equal(isPointInBuildingSpriteHitbox(type, centerX, centerY, 20, 20, 2, 2), true, type);
    assert.equal(isCircleOverlappingBuildingSprite(type, centerX, centerY, 0.02, 20, 20, 2, 2), true, type);
    const [cornerX, cornerY] = spritePoint(type, 20, 20, 10, 10, 2, 2);
    assert.equal(isCircleOverlappingBuildingSprite(type, cornerX, cornerY, 0.02, 20, 20, 2, 2), false, type);
  }
});


test("fixed world facilities use tight SVG hitboxes and solid-only player collision", () => {
  const fixtures = [
    ["furnaceSite", 14, 8, 2, 2, 160, 150],
    ["launchPad", 9, 16, 3, 2, 160, 150],
    ["expeditionPad", 16, 6, 2, 2, 160, 150],
    ["marketPost", 14, 11, 2, 2, 160, 180]
  ];
  for (const [type, x, y, w, h, bodyX, bodyY] of fixtures) {
    const bounds = {
      furnaceSite: { x: x - .04, y: y + .44, w: w + .08, h: 1.58 },
      launchPad: { x: x - .02, y: y + .44, w: w + .04, h: 1.58 },
      expeditionPad: { x, y: y + .44, w, h: 1.58 },
      marketPost: { x, y: y + .44, w, h: 1.58 }
    }[type];
    const px = bounds.x + bodyX / 320 * bounds.w;
    const py = bounds.y + bodyY / 320 * bounds.h;
    assert.equal(isPointInBuildingSpriteHitbox(type, px, py, x, y, w, h), true, type);
    assert.equal(isCircleOverlappingBuildingSprite(type, px, py, .01, x, y, w, h), true, type);

    // Empty corners of the logical footprint stay selectable/walkable as terrain.
    const cornerX = x + .08;
    const cornerY = y + .08;
    assert.equal(isPointInBuildingSpriteHitbox(type, cornerX, cornerY, x, y, w, h), false, type);
    assert.equal(isCircleOverlappingBuildingSprite(type, cornerX, cornerY, .01, x, y, w, h), false, type);
  }
});
