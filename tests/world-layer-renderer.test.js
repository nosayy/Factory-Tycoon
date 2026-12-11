import test from "node:test";
import assert from "node:assert/strict";
import { drawWorldLayer } from "../Render/world-layer-renderer.js";

test("world layer safely renders an empty map without optional structures", () => {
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
  assert.doesNotThrow(() => drawWorldLayer(ctx, {
    planetId: "unknown",
    zones: [],
    deposits: [],
    ruins: [],
    placedBuildings: []
  }, 16, 0, 0, 1, 0, 10, 0, 10));
  assert.ok(calls.includes("save"));
  assert.ok(calls.includes("restore"));
});
