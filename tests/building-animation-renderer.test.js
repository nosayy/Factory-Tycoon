import test from "node:test";
import assert from "node:assert/strict";
import {
  getBuildingAnimationProfile,
  drawBuildingAmbientAnimation,
  drawSpecialStructureAmbientAnimation
} from "../Render/building-animation-renderer.js";

function createCanvasSpy() {
  const calls = [];
  const ctx = new Proxy({
    globalAlpha: 1,
    lineWidth: 1,
    fillStyle: "#fff",
    strokeStyle: "#fff",
    setLineDash(value) { calls.push(["setLineDash", value]); },
    save() { calls.push(["save"]); },
    restore() { calls.push(["restore"]); }
  }, {
    get(target, key) {
      if (key in target) return target[key];
      if (typeof key === "string") return (...args) => calls.push([key, ...args]);
      return undefined;
    },
    set(target, key, value) { target[key] = value; return true; }
  });
  return { ctx, calls };
}

test("every non-production atlas building has a dedicated ambient animation profile", () => {
  assert.deepEqual(
    ["habitat_dome", "greenhouse", "storage", "recreation_hub", "clinic", "logistics_office", "splitter", "merger"].map(getBuildingAnimationProfile),
    ["habitat", "greenhouse", "storage", "recreation", "clinic", "beacon", "routing", "routing"]
  );
  for (const type of ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor", "unknown"]) {
    assert.equal(getBuildingAnimationProfile(type), null, type + " uses its own renderer or has no animation profile");
  }
});

test("building ambient animation draws time-dependent canvas details and restores context", () => {
  for (const type of ["habitat_dome", "greenhouse", "storage", "recreation_hub", "clinic", "logistics_office", "splitter", "merger"]) {
    const { ctx, calls } = createCanvasSpy();
    assert.equal(drawBuildingAmbientAnimation(ctx, type, 20, 30, 24, 48, 48, 2.5, 3), true, type);
    assert.equal(calls[0][0], "save", type);
    assert.equal(calls.at(-1)[0], "restore", type);
    assert.ok(calls.some(([name]) => ["arc", "ellipse", "fillRect", "stroke", "fill"].includes(name)), type);
  }
});

test("special facility animation profiles cover HUB, furnace, expedition, market and launch module", () => {
  for (const kind of ["hub", "furnace", "expedition", "market", "launch"]) {
    const { ctx, calls } = createCanvasSpy();
    const rect = { x: 2, y: 3, w: 3, h: 2 };
    assert.equal(drawSpecialStructureAmbientAnimation(ctx, kind, rect, 24, 4.2, { completed: true, mission: { status: "active" }, stage: 3 }), true, kind);
    assert.equal(calls[0][0], "save", kind);
    assert.equal(calls.at(-1)[0], "restore", kind);
    assert.ok(calls.length > 3, kind);
  }
  assert.equal(drawSpecialStructureAmbientAnimation(ctxNull(), "hub", null, 24, 0), false);
});

function ctxNull() {
  return {};
}


test("launch module animation changes with each of its five construction stages", () => {
  const rect = { x: 2, y: 3, w: 3, h: 2 };
  const signatures = [];
  for (let stage = 0; stage <= 4; stage += 1) {
    const { ctx, calls } = createCanvasSpy();
    assert.equal(drawSpecialStructureAmbientAnimation(ctx, "launch", rect, 24, 4.2, { stage, completed: stage === 4 }), true);
    signatures.push(calls.map(([name, ...args]) => [name, ...args]).flat().join("|"));
    assert.equal(calls[0][0], "save");
    assert.equal(calls.at(-1)[0], "restore");
  }
  assert.equal(new Set(signatures).size, 5, "each construction stage has a distinct animation");
});
