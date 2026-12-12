import test from "node:test";
import assert from "node:assert/strict";
import { drawEngineerAvatarSprite } from "../Render/character-renderer.js";
import { getPlayerSpriteDirection, getPlayerSpriteFrame } from "../Render/character-sprite-renderer.js";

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

test("player sprite directions map all eight screen headings to authored rows", () => {
  const headings = [
    [0, "E"], [Math.PI / 4, "SE"], [Math.PI / 2, "S"], [Math.PI * 3 / 4, "SW"],
    [Math.PI, "W"], [-Math.PI * 3 / 4, "NW"], [-Math.PI / 2, "N"], [-Math.PI / 4, "NE"]
  ];
  for (const [angle, expected] of headings) assert.equal(getPlayerSpriteDirection(angle), expected);
});

test("player sprite frame selection respects direction rows and animation lengths", () => {
  assert.deepEqual(getPlayerSpriteFrame("S", "idle"), { x: 0, y: 0, width: 256, height: 256 });
  assert.deepEqual(getPlayerSpriteFrame("SE", "walk", 11), { x: 2816, y: 1792, width: 256, height: 256 });
  assert.deepEqual(getPlayerSpriteFrame("NW", "run", 9), { x: 256, y: 768, width: 256, height: 256 });
  assert.deepEqual(getPlayerSpriteFrame("E", "walk", 12), { x: 0, y: 1536, width: 256, height: 256 });
});

test("player renderer uses the sprite path without procedural limb drawing", () => {
  const { ctx, calls } = createCanvasSpy();
  assert.doesNotThrow(() => drawEngineerAvatarSprite(ctx, 2, 3, 16, 1.25, {
    dirX: 1, dirY: 0, animState: "walk"
  }));
  assert.equal(calls.includes("roundRect"), false);
  assert.equal(calls.includes("arc"), false);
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
