import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
class MemoryStorage {
  constructor() { this.data = new Map(); }
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
  clear() { this.data.clear(); }
}
globalThis.localStorage = new MemoryStorage();

const { createInitialState, saveGame, loadGame, SAVE_KEY_A, SAVE_KEY_B } = await import("../Core/state.js");
const { updateSimulation, buyUpgrade, repairBuilding, unlockResearch } = await import("../Core/simulation.js");

function nonFiniteNumbers(value, path = "state", seen = new WeakSet()) {
  if (typeof value === "number") return Number.isFinite(value) ? [] : [path + "=" + value];
  if (!value || typeof value !== "object" || seen.has(value)) return [];
  seen.add(value);
  if (value instanceof Set || value instanceof Map) return [];
  return Object.entries(value).flatMap(([key, child]) => nonFiniteNumbers(child, path + "." + key, seen));
}

test("1000 game-loop iterations keep economy and simulation state finite", () => {
  const state = createInitialState();
  state.credits = 0;
  state.player.inventory = {};
  state.hub.storage = {};
  for (let i = 0; i < 1000; i++) updateSimulation(state, 1 / 30);
  assert.equal(state.environment.elapsed > 0, true);
  assert.deepEqual(nonFiniteNumbers(state), []);
  assert.ok(state.credits >= 0);
});

test("zero-resource economy paths fail safely without negative balances", () => {
  const state = createInitialState();
  state.credits = 0;
  state.player.inventory = {};
  state.hub.storage = {};
  assert.equal(buyUpgrade(state, "backpack"), false);
  assert.equal(repairBuilding(state, "missing-machine").ok, false);
  assert.equal(unlockResearch(state, "basic_automation"), false);
  assert.equal(state.credits, 0);
  assert.deepEqual(state.player.inventory, {});
});

test("high upgrade tiers remain finite and do not overflow economy values", () => {
  const state = createInitialState();
  state.credits = Number.MAX_SAFE_INTEGER;
  state.upgrades.backpackTier = 99;
  assert.equal(buyUpgrade(state, "backpack"), true);
  assert.equal(state.upgrades.backpackTier, 100);
  assert.ok(Number.isFinite(state.player.carryMax));
  assert.ok(Number.isFinite(state.credits));
});

test("corrupt newest localStorage slot recovers the previous valid save", () => {
  localStorage.clear();
  const state = createInitialState();
  state.credits = 125;
  assert.equal(saveGame(state, 1), true);
  state.credits = 999;
  assert.equal(saveGame(state, 1), true);
  localStorage.setItem(SAVE_KEY_B, "{corrupt json");
  const restored = loadGame(1);
  assert.ok(restored);
  assert.equal(restored.credits, 125);
});

test("two corrupted save slots do not crash loadGame", () => {
  localStorage.clear();
  localStorage.setItem(SAVE_KEY_A, "{broken");
  localStorage.setItem(SAVE_KEY_B, JSON.stringify({ version: 3, credits: NaN }));
  assert.equal(loadGame(1), null);
});
test("invalid delta time does not poison player coordinates or biome timers", () => {
  for (const invalidDt of [undefined, NaN, Infinity, -Infinity, -1]) {
    const state = createInitialState();
    updateSimulation(state, invalidDt);
    assert.ok(Number.isFinite(state.player.x), "player.x after dt=" + invalidDt);
    assert.ok(Number.isFinite(state.player.y), "player.y after dt=" + invalidDt);
    assert.ok(Number.isFinite(state.environment.elapsed), "environment elapsed after dt=" + invalidDt);
    assert.ok(Number.isFinite(state.biomeEvents.cooldown), "biome cooldown after dt=" + invalidDt);
  }
});
test("malformed numeric values in a legacy save are normalized safely", () => {
  localStorage.clear();
  const malformed = createInitialState();
  malformed.player.x = "NaN";
  malformed.player.y = "Infinity";
  malformed.upgrades.backpackTier = "Infinity";
  localStorage.setItem(SAVE_KEY_A, JSON.stringify(malformed));
  const restored = loadGame(1);
  assert.ok(restored);
  assert.ok(Number.isFinite(restored.player.x));
  assert.ok(Number.isFinite(restored.player.y));
  assert.ok(Number.isFinite(restored.player.carryMax));
});
test("disconnect during an in-flight join cannot resurrect a stale relay connection", async () => {
  const { CoopManager } = await import("../Coop/coopManager.js");
  const manager = new CoopManager(createInitialState());
  manager._canUseHttpRelay = () => true;
  let releaseJoin;
  let started;
  const joinStarted = new Promise(resolve => { started = resolve; });
  const delayedRelay = new Promise(resolve => { releaseJoin = resolve; });
  manager._connectClientRelay = async function () {
    started();
    await delayedRelay;
    this.conn = { open: true, _isRelay: true };
    this.transport = "relay";
    return { ok: true };
  };
  const joining = manager.joinRoom("AE4-ABCDE");
  await joinStarted;
  manager.disconnect();
  releaseJoin();
  await joining;
  assert.equal(manager.role, "none");
  assert.equal(manager.conn, null);
  assert.equal(manager.transport, "none");
});