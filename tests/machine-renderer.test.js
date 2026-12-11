import test from "node:test";
import assert from "node:assert/strict";
import {
  drawDirArrow,
  drawMachineInputTransferOverlay,
  drawMachineOutputTransferOverlay,
  drawMachineFlowOverlay,
  drawLogisticsPortOverlay,
  drawLogisticsTransferPulse,
  drawLogisticsNodeOverlay,
  drawMinerConveyorLink,
  drawMinerExtractionOverlay,
  drawMachineStatusIndicator,
  drawSpriteMachineActivity,
  drawProductionMachineUnrotated
} from "../Render/machine-renderer.js";

function createContextSpy() {
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => calls.push([String(key), ...args]);
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    }
  });
  return { ctx, calls };
}

test("procedural machine fallback fills the complete multi-tile footprint", () => {
  const { ctx, calls } = createContextSpy();
  drawProductionMachineUnrotated(ctx, "unknown_machine", 100, 50, 20, "#64748b", false, 1, { w: 2, h: 2 }, null);
  const base = calls.find(([name, x, y]) => name === "fillRect" && x === 102.4 && y === 62.4);
  assert.ok(base, "fallback body starts at the same inset as a single-tile machine");
  assert.ok(calls.some(([name, x, y, width, height]) => name === "fillRect" && x === 102.4 && y === 62.4 + 30.4 && width === 35.2 && height === 13.44));
});

test("machine direction arrow uses isolated canvas state", () => {
  const { ctx, calls } = createContextSpy();
  drawDirArrow(ctx, 10, 20, { dx: 0, dy: 1 }, 5, "#fff");
  assert.deepEqual(calls.map(call => call[0]), ["save", "translate", "rotate", "beginPath", "moveTo", "lineTo", "lineTo", "closePath", "fill", "restore"]);
});

test("machine overlay helpers safely ignore inactive or empty visual states", () => {
  const { ctx, calls } = createContextSpy();
  drawMachineInputTransferOverlay(ctx, 16, { type: "unknown" }, {});
  drawMachineOutputTransferOverlay(ctx, 16, { type: "smelter", outputs: {} }, {});
  drawMachineFlowOverlay(ctx, 16, {}, null);
  drawLogisticsPortOverlay(ctx, 16, { type: "unknown" }, {});
  drawLogisticsTransferPulse(ctx, 16, { type: "unknown" }, {}, 0, 0, 0);
  drawLogisticsNodeOverlay(ctx, 16, {}, null, 0, 0);
  drawMinerConveyorLink(ctx, 16, { type: "unknown" }, [], 0);
  drawMinerExtractionOverlay(ctx, 16, { type: "smelter" }, null, 0, {});
  drawMachineStatusIndicator(ctx, { id: "idle" }, 0, 0, 16);
  assert.equal(calls.length, 0);
});

test("machine status marker follows the far edge of a multi-tile footprint", () => {
  const { ctx, calls } = createContextSpy();
  drawMachineStatusIndicator(ctx, { id: "working", active: true, color: "#4ade80" }, 100, 50, 20, { w: 2, h: 2 });
  const arc = calls.find(([name]) => name === "arc");
  assert.ok(arc);
  assert.equal(arc[1], 100 + 2 * 20 - 20 * 0.22);
  assert.equal(arc[2], 50 + 20 * 0.16);
});

test("multi-tile machine activity is centered on the whole machine, not its first tile", () => {
  const { ctx, calls } = createContextSpy();
  drawSpriteMachineActivity(ctx, "generator", 100, 50, 20, 1, { w: 2, h: 2 });
  const translate = calls.find(([name]) => name === "translate");
  assert.ok(translate);
  assert.ok(Math.abs(translate[1] - (100 + 20 * 1 + 20 * 0.19)) < 1e-9);
  assert.ok(Math.abs(translate[2] - (50 + 40 * 0.48 + 20 * 0.11)) < 1e-9);
});
