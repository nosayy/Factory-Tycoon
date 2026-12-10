import test from "node:test";
import assert from "node:assert/strict";
import {
  ITEMS,
  SMELTER_RECIPES,
  REFINERY_RECIPES,
  ASSEMBLER_RECIPES,
  MANUAL_CRAFT_RECIPES,
  LAUNCH_PHASES,
  STARTER_CONFIG
} from "../Data/items.js";
import { RESEARCH_NODES } from "../Data/research.js";
import { ORDERS } from "../Data/orders.js";
import { PLANETS } from "../Data/planets.js";
import { CHAPTER_SIX } from "../Data/quests.js";
import { BUILDINGS } from "../Data/buildings.js";

const recipeSets = {
  smelter: SMELTER_RECIPES,
  refinery: REFINERY_RECIPES,
  assembler: ASSEMBLER_RECIPES,
  manual: MANUAL_CRAFT_RECIPES
};

test("all production recipes reference defined input and output items", () => {
  for (const [machine, recipes] of Object.entries(recipeSets)) {
    for (const [id, recipe] of Object.entries(recipes)) {
      assert.ok(ITEMS[id] || ITEMS[recipe.input], `${machine} recipe ${id} has a defined source item`);
      assert.ok(ITEMS[recipe.output], `${machine} recipe ${id} has a defined output ${recipe.output}`);
      for (const itemId of Object.keys(recipe.inputs || {})) {
        assert.ok(ITEMS[itemId], `${machine} recipe ${id} references missing input ${itemId}`);
      }
    }
  }
});

test("campaign, research, and trade costs only use defined items", () => {
  for (const [index, phase] of LAUNCH_PHASES.entries()) {
    for (const itemId of Object.keys(phase.requirements)) {
      assert.ok(ITEMS[itemId], `launch phase ${index + 1} references missing item ${itemId}`);
    }
  }
  for (const [id, node] of Object.entries(RESEARCH_NODES)) {
    for (const itemId of Object.keys(node.cost || {})) {
      assert.ok(ITEMS[itemId], `research ${id} references missing item ${itemId}`);
    }
    if (node.requires) assert.ok(RESEARCH_NODES[node.requires], `research ${id} has missing prerequisite ${node.requires}`);
  }
  for (const order of ORDERS) {
    for (const itemId of Object.keys(order.needs)) {
      assert.ok(ITEMS[itemId], `order ${order.id} references missing item ${itemId}`);
    }
  }
});

test("AETHEL-4 biome rewards and campaign outposts point to real deposits and items", () => {
  const planet = PLANETS["aethel-4"];
  const biomeIds = Object.keys(planet.biomes);
  assert.equal(biomeIds.length, 5);
  for (const [biomeId, biome] of Object.entries(planet.biomes)) {
    assert.ok(ITEMS[biome.surveyBonus.item], `${biomeId} survey reward references missing item`);
    assert.ok(planet.ruins.some((ruin) => ruin.biome === biomeId), `${biomeId} has no survey ruin`);
  }

  const outpostDeposits = {
    oil_outpost: ["dep_oil_1", "oil"],
    titanium_outpost: ["dep_ti_1", "titanium"],
    crystal_outpost: ["dep_cr_1", "crystal"],
    uranium_outpost: ["dep_ur_1", "uranium"]
  };
  for (const [objectiveId, [depositId, itemId]] of Object.entries(outpostDeposits)) {
    const objective = CHAPTER_SIX.objectives.find((entry) => entry.id === objectiveId);
    const deposit = planet.deposits.find((entry) => entry.id === depositId);
    assert.ok(objective, `missing campaign objective ${objectiveId}`);
    assert.ok(deposit, `missing campaign deposit ${depositId}`);
    assert.equal(deposit.item, itemId, `${depositId} must produce ${itemId}`);
    assert.ok(ITEMS[itemId], `${depositId} references missing item ${itemId}`);
  }
});


test("opening grind budget targets twenty to thirty minutes before the first automated factory", () => {
  const node = RESEARCH_NODES.basic_automation;
  const manualSeconds = 8;
  const furnaceRawUnits = 4 + 2;
  const automationRawUnits = node.cost.iron_plate + node.cost.wire_coil + node.cost.coal;
  const rawExtractionSeconds = (furnaceRawUnits + automationRawUnits) * manualSeconds;
  const smeltingSeconds = (node.cost.iron_plate + node.cost.wire_coil) * 1.6; // repaired central furnace cycle
  const assemblyCycles =
    Math.ceil(node.cost.iron_plate / ASSEMBLER_RECIPES.iron_plate.outputQty) +
    Math.ceil(node.cost.wire_coil / ASSEMBLER_RECIPES.wire_coil.outputQty);
  const assemblySeconds = assemblyCycles * ASSEMBLER_RECIPES.iron_plate.time;
  const plannedCoreSeconds = rawExtractionSeconds + smeltingSeconds + assemblySeconds;
  const starterBuildout =
    BUILDINGS.generator.cost + BUILDINGS.miner.cost + BUILDINGS.smelter.cost +
    BUILDINGS.assembler.cost + BUILDINGS.belt.cost;
  const starterBudget = STARTER_CONFIG.credits + node.rewardCredits;
  const creditOreUnits = Math.ceil(Math.max(0, starterBuildout - starterBudget) / ITEMS.iron_ore.sellPrice);
  const creditMiningSeconds = creditOreUnits * manualSeconds;
  const totalPlannedSeconds = plannedCoreSeconds + creditMiningSeconds;
  assert.equal(manualSeconds, STARTER_CONFIG.manualMiningSec);
  assert.ok(totalPlannedSeconds >= 20 * 60, `opening work is only ${Math.round(totalPlannedSeconds / 60)} minutes`);
  assert.ok(totalPlannedSeconds <= 30 * 60, `opening work exceeds intended grind window: ${Math.round(totalPlannedSeconds / 60)} minutes`);
});


test("all raw inputs for the longer opening grind are reachable in the start sector", () => {
  const planet = PLANETS["aethel-4"];
  const start = planet.zones.find((zone) => zone.id === "start_zone");
  assert.ok(start, "AETHEL-4 must define its starting sector");
  for (const rawId of ["iron_ore", "copper_ore", "coal"]) {
    const deposit = planet.deposits.find((item) =>
      item.item === rawId &&
      item.x >= start.x1 && item.x <= start.x2 &&
      item.y >= start.y1 && item.y <= start.y2
    );
    assert.ok(deposit, rawId + " must be available before any sector unlock");
  }
  assert.equal(SMELTER_RECIPES.iron_ore.output, "iron_ingot");
  assert.equal(SMELTER_RECIPES.copper_ore.output, "copper_ingot");
  assert.equal(MANUAL_CRAFT_RECIPES.iron_plate.inputs.iron_ingot, 2);
  assert.equal(MANUAL_CRAFT_RECIPES.wire_coil.inputs.copper_ingot, 2);
});
