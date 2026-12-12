import test from "node:test";
import assert from "node:assert/strict";
import { drawColonists, drawPlayerPath, drawPlayerAvatars, getActorLabelVisibility } from "../Render/actor-renderer.js";

function createCanvasSpy() {
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => calls.push(String(key));
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    }
  });
  return { ctx, calls };
}

test("actor renderer safely handles empty colony and player path", () => {
  const { ctx, calls } = createCanvasSpy();
  assert.doesNotThrow(() => drawColonists(ctx, { colony: { colonists: [] } }, 16, 1, 0, 10, 0, 10));
  assert.doesNotThrow(() => drawPlayerPath(ctx, { playerPath: [], player: { x: 1, y: 1 } }, 16));
  assert.equal(calls.length, 0);
});

test("actor renderer draws the local player through the shared avatar sprite", () => {
  const { ctx, calls } = createCanvasSpy();
  drawPlayerAvatars(ctx, {
    remotePlayer: null,
    player: { x: 2, y: 3, dirX: 1, dirY: 0, animState: "idle" }
  }, 16, 1.5);
  assert.equal(calls.includes("roundRect"), false);
  assert.equal(calls.includes("arc"), false);
});

test("actor labels scale with zoom to avoid crowding at overview distance", () => {
  assert.deepEqual(getActorLabelVisibility(16), { name: false, status: false });
  assert.deepEqual(getActorLabelVisibility(24), { name: true, status: false });
  assert.deepEqual(getActorLabelVisibility(32), { name: true, status: true });
  assert.deepEqual(getActorLabelVisibility(Number.NaN), { name: false, status: false });
});
