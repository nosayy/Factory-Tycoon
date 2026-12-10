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
