import { test, expect } from "@playwright/test";

test("State Bridge exposes live JSON diagnostics without screenshots", async ({ page }) => {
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

  const snapshot = await page.evaluate(() => window.__GAME_DEBUG__.snapshot());
  expect(snapshot.viewport.w).toBeGreaterThan(0);
  expect(snapshot.viewport.h).toBeGreaterThan(0);
  expect(snapshot.tick).toBeGreaterThan(0);
  expect(snapshot.player).toEqual(expect.objectContaining({
    x: expect.any(Number),
    y: expect.any(Number)
  }));
  expect(snapshot.state).toEqual(expect.objectContaining({
    planetId: expect.any(String),
    buildMode: expect.any(Boolean)
  }));
  expect(snapshot.entitiesSummary).toEqual(expect.objectContaining({
    totalBuildings: expect.any(Number),
    buildingsByType: expect.any(Object)
  }));
  expect(snapshot.network).toEqual(expect.objectContaining({
    role: expect.any(String),
    connections: expect.any(Number)
  }));
  expect(Array.isArray(snapshot.modals)).toBe(true);
  expect(Array.isArray(snapshot.uiOverlaps)).toBe(true);
  expect(Array.isArray(snapshot.errors)).toBe(true);

  const overlaps = await page.evaluate(() => window.__GAME_DEBUG__.checkUiOverlaps());
  expect(Array.isArray(overlaps)).toBe(true);
  expect(consoleErrors).toEqual([]);
});
