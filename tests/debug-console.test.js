import test from "node:test";
import assert from "node:assert/strict";
import { createDebugStore } from "../Ui/debug-console.js";

test("debug store records diagnostics, notifies subscribers and keeps newest entries", () => {
  const store = createDebugStore(2);
  let updates = 0;
  store.subscribe(() => { updates += 1; });
  store.add("warning", "Low memory", "runtime");
  store.add("error", "Canvas failed", "renderer");
  store.add("error", "Network failed", "coop");
  assert.equal(store.entries.length, 2);
  assert.equal(store.entries[0].message, "Canvas failed");
  assert.equal(store.entries[1].message, "Network failed");
  assert.equal(updates, 3);
  store.clear();
  assert.equal(store.entries.length, 0);
  assert.equal(updates, 4);
});


test("game diagnostics report corrupted state, duplicate buildings and production bottlenecks", async () => {
  const { collectGameDiagnostics } = await import("../Ui/debug-console.js");
  const state = {
    credits: NaN, powerUsed: 0, powerGenerated: 0, powerEfficiency: 1,
    player: { x: Infinity, y: 2, inventory: { iron_ore: -2 } },
    placedBuildings: [
      { id: "m1", type: "miner", x: 2, y: 3, bufferOut: 12, durability: 100 },
      { id: "m1", type: "smelter", x: 4, y: 5, durability: 0 }
    ]
  };
  const findings = collectGameDiagnostics(state);
  assert.ok(findings.some((item) => item.source === "state"));
  assert.ok(findings.some((item) => item.source === "player"));
  assert.ok(findings.some((item) => item.source === "inventory"));
  assert.ok(findings.some((item) => item.message.includes("Duplicitné ID")));
  assert.ok(findings.some((item) => item.source === "production" && item.level === "error"));
});

test("debug store deduplicates recurring diagnostic findings until cleared", () => {
  const store = createDebugStore(10);
  assert.equal(store.add("warning", "Blocked output", "production", "production:1:output"), true);
  assert.equal(store.add("warning", "Blocked output", "production", "production:1:output"), false);
  assert.equal(store.entries.length, 1);
  store.clear();
  assert.equal(store.add("warning", "Blocked output", "production", "production:1:output"), true);
});
