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
  assert.deepEqual(getPlayerSpriteFrame("SE", "walk", 11), { x: 3840, y: 256, width: 256, height: 256 });
  assert.deepEqual(getPlayerSpriteFrame("NW", "run", 9), { x: 1792, y: 512, width: 256, height: 256 });
  assert.deepEqual(getPlayerSpriteFrame("E", "walk", 12), { x: 3072, y: 256, width: 256, height: 256 });
});

test("player renderer keeps a visible astronaut fallback while the sprite atlas is unavailable", () => {
  const { ctx, calls } = createCanvasSpy();
  assert.doesNotThrow(() => drawEngineerAvatarSprite(ctx, 2, 3, 16, 1.25, {
    dirX: 1, dirY: 0, animState: "walk"
  }));
  assert.ok(calls.includes("roundRect"), "the fallback draws the astronaut suit");
  assert.ok(calls.includes("arc"), "the fallback draws the helmet and visor");
});

test("human colonists show faces and workwear while performing tasks", () => {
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
    assert.ok(calls.includes("arc"), `${tool} should draw a human face`);
    assert.ok(calls.includes("roundRect"), `${tool} should draw a work suit`);
    assert.ok(calls.includes("quadraticCurveTo"), `${tool} should draw a human expression`);
  }
});

test("idle colonists retain human faces and workwear", () => {
  const { ctx, calls } = createCanvasSpy();
  drawEngineerAvatarSprite(ctx, 2, 3, 24, 1.5, { fillColor: "#86efac", strokeColor: "#e2e8f0", isBot: true, animState: "idle", label: "MIRA" });
  assert.ok(calls.includes("quadraticCurveTo"));
  assert.ok(calls.includes("roundRect"));
  assert.equal(calls.includes("rotate"), false);
});

test("idle human colonists do not animate work tools or sparks", () => {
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
