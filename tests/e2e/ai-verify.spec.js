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
