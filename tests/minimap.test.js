import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState } from "../Core/state.js";
import { revealExploredTiles } from "../Core/simulation.js";
import { isMinimapTileVisible, mapGeometry } from "../Ui/minimap.js";

test("minimap reveals only explored tiles inside unlocked sectors", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = false;
  const start = state.zones[0];
  start.unlocked = true;
  const x = Math.floor((start.x1 + start.x2) / 2);
  const y = Math.floor((start.y1 + start.y2) / 2);

  assert.equal(isMinimapTileVisible(state, x, y), false);
  assert.ok(revealExploredTiles(state, x + 0.5, y + 0.5, 2) > 0);
  assert.equal(isMinimapTileVisible(state, x, y), true);

  const locked = state.zones.find((zone) => !zone.unlocked);
  if (locked) {
    const lockedX = Math.floor((locked.x1 + locked.x2) / 2);
    const lockedY = Math.floor((locked.y1 + locked.y2) / 2);
    assert.equal(isMinimapTileVisible(state, lockedX, lockedY), false);
  }
});

test("minimap does not reveal unexplored deposits or ruins", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;
  const deposit = state.deposits[0];
  if (deposit) {
    assert.equal(isMinimapTileVisible(state, deposit.x, deposit.y), false);
    revealExploredTiles(state, deposit.x + 0.5, deposit.y + 0.5, 1);
    assert.equal(isMinimapTileVisible(state, deposit.x, deposit.y), true);
  }
});

test("compact minimap zooms into the player area instead of compressing the whole map", () => {
  const canvas = { width: 340, height: 340 };
  const geometry = mapGeometry(canvas, 80, { x: 40, y: 40 }, 18);
  assert.equal(geometry.visibleSize, 18);
  assert.ok(geometry.startX > 0 && geometry.startY > 0);
  assert.ok(geometry.cell > 17);
  const full = mapGeometry(canvas, 80);
  assert.equal(full.startX, 0);
  assert.equal(full.visibleSize, 80);
  assert.ok(full.cell < geometry.cell);
});
