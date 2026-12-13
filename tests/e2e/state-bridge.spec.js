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
  await page.waitForTimeout(700);
  const laterSnapshot = await page.evaluate(() => window.__GAME_DEBUG__.snapshot());
  expect(laterSnapshot.tick).toBeGreaterThan(snapshot.tick);
  expect(laterSnapshot.fps).toBeGreaterThan(30);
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
  expect(snapshot.brokenRules).toEqual([]);
  expect(snapshot.ok).toBe(true);
  expect(typeof snapshot.uiLayout).toBe("object");
  expect(typeof snapshot.uiLayout.viewport.width).toBe("number");
  const map = await page.evaluate(() => window.__GAME_DEBUG__.asciiMap());
  expect(map).toContain("P");
  expect(map).toContain("Legend:");
  expect(snapshot.player.x).toBeGreaterThanOrEqual(0);
  expect(snapshot.player.y).toBeGreaterThanOrEqual(0);

  const overlaps = await page.evaluate(() => window.__GAME_DEBUG__.checkUiOverlaps());
  expect(Array.isArray(overlaps)).toBe(true);
  const before = await page.evaluate(() => window.__GAME_DEBUG__.snapshot());
  const actionResult = await page.evaluate(() => {
    const beforeCredits = window.__GAME_DEBUG__.snapshot().state.credits;
    const ok = window.__GAME_DEBUG__.act.addMoney(7);
    return { ok, beforeCredits, afterCredits: window.__GAME_DEBUG__.snapshot().state.credits };
  });
  expect(actionResult.ok).toBe(true);
  expect(actionResult.afterCredits).toBe(actionResult.beforeCredits + 7);
  const timeBefore = await page.evaluate(() => window.__GAME_DEBUG__.snapshot().state.environmentElapsed);
  const advanced = await page.evaluate(() => window.__GAME_DEBUG__.act.fastForward(0.5));
  expect(advanced).toBe(true);
  const timeAfter = await page.evaluate(() => window.__GAME_DEBUG__.snapshot().state.environmentElapsed);
  expect(timeAfter).toBeGreaterThan(timeBefore);
  const teleportResult = await page.evaluate(() => window.__GAME_DEBUG__.act.teleport(20, 20));
  expect(teleportResult).toBe(true);
  const moved = await page.evaluate(() => window.__GAME_DEBUG__.snapshot().player);
  expect(moved.x).toBe(20);
  expect(moved.y).toBe(20);
  const modalOpened = await page.evaluate(() => window.__GAME_DEBUG__.act.openModal("management"));
  expect(modalOpened).toBe(true);
  const modalSnapshot = await page.evaluate(() => window.__GAME_DEBUG__.snapshot());
  expect(modalSnapshot.modals).toContain("management-drawer");
  await page.evaluate(() => window.__GAME_DEBUG__.act.openModal("menu"));
  expect(consoleErrors).toEqual([]);
});
