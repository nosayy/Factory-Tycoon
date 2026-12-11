import test from "node:test";
import assert from "node:assert/strict";
import { drawWorldLayer } from "../Render/world-layer-renderer.js";

test("world layer safely renders an empty map without optional structures", () => {
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key === "measureText") return () => ({ width: 18 });
      if (key === "createLinearGradient" || key === "createRadialGradient") return () => ({ addColorStop() {} });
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
    placedBuildings: [],
    player: { x: 0, y: 0 },
    furnaceSite: { x: 5, y: 5, w: 2, h: 2, deliveredIron: 0, deliveredCoal: 0, requiredIron: 4, requiredCoal: 2 },
    expeditionPad: { x: 8, y: 5, w: 2, h: 2, mission: { status: "idle" } },
    marketPost: { x: 11, y: 5, w: 2, h: 2 }
  }, 16, 0, 0, 1, 0, 10, 0, 10));
  assert.ok(calls.includes("save"));
  assert.ok(calls.includes("restore"));
});
