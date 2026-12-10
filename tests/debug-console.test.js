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
