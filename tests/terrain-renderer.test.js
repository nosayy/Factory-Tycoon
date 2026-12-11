import test from "node:test";
import assert from "node:assert/strict";
import { drawTerrainTiles } from "../Render/terrain-renderer.js";

test("terrain renderer draws a locked tile without requiring biome assets", () => {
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
  drawTerrainTiles({
    ctx,
    state: { planetId: "unknown-planet", zones: [], deposits: [], ruins: [], biomeEvents: {} },
    tile: 16,
    ox: 0,
    oy: 0,
    minTx: 0,
    maxTx: 0,
    minTy: 0,
    maxTy: 0,
    animationTime: 0
  });
  assert.ok(calls.includes("fillRect"));
  assert.ok(calls.includes("strokeRect"));
});
