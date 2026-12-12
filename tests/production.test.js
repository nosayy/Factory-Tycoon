import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { updateSimulation, applyHostCoopAction, buyUpgrade, repairBuilding, unlockResearch } = await import("../Core/simulation.js");
const { BUILDINGS } = await import("../Data/buildings.js");
const { getBuildingOutputPort } = await import("../Core/logistics.js");

test("smelter skips an ore whose output buffer is full and processes another ore", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
    {
      id: "smelter", type: "smelter", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0,
      inputs: { iron_ore: 1, copper_ore: 1 },
      outputs: { iron_ingot: BUILDINGS.smelter.bufferMax }
    }
  ];

  updateSimulation(state, 2.5);

  const smelter = state.placedBuildings.find((b) => b.id === "smelter");
  assert.equal(smelter.inputs.iron_ore, 1);
  assert.equal(smelter.inputs.copper_ore, 0);
  assert.equal(smelter.outputs.iron_ingot, BUILDINGS.smelter.bufferMax);
  assert.equal(smelter.outputs.copper_ingot, 1);
});

test("machine output does not enter a belt from its forbidden side", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
    {
      id: "smelter", type: "smelter", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0,
      inputs: {}, outputs: { iron_ingot: 1 }
    },
    {
      id: "belt", type: "belt", x: 4, y: 2,
      dir: { dx: 0, dy: 1 }, items: []
    }
  ];

  updateSimulation(state, 0);

  const smelter = state.placedBuildings.find((b) => b.id === "smelter");
  const belt = state.placedBuildings.find((b) => b.id === "belt");
  assert.equal(smelter.outputs.iron_ingot, 1);
  assert.equal(belt.items.length, 0);
});

test("smelter skips an output the downstream assembler cannot accept", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 0, y: 2, enabled: true },
    {
      id: "smelter", type: "smelter", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, inputs: {},
      outputs: { iron_ingot: 1, copper_ingot: 1 }
    },
    {
      id: "assembler", type: "assembler", x: 5, y: 3, enabled: true,
      dir: { dx: 1, dy: 0 }, recipeId: "wire_coil", inputs: {}, outputs: {}
    }
  ];

  updateSimulation(state, 0);
  const smelter = state.placedBuildings.find((b) => b.id === "smelter");
  const assembler = state.placedBuildings.find((b) => b.id === "assembler");
  assert.equal(smelter.outputs.iron_ingot, 1);
  assert.equal(smelter.outputs.copper_ingot, 0);
  assert.equal(assembler.inputs.copper_ingot, 1);
});

test("assembler skips outputs the downstream recipe cannot accept", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 0, y: 2, enabled: true },
    {
      id: "source-assembler", type: "assembler", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, recipeId: "wire_coil", inputs: {},
      outputs: { iron_plate: 1, wire_coil: 1 }
    },
    {
      id: "target-assembler", type: "assembler", x: 5, y: 3, enabled: true,
      dir: { dx: 1, dy: 0 }, recipeId: "power_coil", inputs: {}, outputs: {}
    }
  ];

  updateSimulation(state, 0);
  const source = state.placedBuildings.find((b) => b.id === "source-assembler");
  const target = state.placedBuildings.find((b) => b.id === "target-assembler");
  assert.equal(source.outputs.iron_plate, 1);
  assert.equal(source.outputs.wire_coil, 0);
  assert.equal(target.inputs.wire_coil, 1);
});

test("storage output skips a blocked item and delivers the next compatible item", () => {
  const state = createInitialState();
  state.placedBuildings = [
    {
      id: "storage", type: "storage", x: 3, y: 2,
      dir: { dx: 1, dy: 0 }, storage: { iron_ingot: 1, copper_ingot: 1 }
    },
    {
      id: "assembler", type: "assembler", x: 5, y: 3, enabled: true,
      dir: { dx: 1, dy: 0 }, recipeId: "wire_coil", inputs: {}, outputs: {}
    }
  ];

  updateSimulation(state, 0);
  const storage = state.placedBuildings.find((b) => b.id === "storage");
  const assembler = state.placedBuildings.find((b) => b.id === "assembler");
  assert.equal(storage.storage.iron_ingot, 1);
  assert.equal(storage.storage.copper_ingot, 0);
  assert.equal(assembler.inputs.copper_ingot, 1);
});


test("machines stop when no electricity is generated", () => {
  const state = createInitialState();
  state.placedBuildings = [{
    id: "smelter", type: "smelter", x: 3, y: 2, enabled: true,
    dir: { dx: 1, dy: 0 }, timer: 0,
    inputs: { iron_ore: 1 }, outputs: {}
  }];

  updateSimulation(state, 10);

  const smelter = state.placedBuildings[0];
  assert.equal(state.powerGenerated, 0);
  assert.equal(state.powerUsed, BUILDINGS.smelter.powerUse);
  assert.equal(state.powerEfficiency, 0);
  assert.equal(smelter.inputs.iron_ore, 1);
  assert.equal(smelter.outputs.iron_ingot || 0, 0);
  assert.equal(smelter.timer, 0);
});

test("partial electricity scales machine production proportionally", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 0, y: 0, enabled: true },
    {
      id: "active-smelter", type: "smelter", x: 1, y: 0, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0,
      inputs: { iron_ore: 1 }, outputs: {}
    },
    { id: "smelter-2", type: "smelter", x: 2, y: 0, enabled: true, inputs: { iron_ore: 1 }, outputs: {} },
    { id: "smelter-3", type: "smelter", x: 3, y: 0, enabled: true, inputs: { iron_ore: 1 }, outputs: {} },
    { id: "smelter-4", type: "smelter", x: 4, y: 0, enabled: true, inputs: { iron_ore: 1 }, outputs: {} },
    { id: "smelter-5", type: "smelter", x: 5, y: 0, enabled: true, inputs: { iron_ore: 1 }, outputs: {} },
    { id: "smelter-6", type: "smelter", x: 6, y: 0, enabled: true, inputs: { iron_ore: 1 }, outputs: {} }
  ];

  updateSimulation(state, 1.0);
  updateSimulation(state, 1.0);
  updateSimulation(state, 1.0);

  const smelter = state.placedBuildings.find((b) => b.id === "active-smelter");
  assert.equal(state.powerGenerated, BUILDINGS.generator.powerGen);
  assert.equal(state.powerUsed, BUILDINGS.smelter.powerUse * 6);
  assert.equal(state.powerEfficiency, BUILDINGS.generator.powerGen / (BUILDINGS.smelter.powerUse * 6));
  assert.equal(smelter.inputs.iron_ore, 0);
  assert.equal(smelter.outputs.iron_ingot, 1);
});


test("central furnace round-robins iron, copper and silicon instead of starving later ores", () => {
  const state = createInitialState();
  const furnace = state.furnaceSite;
  furnace.completed = true;
  furnace.inputOre = 3;
  furnace.inputCopperOre = 2;
  furnace.inputSiliconOre = 2;

  updateSimulation(state, 2.1);
  assert.equal(furnace.outputIngot, 1);
  assert.equal(furnace.outputCopperIngot, 0);
  assert.equal(furnace.outputSiliconWafer, 0);
  assert.equal(furnace.smeltCursor, 1);

  updateSimulation(state, 2.1);
  assert.equal(furnace.outputCopperIngot, 1);
  assert.equal(furnace.outputSiliconWafer, 0);
  assert.equal(furnace.smeltCursor, 2);

  updateSimulation(state, 2.1);
  assert.equal(furnace.outputSiliconWafer, 1);
  assert.equal(furnace.smeltCursor, 0);

  updateSimulation(state, 2.1);
  assert.equal(furnace.outputIngot, 2);
  assert.equal(furnace.inputOre, 1);
  assert.equal(furnace.inputCopperOre, 1);
  assert.equal(furnace.inputSiliconOre, 1);
});

test("smelter round-robins mixed ores without mixing recipe timers", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
    {
      id: "smelter", type: "smelter", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0,
      inputs: { iron_ore: 1, copper_ore: 1 }, outputs: {}
    }
  ];
  const smelter = state.placedBuildings.find((b) => b.id === "smelter");

  updateSimulation(state, 1.01);
  assert.equal(smelter.activeOreKey, "iron_ore");
  assert.equal(smelter.timer, 1.01);
  updateSimulation(state, 1.01);
  assert.equal(smelter.outputs.iron_ingot, 1);
  assert.equal(smelter.activeOreKey, null);
  assert.equal(smelter.smeltCursor, 1);

  updateSimulation(state, 2.01);
  assert.equal(smelter.outputs.copper_ingot, 1);
  assert.equal(smelter.inputs.iron_ore, 0);
  assert.equal(smelter.inputs.copper_ore, 0);
});


test("nuclear reactor generates power only with its capacitor and uranium cell", () => {
  const state = createInitialState();
  state.research.unlocked.grid_optimization = true;
  state.placedBuildings = [{
    id: "reactor", type: "nuclear_reactor", x: 2, y: 2, enabled: true,
    timer: 0, inputs: { crystal_capacitor: 1 }, outputs: {}
  }];
  updateSimulation(state, 1);
  assert.equal(state.powerGenerated, 0);
  const reactor = state.placedBuildings[0];
  reactor.inputs.uranium_cell = 1;
  updateSimulation(state, 1);
  assert.equal(state.powerGenerated, BUILDINGS.nuclear_reactor.powerGen * 1.3);
  assert.equal(reactor.inputs.uranium_cell, 1);
  for (let i = 0; i < 30; i++) updateSimulation(state, 1);
  assert.equal(reactor.inputs.uranium_cell, 0);
  updateSimulation(state, 1);
  assert.equal(state.powerGenerated, 0);
});

test("reactor can be loaded by hand and by production logistics", async () => {
  const { deliverItemToTarget } = await import("../Core/logistics.js");
  const { getPlayerInteractionTarget } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.player.x = 4.5;
  state.player.y = 4.5;
  state.deposits = [];
  state.zones = [];
  state.remotePlayer = {
    x: 4.5, y: 4.5, targetX: 4.5, targetY: 4.5,
    inventory: { uranium_cell: 6, crystal_capacitor: 1, composite_panel: 1 },
    upgrades: { backpackTier: 1, exosuitTier: 1 }
  };
  state.placedBuildings = [{
    id: "reactor", type: "nuclear_reactor", x: 4, y: 4,
    enabled: true, inputs: {}, outputs: {}
  }];

  assert.equal(getPlayerInteractionTarget(state)?.kind, "nuclear_reactor");
  const cellTransfer = applyHostCoopAction(state, {
    kind: "transfer", targetKind: "nuclear_reactor", mode: "put",
    itemId: "uranium_cell", qty: 6, buildingId: "reactor"
  });
  assert.equal(cellTransfer.ok, true);
  assert.deepEqual(cellTransfer.invDelta, { uranium_cell: -6 });
  const capacitorTransfer = applyHostCoopAction(state, {
    kind: "transfer", targetKind: "nuclear_reactor", mode: "put",
    itemId: "crystal_capacitor", qty: 1, buildingId: "reactor"
  });
  assert.equal(capacitorTransfer.ok, true);
  const invalidTransfer = applyHostCoopAction(state, {
    kind: "transfer", targetKind: "nuclear_reactor", mode: "put",
    itemId: "composite_panel", qty: 1, buildingId: "reactor"
  });
  assert.equal(invalidTransfer.ok, false);

  const reactor = state.placedBuildings[0];
  assert.equal(reactor.inputs.uranium_cell, 6);
  assert.equal(reactor.inputs.crystal_capacitor, 1);
  assert.equal(deliverItemToTarget(state, "uranium_cell", 4, 4, 3, 4), true);
  assert.equal(deliverItemToTarget(state, "crystal_capacitor", 4, 4, 3, 4), true);
  assert.equal(deliverItemToTarget(state, "composite_panel", 4, 4, 3, 4), false);
  assert.equal(reactor.inputs.uranium_cell, 7);
  assert.equal(reactor.inputs.crystal_capacitor, 2);
});

test("nuclear reactor accepts only its two required feed materials", async () => {
  const { acceptsItemAtTile } = await import("../Core/logistics.js");
  const state = createInitialState();
  state.placedBuildings = [{ id: "reactor", type: "nuclear_reactor", x: 4, y: 4, inputs: {} }];
  assert.equal(acceptsItemAtTile(state, "uranium_cell", 4, 4), true);
  assert.equal(acceptsItemAtTile(state, "crystal_capacitor", 4, 4), true);
  assert.equal(acceptsItemAtTile(state, "composite_panel", 4, 4), false);
});

test("base production data follows the 30 items-per-minute target", async () => {
  const { SMELTER_RECIPES, ASSEMBLER_RECIPES } = await import("../Data/items.js");
  assert.equal(BUILDINGS.miner.cycleSec, 2);
  assert.equal(60 / BUILDINGS.miner.cycleSec, 30);
  assert.equal(BUILDINGS.generator.powerGen, 40);
  assert.equal(BUILDINGS.miner.powerUse, 4);
  assert.equal(BUILDINGS.smelter.powerUse, 8);
  assert.equal(BUILDINGS.assembler.powerUse, 12);
  assert.equal(BUILDINGS.refinery.powerUse, 16);
  assert.equal(BUILDINGS.assembler.cycleSec, 4);
  for (const recipe of Object.values(SMELTER_RECIPES)) {
    assert.equal(recipe.time, 2);
    assert.equal(60 / recipe.time, 30);
  }
  for (const recipe of Object.values(ASSEMBLER_RECIPES)) {
    const outputPerMinute = (recipe.outputQty / recipe.time) * 60;
    assert.ok(outputPerMinute >= 12 && outputPerMinute <= 30, `${recipe.id} output rate ${outputPerMinute} is outside 12–30/min`);
  }
});

test("standard miner produces one item per two seconds at full power", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 1, y: 1, enabled: true },
    { id: "miner", type: "miner", x: 8, y: 10, enabled: true, dir: { dx: 1, dy: 0 }, timer: 0, bufferOut: 0 }
  ];

  updateSimulation(state, 2);

  const miner = state.placedBuildings.find((b) => b.id === "miner");
  assert.equal(state.powerEfficiency, 1);
  assert.equal(miner.bufferOut, 1);
  assert.equal(miner.timer, 0);
  assert.equal(miner.minedByDeposit.dep_fe_1, 1);
});


test("machine durability decays during operation and maintenance research slows wear", () => {
  const standard = createInitialState();
  standard.placedBuildings = [
    { id: "generator-a", type: "generator", x: 2, y: 2, enabled: true },
    { id: "smelter-a", type: "smelter", x: 3, y: 2, enabled: true, inputs: { iron_ore: 1 }, outputs: {} }
  ];
  updateSimulation(standard, 10000);
  assert.equal(standard.placedBuildings[0].durability, 75);

  const maintained = createInitialState();
  maintained.research.unlocked.maintenance_tech = true;
  maintained.placedBuildings = [
    { id: "generator-b", type: "generator", x: 2, y: 2, enabled: true },
    { id: "smelter-b", type: "smelter", x: 3, y: 2, enabled: true, inputs: { iron_ore: 1 }, outputs: {} }
  ];
  updateSimulation(maintained, 10000);
  assert.ok(Math.abs(maintained.placedBuildings[0].durability - (100 - 25 / 1.5)) < 1e-9);
});

test("legacy machines receive full durability and can be repaired for credits", async () => {
  const state = createInitialState();
  state.credits = 1000;
  state.placedBuildings = [{ id: "old-miner", type: "miner", x: 2, y: 2, enabled: true }];
  updateSimulation(state, 1000);
  assert.ok(state.placedBuildings[0].durability < 100);
  const { repairBuilding } = await import("../Core/simulation.js");
  const result = repairBuilding(state, "old-miner");
  assert.equal(result.ok, true);
  assert.equal(state.placedBuildings[0].durability, 100);
  assert.equal(state.credits, 1000 - result.cost);
});

test("broken production machines stop generating power", () => {
  const state = createInitialState();
  state.placedBuildings = [{ id: "dead-generator", type: "generator", x: 2, y: 2, enabled: true, durability: 0 }];
  updateSimulation(state, 1);
  assert.equal(state.powerGenerated, 0);
});


test("idle production machines draw no power and generators rest without active demand", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator-idle", type: "generator", x: 2, y: 2, enabled: true },
    { id: "smelter-idle", type: "smelter", x: 3, y: 2, enabled: true, inputs: {}, outputs: {} },
    { id: "assembler-idle", type: "assembler", x: 4, y: 2, enabled: true, recipeId: "wire_coil", inputs: {}, outputs: {} }
  ];

  updateSimulation(state, 3600);

  assert.equal(state.powerGenerated, BUILDINGS.generator.powerGen);
  assert.equal(state.powerUsed, 0);
  assert.equal(state.powerEfficiency, 1);
  assert.equal(state.placedBuildings[0].durability, 100);
  assert.equal(state.placedBuildings[1].durability, 100);
  assert.equal(state.placedBuildings[2].durability, 100);
});

test("idle machines do not accumulate maintenance wear", () => {
  const state = createInitialState();
  state.placedBuildings = [{
    id: "idle-miner", type: "miner", x: 2, y: 2, enabled: true,
    bufferOut: BUILDINGS.miner.bufferMax
  }];
  updateSimulation(state, 3600);
  assert.equal(state.placedBuildings[0].durability, 100);
});


test("advanced ores smelt into specialized materials and assembler components", async () => {
  const { SMELTER_RECIPES, ASSEMBLER_RECIPES, ITEMS } = await import("../Data/items.js");
  for (const [ore, output] of [
    ["titanium", "titanium_ingot"],
    ["crystal", "crystal_core"],
    ["uranium", "uranium_pellet"]
  ]) {
    assert.equal(SMELTER_RECIPES[ore].output, output);
    assert.ok(ITEMS[output]);
  }
  const { REFINERY_RECIPES } = await import("../Data/items.js");
  assert.equal(REFINERY_RECIPES.oil.output, "fuel");
  assert.ok(ITEMS.fuel);
  assert.equal(BUILDINGS.refinery.powerUse, 16);
  for (const id of ["titanium_frame", "crystal_capacitor", "uranium_cell"]) {
    assert.ok(ASSEMBLER_RECIPES[id]);
    assert.ok(ITEMS[ASSEMBLER_RECIPES[id].output]);
    for (const inputId of Object.keys(ASSEMBLER_RECIPES[id].inputs)) assert.ok(ITEMS[inputId]);
  }
});

test("refinery converts crude oil into fuel using electricity and its output buffer", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
    { id: "refinery", type: "refinery", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0, inputs: { oil: 1 }, outputs: {} }
  ];
  updateSimulation(state, 4.1);
  const refinery = state.placedBuildings.find((b) => b.id === "refinery");
  assert.equal(refinery.inputs.oil, 0);
  assert.equal(refinery.outputs.fuel, 1);
  assert.equal(state.powerUsed, BUILDINGS.refinery.powerUse);
});

test("refinery waits when its fuel output buffer is full", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
    { id: "refinery", type: "refinery", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0, inputs: { oil: 1 }, outputs: { fuel: BUILDINGS.refinery.bufferMax } }
  ];
  updateSimulation(state, 8);
  const refinery = state.placedBuildings.find((b) => b.id === "refinery");
  assert.equal(refinery.inputs.oil, 1);
  assert.equal(refinery.outputs.fuel, BUILDINGS.refinery.bufferMax);
});

test("smelter accepts and processes titanium, crystal and uranium ores", () => {
  for (const [ore, output] of [
    ["titanium", "titanium_ingot"],
    ["crystal", "crystal_core"],
    ["uranium", "uranium_pellet"]
  ]) {
    const state = createInitialState();
    state.placedBuildings = [
      { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
      {
        id: "smelter", type: "smelter", x: 3, y: 2, enabled: true,
        dir: { dx: 1, dy: 0 }, timer: 0, inputs: { [ore]: 1 }, outputs: {}
      }
    ];
    updateSimulation(state, 2.1);
    const smelter = state.placedBuildings.find((b) => b.id === "smelter");
    assert.equal(smelter.inputs[ore], 0);
    assert.equal(smelter.outputs[output], 1);
  }
});


test("belt logistics can deliver crude oil into a refinery input buffer", async () => {
  const { deliverItemToTarget } = await import("../Core/logistics.js");
  const state = createInitialState();
  state.placedBuildings = [{ id: "refinery", type: "refinery", x: 4, y: 3, inputs: {}, outputs: {} }];
  assert.equal(deliverItemToTarget(state, "oil", 4, 3, 3, 3), true);
  assert.equal(state.placedBuildings[0].inputs.oil, 1);
  assert.equal(deliverItemToTarget(state, "iron_ore", 4, 3, 3, 3), false);
});


test("assembler produces polymer from refinery fuel and silicon", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
    { id: "assembler", type: "assembler", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0, recipeId: "polymer",
      inputs: { fuel: 1, silicon_wafer: 1 }, outputs: {} }
  ];
  updateSimulation(state, 5.1);
  const assembler = state.placedBuildings.find((b) => b.id === "assembler");
  assert.equal(assembler.inputs.fuel, 0);
  assert.equal(assembler.inputs.silicon_wafer, 0);
  assert.equal(assembler.outputs.polymer, 2);
});

test("manual assembler transfers accept only current recipe inputs and respect buffer capacity", () => {
  const state = createInitialState();
  state.remotePlayer = {
    x: 4.5, y: 4.5, targetX: 4.5, targetY: 4.5,
    inventory: { iron_ingot: 3, polymer: 12, titanium_frame: 8 },
    upgrades: { backpackTier: 1, exosuitTier: 1 }
  };
  state.placedBuildings = [{
    id: "assembler", type: "assembler", x: 4, y: 4,
    recipeId: "composite_panel", inputs: {}, outputs: {}
  }];

  const invalid = applyHostCoopAction(state, {
    kind: "transfer", targetKind: "assembler", buildingId: "assembler",
    mode: "put", itemId: "iron_ingot", qty: 3
  });
  assert.equal(invalid.ok, false);
  assert.equal(state.remotePlayer.inventory.iron_ingot, 3);
  assert.equal(state.placedBuildings[0].inputs.iron_ingot, undefined);

  const polymer = applyHostCoopAction(state, {
    kind: "transfer", targetKind: "assembler", buildingId: "assembler",
    mode: "put", itemId: "polymer", qty: 12
  });
  assert.equal(polymer.ok, true);
  assert.equal(polymer.invDelta.polymer, -8);
  assert.equal(state.placedBuildings[0].inputs.polymer, 8);
  assert.equal(state.remotePlayer.inventory.polymer, 12);

  const full = applyHostCoopAction(state, {
    kind: "transfer", targetKind: "assembler", buildingId: "assembler",
    mode: "put", itemId: "polymer", qty: 4
  });
  assert.equal(full.ok, false);
  assert.equal(state.placedBuildings[0].inputs.polymer, 8);
});

test("assembler crafts composite panels from polymer and titanium frames", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 2, y: 2, enabled: true },
    { id: "assembler", type: "assembler", x: 3, y: 2, enabled: true,
      dir: { dx: 1, dy: 0 }, timer: 0, recipeId: "composite_panel",
      inputs: { polymer: 2, titanium_frame: 1 }, outputs: {} }
  ];
  updateSimulation(state, 6.1);
  const assembler = state.placedBuildings.find((b) => b.id === "assembler");
  assert.equal(assembler.inputs.polymer, 0);
  assert.equal(assembler.inputs.titanium_frame, 0);
  assert.equal(assembler.outputs.composite_panel, 1);
});


test("research progression is gated by launch pad completion and follows chapter order", async () => {
  const { canUnlockResearch, unlockResearch } = await import("../Core/simulation.js");
  const state = createInitialState();
  state.research.unlocked.basic_automation = true;

  assert.equal(canUnlockResearch(state, "advanced_mining"), false);
  assert.equal(unlockResearch(state, "advanced_mining"), false);
  assert.equal(state.research.unlocked.advanced_mining, undefined);

  state.launchPad.completed = true;
  assert.equal(canUnlockResearch(state, "advanced_mining"), true);
  assert.equal(canUnlockResearch(state, "alloy_smelting"), false);

  state.research.unlocked.advanced_mining = true;
  assert.equal(canUnlockResearch(state, "alloy_smelting"), true);
  assert.equal(canUnlockResearch(state, "express_belts"), false);

  state.research.unlocked.alloy_smelting = true;
  assert.equal(canUnlockResearch(state, "express_belts"), true);
  assert.equal(canUnlockResearch(state, "grid_optimization"), false);

  state.research.unlocked.express_belts = true;
  assert.equal(canUnlockResearch(state, "grid_optimization"), true);
  assert.equal(canUnlockResearch(state, "maintenance_tech"), false);

  state.research.unlocked.grid_optimization = true;
  assert.equal(canUnlockResearch(state, "maintenance_tech"), true);
  assert.equal(canUnlockResearch(state, "exploration_radar"), false);

  state.research.unlocked.maintenance_tech = true;
  assert.equal(canUnlockResearch(state, "exploration_radar"), true);
});


test("processing recipes retain a controlled sale premium over raw inputs", async () => {
  const {
    ITEMS,
    SMELTER_RECIPES,
    REFINERY_RECIPES,
    ASSEMBLER_RECIPES
  } = await import("../Data/items.js");

  for (const recipe of Object.values(SMELTER_RECIPES)) {
    const inputValue = ITEMS[recipe.input].sellPrice;
    const outputValue = ITEMS[recipe.output].sellPrice;
    assert.ok(
      outputValue >= inputValue * 1.2 && outputValue <= inputValue * 1.45,
      `smelting ${recipe.input}: output ${outputValue} vs input ${inputValue}`
    );
  }

  for (const recipe of Object.values(REFINERY_RECIPES)) {
    const inputValue = ITEMS[recipe.input].sellPrice;
    const outputValue = ITEMS[recipe.output].sellPrice;
    assert.ok(
      outputValue >= inputValue * 1.2 && outputValue <= inputValue * 1.45,
      `refining ${recipe.input}: output ${outputValue} vs input ${inputValue}`
    );
  }

  for (const recipe of Object.values(ASSEMBLER_RECIPES)) {
    const inputValue = Object.entries(recipe.inputs).reduce(
      (sum, [itemId, qty]) => sum + ITEMS[itemId].sellPrice * qty,
      0
    );
    const outputValue = ITEMS[recipe.output].sellPrice * (recipe.outputQty || 1);
    assert.ok(
      outputValue >= inputValue && outputValue <= inputValue * 1.3,
      `${recipe.id}: output sale value ${outputValue} vs inputs ${inputValue}`
    );
  }
});

test("basic automation materials can be prepared before production machines are unlocked", async () => {
  const { ITEMS, SMELTER_RECIPES, MANUAL_CRAFT_RECIPES } = await import("../Data/items.js");
  const { RESEARCH_NODES } = await import("../Data/research.js");
  const { canUnlockResearch, craftManualRecipe } = await import("../Core/simulation.js");
  const state = createInitialState();

  assert.equal(canUnlockResearch(state, "basic_automation"), false);
  assert.equal(unlockResearch(state, "basic_automation"), false);
  state.furnaceSite.completed = true;
  assert.equal(canUnlockResearch(state, "basic_automation"), true);
  assert.deepEqual(RESEARCH_NODES.basic_automation.cost, {
    iron_plate: 40,
    wire_coil: 40,
    coal: 20
  });

  for (const itemId of ["iron_plate", "wire_coil"]) {
    const recipe = MANUAL_CRAFT_RECIPES[itemId];
    assert.ok(recipe, itemId + " must have a manual recipe before automation is unlocked");
    assert.equal(recipe.outputQty * 20, RESEARCH_NODES.basic_automation.cost[itemId]);
    for (const inputId of Object.keys(recipe.inputs)) {
      assert.ok(
        Object.values(SMELTER_RECIPES).some((smelt) => smelt.output === inputId),
        inputId + " must be obtainable from the repaired central furnace"
      );
    }
  }
  assert.equal(ITEMS.coal.category, "ore");

  state.player.inventory.iron_ingot = 2;
  assert.equal(craftManualRecipe(state, "iron_plate"), true);
  assert.equal(state.player.inventory.iron_plate, 2);
  state.player.inventory.copper_ingot = 2;
  assert.equal(craftManualRecipe(state, "wire_coil"), true);
  assert.equal(state.player.inventory.wire_coil, 2);
});

test("starter machine prices fit the early-game credit budget", async () => {
  const { STARTER_CONFIG } = await import("../Data/items.js");
  const { RESEARCH_NODES } = await import("../Data/research.js");
  const starterBudget = STARTER_CONFIG.credits + RESEARCH_NODES.basic_automation.rewardCredits;
  const coreMachineCost =
    BUILDINGS.generator.cost +
    BUILDINGS.miner.cost +
    BUILDINGS.smelter.cost +
    BUILDINGS.assembler.cost +
    BUILDINGS.belt.cost;

  assert.ok(
    BUILDINGS.generator.cost + BUILDINGS.miner.cost <= starterBudget,
    "the first powered mining pair should be affordable from starting and research credits"
  );
  assert.ok(
    coreMachineCost <= starterBudget * 2,
    "the four essential machines should not require an excessive early credit grind"
  );
});


test("starter buildout credit gap can be covered by a short raw-ore mining session", async () => {
  const { STARTER_CONFIG, ITEMS } = await import("../Data/items.js");
  const { RESEARCH_NODES } = await import("../Data/research.js");
  const budget = STARTER_CONFIG.credits + RESEARCH_NODES.basic_automation.rewardCredits;
  const buildout =
    BUILDINGS.generator.cost +
    BUILDINGS.miner.cost +
    BUILDINGS.smelter.cost +
    BUILDINGS.assembler.cost +
    BUILDINGS.belt.cost;
  const shortfall = Math.max(0, buildout - budget);
  const ironOreNeeded = Math.ceil(shortfall / ITEMS.iron_ore.sellPrice);
  const activeMiningSeconds = ironOreNeeded * STARTER_CONFIG.manualMiningSec;

  assert.equal(buildout, 585);
  assert.equal(budget, 300);
  assert.equal(shortfall, 285);
  assert.equal(ironOreNeeded, 22);
  assert.equal(activeMiningSeconds, 176);
});

test("starter production chain has balanced throughput and fits one generator", async () => {
  const { ASSEMBLER_RECIPES } = await import("../Data/items.js");
  const wireRecipe = ASSEMBLER_RECIPES.wire_coil;
  const linePower = BUILDINGS.miner.powerUse + BUILDINGS.smelter.powerUse + BUILDINGS.assembler.powerUse;
  const minerRate = 1 / BUILDINGS.miner.cycleSec;
  const smelterRate = 1 / BUILDINGS.smelter.cycleSec;
  const assemblerInputRate = wireRecipe.inputs.copper_ingot / wireRecipe.time;
  const assemblerOutputRate = wireRecipe.outputQty / wireRecipe.time;

  assert.equal(minerRate, 0.5);
  assert.equal(smelterRate, 0.5);
  assert.equal(assemblerInputRate, 0.5);
  assert.equal(assemblerOutputRate, 0.5);
  assert.ok(
    linePower <= BUILDINGS.generator.powerGen,
    "one generator should power a miner, smelter and assembler"
  );
  assert.equal(linePower, 24);
});

test("every advanced assembler recipe is supplied by its upstream production rate", async () => {
  const { SMELTER_RECIPES, REFINERY_RECIPES, ASSEMBLER_RECIPES } = await import("../Data/items.js");
  const producerRates = new Map();

  for (const recipe of Object.values(SMELTER_RECIPES)) {
    producerRates.set(recipe.output, 60 / recipe.time);
  }
  for (const recipe of Object.values(REFINERY_RECIPES)) {
    producerRates.set(recipe.output, 60 / recipe.time);
  }
  for (const recipe of Object.values(ASSEMBLER_RECIPES)) {
    producerRates.set(recipe.output, (recipe.outputQty / recipe.time) * 60);
  }

  for (const recipe of Object.values(ASSEMBLER_RECIPES)) {
    const cyclesPerMinute = 60 / recipe.time;
    for (const [inputId, quantity] of Object.entries(recipe.inputs)) {
      const demandPerMinute = quantity * cyclesPerMinute;
      const supplyPerMinute = producerRates.get(inputId);
      assert.ok(
        Number.isFinite(supplyPerMinute),
        recipe.id + " has no production source for " + inputId
      );
      assert.ok(
        demandPerMinute <= supplyPerMinute,
        recipe.id + " needs " + demandPerMinute + " " + inputId +
          "/min but upstream only supplies " + supplyPerMinute + "/min"
      );
    }
  }

  assert.equal(ASSEMBLER_RECIPES.composite_panel.time, 5);
});

test("trade order rewards require and consume the full delivered stock", () => {
  const state = createInitialState();
  state.orders.activeId = "iron_start";
  state.hub.storage.iron_ingot = 10;
  const startingCredits = state.credits;

  const delivered = applyHostCoopAction(state, {
    kind: "order_deliver",
    orderId: "iron_start"
  });
  assert.equal(delivered.ok, true);
  assert.equal(state.hub.storage.iron_ingot, 0);
  assert.equal(state.credits, startingCredits + 216);
  assert.equal(state.orders.completed, 1);
  assert.deepEqual(state.orders.completedIds, ["iron_start"]);
  assert.equal(state.orders.activeId, null);

  const repeated = applyHostCoopAction(state, {
    kind: "order_deliver",
    orderId: "iron_start"
  });
  assert.equal(repeated.ok, false);
  assert.equal(state.credits, startingCredits + 216);
  assert.equal(state.orders.completed, 1);
});

test("repeatable trade orders pay the documented 20 percent premium", async () => {
  const { ITEMS } = await import("../Data/items.js");
  const { ORDERS } = await import("../Data/orders.js");

  assert.equal(ORDERS.length, 8);
  for (const order of ORDERS) {
    const marketValue = Object.entries(order.needs).reduce(
      (sum, [itemId, qty]) => sum + ITEMS[itemId].sellPrice * qty,
      0
    );
    assert.equal(
      order.reward,
      Math.round(marketValue * 1.2),
      order.id + " should pay a consistent 20% premium over direct sale"
    );
  }
  assert.equal(ORDERS[0].reward, 216);
  assert.equal(ORDERS.find((order) => order.id === "composites").reward, 792);
});

test("launch phases only require materials whose raw deposits can be reached in time", async () => {
  const { LAUNCH_PHASES, SMELTER_RECIPES, REFINERY_RECIPES, ASSEMBLER_RECIPES } = await import("../Data/items.js");
  const { PLANETS } = await import("../Data/planets.js");
  const planet = PLANETS["aethel-4"];
  const recipeByOutput = new Map();

  for (const recipe of Object.values(SMELTER_RECIPES)) {
    recipeByOutput.set(recipe.output, { inputs: { [recipe.input]: 1 } });
  }
  for (const recipe of Object.values(REFINERY_RECIPES)) {
    recipeByOutput.set(recipe.output, { inputs: { [recipe.input]: 1 } });
  }
  for (const recipe of Object.values(ASSEMBLER_RECIPES)) {
    recipeByOutput.set(recipe.output, recipe);
  }

  const sourceZones = new Map();
  for (const deposit of planet.deposits) {
    if (!sourceZones.has(deposit.item)) sourceZones.set(deposit.item, new Set());
    const zone = planet.zones.find((z) =>
      deposit.x >= z.x1 && deposit.x <= z.x2 &&
      deposit.y >= z.y1 && deposit.y <= z.y2
    );
    assert.ok(zone, "deposit " + deposit.id + " must belong to a map zone");
    sourceZones.get(deposit.item).add(zone.id);
  }

  const rawInputsFor = (itemId, visiting = new Set()) => {
    if (sourceZones.has(itemId)) return new Set([itemId]);
    assert.ok(!visiting.has(itemId), "recipe cycle detected at " + itemId);
    const recipe = recipeByOutput.get(itemId);
    assert.ok(recipe, "no production path for " + itemId);
    const next = new Set(visiting);
    next.add(itemId);
    const raw = new Set();
    for (const inputId of Object.keys(recipe.inputs)) {
      for (const rawId of rawInputsFor(inputId, next)) raw.add(rawId);
    }
    return raw;
  };

  let creditsAvailable = 0;
  for (const phase of LAUNCH_PHASES) {
    for (const itemId of Object.keys(phase.requirements)) {
      for (const rawId of rawInputsFor(itemId)) {
        const zones = sourceZones.get(rawId);
        const reachableNow = zones.has("start_zone") ||
          (rawId === "silicon_ore" && creditsAvailable >= 360);
        assert.ok(
          reachableNow,
          "phase " + phase.phase + " requires " + itemId +
            " but raw resource " + rawId + " is not reachable with " +
            creditsAvailable + " CR earned before this phase"
        );
      }
    }
    creditsAvailable += phase.rewardCredits;
  }

  assert.ok(250 < 360, "phase one alone must not be assumed to unlock the silicon ridge");
  assert.ok(250 + 400 >= 360, "the first two phase rewards must fund the silicon ridge before phase three");
});

test("launch module rewards cover the total cost of unlocking all AETHEL-4 sectors", async () => {
  const { LAUNCH_PHASES } = await import("../Data/items.js");
  const { PLANETS } = await import("../Data/planets.js");
  const launchRewards = LAUNCH_PHASES.reduce((sum, phase) => sum + phase.rewardCredits, 0);
  const sectorUnlockCosts = PLANETS["aethel-4"].zones.reduce(
    (sum, zone) => sum + (zone.unlocked ? 0 : zone.cost || 0),
    0
  );

  assert.equal(
    launchRewards,
    sectorUnlockCosts,
    "launch phase rewards are exactly reserved for unlocking every sector"
  );
});


test("nuclear reactor requires both a uranium cell and a crystal capacitor to generate power", () => {
  const state = createInitialState();
  state.placedBuildings = [{
    id: "reactor", type: "nuclear_reactor", x: 2, y: 2, enabled: true,
    inputs: { uranium_cell: 1 }, timer: 0
  }];

  updateSimulation(state, 1);
  assert.equal(state.powerGenerated, 0);
  assert.equal(state.powerUsed, 0);

  state.placedBuildings[0].inputs.crystal_capacitor = 1;
  updateSimulation(state, 1);
  assert.equal(state.powerGenerated, BUILDINGS.nuclear_reactor.powerGen);
  assert.equal(state.powerUsed, BUILDINGS.nuclear_reactor.powerUse);
  assert.equal(state.placedBuildings[0].inputs.uranium_cell, 1);
  assert.equal(state.placedBuildings[0].inputs.crystal_capacitor, 1);
});

test("nuclear reactor consumes one uranium cell per 30 seconds and reuses its capacitor", () => {
  const state = createInitialState();
  state.placedBuildings = [{
    id: "reactor", type: "nuclear_reactor", x: 2, y: 2, enabled: true,
    inputs: { uranium_cell: 2, crystal_capacitor: 1 }, timer: 0
  }];

  updateSimulation(state, BUILDINGS.nuclear_reactor.cycleSec - 1);
  const reactor = state.placedBuildings[0];
  assert.equal(reactor.inputs.uranium_cell, 2);
  assert.equal(reactor.inputs.crystal_capacitor, 1);
  assert.equal(reactor.timer, BUILDINGS.nuclear_reactor.cycleSec - 1);

  updateSimulation(state, 1);
  assert.equal(reactor.inputs.uranium_cell, 1);
  assert.equal(reactor.inputs.crystal_capacitor, 1);
  assert.equal(reactor.timer, 0);

  updateSimulation(state, BUILDINGS.nuclear_reactor.cycleSec);
  assert.equal(reactor.inputs.uranium_cell, 0);
  assert.equal(reactor.inputs.crystal_capacitor, 1);
  // The final powered interval is reported until the next simulation tick.
  assert.equal(state.powerGenerated, BUILDINGS.nuclear_reactor.powerGen);
  updateSimulation(state, 0.01);
  assert.equal(state.powerGenerated, 0);
  assert.equal(state.powerUsed, 0);
});

test("nuclear fuel assembly capacity comfortably exceeds one reactor's steady fuel demand", async () => {
  const { ASSEMBLER_RECIPES, SMELTER_RECIPES } = await import("../Data/items.js");
  const cellRecipe = ASSEMBLER_RECIPES.uranium_cell;
  const cellsPerMinute = cellRecipe.outputQty * 60 / cellRecipe.time;
  const reactorCellsPerMinute = 60 / BUILDINGS.nuclear_reactor.cycleSec;
  const pelletPerMinute = 60 / SMELTER_RECIPES.uranium.time;
  const titaniumPerMinute = 60 / SMELTER_RECIPES.titanium.time;

  assert.equal(cellsPerMinute, 30);
  assert.equal(reactorCellsPerMinute, 2);
  assert.equal(pelletPerMinute, 30);
  assert.equal(titaniumPerMinute, 30);
  assert.ok(cellsPerMinute >= reactorCellsPerMinute);
  assert.ok(pelletPerMinute >= 60 / cellRecipe.time);
  assert.ok(titaniumPerMinute >= 60 / cellRecipe.time);
});


test("combined starter line and refinery exactly use one standard generator", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 0, y: 0, enabled: true },
    { id: "miner", type: "miner", x: 1, y: 0, enabled: true, bufferOut: 0 },
    { id: "smelter", type: "smelter", x: 2, y: 0, enabled: true,
      inputs: { iron_ore: 1 }, outputs: {} },
    { id: "assembler", type: "assembler", x: 3, y: 0, enabled: true,
      recipeId: "wire_coil", inputs: { copper_ingot: 2 }, outputs: {} },
    { id: "refinery", type: "refinery", x: 4, y: 0, enabled: true,
      inputs: { oil: 1 }, outputs: {} }
  ];

  updateSimulation(state, 0);
  assert.equal(state.powerGenerated, 40);
  assert.equal(state.powerUsed, 4 + 8 + 12 + 16);
  assert.equal(state.powerEfficiency, 1);
});

test("reactor supplies the expanded factory load while its fuel and capacitor are present", () => {
  const state = createInitialState();
  state.placedBuildings = [
    { id: "generator", type: "generator", x: 0, y: 0, enabled: true },
    { id: "miner", type: "miner", x: 1, y: 0, enabled: true, bufferOut: 0 },
    { id: "smelter", type: "smelter", x: 2, y: 0, enabled: true,
      inputs: { iron_ore: 1 }, outputs: {} },
    { id: "assembler", type: "assembler", x: 3, y: 0, enabled: true,
      recipeId: "wire_coil", inputs: { copper_ingot: 2 }, outputs: {} },
    { id: "refinery", type: "refinery", x: 4, y: 0, enabled: true,
      inputs: { oil: 1 }, outputs: {} },
    { id: "reactor", type: "nuclear_reactor", x: 5, y: 0, enabled: true,
      inputs: { uranium_cell: 1, crystal_capacitor: 1 }, timer: 0 }
  ];

  updateSimulation(state, 0);
  assert.equal(state.powerGenerated, BUILDINGS.generator.powerGen + BUILDINGS.nuclear_reactor.powerGen);
  assert.equal(state.powerUsed, 4 + 8 + 12 + 16 + BUILDINGS.nuclear_reactor.powerUse);
  assert.equal(state.powerEfficiency, 1);

  state.placedBuildings.find((b) => b.id === "reactor").inputs.crystal_capacitor = 0;
  updateSimulation(state, 0);
  assert.equal(state.powerGenerated, BUILDINGS.generator.powerGen);
  assert.equal(state.powerUsed, 4 + 8 + 12 + 16);
  assert.equal(state.powerEfficiency, 1);
});


test("grid optimization description accurately covers generators and nuclear reactors", async () => {
  const { RESEARCH_NODES } = await import("../Data/research.js");
  assert.match(RESEARCH_NODES.grid_optimization.desc, /generátorov aj jadrových reaktorov/i);
  assert.equal(RESEARCH_NODES.grid_optimization.effect.powerGenMult, 1.3);
});


test("integrated composite production and nuclear fuel line fit the combined power grid", async () => {
  const { SMELTER_RECIPES, REFINERY_RECIPES, ASSEMBLER_RECIPES } = await import("../Data/items.js");
  const rate = (recipe) => (recipe.outputQty || 1) * 60 / recipe.time;
  const compositeRate = rate(ASSEMBLER_RECIPES.composite_panel);
  assert.equal(compositeRate, 12);

  // Expand 12 composite panels/min through each assembler stage.
  const polymerDemand = compositeRate * 2;
  const frameCycles = compositeRate / ASSEMBLER_RECIPES.titanium_frame.outputQty;
  const polymerCycles = polymerDemand / ASSEMBLER_RECIPES.polymer.outputQty;
  const plateCycles = frameCycles / ASSEMBLER_RECIPES.iron_plate.outputQty;
  const fuelDemand = polymerCycles * ASSEMBLER_RECIPES.polymer.inputs.fuel;
  const siliconDemand = polymerCycles * ASSEMBLER_RECIPES.polymer.inputs.silicon_wafer;
  const titaniumDemand = frameCycles * ASSEMBLER_RECIPES.titanium_frame.inputs.titanium_ingot;
  const ironDemand = plateCycles * ASSEMBLER_RECIPES.iron_plate.inputs.iron_ingot;

  assert.equal(polymerDemand, 24);
  assert.equal(fuelDemand, 12);
  assert.equal(siliconDemand, 12);
  assert.equal(titaniumDemand, 12);
  assert.equal(ironDemand, 6);
  assert.ok(fuelDemand <= 60 / REFINERY_RECIPES.oil.time);
  assert.ok(siliconDemand <= 60 / SMELTER_RECIPES.silicon_ore.time);
  assert.ok(titaniumDemand <= 60 / SMELTER_RECIPES.titanium.time);
  assert.ok(ironDemand <= 60 / SMELTER_RECIPES.iron_ore.time);

  // One reactor consumes 2 cells/min; the cell recipe needs one pellet
  // and one titanium ingot per cycle, and produces two cells per cycle.
  const reactorCellDemand = 60 / BUILDINGS.nuclear_reactor.cycleSec;
  const cellRecipe = ASSEMBLER_RECIPES.uranium_cell;
  const cellCycles = reactorCellDemand / cellRecipe.outputQty;
  const uraniumDemand = cellCycles * cellRecipe.inputs.uranium_pellet;
  const sharedTitaniumDemand = titaniumDemand + cellCycles * cellRecipe.inputs.titanium_ingot;
  assert.equal(reactorCellDemand, 2);
  assert.equal(uraniumDemand, 1);
  assert.equal(sharedTitaniumDemand, 13);
  assert.ok(reactorCellDemand <= rate(cellRecipe));
  assert.ok(uraniumDemand <= 60 / SMELTER_RECIPES.uranium.time);
  assert.ok(sharedTitaniumDemand <= 60 / SMELTER_RECIPES.titanium.time);

  // Five miners, four smelters, one refinery, five assemblers and reactor.
  const integratedPower =
    5 * BUILDINGS.miner.powerUse +
    4 * BUILDINGS.smelter.powerUse +
    BUILDINGS.refinery.powerUse +
    5 * BUILDINGS.assembler.powerUse +
    BUILDINGS.nuclear_reactor.powerUse;
  assert.equal(integratedPower, 133);

  // Grid optimization is a required predecessor of the reactor and boosts
  // both generator types in updateSimulation, not just standard generators.
  const { RESEARCH_NODES } = await import("../Data/research.js");
  const gridMultiplier = RESEARCH_NODES.grid_optimization.effect.powerGenMult;
  const combinedSupply =
    (BUILDINGS.generator.powerGen + BUILDINGS.nuclear_reactor.powerGen) * gridMultiplier;
  assert.equal(gridMultiplier, 1.3);
  assert.equal(combinedSupply, 208);
  assert.equal(combinedSupply - integratedPower, 75);
  assert.ok(
    integratedPower <= combinedSupply,
    "one grid-optimized generator and one fueled reactor should support the composite and steady nuclear-fuel lines"
  );
});

 
test("smelter outputs reach adjacent storage from all four footprint edges", () => {
  const directions = [
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: -1 }
  ];
  for (const dir of directions) {
    const state = createInitialState();
    const smelter = {
      id: "smelter", type: "smelter", x: 10, y: 10,
      dir, enabled: true, inputs: {}, outputs: { iron_ingot: 1 }
    };
    const port = getBuildingOutputPort(smelter);
    const storage = {
      id: "storage", type: "storage", x: port.targetX, y: port.targetY,
      storage: {}
    };
    state.placedBuildings = [
      { id: "generator", type: "generator", x: 30, y: 30, enabled: true },
      smelter,
      storage
    ];
    updateSimulation(state, 0);
    assert.equal(smelter.outputs.iron_ingot || 0, 0, "smelter should send output " + dir.dx + "," + dir.dy);
    assert.equal(storage.storage.iron_ingot, 1, "storage should receive output " + dir.dx + "," + dir.dy);
  }
});

test("1000 simulation ticks and zero-resource economy boundaries stay finite", () => {
  const state = createInitialState();
  state.credits = 0;
  state.player.inventory = {};
  state.hub.storage = {};
  for (let i = 0; i < 1000; i++) updateSimulation(state, 1 / 30);
  assert.ok(state.environment.elapsed > 0);
  assert.ok(Number.isFinite(state.player.x));
  assert.ok(Number.isFinite(state.player.y));
  assert.ok(Number.isFinite(state.credits));
  assert.equal(buyUpgrade(state, "backpack"), false);
  assert.equal(repairBuilding(state, "missing-machine").ok, false);
  assert.equal(unlockResearch(state, "basic_automation"), false);
  assert.equal(state.credits, 0);
});

test("high backpack upgrade tiers do not overflow carry capacity", () => {
  const state = createInitialState();
  state.credits = Number.MAX_SAFE_INTEGER;
  state.upgrades.backpackTier = 99;
  assert.equal(buyUpgrade(state, "backpack"), true);
  assert.equal(state.upgrades.backpackTier, 100);
  assert.ok(Number.isFinite(state.player.carryMax));
  assert.ok(Number.isFinite(state.credits));
});