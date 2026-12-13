import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const goldenPath = resolve(dirname(fileURLToPath(import.meta.url)), "../golden-run.json");

test("Golden Replay reproduces the saved input sequence without invariant regressions", async ({ page }) => {
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    const snapshot = window.__GAME_DEBUG__?.snapshot?.();
    return Boolean(snapshot && snapshot.tick > 0 && snapshot.player);
  }, null, { timeout: 15_000 });

  let recording;
  try {
    recording = JSON.parse(await readFile(goldenPath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      test.skip(true, "No tests/golden-run.json has been recorded yet.");
      return;
    }
    throw error;
  }

  expect(recording).toEqual(expect.objectContaining({
    seed: expect.anything(),
    events: expect.any(Array)
  }));

  const snapshot = await page.evaluate(async (data) => window.__GAME_DEBUG__.replay(data), recording);
  expect(snapshot.ok).toBe(true);
  expect(snapshot.brokenRules).toEqual([]);
  expect(snapshot.errors.filter((error) => String(error.msg).includes("[NET_SCHEMA_ERROR]"))).toEqual([]);
  expect(snapshot.player).toEqual(expect.objectContaining({
    x: expect.any(Number),
    y: expect.any(Number)
  }));
  expect(snapshot.state).toEqual(expect.objectContaining({
    planetId: expect.any(String),
    buildMode: expect.any(Boolean)
  }));

  if (recording.expected?.state) {
    expect(snapshot.state).toMatchObject(recording.expected.state);
  }
  if (recording.expected?.player) {
    expect(snapshot.player).toMatchObject(recording.expected.player);
  }
  if (recording.expected?.entitiesSummary) {
    expect(snapshot.entitiesSummary).toMatchObject(recording.expected.entitiesSummary);
  }
  expect(consoleErrors).toEqual([]);
});


test("Golden Replay recorder captures keyboard input with deterministic tick offsets", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__GAME_DEBUG__?.snapshot?.()?.tick > 0));
  const result = await page.evaluate(() => {
    const started = window.__GAME_DEBUG__.startRecording();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", code: "ShiftLeft", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "Shift", code: "ShiftLeft", bubbles: true }));
    return { started, recording: window.__GAME_DEBUG__.stopRecording() };
  });
  expect(result.started).toBe(true);
  expect(result.recording.seed).toBeDefined();
  expect(result.recording.events.map((event) => event.type)).toEqual(["keydown", "keyup"]);
  expect(result.recording.events.every((event) => Number.isInteger(event.tick))).toBe(true);
  const replayed = await page.evaluate(async (data) => window.__GAME_DEBUG__.replay(data), result.recording);
  expect(replayed.ok).toBe(true);
  expect(replayed.errors).toEqual([]);
});


test("Golden Replay captures and replays clicks against their original UI target", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__GAME_DEBUG__?.snapshot?.()?.tick > 0));
  const result = await page.evaluate(async () => {
    const button = document.createElement("button");
    button.id = "golden-replay-click-target";
    button.textContent = "Replay target";
    document.body.append(button);
    let activations = 0;
    button.addEventListener("click", () => { activations += 1; });
    window.__GAME_DEBUG__.startRecording();
    button.click();
    const recording = window.__GAME_DEBUG__.stopRecording();
    const afterRecord = activations;
    await window.__GAME_DEBUG__.replay(recording);
    return { recording, afterRecord, afterReplay: activations };
  });
  expect(result.recording.events).toEqual([
    expect.objectContaining({ type: "click", target: "id", value: "golden-replay-click-target" })
  ]);
  expect(result.afterRecord).toBe(1);
  expect(result.afterReplay).toBe(2);
});


test("debug=1 exposes one-click bug report and canvas render fingerprint", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (value) => { window.__copiedBugReport = value; } }
    });
  });
  await page.goto("/?debug=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__GAME_DEBUG__?.snapshot?.()?.tick > 0));
  const snapshot = await page.evaluate(() => window.__GAME_DEBUG__.snapshot());
  expect(snapshot).toHaveProperty("renderHash");
  expect(snapshot).toHaveProperty("isBlank");
  await page.locator("#game-bug-report").click();
  await expect(page.locator("#game-bug-report-status")).toHaveText("Skopírované");
  const report = await page.evaluate(() => JSON.parse(window.__copiedBugReport));
  expect(report).toHaveProperty("snapshot.tick");
  expect(report).toHaveProperty("map");
});

test("Chaos Monkey fuzzes bounded inputs without producing bridge errors", async ({ page }) => {
  await page.goto("/?debug=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__GAME_DEBUG__?.snapshot?.()?.tick > 0));
  const result = await page.evaluate(() => window.__GAME_DEBUG__.fuzz(40));
  expect(result.ok).toBe(true);
  expect(result.errors).toEqual([]);
  expect(result.brokenRules).toEqual([]);
  expect(result.tick).toBeGreaterThan(0);
});


test("debug tuner is gated by ?debug=1 and applies live balance values", async ({ page }) => {
  await page.goto("/?debug=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__GAME_DEBUG__?.snapshot?.()?.tick > 0));
  const panel = page.locator("#game-debug-tuner");
  await expect(panel).toBeVisible();
  await panel.locator("button").first().click();
  const speed = panel.locator('input[type="range"]').nth(0);
  await speed.evaluate((el) => { el.value = "6.5"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await expect.poll(async () => page.evaluate(() => window.__GAME_DEBUG__.snapshot().player.speed)).toBe(6.5);
  const zoom = panel.locator('input[type="range"]').nth(1);
  await zoom.evaluate((el) => { el.value = "1.25"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await expect.poll(async () => page.evaluate(() => window.__GAME_DEBUG__.snapshot().state.zoom)).toBe(1.25);
  await expect(panel.locator('input[type="range"]')).toHaveCount(4);
});
