import { test, expect } from "@playwright/test";

test("deep QA: portrait 390x844 start, gameplay, pause and restart", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push({ type: "console.error", text: message.text() });
  });
  page.on("pageerror", (error) => errors.push({ type: "pageerror", text: error.stack || error.message }));

  await page.goto("/?debug=1");
  await expect(page.locator("#menu-diagnostic")).toContainText("menu sú spustené", { timeout: 15_000 });
  await page.locator('[data-menu-go="new"]').click();
  await expect(page.locator("#new-save-slots [data-save-slot]")).toHaveCount(5);
  await page.locator('#new-save-slots [data-save-slot="1"]').click();
  await expect(page.locator("#main-menu")).toBeHidden({ timeout: 10_000 });
  const guideClose = page.locator("#btn-guide-close");
  if (await guideClose.isVisible().catch(() => false)) await guideClose.click();

  const initial = await page.evaluate(() => window.__factoryDebugSnapshot?.());
  expect(initial).toBeTruthy();
  expect(initial.credits).toBe(150);

  await page.keyboard.down("d");
  await page.waitForTimeout(450);
  await page.keyboard.up("d");
  await page.keyboard.down("w");
  await page.waitForTimeout(450);
  await page.keyboard.up("w");
  const moved = await page.evaluate(() => window.__factoryDebugSnapshot?.());
  expect(Math.hypot(moved.player.x - initial.player.x, moved.player.y - initial.player.y)).toBeGreaterThan(0.05);

  const actionHit = await page.evaluate(() => {
    const button = document.getElementById("btn-action");
    const rect = button.getBoundingClientRect();
    return document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)?.id || "";
  });
  expect(actionHit).toBe("btn-action");
  await page.locator("#btn-action").click();
  await page.locator("#btn-backpack").click();
  await expect(page.locator("#satisfactory-drawer")).toBeVisible();
  await page.locator("#btn-close-inv").click();
  await page.locator("#btn-management").click();
  await expect(page.locator("#management-drawer")).toBeVisible();
  await page.locator("#btn-close-mgmt").click();
  const minimap = page.locator("#minimap-panel");
  if (await minimap.isVisible()) await page.locator("#btn-minimap").click();
  else await page.locator("#btn-minimap").click();
  await expect(minimap).toBeVisible();
  await page.locator("#btn-minimap").click();

  // Opening the main menu pauses the single-player simulation clock.
  await page.locator("#btn-menu-toggle").click();
  await expect(page.locator("#main-menu")).toBeVisible();
  const paused = await page.evaluate(() => window.__factoryDebugSnapshot?.().environmentElapsed);
  await page.waitForTimeout(900);
  const stillPaused = await page.evaluate(() => window.__factoryDebugSnapshot?.().environmentElapsed);
  expect(stillPaused).toBe(paused);
  await page.keyboard.press("Escape");
  await expect(page.locator("#main-menu")).toBeHidden();

  // Restart into an empty second save slot and verify clean starter state.
  await page.locator("#btn-menu-toggle").click();
  await page.locator('[data-menu-go="new"]').click();
  await page.locator('#new-save-slots [data-save-slot="2"]').click();
  await expect(page.locator("#main-menu")).toBeHidden({ timeout: 10_000 });
  if (await guideClose.isVisible().catch(() => false)) await guideClose.click();
  const restarted = await page.evaluate(() => window.__factoryDebugSnapshot?.());
  expect(restarted.credits).toBe(150);
  expect(restarted.placedBuildings).toBe(0);
  expect(restarted.player.inventory.iron_ore || 0).toBe(0);
  expect(errors, "No console.error or pageerror should occur in the portrait run").toEqual([]);
});