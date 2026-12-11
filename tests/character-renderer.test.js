import test from "node:test";
import assert from "node:assert/strict";
import { drawEngineerAvatarSprite } from "../Render/character-renderer.js";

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

test("worker avatar renderer draws a complete canvas silhouette", () => {
  const { ctx, calls } = createCanvasSpy();
  assert.doesNotThrow(() => drawEngineerAvatarSprite(ctx, 2, 3, 16, 1.25, {
    fillColor: "#38bdf8",
    strokeColor: "#e2e8f0",
    dirX: 1,
    dirY: 0,
    animState: "walk"
  }));
  assert.ok(calls.includes("save"));
  assert.ok(calls.includes("restore"));
  assert.ok(calls.includes("roundRect"));
  assert.ok(calls.includes("arc"));
});

test("working robot uses distinct animated tools and contact effects", () => {
  for (const [tool, color] of [["drill", "#fbbf24"], ["welder", "#c4b5fd"], ["wrench", "#fb923c"], ["scanner", "#86efac"]]) {
    const { ctx, calls } = createCanvasSpy();
    assert.doesNotThrow(() => drawEngineerAvatarSprite(ctx, 2, 3, 24, 2.4, {
      fillColor: color,
      strokeColor: "#e2e8f0",
      dirX: 1,
      dirY: 0,
      animState: "work",
      isBot: true,
      robotProfile: { accent: color, panel: "#1e293b", tool },
      workProfile: { task: "service", color, tool }
    }));
    assert.ok(calls.includes("rotate"), `${tool} should animate its tool`);
    assert.ok(calls.includes("arc"), `${tool} should draw a recognizable tool`);
    if (tool === "drill" || tool === "welder") assert.ok(calls.filter(call => call === "lineTo").length >= 5, `${tool} should draw contact sparks`);
  }
});

test("idle robots keep profession-specific equipment modules visible", () => {
  const profiles = [
    { accent: "#86efac", panel: "#14532d", tool: "scanner" },
    { accent: "#fbbf24", panel: "#78350f", tool: "drill" },
    { accent: "#67e8f9", panel: "#164e63", tool: "wrench" },
    { accent: "#c4b5fd", panel: "#4c1d95", tool: "welder" },
    { accent: "#f97316", panel: "#713f12", tool: "cargo" },
    { accent: "#fb7185", panel: "#881337", tool: "survey_scanner" },
    { accent: "#fda4af", panel: "#9f1239", tool: "medical" },
    { accent: "#a78bfa", panel: "#5b21b6", tool: "signal" }
  ];
  for (const robotProfile of profiles) {
    const { ctx, calls } = createCanvasSpy();
    assert.doesNotThrow(() => drawEngineerAvatarSprite(ctx, 2, 3, 24, 1.5, {
      fillColor: robotProfile.accent,
      strokeColor: "#e2e8f0",
      isBot: true,
      robotProfile,
      animState: "idle"
    }));
    assert.ok(calls.filter(call => call === "roundRect").length >= 3,
      `${robotProfile.tool} should render its persistent equipment module while idle`);
  }
});

test("idle robots do not draw work tools or contact sparks", () => {
  const { ctx, calls } = createCanvasSpy();
  drawEngineerAvatarSprite(ctx, 2, 3, 24, 2.4, {
    fillColor: "#fbbf24",
    strokeColor: "#e2e8f0",
    isBot: true,
    robotProfile: { accent: "#fbbf24", panel: "#78350f", tool: "drill" },
    animState: "idle"
  });
  assert.equal(calls.filter(call => call === "rotate").length, 0);
});
