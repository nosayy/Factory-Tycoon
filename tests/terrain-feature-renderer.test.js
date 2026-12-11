import test from "node:test";
import assert from "node:assert/strict";
import { drawTerrainFeatureSurfaces } from "../Render/terrain-feature-renderer.js";

function makeContext() {
  const calls = [];
  const ctx = new Proxy({
    createRadialGradient(...args) {
      calls.push(["createRadialGradient", ...args]);
      return { addColorStop(...stop) { calls.push(["addColorStop", ...stop]); } };
    }
  }, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => calls.push([String(key), ...args]);
    },
    set(target, key, value) {
      target[key] = value;
      calls.push(["set", String(key), value]);
      return true;
    }
  });
  return { ctx, calls };
}

test("lava surface is drawn as a curved freeform world-space shape, not square cells", () => {
  const { ctx, calls } = makeContext();
  drawTerrainFeatureSurfaces({
    ctx,
    state: { zones: [{ id: "deep_volcano_zone", unlocked: true }] },
    tile: 24,
    ox: 0,
    oy: 0,
    minTx: 50,
    maxTx: 75,
    minTy: 50,
    maxTy: 75,
    animationTime: 1
  });
  assert.ok(calls.some(([name]) => name === "quadraticCurveTo"));
  assert.ok(calls.some(([name]) => name === "bezierCurveTo" || name === "lineTo"));
  assert.ok(calls.some(([name]) => name === "createRadialGradient"));
  assert.ok(!calls.some(([name]) => name === "fillRect" || name === "strokeRect"));
});

test("lava surface renderer skips locked and off-screen features", () => {
  for (const [zones, bounds] of [
    [[], { minTx: 50, maxTx: 75, minTy: 50, maxTy: 75 }],
    [[{ id: "deep_volcano_zone", unlocked: true }], { minTx: 0, maxTx: 20, minTy: 0, maxTy: 20 }]
  ]) {
    const { ctx, calls } = makeContext();
    drawTerrainFeatureSurfaces({
      ctx, state: { zones }, tile: 24, ox: 0, oy: 0,
      ...bounds, animationTime: 0
    });
    assert.equal(calls.length, 0);
  }
});
