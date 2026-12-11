import test from "node:test";
import assert from "node:assert/strict";
import { drawWeatherOverlay } from "../Render/weather-renderer.js";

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

for (const weather of ["clear", "rain", "storm", "wind"]) {
  test(`weather overlay safely renders ${weather} conditions`, () => {
    const { ctx, calls } = createCanvasSpy();
    assert.doesNotThrow(() => drawWeatherOverlay(ctx, { elapsed: 125, weather }, 800, 450));
    if (weather !== "clear") assert.ok(calls.length > 0);
  });
}
