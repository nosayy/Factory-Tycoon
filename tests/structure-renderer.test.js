import test from "node:test";
import { getSpecialStructureTileBounds } from "../Data/specialStructureGeometry.js";
import assert from "node:assert/strict";
import {
  getFurnaceConstructionStage,
  getLaunchModuleVisualStage,
  getRuinDiscoverySignalProfile,
  getHubVisualProfile,
  getBuildingGroundApron,
  drawStructureStatusLight,
  drawHubAtlasAccessRamp,
  drawWorldStructure,
  getSpecialStructureRenderBounds
} from "../Render/structure-renderer.js";

test("furnace and launch structures expose all construction stages", () => {
  assert.equal(getFurnaceConstructionStage(null), 0);
  assert.equal(getFurnaceConstructionStage({ deliveredIron: 1 }), 1);
  assert.equal(getFurnaceConstructionStage({ deliveredIron: 3 }), 2);
  assert.equal(getFurnaceConstructionStage({ completed: true }), 3);
  assert.equal(getLaunchModuleVisualStage({ phaseIndex: 0 }), 0);
  assert.equal(getLaunchModuleVisualStage({ phaseIndex: 3 }), 3);
  assert.equal(getLaunchModuleVisualStage({ completed: true }), 4);
});

test("ruin and hub profiles are deterministic and building ground aprons remain footprint-aligned", () => {
  assert.equal(getRuinDiscoverySignalProfile(null), null);
  assert.deepEqual(getRuinDiscoverySignalProfile({ x: 2, y: 3 }, 4), getRuinDiscoverySignalProfile({ x: 2, y: 3 }, 4));
  assert.equal(getRuinDiscoverySignalProfile({ discovered: true }).color, "#67e8f9");
  assert.equal(getHubVisualProfile().shell, "#102b3c");
  const apron = getBuildingGroundApron({ type: "smelter", x: 2, y: 3, w: 2, h: 2 }, 16);
  assert.equal(apron.width, 36.48);
  assert.equal(apron.height, 36.48);
});


function createCanvasSpy() {
  const calls = [];
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({
    calls,
    save() {}, restore() {}, beginPath() {}, closePath() { calls.push(["closePath"]); }, fill() { calls.push(["fill"]); }, stroke() { calls.push(["stroke"]); },
    moveTo(...args) { calls.push(["moveTo", ...args]); },
    lineTo(...args) { calls.push(["lineTo", ...args]); },
    ellipse(...args) { calls.push(["ellipse", ...args]); },
    arc(...args) { calls.push(["arc", ...args]); },
    roundRect(...args) { calls.push(["roundRect", ...args]); },
    fillRect(...args) { calls.push(["fillRect", ...args]); },
    strokeRect(...args) { calls.push(["strokeRect", ...args]); },
    fillText(...args) { calls.push(["fillText", ...args]); },
    measureText(value) { return { width: String(value).length * 5 }; },
    createLinearGradient() { return gradient; },
    setLineDash() {}
  }, { set(target, key, value) { target[key] = value; return true; } });
  return ctx;
}

test("facility ground identity uses only a soft contact shadow, never a square grey apron", async () => {
  const { drawBuildingGroundIdentity } = await import("../Render/structure-renderer.js");
  const ctx = createCanvasSpy();
  drawBuildingGroundIdentity(ctx, 32, { type: "smelter", x: 4, y: 5, w: 2, h: 2 });
  assert.equal(ctx.calls.filter(([name]) => name === "ellipse").length, 1);
  assert.equal(ctx.calls.filter(([name]) => name === "roundRect").length, 1);
  assert.equal(ctx.calls.some(([name]) => name === "strokeRect"), false);
  assert.equal(ctx.calls.some(([name]) => name === "fillRect"), false);
});

test("special world structures use a compact label instead of an opaque footprint panel", async () => {
  const { drawWorldStructure } = await import("../Render/structure-renderer.js");
  const ctx = createCanvasSpy();
  drawWorldStructure(ctx, 32, { x: 4, y: 5, w: 3, h: 2 }, "rgba(120,72,35,.28)", "#fb923c", "CENTRÁLNA PEC", ["Fe 0/4"]);
  assert.equal(ctx.calls.filter(([name]) => name === "ellipse").length, 1);
  assert.equal(ctx.calls.filter(([name]) => name === "roundRect").length, 1);
  assert.equal(ctx.calls.some(([name]) => name === "fillRect" || name === "strokeRect"), false);
});

test("special facility status lights share one pulsing, material-tinted treatment", () => {
  const ctx = createCanvasSpy();
  drawStructureStatusLight(ctx, 48, 32, 32, "#67e8f9", 2.5, 0.4);
  const arcs = ctx.calls.filter(([name]) => name === "arc");
  assert.equal(arcs.length, 2);
  assert.equal(arcs[0][3], Math.max(1.8, 32 * 0.045));
  assert.equal(ctx.shadowBlur, 0);
});

test("atlas HUB entrance gets the same tapered access ramp as the procedural structure", () => {
  const ctx = createCanvasSpy();
  drawHubAtlasAccessRamp(ctx, 32, { x: 4, y: 5, w: 3, h: 2 }, getHubVisualProfile());
  const moves = ctx.calls.filter(([name]) => name === "moveTo");
  const lines = ctx.calls.filter(([name]) => name === "lineTo");
  assert.equal(moves.length, 2);
  assert.equal(lines.length, 4);
  assert.equal(ctx.calls.filter(([name]) => name === "fill").length, 3);
  assert.equal(ctx.calls.filter(([name]) => name === "stroke").length, 1);
  assert.equal(moves[0][2], 32 * 7 - 32 * 0.02);
});

test("special facility contact shadows align with the visible SVG sprite baseline", () => {
  const ctx = createCanvasSpy();
  drawWorldStructure(ctx, 32, { x: 4, y: 5, w: 2, h: 2 }, "#123", "#456", "TEST", [], {
    shadowProfile: { y: 1.96, rx: 0.40, ry: 0.12 }
  });
  const shadow = ctx.calls.find(([name]) => name === "ellipse");
  assert.ok(shadow);
  assert.equal(shadow[2], (5 + 1.96) * 32);
  assert.equal(shadow[3], 64 * 0.40);
  assert.equal(shadow[4], 32 * 0.12);
});

test("special facility sprite bounds use one shared tile-space transform", () => {
  const fixtures = [
    ["furnaceSite", { x: 14, y: 8, w: 2, h: 2 }, { x: 14 * 32 - 1.28, y: 8 * 32 + 14.08, width: 2.08 * 32, height: 1.58 * 32 }],
    ["launchPad", { x: 9, y: 16, w: 3, h: 2 }, { x: 9 * 32 - .64, y: 16 * 32 + 14.08, width: 3.04 * 32, height: 1.58 * 32 }],
    ["expeditionPad", { x: 16, y: 6, w: 2, h: 2 }, { x: 16 * 32, y: 6 * 32 + 14.08, width: 2 * 32, height: 1.58 * 32 }],
    ["marketPost", { x: 14, y: 11, w: 2, h: 2 }, { x: 14 * 32, y: 11 * 32 + 14.08, width: 2 * 32, height: 1.58 * 32 }]
  ];
  for (const [type, rect, expected] of fixtures) {
    const bounds = getSpecialStructureRenderBounds(type, 32, rect);
    for (const key of ["x", "y", "width", "height"]) {
      assert.ok(Math.abs(bounds[key] - expected[key]) < 1e-9, `${type} ${key}: ${bounds[key]} !== ${expected[key]}`);
    }
    assert.ok(Math.abs(bounds.baselineY - (rect.y + 2.02) * 32) < 1e-9, type);
  }
  assert.equal(getSpecialStructureRenderBounds("unknown", 32, { x: 0, y: 0, w: 1, h: 1 }), null);
});

test("facility sprite rendering and hitbox geometry share the same source bounds", () => {
  const fixtures = [
    ["furnaceSite", { x: 14, y: 8, w: 2, h: 2 }],
    ["launchPad", { x: 9, y: 16, w: 3, h: 2 }],
    ["expeditionPad", { x: 16, y: 6, w: 2, h: 2 }],
    ["marketPost", { x: 14, y: 11, w: 2, h: 2 }]
  ];
  for (const [type, rect] of fixtures) {
    const tileBounds = getSpecialStructureTileBounds(type, rect);
    const pixelBounds = getSpecialStructureRenderBounds(type, 32, rect);
    assert.deepEqual(pixelBounds, {
      x: tileBounds.x * 32,
      y: tileBounds.y * 32,
      width: tileBounds.width * 32,
      height: tileBounds.height * 32,
      baselineY: tileBounds.baselineY * 32
    }, type);
  }
});
