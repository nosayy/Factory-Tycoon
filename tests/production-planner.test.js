import test from "node:test";
import assert from "node:assert/strict";
import { analyzeProductionLines } from "../Core/production-planner.js";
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
