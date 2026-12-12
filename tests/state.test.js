import test from "node:test";
import assert from "node:assert/strict";

class MemoryStorage {
  constructor() {
    this.data = new Map();
    this.failKey = null;
  }
  getItem(key) {
    return this.data.has(key) ? this.data.get(key) : null;
  }
  setItem(key, value) {
    if (key === this.failKey) throw new Error("Simulated storage failure");
    this.data.set(key, String(value));
  }
  removeItem(key) {
    this.data.delete(key);
  }
  clear() {
    this.data.clear();
  }
}

globalThis.localStorage = new MemoryStorage();

const stateModule = await import("../Core/state.js");
const { createInitialState, saveGame, loadGame, SAVE_KEY_A, SAVE_KEY_B } = stateModule;
const { getBiomeRegionAt, PLANETS } = await import("../Data/planets.js");

test("alternates A/B slots and increments the save sequence", () => {
  localStorage.clear();
  const state = createInitialState();
  state.credits = 210;

  assert.equal(saveGame(state), true);
  const first = JSON.parse(localStorage.getItem(SAVE_KEY_A));
  assert.equal(first.sequence, 1);
  assert.equal(localStorage.getItem(SAVE_KEY_B), null);

  state.credits = 345;
  assert.equal(saveGame(state), true);
  const second = JSON.parse(localStorage.getItem(SAVE_KEY_B));
  assert.equal(second.sequence, 2);
  assert.equal(loadGame().credits, 345);
});

test("persists the current world layout version without repeating map migration on reload", () => {
  localStorage.clear();
  const state = createInitialState();
  assert.equal(saveGame(state), true);

  const envelope = JSON.parse(localStorage.getItem(SAVE_KEY_A));
  assert.equal(envelope.payload.worldLayoutVersion, state.worldLayoutVersion);

  const restored = loadGame();
  assert.equal(restored.worldLayoutVersion, state.worldLayoutVersion);
  assert.doesNotMatch(restored.statusMessage, /dostal nové rozloženie/i);
});

test("recovers the previous valid slot when the newest slot is corrupt", () => {
  localStorage.clear();
  const state = createInitialState();
  state.credits = 125;
  assert.equal(saveGame(state), true);

  state.credits = 999;
  assert.equal(saveGame(state), true);
  localStorage.setItem(SAVE_KEY_B, "{corrupt json");

  const restored = loadGame();
  assert.ok(restored);
  assert.equal(restored.credits, 125);
  assert.match(restored.statusMessage, /záložná pozícia/i);
});

test("a failed write does not damage the last valid save", () => {
  localStorage.clear();
  const state = createInitialState();
  state.credits = 180;
  assert.equal(saveGame(state), true);
  const previous = localStorage.getItem(SAVE_KEY_A);

  state.credits = 500;
  localStorage.failKey = SAVE_KEY_B;
  assert.equal(saveGame(state), false);
  localStorage.failKey = null;

  assert.equal(localStorage.getItem(SAVE_KEY_A), previous);
  assert.equal(loadGame().credits, 180);
});

test("loads legacy unwrapped v3 saves", () => {
  localStorage.clear();
  const legacy = createInitialState();
  legacy.credits = 275;
  localStorage.setItem(SAVE_KEY_A, JSON.stringify(legacy));

  const restored = loadGame();
  assert.ok(restored);
  assert.equal(restored.credits, 275);
  assert.match(restored.statusMessage, /staršia pozícia/i);
});

test("returns null when both slots are invalid", () => {
  localStorage.clear();
  localStorage.setItem(SAVE_KEY_A, "not-json");
  localStorage.setItem(SAVE_KEY_B, JSON.stringify({ version: 3 }));
  assert.equal(loadGame(), null);
});


test("persists chapter completion flags so reloads cannot replay its credit reward", () => {
  localStorage.clear();
  const state = createInitialState();
  state.campaign.chapterOneCompleted = true;
  state.campaign.chapterOneRewardClaimed = true;
  state.orders.completed = 1;
  state.orders.completedIds = ["composites"];

  assert.equal(saveGame(state), true);
  const restored = loadGame();
  assert.equal(restored.campaign.chapterOneCompleted, true);
  assert.equal(restored.campaign.chapterOneRewardClaimed, true);
  assert.deepEqual(restored.orders.completedIds, ["composites"]);
});

test("migrates older completed chapter-one saves without replaying the reward", () => {
  localStorage.clear();
  const legacy = createInitialState();
  legacy.research.unlocked.basic_automation = true;
  legacy.orders.completed = 1;
  delete legacy.orders.completedIds;
  delete legacy.campaign;
  localStorage.setItem(SAVE_KEY_A, JSON.stringify(legacy));

  const restored = loadGame();
  assert.equal(restored.campaign.chapterOneCompleted, true);
  assert.equal(restored.campaign.chapterOneRewardClaimed, true);
  assert.deepEqual(restored.orders.completedIds, []);
});


test("persists planetary time and weather while migrating old saves", () => {
  localStorage.clear();
  const state = createInitialState();
  state.environment.elapsed = 137.5;
  state.environment.weatherIndex = 2;
  state.environment.weatherRemaining = 31;
  state.environment.weather = "rain";
  assert.equal(saveGame(state), true);
  const restored = loadGame();
  assert.equal(restored.environment.elapsed, 137.5);
  assert.equal(restored.environment.weatherIndex, 2);
  assert.equal(restored.environment.weatherRemaining, 31);
  assert.equal(restored.environment.weather, "rain");

  const legacy = createInitialState();
  delete legacy.environment;
  localStorage.clear();
  localStorage.setItem(SAVE_KEY_A, JSON.stringify(legacy));
  const migrated = loadGame();
  assert.deepEqual(migrated.environment, { elapsed: 0, weatherIndex: 0, weatherRemaining: 78, weather: "clear" });
});


test("persists surveyed biome checklist and the one-time milestone reward flag", () => {
  localStorage.clear();
  const state = createInitialState();
  state.research.surveyedBiomes = ["rustlands", "volcanic_rift", "rustlands"];
  state.research.allBiomesSurveyRewardClaimed = true;
  state.hub.storage.crystal_core = 1;
  assert.equal(saveGame(state), true);
  const restored = loadGame();
  assert.deepEqual(restored.research.surveyedBiomes, ["rustlands", "volcanic_rift"]);
  assert.equal(restored.research.allBiomesSurveyRewardClaimed, true);
  assert.equal(restored.hub.storage.crystal_core, 1);
});

test("migrates older saves without biome survey progress", () => {
  localStorage.clear();
  const legacy = createInitialState();
  delete legacy.research.surveyedBiomes;
  delete legacy.research.allBiomesSurveyRewardClaimed;
  localStorage.setItem(SAVE_KEY_A, JSON.stringify(legacy));
  const restored = loadGame();
  assert.deepEqual(restored.research.surveyedBiomes, []);
  assert.equal(restored.research.allBiomesSurveyRewardClaimed, false);
});


test("persists per-biome expedition completion counters", () => {
  localStorage.clear();
  const state = createInitialState();
  state.research.expeditionsCompleted = { rustlands: 2, copper_dunes: 1, volcanic_rift: -4, unknown: 9 };
  state.research.expeditionsTotal = 3;
  assert.equal(saveGame(state), true);
  const restored = loadGame();
  assert.deepEqual(restored.research.expeditionsCompleted, { rustlands: 2, copper_dunes: 1, volcanic_rift: 0 });
  assert.equal(restored.research.expeditionsTotal, 3);
});


test("restores sector unlock progress without trusting saved zone definitions", () => {
  localStorage.clear();
  const state = createInitialState();
  const east = state.zones.find((zone) => zone.id === "east_copper_zone");
  east.unlocked = true;
  east.x1 = -500;
  east.y1 = -500;
  east.x2 = 500;
  east.y2 = 500;
  east.cost = 0;
  east.biome = "volcanic_rift";
  assert.equal(saveGame(state), true);

  const restored = loadGame();
  const restoredEast = restored.zones.find((zone) => zone.id === "east_copper_zone");
  assert.equal(restoredEast.unlocked, true);
  const authoredEast = PLANETS["aethel-4"].zones.find((zone) => zone.id === "east_copper_zone");
  for (const key of ["x1", "y1", "x2", "y2", "cost", "biome"]) {
    assert.equal(restoredEast[key], authoredEast[key], key + " must come from the authoritative planet definition");
  }
  assert.equal(restored.zones.find((zone) => zone.id === "deep_volcano_zone").unlocked, false);
});


test("migrates default legacy drone labels to named robot callsigns", () => {
  localStorage.clear();
  const state = createInitialState();
  state.drones.units = [
    { id: "drone-1", name: "Servisný dron 1", mode: "repair", battery: 100 },
    { id: "drone-2", name: "Servisný dron 2", mode: "repair", battery: 100 }
  ];
  assert.equal(saveGame(state), true);
  const restored = loadGame();
  assert.deepEqual(restored.drones.units.map((drone) => drone.name), ["ISKRA", "BLIK"]);
});

test("AETHEL-4 starts as an 80x80 map with 13 regions and all five biomes", () => {
  const state = createInitialState();
  assert.equal(state.mapSize, 80);
  assert.equal(state.zones.length, 6);
  assert.ok(state.zones.every((zone) =>
    zone.x1 >= 0 && zone.y1 >= 0 && zone.x2 < 80 && zone.y2 < 80 &&
    zone.x1 <= zone.x2 && zone.y1 <= zone.y2
  ));
  assert.equal(new Set(state.zones.map((zone) => zone.biome)).size, 5);
  assert.equal(state.worldLayoutVersion, 3);
  assert.deepEqual([state.hub.x, state.hub.y], [10, 8]);
  assert.deepEqual([state.furnaceSite.x, state.furnaceSite.y], [14, 8]);
  for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
    assert.ok(getBiomeRegionAt("aethel-4", x, y), `missing world region at ${x},${y}`);
  }
  assert.equal(new Set(Array.from({ length: 80 * 80 }, (_, i) =>
    getBiomeRegionAt("aethel-4", i % 80, Math.floor(i / 80)).id
  )).size, 13);
  assert.ok(state.deposits.every((deposit) => deposit.x >= 0 && deposit.y >= 0 && deposit.x < 80 && deposit.y < 80));
  assert.ok(state.ruins.every((ruin) => ruin.x >= 0 && ruin.y >= 0 && ruin.x < 80 && ruin.y < 80));
  assert.ok(state.player.x >= 0 && state.player.x < 80);
});

test("AETHEL-4 fixed starter structures, ruins and rare veins match their authored regions", () => {
  const state = createInitialState();
  const fixed = [
    state.hub,
    state.furnaceSite,
    state.marketPost,
    state.expeditionPad,
    state.launchPad
  ];
  for (const structure of fixed) {
    const region = getBiomeRegionAt(state.planetId, structure.x, structure.y);
    assert.ok(region, `missing region for fixed structure at ${structure.x},${structure.y}`);
    assert.equal(region.zoneId, "start_zone");
  }
  for (let i = 0; i < fixed.length; i++) {
    for (let j = i + 1; j < fixed.length; j++) {
      const a = fixed[i];
      const b = fixed[j];
      const overlap = a.x < b.x + b.w && a.x + a.w > b.x &&
        a.y < b.y + b.h && a.y + a.h > b.y;
      assert.equal(overlap, false, `fixed structures overlap: ${i} / ${j}`);
    }
  }
  const expectedRareBiomes = {
    malachite: "copper_dunes",
    prism_shard: "silicon_highlands",
    sulfur_crystal: "carbon_basin",
    geothermal_core: "volcanic_rift"
  };
  for (const deposit of state.deposits) {
    const expected = expectedRareBiomes[deposit.item];
    if (!expected) continue;
    assert.equal(getBiomeRegionAt(state.planetId, deposit.x, deposit.y)?.biome, expected, deposit.id);
  }
  for (const ruin of state.ruins) {
    assert.equal(getBiomeRegionAt(state.planetId, ruin.x, ruin.y)?.biome, ruin.biome, ruin.id);
  }
});

test("migrates 34x34 saves into the 80x80 world without losing progress or explored ground", () => {
  localStorage.clear();
  const legacy = createInitialState();
  legacy.mapSize = 34;
  legacy.worldLayoutVersion = 1;
  legacy.player.x = 11;
  legacy.player.y = 12;
  legacy.camera = { x: 11, y: 12 };
  legacy.hub.x = 10;
  legacy.hub.y = 8;
  legacy.placedBuildings = [{ id: "legacy-miner", type: "miner", x: 15, y: 14, w: 2, h: 2 }];
  legacy.exploredTiles = [12 * 34 + 11];
  legacy.zones.find((zone) => zone.id === "east_copper_zone").unlocked = true;
  legacy.credits = 777;
  localStorage.setItem(SAVE_KEY_A, JSON.stringify(legacy));

  const migrated = loadGame();
  assert.equal(migrated.mapSize, 80);
  assert.deepEqual([migrated.player.x, migrated.player.y], [11, 12]);
  assert.deepEqual([migrated.camera.x, migrated.camera.y], [11, 12]);
  assert.deepEqual([migrated.hub.x, migrated.hub.y], [10, 8]);
  assert.deepEqual([migrated.placedBuildings[0].x, migrated.placedBuildings[0].y], [15, 14]);
  assert.ok(migrated.exploredTiles.includes(12 * 80 + 11));
  assert.equal(migrated.zones.find((zone) => zone.id === "east_copper_zone").unlocked, true);
  assert.equal(migrated.credits, 777);
  assert.match(migrated.statusMessage, /nové rozloženie/);
});

test("normalizes malformed numeric fields in a legacy localStorage save", () => {
  localStorage.clear();
  const malformed = createInitialState();
  malformed.player.x = "NaN";
  malformed.player.y = "Infinity";
  malformed.camera.x = "NaN";
  malformed.upgrades.backpackTier = "Infinity";
  localStorage.setItem(SAVE_KEY_A, JSON.stringify(malformed));

  const restored = loadGame(1);
  assert.ok(restored);
  assert.ok(Number.isFinite(restored.player.x));
  assert.ok(Number.isFinite(restored.player.y));
  assert.ok(Number.isFinite(restored.camera.x));
  assert.ok(Number.isFinite(restored.player.carryMax));
  assert.ok(restored.player.x >= 0.5 && restored.player.x <= 79.5);
});