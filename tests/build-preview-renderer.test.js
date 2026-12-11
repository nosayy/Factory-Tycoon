import test from "node:test";
import assert from "node:assert/strict";
import { drawBuildPreview } from "../Render/build-preview-renderer.js";
import { isBuildingAtlasReady } from "../Render/atlas-renderer.js";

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

test("build preview is a no-op without a hovered placement", () => {
  const { ctx, calls } = createCanvasSpy();
  drawBuildPreview(ctx, { hoverTile: null }, 16);
  assert.equal(calls.length, 0);
});

test("build preview renders a valid conveyor placement without an atlas image", () => {
  const { ctx, calls } = createCanvasSpy();
  const state = {
    hoverTile: { x: 2, y: 2 },
    selectedTool: "belt",
    placedBuildings: [],
    deposits: [],
    ruins: [],
    zones: [{ id: "starter", unlocked: true, x1: 0, y1: 0, x2: 5, y2: 5 }],
    buildDir: { dx: 1, dy: 0 },
    beltDir: { dx: 1, dy: 0 },
    mapSize: 64
  };
  assert.equal(isBuildingAtlasReady(), false);
  assert.doesNotThrow(() => drawBuildPreview(ctx, state, 16));
  assert.ok(calls.includes("fillRect"));
  assert.ok(calls.includes("strokeRect"));
});
