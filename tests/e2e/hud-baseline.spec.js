import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test("touch-device portrait HUD and minimap baseline screenshots", async ({ page }) => {
  const browserErrors = [];
  page.on("console", (message) => { if (message.type() === "error") browserErrors.push(message.text()); });
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("requestfailed", (request) => browserErrors.push(`request failed: ${request.url()} ${request.failure()?.errorText || ""}`));

  await mkdir("artifacts/hud-baseline/mobile", { recursive: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    const snapshot = window.__GAME_DEBUG__?.snapshot?.();
    return Boolean(snapshot && snapshot.tick > 5 && snapshot.player && window.coopManager);
  });
  await expect(page.locator("#main-menu")).toBeVisible();
  await page.locator('[data-menu-go="new"]').click();
  await page.locator('#new-save-slots [data-save-slot="1"]').click();
  await expect(page.locator("#main-menu")).toBeHidden();
  const guideClose = page.locator("#btn-guide-close");
  if (await guideClose.isVisible().catch(() => false)) await guideClose.click();
  await page.waitForFunction(() => window.__GAME_DEBUG__?.snapshot?.()?.state?.pausedByUi === false);

  for (const viewport of [
    { width: 360, height: 800 },
    { width: 390, height: 844 },
    { width: 412, height: 915 }
  ]) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const geometry = await page.evaluate(() => {
      const ids = ["hud-top", "task-collapse", "tutorial-box", "minimap-panel", "hud-controls", "joystick-zone", "btn-action", "btn-build-mode", "hud-bottom"];
      const rect = (id) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return { x: Math.round(r.x), y: Math.round(r.y), right: Math.round(r.right), bottom: Math.round(r.bottom),
          width: Math.round(r.width), height: Math.round(r.height), display: s.display, zIndex: s.zIndex,
          position: s.position, hiddenClass: el.classList.contains("hidden"), expanded: el.classList.contains("expanded") };
      };
      return { viewport: { width: innerWidth, height: innerHeight }, layout: document.body.dataset.layout,
        touch: matchMedia("(pointer: coarse)").matches, nodes: Object.fromEntries(ids.map((id) => [id, rect(id)])) };
    });
    console.log("TOUCH_PORTRAIT_HUD_BASELINE " + JSON.stringify(geometry));
    await page.screenshot({ path: `artifacts/hud-baseline/mobile/portrait-${viewport.width}x${viewport.height}.png` });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.locator("#minimap-canvas").click({ position: { x: 70, y: 70 } });
  await expect(page.locator("#minimap-panel")).toHaveClass(/expanded/);
  await page.screenshot({ path: "artifacts/hud-baseline/mobile/portrait-minimap-expanded-390x844.png" });
  await page.locator("#btn-minimap-close").click();
  await expect(page.locator("#minimap-panel")).not.toHaveClass(/expanded/);

  const hiddenDisplay = await page.locator("#minimap-panel").evaluate((el) => {
    el.classList.add("hidden");
    const display = getComputedStyle(el).display;
    el.classList.remove("hidden");
    return display;
  });
  console.log("TOUCH_MINIMAP_HIDDEN_DISPLAY " + hiddenDisplay);
  expect(browserErrors).toEqual([]);
});
