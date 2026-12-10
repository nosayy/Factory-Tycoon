import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState, saveGame, loadGame, clearSave } = await import("../Core/state.js");
const { startExpedition, assignColonistProfession, assignColonistWorkplace, advanceExpedition, claimExpeditionReward, EXPEDITION_MISSIONS } = await import("../Core/simulation.js");

function expeditionReadyState(scouts = 0) {
  const state = createInitialState();
  state.player.x = state.expeditionPad.x + 0.5;
  state.player.y = state.expeditionPad.y + 0.5;
  state.launchPad.completed = true;
  state.research.unlocked.thermal_suit = true;
  state.research.archaeologyData = 2;
  state.zones = state.zones.map((zone) => zone.biome === "rustlands" ? { ...zone, unlocked: true } : zone);
  state.hub.storage.fuel = 20;
  state.hub.storage.wire_coil = 20;
  for (let i = 0; i < scouts; i++) {
    const id = "scout-" + i;
    state.colony.colonists.push({ id, name: "Scout " + i, profession: "scout", morale: 80 });
    assert.equal(assignColonistWorkplace(state, id, "expedition_pad"), true);
  }
  return state;
}

test("colonists can be trained as scouts and assigned to the expedition center", () => {
  const state = expeditionReadyState(0);
  assert.equal(assignColonistProfession(state, "colonist-1", "scout"), true);
  assert.equal(assignColonistWorkplace(state, "colonist-1", "expedition_pad"), true);
  assert.equal(state.colony.colonists[0].workBuildingId, "expedition_pad");
});

test("scouts can only be assigned to the expedition center and the team is capped at two", () => {
  const state = expeditionReadyState(0);
  for (let i = 0; i < 3; i++) {
    state.colony.colonists.push({ id: "s" + i, name: "Scout " + i, profession: "scout", morale: 80 });
  }
  assert.equal(assignColonistWorkplace(state, "s0", "logistics_office"), false);
  assert.equal(assignColonistWorkplace(state, "s0", "expedition_pad"), true);
  assert.equal(assignColonistWorkplace(state, "s1", "expedition_pad"), true);
  assert.equal(assignColonistWorkplace(state, "s2", "expedition_pad"), false);
});

test("one and two assigned scouts reduce expedition duration by 10 and 20 percent", () => {
  const baseline = expeditionReadyState(0);
  assert.equal(startExpedition(baseline, "salvage"), true);
  assert.equal(baseline.expeditionPad.mission.duration, EXPEDITION_MISSIONS.salvage.duration);

  const one = expeditionReadyState(1);
  assert.equal(startExpedition(one, "salvage"), true);
  assert.equal(one.expeditionPad.mission.duration, Math.ceil(EXPEDITION_MISSIONS.salvage.duration * 0.9));
  assert.equal(one.expeditionPad.mission.scoutCount, 1);

  const two = expeditionReadyState(2);
  assert.equal(startExpedition(two, "salvage"), true);
  assert.equal(two.expeditionPad.mission.duration, Math.ceil(EXPEDITION_MISSIONS.salvage.duration * 0.8));
  assert.equal(two.expeditionPad.mission.remaining, two.expeditionPad.mission.duration);
});

test("scout duration is snapshotted at departure and does not change if crew is reassigned", () => {
  const state = expeditionReadyState(2);
  assert.equal(startExpedition(state, "salvage"), true);
  const duration = state.expeditionPad.mission.duration;
  state.colony.colonists.forEach((c) => { if (c.profession === "scout") c.workBuildingId = null; });
  assert.equal(state.expeditionPad.mission.duration, duration);
  advanceExpedition(state, duration);
  assert.equal(state.expeditionPad.mission.status, "ready");
});

test("scout and logistician professions survive save/load normalization", () => {
  const memory = new Map();
  globalThis.localStorage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key)
  };
  const state = expeditionReadyState(1);
  state.colony.colonists.push({ id: "log-save", name: "Logistician", profession: "logistician", morale: 70, workBuildingId: null });
  assert.equal(saveGame(state), true);
  const loaded = loadGame();
  assert.ok(loaded);
  assert.equal(loaded.colony.colonists.find((c) => c.id === "scout-0").profession, "scout");
  assert.equal(loaded.colony.colonists.find((c) => c.id === "log-save").profession, "logistician");
  assert.equal(loaded.colony.colonists.find((c) => c.id === "scout-0").workBuildingId, "expedition_pad");
  clearSave();
  delete globalThis.localStorage;
});


test("unknown expedition mission IDs never fall back to another mission's rewards", () => {
  const state = expeditionReadyState(0);
  state.credits = 321;
  state.hub.storage.iron_plate = 7;
  state.expeditionPad.mission = {
    status: "ready",
    missionId: "corrupted_unknown_mission",
    remaining: 0,
    riskPenalty: 0
  };

  assert.equal(claimExpeditionReward(state), false);
  assert.equal(state.credits, 321);
  assert.equal(state.hub.storage.iron_plate, 7);
  assert.equal(state.hub.storage.silicon_wafer || 0, 0);
  assert.equal(state.expeditionPad.mission.status, "ready");
  assert.match(state.statusMessage, /neznámy typ expedície/i);
});


test("expedition save restores canonical center geometry and preserves a valid in-flight mission", () => {
  const memory = new Map();
  globalThis.localStorage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key)
  };
  const state = expeditionReadyState(0);
  state.expeditionPad.x = 999;
  state.expeditionPad.y = 998;
  state.expeditionPad.w = 99;
  state.expeditionPad.h = 99;
  state.expeditionPad.mission = {
    status: "active",
    missionId: "survey",
    remaining: 73,
    duration: 160,
    completedRuns: 2,
    scoutCount: 1,
    dispatchWeather: "storm",
    riskPenalty: 0.15,
    lastMissionId: "salvage",
    lastRiskPenalty: 0.2
  };

  assert.equal(saveGame(state), true);
  const loaded = loadGame();
  assert.ok(loaded);
  assert.equal(loaded.expeditionPad.x, 13);
  assert.equal(loaded.expeditionPad.y, 12);
  assert.equal(loaded.expeditionPad.w, 2);
  assert.equal(loaded.expeditionPad.h, 2);
  assert.equal(loaded.expeditionPad.mission.status, "active");
  assert.equal(loaded.expeditionPad.mission.missionId, "survey");
  assert.equal(loaded.expeditionPad.mission.remaining, 73);
  assert.equal(loaded.expeditionPad.mission.duration, 160);
  assert.equal(loaded.expeditionPad.mission.completedRuns, 2);
  assert.equal(loaded.expeditionPad.mission.riskPenalty, 0.15);
  clearSave();
  delete globalThis.localStorage;
});

test("unknown ready expedition IDs survive normalization for safe manual recovery", () => {
  const memory = new Map();
  globalThis.localStorage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key)
  };
  const state = createInitialState();
  state.expeditionPad.mission = {
    status: "ready",
    missionId: "unknown_legacy_payload",
    remaining: 0,
    completedRuns: 1
  };
  assert.equal(saveGame(state), true);
  const loaded = loadGame();
  assert.equal(loaded.expeditionPad.mission.status, "ready");
  assert.equal(loaded.expeditionPad.mission.missionId, "unknown_legacy_payload");
  assert.equal(claimExpeditionReward(loaded), false);
  assert.equal(loaded.expeditionPad.mission.status, "ready");
  clearSave();
  delete globalThis.localStorage;
});


test("claiming a ready expedition initializes missing research before updating completion data", () => {
  const state = {
    expeditionPad: { mission: { status: "ready", missionId: "salvage", riskPenalty: 0, completedRuns: 0 } },
    hub: { storage: {} },
    credits: 0
  };
  assert.equal(claimExpeditionReward(state), true);
  assert.equal(state.research.expeditionsTotal, 1);
  assert.equal(state.research.expeditionsCompleted.rustlands, 1);
  assert.equal(state.hub.storage.iron_plate, EXPEDITION_MISSIONS.salvage.rewards.iron_plate);
  assert.equal(state.credits, EXPEDITION_MISSIONS.salvage.credits);
  assert.equal(state.expeditionPad.mission.status, "idle");
});
