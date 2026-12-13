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
      return { x: r.x, y: r.y, w: r.width, h: r.height, position: style.position, bottom: style.bottom, display: style.display };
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
  expect(mobileDiagnostics.layout).toBe("phone-portrait");
  expect(mobileDiagnostics.zoomIn.display).toBe("none");
  expect(mobileDiagnostics.zoomOut.display).toBe("none");
  const mobileOverlaps = await page.evaluate(() => window.__GAME_DEBUG__.checkUiOverlaps());
  expect(mobileOverlaps, JSON.stringify(mobileDiagnostics)).toEqual([]);

  // Capture real gameplay HUD baselines on supported portrait phone widths.
  // These are uploaded by CI so geometry and actual pixels can be reviewed together.
  const { mkdir } = await import("node:fs/promises");
  await mkdir("artifacts/hud-baseline/desktop", { recursive: true });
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
        nodes: Object.fromEntries(ids.map((id) => [id, rect(id)])) };
    });
    console.log("PORTRAIT_HUD_BASELINE " + JSON.stringify(geometry));
    await page.screenshot({ path: `artifacts/hud-baseline/desktop/portrait-${viewport.width}x${viewport.height}.png` });
  }

  // Capture expanded minimap separately, then restore the compact live preview.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.locator("#minimap-canvas").click({ position: { x: 70, y: 70 } });
  await expect(page.locator("#minimap-panel")).toHaveClass(/expanded/);
  await page.screenshot({ path: "artifacts/hud-baseline/desktop/portrait-minimap-expanded-390x844.png" });
  await page.locator("#btn-minimap-close").click();
  await expect(page.locator("#minimap-panel")).not.toHaveClass(/expanded/);
  const hiddenDisplay = await page.locator("#minimap-panel").evaluate((el) => {
    el.classList.add("hidden");
    const display = getComputedStyle(el).display;
    el.classList.remove("hidden");
    return display;
  });
  console.log("MINIMAP_HIDDEN_DISPLAY " + hiddenDisplay);

  // Research must retain a real scroll viewport in portrait and short landscape.
  await page.locator("#btn-management-open").click();
  await page.locator('#management-drawer [data-mgmt-tab="research"]').click();

  const inspectManagementHeader = async (expectHorizontalScroll) => {
    const header = await page.evaluate(() => {
      const root = document.querySelector("#management-drawer");
      const headerEl = document.querySelector("#mgmt-header");
      const topLine = headerEl?.querySelector(".mgmt-header__topline");
      const brand = topLine?.querySelector(".mgmt-header__brand");
      const title = brand?.querySelector(".mgmt-brand-copy strong");
      const close = topLine?.querySelector("#btn-close-mgmt");
      const nav = headerEl?.querySelector(".mgmt-nav");
      const tabs = [...(nav?.querySelectorAll(".mgmt-nav__tab") || [])];
      const rect = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
      };
      return {
        titleText: title?.textContent?.trim() || "",
        titleClipped: Boolean(title && title.scrollWidth > title.clientWidth + 1),
        brand: rect(brand),
        title: rect(title),
        close: rect(close),
        topLine: rect(topLine),
        header: rect(headerEl),
        nav: rect(nav),
        navClientWidth: nav?.clientWidth || 0,
        navScrollWidth: nav?.scrollWidth || 0,
        tabs: tabs.map(rect)
      };
    });
    expect(header.titleText).toBe("MANAŽMENT");
    expect(header.titleClipped, JSON.stringify(header)).toBe(false);
    expect(header.close.left).toBeGreaterThanOrEqual(header.brand.right - 1);
    expect(header.close.right).toBeLessThanOrEqual(header.topLine.right + 1);
    expect(header.close.top).toBeGreaterThanOrEqual(header.topLine.top - 1);
    expect(header.close.bottom).toBeLessThanOrEqual(header.topLine.bottom + 1);
    expect(header.tabs.length).toBeGreaterThan(0);
    for (const tab of header.tabs) {
      expect(tab.height, JSON.stringify(header)).toBeGreaterThan(0);
      expect(tab.top).toBeGreaterThanOrEqual(header.nav.top - 1);
      expect(tab.bottom).toBeLessThanOrEqual(header.nav.bottom + 1);
    }
    if (expectHorizontalScroll) {
      expect(header.navScrollWidth).toBeGreaterThan(header.navClientWidth);
    }
  };

  for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 412, height: 915 }]) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect.poll(() => page.evaluate(() => document.body.dataset.layout)).toBe("phone-portrait");
    await inspectManagementHeader(true);
  }

  const researchList = page.locator("#mgmt-scroll-body .research-list");
  await expect(researchList).toBeVisible();
  await expect(researchList.locator(".research-node").first()).toBeVisible();
  await expect(page.locator("#mgmt-footer [data-research-filter].is-active")).toHaveCount(0);
  await expect.poll(() => researchList.evaluate((el) => el.clientHeight)).toBeGreaterThan(80);

  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect.poll(() => page.evaluate(() => document.body.dataset.layout)).toBe("phone-landscape");
  await inspectManagementHeader(false);
  const landscapeResearch = await researchList.evaluate((el) => {
    const drawer = document.querySelector("#management-drawer");
    const body = document.querySelector("#mgmt-scroll-body");
    const consolePanel = body?.querySelector(".research-console");
    const hero = consolePanel?.querySelector(".research-console__hero");
    const footer = document.querySelector("#mgmt-footer");
    const metrics = (node) => node ? {
      height: node.getBoundingClientRect().height,
      clientHeight: node.clientHeight,
      display: getComputedStyle(node).display,
      minHeight: getComputedStyle(node).minHeight,
      flex: getComputedStyle(node).flex,
      gridRows: getComputedStyle(node).gridTemplateRows
    } : null;
    return {
      height: el.clientHeight,
      scrollHeight: el.scrollHeight,
      overflowY: getComputedStyle(el).overflowY,
      drawer: metrics(drawer),
      header: metrics(document.querySelector("#mgmt-header")),
      body: metrics(body),
      console: metrics(consolePanel),
      hero: metrics(hero),
      footer: metrics(footer)
    };
  });
  expect(landscapeResearch.drawer.display).toBe("grid");
  // 80px is the minimum usable viewport; scrollability and real scroll movement are asserted below.
  expect(landscapeResearch.height, JSON.stringify(landscapeResearch)).toBeGreaterThan(80);
  expect(landscapeResearch.scrollHeight).toBeGreaterThan(landscapeResearch.height);
  expect(landscapeResearch.overflowY).toBe("auto");
  await researchList.hover();
  await page.mouse.wheel(0, 500);
  await expect.poll(() => researchList.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page.locator("#btn-close-mgmt").click();
  await expect(page.locator("#management-drawer")).toBeHidden();
  for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 412, height: 915 }]) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect.poll(() => page.evaluate(() => document.body.dataset.layout)).toBe("phone-portrait");
    await page.locator("#btn-backpack").click();
    const inventory = page.locator("#satisfactory-drawer");
    await expect(inventory).toBeVisible();
    const closeHitTest = await page.evaluate(() => {
      const close = document.querySelector("#btn-close-inv");
      const hudTop = document.querySelector("#hud-top");
      if (!close || !hudTop) return null;
      const r = close.getBoundingClientRect();
      const target = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        closeZ: Number(getComputedStyle(document.querySelector("#satisfactory-drawer")).zIndex),
        hudTopZ: Number(getComputedStyle(hudTop).zIndex),
        closeIsTopHitTarget: target === close || close.contains(target)
      };
    });
    expect(closeHitTest, JSON.stringify({ viewport, closeHitTest })).not.toBeNull();
    expect(closeHitTest.closeZ).toBeGreaterThan(closeHitTest.hudTopZ);
    expect(closeHitTest.closeIsTopHitTarget).toBe(true);
    await page.locator("#btn-close-inv").click();
    await expect(inventory).toBeHidden();
  }


  // A 900x600 tablet landscape must not inherit the compact phone landscape HUD.
  await page.setViewportSize({ width: 900, height: 600 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const tabletLandscape = await page.evaluate(() => ({
    layout: document.body.dataset.layout,
    controlsWidth: getComputedStyle(document.getElementById("hud-controls")).width,
    controlsDisplay: getComputedStyle(document.getElementById("hud-controls")).display
  }));
  expect(tabletLandscape.layout).toBe("tablet-landscape");
  expect(tabletLandscape.controlsWidth).toBe("204px");
  expect(tabletLandscape.controlsDisplay).toBe("grid");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

  const beforeMove = initial.player;
  await page.keyboard.down("d");
  await page.waitForFunction((x) => {
    const player = window.__GAME_DEBUG__?.snapshot?.()?.player;
    return player && player.x > x + 0.05;
  }, beforeMove.x);
  await page.keyboard.up("d");

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const desktop = await page.evaluate(() => ({
    snapshot: window.__GAME_DEBUG__.snapshot(),
    zoomInDisplay: getComputedStyle(document.getElementById("btn-zoom-in")).display,
    zoomOutDisplay: getComputedStyle(document.getElementById("btn-zoom-out")).display
  }));
  expect(desktop.zoomInDisplay).not.toBe("none");
  expect(desktop.zoomOutDisplay).not.toBe("none");
  const desktopSnapshot = desktop.snapshot;
  expect(desktopSnapshot.viewport).toMatchObject({ w: 1280, h: 720 });
  expect(desktopSnapshot.ok).toBe(true);
  const desktopOverlaps = await page.evaluate(() => window.__GAME_DEBUG__.checkUiOverlaps());
  expect(desktopOverlaps).toEqual([]);
  expect(desktopSnapshot.player.x).toBeGreaterThan(beforeMove.x + 0.05);
  expect(browserErrors).toEqual([]);
  await page.close();
});
