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
  drawMachineStatusIndicator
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
