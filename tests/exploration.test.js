import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState, saveGame, loadGame, clearSave } from "../Core/state.js";

const explorationSaveStorage = new Map();
globalThis.localStorage = {
  getItem: (key) => explorationSaveStorage.has(key) ? explorationSaveStorage.get(key) : null,
  setItem: (key, value) => explorationSaveStorage.set(key, String(value)),
  removeItem: (key) => explorationSaveStorage.delete(key)
};
import { discoverRuin, canUnlockResearch, getPlayerTerrainSpeedMultiplier, getBiomeMiningMultiplier, startExpedition, advanceExpedition, claimExpeditionReward, recruitColonist, assignColonistProfession, assignColonistWorkplace, expandColonyHousing, advanceColony, getTechnicianProductionMultiplier, purchaseServiceDrone, assignServiceDrone, assignLogisticsDrone, assignProductionDrone, assignColonySupplyDrone, advanceServiceDrones, advanceDroneLogistics, saveFactoryBlueprint, deployFactoryBlueprint, revealExploredTiles, isTileExplored, isTileUnlocked } from "../Core/simulation.js";

test("ruins are discovered once and grant their configured credits", () => {
  const state = createInitialState();
  const ruin = state.ruins.find((item) => item.id === "ruin_rust_archive");
  state.player.x = ruin.x + 0.5;
  state.player.y = ruin.y + 0.5;
  const before = state.credits;

  assert.equal(discoverRuin(state, ruin.id), true);
  assert.equal(ruin.discovered, true);
  assert.equal(state.credits, before + ruin.rewardCredits);
  assert.equal(state.hub.storage.iron_plate, 2);
  assert.match(state.statusMessage, /Archív prvej kolónie/);
  assert.match(state.statusMessage, /HUB: \+2× Konštrukčný plát/);
  assert.equal(discoverRuin(state, ruin.id), false);
  assert.equal(state.credits, before + ruin.rewardCredits);
  assert.equal(state.hub.storage.iron_plate, 2);
});

test("ruins cannot be discovered from far away or inside locked sectors", () => {
  const state = createInitialState();
  const archive = state.ruins.find((item) => item.id === "ruin_rust_archive");
  assert.equal(discoverRuin(state, archive.id), false);

  const copper = state.ruins.find((item) => item.id === "ruin_copper_relay");
  state.player.x = copper.x + 0.5;
  state.player.y = copper.y + 0.5;
  assert.equal(discoverRuin(state, copper.id), false);
  assert.equal(copper.discovered, false);

  state.zones.find((zone) => zone.id === "east_copper_zone").unlocked = true;
  assert.equal(discoverRuin(state, copper.id), true);
});


test("ruin scientific survey trades the material cache for persistent research data", () => {
  const state = createInitialState();
  const ruin = state.ruins.find((item) => item.id === "ruin_silicon_lab");
  state.zones.find((zone) => zone.id === "north_silicon_zone").unlocked = true;
  state.player.x = ruin.x + 0.5;
  state.player.y = ruin.y + 0.5;
  const before = state.credits;
  assert.equal(discoverRuin(state, ruin.id, "survey"), true);
  assert.equal(state.credits, before + Math.round(ruin.rewardCredits * 1.5));
  assert.equal(state.research.archaeologyData, 1);
  assert.equal(state.hub.storage.silicon_wafer || 0, 0);
  assert.equal(ruin.choice, "survey");
  assert.equal(discoverRuin(state, ruin.id, "recover"), false);
});

test("ruin discovery rejects unsupported choice values without consuming the site", () => {
  const state = createInitialState();
  const ruin = state.ruins.find((item) => item.id === "ruin_rust_archive");
  state.player.x = ruin.x + 0.5;
  state.player.y = ruin.y + 0.5;
  assert.equal(discoverRuin(state, ruin.id, "destroy"), false);
  assert.equal(ruin.discovered, false);
});


test("thermal suit research requires archive scans while ordinary volcanic ground stays safe", () => {
  const state = createInitialState();
  state.launchPad.completed = true;
  state.research.unlocked.exploration_radar = true;
  state.zones.find((zone) => zone.id === "deep_volcano_zone").unlocked = true;
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 30, 25), 1);
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 27.5, 25), 1);
  assert.equal(canUnlockResearch(state, "thermal_suit"), false);
  state.research.archaeologyData = 2;
  assert.equal(canUnlockResearch(state, "thermal_suit"), false);
  state.research.archaeologyData = 3;
  assert.equal(canUnlockResearch(state, "thermal_suit"), true);
  state.research.unlocked.thermal_suit = true;
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 30, 25), 1);
});

test("thermal slowdown is limited to volcanic terrain", () => {
  const state = createInitialState();
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 12, 12), 1);
});

test("expedition validates prerequisites and materials before dispatch", () => {
  const state = createInitialState();
  state.player.x = state.expeditionPad.x + 0.5; state.player.y = state.expeditionPad.y + 0.5;
  state.launchPad.completed = true;
  state.research.unlocked.thermal_suit = true;
  state.research.archaeologyData = 2;
  state.zones.find((zone) => zone.biome === "volcanic_rift").unlocked = true;
  state.hub.storage.fuel = 4;
  assert.equal(startExpedition(state), false);
  assert.equal(state.hub.storage.fuel, 4);
  state.hub.storage.wire_coil = 4;
  assert.equal(startExpedition(state), true);
  assert.equal(state.expeditionPad.mission.status, "active");
  assert.equal(state.expeditionPad.mission.remaining, 120);
  assert.equal(state.hub.storage.fuel, 0);
  assert.equal(state.hub.storage.wire_coil, 0);
  assert.equal(startExpedition(state), false);
});

test("expedition returns once after its timer and deposits rewards into the HUB", () => {
  const state = createInitialState();
  state.player.x = state.expeditionPad.x + 0.5; state.player.y = state.expeditionPad.y + 0.5;
  state.launchPad.completed = true;
  state.research.unlocked.thermal_suit = true;
  state.research.archaeologyData = 2;
  state.zones.find((zone) => zone.biome === "volcanic_rift").unlocked = true;
  state.hub.storage.fuel = 4;
  state.hub.storage.wire_coil = 4;
  const credits = state.credits;
  assert.equal(startExpedition(state), true);
  assert.equal(advanceExpedition(state, 119), false);
  assert.equal(state.expeditionPad.mission.status, "active");
  assert.equal(advanceExpedition(state, 1), true);
  assert.equal(state.expeditionPad.mission.status, "ready");
  assert.equal(claimExpeditionReward(state), true);
  assert.equal(state.credits, credits + 180);
  assert.equal(state.hub.storage.silicon_wafer, 4);
  assert.equal(state.hub.storage.crystal_core, 1);
  assert.equal(state.hub.storage.titanium_ingot, 2);
  assert.equal(state.expeditionPad.mission.completedRuns, 1);
  assert.equal(claimExpeditionReward(state), false);
});


test("carbon basin ground has no arbitrary tile-based movement penalty", () => {
  const state = createInitialState();
  const basin = state.zones.find((zone) => zone.id === "west_coal_zone");
  basin.unlocked = true;
  const mire = { x: 2.5, y: 11.5 }; // (2*7 + 11*11) % 9 === 0
  assert.equal(getPlayerTerrainSpeedMultiplier(state, mire.x, mire.y), 1);
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 3.5, 10.5), 1);
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 2.5, 12.5), 1);
});


test("active expedition progress survives save and load", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  try {
    const state = createInitialState();
    state.expeditionPad.mission = { status: "active", remaining: 47.5, completedRuns: 2, missionId: "salvage", dispatchWeather: "rain", riskPenalty: 0.2 };
    assert.equal(saveGame(state, 1), true);
    const restored = loadGame(1);
    assert.ok(restored);
    assert.equal(restored.expeditionPad.mission.status, "active");
    assert.equal(restored.expeditionPad.mission.remaining, 47.5);
    assert.equal(restored.expeditionPad.mission.completedRuns, 2);
    assert.equal(restored.expeditionPad.mission.missionId, "salvage");
    assert.equal(restored.expeditionPad.mission.dispatchWeather, "rain");
    assert.equal(restored.expeditionPad.mission.riskPenalty, 0.2);
    clearSave(1);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});


test("biome movement is not assigned by arbitrary tile identifiers", () => {
  const state = createInitialState();
  const rust = state.zones.find((zone) => zone.id === "start_zone");
  const copper = state.zones.find((zone) => zone.id === "east_copper_zone");
  const silicon = state.zones.find((zone) => zone.id === "north_silicon_zone");
  rust.unlocked = true;
  copper.unlocked = true;
  silicon.unlocked = true;

  assert.equal(getPlayerTerrainSpeedMultiplier(state, 12.5, 6.5), 1);
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 13.5, 6.5), 1);
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 58.5, 18.5), 1);
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 23.5, 6.5), 1);
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 6.5, 2.5), 1);
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 7.5, 2.5), 1);
});


test("carbon and volcanic resource fields improve matching miner output", () => {
  const state = createInitialState();
  const carbon = state.zones.find((zone) => zone.id === "west_coal_zone");
  const volcano = state.zones.find((zone) => zone.id === "deep_volcano_zone");
  carbon.unlocked = true;
  volcano.unlocked = true;

  const oil = state.deposits.find((deposit) => deposit.item === "oil");
  const titanium = state.deposits.find((deposit) => deposit.item === "titanium");
  const crystal = state.deposits.find((deposit) => deposit.item === "crystal");
  const uranium = state.deposits.find((deposit) => deposit.item === "uranium");
  assert.equal(getBiomeMiningMultiplier(state, oil), 1.2);
  assert.equal(getBiomeMiningMultiplier(state, titanium), 1.15);
  assert.equal(getBiomeMiningMultiplier(state, crystal), 1.15);
  assert.equal(getBiomeMiningMultiplier(state, uranium), 1.15);
  assert.equal(getBiomeMiningMultiplier(state, { x: 8, y: 10, item: "iron_ore" }), 1.1);
  carbon.unlocked = false;
  assert.equal(getBiomeMiningMultiplier(state, oil), 1);
});


test("all five biomes improve mining of their signature resources only in unlocked sectors", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;
  const byItem = (item, biome) => {
    const zone = state.zones.find((entry) => entry.biome === biome);
    return state.deposits.find((deposit) => deposit.item === item &&
      deposit.x >= zone.x1 && deposit.x <= zone.x2 &&
      deposit.y >= zone.y1 && deposit.y <= zone.y2);
  };
  assert.equal(getBiomeMiningMultiplier(state, byItem("iron_ore", "rustlands")), 1.1);
  assert.equal(getBiomeMiningMultiplier(state, byItem("copper_ore", "copper_dunes")), 1.15);
  assert.equal(getBiomeMiningMultiplier(state, byItem("silicon_ore", "silicon_highlands")), 1.15);
  assert.equal(getBiomeMiningMultiplier(state, byItem("oil", "carbon_basin")), 1.2);
  assert.equal(getBiomeMiningMultiplier(state, byItem("titanium", "volcanic_rift")), 1.15);

  state.environment.weather = "rain";
  assert.equal(getBiomeMiningMultiplier(state, byItem("iron_ore", "rustlands")), 1.045);
  assert.equal(getBiomeMiningMultiplier(state, byItem("oil", "carbon_basin")), 1.32);
  state.environment.weather = "wind";
  assert.equal(getBiomeMiningMultiplier(state, byItem("copper_ore", "copper_dunes")), 1.265);
  state.environment.weather = "storm";
  assert.equal(getBiomeMiningMultiplier(state, byItem("silicon_ore", "silicon_highlands")), 1.035);
  assert.ok(Math.abs(getBiomeMiningMultiplier(state, byItem("uranium", "volcanic_rift")) - 0.9775) < 1e-9);

  assert.equal(getBiomeMiningMultiplier(state, { x: 8, y: 10, item: "copper_ore" }), 1);
  const copper = state.zones.find((zone) => zone.id === "east_copper_zone");
  copper.unlocked = false;
  assert.equal(getBiomeMiningMultiplier(state, byItem("copper_ore", "copper_dunes")), 1);
});


test("scientific surveys work at ruins in all five unlocked biomes", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;
  const ruins = [...state.ruins];
  const initialCredits = state.credits;

  for (const [index, ruin] of ruins.entries()) {
    state.player.x = ruin.x + 0.5;
    state.player.y = ruin.y + 0.5;
    const beforeCredits = state.credits;
    const beforeData = state.research.archaeologyData || 0;
    const beforeSalvage = state.hub.storage[ruin.salvageItem] || 0;

    assert.equal(discoverRuin(state, ruin.id, "survey"), true, ruin.id);
    assert.equal(state.credits, beforeCredits + Math.round(ruin.rewardCredits * 1.5) + (index === ruins.length - 1 ? 300 : 0), ruin.id);
    assert.equal(state.research.archaeologyData, beforeData + 1, ruin.id);
    const milestoneCache = index === ruins.length - 1 && ruin.salvageItem === "crystal_core" ? 1 : 0;
    assert.equal(state.hub.storage[ruin.salvageItem] || 0, beforeSalvage + milestoneCache, ruin.id);
    assert.equal(ruin.choice, "survey", ruin.id);
    assert.equal(discoverRuin(state, ruin.id, "recover"), false, ruin.id);
  }

  assert.equal(state.research.archaeologyData, ruins.length);
  assert.deepEqual([...state.research.surveyedBiomes].sort(), ["carbon_basin", "copper_dunes", "rustlands", "silicon_highlands", "volcanic_rift"]);
  assert.equal(state.research.allBiomesSurveyRewardClaimed, true);
  assert.equal(state.hub.storage.crystal_core, 1);
  assert.ok(state.credits > initialCredits + 300);
});


test("material recovery at all five biome ruins grants the configured salvage", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;
  const ruins = [...state.ruins];

  for (const ruin of ruins) {
    state.player.x = ruin.x + 0.5;
    state.player.y = ruin.y + 0.5;
    const beforeCredits = state.credits;
    const beforeSalvage = state.hub.storage[ruin.salvageItem] || 0;

    assert.equal(discoverRuin(state, ruin.id, "recover"), true, ruin.id);
    assert.equal(state.credits, beforeCredits + ruin.rewardCredits, ruin.id);
    assert.equal(state.hub.storage[ruin.salvageItem], beforeSalvage + ruin.salvageQuantity, ruin.id);
    assert.equal(ruin.choice, "recover", ruin.id);
    assert.equal(discoverRuin(state, ruin.id, "survey"), false, ruin.id);
  }
});

test("ruin discovery choice and reward state survive save/load without reopening the site", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  try {
    const state = createInitialState();
    const ruin = state.ruins.find((item) => item.id === "ruin_silicon_lab");
    state.zones.find((zone) => zone.id === "north_silicon_zone").unlocked = true;
    state.player.x = ruin.x + 0.5;
    state.player.y = ruin.y + 0.5;
    const creditsBefore = state.credits;
    assert.equal(discoverRuin(state, ruin.id, "survey"), true);
    assert.equal(saveGame(state, 1), true);

    const restored = loadGame(1);
    assert.ok(restored);
    const restoredRuin = restored.ruins.find((item) => item.id === ruin.id);
    assert.equal(restoredRuin.discovered, true);
    assert.equal(restoredRuin.choice, "survey");
    assert.equal(restored.credits, creditsBefore + Math.round(ruin.rewardCredits * 1.5));
    assert.equal(restored.research.archaeologyData, 1);
    assert.equal(discoverRuin(restored, ruin.id, "recover"), false);
    assert.equal(restored.research.archaeologyData, 1);
    clearSave(1);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});


test("volcanic terrain is safe outside authored lava features", () => {
  const state = createInitialState();
  const volcano = state.zones.find((zone) => zone.id === "deep_volcano_zone");
  volcano.unlocked = true;

  assert.equal(getPlayerTerrainSpeedMultiplier(state, 70.5, 66.5), 1);
  state.research.unlocked.thermal_suit = true;
  assert.equal(getPlayerTerrainSpeedMultiplier(state, 28.5, 20.5), 1);
});


test("biome weather modifiers are separate from authored physical terrain features", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;

  const rustlands = [12.5, 12.5];
  const copperDunes = [62.5, 20.5];
  const siliconHighlands = [30.5, 8.5];
  const carbonBasin = [14.5, 64.5];
  const volcanicRift = [70.5, 66.5];

  assert.equal(getPlayerTerrainSpeedMultiplier(state, ...rustlands), 1, "rustlands ground is not divided into arbitrary speed tiles");
  assert.equal(getPlayerTerrainSpeedMultiplier(state, ...copperDunes), 1, "copper sand effects will use continuous terrain features");
  assert.equal(getPlayerTerrainSpeedMultiplier(state, ...siliconHighlands), 1, "crystal plates are authored as continuous features");
  assert.equal(getPlayerTerrainSpeedMultiplier(state, ...carbonBasin), 1, "peat bogs will use continuous feature geometry");
  assert.equal(getPlayerTerrainSpeedMultiplier(state, ...volcanicRift), 1, "volcanic biome itself is not a hazard tile");

  state.research.unlocked.thermal_suit = true;
  assert.equal(getPlayerTerrainSpeedMultiplier(state, ...volcanicRift), 1, "thermal suit has no artificial tile penalty to remove");

  state.environment.weather = "wind";
  assert.ok(Math.abs(getPlayerTerrainSpeedMultiplier(state, ...copperDunes) - 0.94) < 1e-9, "wind affects the copper dunes biome without tile artifacts");
  assert.equal(getPlayerTerrainSpeedMultiplier(state, ...rustlands), 1, "wind does not alter rustlands");

  state.environment.weather = "rain";
  assert.ok(Math.abs(getPlayerTerrainSpeedMultiplier(state, ...rustlands) - 0.96) < 1e-9, "rain affects rustlands as a biome-wide weather modifier");
  assert.ok(Math.abs(getPlayerTerrainSpeedMultiplier(state, ...carbonBasin) - 0.92) < 1e-9, "rain affects carbon basin without tile-based peat patches");
  assert.equal(getPlayerTerrainSpeedMultiplier(state, ...siliconHighlands), 1, "rain does not alter silicon highlands");

  state.environment.weather = "storm";
  assert.ok(Math.abs(getPlayerTerrainSpeedMultiplier(state, ...siliconHighlands) - 0.9) < 1e-9, "storms affect silicon highlands without tile-based crystal plates");
  state.research.unlocked.thermal_suit = false;
  assert.ok(Math.abs(getPlayerTerrainSpeedMultiplier(state, ...volcanicRift) - 0.9) < 1e-9, "ash storm affects the volcanic biome without making every tile a lava hazard");
  state.research.unlocked.thermal_suit = true;
  assert.equal(getPlayerTerrainSpeedMultiplier(state, ...volcanicRift), 0.9, "ash-storm traversal drag remains after thermal suit research");
});


test("salvage expedition uses its own costs, rewards and rain risk", () => {
  const state = createInitialState();
  state.player.x = state.expeditionPad.x + 0.5; state.player.y = state.expeditionPad.y + 0.5;
  state.launchPad.completed = true;
  state.research.unlocked.thermal_suit = true;
  state.research.archaeologyData = 2;
  state.environment.weather = "rain";
  state.hub.storage.fuel = 3;
  state.hub.storage.wire_coil = 2;
  const credits = state.credits;
  assert.equal(startExpedition(state, "salvage"), true);
  assert.equal(state.expeditionPad.mission.remaining, 90);
  assert.equal(state.expeditionPad.mission.riskPenalty, 0.2);
  assert.equal(state.hub.storage.fuel, 0);
  assert.equal(advanceExpedition(state, 90), true);
  assert.equal(claimExpeditionReward(state), true);
  assert.equal(state.hub.storage.iron_plate, 4);
  assert.equal(state.hub.storage.copper_ingot, 3);
  assert.equal(state.credits, credits + 88);
  assert.equal(state.expeditionPad.mission.lastMissionId, "salvage");
});

test("crystal survey requires its biome and grants archive data with storm-adjusted rewards", () => {
  const state = createInitialState();
  state.player.x = state.expeditionPad.x + 0.5; state.player.y = state.expeditionPad.y + 0.5;
  state.launchPad.completed = true;
  state.research.unlocked.thermal_suit = true;
  state.research.archaeologyData = 2;
  state.environment.weather = "storm";
  state.hub.storage.fuel = 5;
  state.hub.storage.wire_coil = 3;
  assert.equal(startExpedition(state, "survey"), false);
  assert.equal(state.hub.storage.fuel, 5);
  const siliconZone = state.zones.find((zone) => zone.biome === "silicon_highlands");
  assert.ok(siliconZone);
  siliconZone.unlocked = true;
  const credits = state.credits;
  assert.equal(startExpedition(state, "survey"), true);
  assert.equal(state.expeditionPad.mission.remaining, 160);
  assert.equal(state.expeditionPad.mission.riskPenalty, 0.15);
  assert.equal(advanceExpedition(state, 160), true);
  assert.equal(claimExpeditionReward(state), true);
  assert.equal(state.hub.storage.silicon_wafer, 2);
  assert.equal(state.hub.storage.crystal_core, 1);
  assert.equal(state.research.archaeologyData, 3);
  assert.equal(state.credits, credits + 221);
  assert.equal(state.expeditionPad.mission.lastMissionId, "survey");
});

test("unknown expedition contracts do not consume supplies", () => {
  const state = createInitialState();
  state.player.x = state.expeditionPad.x + 0.5; state.player.y = state.expeditionPad.y + 0.5;
  state.launchPad.completed = true;
  state.research.unlocked.thermal_suit = true;
  state.research.archaeologyData = 2;
  state.hub.storage.fuel = 10;
  state.hub.storage.wire_coil = 10;
  assert.equal(startExpedition(state, "unknown_contract"), false);
  assert.equal(state.hub.storage.fuel, 10);
  assert.equal(state.hub.storage.wire_coil, 10);
});


test("colony recruitment respects housing and credits and professions can be reassigned", () => {
  const state = createInitialState();
  assert.equal(state.colony.colonists.length, 1);
  assert.equal(recruitColonist(state), true);
  assert.equal(state.credits, 10);
  assert.equal(state.colony.colonists.length, 2);
  assert.equal(assignColonistProfession(state, "colonist-2", "miner"), true);
  assert.equal(state.colony.colonists[1].profession, "miner");
  assert.equal(recruitColonist(state), false);
  assert.equal(state.colony.colonists.length, 2);
});

test("botanists produce rations and colony upkeep improves morale when food is sufficient", () => {
  const state = createInitialState();
  const startingRations = state.colony.rations;
  const startingMorale = state.colony.morale;
  advanceColony(state, 60);
  assert.equal(state.colony.rations, startingRations + 1);
  assert.equal(state.colony.morale, startingMorale + 3);
  assert.equal(state.colony.colonists[0].morale, 85);
});

test("food shortages lower colony morale and engineers repair damaged machines", () => {
  const state = createInitialState();
  state.colony.rations = 0;
  state.colony.colonists[0].profession = "engineer";
  state.colony.colonists.push({ id: "healthy-engineer", name: "Technik", profession: "engineer", morale: 82 });
  state.placedBuildings.push({ id: "test-smelter", type: "smelter", durability: 50 });
  assert.equal(assignColonistWorkplace(state, state.colony.colonists[0].id, "test-smelter"), true);
  assert.equal(assignColonistWorkplace(state, "healthy-engineer", "test-smelter"), true);
  advanceColony(state, 60);
  assert.equal(state.colony.rations, 0);
  assert.equal(state.colony.morale, 76);
  assert.equal(state.colony.colonists[0].morale, 74);
  assert.ok(state.placedBuildings[0].durability > 50);
});

test("colony population, assignments and supplies survive save and load", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  try {
    const state = createInitialState();
    state.colony.colonists.push({ id: "colonist-2", name: "Tomas", profession: "engineer", morale: 63 });
    state.colony.rations = 17;
    state.colony.morale = 69;
    assert.equal(saveGame(state, 1), true);
    const restored = loadGame(1);
    assert.equal(restored.colony.colonists.length, 2);
    assert.equal(restored.colony.colonists[1].profession, "engineer");
    assert.equal(restored.colony.colonists[1].morale, 63);
    assert.equal(restored.colony.rations, 17);
    assert.equal(restored.colony.morale, 69);
    clearSave(1);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});


test("colony habitat expansion consumes its materials and adds two housing slots", () => {
  const state = createInitialState();
  state.credits = 500;
  state.hub.storage.iron_plate = 6;
  state.hub.storage.wire_coil = 4;
  assert.equal(expandColonyHousing(state), true);
  assert.equal(state.colony.housing, 5);
  assert.equal(state.credits, 320);
  assert.equal(state.hub.storage.iron_plate, 0);
  assert.equal(state.hub.storage.wire_coil, 0);
  assert.equal(expandColonyHousing(state), false);
  assert.equal(state.colony.housing, 5);
});


test("service drones can be purchased, assigned and autonomously repair machinery", () => {
  const state = createInitialState();
  state.credits = 500;
  state.hub.storage.wire_coil = 2;
  state.hub.storage.power_coil = 1;
  state.placedBuildings.push({ id: "drone-test-smelter", type: "smelter", x: 13, y: 13, durability: 50 });
  assert.equal(purchaseServiceDrone(state), true);
  assert.equal(state.credits, 280);
  assert.equal(assignServiceDrone(state, "drone-1", "drone-test-smelter"), true);
  advanceServiceDrones(state, 10);
  assert.ok(state.placedBuildings[0].durability > 50);
  assert.ok(state.drones.units[0].battery < 100);
  assert.equal(assignServiceDrone(state, "drone-1", "missing-building"), false);
});

test("factory blueprints preserve layout and deploy atomically at a valid location", () => {
  const state = createInitialState();
  state.credits = 500;
  state.research.unlocked.basic_automation = true;
  state.placedBuildings.push({ id: "bp-source-smelter", type: "smelter", x: 13, y: 13, dir: { dx: 0, dy: 1 }, recipeId: null });
  state.placedBuildings.push({ id: "bp-source-belt", type: "belt", x: 15, y: 13, dir: { dx: 1, dy: 0 }, recipeId: null });
  assert.equal(saveFactoryBlueprint(state, "Základná linka"), true);
  const blueprint = state.blueprints[0];
  assert.equal(blueprint.buildings.length, 2);
  assert.equal(blueprint.width, 3);
  state.zones.find((zone) => zone.id === "south_industrial_zone").unlocked = true;
  assert.equal(deployFactoryBlueprint(state, blueprint.id, 20, 41), true, `Blueprint deploy rejected: ${state.statusMessage}; unlocked=${state.zones.filter((zone) => zone.unlocked).map((zone) => zone.id).join(",")}`);
  assert.equal(state.placedBuildings.length, 4);
  assert.equal(state.credits, 335);
  assert.equal(state.placedBuildings[2].x, 20);
  assert.equal(state.placedBuildings[2].y, 41);
  assert.equal(state.placedBuildings[3].x, 22);
  const countBefore = state.placedBuildings.length;
  assert.equal(deployFactoryBlueprint(state, blueprint.id, 20, 41), false);
  assert.equal(state.placedBuildings.length, countBefore);
});

test("drone assignments and factory blueprints survive save and load", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  try {
    const state = createInitialState();
    state.drones.units.push({ id: "drone-1", name: "Servisný dron 1", targetBuildingId: "smelter-1", battery: 62, timer: 4 });
    state.blueprints.push({ id: "bp-1", name: "Test linka", width: 1, height: 1, buildings: [{ type: "smelter", dx: 0, dy: 0, dir: { dx: 1, dy: 0 }, recipeId: null }] });
    assert.equal(saveGame(state, 1), true);
    const restored = loadGame(1);
    assert.equal(restored.drones.units[0].targetBuildingId, "smelter-1");
    assert.equal(restored.drones.units[0].battery, 62);
    assert.equal(restored.blueprints[0].name, "Test linka");
    assert.equal(restored.blueprints[0].buildings[0].type, "smelter");
    clearSave(1);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});


test("logistics drones transfer selected stock from a local warehouse to the HUB", () => {
  const state = createInitialState();
  state.credits = 500;
  state.hub.storage.wire_coil = 2;
  state.hub.storage.power_coil = 1;
  state.research.unlocked.basic_automation = true;
  const warehouse = { id: "logistics-warehouse", type: "storage", x: 13, y: 13, storage: { iron_plate: 12, copper_ingot: 3 } };
  state.placedBuildings.push(warehouse);
  assert.equal(purchaseServiceDrone(state), true);
  assert.equal(assignLogisticsDrone(state, "drone-1", warehouse.id, "iron_plate"), true);
  advanceDroneLogistics(state, 5);
  assert.equal(state.hub.storage.iron_plate || 0, 0);
  advanceDroneLogistics(state, 5);
  assert.equal(warehouse.storage.iron_plate, 7);
  assert.equal(state.hub.storage.iron_plate, 5);
  assert.equal(state.drones.units[0].battery, 95);
  assert.equal(assignLogisticsDrone(state, "drone-1", "missing-storage", "iron_plate"), false);
});

test("only one logistics drone may handle the same warehouse item and assignments persist", () => {
  const state = createInitialState();
  state.credits = 1000;
  state.hub.storage.wire_coil = 4;
  state.hub.storage.power_coil = 2;
  const warehouse = { id: "shared-warehouse", type: "storage", x: 13, y: 13, storage: { iron_plate: 10 } };
  state.placedBuildings.push(warehouse);
  assert.equal(purchaseServiceDrone(state), true);
  assert.equal(purchaseServiceDrone(state), true);
  assert.equal(assignLogisticsDrone(state, "drone-1", warehouse.id, "iron_plate"), true);
  assert.equal(assignLogisticsDrone(state, "drone-2", warehouse.id, "iron_plate"), false);
  state.drones.units[0].mode = "logistics";
  assert.equal(saveGame(state, 1), true);
  const restored = loadGame(1);
  assert.equal(restored.drones.units[0].mode, "logistics");
  assert.equal(restored.drones.units[0].targetBuildingId, warehouse.id);
  assert.equal(restored.drones.units[0].itemId, "iron_plate");
  clearSave(1);
});


test("production drones replenish only valid machine inputs from warehouses", () => {
  const state = createInitialState();
  state.credits = 500;
  state.hub.storage.wire_coil = 2;
  state.hub.storage.power_coil = 1;
  const warehouse = { id: "supply-warehouse", type: "storage", x: 13, y: 13, storage: { iron_ore: 12, copper_ore: 8 } };
  const smelter = { id: "supply-smelter", type: "smelter", x: 15, y: 13, inputs: {}, outputs: {} };
  state.placedBuildings.push(warehouse, smelter);
  assert.equal(purchaseServiceDrone(state), true);
  assert.equal(assignProductionDrone(state, "drone-1", warehouse.id, smelter.id, "iron_ore"), true);
  advanceDroneLogistics(state, 5);
  assert.equal(smelter.inputs.iron_ore || 0, 0);
  advanceDroneLogistics(state, 5);
  assert.equal(warehouse.storage.iron_ore, 7);
  assert.equal(smelter.inputs.iron_ore, 5);
  assert.equal(state.hub.storage.iron_ore || 0, 0);
  assert.equal(state.drones.units[0].battery, 95);
  assert.equal(assignProductionDrone(state, "drone-1", warehouse.id, smelter.id, "copper_ingot"), false);
});

test("production supply is exclusive per machine input and survives save migration", () => {
  const state = createInitialState();
  state.credits = 1000;
  state.hub.storage.wire_coil = 4;
  state.hub.storage.power_coil = 2;
  const warehouse = { id: "supply-warehouse-2", type: "storage", x: 13, y: 13, storage: { copper_ingot: 10 } };
  const assembler = { id: "supply-assembler", type: "assembler", x: 15, y: 13, recipeId: "wire_coil", inputs: {}, outputs: {} };
  state.placedBuildings.push(warehouse, assembler);
  assert.equal(purchaseServiceDrone(state), true);
  assert.equal(purchaseServiceDrone(state), true);
  assert.equal(assignProductionDrone(state, "drone-1", warehouse.id, assembler.id, "copper_ingot"), true);
  assert.equal(assignProductionDrone(state, "drone-2", warehouse.id, assembler.id, "copper_ingot"), false);
  assert.equal(saveGame(state, 1), true);
  const restored = loadGame(1);
  assert.equal(restored.drones.units[0].mode, "supply");
  assert.equal(restored.drones.units[0].sourceStorageId, warehouse.id);
  assert.equal(restored.drones.units[0].targetBuildingId, assembler.id);
  assert.equal(restored.drones.units[0].itemId, "copper_ingot");
  clearSave(1);
});


test("botanists stock packaged rations and colony drones deliver them to the ration reserve", () => {
  const state = createInitialState();
  state.credits = 500;
  state.hub.storage.wire_coil = 2;
  state.hub.storage.power_coil = 1;
  const warehouse = { id: "colony-food-warehouse", type: "storage", x: 12, y: 12, storage: {} };
  state.placedBuildings.push(warehouse);
  assert.equal(purchaseServiceDrone(state), true);
  const initialRations = state.colony.rations;
  advanceColony(state, 30);
  assert.equal(warehouse.storage.ration_pack, 1);
  assert.equal(state.colony.rations, initialRations);
  assert.equal(assignColonySupplyDrone(state, "drone-1", warehouse.id), true);
  advanceDroneLogistics(state, 5);
  assert.equal(warehouse.storage.ration_pack, 1);
  advanceDroneLogistics(state, 5);
  assert.equal(warehouse.storage.ration_pack, 0);
  assert.equal(state.colony.rations, initialRations + 1);
  assert.equal(state.drones.units[0].mode, "colony_supply");
  assert.equal(state.drones.units[0].battery, 95);
});

test("colony supply drones reject missing colonies and preserve their route in saves", () => {
  const state = createInitialState();
  state.credits = 500;
  state.hub.storage.wire_coil = 2;
  state.hub.storage.power_coil = 1;
  const warehouse = { id: "colony-food-warehouse-2", type: "storage", x: 12, y: 12, storage: { ration_pack: 5 } };
  state.placedBuildings.push(warehouse);
  assert.equal(purchaseServiceDrone(state), true);
  assert.equal(assignColonySupplyDrone(state, "drone-1", warehouse.id), true);
  assert.equal(saveGame(state, 1), true);
  const restored = loadGame(1);
  assert.equal(restored.drones.units[0].mode, "colony_supply");
  assert.equal(restored.drones.units[0].sourceStorageId, warehouse.id);
  assert.equal(restored.drones.units[0].itemId, "ration_pack");
  clearSave(1);
});

test("miners and technicians can be assigned only to matching machines", () => {
  const state = createInitialState();
  state.placedBuildings.push({ id: "drill-a", type: "miner" }, { id: "smelter-a", type: "smelter" });
  state.colony.colonists.push({ id: "worker-miner", name: "Baník", profession: "miner", morale: 82 }, { id: "worker-tech", name: "Technik", profession: "technician", morale: 82 });
  assert.equal(assignColonistWorkplace(state, "worker-miner", "drill-a"), true);
  assert.equal(assignColonistWorkplace(state, "worker-tech", "smelter-a"), true);
  assert.equal(assignColonistWorkplace(state, "worker-miner", "smelter-a"), false);
  assert.equal(assignColonistWorkplace(state, "worker-tech", "drill-a"), false);
  assert.equal(assignColonistWorkplace(state, "worker-tech", ""), true);
  assert.equal(state.colony.colonists.find((c) => c.id === "worker-tech").workBuildingId, null);
});

test("colonist workplace assignment survives save and load", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) };
  try {
    const state = createInitialState();
    state.placedBuildings.push({ id: "persistent-smelter", type: "smelter" });
    state.colony.colonists.push({ id: "persistent-tech", name: "Technik", profession: "technician", morale: 82 });
    assert.equal(assignColonistWorkplace(state, "persistent-tech", "persistent-smelter"), true);
    assert.equal(saveGame(state, 1), true);
    const restored = loadGame(1);
    assert.equal(restored.colony.colonists.find((c) => c.id === "persistent-tech").workBuildingId, "persistent-smelter");
    clearSave(1);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

test("engineers repair only their assigned maintainable building", () => {
  const state = createInitialState();
  state.colony.colonists[0].profession = "engineer";
  state.placedBuildings.push({ id: "repair-target", type: "smelter", durability: 40 }, { id: "untouched", type: "refinery", durability: 40 });
  assert.equal(assignColonistWorkplace(state, state.colony.colonists[0].id, "repair-target"), true);
  advanceColony(state, 20);
  assert.equal(state.placedBuildings.find((b) => b.id === "repair-target").durability, 40.5);
  assert.equal(state.placedBuildings.find((b) => b.id === "untouched").durability, 40);
  assert.equal(assignColonistWorkplace(state, state.colony.colonists[0].id, "missing-building"), false);
});


test("technician output bonus is local to the assigned smelter, refinery or assembler", () => {
  const state = createInitialState();
  const smelter = { id: "smelter-a", type: "smelter" };
  const refinery = { id: "refinery-a", type: "refinery" };
  const assembler = { id: "assembler-a", type: "assembler" };
  state.placedBuildings.push(smelter, refinery, assembler);
  state.colony.colonists.push(
    { id: "tech-a", name: "Technik A", profession: "technician", workBuildingId: smelter.id, morale: 82 },
    { id: "tech-b", name: "Technik B", profession: "technician", workBuildingId: smelter.id, morale: 82 },
    { id: "tech-c", name: "Technik C", profession: "technician", workBuildingId: refinery.id, morale: 82 }
  );
  assert.equal(getTechnicianProductionMultiplier(state, smelter), 1.10);
  assert.equal(getTechnicianProductionMultiplier(state, refinery), 1.05);
  assert.equal(getTechnicianProductionMultiplier(state, assembler), 1);
  assert.equal(getTechnicianProductionMultiplier(state, { id: "drill-a", type: "miner" }), 1);
});


test("copper and carbon expedition contracts require their own unlocked biomes", () => {
  const state = createInitialState();
  state.player.x = state.expeditionPad.x + 0.5; state.player.y = state.expeditionPad.y + 0.5;
  state.launchPad.completed = true;
  state.research.unlocked.thermal_suit = true;
  state.research.archaeologyData = 2;
  state.hub.storage.fuel = 8;
  state.hub.storage.wire_coil = 5;

  assert.equal(startExpedition(state, "relay"), false);
  assert.equal(startExpedition(state, "deepwell"), false);
  assert.equal(state.hub.storage.fuel, 8);
  assert.equal(state.hub.storage.wire_coil, 5);

  state.zones.find((zone) => zone.biome === "copper_dunes").unlocked = true;
  assert.equal(startExpedition(state, "relay"), true);
  assert.equal(state.expeditionPad.mission.remaining, 105);
  assert.equal(advanceExpedition(state, 105), true);
  assert.equal(claimExpeditionReward(state), true);
  assert.equal(state.hub.storage.copper_ingot, 5);
  assert.equal(state.research.expeditionsCompleted.copper_dunes, 1);

  state.zones.find((zone) => zone.biome === "carbon_basin").unlocked = true;
  state.hub.storage.fuel = 5;
  state.hub.storage.wire_coil = 3;
  assert.equal(startExpedition(state, "deepwell"), true);
  assert.equal(state.expeditionPad.mission.remaining, 140);
  assert.equal(advanceExpedition(state, 140), true);
  assert.equal(claimExpeditionReward(state), true);
  assert.equal(state.hub.storage.fuel, 6);
  assert.equal(state.hub.storage.crystal_core, 1);
  assert.equal(state.research.expeditionsCompleted.carbon_basin, 1);
  assert.equal(state.research.expeditionsTotal, 2);
});

test("expedition biome requirement is validated before consuming any supplies", () => {
  const state = createInitialState();
  state.player.x = state.expeditionPad.x + 0.5; state.player.y = state.expeditionPad.y + 0.5;
  state.launchPad.completed = true;
  state.research.unlocked.thermal_suit = true;
  state.research.archaeologyData = 2;
  state.hub.storage.fuel = 4;
  state.hub.storage.wire_coil = 4;
  assert.equal(startExpedition(state, "signal"), false);
  assert.equal(state.hub.storage.fuel, 4);
  assert.equal(state.hub.storage.wire_coil, 4);
});


test("expedition catalog covers all five biomes with one distinct local contract each", async () => {
  const { EXPEDITION_MISSIONS } = await import("../Core/simulation.js");
  const biomes = Object.values(EXPEDITION_MISSIONS).map((mission) => mission.biome);
  assert.deepEqual([...new Set(biomes)].sort(), ["carbon_basin", "copper_dunes", "rustlands", "silicon_highlands", "volcanic_rift"]);
  for (const mission of Object.values(EXPEDITION_MISSIONS)) {
    assert.equal(mission.requiredBiome, mission.biome);
    assert.ok(mission.duration > 0);
    assert.ok(Object.keys(mission.costs).length > 0);
    assert.ok(Object.keys(mission.rewards).length > 0);
  }
});

test("copper and carbon missions snapshot their own weather risks", () => {
  const state = createInitialState();
  state.player.x = state.expeditionPad.x + 0.5; state.player.y = state.expeditionPad.y + 0.5;
  state.launchPad.completed = true;
  state.research.unlocked.thermal_suit = true;
  state.research.archaeologyData = 2;
  state.zones.find((zone) => zone.biome === "copper_dunes").unlocked = true;
  state.hub.storage.fuel = 3;
  state.hub.storage.wire_coil = 2;
  state.environment.weather = "wind";
  assert.equal(startExpedition(state, "relay"), true);
  assert.equal(state.expeditionPad.mission.riskPenalty, 0.18);
  state.environment.weather = "clear";
  assert.equal(state.expeditionPad.mission.dispatchWeather, "wind");
  assert.equal(state.expeditionPad.mission.riskPenalty, 0.18);
});


test("surveying a biome ruin unlocks its persistent signature-resource yield bonus", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;
  const nickel = state.deposits.find((deposit) => deposit.item === "nickel_ore");
  const malachite = state.deposits.find((deposit) => deposit.item === "malachite");
  assert.equal(getBiomeMiningMultiplier(state, nickel), 1.25);
  assert.equal(getBiomeMiningMultiplier(state, malachite), 1.25);
  const rustRuin = state.ruins.find((ruin) => ruin.biome === "rustlands");
  state.player.x = rustRuin.x + 0.5;
  state.player.y = rustRuin.y + 0.5;
  assert.equal(discoverRuin(state, rustRuin.id, "survey"), true);
  assert.ok(state.research.surveyedBiomes.includes("rustlands"));
  assert.equal(getBiomeMiningMultiplier(state, nickel), 1.3125);
  assert.equal(getBiomeMiningMultiplier(state, malachite), 1.25);
  const copperRuin = state.ruins.find((ruin) => ruin.biome === "copper_dunes");
  state.player.x = copperRuin.x + 0.5;
  state.player.y = copperRuin.y + 0.5;
  assert.equal(discoverRuin(state, copperRuin.id, "survey"), true);
  assert.equal(getBiomeMiningMultiplier(state, malachite), 1.3125);
});


test("ruin saves restore discovery choices but never override authoritative site data", () => {
  const state = createInitialState();
  const ruin = state.ruins.find((item) => item.id === "ruin_silicon_lab");
  ruin.discovered = true;
  ruin.choice = "survey";
  ruin.x = 999;
  ruin.y = 998;
  ruin.rewardCredits = 99999;
  ruin.salvageItem = "uranium_cell";
  ruin.salvageQuantity = 99;
  const forged = state.ruins.find((item) => item.id === "ruin_copper_relay");
  forged.discovered = "true";
  forged.choice = "destroy";

  assert.equal(saveGame(state, 1), true);
  const restored = loadGame(1);
  const restoredLab = restored.ruins.find((item) => item.id === "ruin_silicon_lab");
  const restoredRelay = restored.ruins.find((item) => item.id === "ruin_copper_relay");

  assert.equal(restoredLab.discovered, true);
  assert.equal(restoredLab.choice, "survey");
  assert.equal(restoredLab.x, 40);
  assert.equal(restoredLab.y, 7);
  assert.equal(restoredLab.rewardCredits, 100);
  assert.equal(restoredLab.salvageItem, "silicon_wafer");
  assert.equal(restoredLab.salvageQuantity, 2);
  assert.equal(restoredRelay.discovered, false);
  assert.equal(restoredRelay.choice, null);
  clearSave(1);
});


test("exploration reveals only unlocked tiles and persists across save/load", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = false;
  const startingZone = state.zones[0];
  startingZone.unlocked = true;
  const lockedZone = state.zones.find((zone) => zone.id !== startingZone.id);
  // Reveal from the actual Rustlands starter plateau, not the geometric
  // center of the minimap rectangle (which can belong to another biome).
  const revealX = 12.5;
  const revealY = 12.5;

  const added = revealExploredTiles(state, revealX, revealY, 2.5);
  assert.ok(added > 0);
  assert.ok(isTileExplored(state, Math.floor(revealX), Math.floor(revealY)), `Reveal missed starter tile; added=${added}; explored=${JSON.stringify(state.exploredTiles)}; unlocked=${isTileUnlocked(state, Math.floor(revealX), Math.floor(revealY))}`);
  assert.equal(isTileUnlocked(state, Math.floor(revealX), Math.floor(revealY)), true);

  if (lockedZone) {
    const lockedX = Math.floor((lockedZone.x1 + lockedZone.x2) / 2);
    const lockedY = Math.floor((lockedZone.y1 + lockedZone.y2) / 2);
    assert.equal(isTileUnlocked(state, lockedX, lockedY), false);
    assert.equal(isTileExplored(state, lockedX, lockedY), false);
  }

  assert.equal(revealExploredTiles(state, revealX, revealY, 2.5), 0);
  assert.equal(saveGame(state, 5), true);
  const restored = loadGame(5);
  assert.ok(restored);
  assert.deepEqual(restored.exploredTiles, state.exploredTiles);
  assert.equal(isTileExplored(restored, Math.floor(revealX), Math.floor(revealY)), true);
  clearSave(5);
});

test("legacy saves without explored tiles normalize to an empty discovery map", () => {
  const state = createInitialState();
  const normalized = { ...state };
  delete normalized.exploredTiles;
  assert.equal(saveGame(normalized, 4), true);
  const restored = loadGame(4);
  assert.ok(restored);
  assert.deepEqual(restored.exploredTiles, []);
  clearSave(4);
});


test("all five authored ruins grant their configured recovery rewards exactly once", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;
  const expected = [
    ["ruin_rust_archive", "iron_plate", 2],
    ["ruin_copper_relay", "wire_coil", 2],
    ["ruin_silicon_lab", "silicon_wafer", 2],
    ["ruin_carbon_pump", "fuel", 2],
    ["ruin_volcanic_vault", "crystal_core", 1]
  ];
  for (const [ruinId, itemId, quantity] of expected) {
    const ruin = state.ruins.find((entry) => entry.id === ruinId);
    assert.ok(ruin, `${ruinId}: ruina musí existovať`);
    state.player.x = ruin.x + 0.5;
    state.player.y = ruin.y + 0.5;
    const creditsBefore = state.credits;
    const stockBefore = Number(state.hub.storage[itemId]) || 0;
    assert.equal(discoverRuin(state, ruinId, "recover"), true);
    assert.equal(state.credits, creditsBefore + ruin.rewardCredits);
    assert.equal(state.hub.storage[itemId], stockBefore + quantity);
    assert.equal(ruin.discovered, true);
    assert.ok(state.research.biomeStoryClues.length > 0);
    assert.equal(discoverRuin(state, ruinId, "recover"), false);
    assert.equal(state.credits, creditsBefore + ruin.rewardCredits);
    assert.equal(state.hub.storage[itemId], stockBefore + quantity);
  }
});

test("surveying all five ruins records every biome and grants the map milestone only once", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;
  const expected = [
    ["ruin_rust_archive", "rustlands"],
    ["ruin_copper_relay", "copper_dunes"],
    ["ruin_silicon_lab", "silicon_highlands"],
    ["ruin_carbon_pump", "carbon_basin"],
    ["ruin_volcanic_vault", "volcanic_rift"]
  ];
  const initialCredits = state.credits;
  let expectedCredits = initialCredits;
  for (const [ruinId, biomeId] of expected) {
    const ruin = state.ruins.find((entry) => entry.id === ruinId);
    state.player.x = ruin.x + 0.5;
    state.player.y = ruin.y + 0.5;
    assert.equal(discoverRuin(state, ruinId, "survey"), true);
    expectedCredits += Math.round(ruin.rewardCredits * 1.5);
    assert.ok(state.research.surveyedBiomes.includes(biomeId));
    assert.equal(state.research.archaeologyData, state.research.surveyedBiomes.length);
    assert.equal(ruin.choice, "survey");
  }
  assert.equal(state.research.surveyedBiomes.length, 5);
  assert.equal(state.research.allBiomesSurveyRewardClaimed, true);
  assert.equal(state.credits, expectedCredits + 300);
  assert.equal(state.hub.storage.crystal_core, 1);
  const creditsAfterMilestone = state.credits;
  assert.equal(discoverRuin(state, "ruin_volcanic_vault", "survey"), false);
  assert.equal(state.credits, creditsAfterMilestone);
  assert.equal(state.hub.storage.crystal_core, 1);
});
