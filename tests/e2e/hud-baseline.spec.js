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
  const tap = async (selector) => {
    const target = page.locator(selector);
    const bounds = await target.boundingBox();
    if (!bounds) throw new Error(`Touch target not visible: ${selector}`);
    await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  };
  await expect(page.locator("#main-menu")).toBeVisible();
  await tap('[data-menu-go="new"]');
  await tap('#new-save-slots [data-save-slot="1"]');
  await expect(page.locator("#main-menu")).toBeHidden();
  const guideClose = page.locator("#btn-guide-close");
  if (await guideClose.isVisible().catch(() => false)) await tap("#btn-guide-close");
  await page.waitForFunction(() => window.__GAME_DEBUG__?.snapshot?.()?.state?.pausedByUi === false);

  const compactHeaderDisplay = await page.locator("#minimap-panel .minimap-header").evaluate((el) => getComputedStyle(el).display);
  const compactCloseDisplay = await page.locator("#btn-minimap-close").evaluate((el) => getComputedStyle(el).display);
  expect(compactHeaderDisplay).toBe("flex");
  expect(compactCloseDisplay).toBe("none");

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
        touch: matchMedia("(pointer: coarse)").matches, mouseMode: document.body.classList.contains("mouse-mode"), nodes: Object.fromEntries(ids.map((id) => [id, rect(id)])) };
    });
    console.log("TOUCH_PORTRAIT_HUD_BASELINE " + JSON.stringify(geometry));
    await page.screenshot({ path: `artifacts/hud-baseline/mobile/portrait-${viewport.width}x${viewport.height}.png` });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await tap("#minimap-canvas");
  await expect(page.locator("#minimap-panel")).toHaveClass(/expanded/);
  const expandedBounds = await page.locator("#minimap-panel").evaluate((el) => {
    const r = el.getBoundingClientRect();
    const close = document.getElementById("btn-minimap-close");
    const c = close.getBoundingClientRect();
    const hit = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2);
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom,
      closeVisible: c.width > 0 && c.height > 0, closeHitTarget: hit === close || close.contains(hit),
      viewport: { width: innerWidth, height: innerHeight } };
  });
  console.log("TOUCH_MINIMAP_EXPANDED_BOUNDS " + JSON.stringify(expandedBounds));
  expect(expandedBounds.left).toBeGreaterThanOrEqual(0);
  expect(expandedBounds.top).toBeGreaterThanOrEqual(0);
  expect(expandedBounds.right).toBeLessThanOrEqual(expandedBounds.viewport.width);
  expect(expandedBounds.bottom).toBeLessThanOrEqual(expandedBounds.viewport.height);
  expect(expandedBounds.closeVisible).toBe(true);
  expect(expandedBounds.closeHitTarget).toBe(true);
  await page.screenshot({ path: "artifacts/hud-baseline/mobile/portrait-minimap-expanded-390x844.png" });
  await tap("#btn-minimap-close");
  await expect(page.locator("#minimap-panel")).not.toHaveClass(/expanded/);

  const hiddenDisplay = await page.locator("#minimap-panel").evaluate((el) => {
    el.classList.add("hidden");
    const display = getComputedStyle(el).display;
    el.classList.remove("hidden");
    return display;
  });
  console.log("TOUCH_MINIMAP_HIDDEN_DISPLAY " + hiddenDisplay);
  expect(hiddenDisplay).toBe("none");
  const finalLayout = await page.evaluate(() => {
    const panel = document.getElementById("minimap-panel").getBoundingClientRect();
    const ids = ["hud-top", "task-collapse", "tutorial-box", "hud-controls", "joystick-zone", "btn-action", "btn-build-mode"];
    const overlaps = ids.filter((id) => {
      const el = document.getElementById(id);
      if (!el || getComputedStyle(el).display === "none") return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && panel.left < r.right && panel.right > r.left && panel.top < r.bottom && panel.bottom > r.top;
    });
    return { mouseMode: document.body.classList.contains("mouse-mode"), joystickDisplay: getComputedStyle(document.getElementById("joystick-zone")).display, overlaps };
  });
  console.log("TOUCH_MINIMAP_LAYOUT_ASSERTION " + JSON.stringify(finalLayout));
  expect(finalLayout.mouseMode).toBe(false);
  expect(finalLayout.joystickDisplay).not.toBe("none");
  expect(finalLayout.overlaps).toEqual([]);
  expect(browserErrors).toEqual([]);
});
