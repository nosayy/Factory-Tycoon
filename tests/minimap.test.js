import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState } from "../Core/state.js";
import { revealExploredTiles, isTileUnlocked } from "../Core/simulation.js";
import { isMinimapTileVisible, mapGeometry } from "../Ui/minimap.js";

test("minimap reveals only explored tiles inside unlocked sectors", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = false;
  const start = state.zones[0];
  start.unlocked = true;
  // The field-based starter landmass is the source of truth, not the
  // rectangular minimap bounds that overlap neighboring biome fields.
  const x = 12;
  const y = 12;

  assert.equal(isMinimapTileVisible(state, x, y), false);
  assert.ok(revealExploredTiles(state, x + 0.5, y + 0.5, 2) > 0);
  assert.equal(isMinimapTileVisible(state, x, y), true, `Minimap tile hidden after reveal; explored=${state.exploredTiles?.includes(y * state.mapSize + x)}; unlocked=${isTileUnlocked(state, x, y)}; exploredTiles=${JSON.stringify(state.exploredTiles)}`);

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
  const fractional = mapGeometry(canvas, 80, { x: 40.25, y: 38.75 }, 20);
  assert.equal(fractional.startX, 30.25);
  assert.equal(fractional.startY, 28.75);
});

test("zoomed minimap viewport remains inside world bounds", () => { const g = mapGeometry({ width: 340, height: 340 }, 80, { x: 0, y: 80 }, 16); assert.equal(g.startX, 0); assert.equal(g.startY, 64); assert.ok(g.startX + g.visibleSize <= 80); assert.ok(g.startY + g.visibleSize <= 80); });
