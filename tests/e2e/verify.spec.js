import { test, expect } from "@playwright/test";

test("fast real-game verification: boot, live state, responsive UI and player movement", async ({ page }) => {
  const browserErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("requestfailed", (request) => browserErrors.push(`request failed: ${request.url()} ${request.failure()?.errorText || ""}`));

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

  await page.waitForFunction(() => window.__GAME_DEBUG__?.snapshot?.()?.fps > 30);
  const initial = await page.evaluate(() => window.__GAME_DEBUG__.snapshot());
  expect(initial.ok).toBe(true);
  expect(initial.errors).toEqual([]);
  expect(initial.brokenRules).toEqual([]);
  expect(initial.player).toEqual(expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }));
  expect(initial.network).toEqual(expect.objectContaining({
    role: "none", roomId: "", connected: false, peerCount: 0,
    lastPacketTick: 0, transport: "none"
  }));
  expect(initial.entitiesSummary.totalBuildings).toBeGreaterThanOrEqual(0);
  expect(initial.uiLayout.viewport).toEqual({ width: 390, height: 844 });

  const mobileDiagnostics = await page.evaluate(() => {
    const rect = (id) => {
      const element = document.getElementById(id);
      if (!element) return null;
      const r = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return { x: r.x, y: r.y, w: r.width, h: r.height, position: style.position, bottom: style.bottom };
    };
    const controls = getComputedStyle(document.getElementById("hud-controls"));
    return {
      viewport: { width: innerWidth, height: innerHeight },
      layout: document.body.dataset.layout,
      buildMode: rect("btn-build-mode"),
      zoomIn: rect("btn-zoom-in"),
      zoomOut: rect("btn-zoom-out"),
      controls: { transform: controls.transform, filter: controls.filter, backdropFilter: controls.backdropFilter, contain: controls.contain, clipPath: controls.clipPath }
    };
  });
  const mobileOverlaps = await page.evaluate(() => window.__GAME_DEBUG__.checkUiOverlaps());
  expect(mobileOverlaps, JSON.stringify(mobileDiagnostics)).toEqual([]);

  const beforeMove = initial.player;
  await page.keyboard.down("d");
  await page.waitForFunction((x) => {
    const player = window.__GAME_DEBUG__?.snapshot?.()?.player;
    return player && player.x > x + 0.05;
  }, beforeMove.x);
  await page.keyboard.up("d");

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const desktop = await page.evaluate(() => window.__GAME_DEBUG__.snapshot());
  expect(desktop.viewport).toMatchObject({ w: 1280, h: 720 });
  expect(desktop.ok).toBe(true);
  const desktopOverlaps = await page.evaluate(() => window.__GAME_DEBUG__.checkUiOverlaps());
  expect(desktopOverlaps).toEqual([]);
  expect(desktop.player.x).toBeGreaterThan(beforeMove.x + 0.05);
  expect(browserErrors).toEqual([]);
  await page.close();
});
