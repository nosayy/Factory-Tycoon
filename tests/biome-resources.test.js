import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState, saveGame, loadGame, clearSave } from "../Core/state.js";
import { ITEMS } from "../Data/items.js";
import { getBiomeMiningMultiplier } from "../Core/simulation.js";
import { getBiomeRegionAt, getPlanetDeposits, PLANETS } from "../Data/planets.js";

const rareVeins = [
  ["rustlands", "nickel_ore", 13, 15, 48],
  ["copper_dunes", "malachite", 60, 25, 52],
  ["silicon_highlands", "prism_shard", 33, 9, 68],
  ["carbon_basin", "sulfur_crystal", 15, 64, 58],
  ["volcanic_rift", "geothermal_core", 69, 64, 95]
];

test("each biome contains a distinct high-grade rare vein with a matching resource definition", () => {
  const state = createInitialState();
  for (const [biome, item, x, y, price] of rareVeins) {
    const deposit = state.deposits.find((entry) => entry.item === item && entry.x === x && entry.y === y);
    const zone = state.zones.find((entry) => entry.biome === biome && x >= entry.x1 && x <= entry.x2 && y >= entry.y1 && y <= entry.y2);
    assert.ok(deposit, biome + " must contain " + item);
    assert.equal(deposit.richness, 3);
    assert.ok(zone, biome + " rare vein must lie inside its biome zone");
    assert.equal(ITEMS[item].sellPrice, price);
    assert.equal(ITEMS[item].category, "ore");
  }
});

test("rare veins gain the biome specialization bonus only in their native unlocked biome", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;
  for (const [biome, item, x, y] of rareVeins) {
    const deposit = state.deposits.find((entry) => entry.item === item && entry.x === x && entry.y === y);
    assert.equal(getBiomeMiningMultiplier(state, deposit), 1.25, biome);
  }
  const nickel = state.deposits.find((entry) => entry.item === "nickel_ore");
  state.zones.find((zone) => zone.id === "start_zone").unlocked = false;
  assert.equal(getBiomeMiningMultiplier(state, nickel), 1);
});

test("rare biome deposits are added to existing saves without resetting player progress", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  try {
    const state = createInitialState();
    state.deposits = state.deposits.filter((deposit) => deposit.item !== "geothermal_core");
    state.credits = 777;
    assert.equal(saveGame(state, 1), true);
    const restored = loadGame(1);
    assert.equal(restored.credits, 777);
    assert.ok(restored.deposits.some((deposit) => deposit.item === "geothermal_core"));
    assert.ok(restored.deposits.some((deposit) => deposit.item === "nickel_ore"));
    clearSave(1);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});


test("industrial connection between the northern and southern plateaus contains a mineable iron vein", () => {
  const state = createInitialState();
  const expected = [
    ["dep_rust_industrial_1", 29, 43],
    ["dep_rust_industrial_2", 30, 43],
    ["dep_rust_industrial_3", 29, 44]
  ];
  for (const [id, x, y] of expected) {
    const deposit = state.deposits.find((entry) => entry.id === id);
    assert.ok(deposit, "missing industrial iron deposit " + id);
    assert.equal(deposit.item, "iron_ore");
    assert.equal(deposit.richness, 2);
    const region = getBiomeRegionAt("aethel-4", x, y);
    assert.equal(region?.zoneId, "south_industrial_zone");
    assert.equal(region?.biome, "rustlands");
  }
});


test("every map region has at least one resource deposit and all story ruins match their native biome", () => {
  const state = createInitialState();
  const planet = PLANETS["aethel-4"];
  assert.equal(planet.worldRegions.length, 5);
  for (const region of planet.worldRegions) {
    const deposits = state.deposits.filter((deposit) => {
      const owner = getBiomeRegionAt("aethel-4", deposit.x, deposit.y);
      return owner?.id === region.id;
    });
    assert.ok(deposits.length > 0, region.id + " must contain at least one resource deposit");
  }
  for (const deposit of state.deposits) {
    const region = getBiomeRegionAt("aethel-4", deposit.x, deposit.y);
    assert.ok(region, deposit.id + " must be inside a defined map region");
    const zone = state.zones.find((entry) => entry.id === region.zoneId);
    assert.ok(zone, deposit.id + " must reference an existing unlock zone");
    assert.equal(zone.biome, region.biome, deposit.id + " must match its zone biome");
  }
  assert.equal(planet.ruins.length, 5);
  for (const ruin of state.ruins) {
    const region = getBiomeRegionAt("aethel-4", ruin.x, ruin.y);
    assert.ok(region, ruin.id + " must be inside a defined map region");
    assert.equal(region.biome, ruin.biome, ruin.id + " must match its native biome");
  }
});


test("scattered deposits fill open map areas without forming dense clusters", () => {
  const deposits = getPlanetDeposits("aethel-4");
  const scattered = deposits.filter((deposit) => deposit.id.startsWith("dep_scatter_"));
  assert.ok(scattered.length >= 18, "the world should have a useful spread of additional deposits");
  for (const biome of Object.keys(PLANETS["aethel-4"].biomes)) {
    const count = scattered.filter((deposit) => getBiomeRegionAt("aethel-4", deposit.x, deposit.y)?.biome === biome).length;
    assert.ok(count >= 2, biome + " should receive scattered deposits");
  }
  for (let i = 0; i < scattered.length; i++) {
    for (let j = i + 1; j < scattered.length; j++) {
      const distance = Math.hypot(scattered[i].x - scattered[j].x, scattered[i].y - scattered[j].y);
      assert.ok(distance >= 10.5, scattered[i].id + " and " + scattered[j].id + " are too close");
    }
  }
  assert.deepEqual(getPlanetDeposits("aethel-4"), getPlanetDeposits("aethel-4"), "scatter must be deterministic");
});
