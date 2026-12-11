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
  assert.ok(!calls.includes("strokeRect"), "terrain never draws square tile borders");
});


test("unlocked biome terrain does not draw visible tile grid outlines", () => {
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === "createLinearGradient" || key === "createRadialGradient") return () => ({ addColorStop() {} });
      return (...args) => calls.push(String(key));
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    }
  });
  drawTerrainTiles({
    ctx,
    state: {
      planetId: "aethel-4",
      zones: [{ id: "start_zone", x1: 0, y1: 0, x2: 33, y2: 33, unlocked: true }],
      deposits: [],
      ruins: [],
      biomeEvents: {}
    },
    tile: 32,
    ox: 0,
    oy: 0,
    minTx: 8,
    maxTx: 8,
    minTy: 8,
    maxTy: 8,
    animationTime: 0
  });
  assert.ok(calls.includes("fill"), "the continuous world surface should render through world-space paths");
  assert.ok(!calls.includes("strokeRect"), "unlocked terrain should not show a square tile border");
});


test("continuous biome ground uses organic world-space paths, not tile-sized base rectangles", () => {
  const calls = [];
  const gradients = () => ({ addColorStop() {} });
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === "createLinearGradient" || key === "createRadialGradient") return gradients;
      return (...args) => calls.push({ name: String(key), args });
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    }
  });
  const tile = 32;
  drawTerrainTiles({
    ctx,
    state: {
      planetId: "aethel-4",
      zones: [{ id: "start_zone", unlocked: true }],
      deposits: [],
      ruins: [],
      biomeEvents: {}
    },
    tile,
    ox: 0,
    oy: 0,
    minTx: 8,
    maxTx: 8,
    minTy: 8,
    maxTy: 8,
    animationTime: 0
  });
  const tileSizedRects = calls.filter((call) =>
    call.name === "fillRect" && call.args[2] === tile && call.args[3] === tile
  );
  assert.equal(tileSizedRects.length, 0, "base terrain must not be painted as one square per tile");
  assert.ok(calls.some((call) => call.name === "quadraticCurveTo" || call.name === "bezierCurveTo"),
    "organic landmass edges must use curved world-space paths");
  assert.ok(!calls.some((call) => call.name === "strokeRect"), "the ground layer has no construction grid");
});
