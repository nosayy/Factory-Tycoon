import { test, expect } from "@playwright/test";

async function startFreshGame(page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__GAME_DEBUG__?.snapshot?.()?.tick > 5));
  await page.locator('[data-menu-go="new"]').click();
  await page.locator('#new-save-slots [data-save-slot="1"]').click();
  await expect(page.locator("#main-menu")).toBeHidden();
  const closeGuide = page.locator("#btn-guide-close");
  if (await closeGuide.isVisible().catch(() => false)) await closeGuide.click();
}

test("Golden Replay records and replays a real Build Mode button action", async ({ page }) => {
  await startFreshGame(page);
  const recorded = await page.evaluate(() => {
    const started = window.__GAME_DEBUG__.startRecording();
    document.getElementById("btn-build-mode").click();
    const afterRecord = window.__GAME_DEBUG__.snapshot().state.buildMode;
    return { started, afterRecord, recording: window.__GAME_DEBUG__.stopRecording() };
  });
  expect(recorded.started).toBe(true);
  expect(recorded.afterRecord).toBe(true);
  expect(recorded.recording.events).toEqual([
    expect.objectContaining({ type: "click", target: "id", value: "btn-build-mode" })
  ]);
  const replayed = await page.evaluate((recording) => window.__GAME_DEBUG__.replay(recording), recorded.recording);
  expect(replayed.state.buildMode).toBe(false);
  expect(replayed.errors).toEqual([]);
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
