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


test("debug report includes runtime context and structured event details", () => {
  const store = createDebugStore(10);
  store.setContext({ fps: 60, layout: "tablet-landscape", coop: { role: "host" } });
  store.add("error", "Canvas failed", "renderer", null, { stack: "sample stack" });
  const report = store.getReport({ testRun: "map-1" });
  assert.equal(report.context.fps, 60);
  assert.equal(report.context.coop.role, "host");
  assert.equal(report.testRun, "map-1");
  assert.equal(report.events[0].details, "{\"stack\":\"sample stack\"}");
  assert.equal(report.counts.error, 1);
});

test("game diagnostics flag stale selection, missing moving building and invalid building direction", async () => {
  const { collectGameDiagnostics } = await import("../Ui/debug-console.js");
  const findings = collectGameDiagnostics({
    credits: 10, player: { x: 2, y: 2, inventory: {} },
    selectedBuildingId: "gone", movingBuildingId: "missing",
    placedBuildings: [{ id: "bad-dir", type: "belt", x: 1, y: 1, dir: { dx: 0, dy: 0 } }]
  });
  assert.ok(findings.some((item) => item.source === "selection"));
  assert.ok(findings.some((item) => item.source === "build-mode" && item.level === "error"));
  assert.ok(findings.some((item) => item.source === "buildings" && item.message.includes("neplatný smer")));
});


test("debug session records a bounded real-player action timeline and issue markers", () => {
  const store = createDebugStore(10);
  store.recordAction("CLICK", { target: "button#build" });
  store.markIssue("Pás sa zasekol v zákrute");
  const report = store.getReport();
  assert.equal(report.reportVersion, 2);
  assert.equal(report.actionTimeline.length, 2);
  assert.equal(report.actionTimeline[0].type, "CLICK");
  assert.equal(report.actionTimeline[1].type, "USER_MARKER");
  assert.equal(report.actionTimeline[1].description, "Pás sa zasekol v zákrute");
  assert.ok(report.session.durationMs >= 0);
});


test("manual issue markers are included in copied reports and preserve the player description", () => {
  const store = createDebugStore(10);
  store.recordAction("POINTER_DOWN", { pointerType: "touch", x: 42, y: 58 });
  const marker = store.markIssue("Tlačidlo stavania nereaguje");
  const report = store.getReport();
  assert.equal(marker.type, "USER_MARKER");
  assert.equal(marker.description, "Tlačidlo stavania nereaguje");
  assert.equal(report.actionTimeline.at(-1).type, "USER_MARKER");
  assert.equal(report.actionTimeline.at(-1).description, "Tlačidlo stavania nereaguje");
  assert.ok(report.events.some((event) => event.source === "user-marker" && event.message.includes("Tlačidlo stavania nereaguje")));
});


test("manual issue markers survive a busy action timeline and are cleared explicitly", () => {
  const store = createDebugStore(10);
  const marker = store.markIssue("Pás sa zasekol");
  for (let index = 0; index < 320; index += 1) store.recordAction("POINTER_DOWN", { index });
  const report = store.getReport();
  assert.ok(report.actionTimeline.some((entry) => entry.type === "USER_MARKER" && entry.description === marker.description));
  assert.ok(report.actionTimeline.length <= 351);
  store.clear();
  assert.equal(store.getReport().actionTimeline.length, 0);
});
