import test from "node:test";
import assert from "node:assert/strict";
import { getBuildingRenderRotation } from "../Render/machine-profiles.js";
import { getBuildingAtlasSpriteTransform, getBuildingSpriteIndex } from "../Render/visual-profiles.js";

test("building render rotation covers cardinal directions", () => {
  assert.equal(getBuildingRenderRotation({ dx: 1, dy: 0 }), 0);
  assert.equal(getBuildingRenderRotation({ dx: -1, dy: 0 }), Math.PI);
  assert.equal(getBuildingRenderRotation({ dx: 0, dy: 1 }), Math.PI / 2);
  assert.equal(getBuildingRenderRotation({ dx: 0, dy: -1 }), -Math.PI / 2);
});

test("building atlas transform keeps footprint centered and scaled", () => {
  const transform = getBuildingAtlasSpriteTransform(16, { w: 2, h: 3 }, { w: 2, h: 3 }, { dx: 0, dy: 1 });
  assert.equal(transform.angle, Math.PI / 2);
  assert.equal(transform.centerX, 16);
  assert.equal(transform.centerY, 24);
  assert.ok(Math.abs(transform.width - 30.72) < 1e-9);
  assert.ok(Math.abs(transform.height - 46.08) < 1e-9);
});

test("conveyor elbow enters from the actual upstream side in all four output directions", async () => {
  const { getBeltTurnProfile, getBeltItemVisualPosition } = await import("../Render/visual-profiles.js");
  const cases = [
    { source: { x: 0, y: 1, dir: { dx: 1, dy: 0 } }, belt: { x: 1, y: 1, dir: { dx: 0, dy: -1 } }, expected: { x: 1, y: 0 } },
    { source: { x: 0, y: 0, dir: { dx: 1, dy: 0 } }, belt: { x: 1, y: 0, dir: { dx: 0, dy: 1 } }, expected: { x: 1, y: 0 } },
    { source: { x: 1, y: 0, dir: { dx: 0, dy: 1 } }, belt: { x: 1, y: 1, dir: { dx: -1, dy: 0 } }, expected: { x: 0, y: 1 } },
    { source: { x: 0, y: 0, dir: { dx: 0, dy: 1 } }, belt: { x: 0, y: 1, dir: { dx: 1, dy: 0 } }, expected: { x: 0, y: 1 } }
  ];
  for (const { source, belt } of cases) {
    const placed = [{ ...source, type: "belt" }, { ...belt, type: "belt" }];
    const turn = getBeltTurnProfile(placed[1], placed);
    for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
      const point = getBeltItemVisualPosition(placed[1], { id: "iron_ore", progress }, 100, placed);
      const centerX = (belt.x + 0.5) * 100;
      const centerY = (belt.y + 0.5) * 100;
      const expectedX = centerX + (progress < 0.5
        ? turn.entry.dx * (0.5 - progress)
        : turn.outgoing.dx * (progress - 0.5)) * 100;
      const expectedY = centerY + (progress < 0.5
        ? turn.entry.dy * (0.5 - progress)
        : turn.outgoing.dy * (progress - 0.5)) * 100;
      assert.ok(Math.hypot(point.x - expectedX, point.y - expectedY) < 1e-6,
        "cargo must follow two straight legs meeting at a sharp 90-degree corner");
    }
  }
  for (const { source, belt } of cases) {
    const placed = [{ ...source, type: "belt" }, { ...belt, type: "belt" }];
    const turn = getBeltTurnProfile(placed[1], placed);
    assert.ok(turn, "perpendicular upstream belt should form an elbow");
    assert.deepEqual(turn.entry, { dx: source.x - belt.x, dy: source.y - belt.y });
    assert.deepEqual(turn.outgoing, belt.dir);
    const atEntry = getBeltItemVisualPosition(placed[1], { id: "iron_ore", progress: 0 }, 100, placed);
    const atExit = getBeltItemVisualPosition(placed[1], { id: "iron_ore", progress: 1 }, 100, placed);
    const center = { x: (belt.x + 0.5) * 100, y: (belt.y + 0.5) * 100 };
    const entryVector = { x: atEntry.x - center.x, y: atEntry.y - center.y };
    const sourceVector = { x: source.x - belt.x, y: source.y - belt.y };
    assert.ok(entryVector.x * sourceVector.x + entryVector.y * sourceVector.y > 0,
      "item must enter from the same side as the upstream belt");
    assert.ok(Math.hypot(atExit.x - (belt.x + 0.5 + belt.dir.dx * 0.5) * 100,
      atExit.y - (belt.y + 0.5 + belt.dir.dy * 0.5) * 100) < 1e-6,
      "item must leave along the belt's output direction");
  }
});


test("all conveyor junctions and colony headquarters resolve to their dedicated sprite slots", () => {
  assert.equal(getBuildingSpriteIndex("splitter"), 13);
  assert.equal(getBuildingSpriteIndex("merger"), 14);
  assert.equal(getBuildingSpriteIndex("hub"), 0);
});
