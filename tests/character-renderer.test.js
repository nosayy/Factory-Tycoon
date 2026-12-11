import test from "node:test";
import assert from "node:assert/strict";
import { drawEngineerAvatarSprite } from "../Render/character-renderer.js";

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

test("worker avatar renderer draws a complete canvas silhouette", () => {
  const { ctx, calls } = createCanvasSpy();
  assert.doesNotThrow(() => drawEngineerAvatarSprite(ctx, 2, 3, 16, 1.25, {
    fillColor: "#38bdf8",
    strokeColor: "#e2e8f0",
    dirX: 1,
    dirY: 0,
    animState: "walk"
  }));
  assert.ok(calls.includes("save"));
  assert.ok(calls.includes("restore"));
  assert.ok(calls.includes("roundRect"));
  assert.ok(calls.includes("arc"));
});
