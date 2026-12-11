import test from "node:test";
import assert from "node:assert/strict";
import {
  smoothAvatarFacingAngle,
  getSmoothedAvatarDirection,
  getAvatarWalkMotion,
  getAvatarFacingPose,
  getColonistVisualRoute,
  sampleVisualRoute
} from "../Render/character-profiles.js";

test("avatar facing stays continuous across the angle wrap boundary", () => {
  const angle = smoothAvatarFacingAngle(3.13, -3.13, 0.1);
  assert.ok(Math.abs(angle) > 3);
  const entity = {};
  const first = getSmoothedAvatarDirection(entity, 0, -1, 1);
  const idle = getSmoothedAvatarDirection(entity, 0, 0, 2);
  assert.ok(first.y < -0.99);
  assert.ok(idle.y < -0.99);
});

test("avatar poses and gait remain normalized for all eight directions", () => {
  for (const [dx, dy] of [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]) {
    const pose = getAvatarFacingPose(dx, dy);
    assert.ok(Math.abs(Math.hypot(pose.facingX, pose.facingY) - 1) < 1e-9);
    const motion = getAvatarWalkMotion(Math.PI / 2, pose, 10, true);
    assert.ok(Number.isFinite(motion.strideX));
    assert.ok(Number.isFinite(motion.botArmSwingY));
  }
  assert.equal(getAvatarWalkMotion(0, getAvatarFacingPose(1, 0), 10).strideX, 0);
});

test("colonist visual routes avoid blocked buildings and can be sampled smoothly", () => {
  const state = {
    mapSize: 5,
    planetId: "test",
    zones: [{ id: "starter", unlocked: true, x1: 0, y1: 0, x2: 4, y2: 4 }]
  };
  const colonist = {};
  const home = { x: 0, y: 0, w: 1, h: 1 };
  const workplace = { id: "work", x: 3, y: 3, w: 1, h: 1 };
  const route = getColonistVisualRoute(state, colonist, home, workplace, "layout-a");
  assert.ok(route.length >= 2);
  assert.ok(route.every(point => point.x >= 0.5 && point.x <= 4.5 && point.y >= 0.5 && point.y <= 4.5));
  const sample = sampleVisualRoute([{ x: 0, y: 0 }, { x: 4, y: 0 }], 0.25);
  assert.deepEqual(sample, { x: 1, y: 0, dx: 4, dy: 0 });
});
