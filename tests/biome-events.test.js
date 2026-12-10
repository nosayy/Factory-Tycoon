import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState, saveGame, loadGame, clearSave } from "../Core/state.js";
import { advanceBiomeEvents, BIOME_FIELD_EVENTS, getBiomeEventMiningMultiplier, getBiomeFieldEventVisualProfile } from "../Core/biome-events.js";
import { getBiomeMiningMultiplier } from "../Core/simulation.js";

function advanceInSteps(state, seconds) {
  let started = null;
  for (let elapsed = 0; elapsed < seconds; elapsed += 5) {
    const event = advanceBiomeEvents(state, Math.min(5, seconds - elapsed));
    if (event) started = event;
  }
  return started;
}

test("biome field events rotate deterministically and last exactly sixty seconds", () => {
  const state = createInitialState();
  assert.equal(state.biomeEvents.activeBiome, null);
  const first = advanceInSteps(state, 90);
  assert.equal(first.id, "iron_rain");
  assert.equal(state.biomeEvents.activeBiome, "rustlands");
  assert.equal(state.biomeEvents.activeRemaining, 60);
  advanceInSteps(state, 60);
  assert.equal(state.biomeEvents.activeBiome, null);
  assert.equal(state.biomeEvents.cooldown, 90);
  const second = advanceInSteps(state, 90);
  assert.equal(second.id, "charged_sands");
  assert.equal(state.biomeEvents.activeBiome, "copper_dunes");
  assert.equal(state.biomeEvents.totalEvents, 2);
});

test("active biome event boosts only its signature resource inside its own unlocked biome", () => {
  const state = createInitialState();
  for (const zone of state.zones) zone.unlocked = true;
  const iron = state.deposits.find((deposit) => deposit.item === "iron_ore");
  const copper = state.deposits.find((deposit) => deposit.item === "copper_ore");
  state.biomeEvents.activeBiome = "rustlands";
  state.biomeEvents.activeRemaining = 30;
  assert.equal(getBiomeEventMiningMultiplier(state, iron), 1.35);
  assert.equal(getBiomeEventMiningMultiplier(state, copper), 1);
  assert.equal(getBiomeMiningMultiplier(state, iron), 1.1 * 1.35);
  state.zones.find((zone) => zone.biome === "rustlands").unlocked = false;
  assert.equal(getBiomeEventMiningMultiplier(state, iron), 1);
});

test("biome event timer and active anomaly survive save/load and invalid values are normalized", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  try {
    const state = createInitialState();
    state.biomeEvents = { cooldown: 0, activeBiome: "silicon_highlands", activeRemaining: 24.5, eventIndex: 3, totalEvents: 8 };
    assert.equal(saveGame(state, 1), true);
    const restored = loadGame(1);
    assert.equal(restored.biomeEvents.activeBiome, "silicon_highlands");
    assert.equal(restored.biomeEvents.activeRemaining, 24.5);
    assert.equal(restored.biomeEvents.eventIndex, 3);
    assert.equal(restored.biomeEvents.totalEvents, 8);
    clearSave(1);

    state.biomeEvents = { cooldown: -5, activeBiome: "unknown", activeRemaining: 900, eventIndex: 12, totalEvents: -2 };
    assert.equal(saveGame(state, 1), true);
    const normalized = loadGame(1);
    assert.equal(normalized.biomeEvents.cooldown, 0);
    assert.equal(normalized.biomeEvents.activeBiome, null);
    assert.equal(normalized.biomeEvents.activeRemaining, 60);
    assert.equal(normalized.biomeEvents.eventIndex, 2);
    assert.equal(normalized.biomeEvents.totalEvents, 0);
    clearSave(1);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

test("all five field anomalies target a resource belonging to their biome", () => {
  assert.deepEqual(Object.keys(BIOME_FIELD_EVENTS).sort(), ["carbon_basin", "copper_dunes", "rustlands", "silicon_highlands", "volcanic_rift"]);
  assert.deepEqual(Object.values(BIOME_FIELD_EVENTS).map((event) => event.multiplier), [1.35, 1.35, 1.35, 1.35, 1.35]);
  assert.deepEqual(Object.values(BIOME_FIELD_EVENTS).map((event) => event.resource).sort(), ["copper_ore", "iron_ore", "oil", "silicon_ore", "titanium"]);
});


test("each biome field anomaly has a distinct atmospheric visual profile", () => {
  const profiles = Object.keys(BIOME_FIELD_EVENTS).map((biomeId) => getBiomeFieldEventVisualProfile(biomeId));
  assert.equal(profiles.length, 5);
  assert.ok(profiles.every((profile) => profile && profile.color && profile.glow && profile.motion && profile.density > 0));
  assert.equal(new Set(profiles.map((profile) => profile.motion)).size, 5);
  assert.equal(getBiomeFieldEventVisualProfile("unknown_biome"), null);
});
