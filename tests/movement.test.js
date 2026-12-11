import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { updateSimulation, triggerPlayerAction, isPlayerPositionBlocked, isPlayerPathAllowed } = await import("../Core/simulation.js");

test("player cannot move through a placed building", () => {
  const state = createInitialState();
  state.player.x = 11.5;
  state.player.y = 12.5;
  state.input.joyX = 1;
  state.input.joyY = 0;
  state.placedBuildings = [{ id: "wall", type: "storage", x: 12, y: 12 }];

  updateSimulation(state, 0.2);

  assert.equal(state.player.x, 11.5);
  assert.equal(state.player.y, 12.5);
  assert.equal(isPlayerPositionBlocked(state, 12.1, 12.5), true);
});

test("player cannot walk through an ore deposit", () => {
  const state = createInitialState();
  state.deposits = [{ id: "ore-wall", item: "iron_ore", x: 8, y: 10, richness: 2 }];
  assert.equal(isPlayerPositionBlocked(state, 8.5, 10.5), true);
  assert.equal(isPlayerPositionBlocked(state, 7.5, 10.5), false);

  state.player.x = 7.5;
  state.player.y = 10.5;
  state.input.joyX = 1;
  state.input.joyY = 0;
  updateSimulation(state, 0.2);
  assert.ok(state.player.x < 8, "movement must stop before entering the ore deposit");
});

test("tap-to-move routes around ore deposits instead of crossing them", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.player.x = 7.5;
  state.player.y = 10.5;
  state.deposits = [{ id: "ore-wall", item: "iron_ore", x: 8, y: 10, richness: 2 }];

  assert.equal(setPlayerMoveTarget(state, 10, 10), true);
  assert.ok(state.playerPath.length > 3);
  assert.equal(state.playerPath.some((point) => isPlayerPositionBlocked(state, point.x, point.y)), false);
});

test("starter copper deposit leaves a traversable corridor beside the market", () => {
  const state = createInitialState();
  // The only narrow passage is between the buyback pavilion and the early copper vein.
  assert.equal(isPlayerPositionBlocked(state, 15.5, 12.9), false);
  assert.equal(isPlayerPositionBlocked(state, 15.5, 13.5), true);
  assert.equal(state.deposits.find((deposit) => deposit.id === "dep_cu_early").collisionRadius, 0.24);
});

test("player cannot walk through an archaeological ruin", () => {
  const state = createInitialState();
  state.ruins = [{ id: "ruin-wall", x: 8, y: 10, discovered: false }];
  assert.equal(isPlayerPositionBlocked(state, 8.5, 10.5), true);
  assert.equal(isPlayerPositionBlocked(state, 7.5, 10.5), false);

  state.player.x = 7.5;
  state.player.y = 10.5;
  state.input.joyX = 1;
  state.input.joyY = 0;
  updateSimulation(state, 0.2);
  assert.ok(state.player.x < 8, "movement must stop before entering the ruin");
});

test("tap-to-move routes around archaeological ruins", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.player.x = 7.5;
  state.player.y = 10.5;
  // Isolate this pathfinding case: starter ore deposits are separate obstacles.
  state.deposits = [];
  state.ruins = [{ id: "ruin-wall", x: 8, y: 10, discovered: false }];

  assert.equal(setPlayerMoveTarget(state, 10, 10), true);
  assert.ok(state.playerPath.length > 3);
  assert.equal(state.playerPath.some((point) => isPlayerPositionBlocked(state, point.x, point.y)), false);
});

test("player can slide along the side of a building", () => {
  const state = createInitialState();
  state.player.x = 11.5;
  state.player.y = 12.5;
  state.input.joyX = 1;
  state.input.joyY = 1;
  state.placedBuildings = [{ id: "wall", type: "storage", x: 12, y: 12 }];

  updateSimulation(state, 0.2);

  assert.equal(state.player.x, 11.5);
  assert.ok(state.player.y > 12.5);
  assert.equal(isPlayerPositionBlocked(state, 11.5, state.player.y), false);
});

test("collision uses the configured building footprint", () => {
  const state = createInitialState();
  state.placedBuildings = [{ id: "large", type: "legacy_test_building", x: 5, y: 5, w: 2, h: 2 }];
  assert.equal(isPlayerPositionBlocked(state, 6.5, 6.5), true);
  assert.equal(isPlayerPositionBlocked(state, 4.5, 5.5), false);
});


test("movement path detects a building even when the destination is beyond it", () => {
  const state = createInitialState();
  state.placedBuildings = [{ id: "wall", type: "storage", x: 12, y: 10 }];
  assert.equal(isPlayerPositionBlocked(state, 13.5, 10.5), false);
  assert.equal(isPlayerPathAllowed(state, 11.5, 10.5, 13.5, 10.5), false);
});


test("tap-to-move finds a path around a blocking building", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.player.x = 11.5;
  state.player.y = 12.5;
  state.placedBuildings = [{ id: "wall", type: "storage", x: 12, y: 12 }];
  assert.equal(setPlayerMoveTarget(state, 16, 12), true);
  assert.ok(state.playerPath.length > 2);
  assert.equal(state.playerMoveTarget.x, 16);
  assert.equal(state.playerPath.some((point) => isPlayerPositionBlocked(state, point.x, point.y)), false);
});

test("manual joystick input cancels tap-to-move and moves on the requested axis", () => {
  const state = createInitialState();
  state.player.x = 11.5;
  state.player.y = 12.5;
  state.playerPath = [{ x: 15.5, y: 12.5 }];
  state.playerMoveTarget = { x: 15, y: 12 };
  state.input.joyX = 1;
  state.input.joyY = 0;
  updateSimulation(state, 0.05);
  assert.ok(state.player.x > 11.5);
  assert.equal(state.player.y, 12.5);
  assert.deepEqual(state.playerPath, []);
  assert.equal(state.playerMoveTarget, null);
});

test("tap-to-move rejects locked or blocked destinations", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  assert.equal(setPlayerMoveTarget(state, 70, 10), false);
  state.placedBuildings = [{ id: "wall", type: "storage", x: 12, y: 12 }];
  assert.equal(setPlayerMoveTarget(state, 12, 12), false);
});


test("tap-to-move reaches the requested tile and stops without circling", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.player.x = 11.5;
  state.player.y = 12.5;
  assert.equal(setPlayerMoveTarget(state, 16, 12), true);
  for (let i = 0; i < 120; i++) updateSimulation(state, 0.05);
  assert.ok(Math.abs(state.player.x - 16.5) < 0.1);
  assert.ok(Math.abs(state.player.y - 12.5) < 0.1);
  assert.equal(state.playerPath.length, 0);
  assert.equal(state.playerMoveTarget, null);
});


test("player collision includes the HUB and fixed campaign structures", () => {
  const state = createInitialState();
  assert.equal(isPlayerPositionBlocked(state, 10.5, 8.5), true);
  // Furnace shell starts above the ground anchor; test its visible solid center, not the empty top margin.
  assert.equal(isPlayerPositionBlocked(state, 15, 9.18), true);
  // The market roof/pavilion body is centered above its ground anchor; avoid its empty footprint margin.
  assert.equal(isPlayerPositionBlocked(state, 15, 12.18), true);
  assert.equal(isPlayerPositionBlocked(state, 11.5, 12.5), false);
});


test("player can escape a fixed structure occupied in an older save", () => {
  const state = createInitialState();
  state.player.x = 10.5;
  state.player.y = 8.5;
  state.input.joyX = 0;
  state.input.joyY = -1;
  updateSimulation(state, 0.2);
  assert.ok(state.player.y < 8.5);
  assert.equal(isPlayerPositionBlocked(state, state.player.x, state.player.y), false);
});

test("tap-to-move can route out of a fixed structure in an older save", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.player.x = 10.5;
  state.player.y = 8.5;
  assert.equal(setPlayerMoveTarget(state, 10, 7), true);
  assert.ok(state.playerPath.length > 0);
});


test("short mining taps accumulate progress while the player stays at the deposit", () => {
  const state = createInitialState();
  state.player.x = 8.5;
  state.player.y = 10.5;
  triggerPlayerAction(state, 1);
  const firstTapProgress = state.player.mineProgress;
  assert.ok(firstTapProgress > 0);
  updateSimulation(state, 0.05);
  assert.equal(state.player.mineProgress, firstTapProgress);
  assert.equal(state.player.animState, "idle");
  triggerPlayerAction(state, 1);
  assert.ok(state.player.mineProgress > firstTapProgress);
});


test("tapping a distant structure finds a nearby walkable interaction tile", async () => {
  const { setPlayerMoveTargetNearRect } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.player.x = 7.5;
  state.player.y = 12.5;
  assert.equal(setPlayerMoveTargetNearRect(state, state.expeditionPad), true);
  assert.ok(state.playerPath.length > 0);
  const target = state.playerMoveTarget;
  assert.equal(isPlayerPositionBlocked(state, target.x + 0.5, target.y + 0.5), false);
  const nearest = Math.min(
    Math.abs(target.x - (state.expeditionPad.x - 1)),
    Math.abs(target.x - (state.expeditionPad.x + state.expeditionPad.w)),
    Math.abs(target.y - (state.expeditionPad.y - 1)),
    Math.abs(target.y - (state.expeditionPad.y + state.expeditionPad.h))
  );
  assert.equal(nearest, 0);
});


test("player facing follows left, right, up, down and diagonal movement input", () => {
  const cases = [
    { x: -1, y: 0, expectedX: -1, expectedY: 0 },
    { x: 1, y: 0, expectedX: 1, expectedY: 0 },
    { x: 0, y: -1, expectedX: 0, expectedY: -1 },
    { x: 0, y: 1, expectedX: 0, expectedY: 1 },
    { x: -1, y: -1, expectedX: -Math.SQRT1_2, expectedY: -Math.SQRT1_2 }
  ];

  for (const movement of cases) {
    const state = createInitialState();
    state.player.x = 11.5;
    state.player.y = 12.5;
    state.input.joyX = movement.x;
    state.input.joyY = movement.y;
    updateSimulation(state, 0.02);
    assert.ok(Math.abs(state.player.dirX - movement.expectedX) < 0.001);
    assert.ok(Math.abs(state.player.dirY - movement.expectedY) < 0.001);
    assert.equal(state.player.animState, "walk");
  }
});


test("player collides with the nuclear reactor foundation but can pass beside it", () => {
  const state = createInitialState();
  state.placedBuildings = [{ id: "reactor", type: "nuclear_reactor", x: 12, y: 6, w: 1, h: 1 }];
  assert.equal(isPlayerPositionBlocked(state, 12.5, 6.5), true);
  assert.equal(isPlayerPositionBlocked(state, 11.6, 6.5), false);
});

test("tap-to-move routes around a nuclear reactor", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.player.x = 11.5;
  state.player.y = 6.5;
  state.placedBuildings = [{ id: "reactor", type: "nuclear_reactor", x: 12, y: 6, w: 1, h: 1 }];
  assert.equal(setPlayerMoveTarget(state, 14, 6), true);
  assert.ok(state.playerPath.length > 2);
  assert.equal(state.playerPath.some((point) => isPlayerPositionBlocked(state, point.x, point.y)), false);
});


test("player collision respects the habitat greenhouse and storage silhouettes", () => {
  for (const type of ["habitat_dome", "greenhouse", "storage"]) {
    const state = createInitialState();
    state.placedBuildings = [{ id: type, type, x: 22, y: 22, w: 1, h: 1 }];
    assert.equal(isPlayerPositionBlocked(state, 22.5, 22.5), true, type);
    assert.equal(isPlayerPositionBlocked(state, 21.6, 22.5), false, type);
  }
});


test("player collision respects recreation hub, clinic and logistics office bodies", () => {
  for (const type of ["recreation_hub", "clinic", "logistics_office"]) {
    const state = createInitialState();
    state.placedBuildings = [{ id: type, type, x: 22, y: 22, w: 1, h: 1 }];
    assert.equal(isPlayerPositionBlocked(state, 22.5, 22.5), true, type);
    assert.equal(isPlayerPositionBlocked(state, 21.6, 22.5), false, type);
  }
});


test("player collision respects splitter and merger isometric bodies", () => {
  for (const type of ["splitter", "merger"]) {
    const state = createInitialState();
    state.placedBuildings = [{ id: type, type, x: 22, y: 22, w: 1, h: 1 }];
    assert.equal(isPlayerPositionBlocked(state, 22.5, 22.5), true, type);
    assert.equal(isPlayerPositionBlocked(state, 21.6, 22.5), false, type);
  }
});

test("invalid delta-time values cannot poison player coordinates", () => {
  for (const dt of [undefined, NaN, Infinity, -Infinity, -1]) {
    const state = createInitialState();
    updateSimulation(state, dt);
    assert.ok(Number.isFinite(state.player.x), "player.x after dt=" + dt);
    assert.ok(Number.isFinite(state.player.y), "player.y after dt=" + dt);
    assert.ok(Number.isFinite(state.environment.elapsed), "environment elapsed after dt=" + dt);
    assert.ok(Number.isFinite(state.biomeEvents.cooldown), "biome cooldown after dt=" + dt);
  }
});
test("manual mining accumulates across eight short action taps", () => {
  const state = createInitialState();
  state.player.x = 7.5;
  state.player.y = 10.5;
  state.player.inventory = {};
  state.player.carryMax = 10;
  state.deposits = [{ id: "qa-iron", item: "iron_ore", x: 8, y: 10, richness: 10 }];
  for (let tap = 0; tap < 8; tap++) triggerPlayerAction(state, 1);
  assert.equal(state.player.inventory.iron_ore, 1);
  assert.equal(state.player.mineProgress, 0);
});

test("all important Map 1 deposits and ruins have a reachable interaction tile", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.zones.forEach((zone) => { zone.unlocked = true; });

  const targets = [
    ...(state.deposits || []).map((item) => ({ ...item, kind: "ložisko" })),
    ...(state.ruins || []).map((item) => ({ ...item, kind: "ruina" }))
  ];
  const unreachable = [];

  for (const target of targets) {
    let reachable = false;
    for (let radius = 1; radius <= 3 && !reachable; radius++) {
      const candidates = [];
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          candidates.push({ x: target.x + dx, y: target.y + dy });
        }
      }
      candidates.sort((a, b) =>
        Math.hypot(a.x + 0.5 - state.player.x, a.y + 0.5 - state.player.y) -
        Math.hypot(b.x + 0.5 - state.player.x, b.y + 0.5 - state.player.y)
      );
      for (const candidate of candidates) {
        if (setPlayerMoveTarget(state, candidate.x, candidate.y)) {
          reachable = true;
          break;
        }
      }
    }
    if (!reachable) unreachable.push(`${target.kind} ${target.id || target.name || "?"} @ ${target.x},${target.y}`);
  }

  assert.deepEqual(unreachable, [], "Nedostupné miesta na mape: " + unreachable.join("; "));
});

test("all four outer map corners are reachable after their sectors are unlocked", async () => {
  const { setPlayerMoveTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.zones.forEach((zone) => { zone.unlocked = true; });
  const corners = [[0, 0], [79, 0], [0, 79], [79, 79]];
  const unreachable = corners.filter(([x, y]) => !setPlayerMoveTarget(state, x, y));
  assert.deepEqual(unreachable, []);
});
