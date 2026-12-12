import test from "node:test";
import assert from "node:assert/strict";
import { drawColonists, drawPlayerPath, drawPlayerAvatars, getActorLabelVisibility } from "../Render/actor-renderer.js";
import { drawHumanColonist } from "../Render/character-renderer.js";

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

test("actor renderer safely handles empty colony and player path", () => {
  const { ctx, calls } = createCanvasSpy();
  assert.doesNotThrow(() => drawColonists(ctx, { colony: { colonists: [] } }, 16, 1, 0, 10, 0, 10));
  assert.doesNotThrow(() => drawPlayerPath(ctx, { playerPath: [], player: { x: 1, y: 1 } }, 16));
  assert.equal(calls.length, 0);
});

test("actor renderer keeps the local player visible while the astronaut atlas is unavailable", () => {
  const { ctx, calls } = createCanvasSpy();
  drawPlayerAvatars(ctx, {
    remotePlayer: null,
    player: { x: 2, y: 3, dirX: 1, dirY: 0, animState: "idle" }
  }, 16, 1.5);
  assert.ok(calls.includes("roundRect"), "the visible vector fallback draws the astronaut body");
  assert.ok(calls.includes("arc"), "the visible vector fallback draws the helmet and shadow");
});

test("actor labels scale with zoom to avoid crowding at overview distance", () => {
  assert.deepEqual(getActorLabelVisibility(16), { name: false, status: false });
  assert.deepEqual(getActorLabelVisibility(24), { name: true, status: false });
  assert.deepEqual(getActorLabelVisibility(32), { name: true, status: true });
  assert.deepEqual(getActorLabelVisibility(Number.NaN), { name: false, status: false });
});


test("human colonist professions render distinct animated hand tools", () => {
  const renderTool = (tool, time = 1.25) => {
    const { ctx, calls } = createCanvasSpy();
    drawHumanColonist(ctx, 3, 4, 32, time, {
      animState: "work",
      workProfile: { color: "#67e8f9", panel: "#164e63", tool },
      label: "COLONIST",
      statusLabel: "WORKING"
    });
    return calls;
  };
  const drill = renderTool("drill");
  const wrench = renderTool("wrench");
  const scanner = renderTool("scanner");
  const medical = renderTool("medical");
  assert.ok(drill.includes("rotate"));
  assert.ok(wrench.includes("arc"));
  assert.ok(scanner.includes("arc"));
  assert.ok(medical.includes("fillRect"));
  assert.notDeepEqual(drill, wrench);
  assert.notDeepEqual(scanner, medical);
});

test("human colonist work animation is deterministic for the same simulation time", () => {
  const render = () => {
    const { ctx, calls } = createCanvasSpy();
    drawHumanColonist(ctx, 2, 2, 28, 3.5, {
      animState: "work",
      workProfile: { color: "#fbbf24", tool: "welder" }
    });
    return calls;
  };
  assert.deepEqual(render(), render());
});
