import { test, expect } from "@playwright/test";
import { RESEARCH_NODES } from "../../Data/research.js";
import { mkdir } from "node:fs/promises";

async function activate(locator, isMobile = false) {
  if (isMobile) await locator.tap();
  else await locator.click();
}

async function waitForRenderFrame(page) {
  // Camera/debug visit helpers update the scene synchronously. Two animation
  // frames let the renderer present the new view without fixed 500–700 ms sleeps.
  await page.evaluate(() => new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }));
}

async function captureVisual(page, path) {
  await waitForRenderFrame(page);
  await page.screenshot({ path, fullPage: false, animations: "disabled" });
}

async function openFreshGame(page, isMobile = false) {
  await page.goto("/?debug=1", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#menu-diagnostic")).toContainText("menu sú spustené", { timeout: 15_000 });
  await expect(page.locator("#main-menu")).toBeVisible();
  await activate(page.locator('[data-menu-go="new"]'), isMobile);
  await expect(page.locator('[data-menu-page="new"]')).toBeVisible();
  await expect(page.locator("#new-save-slots [data-save-slot]")).toHaveCount(5);
  await activate(page.locator('#new-save-slots [data-save-slot="1"]'), isMobile);
  await expect(page.locator("#main-menu")).toBeHidden({ timeout: 10_000 });
  const guideClose = page.locator("#btn-guide-close");
  if (await guideClose.isVisible().catch(() => false)) await activate(guideClose, isMobile);
  await expect(page.locator("#gameCanvas")).toBeVisible();
  if (isMobile) await expect(page.locator("#game-debug-tuner")).toBeHidden();
}

test.describe("Player astronaut visual validation", () => {
  // Review artifact: retain a real browser recording so gait can be inspected frame by frame.
  test("player movement video: records a complete eight-direction walking cycle", async ({ page, isMobile }) => {
    test.skip(isMobile, "The review video is recorded in desktop Chromium.");
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await openFreshGame(page, false);
    const framed = await page.evaluate(() => Boolean(window.__factoryDebugSnapshot?.()?.player));
    expect(framed).toBe(true);
    for (let zoomStep = 0; zoomStep < 3; zoomStep++) await page.locator("#btn-zoom-in").click();
    await page.addStyleTag({ content: `
      #hud-top, #tutorial-box, #hud-controls, #joystick-zone, #btn-action,
      #build-submenu, #hud-bottom, #minimap-panel, #factory-debug,
      #factory-debug-toggle, #menu-diagnostic, #colony-guide, #main-menu,
      #satisfactory-drawer, #transfer-modal { display:none !important; }
    ` });
    await waitForRenderFrame(page);
    const directions = [
      ["d"], ["d", "s"], ["s"], ["a", "s"],
      ["a"], ["a", "w"], ["w"], ["d", "w"]
    ];
    for (const keys of directions) {
      const before = await page.evaluate(() => window.__GAME_DEBUG__.snapshot().player);
      for (const key of keys) await page.keyboard.down(key);
      await page.waitForFunction(({ x, y }) => {
        const player = window.__GAME_DEBUG__?.snapshot?.()?.player;
        return player && Math.hypot(player.x - x, player.y - y) > 0.05;
      }, { x: before.x, y: before.y });
      for (const key of keys) await page.keyboard.up(key);
      await page.waitForFunction(() => {
        const player = window.__GAME_DEBUG__?.snapshot?.()?.player;
        return player && (player.animState === "idle" || !player.moving);
      });
    }
    await waitForRenderFrame(page);
    const snapshot = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(snapshot?.loopError || "").toBe("");
    expect(page.__factoryBrowserErrors).toEqual([]);
  });

  test("player gameplay: real keyboard movement animates the astronaut without target rings", async ({ page, isMobile }) => {
    test.skip(isMobile, "Keyboard movement validation runs in desktop Chromium.");
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await openFreshGame(page, false);
    const framed = await page.evaluate(() => Boolean(window.__factoryDebugSnapshot?.()?.player));
    expect(framed).toBe(true);
    for (let zoomStep = 0; zoomStep < 3; zoomStep++) await page.locator("#btn-zoom-in").click();
    await page.addStyleTag({ content: `
      #hud-top, #tutorial-box, #hud-controls, #joystick-zone, #btn-action,
      #build-submenu, #hud-bottom, #minimap-panel, #factory-debug,
      #factory-debug-toggle, #menu-diagnostic, #colony-guide, #main-menu,
      #satisfactory-drawer, #transfer-modal { display:none !important; }
    ` });
    const before = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    await page.keyboard.down("d");
    await page.waitForFunction((x) => {
      const player = window.__GAME_DEBUG__?.snapshot?.()?.player;
      return player && player.x > x + 0.05;
    }, before.player.x);
    const moved = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(moved.player.x).toBeGreaterThan(before.player.x + 0.05);
    await waitForRenderFrame(page);
    await mkdir("screenshots", { recursive: true });
    await page.screenshot({ path: "screenshots/02-player-gameplay.png", animations: "disabled" });
    await page.keyboard.up("d");
    expect(page.__factoryBrowserErrors).toEqual([]);
    const snapshot = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(snapshot?.loopError || "").toBe("");
  });
});




async function openSeededManagementGame(page, scenario) {
  await page.goto("/?debug=1", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#menu-diagnostic")).toContainText("menu sú spustené", { timeout: 15_000 });
  await expect(page.locator("#main-menu")).toBeVisible();
  const saved = await page.evaluate(async (kind) => {
    const { createInitialState, saveGame } = await import("/Core/state.js");
    const { RESEARCH_NODES } = await import("/Data/research.js");
    const state = createInitialState();
    if (kind === "research") {
      state.furnaceSite.completed = true;
      state.launchPad.completed = true;
      state.research.archaeologyData = 3;
      state.research.unlocked.basic_automation = false;
      state.credits = 5000;
      for (const node of Object.values(RESEARCH_NODES)) {
        for (const [itemId, quantity] of Object.entries(node.cost || {})) {
          state.hub.storage[itemId] = (Number(state.hub.storage[itemId]) || 0) + quantity;
        }
      }
    } else if (kind === "drones") {
      state.credits = 1000;
      state.hub.storage.wire_coil = 4;
      state.hub.storage.power_coil = 2;
      state.placedBuildings.push(
        { id: "qa-warehouse", type: "storage", x: 13, y: 13, storage: { iron_plate: 12, iron_ore: 12, ration_pack: 12 } },
        { id: "qa-smelter", type: "smelter", x: 15, y: 13, durability: 50, inputs: {}, outputs: {} }
      );
    }
    return saveGame(state, 1);
  }, scenario);
  expect(saved, "Could not seed the management test save").toBe(true);
  await activate(page.locator('[data-menu-go="continue"]'));
  const slot = page.locator('#continue-save-slots [data-save-slot="1"]');
  await expect(slot).toBeEnabled();
  await activate(slot);
  await expect(page.locator("#main-menu")).toBeHidden({ timeout: 10_000 });
  const guideClose = page.locator("#btn-guide-close");
  if (await guideClose.isVisible().catch(() => false)) await activate(guideClose);
  await expect(page.locator("#gameCanvas")).toBeVisible();
  const openButton = page.locator("#btn-management-open, #btn-management").first();
  await expect(openButton).toBeVisible();
  await activate(openButton);
  await expect(page.locator("#management-drawer")).toBeVisible();
}

test.describe("Manažment kolónie – kompletná vizuálna kontrola", () => {
  const tabs = [
    ["overview", "PREHĽAD"],
    ["research", "VÝSKUM"],
    ["production", "VÝROBA"],
    ["energy", "ENERGIA"],
    ["logistics", "LOGISTIKA"],
    ["storages", "ZÁSOBY"],
    ["drones", "DRONY"],
    ["orders", "ZÁKAZKY"],
    ["expeditions", "EXPEDÍCIE"],
    ["upgrades", "VYLEPŠENIA"],
    ["colony", "KOLÓNIA"]
  ];

  for (const viewport of ["desktop", "mobile-landscape"]) {
    test(`captures and checks every management tab – ${viewport}`, async ({ page, isMobile }) => {
      test.setTimeout(90_000);
      test.skip(viewport === "mobile-landscape" && !isMobile, "Touch layout is captured in the mobile Chromium project.");
      test.skip(viewport === "desktop" && isMobile, "Desktop layout is captured in desktop Chromium.");
      await page.setViewportSize(viewport === "desktop"
        ? { width: 1440, height: 900 }
        : { width: 844, height: 390 });
      await openFreshGame(page, isMobile);
      const openButton = page.locator("#btn-management-open, #btn-management").first();
      await expect(openButton).toBeVisible();
      await activate(openButton, isMobile);
      const drawer = page.locator("#management-drawer");
      await expect(drawer).toBeVisible();
      const nav = drawer.locator(".mgmt-nav");
      await expect(nav.locator("[data-mgmt-tab]")).toHaveCount(tabs.length);
      await mkdir(`screenshots/management-${viewport}`, { recursive: true });

      for (let index = 0; index < tabs.length; index++) {
        const [id, label] = tabs[index];
        const tab = nav.locator(`[data-mgmt-tab="${id}"]`);
        await tab.scrollIntoViewIfNeeded();
        await activate(tab, isMobile);
        await expect(tab).toHaveAttribute("aria-pressed", "true");
        await expect(drawer.locator("#mgmt-scroll-body")).not.toBeEmpty();
        if (id === "research") {
          await expect(drawer.getByText("TECHNOLOGICKÝ STROM", { exact: true })).toBeVisible();
          await expect(drawer.locator(".research-legend [data-research-filter]")).toHaveCount(3);
          // The research screen opens with the complete technology directory visible.
          // No category filter is active until the player chooses one.
          await expect(drawer.locator(".research-legend [data-research-filter].is-active")).toHaveCount(0);
          await expect(drawer.locator(".research-list")).toBeVisible();
          await expect(drawer.locator(".research-list .research-node")).toHaveCount(Object.keys(RESEARCH_NODES).length);
        }
        if (id === "expeditions") {
          await expect(drawer.locator("#mgmt-scroll-body")).not.toContainText(/Volcanic Rift|Rustlands|Copper Dunes|Silicon Highlands|Carbon Basin|storm|rain/);
        }
        await waitForRenderFrame(page);
        await page.screenshot({
          path: `screenshots/management-${viewport}/${String(index + 1).padStart(2, "0")}-${id}.png`,
          animations: "disabled"
        });
      }

      const navMetrics = await nav.evaluate(el => ({
        clientWidth: el.clientWidth,
        scrollWidth: el.scrollWidth,
        tabCount: el.querySelectorAll("[data-mgmt-tab]").length
      }));
      expect(navMetrics.tabCount).toBe(tabs.length);
      expect(navMetrics.clientWidth).toBeGreaterThan(0);
      expect(page.__factoryBrowserErrors).toEqual([]);
      const snapshot = await page.evaluate(() => window.__factoryDebugSnapshot?.());
      expect(snapshot?.loopError || "").toBe("");
    });
  }
});


test.describe("Manažment kolónie – skutočné akcie výskumu a dronov", () => {
  test("research screen unlocks every technology in order when the HUB has all required materials", async ({ page, isMobile }) => {
    test.skip(isMobile, "The seeded progression test runs in desktop Chromium.");
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSeededManagementGame(page, "research");
    const drawer = page.locator("#management-drawer");
    await drawer.locator('[data-mgmt-tab="research"]').click();
    await expect(drawer.locator('[data-unlock-research="basic_automation"]')).toBeEnabled();
    await expect(drawer.locator(".research-node h3").first()).toHaveText("Základná automatizácia");

    for (let index = 0; index < Object.keys(RESEARCH_NODES).length; index++) {
      const id = Object.keys(RESEARCH_NODES)[index];
      const action = drawer.locator('[data-unlock-research="' + id + '"]');
      await expect(action, id + " must become available in prerequisite order").toBeEnabled();
      await action.click();
      await expect(drawer.locator('[data-unlock-research="' + id + '"]')).toHaveCount(0);
      if (index + 1 < Object.keys(RESEARCH_NODES).length) {
        const nextId = Object.keys(RESEARCH_NODES)[index + 1];
        await expect(drawer.locator('[data-unlock-research="' + nextId + '"]')).toBeEnabled();
      }
    }
    await expect(drawer.locator("[data-unlock-research]")).toHaveCount(0);
    expect(page.__factoryBrowserErrors).toEqual([]);
  });

  test("drone controls buy the fleet and assign service, logistics, production and colony supply", async ({ page, isMobile }) => {
    test.skip(isMobile, "The seeded drone interaction test runs in desktop Chromium.");
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSeededManagementGame(page, "drones");
    const drawer = page.locator("#management-drawer");
    await drawer.locator('[data-mgmt-tab="drones"]').click();

    await drawer.locator("[data-drone-buy]").click();
    await expect(drawer.locator("#mgmt-scroll-body")).toContainText("ISKRA");
    await drawer.locator("[data-drone-buy]").click();
    await expect(drawer.locator("#mgmt-scroll-body")).toContainText("2 / 2");
    await expect(drawer.locator("[data-drone-buy]")).toBeDisabled();

    await drawer.locator('[data-drone-target="drone-1"]').selectOption("qa-smelter");
    await expect(drawer.locator("#mgmt-scroll-body")).toContainText("STROJE V SERVISE");
    await expect(drawer.locator("#mgmt-scroll-body")).toContainText("1");

    await drawer.locator('[data-drone-mode="drone-1"]').selectOption("supply");
    await drawer.locator('[data-drone-storage="drone-1"]').selectOption("qa-warehouse");
    await drawer.locator('[data-drone-supply-target="drone-1"]').selectOption("qa-smelter");
    await drawer.locator('[data-drone-supply-item="drone-1"]').selectOption("iron_ore");
    await expect(drawer.locator("#mgmt-scroll-body")).toContainText("Zásobuje: Tavná pec");

    await drawer.locator('[data-drone-mode="drone-2"]').selectOption("logistics");
    await drawer.locator('[data-drone-storage="drone-2"]').selectOption("qa-warehouse");
    await drawer.locator('[data-drone-item="drone-2"]').selectOption("iron_plate");
    await expect(drawer.locator("#mgmt-scroll-body")).toContainText("Logistika → HUB: Konštrukčný plát");

    await drawer.locator('[data-drone-mode="drone-2"]').selectOption("colony_supply");
    await drawer.locator('[data-drone-storage="drone-2"]').selectOption("qa-warehouse");
    await expect(drawer.locator("#mgmt-scroll-body")).toContainText("Zásobuje kolóniu potravinami");
    await expect(drawer.locator("#mgmt-scroll-body")).toContainText("STROJE V SERVISE");
    expect(page.__factoryBrowserErrors).toEqual([]);
  });
});

test.describe("Factory Tycoon – skutočný prehliadač", () => {
  test("biome preview: captures all five layered 2.5D biomes", async ({ page, isMobile }) => {
    test.skip(isMobile, "Biome evidence is captured at a consistent desktop viewport.");
    await page.setViewportSize({ width: 1280, height: 800 });
    await openFreshGame(page, false);
    const prepared = await page.evaluate(() => window.__factoryDebugVisitFullMap?.());
    expect(prepared).toBe(true);
    await waitForRenderFrame(page);
    await mkdir("screenshots", { recursive: true });
    await page.screenshot({ path: "screenshots/01-biomes-preview.png", animations: "disabled" });
    expect(page.__factoryBrowserErrors).toEqual([]);
    const snapshot = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(snapshot?.loopError || "").toBe("");
  });

  test("character preview: captures worker and drone fallbacks without legacy sprite atlases", async ({ page, isMobile }) => {
    test.skip(isMobile, "Character evidence is captured at 1280x800 desktop size.");
    await page.setViewportSize({ width: 1280, height: 800 });
    await openFreshGame(page, false);
    const count = await page.evaluate(() => window.__factoryDebugPopulateBotsNearCamera?.() || 0);
    expect(count).toBe(12);
    await waitForRenderFrame(page);
    await mkdir("screenshots", { recursive: true });
    await page.screenshot({ path: "screenshots/01-characters-preview.png", animations: "disabled" });
    const snapshot = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(snapshot?.loopError || "").toBe("");
    expect(page.__factoryBrowserErrors).toEqual([]);
  });

  test("all-elements preview: captures unified isometric buildings on sharp tiled ground", async ({ page, isMobile }) => {
    test.skip(isMobile, "Building evidence is captured at 1280x800 desktop size.");
    await page.setViewportSize({ width: 1280, height: 800 });
    await openFreshGame(page, false);
    const prepared = await page.evaluate(() => window.__factoryDebugVisitBuildingShowcase?.());
    expect(prepared).toBe(true);
    const snapshot = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(snapshot?.placedBuildings).toBeGreaterThanOrEqual(14);
    expect(snapshot?.loopError || "").toBe("");
    await waitForRenderFrame(page);
    await mkdir("screenshots", { recursive: true });
    await page.screenshot({ path: "screenshots/02-preview-all.png", animations: "disabled" });
    expect(page.__factoryBrowserErrors).toEqual([]);
  });

  test("logistics preview: captures procedural item and conveyor fallbacks", async ({ page, isMobile }) => {
    test.skip(isMobile, "Logistics evidence is captured at 1280x800 desktop size.");
    await page.setViewportSize({ width: 1280, height: 800 });
    await openFreshGame(page, false);
    const prepared = await page.evaluate(() => window.__factoryDebugVisitBuildingShowcase?.());
    expect(prepared).toBe(true);
    await waitForRenderFrame(page);
    await mkdir("screenshots", { recursive: true });
    await page.screenshot({ path: "screenshots/01-logistics-preview.png", animations: "disabled" });
    expect(page.__factoryBrowserErrors).toEqual([]);
    const snapshot = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(snapshot?.loopError || "").toBe("");
  });

  test("fixed mobile gameplay evidence: captures 390x844 touch scene and advancing animations", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Gameplay evidence is captured in a touch-enabled mobile Chromium context.");
    await page.setViewportSize({ width: 844, height: 390 });
    await openFreshGame(page, true);
    await page.evaluate(() => {
      window.__factoryDebugPrepareGameplayShowcase?.();
      document.documentElement.classList.remove("debug-mode");
    });
    const actorSnapshot = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(actorSnapshot?.droneCount).toBe(3);
    expect(actorSnapshot?.colonistCount).toBeGreaterThan(0);
    // Screenshot-only cleanup: hide interface chrome so the evidence focuses
    // on the astronaut, human colonists, drones, buildings and terrain.
    // This style is injected by Playwright only and never enters game assets.
    await page.addStyleTag({ content: `
      #hud-top, #tutorial-box, #hud-controls, #joystick-zone, #btn-action,
      #build-submenu, #hud-bottom, #minimap-panel, #factory-debug,
      #factory-debug-toggle, #menu-diagnostic, #colony-guide, #main-menu,
      #satisfactory-drawer, #transfer-modal {
        display: none !important;
      }
    ` });
    await waitForRenderFrame(page);
    const firstFrame = await page.evaluate(() => document.querySelector("#gameCanvas")?.toDataURL("image/png"));
    await page.screenshot({ path: "/tmp/work-fix.png", animations: "disabled" });
    await page.waitForFunction((frame) => document.querySelector("#gameCanvas")?.toDataURL("image/png") !== frame, firstFrame);
    const laterFrame = await page.evaluate(() => document.querySelector("#gameCanvas")?.toDataURL("image/png"));
    expect(laterFrame).not.toBe(firstFrame);
    await mkdir("screenshots", { recursive: true });
    await page.screenshot({ path: "screenshots/01-gameplay-fixed.png", animations: "disabled" });
    expect(page.__factoryBrowserErrors).toEqual([]);
    const snapshot = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(snapshot?.loopError || "").toBe("");
  });

  test("building animation evidence: captures animated production and service buildings", async ({ page, isMobile }) => {
    test.skip(isMobile, "Building animation evidence is captured at a consistent desktop viewport.");
    await page.setViewportSize({ width: 1280, height: 800 });
    await openFreshGame(page, false);
    const prepared = await page.evaluate(() => window.__factoryDebugVisitBuildingShowcase?.());
    expect(prepared).toBe(true);
    await waitForRenderFrame(page);
    // Compare the visible facility region in-page so CI transfers only a
    // scalar result rather than megabytes of canvas pixel arrays.
    const animatedBuildingPixels = await page.evaluate(async () => {
      const canvas = document.getElementById("gameCanvas");
      const context = canvas.getContext("2d");
      const before = context.getImageData(220, 130, 560, 230).data;
      await new Promise(resolve => setTimeout(resolve, 900));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const after = context.getImageData(220, 130, 560, 230).data;
      let changed = 0;
      for (let index = 0; index < before.length; index += 4) {
        if (before[index] !== after[index] ||
            before[index + 1] !== after[index + 1] ||
            before[index + 2] !== after[index + 2]) changed++;
      }
      return changed;
    });
    expect(animatedBuildingPixels, "building ambient and production effects must change visible pixels").toBeGreaterThan(5);
    await mkdir("screenshots", { recursive: true });
    await page.screenshot({ path: "screenshots/03-building-animations.png", animations: "disabled" });
    expect(page.__factoryBrowserErrors).toEqual([]);
  });

  test("visual tour: captures all five biome regions", async ({ page, isMobile }) => {
    test.skip(isMobile, "Biome evidence is captured at a consistent desktop viewport.");
    await openFreshGame(page, false);
    // Capture the real first-play view before the QA camera visits other areas.
    // Camera helpers are synchronous; wait for presentation frames instead of sleeping.
    await captureVisual(page, "test-results/biome-tour/00-start-area.png");
    const starterBasePrepared = await page.evaluate(() => window.__factoryDebugVisitStarterBase?.());
    expect(starterBasePrepared).toBe(true);
    await captureVisual(page, "test-results/biome-tour/00b-starter-base-detail.png");
    const buildingShowcasePrepared = await page.evaluate(() => window.__factoryDebugVisitBuildingShowcase?.());
    expect(buildingShowcasePrepared).toBe(true);
    await expect(page.locator("#tutorial-box")).toBeHidden();
    await captureVisual(page, "test-results/biome-tour/00c-all-buildings-showcase.png");
    // Keep the main visual tour clean; use one dedicated frame to inspect QA workers.
    const botCount = await page.evaluate(() => window.__factoryDebugPopulateBotsNearCamera?.() || 0);
    expect(botCount, "Dedicated QA worker frame must populate 12 bots").toBe(12);
    await captureVisual(page, "test-results/biome-tour/00d-robot-workers.png");
    await page.evaluate(() => window.__factoryDebugClearQaBots?.());
    const fullMapPrepared = await page.evaluate(() => window.__factoryDebugVisitFullMap?.());
    expect(fullMapPrepared, "Could not frame the complete 80x80 map").toBe(true);
    await captureVisual(page, "test-results/biome-tour/00-full-map.png");
    const biomes = [
      ["rustlands", "01-rustlands"],
      ["copper_dunes", "02-copper-dunes"],
      ["silicon_highlands", "03-silicon-highlands"],
      ["carbon_basin", "04-carbon-basin"],
      ["volcanic_rift", "05-volcanic-rift"]
    ];
    for (const [biome, filename] of biomes) {
      const prepared = await page.evaluate(id => window.__factoryDebugVisitBiome?.(id), biome);
      expect(prepared, `Could not frame biome ${biome}`).toBe(true);
      await captureVisual(page, `test-results/biome-tour/${filename}.png`);
    }
    expect(page.__factoryBrowserErrors).toEqual([]);
  });

  test("ručné označenie problému funguje dotykom aj klávesnicou a dostane sa do reportu", async ({ page, isMobile }) => {
    await page.goto("/?debug=1");
    await expect(page.locator("#menu-diagnostic")).toContainText("menu sú spustené", { timeout: 15_000 });
    await page.locator("#btn-menu-debug").click();
    const panel = page.locator("#factory-debug-panel");
    await expect(panel).toBeVisible();
    await page.locator("#factory-debug-mark").click();
    const form = page.locator("#factory-debug-mark-form");
    await expect(form).toBeVisible();
    const input = page.locator("#factory-debug-mark-input");
    await input.fill("Označenie z E2E testu");
    if (isMobile) await page.locator("#factory-debug-mark-save").tap();
    else await input.press("Enter");
    await expect(form).toBeHidden();
    await expect(page.locator("#factory-debug-list")).toContainText("HRÁČ OZNAČIL PROBLÉM: Označenie z E2E testu");
    await expect(page.locator("#factory-debug-summary")).toContainText("Označenie uložené v reporte");
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.locator("#factory-debug-copy").click();
    const copiedReport = await page.evaluate(() => navigator.clipboard.readText());
    const parsedReport = JSON.parse(copiedReport);
    expect(parsedReport.actionTimeline.some((entry) => entry.type === "USER_MARKER" && entry.description === "Označenie z E2E testu")).toBe(true);
    expect(parsedReport.events.some((entry) => entry.source === "user-marker" && entry.message.includes("Označenie z E2E testu"))).toBe(true);
  });

  test("report sa dá ručne skopírovať aj keď Android alebo prehliadač zablokuje schránku", async ({ page }) => {
    await page.goto("/?debug=1");
    await expect(page.locator("#menu-diagnostic")).toContainText("menu sú spustené", { timeout: 15_000 });
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: async () => { throw new Error("clipboard denied"); } }
      });
      document.execCommand = () => false;
    });
    await page.locator("#btn-menu-debug").click();
    await page.locator("#factory-debug-copy").click();
    const fallback = page.locator("#factory-debug-copy-fallback");
    await expect(fallback).toBeVisible();
    const reportText = await page.locator("#factory-debug-copy-text").inputValue();
    expect(JSON.parse(reportText).reportVersion).toBe(2);
    await page.locator("#factory-debug-copy-select").click();
    await expect(page.locator("#factory-debug-summary")).toContainText("označený");
  });

  test("debug konzola je skrytá mimo debug režimu a núdzovo sa otvorí pri chybe", async ({ page, isMobile }) => {
    await page.goto("/");
    await expect(page.locator("#factory-debug")).toBeHidden();

    await page.goto("/?debug=1");
    await expect(page.locator("#menu-diagnostic")).toContainText("menu sú spustené", { timeout: 15_000 });
    const menuDebug = page.locator("#btn-menu-debug");
    await expect(menuDebug).toBeVisible();
    const toggle = page.locator("#factory-debug-toggle");
    const panel = page.locator("#factory-debug-panel");

    await menuDebug.click();
    await expect(panel).toBeVisible();
    await page.locator("#factory-debug-close").click();
    await expect(panel).toBeHidden();

    await toggle.click();
    await expect(panel).toBeVisible();
    await page.locator("#factory-debug-close").click();
    await expect(panel).toBeHidden();

    await page.evaluate(() => window.dispatchEvent(new ErrorEvent("error", {
      message: "E2E simulated runtime failure",
      filename: "e2e-debug-test.js",
      lineno: 12,
      colno: 4
    })));
    await expect(panel).toBeVisible();
    await expect(page.locator("#factory-debug-list")).toContainText("E2E simulated runtime failure");
  });

  test.afterEach(async ({ page }, testInfo) => {
    const errors = page.__factoryBrowserErrors || [];
    if (errors.length) {
      await testInfo.attach("browser-errors.json", {
        body: Buffer.from(JSON.stringify(errors, null, 2)),
        contentType: "application/json"
      });
    }
    expect(errors, "V konzole alebo JavaScripte sa objavila chyba prehliadača").toEqual([]);
  });

  test("build mode separates construction from player gameplay", async ({ page, isMobile }) => {
    test.setTimeout(60_000);
    await openFreshGame(page, isMobile);
    const toggle = page.locator("#btn-build-mode");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    if (isMobile) await expect(page.locator("#joystick-zone")).toBeVisible();
    else await expect(page.locator("#joystick-zone")).toBeHidden();
    await expect(page.locator("#btn-action")).toBeVisible();
    await expect(page.locator("#btn-rotate")).toBeHidden();
    await expect(page.locator("#btn-place")).toBeHidden();
    await expect(page.locator("#hud-bottom")).toBeHidden();
    await expect(page.locator("#build-submenu")).toBeHidden();

    const before = await page.evaluate(() => window.__factoryDebugSnapshot());
    await activate(toggle, isMobile);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("body")).toHaveClass(/build-mode/);
    await expect(page.locator("#joystick-zone")).toBeHidden();
    await expect(page.locator("#btn-action")).toBeHidden();
    await expect(page.locator("#btn-rotate")).toBeVisible();
    await expect(page.locator("#btn-place")).toBeVisible();
    await expect(page.locator("#hud-bottom")).toBeVisible();

    await page.keyboard.down("w");
    await waitForRenderFrame(page);
    await page.keyboard.up("w");
    const afterKey = await page.evaluate(() => window.__factoryDebugSnapshot());
    expect(afterKey.player.x).toBeCloseTo(before.player.x, 3);
    expect(afterKey.player.y).toBeCloseTo(before.player.y, 3);
    expect(afterKey.buildMode).toBe(true);
    expect(afterKey.input.joyX).toBe(0);
    expect(afterKey.input.joyY).toBe(0);
    expect(afterKey.input.actionHeld).toBe(false);
    expect(afterKey.input.keys).not.toContain("w");

    const canvas = page.locator("#gameCanvas");
    const bounds = await canvas.boundingBox();
    const startX = bounds.x + bounds.width * 0.52;
    const startY = bounds.y + bounds.height * 0.52;
    const cameraBefore = await page.evaluate(() => window.__factoryDebugSnapshot().camera);
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 70, startY + 35, { steps: 5 });
    await page.mouse.up();
    const cameraAfter = await page.evaluate(() => window.__factoryDebugSnapshot().camera);
    expect(Math.abs(cameraAfter.x - cameraBefore.x) + Math.abs(cameraAfter.y - cameraBefore.y)).toBeGreaterThan(0.01);

    const exitBuildMode = page.locator("#btn-build-exit");
    await expect(exitBuildMode).toBeVisible();
    await activate(exitBuildMode, isMobile);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("body")).not.toHaveClass(/build-mode/);
    if (isMobile) await expect(page.locator("#joystick-zone")).toBeVisible();
    else await expect(page.locator("#joystick-zone")).toBeHidden();
    await expect(page.locator("#btn-action")).toBeVisible();
    await expect(page.locator("#btn-rotate")).toBeHidden();
    await expect(page.locator("#btn-place")).toBeHidden();
    await expect(page.locator("#hud-bottom")).toBeHidden();
    await expect(page.locator("#build-submenu")).toBeHidden();
    const afterExit = await page.evaluate(() => window.__factoryDebugSnapshot());
    expect(afterExit.buildMode).toBe(false);
    expect(afterExit.selectedTool).toBe("move");
    expect(afterExit.movingBuildingId).toBeFalsy();
    expect(afterExit.input.joyX).toBe(0);
    expect(afterExit.input.joyY).toBe(0);
    expect(afterExit.input.actionHeld).toBe(false);

    // Player Mode must reject stale construction actions and restore movement.
    await page.keyboard.press("Enter");
    await canvas.click({ position: { x: bounds.width * 0.72, y: bounds.height * 0.72 } });
    const afterPlayerTap = await page.evaluate(() => window.__factoryDebugSnapshot());
    expect(afterPlayerTap.buildMode).toBe(false);
    expect(afterPlayerTap.selectedTool).toBe("move");
    expect(afterPlayerTap.movingBuildingId).toBeFalsy();
    expect(afterPlayerTap.placedBuildings).toBe(afterExit.placedBuildings);
    await page.keyboard.down("w");
    await expect.poll(async () => {
      const current = await page.evaluate(() => window.__factoryDebugSnapshot());
      return Math.hypot(current.player.x - afterPlayerTap.player.x, current.player.y - afterPlayerTap.player.y);
    }).toBeGreaterThan(0.01);
    await page.keyboard.up("w");

    await page.keyboard.press("1");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("1");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  test("plávajúce tlačidlo otočenia reaguje na skutočný canvas pointerup", async ({ page, isMobile }) => {
    await openFreshGame(page, isMobile);
    const toggle = page.locator("#btn-build-mode");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const prepared = await page.evaluate(() => window.__factoryDebugPrepareBuildPreview(12, 12));
    expect(prepared).toBe(true);
    await expect.poll(async () => (await page.evaluate(() => window.__factoryDebugSnapshot())).floatingButtons.length).toBeGreaterThanOrEqual(2);
    await expect.poll(async () => page.evaluate(() => {
      const card = document.querySelector(".build-preview-card.active");
      const rotate = window.__factoryDebugSnapshot().floatingButtons.find(button => button.id === "rotate");
      return card && rotate ? rotate.y - rotate.r - card.getBoundingClientRect().bottom : -1;
    })).toBeGreaterThan(0);

    const before = await page.evaluate(() => window.__factoryDebugSnapshot());
    const rotate = before.floatingButtons.find(button => button.id === "rotate");
    expect(rotate).toBeTruthy();
    const canvas = page.locator("#gameCanvas");
    const bounds = await canvas.boundingBox();
    await page.evaluate(() => {
      window.__buildPointerAudit = [];
      const canvasEl = document.querySelector("#gameCanvas");
      const record = (type) => (event) => {
        if (event.target !== canvasEl) return;
        const rect = canvasEl.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const buttons = window.__factoryDebugSnapshot().floatingButtons;
        const hit = buttons.map(button => ({ id: button.id, distance: Math.hypot(x - button.x, y - button.y), radius: button.r + 6 }))
          .filter(button => button.distance <= button.radius)
          .sort((a, b) => a.distance - b.distance)[0]?.id || null;
        window.__buildPointerAudit.push({ type, pointerType: event.pointerType, x, y, hit });
      };
      window.addEventListener("pointerdown", record("down"), true);
      window.addEventListener("pointerup", record("up"), true);
      window.addEventListener("pointercancel", record("cancel"), true);
    });
    if (isMobile) await canvas.tap({ position: { x: rotate.x, y: rotate.y } });
    else await page.mouse.click(bounds.x + rotate.x, bounds.y + rotate.y);
    const pointerAudit = await page.evaluate(() => window.__buildPointerAudit);
    expect(pointerAudit, JSON.stringify({ rotate, bounds, pointerAudit })).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "down", hit: "rotate" }),
      expect.objectContaining({ type: "up", hit: "rotate" })
    ]));
    await expect.poll(async () => (await page.evaluate(() => window.__factoryDebugSnapshot())).buildDir).not.toEqual(before.buildDir);
  });

  test("menu, päť slotov, nastavenia a multiplayer formulár reagujú", async ({ page, isMobile }) => {
    await page.goto("/?debug=1");
    await expect(page.locator("#menu-diagnostic")).toContainText("menu sú spustené", { timeout: 15_000 });

    await page.locator('[data-menu-go="new"]').click();
    await expect(page.locator("#new-save-slots [data-save-slot]")).toHaveCount(5);
    await page.locator('[data-menu-page="new"] [data-menu-back]').click();

    await page.locator('[data-menu-go="continue"]').click();
    await expect(page.locator("#continue-save-slots [data-save-slot]")).toHaveCount(5);
    await expect(page.locator('#continue-save-slots [data-save-slot="1"]')).toBeDisabled();
    await page.locator('[data-menu-page="continue"] [data-menu-back]').click();

    await page.locator('[data-menu-go="multiplayer"]').click();
    await page.locator("#btn-coop-join").click();
    await expect(page.locator('[data-menu-page="multiplayer"]')).toBeVisible();
    await page.locator('[data-menu-page="multiplayer"] [data-menu-back]').click();

    await page.locator('[data-menu-go="settings"]').click();
    await page.locator("#graphics-quality").selectOption("balanced");
    await page.locator("#graphics-atmosphere").check();
    await page.locator("#audio-volume").evaluate(el => { el.value = "37"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await expect(page.locator("#audio-volume-value")).toHaveText("37 %");
    await page.locator("#audio-muted").check();
    await page.locator("#audio-muted").uncheck();
    await page.locator("#graphics-atmosphere").uncheck();
    await page.locator('[data-menu-page="settings"] [data-menu-back]').click();
    await expect(page.locator('[data-menu-page="home"]')).toBeVisible();
  });

  test("nová hra, HUD, inventár, minimapa, sprievodca a uloženie/načítanie", async ({ page, isMobile }) => {
    // This is the longest end-to-end journey and exercises many real UI panels.
    // Give mobile Chromium enough time without weakening any assertions.
    test.setTimeout(90_000);
    await openFreshGame(page, isMobile);
    await expect(page.locator("#hud-top")).toBeVisible();
    await expect(page.locator("#hud-bottom")).toBeHidden();
    await expect(page.locator("#btn-action")).toBeVisible();

    await page.locator("#btn-backpack").click();
    await expect(page.locator("#satisfactory-drawer")).toBeVisible();
    await page.locator("#btn-close-inv").click();
    await expect(page.locator("#satisfactory-drawer")).toBeHidden();

    await expect(page.locator("#minimap-panel")).toBeVisible();
    await expect(page.locator("#minimap-canvas")).toBeVisible();
    await expect(page.locator("#minimap-panel")).not.toHaveClass(/expanded/);
    await expect(page.locator("#minimap-canvas")).toHaveAttribute("aria-label", /Zväčšený výrez/);
    await expect(page.locator("#btn-minimap")).toBeHidden();
    await expect(page.locator("#minimap-panel")).toHaveCSS("position", "fixed");
    await page.locator("#minimap-canvas").click();
    await expect(page.locator("#minimap-panel")).toHaveClass(/expanded/);
    await expect(page.locator("#minimap-panel .minimap-legend")).toBeVisible();
    await expect(page.locator("#minimap-canvas")).toHaveCSS("touch-action", "none");
    await page.locator("#minimap-canvas").dispatchEvent("wheel", { deltaY: -120, clientX: 180, clientY: 180 });
    await expect(page.locator("#minimap-status")).toContainText("ZOOM 1.2×");
    await expect(page.locator("#btn-minimap-close")).toBeVisible();
    await page.locator("#btn-minimap-close").click();
    await expect(page.locator("#minimap-panel")).not.toHaveClass(/expanded/);

    await page.locator("#btn-guide").click();
    await expect(page.locator("#colony-guide")).toBeVisible();
    await page.locator("#btn-guide-next").click();
    await page.locator("#btn-guide-prev").click();
    await page.locator("#btn-guide-close").click();
    await expect(page.locator("#colony-guide")).toBeHidden();

    // Open every management section and verify that each tab actually renders.
    await page.locator("#btn-management-open").click();
    await expect(page.locator("#management-drawer")).toBeVisible();
    await expect(page.locator("#management-drawer [data-mgmt-tab]")).toHaveCount(11);
    for (const tab of ["overview", "research", "production", "energy", "logistics", "storages", "drones", "orders", "expeditions", "upgrades", "colony"]) {
      const tabButton = page.locator(`#management-drawer [data-mgmt-tab="${tab}"]`);
      await tabButton.click();
      await expect(tabButton).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#mgmt-scroll-body")).not.toBeEmpty();
    }
    await page.locator("#btn-close-mgmt").click();
    await expect(page.locator("#management-drawer")).toBeHidden();

    // Debug controls are also real UI and must open/close without exceptions.
    await page.locator("#factory-debug-toggle").click();
    await expect(page.locator("#factory-debug-panel")).toBeVisible();
    await page.locator("#factory-debug-close").click();
    await expect(page.locator("#factory-debug-panel")).toBeHidden();

    await page.locator("#btn-menu-toggle").click();
    await page.locator('[data-menu-go="continue"]').click();
    await expect(page.locator('#continue-save-slots [data-save-slot="1"]')).toBeEnabled();
    await page.locator('#continue-save-slots [data-save-slot="1"]').click();
    await expect(page.locator("#main-menu")).toBeHidden();

    await page.reload();
    await expect(page.locator("#main-menu")).toBeVisible();
    await page.locator('[data-menu-go="continue"]').click();
    await expect(page.locator('#continue-save-slots [data-save-slot="1"]')).toBeEnabled();
  });

  test("klávesnica, rotácia, zoom a kategórie ovládania menia herný stav", async ({ page, isMobile }) => {
    test.setTimeout(60_000);
    await openFreshGame(page, isMobile);
    const before = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(before?.player).toBeTruthy();

    await page.keyboard.down("d");
    await page.waitForFunction((x) => {
      const player = window.__GAME_DEBUG__?.snapshot?.()?.player;
      return player && player.x > x + 0.05;
    }, before.player.x);
    await page.keyboard.up("d");
    const moved = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(moved.player.x > before.player.x || moved.player.y !== before.player.y).toBeTruthy();

    await activate(page.locator("#btn-build-mode"), isMobile);
    await expect(page.locator("#btn-rotate")).toBeVisible();
    await page.locator("#btn-rotate").click();
    const rotated = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(rotated.buildDir).not.toEqual(moved.buildDir);

    if (isMobile) {
      await expect(page.locator("#btn-zoom-in")).toBeHidden();
      await page.keyboard.press("=");
    } else {
      await page.locator("#btn-zoom-in").click();
    }
    const zoomed = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(zoomed.zoom).toBeGreaterThan(rotated.zoom);
    if (isMobile) {
      await page.setViewportSize({ width: 1024, height: 768 });
      await waitForRenderFrame(page);
      await expect.poll(() => page.evaluate(() => document.body.dataset.layout)).toBe("tablet-landscape");
      await expect(page.locator("#btn-zoom-in")).toBeVisible();
      await page.setViewportSize({ width: 900, height: 450 });
      await waitForRenderFrame(page);
      await expect.poll(() => page.evaluate(() => document.body.dataset.layout)).toBe("phone-landscape");
      await expect(page.locator("#btn-zoom-in")).toBeHidden();
    }

    for (const category of ["belts", "mining", "production", "energy", "logistics"]) {
      await page.locator(`.cat-btn[data-cat="${category}"]`).click();
    }
    await expect(page.locator('.cat-btn[data-cat="belts"]')).toHaveClass(/active/);
    await expect(page.locator("#build-submenu")).toBeHidden();
    await expect(page.locator("#btn-place")).toBeDisabled();
    await expect(page.locator("#gameCanvas")).toBeVisible();
  });

  test("výskum: všetky karty sa dajú posúvať kolieskom, klávesnicou a na mobile", async ({ page, isMobile }) => {
    test.setTimeout(60_000);
    await openFreshGame(page, isMobile);
    await page.locator("#btn-management-open").click();
    await page.locator('#management-drawer [data-mgmt-tab="research"]').click();

    const list = page.locator("#mgmt-scroll-body .research-list");
    await expect(list).toBeVisible();
    await expect(list).toHaveAttribute("tabindex", "0");
    const metrics = await list.evaluate(el => {
      const parents = [];
      let node = el;
      for (let depth = 0; node && depth < 5; depth++, node = node.parentElement) {
        const style = getComputedStyle(node);
        parents.push({ id: node.id, className: String(node.className || ""), clientHeight: node.clientHeight, rectHeight: Math.round(node.getBoundingClientRect().height), scrollHeight: node.scrollHeight, display: style.display, flex: style.flex, flexDirection: style.flexDirection, minHeight: style.minHeight, maxHeight: style.maxHeight, overflowY: style.overflowY });
      }
      return {
        clientHeight: el.clientHeight,
        scrollHeight: el.scrollHeight,
        overflowY: getComputedStyle(el).overflowY,
        touchAction: getComputedStyle(el).touchAction,
        cards: el.querySelectorAll(".research-node").length,
        parents
      };
    });
    expect(metrics.cards).toBeGreaterThan(1);
    expect(metrics.clientHeight, JSON.stringify(metrics.parents)).toBeGreaterThan(50);
    expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);
    expect(metrics.overflowY).toBe("auto");
    expect(metrics.touchAction).toBe("pan-y");

    if (!isMobile) {
      await list.hover();
      await page.mouse.wheel(0, 650);
      await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
      await list.focus();
      await page.keyboard.press("Home");
      await expect.poll(() => list.evaluate(el => el.scrollTop)).toBe(0);
      await page.keyboard.press("End");
      await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
      await page.keyboard.press("Home");
      await expect.poll(() => list.evaluate(el => el.scrollTop)).toBe(0);
    } else {
      // Exercise native vertical touch scrolling on the actual card list.
      const bounds = await list.boundingBox();
      const x = bounds.x + Math.min(bounds.width - 18, Math.max(18, bounds.width * 0.72));
      const startY = bounds.y + bounds.height * 0.78;
      const endY = bounds.y + bounds.height * 0.28;
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: startY, id: 1 }] });
      for (let step = 1; step <= 6; step++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: startY + (endY - startY) * step / 6, id: 1 }] });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
      const afterSwipe = await list.evaluate(el => el.scrollTop);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: endY, id: 1 }] });
      for (let step = 1; step <= 6; step++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: endY + (startY - endY) * step / 6, id: 1 }] });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeLessThan(afterSwipe);
      await cdp.detach();
    }

    await list.evaluate(el => { el.scrollTop = el.scrollHeight; });
    const lastCard = list.locator(".research-node").last();
    await expect(lastCard).toBeInViewport();
    const lastBox = await lastCard.boundingBox();
    const listBox = await list.boundingBox();
    expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(listBox.y + listBox.height + 2);

    await list.evaluate(el => { el.scrollTop = 0; });
    await expect(list.locator(".research-node").first()).toBeInViewport();
    await page.locator("#btn-close-mgmt").click();
  });

  test("skutočný pohyb k ložisku, ručná ťažba a výber dostupnej suroviny v batohu", async ({ page, isMobile }) => {
    // This journey includes real movement, mining ticks and inventory UI; allow
    // extra headroom on shared CI runners without slowing successful runs.
    test.setTimeout(60_000);
    await openFreshGame(page, isMobile);
    // The minimap is a permanent top-right widget; it must not block gameplay.
    const minimap = page.locator("#minimap-panel");
    await expect(minimap).toBeVisible();
    await expect(minimap).toHaveCSS("position", "fixed");
    const canvas = page.locator("#gameCanvas");
    const box = await canvas.boundingBox();
    const before = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(before?.player?.inventory?.iron_ore).toBe(0);

    // Iron vein at (8,10): click its world-space tile using the live camera.
    const approachTile = { x: 7.5, y: 10.5 };
    const vein = { x: 8.5, y: 10.5 };
    const screen = {
      x: box.x + box.width / 2 + (approachTile.x - before.camera.x) * before.tileSize,
      y: box.y + box.height / 2 + (approachTile.y - before.camera.y) * before.tileSize
    };
    await canvas.click({ position: { x: screen.x - box.x, y: screen.y - box.y } });

    await expect.poll(async () => {
      const current = await page.evaluate(() => window.__factoryDebugSnapshot?.());
      return current.interactionTarget;
    }, { timeout: 12_000 }).toBe("deposit");
    await expect.poll(async () => (await page.evaluate(() => window.__factoryDebugSnapshot?.())).isMoving).toBe(false);

    // Each tap contributes one second to manual mining; eight taps complete one ore.
    const actionButton = page.locator("#btn-action");
    await actionButton.click();
    const firstMineProgress = await page.evaluate(() => window.__factoryDebugSnapshot?.().player.mineProgress);
    expect(firstMineProgress).toBeGreaterThan(0);
    for (let tap = 1; tap < 8; tap++) {
      await actionButton.click();
    }
    await expect.poll(async () => {
      const current = await page.evaluate(() => window.__factoryDebugSnapshot?.());
      return current.player.inventory.iron_ore;
    }, { timeout: 10_000 }).toBeGreaterThan(0);

    await page.locator("#btn-backpack").click();
    await expect(page.locator("#satisfactory-drawer")).toBeVisible();
    const copper = page.locator('#satisfactory-drawer [data-select-item="copper_ore"]');
    await expect(copper).toBeDisabled();
    const iron = page.locator('#satisfactory-drawer [data-select-item="iron_ore"]');
    await expect(iron).toBeEnabled();
    await iron.click();
    const selected = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(selected.player.activeItem).toBe("iron_ore");
    await page.locator("#btn-close-inv").click();
  });

  test("zámok výstavby a skutočná akcia verbovania kolonistu", async ({ page, isMobile }) => {
    await openFreshGame(page, isMobile);
    const initial = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(initial.credits).toBe(150);
    expect(initial.colonistCount).toBe(1);

    // Construction categories are available only in the dedicated Build Mode.
    await activate(page.locator("#btn-build-mode"), isMobile);
    // Automation is deliberately locked at the start; the UI must not allow
    // a player to enter a construction submenu before repairing the furnace.
    await page.locator('.cat-btn[data-cat="belts"]').click();
    const locked = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(locked.selectedTool).toBe("move");
    expect(locked.furnaceCompleted).toBe(false);
    await expect(page.locator("#build-submenu")).toBeHidden();

    // Recruiting is an actual economy action, not merely a rendered control.
    await expect(page.locator("#btn-build-exit")).toBeVisible();
    await activate(page.locator("#btn-build-exit"), isMobile);
    await expect(page.locator("body")).not.toHaveClass(/build-mode/);
    await page.locator("#btn-management-open").click();
    const colonyTab = page.locator('#management-drawer [data-mgmt-tab="colony"]');
    await colonyTab.click();
    const recruit = page.locator('#mgmt-scroll-body [data-colony-recruit]');
    await expect(recruit).toBeEnabled();
    await recruit.click();
    await expect.poll(async () => {
      const current = await page.evaluate(() => window.__factoryDebugSnapshot?.());
      return current.colonistCount;
    }).toBe(2);
    const after = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(after.credits).toBe(10);
    await page.locator("#btn-close-mgmt").click();
  });

  test("mobilný landscape layout: dotykové ovládacie prvky sú dostupné", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Tento scenár je určený pre mobilný Chromium profil.");
    await openFreshGame(page, isMobile);
    await expect(page.locator("body")).toHaveAttribute("data-layout", "phone-landscape");
    await expect(page.locator("#minimap-panel")).toBeVisible();
    const controlHits = await page.evaluate(() => Object.fromEntries(["btn-backpack", "btn-action"].map(id => {
      const button = document.getElementById(id);
      const rect = button.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return [id, hit?.closest("#" + id)?.id || hit?.id || ""];
    })));
    expect(controlHits["btn-backpack"]).toBe("btn-backpack");
    expect(controlHits["btn-action"]).toBe("btn-action");

    await page.locator("#btn-backpack").tap();
    await expect(page.locator("#satisfactory-drawer")).toBeVisible();
    await page.locator("#btn-close-inv").tap();
    await expect(page.locator("#minimap-panel")).toBeVisible();
    await expect(page.locator("#btn-minimap")).toBeHidden();

    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth
    }));
    expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
  });

  test("portrait 390x844: gameplay, unobstructed action, pause and restart", async ({ page, isMobile }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openFreshGame(page, isMobile);
    const initial = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(initial.credits).toBe(150);

    await page.keyboard.down("d");
    await page.waitForFunction((x) => {
      const player = window.__GAME_DEBUG__?.snapshot?.()?.player;
      return player && player.x > x + 0.1;
    }, initial.player.x);
    await page.keyboard.up("d");
    const moved = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(moved.player.x).toBeGreaterThan(initial.player.x + 0.1);

    const actionHit = await page.evaluate(() => {
      const button = document.getElementById("btn-action");
      const rect = button.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return hit?.closest("#btn-action")?.id || hit?.id || "";
    });
    expect(actionHit).toBe("btn-action");
    await page.locator("#btn-action").click();
    // Action may have no nearby target at this spawn position. If a transfer
    // panel does open, close it before testing the backpack controls.
    const transferModal = page.locator("#transfer-modal");
    if (await transferModal.isVisible()) {
      await page.locator("#btn-close-transfer").click();
      await expect(transferModal).toBeHidden();
    }

    await page.locator("#btn-backpack").click();
    await expect(page.locator("#satisfactory-drawer")).toBeVisible();
    await page.locator("#btn-close-inv").click();
    await page.locator("#btn-management-open").click();
    await expect(page.locator("#management-drawer")).toBeVisible();
    await page.locator("#btn-close-mgmt").click();

    const minimap = page.locator("#minimap-panel");
    await expect(minimap).toBeVisible();
    await expect(minimap).toHaveCSS("position", "fixed");
    await expect(page.locator("#btn-minimap")).toBeHidden();

    await page.locator("#btn-menu-toggle").click();
    await expect(page.locator("#main-menu")).toBeVisible();
    const pausedAt = await page.evaluate(() => window.__factoryDebugSnapshot?.().environmentElapsed);
    const tickAtPause = await page.evaluate(() => window.__GAME_DEBUG__.snapshot().tick);
    await page.waitForFunction(({ tick, elapsed }) => {
      const snapshot = window.__GAME_DEBUG__?.snapshot?.();
      return snapshot && snapshot.tick > tick + 5 && snapshot.state.environmentElapsed === elapsed;
    }, { tick: tickAtPause, elapsed: pausedAt });
    const pausedAfter = await page.evaluate(() => window.__factoryDebugSnapshot?.().environmentElapsed);
    expect(pausedAfter).toBe(pausedAt);
    await page.keyboard.press("Escape");
    await expect(page.locator("#main-menu")).toBeHidden();

    await page.locator("#btn-menu-toggle").click();
    await page.locator('[data-menu-go="new"]').click();
    await page.locator('#new-save-slots [data-save-slot="2"]').click();
    await expect(page.locator("#main-menu")).toBeHidden({ timeout: 10_000 });
    const restarted = await page.evaluate(() => window.__factoryDebugSnapshot?.());
    expect(restarted.credits).toBe(150);
    expect(restarted.placedBuildings).toBe(0);
    expect(restarted.player.inventory.iron_ore || 0).toBe(0);
    expect(page.__factoryBrowserErrors).toEqual([]);
  });
});

test.beforeEach(async ({ page, isMobile }) => {
  page.__factoryBrowserErrors = [];
  page.on("pageerror", error => page.__factoryBrowserErrors.push({ type: "pageerror", message: error.message, stack: error.stack }));
  page.on("console", message => {
    if (message.type() === "error") page.__factoryBrowserErrors.push({ type: "console", message: message.text() });
  });
  page.on("requestfailed", request => page.__factoryBrowserErrors.push({
    type: "requestfailed",
    url: request.url(),
    error: request.failure()?.errorText || "request failed"
  }));
  await page.addInitScript(() => {
    // Clear one time per isolated test context, not on reload: persistence is
    // itself part of the scenario and must survive a document navigation.
    if (sessionStorage.getItem("__factory_e2e_initialized") !== "1") {
      localStorage.clear();
      sessionStorage.setItem("__factory_e2e_initialized", "1");
    }
  });
});
