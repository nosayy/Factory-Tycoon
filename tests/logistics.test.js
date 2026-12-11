import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { BUILDINGS } = await import("../Data/buildings.js");
const { updateBelts, deliverItemToTarget, acceptsItemAtTile, getBuildingOutputPort } = await import("../Core/logistics.js");

function stateWithTwoBelts(downstreamFirst = false) {
  const state = createInitialState();
  const upstream = {
    id: "upstream", type: "belt", x: 0, y: 0,
    dir: { dx: 1, dy: 0 }, items: [{ id: "iron_ore", progress: 0.99 }]
  };
  const downstream = {
    id: "downstream", type: "belt", x: 1, y: 0,
    dir: { dx: 1, dy: 0 }, items: []
  };
  state.placedBuildings = downstreamFirst ? [downstream, upstream] : [upstream, downstream];
  return { state, upstream, downstream };
}


test("belts can feed any tile along a rotated multi-tile storage footprint", () => {
  const state = createInitialState();
  const storage = {
    id: "wide-storage", type: "storage", x: 10, y: 10,
    w: 3, h: 2, storage: {}
  };
  state.placedBuildings = [storage];

  assert.equal(acceptsItemAtTile(state, "iron_ore", 12, 11, 11, 11), true);
  assert.equal(deliverItemToTarget(state, "iron_ore", 12, 11, 11, 11), true);
  assert.equal(storage.storage.iron_ore, 1);
});

test("belts can feed a machine through a non-anchor footprint tile", () => {
  const state = createInitialState();
  const smelter = {
    id: "wide-smelter", type: "smelter", x: 20, y: 20,
    w: 3, h: 2, inputs: {}
  };
  state.placedBuildings = [smelter];

  assert.equal(acceptsItemAtTile(state, "iron_ore", 22, 21, 22, 22), true);
  assert.equal(deliverItemToTarget(state, "iron_ore", 22, 21, 22, 22), true);
  assert.equal(smelter.inputs.iron_ore, 1);
});

test("belt item transfer is independent of placedBuildings order", () => {
  for (const downstreamFirst of [false, true]) {
    const { state, upstream, downstream } = stateWithTwoBelts(downstreamFirst);
    updateBelts(state, 0.1);
    assert.equal(upstream.items.length, 0);
    assert.equal(downstream.items.length, 1);
    assert.equal(downstream.items[0].id, "iron_ore");
    assert.equal(downstream.items[0].progress, 0);
  }
});

test("belt rejects an item entering from a side other than its configured input", () => {
  const state = createInitialState();
  const upstream = {
    id: "upstream", type: "belt", x: 0, y: 0,
    dir: { dx: 0, dy: 1 }, items: [{ id: "iron_ore", progress: 1 }]
  };
  const downstream = {
    id: "downstream", type: "belt", x: 1, y: 0,
    dir: { dx: 0, dy: 1 }, items: []
  };
  state.placedBuildings = [upstream, downstream];
  updateBelts(state, 0);
  assert.equal(upstream.items.length, 1);
  assert.equal(upstream.items[0].progress, 1);
  assert.equal(downstream.items.length, 0);
  assert.equal(deliverItemToTarget(state, "iron_ore", 1, 0, 0, 0), false);
  assert.equal(acceptsItemAtTile(state, "iron_ore", 1, 0, 0, 0), false);
});

test("belt accepts an item from the side opposite its travel direction", () => {
  const state = createInitialState();
  const target = {
    id: "target", type: "belt", x: 1, y: 0,
    dir: { dx: 1, dy: 0 }, items: []
  };
  state.placedBuildings = [target];
  assert.equal(deliverItemToTarget(state, "copper_ore", 1, 0, 0, 0), true);
  assert.equal(target.items.length, 1);
  assert.equal(target.items[0].id, "copper_ore");
});


test("splitter alternates over physically valid belt and storage footprints", () => {
  const state = createInitialState();
  const splitter = {
    id: "splitter", type: "splitter", x: 0, y: 1,
    dir: { dx: 1, dy: 0 }, enabled: true, bufferItem: null, splitToggle: 0
  };
  const forwardBelt = { id: "forward-belt", type: "belt", x: 1, y: 1, dir: { dx: 1, dy: 0 }, items: [] };
  const sideBelt = { id: "side-belt", type: "belt", x: 0, y: 2, dir: { dx: 0, dy: 1 }, items: [] };
  const forward = { id: "forward", type: "storage", x: 2, y: 1, storage: {} };
  const side = { id: "side", type: "storage", x: 0, y: 3, storage: {} };
  state.placedBuildings = [splitter, forwardBelt, sideBelt, forward, side];

  for (let i = 0; i < 4; i++) {
    splitter.bufferItem = "iron_ore";
    updateBelts(state, 1);
    assert.equal(splitter.bufferItem, null);
  }
  updateBelts(state, 1);
  assert.equal(forward.storage.iron_ore, 2);
  assert.equal(side.storage.iron_ore, 2);
});

test("merger pulls from all three correctly oriented input sides", () => {
  const state = createInitialState();
  const merger = {
    id: "merger", type: "merger", x: 1, y: 1,
    dir: { dx: 1, dy: 0 }, enabled: true, bufferItem: null, mergeCursor: 0
  };
  const back = { id: "back", type: "belt", x: 0, y: 1, dir: { dx: 1, dy: 0 }, items: [{ id: "iron_ore", progress: 1 }] };
  const upper = { id: "upper", type: "belt", x: 1, y: 0, dir: { dx: 0, dy: 1 }, items: [{ id: "copper_ore", progress: 1 }] };
  const lower = { id: "lower", type: "belt", x: 1, y: 2, dir: { dx: 0, dy: -1 }, items: [{ id: "silicon_ore", progress: 1 }] };
  const output = { id: "output", type: "storage", x: 2, y: 1, storage: {} };
  state.placedBuildings = [back, upper, lower, merger, output];

  updateBelts(state, 0);
  updateBelts(state, 0);
  updateBelts(state, 0);

  assert.equal(back.items.length, 0);
  assert.equal(upper.items.length, 0);
  assert.equal(lower.items.length, 0);
  assert.equal(output.storage.iron_ore, 1);
  assert.equal(output.storage.copper_ore, 1);
  assert.equal(output.storage.silicon_ore, 1);
});


test("loaded belt line preserves every item through to storage", () => {
  const state = createInitialState();
  const belts = Array.from({ length: 6 }, (_, index) => ({
    id: `belt-${index}`,
    type: "belt",
    x: index,
    y: 0,
    dir: { dx: 1, dy: 0 },
    items: index === 0
      ? [
          { id: "iron_ore", progress: 1 },
          { id: "iron_ore", progress: 0.66 },
          { id: "iron_ore", progress: 0.32 }
        ]
      : []
  }));
  const storage = {
    id: "sink",
    type: "storage",
    x: 6,
    y: 0,
    dir: { dx: 1, dy: 0 },
    storage: {}
  };
  state.placedBuildings = [...belts, storage];

  for (let tick = 0; tick < 100; tick++) {
    updateBelts(state, 0.1);
  }

  const itemsOnBelts = belts.reduce((sum, belt) => sum + belt.items.length, 0);
  const itemsInStorage = Object.values(storage.storage).reduce((sum, qty) => sum + qty, 0);
  assert.equal(itemsOnBelts + itemsInStorage, 3);
  assert.equal(itemsOnBelts, 0);
  assert.equal(storage.storage.iron_ore, 3);
});

test("full storage applies sustained backpressure without losing queued belt items", () => {
  const state = createInitialState();
  const belt = {
    id: "belt", type: "belt", x: 0, y: 0,
    dir: { dx: 1, dy: 0 },
    items: [
      { id: "iron_ore", progress: 1 },
      { id: "iron_ore", progress: 0.66 },
      { id: "iron_ore", progress: 0.32 }
    ]
  };
  const storage = {
    id: "storage", type: "storage", x: 1, y: 0,
    dir: { dx: 1, dy: 0 }, storage: { copper_ore: 100 }
  };
  state.placedBuildings = [belt, storage];

  for (let tick = 0; tick < 1000; tick++) updateBelts(state, 0.1);
  assert.equal(belt.items.length, 3);
  assert.equal(belt.items[0].id, "iron_ore");
  assert.equal(belt.items[1].id, "iron_ore");
  assert.equal(belt.items[2].id, "iron_ore");
  assert.equal(storage.storage.copper_ore, 100);
  assert.equal(storage.storage.iron_ore || 0, 0);

  storage.storage.copper_ore -= 3;
  for (let tick = 0; tick < 20; tick++) updateBelts(state, 0.1);
  assert.equal(belt.items.length, 0);
  assert.equal(storage.storage.iron_ore, 3);
  assert.equal(storage.storage.copper_ore, 97);
});


test("storage output respects the receiving belt input direction", () => {
  const state = createInitialState();
  const storage = {
    id: "storage", type: "storage", x: 3, y: 2,
    dir: { dx: 1, dy: 0 }, storage: { copper_ore: 1 }
  };
  const wrongBelt = {
    id: "wrong-belt", type: "belt", x: 5, y: 3,
    dir: { dx: 0, dy: 1 }, items: []
  };
  state.placedBuildings = [storage, wrongBelt];

  updateBelts(state, 0);

  assert.equal(storage.storage.copper_ore, 1);
  assert.equal(wrongBelt.items.length, 0);
});


test("splitter only accepts items from its configured rear input", () => {
  const state = createInitialState();
  const splitter = {
    id: "splitter", type: "splitter", x: 2, y: 2,
    dir: { dx: 1, dy: 0 }, enabled: true, bufferItem: null
  };
  state.placedBuildings = [splitter];

  assert.equal(acceptsItemAtTile(state, "iron_ore", 2, 2, 1, 2), true);
  assert.equal(deliverItemToTarget(state, "iron_ore", 2, 2, 1, 2), true);
  assert.equal(splitter.bufferItem, "iron_ore");

  splitter.bufferItem = null;
  assert.equal(acceptsItemAtTile(state, "copper_ore", 2, 2, 2, 1), false);
  assert.equal(deliverItemToTarget(state, "copper_ore", 2, 2, 2, 1), false);
  assert.equal(splitter.bufferItem, null);
});


test("merger accepts only its three configured input sides", () => {
  const state = createInitialState();
  const merger = {
    id: "merger", type: "merger", x: 5, y: 5,
    dir: { dx: 1, dy: 0 }, enabled: true, bufferItem: null
  };
  state.placedBuildings = [merger];

  for (const [sx, sy] of [[4, 5], [5, 4], [5, 6]]) {
    assert.equal(acceptsItemAtTile(state, "iron_ore", 5, 5, sx, sy), true);
    assert.equal(deliverItemToTarget(state, "iron_ore", 5, 5, sx, sy), true);
    assert.equal(merger.bufferItem, "iron_ore");
    merger.bufferItem = null;
  }

  assert.equal(acceptsItemAtTile(state, "copper_ore", 5, 5, 6, 5), false);
  assert.equal(deliverItemToTarget(state, "copper_ore", 5, 5, 6, 5), false);
  assert.equal(merger.bufferItem, null);
});


test("straight belt production line delivers miner output through smelter and assembler to storage", async () => {
  const { updateSimulation } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 20, y: 20, enabled: true },
    { id: "miner", type: "miner", x: 0, y: 5, w: 1, h: 1, enabled: true, dir: { dx: 1, dy: 0 }, timer: 0, bufferOut: 0 },
    ...[1, 2, 5, 6, 7, 10, 11].map((x) => ({
      id: `belt-${x}`, type: "belt", x, y: 5,
      dir: { dx: 1, dy: 0 }, items: []
    })),
    { id: "smelter", type: "smelter", x: 3, y: 4, enabled: true, dir: { dx: 1, dy: 0 }, inputs: {}, outputs: {} },
    { id: "assembler", type: "assembler", x: 8, y: 4, enabled: true, dir: { dx: 1, dy: 0 }, recipeId: "iron_plate", inputs: {}, outputs: {} },
    { id: "storage", type: "storage", x: 12, y: 4, dir: { dx: 1, dy: 0 }, storage: {} }
  ];

  for (let tick = 0; tick < 1800; tick++) updateSimulation(state, 0.1);

  const storage = state.placedBuildings.find((b) => b.id === "storage");
  const miner = state.placedBuildings.find((b) => b.id === "miner");
  const smelter = state.placedBuildings.find((b) => b.id === "smelter");
  const assembler = state.placedBuildings.find((b) => b.id === "assembler");
  assert.ok(storage.storage.iron_plate >= 20, "the complete production chain should deliver finished plates");
  const itemsStillMoving = state.placedBuildings
    .filter((b) => b.type === "belt")
    .reduce((sum, belt) => sum + (belt.items || []).length, 0);
  const accountedFor =
    (miner.bufferOut || 0) +
    itemsStillMoving +
    (smelter.inputs.iron_ore || 0) +
    (smelter.outputs.iron_ingot || 0) +
    (assembler.inputs.iron_ingot || 0) +
    (assembler.outputs.iron_plate || 0) +
    (storage.storage.iron_plate || 0);
  assert.equal(accountedFor, 90, "all 90 mined items must remain accounted for through processing and storage");
});

test("splitter input and outputs rotate correctly in all four cardinal directions", () => {
  const directions = [
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: -1 }
  ];
  for (const dir of directions) {
    const state = createInitialState();
    const splitter = {
      id: "splitter", type: "splitter", x: 5, y: 5, dir,
      enabled: true, bufferItem: null, splitToggle: 0
    };
    const right = { dx: -dir.dy, dy: dir.dx };
    const forwardBelt = { id: "forward-belt", type: "belt", x: 5 + dir.dx, y: 5 + dir.dy, dir, items: [] };
    const sideBelt = { id: "side-belt", type: "belt", x: 5 - dir.dy, y: 5 + dir.dx, dir: right, items: [] };
    const forward = { id: "forward", type: "storage", x: 5 + 2 * dir.dx, y: 5 + 2 * dir.dy, storage: {} };
    const side = { id: "side", type: "storage", x: 5 - 2 * dir.dy, y: 5 + 2 * dir.dx, storage: {} };
    state.placedBuildings = [splitter, forwardBelt, sideBelt, forward, side];

    assert.equal(acceptsItemAtTile(state, "iron_ore", 5, 5, 5 - dir.dx, 5 - dir.dy), true);
    assert.equal(deliverItemToTarget(state, "iron_ore", 5, 5, 5 - dir.dx, 5 - dir.dy), true);
    updateBelts(state, 0);
    assert.equal(splitter.bufferItem, null);
    splitter.bufferItem = "copper_ore";
    updateBelts(state, 1);
    updateBelts(state, 1);
    assert.equal(forward.storage.iron_ore, 1);
    assert.equal(side.storage.copper_ore, 1);
    assert.equal(splitter.bufferItem, null);
  }
});

test("merger pulls from its three valid input sides in all four cardinal directions", () => {
  const directions = [
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: -1 }
  ];
  for (const dir of directions) {
    const state = createInitialState();
    const merger = {
      id: "merger", type: "merger", x: 5, y: 5, dir,
      enabled: true, bufferItem: null, mergeCursor: 0
    };
    const inputOffsets = [
      { dx: -dir.dx, dy: -dir.dy },
      { dx: dir.dy, dy: -dir.dx },
      { dx: -dir.dy, dy: dir.dx }
    ];
    const sources = inputOffsets.map((offset, index) => {
      const x = 5 + offset.dx;
      const y = 5 + offset.dy;
      return {
        id: `input-${index}`, type: "belt", x, y,
        dir: { dx: -offset.dx, dy: -offset.dy },
        items: [{ id: ["iron_ore", "copper_ore", "silicon_ore"][index], progress: 1 }]
      };
    });
    const outputBelt = {
      id: "output-belt", type: "belt",
      x: 5 + dir.dx, y: 5 + dir.dy, dir, items: []
    };
    const output = {
      id: "output", type: "storage",
      x: 5 + 2 * dir.dx, y: 5 + 2 * dir.dy, storage: {}
    };
    state.placedBuildings = [...sources, merger, outputBelt, output];

    for (let tick = 0; tick < 8; tick++) updateBelts(state, 1);
    assert.equal(output.storage.iron_ore, 1);
    assert.equal(output.storage.copper_ore, 1);
    assert.equal(output.storage.silicon_ore, 1);
    assert.ok(sources.every((belt) => belt.items.length === 0));
  }
});


test("splitter feeds two smelters through a merger into an assembler and storage without item loss", async () => {
  const { updateSimulation } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.deposits = [{ x: 3, y: 5, item: "copper_ore", richness: 1 }];
  state.placedBuildings = [
    { id: "generator-a", type: "generator", x: 20, y: 20, enabled: true },
    { id: "generator-b", type: "generator", x: 23, y: 20, enabled: true },
    { id: "miner", type: "miner", x: 3, y: 5, w: 1, h: 1, enabled: true, dir: { dx: 1, dy: 0 }, timer: 0, bufferOut: 0 },
    { id: "miner-belt", type: "belt", x: 4, y: 5, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "splitter", type: "splitter", x: 5, y: 5, dir: { dx: 1, dy: 0 }, enabled: true, bufferItem: null, splitToggle: 0 },
    { id: "feed-a", type: "belt", x: 6, y: 5, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "smelter-a", type: "smelter", x: 7, y: 4, dir: { dx: 0, dy: 1 }, enabled: true, inputs: {}, outputs: {} },
    { id: "output-a", type: "belt", x: 8, y: 6, dir: { dx: 0, dy: 1 }, items: [] },
    { id: "feed-b", type: "belt", x: 5, y: 6, dir: { dx: 0, dy: 1 }, items: [] },
    { id: "smelter-b", type: "smelter", x: 4, y: 7, dir: { dx: 1, dy: 0 }, enabled: true, inputs: {}, outputs: {} },
    { id: "output-b-a", type: "belt", x: 6, y: 8, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "output-b-b", type: "belt", x: 7, y: 8, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "output-b-merger", type: "belt", x: 8, y: 8, dir: { dx: 0, dy: -1 }, items: [] },
    { id: "merger", type: "merger", x: 8, y: 7, dir: { dx: 1, dy: 0 }, enabled: true, bufferItem: null, mergeCursor: 0 },
    { id: "merger-output", type: "belt", x: 9, y: 7, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "assembler", type: "assembler", x: 10, y: 6, dir: { dx: 1, dy: 0 }, enabled: true, recipeId: "wire_coil", inputs: {}, outputs: {} },
    { id: "final-belt-a", type: "belt", x: 12, y: 7, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "final-belt-b", type: "belt", x: 13, y: 7, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "storage", type: "storage", x: 14, y: 6, dir: { dx: 1, dy: 0 }, storage: {} }
  ];

  for (let tick = 0; tick < 1800; tick++) updateSimulation(state, 0.1);

  const get = (id) => state.placedBuildings.find((b) => b.id === id);
  const miner = get("miner");
  const splitter = get("splitter");
  const smelters = [get("smelter-a"), get("smelter-b")];
  const merger = get("merger");
  const assembler = get("assembler");
  const storage = get("storage");
  const belts = state.placedBuildings.filter((b) => b.type === "belt");
  const beltItems = belts.reduce((sum, belt) => sum + (belt.items || []).length, 0);
  const accountedFor =
    (miner.bufferOut || 0) +
    (splitter.bufferItem ? 1 : 0) +
    beltItems +
    smelters.reduce((sum, smelter) =>
      sum + (smelter.inputs.copper_ore || 0) + (smelter.outputs.copper_ingot || 0), 0) +
    (merger.bufferItem ? 1 : 0) +
    (assembler.inputs.copper_ingot || 0) +
    (assembler.outputs.wire_coil || 0) +
    (storage.storage.wire_coil || 0);

  assert.ok(storage.storage.wire_coil >= 30, "the branched line must deliver finished wire coils: " + JSON.stringify({
    miner: miner.bufferOut, splitter: splitter.bufferItem,
    smelters: smelters.map((b) => ({ inputs: b.inputs, outputs: b.outputs })),
    merger: merger.bufferItem, assembler: { inputs: assembler.inputs, outputs: assembler.outputs },
    belts: belts.map((b) => ({ id: b.id, items: b.items })), storage: storage.storage
  }));
  assert.equal(accountedFor, 90, "all mined ore must remain accounted for across both branches and the merger");
  assert.equal(state.powerEfficiency, 1);
});


test("branched production line survives a 30-minute soak with repeated storage backpressure", async () => {
  const { updateSimulation } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.deposits = [{ x: 3, y: 5, item: "copper_ore", richness: 1 }];
  state.placedBuildings = [
    { id: "generator-a", type: "generator", x: 20, y: 20, enabled: true },
    { id: "generator-b", type: "generator", x: 23, y: 20, enabled: true },
    { id: "miner", type: "miner", x: 3, y: 5, w: 1, h: 1, enabled: true, dir: { dx: 1, dy: 0 }, timer: 0, bufferOut: 0 },
    { id: "miner-belt", type: "belt", x: 4, y: 5, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "splitter", type: "splitter", x: 5, y: 5, dir: { dx: 1, dy: 0 }, enabled: true, bufferItem: null, splitToggle: 0 },
    { id: "feed-a", type: "belt", x: 6, y: 5, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "smelter-a", type: "smelter", x: 7, y: 4, dir: { dx: 0, dy: 1 }, enabled: true, inputs: {}, outputs: {} },
    { id: "output-a", type: "belt", x: 8, y: 6, dir: { dx: 0, dy: 1 }, items: [] },
    { id: "feed-b", type: "belt", x: 5, y: 6, dir: { dx: 0, dy: 1 }, items: [] },
    { id: "smelter-b", type: "smelter", x: 4, y: 7, dir: { dx: 1, dy: 0 }, enabled: true, inputs: {}, outputs: {} },
    { id: "output-b-a", type: "belt", x: 6, y: 8, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "output-b-b", type: "belt", x: 7, y: 8, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "output-b-merger", type: "belt", x: 8, y: 8, dir: { dx: 0, dy: -1 }, items: [] },
    { id: "merger", type: "merger", x: 8, y: 7, dir: { dx: 1, dy: 0 }, enabled: true, bufferItem: null, mergeCursor: 0 },
    { id: "merger-output", type: "belt", x: 9, y: 7, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "assembler", type: "assembler", x: 10, y: 6, dir: { dx: 1, dy: 0 }, enabled: true, recipeId: "wire_coil", inputs: {}, outputs: {} },
    { id: "final-belt-a", type: "belt", x: 12, y: 7, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "final-belt-b", type: "belt", x: 13, y: 7, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "storage", type: "storage", x: 14, y: 6, dir: { dx: 1, dy: 0 }, storage: {} }
  ];

  let consumedByDownstream = 0;
  let minedTotal = 0;
  const minerBuilding = state.placedBuildings.find((b) => b.id === "miner");
  const { BUILDINGS } = await import("../Data/buildings.js");
  for (let tick = 0; tick < 18000; tick++) {
    const previousTimer = minerBuilding.timer || 0;
    updateSimulation(state, 0.1);
    if (previousTimer >= BUILDINGS.miner.cycleSec - 0.1 && minerBuilding.timer < previousTimer) {
      minedTotal += 1;
    }
    // Simulate a downstream factory consuming finished goods every five minutes.
    // Between drains, the 100-item storage buffer fills and applies real backpressure.
    if ((tick + 1) % 3000 === 0) {
      const storage = state.placedBuildings.find((b) => b.id === "storage");
      const available = storage.storage.wire_coil || 0;
      const consumed = Math.min(25, available);
      storage.storage.wire_coil = available - consumed;
      consumedByDownstream += consumed;
    }
  }

  const get = (id) => state.placedBuildings.find((b) => b.id === id);
  const miner = get("miner");
  const splitter = get("splitter");
  const smelters = [get("smelter-a"), get("smelter-b")];
  const merger = get("merger");
  const assembler = get("assembler");
  const storage = get("storage");
  const belts = state.placedBuildings.filter((b) => b.type === "belt");
  const beltItems = belts.reduce((sum, belt) => sum + (belt.items || []).length, 0);
  const accountedFor =
    (miner.bufferOut || 0) +
    (splitter.bufferItem ? 1 : 0) +
    beltItems +
    smelters.reduce((sum, smelter) =>
      sum + (smelter.inputs.copper_ore || 0) + (smelter.outputs.copper_ingot || 0), 0) +
    (merger.bufferItem ? 1 : 0) +
    (assembler.inputs.copper_ingot || 0) +
    (assembler.outputs.wire_coil || 0) +
    (storage.storage.wire_coil || 0) +
    consumedByDownstream;

  assert.ok(consumedByDownstream > 0, "the downstream consumer must receive finished goods: " + JSON.stringify({
    consumedByDownstream, minedTotal, miner: miner.bufferOut, splitter: splitter.bufferItem,
    smelters: smelters.map((b) => ({ inputs: b.inputs, outputs: b.outputs })),
    merger: merger.bufferItem, assembler: { inputs: assembler.inputs, outputs: assembler.outputs },
    belts: belts.map((b) => ({ id: b.id, items: b.items })), storage: storage.storage
  }));
  assert.ok(minedTotal > 300, "the miner must continue producing during the 30-minute soak");
  assert.ok(storage.storage.wire_coil <= 100, "storage must respect its buffer capacity");
  assert.equal(accountedFor, minedTotal, "every mined item must remain accounted for across machines, belts, storage and downstream consumption");
  assert.equal(state.powerEfficiency, 1);
});


test("two independent mining lines preserve inventory through a 30-minute shared simulation", async () => {
  const { updateSimulation } = await import("../Core/simulation.js");
  const { BUILDINGS } = await import("../Data/buildings.js");
  const state = createInitialState();
  state.deposits = [
    { x: 0, y: 0, item: "copper_ore", richness: 1 },
    { x: 0, y: 5, item: "copper_ore", richness: 1 }
  ];
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 10, y: 10, enabled: true },
    { id: "miner-a", type: "miner", x: 0, y: 0, w: 1, h: 1, enabled: true, dir: { dx: 1, dy: 0 }, timer: 0, bufferOut: 0 },
    { id: "belt-a1", type: "belt", x: 1, y: 0, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "belt-a2", type: "belt", x: 2, y: 0, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "storage-a", type: "storage", x: 3, y: 0, dir: { dx: 1, dy: 0 }, storage: {} },
    { id: "miner-b", type: "miner", x: 0, y: 5, w: 1, h: 1, enabled: true, dir: { dx: 1, dy: 0 }, timer: 0, bufferOut: 0 },
    { id: "belt-b1", type: "belt", x: 1, y: 5, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "belt-b2", type: "belt", x: 2, y: 5, dir: { dx: 1, dy: 0 }, items: [] },
    { id: "storage-b", type: "storage", x: 3, y: 5, dir: { dx: 1, dy: 0 }, storage: {} }
  ];

  const miners = ["miner-a", "miner-b"].map((id) =>
    state.placedBuildings.find((b) => b.id === id)
  );
  const sinks = { a: 0, b: 0 };
  const mined = { a: 0, b: 0 };

  for (let tick = 0; tick < 18000; tick++) {
    const before = miners.map((m) => m.timer || 0);
    updateSimulation(state, 0.1);
    miners.forEach((m, i) => {
      if (before[i] >= BUILDINGS.miner.cycleSec - 0.1 && m.timer < before[i]) {
        mined[i === 0 ? "a" : "b"] += 1;
      }
    });

    if ((tick + 1) % 3000 === 0) {
      for (const key of ["a", "b"]) {
        const storage = state.placedBuildings.find((b) => b.id === `storage-${key}`);
        const available = storage.storage.copper_ore || 0;
        const consumed = Math.min(25, available);
        storage.storage.copper_ore = available - consumed;
        sinks[key] += consumed;
      }
    }
  }

  for (const key of ["a", "b"]) {
    const miner = state.placedBuildings.find((b) => b.id === `miner-${key}`);
    const belts = state.placedBuildings.filter((b) => b.id.startsWith(`belt-${key}`));
    const storage = state.placedBuildings.find((b) => b.id === `storage-${key}`);
    const accounted =
      miner.bufferOut +
      belts.reduce((sum, belt) => sum + belt.items.length, 0) +
      (storage.storage.copper_ore || 0) +
      sinks[key];
    assert.ok(mined[key] > 100, `line ${key} must continue mining during the soak`);
    assert.equal(accounted, mined[key], `line ${key} must not lose or duplicate ore`);
    assert.ok((storage.storage.copper_ore || 0) <= BUILDINGS.storage.bufferMax);
  }
  assert.equal(state.powerEfficiency, 1);
});

test("conveyor belts can turn freely when the upstream belt feeds the next tile", () => {
  const state = createInitialState();
  const upstream = {
    id: "turn-upstream", type: "belt", x: 4, y: 4,
    dir: { dx: 1, dy: 0 }, items: [{ id: "iron_ore", progress: 1 }]
  };
  const turning = {
    id: "turning", type: "belt", x: 5, y: 4,
    dir: { dx: 0, dy: 1 }, items: []
  };
  const downstream = {
    id: "turn-downstream", type: "belt", x: 5, y: 5,
    dir: { dx: -1, dy: 0 }, items: []
  };
  state.placedBuildings = [upstream, turning, downstream];

  assert.equal(acceptsItemAtTile(state, "iron_ore", turning.x, turning.y, upstream.x, upstream.y), true);
  assert.equal(deliverItemToTarget(state, "iron_ore", turning.x, turning.y, upstream.x, upstream.y), true);
  assert.equal(turning.items.length, 1);

  assert.equal(deliverItemToTarget(state, "iron_ore", downstream.x, downstream.y, turning.x, turning.y), true);
  assert.equal(downstream.items.length, 1);
  assert.equal(downstream.items[0].id, "iron_ore");
});

test("delivery accepts and moves items through a right-angle belt turn", () => {
  const state = createInitialState();
  const upstream = {
    id: "delivery-upstream", type: "belt", x: 8, y: 8,
    dir: { dx: 1, dy: 0 }, items: [{ id: "iron_ore", progress: 1 }]
  };
  const turning = {
    id: "delivery-turn", type: "belt", x: 9, y: 8,
    dir: { dx: 0, dy: 1 }, items: []
  };
  state.placedBuildings = [upstream, turning];

  assert.equal(deliverItemToTarget(state, "iron_ore", 9, 8, 8, 8), true);
  assert.equal(turning.items.length, 1);
  assert.equal(turning.items[0].id, "iron_ore");
});

test("a belt rejects a neighboring belt that is not actually feeding into it", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "wrong-way", type: "belt", x: 4, y: 4, dir: { dx: 0, dy: -1 }, items: [{ id: "iron_ore", progress: 1 }] },
    { id: "target", type: "belt", x: 5, y: 4, dir: { dx: 0, dy: 1 }, items: [] }
  ];
  assert.equal(acceptsItemAtTile(state, "iron_ore", 5, 4, 4, 4), false);
});


test("multi-tile building output ports sit outside the footprint in all four directions", () => {
  const building = { type: "smelter", x: 10, y: 10, w: 2, h: 2 };
  assert.deepEqual(getBuildingOutputPort({ ...building, dir: { dx: 1, dy: 0 } }),
    { sourceX: 11, sourceY: 11, targetX: 12, targetY: 11 });
  assert.deepEqual(getBuildingOutputPort({ ...building, dir: { dx: 0, dy: 1 } }),
    { sourceX: 11, sourceY: 11, targetX: 11, targetY: 12 });
  assert.deepEqual(getBuildingOutputPort({ ...building, dir: { dx: -1, dy: 0 } }),
    { sourceX: 10, sourceY: 11, targetX: 9, targetY: 11 });
  assert.deepEqual(getBuildingOutputPort({ ...building, dir: { dx: 0, dy: -1 } }),
    { sourceX: 11, sourceY: 10, targetX: 11, targetY: 9 });
});

 
test("storage transfers material from the outside edge in every cardinal orientation", () => {
  const directions = [
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: -1 }
  ];
  for (const dir of directions) {
    const state = createInitialState();
    const source = {
      id: "source-storage", type: "storage", x: 10, y: 10,
      dir, storage: { iron_ore: 1 }
    };
    const port = getBuildingOutputPort(source);
    const target = {
      id: "target-storage", type: "storage", x: port.targetX, y: port.targetY,
      storage: {}
    };
    state.placedBuildings = [source, target];
    updateBelts(state, 0);
    assert.equal(source.storage.iron_ore, 0, "source should transfer in direction " + dir.dx + "," + dir.dy);
    assert.equal(target.storage.iron_ore, 1, "target should receive in direction " + dir.dx + "," + dir.dy);
  }
});

test("legacy rotated rectangular buildings derive their output port from the rotated footprint", () => {
  BUILDINGS.test_logistics_rectangle = { id: "test_logistics_rectangle", footprintW: 3, footprintH: 2 };
  try {
    const port = getBuildingOutputPort({
      type: "test_logistics_rectangle", x: 4, y: 5, dir: { dx: 0, dy: 1 }
    });
    assert.deepEqual(port, { sourceX: 5, sourceY: 7, targetX: 5, targetY: 8 });
  } finally {
    delete BUILDINGS.test_logistics_rectangle;
  }
});

test("asymmetric 3x2 building output ports follow persisted and legacy footprints in every direction", () => {
  BUILDINGS.test_logistics_rectangle = { id: "test_logistics_rectangle", footprintW: 3, footprintH: 2 };
  const cases = [
    { dir: { dx: 1, dy: 0 }, footprint: { w: 3, h: 2 }, expected: { sourceX: 6, sourceY: 6, targetX: 7, targetY: 6 } },
    { dir: { dx: 0, dy: 1 }, footprint: { w: 2, h: 3 }, expected: { sourceX: 5, sourceY: 7, targetX: 5, targetY: 8 } },
    { dir: { dx: -1, dy: 0 }, footprint: { w: 3, h: 2 }, expected: { sourceX: 4, sourceY: 6, targetX: 3, targetY: 6 } },
    { dir: { dx: 0, dy: -1 }, footprint: { w: 2, h: 3 }, expected: { sourceX: 5, sourceY: 5, targetX: 5, targetY: 4 } }
  ];
  try {
    for (const { dir, footprint, expected } of cases) {
      const legacy = getBuildingOutputPort({
        type: "test_logistics_rectangle", x: 4, y: 5, dir
      });
      const persisted = getBuildingOutputPort({
        type: "test_logistics_rectangle", x: 4, y: 5, dir,
        w: footprint.w, h: footprint.h
      });
      assert.deepEqual(legacy, expected, "legacy footprint " + dir.dx + "," + dir.dy);
      assert.deepEqual(persisted, expected, "persisted footprint " + dir.dx + "," + dir.dy);
      assert.equal(
        Math.abs(persisted.targetX - persisted.sourceX) + Math.abs(persisted.targetY - persisted.sourceY),
        1,
        "output must leave the footprint through exactly one edge tile"
      );
    }
  } finally {
    delete BUILDINGS.test_logistics_rectangle;
  }
});
