import test from "node:test";
import assert from "node:assert/strict";
import { analyzeProductionLines, analyzeLogisticsNodes, analyzeProductionNetwork } from "../Core/production-planner.js";
import { BUILDINGS } from "../Data/buildings.js";

test("production diagnostics identify input and output bottlenecks with practical actions", () => {
  const result = analyzeProductionLines({
    powerEfficiency: 1,
    powerUsed: 20,
    placedBuildings: [
      { id: "smelter-empty", type: "smelter", enabled: true, inputs: {}, outputs: {} },
      { id: "smelter-full", type: "smelter", enabled: true, inputs: { iron_ore: 3 }, outputs: { iron_ingot: BUILDINGS.smelter.bufferMax } },
      { id: "miner-clear", type: "miner", enabled: true, bufferOut: 0 }
    ]
  });
  assert.equal(result.total, 3);
  assert.equal(result.counts.input, 1);
  assert.equal(result.counts.output, 1);
  assert.equal(result.counts.running, 1);
  assert.match(result.bottlenecks[0].action, /výstup|odvoz/i);
  assert.match(result.bottlenecks[1].action, /vstup|surovinu/i);
});

test("production diagnostics locate missing input feeds and trace output gaps", () => {
  const smelter = {
    id: "smelter-line", type: "smelter", x: 4, y: 4, w: 2, h: 2,
    dir: { dx: 1, dy: 0 }, enabled: true,
    inputs: { iron_ore: 1 }, outputs: { iron_ingot: 2 }
  };
  const noFeed = analyzeProductionLines({
    powerEfficiency: 1, powerUsed: 0, placedBuildings: [{ ...smelter, inputs: {} }]
  });
  assert.equal(noFeed.bottlenecks[0].status, "input");
  assert.match(noFeed.bottlenecks[0].action, /vstupný dopravník/i);

  const incoming = {
    id: "ore-feed", type: "belt", x: 3, y: 4, dir: { dx: 1, dy: 0 },
    items: [{ id: "iron_ore", progress: 0.8 }]
  };
  const feedState = analyzeProductionLines({
    powerEfficiency: 1, powerUsed: 0,
    placedBuildings: [{ ...smelter, inputs: {} }, incoming]
  });
  assert.match(feedState.bottlenecks[0].action, /prívodnom páse/i);

  const missingOutput = analyzeProductionLines({
    powerEfficiency: 1, powerUsed: 0, placedBuildings: [smelter]
  });
  assert.equal(missingOutput.bottlenecks[0].status, "output");
  assert.match(missingOutput.bottlenecks[0].action, /výstupný pás/i);

  const connected = analyzeProductionLines({
    powerEfficiency: 1, powerUsed: 0,
    placedBuildings: [
      smelter,
      { id: "out-belt", type: "belt", x: 6, y: 5, dir: { dx: 1, dy: 0 }, items: [] },
      { id: "out-storage", type: "storage", x: 7, y: 5, w: 2, h: 2, dir: { dx: 1, dy: 0 }, storage: {} }
    ]
  });
  assert.equal(connected.bottlenecks.length, 0);
});

test("production diagnostics detect a full downstream conveyor", () => {
  const smelter = {
    id: "smelter-full-belt", type: "smelter", x: 4, y: 4, w: 2, h: 2,
    dir: { dx: 1, dy: 0 }, enabled: true,
    inputs: { iron_ore: 1 }, outputs: { iron_ingot: 2 }
  };
  const fullBelt = {
    type: "belt", x: 6, y: 5, dir: { dx: 1, dy: 0 },
    items: [{ id: "iron_ingot", progress: 0.1 }, { id: "iron_ingot", progress: 0.2 }, { id: "iron_ingot", progress: 0.3 }]
  };
  const result = analyzeProductionLines({
    powerEfficiency: 1, powerUsed: 0,
    placedBuildings: [smelter, fullBelt]
  });
  assert.equal(result.bottlenecks[0].status, "output");
  assert.equal(result.bottlenecks[0].label, "ZABLOKOVANÝ TOK");
  assert.match(result.bottlenecks[0].action, /plný pás/i);
});

test("production diagnostics prioritize broken and energy-starved machines", () => {
  const result = analyzeProductionLines({
    powerEfficiency: 0.5,
    powerUsed: 24,
    placedBuildings: [
      { id: "smelter-broken", type: "smelter", enabled: true, durability: 0, inputs: { iron_ore: 1 }, outputs: {} },
      { id: "assembler-low-power", type: "assembler", enabled: true, recipeId: "wire_coil", inputs: { copper_ingot: 2 }, outputs: {} }
    ]
  });
  assert.equal(result.bottlenecks[0].status, "broken");
  assert.equal(result.bottlenecks[1].status, "power");
});

test("idle machines are not falsely reported as power bottlenecks during a network shortage", () => {
  const result = analyzeProductionLines({
    powerEfficiency: 0.5,
    powerUsed: 24,
    placedBuildings: [
      { id: "smelter-idle", type: "smelter", enabled: true, inputs: {}, outputs: {} },
      { id: "assembler-active", type: "assembler", enabled: true, recipeId: "wire_coil", inputs: { copper_ingot: 2 }, outputs: {} },
      { id: "miner-disabled", type: "miner", enabled: false }
    ]
  });
  assert.equal(result.counts.input, 1);
  assert.equal(result.counts.power, 1);
  assert.equal(result.counts.disabled, 1);
  assert.equal(result.bottlenecks.find((machine) => machine.id === "smelter-idle").status, "input");
  assert.equal(result.bottlenecks.find((machine) => machine.id === "assembler-active").status, "power");
});

test("assembler diagnostics respect its selected recipe and required quantities", () => {
  const result = analyzeProductionLines({
    powerEfficiency: 1,
    powerUsed: 12,
    placedBuildings: [{
      id: "advanced-assembler", type: "assembler", enabled: true,
      recipeId: "composite_panel", inputs: { polymer: 1, titanium_frame: 2 }, outputs: {}
    }]
  });
  assert.equal(result.bottlenecks[0].status, "input");
  assert.match(result.bottlenecks[0].action, /polymer|titanium_frame/);
});


test("logistics node diagnostics cover splitter input, both outputs and blocked cargo", () => {
  const splitter = { id: "split-a", type: "splitter", x: 10, y: 10, w: 1, h: 1, dir: { dx: 1, dy: 0 }, bufferItem: "iron_ore" };
  const incoming = { id: "split-in", type: "belt", x: 9, y: 10, dir: { dx: 1, dy: 0 }, items: [] };
  const direct = { id: "split-out", type: "belt", x: 11, y: 10, dir: { dx: 1, dy: 0 }, items: [] };
  const side = { id: "split-side", type: "belt", x: 10, y: 11, dir: { dx: 0, dy: 1 }, items: [] };
  const healthy = analyzeLogisticsNodes({ placedBuildings: [splitter, incoming, direct, side] });
  assert.equal(healthy.nodes[0].status, "running");
  assert.equal(healthy.nodes[0].incoming, 1);
  assert.equal(healthy.nodes[0].outputs, 2);

  const missing = analyzeLogisticsNodes({ placedBuildings: [splitter, incoming] });
  assert.equal(missing.bottlenecks[0].status, "output");
  assert.match(missing.bottlenecks[0].action, /bočný výstup/i);

  const blocked = analyzeLogisticsNodes({ placedBuildings: [
    splitter, incoming,
    { ...direct, items: [{ id: "iron_ore" }, { id: "iron_ore" }, { id: "iron_ore" }] }
  ] });
  assert.equal(blocked.bottlenecks[0].status, "blocked");
});

test("merger diagnostics require a physical input and an output in its facing direction", () => {
  const merger = { id: "merge-a", type: "merger", x: 20, y: 20, w: 1, h: 1, dir: { dx: 1, dy: 0 }, bufferItem: null };
  const left = { id: "merge-left", type: "belt", x: 19, y: 20, dir: { dx: 1, dy: 0 }, items: [] };
  const upper = { id: "merge-upper", type: "belt", x: 20, y: 19, dir: { dx: 0, dy: 1 }, items: [] };
  const lower = { id: "merge-lower", type: "belt", x: 20, y: 21, dir: { dx: 0, dy: -1 }, items: [] };
  const output = { id: "merge-out", type: "belt", x: 21, y: 20, dir: { dx: 1, dy: 0 }, items: [] };
  const result = analyzeLogisticsNodes({ placedBuildings: [merger, left, upper, lower, output] });
  assert.equal(result.nodes[0].status, "running");
  assert.equal(result.nodes[0].incoming, 3);
  assert.equal(result.nodes[0].outputs, 1);
  const noInput = analyzeLogisticsNodes({ placedBuildings: [merger, output] });
  assert.equal(noInput.bottlenecks[0].status, "input");
});

test("storage diagnostics locate missing feed, missing outlet and full capacity", () => {
  const storage = { id: "storage-a", type: "storage", x: 30, y: 30, w: 2, h: 2, dir: { dx: 1, dy: 0 }, storage: { iron_ore: 12 } };
  const input = { id: "storage-in", type: "belt", x: 29, y: 30, dir: { dx: 1, dy: 0 }, items: [] };
  const output = { id: "storage-out", type: "belt", x: 32, y: 31, dir: { dx: 1, dy: 0 }, items: [] };
  const healthy = analyzeLogisticsNodes({ placedBuildings: [storage, input, output] });
  assert.equal(healthy.nodes[0].status, "running");
  assert.equal(healthy.nodes[0].incoming, 1);
  const noOutlet = analyzeLogisticsNodes({ placedBuildings: [storage, input] });
  assert.equal(noOutlet.bottlenecks[0].status, "output");
  const noFeed = analyzeLogisticsNodes({ placedBuildings: [{ ...storage, storage: {} }] });
  assert.equal(noFeed.bottlenecks[0].status, "input");
  const full = analyzeLogisticsNodes({ placedBuildings: [{ ...storage, storage: { iron_ore: BUILDINGS.storage.bufferMax } }, input, output] });
  assert.equal(full.bottlenecks[0].status, "blocked");
});

test("combined production report includes logistics bottlenecks without changing machine totals", () => {
  const result = analyzeProductionLines({
    powerEfficiency: 1, powerUsed: 0,
    placedBuildings: [
      { id: "smelter-a", type: "smelter", enabled: true, inputs: {}, outputs: {} },
      { id: "split-a", type: "splitter", x: 10, y: 10, dir: { dx: 1, dy: 0 }, bufferItem: null }
    ]
  });
  assert.equal(result.total, 1);
  assert.equal(result.logistics.total, 1);
  assert.equal(result.bottlenecks.length, 2);
  assert.ok(result.bottlenecks.some((entry) => entry.type === "splitter"));
});


test("whole-factory network tracing follows splitter branches to terminal buildings", () => {
  const source = { id: "smelter-network", type: "smelter", x: 0, y: 0, w: 2, h: 2, dir: { dx: 1, dy: 0 }, outputs: { iron_ingot: 3 } };
  const feed = { id: "network-feed", type: "belt", x: 2, y: 1, dir: { dx: 1, dy: 0 }, items: [] };
  const splitter = { id: "network-split", type: "splitter", x: 3, y: 1, dir: { dx: 1, dy: 0 }, bufferItem: null };
  const direct = { id: "network-direct", type: "belt", x: 4, y: 1, dir: { dx: 1, dy: 0 }, items: [] };
  const side = { id: "network-side", type: "belt", x: 3, y: 2, dir: { dx: 0, dy: 1 }, items: [] };
  const storageA = { id: "network-storage-a", type: "storage", x: 5, y: 0, w: 2, h: 2, dir: { dx: 1, dy: 0 }, storage: {} };
  const storageB = { id: "network-storage-b", type: "storage", x: 2, y: 3, w: 2, h: 2, dir: { dx: 1, dy: 0 }, storage: {} };
  const state = { placedBuildings: [source, feed, splitter, direct, side, storageA, storageB] };
  const report = analyzeProductionNetwork(state);
  assert.equal(report.summary.sources, 1);
  assert.equal(report.summary.connected, 1);
  assert.equal(report.summary.branches, 1);
  assert.equal(report.routes[0].terminalCount, 2);
  assert.deepEqual(new Set(report.routes[0].terminalIds), new Set(["network-storage-a", "network-storage-b"]));
});

test("whole-factory network tracing reports a missing belt segment", () => {
  const source = { id: "smelter-gap", type: "smelter", x: 0, y: 0, w: 2, h: 2, dir: { dx: 1, dy: 0 }, outputs: { iron_ingot: 1 } };
  const report = analyzeProductionNetwork({ placedBuildings: [source] });
  assert.equal(report.summary.attention, 1);
  assert.equal(report.routes[0].status, "attention");
  assert.equal(report.routes[0].gaps, 1);
});


test("network tracing accepts a right-angle belt turn when the belt occupies the real output tile", () => {
  const source = { id: "smelter-turn", type: "smelter", x: 0, y: 0, w: 2, h: 2, dir: { dx: 1, dy: 0 }, outputs: { iron_ingot: 2 } };
  const turn = { id: "turn-belt", type: "belt", x: 2, y: 1, dir: { dx: 0, dy: 1 }, items: [] };
  const storage = { id: "turn-storage", type: "storage", x: 2, y: 2, w: 2, h: 2, storage: {} };
  const report = analyzeProductionNetwork({ placedBuildings: [source, turn, storage] });
  assert.equal(report.routes[0].status, "connected");
  assert.deepEqual(report.routes[0].terminalIds, ["turn-storage"]);
});

test("network tracing detects a route that feeds back into its source", () => {
  const source = { id: "smelter-loop", type: "smelter", x: 0, y: 0, w: 2, h: 2, dir: { dx: 1, dy: 0 }, outputs: { iron_ingot: 1 } };
  const returnBelt = { id: "return-belt", type: "belt", x: 2, y: 1, dir: { dx: -1, dy: 0 }, items: [] };
  const report = analyzeProductionNetwork({ placedBuildings: [source, returnBelt] });
  assert.equal(report.summary.loops, 1);
  assert.equal(report.routes[0].status, "attention");
  assert.equal(report.routes[0].loops, 1);
});
