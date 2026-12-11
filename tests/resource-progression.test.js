import test from "node:test";
import assert from "node:assert/strict";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";
import { ITEMS, STARTER_CONFIG, LAUNCH_PHASES, SMELTER_RECIPES, REFINERY_RECIPES, ASSEMBLER_RECIPES } from "../Data/items.js";
import { CHAPTER_SIX } from "../Data/quests.js";

const planet = PLANETS["aethel-4"];

test("every authored deposit is in bounds, uses a known item and belongs to a world region", () => {
  for (const deposit of planet.deposits) {
    assert.ok(deposit.x >= 0 && deposit.x < planet.mapSize, `${deposit.id}: x mimo mapy`);
    assert.ok(deposit.y >= 0 && deposit.y < planet.mapSize, `${deposit.id}: y mimo mapy`);
    assert.ok(ITEMS[deposit.item], `${deposit.id}: neznámy predmet ${deposit.item}`);
    const region = getBiomeRegionAt(planet.id, deposit.x, deposit.y);
    assert.ok(region, `${deposit.id}: ložisko nemá priradený región`);
    assert.ok(planet.zones.some((zone) => zone.id === region.zoneId), `${deposit.id}: región odkazuje na neexistujúci sektor`);
    assert.equal(region.biome, deposit.biome || region.biome, `${deposit.id}: nesúlad biómu`);
  }
});

test("each of the five biomes contains at least one reachable authored deposit", () => {
  const biomeIds = Object.keys(planet.biomes);
  for (const biomeId of biomeIds) {
    const deposits = planet.deposits.filter((deposit) =>
      getBiomeRegionAt(planet.id, deposit.x, deposit.y)?.biome === biomeId
    );
    assert.ok(deposits.length > 0, `${biomeId}: chýba ložisko v priradených regiónoch`);
  }
});

test("starter furnace repair resources are available in the initially unlocked sector", () => {
  const startZone = planet.zones.find((zone) => zone.id === "start_zone");
  assert.ok(startZone?.unlocked, "štartovací sektor musí byť odomknutý");
  for (const [itemId, required] of Object.entries(STARTER_CONFIG.furnaceRepair)) {
    const available = planet.deposits.filter((deposit) => {
      const region = getBiomeRegionAt(planet.id, deposit.x, deposit.y);
      return deposit.item === itemId && region?.zoneId === "start_zone";
    });
    assert.ok(available.length > 0, `${itemId}: štartovacia pec nemá dostupné ložisko`);
    assert.ok(required > 0);
  }
});

test("chapter six outpost objectives point to matching authored resource deposits", () => {
  const requiredOutposts = [
    ["oil_outpost", "dep_oil_1", "oil"],
    ["titanium_outpost", "dep_ti_1", "titanium"],
    ["crystal_outpost", "dep_cr_1", "crystal"],
    ["uranium_outpost", "dep_ur_1", "uranium"]
  ];
  for (const [objectiveId, depositId, itemId] of requiredOutposts) {
    const objective = CHAPTER_SIX.objectives.find((entry) => entry.id === objectiveId);
    const deposit = planet.deposits.find((entry) => entry.id === depositId);
    assert.ok(objective, `${objectiveId}: chýba cieľ kampane`);
    assert.ok(deposit, `${depositId}: chýba ložisko`);
    assert.equal(deposit.item, itemId, `${depositId}: nesprávny typ suroviny`);
    assert.equal(objective.complete({
      placedBuildings: [{ type: "miner", x: deposit.x, y: deposit.y, minedByDeposit: { [depositId]: 1 } }],
      deposits: [deposit]
    }), true, `${objectiveId}: cieľ nerozpozná ťažbu správneho ložiska`);
  }
});

test("all production recipe inputs and outputs reference defined inventory items", () => {
  const recipes = [
    ...Object.values(SMELTER_RECIPES),
    ...Object.values(REFINERY_RECIPES),
    ...Object.values(ASSEMBLER_RECIPES)
  ];
  for (const recipe of recipes) {
    if (recipe.input) assert.ok(ITEMS[recipe.input], `chýba vstup ${recipe.input}`);
    if (recipe.output) assert.ok(ITEMS[recipe.output], `chýba výstup ${recipe.output}`);
    for (const itemId of Object.keys(recipe.inputs || {})) {
      assert.ok(ITEMS[itemId], `chýba vstup ${itemId}`);
    }
  }
  for (const phase of LAUNCH_PHASES) {
    for (const itemId of Object.keys(phase.requirements)) {
      assert.ok(ITEMS[itemId], `štartovací modul vyžaduje neznámy predmet ${itemId}`);
    }
  }
});
