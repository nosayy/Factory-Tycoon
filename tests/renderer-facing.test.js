import test from "node:test";
import assert from "node:assert/strict";
import { getAvatarFacingPose } from "../Render/renderer.js";

test("avatar facing resolves all eight movement directions", () => {
  const directions = [
    [1, 0], [1, 1], [0, 1], [-1, 1],
    [-1, 0], [-1, -1], [0, -1], [1, -1]
  ];
  const poses = directions.map(([x, y]) => getAvatarFacingPose(x, y));
  assert.equal(new Set(poses.map((pose) => `${pose.facingX.toFixed(3)},${pose.facingY.toFixed(3)}`)).size, 8);
});

test("left and upper-left facings mirror the upright character instead of rotating it", () => {
  assert.equal(getAvatarFacingPose(-1, 0).mirrorX, true);
  assert.equal(getAvatarFacingPose(-1, -1).mirrorX, true);
  assert.equal(getAvatarFacingPose(1, 0).mirrorX, false);
  assert.equal(getAvatarFacingPose(1, -1).mirrorX, false);
});

test("walking pose exposes horizontal and vertical gait components", () => {
  const horizontal = getAvatarFacingPose(1, 0);
  const vertical = getAvatarFacingPose(0, 1);
  const diagonal = getAvatarFacingPose(-1, 1);
  assert.equal(horizontal.horizontalWeight, 1);
  assert.equal(horizontal.verticalWeight, 0);
  assert.equal(vertical.horizontalWeight, 0);
  assert.equal(vertical.verticalWeight, 1);
  assert.ok(diagonal.horizontalWeight > 0.6 && diagonal.verticalWeight > 0.6);
});

test("back-facing pose suppresses the front visor and chest details", () => {
  const back = getAvatarFacingPose(0, -1);
  const front = getAvatarFacingPose(0, 1);
  assert.equal(back.backFacing, true);
  assert.ok(back.visorAlpha < 0.1);
  assert.ok(back.frontAlpha < 0.2);
  assert.equal(front.backFacing, false);
  assert.equal(front.visorAlpha, 0.9);
  assert.equal(front.frontAlpha, 1);
});
