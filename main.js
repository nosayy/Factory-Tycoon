import { createInitialState, loadGame, saveGame, clearSave, getTotalCarried, getExpectedCarryMax, getTileSize } from "./Core/state.js";
import {
  updateSimulation,
  getTutorialPrompt,
  getActionButtonLabel,
  getPlayerInteractionTarget,
  applyHostCoopAction,
  applyClientCoopAck,
  isBuildingUnlocked
} from "./Core/simulation.js?v=continuous-terrain-hazards-v1";
import { renderGame, floatingActionButtons } from "./Render/renderer.js?v=organic-world-surface-v5";
import { setupControls } from "./Ui/controls.js?v=continuous-terrain-hazards-v1";
import { setupMainMenu } from "./Ui/menu-v2.js";
import { setupInventoryUi } from "./Ui/inventory.js";
import { setupManagementUi } from "./Ui/management.js?v=research-svg-v1";
import { setupTransferModal } from "./Ui/transfer.js";
import { setupColonyGuide } from "./Ui/guide.js";
import { CoopManager } from "./Coop/coopManager.js";
import { setupMobile } from "./Ui/mobile.js";
import { setupMinimap } from "./Ui/minimap.js?v=dual-view-1";
import { ORDERS } from "./Data/orders.js";
import { ITEMS, STARTER_CONFIG } from "./Data/items.js";
import { drawItemSprite, areItemSpritesReady } from "./Render/item-sprite-renderer.js";
import { BUILDINGS } from "./Data/buildings.js";
import { playGameCue, playMachineCue, playEnvironmentCue, updateAmbientAudio, stopAmbientAudio } from "./Core/audio.js";
import { getDaylight } from "./Core/environment.js";
import {
  drawBuildingAtlasSprite,
  drawBiomeDecorationAtlas,
  drawIndustrialDecorationAtlas,
  drawBiomeTerrainAtlas,
  isBuildingAtlasReady,
  drawSpecialStructureSprite,
  isSpecialStructureAtlasReady
} from "./Render/atlas-renderer.js";
import { getBuildingSpriteIndex } from "./Render/visual-profiles.js";
import { getGraphicsSettings, getGraphicsDprLimit } from "./Core/graphics-settings.js";
import { drawSvgCharacter, drawSvgDrone, drawPlayerCharacter, areCharacterSpritesReady, arePlayerSpritesReady } from "./Render/character-sprite-renderer.js";
import { installDebugConsole, collectGameDiagnostics } from "./Ui/debug-console.js?v=debug-touch-copy-v3";

const debugConsole = installDebugConsole();
const canvas = document.getElementById("gameCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;

let activeSaveSlot = 1;
let state = loadGame(1) || createInitialState();
const playerPreviewMode = new URLSearchParams(window.location.search).get("preview") === "player";
window.__factoryPlayerPreviewMode = playerPreviewMode;
if (playerPreviewMode) {
  const previewStyle = document.createElement("style");
  previewStyle.textContent = "#main-menu, #hud-top, #tutorial-box, #hud-controls, #hud-bottom, #joystick-zone, #btn-action, #minimap-panel, #factory-debug, #factory-debug-toggle, #menu-diagnostic { display:none !important; }";
  document.head.append(previewStyle);
}
const playerPreviewActors = Array.from({ length: 8 }, () => ({}));


// Read-only snapshot for automated real-browser QA. It is exposed only when
// the explicit ?debug flag is present; normal players get no test surface.
if (window.__factoryDebugMode === true) {
  window.__factoryDebugSnapshot = () => ({
    player: {
      x: state.player?.x,
      y: state.player?.y,
      inventory: { ...(state.player?.inventory || {}) },
      activeItem: state.player?.activeItem,
      carryCount: state.player?.carryCount,
      mineProgress: Number(state.player?.mineProgress) || 0
    },
    camera: { x: state.camera?.x, y: state.camera?.y },
    tileSize: getTileSize(state, window.innerWidth, window.innerHeight),
    credits: state.credits,
    zoom: state.zoom,
    buildDir: { ...(state.buildDir || state.beltDir || { dx: 1, dy: 0 }) },
    selectedTool: state.selectedTool,
    buildMode: Boolean(state.buildMode),
    input: {
      joyX: Number(state.input?.joyX) || 0,
      joyY: Number(state.input?.joyY) || 0,
      actionHeld: Boolean(state.input?.actionHeld),
      keys: Array.from(state.input?.keys || [])
    },
    statusMessage: state.statusMessage,
    loopError: fatalError,
    interactionTarget: getPlayerInteractionTarget(state)?.kind || null,
    isMoving: Boolean(state.playerMoveTarget || state.playerPath?.length),
    environmentElapsed: Number(state.environment?.elapsed) || 0,
    furnaceCompleted: Boolean(state.furnaceSite?.completed),
    colonistCount: Array.isArray(state.colony?.colonists) ? state.colony.colonists.length : 0,
    droneCount: Array.isArray(state.drones?.units) ? state.drones.units.length : 0,
    placedBuildings: Array.isArray(state.placedBuildings) ? state.placedBuildings.length : 0,
    floatingButtons: floatingActionButtons.map(({ id, x, y, r }) => ({ id, x, y, r })),
    unlockedZones: Array.isArray(state.zones) ? state.zones.filter(zone => zone.unlocked).length : 0
  });
  // Player-only visual QA seam: frame the astronaut on an open, revealed tile.
  // This is available only in disposable ?debug browser runs and never touches saves.
  window.__factoryDebugFramePlayer = () => {
    const x = Math.min(state.mapSize - 3, 12.5);
    const y = Math.min(state.mapSize - 3, 17.5);
    state.player.x = x; state.player.y = y;
    state.player.dirX = 1; state.player.dirY = 0; state.player.animState = "idle";
    state.playerMoveTarget = null; state.playerPath = [];
    state.cameraFocus = null; state.camera = { x, y }; state.zoom = 1.35;
    const explored = new Set(Array.isArray(state.exploredTiles) ? state.exploredTiles : []);
    for (let ty = Math.floor(y) - 5; ty <= Math.ceil(y) + 5; ty++) {
      for (let tx = Math.floor(x) - 5; tx <= Math.ceil(x) + 5; tx++) {
        if (tx >= 0 && ty >= 0 && tx < state.mapSize && ty < state.mapSize) explored.add(ty * state.mapSize + tx);
      }
    }
    state.exploredTiles = [...explored];
    return { x, y };
  };
  // Populate visible robot workers around the active QA camera for every screenshot.
  // This state-only overlay is created exclusively in debug mode and is never saved.
  window.__factoryDebugPopulateBotsNearCamera = () => {
    const center = state.camera || { x: state.player?.x || 40, y: state.player?.y || 40 };
    const radius = Number(state.zoom) < 0.35 ? 17 : 3.8;
    const offsets = [
      [-0.82, -0.62], [-0.28, -0.88], [0.32, -0.78], [0.82, -0.48],
      [-0.92, 0.02], [-0.34, 0.12], [0.34, 0.18], [0.92, 0.12],
      [-0.72, 0.72], [-0.12, 0.88], [0.52, 0.76], [0.96, 0.72]
    ];
    state._qaBotPositions = offsets.map(([x, y]) => ({
      x: Math.max(1, Math.min(state.mapSize - 2, center.x + x * radius)),
      y: Math.max(1, Math.min(state.mapSize - 2, center.y + y * radius))
    }));
    return state._qaBotPositions.length;
  };
  window.__factoryDebugClearQaBots = () => {
    state._qaBotPositions = [];
    return true;
  };
  window.__factoryDebugPopulateDronesNearCamera = () => {
    const center = state.camera || { x: state.player?.x || 40, y: state.player?.y || 40 };
    state.drones ||= { units: [], nextId: 1 };
    state.drones.units = [
      { id: "qa-drone-repair", name: "ISKRA", mode: "repair", battery: 96, visualTier: 1, qaRoute: { from: { x: center.x - 3, y: center.y - 1 }, to: { x: center.x + 2, y: center.y - 1 } } },
      { id: "qa-drone-supply", name: "BLIK", mode: "supply", battery: 88, itemId: "iron_plate", visualTier: 2, qaRoute: { from: { x: center.x - 2, y: center.y + 1 }, to: { x: center.x + 2, y: center.y + 2 } } },
      { id: "qa-drone-logistics", name: "VOLT", mode: "logistics", battery: 74, itemId: "copper_plate", visualTier: 3, qaRoute: { from: { x: center.x - 2, y: center.y + 3 }, to: { x: center.x + 3, y: center.y - 2 } } }
    ];
    state._qaDroneAnchor = { x: center.x, y: center.y };
    return state.drones.units.length;
  };

  // Compact Map 1 screenshot fixture: keeps the real SVG structures, terrain,
  // deposits and production state in one mobile-safe camera frame.
  window.__factoryDebugPrepareGameplayShowcase = () => {
    for (const zone of state.zones || []) zone.unlocked = true;
    const explored = new Set(Array.isArray(state.exploredTiles) ? state.exploredTiles : []);
    for (let y = 18; y <= 34; y++) for (let x = 9; x <= 27; x++) explored.add(y * state.mapSize + x);
    state.exploredTiles = [...explored];
    Object.assign(state.hub, { x: 13, y: 21 });
    Object.assign(state.furnaceSite, { x: 17, y: 21, completed: true, deliveredIron: 4, deliveredCoal: 2 });
    Object.assign(state.marketPost, { x: 21, y: 21 });
    Object.assign(state.expeditionPad, { x: 13, y: 26 });
    Object.assign(state.launchPad, { x: 18, y: 26, phaseIndex: 2, completed: false });
    state.player.x = 18; state.player.y = 31;
    state.playerMoveTarget = null; state.playerPath = [];
    state.cameraFocus = null;
    state.camera = { x: 18, y: 25 };
    state.zoom = 0.88;
    guideApi?.close?.();
    document.getElementById("tutorial-box")?.classList.add("hidden");
    state._qaBotPositions = [
      { x: 15.2, y: 27.1 }, { x: 20.8, y: 27.8 }, { x: 17.2, y: 29.2 }
    ];
    window.__factoryDebugPopulateDronesNearCamera?.();
    return true;
  };
  // Visual-tour seam: unlocks and frames one authored biome only for QA.
  // It is exposed solely under ?debug and never changes ordinary player saves.
  window.__factoryDebugVisitBiome = (biomeId) => {
    // Frame each biome at its actual continuous-field anchor, not the old
    // rectangular sector centers (which could land in a neighboring biome).
    const stops = {
      rustlands: { x: 15, y: 24, zoneId: "start_zone" },
      copper_dunes: { x: 62, y: 20, zoneId: "east_copper_zone" },
      silicon_highlands: { x: 30, y: 12, zoneId: "north_silicon_zone" },
      carbon_basin: { x: 15, y: 64, zoneId: "west_coal_zone" },
      volcanic_rift: { x: 65, y: 64, zoneId: "deep_volcano_zone" }
    };
    const stop = stops[biomeId];
    if (!stop) return false;
    for (const zone of state.zones || []) {
      if (zone.id === stop.zoneId) zone.unlocked = true;
    }
    const explored = new Set(Array.isArray(state.exploredTiles) ? state.exploredTiles : []);
    for (let y = Math.max(0, stop.y - 16); y <= Math.min(state.mapSize - 1, stop.y + 16); y++) {
      for (let x = Math.max(0, stop.x - 20); x <= Math.min(state.mapSize - 1, stop.x + 20); x++) {
        explored.add(y * state.mapSize + x);
      }
    }
    state.exploredTiles = [...explored];
    state.player.x = stop.x + 0.5;
    state.player.y = stop.y + 0.5;
    state.playerMoveTarget = null;
    state.playerPath = [];
    state.camera = { x: stop.x + 0.5, y: stop.y + 0.5 };
    state.zoom = 1;
    return true;
  };
  // Starter-base detail QA seam: frames the HUB, furnace, module and nearby
  // service buildings together without changing ordinary saves or game rules.
  window.__factoryDebugVisitStarterBase = () => {
    const startZone = (state.zones || []).find((zone) => zone.id === "start_zone");
    if (startZone) startZone.unlocked = true;
    const explored = new Set(Array.isArray(state.exploredTiles) ? state.exploredTiles : []);
    for (let y = 0; y <= 27; y++) {
      for (let x = 0; x <= 30; x++) explored.add(y * state.mapSize + x);
    }
    state.exploredTiles = [...explored];
    state.playerMoveTarget = null;
    state.playerPath = [];
    state.camera = { x: 14, y: 12 };
    state.zoom = 1.18;
    return true;
  };

  // Building showcase QA seam: lays out every buildable type and the five
  // unique starter facilities in a clean, fully revealed inspection area.
  // This is only available with ?debug and runs on a disposable E2E save.
  window.__factoryDebugVisitBuildingShowcase = () => {
    for (const zone of state.zones || []) zone.unlocked = true;
    const explored = new Set(Array.isArray(state.exploredTiles) ? state.exploredTiles : []);
    for (let y = 20; y <= 58; y++) {
      for (let x = 24; x <= 60; x++) explored.add(y * state.mapSize + x);
    }
    state.exploredTiles = [...explored];
    state.placedBuildings = Object.entries(BUILDINGS).map(([type, definition], index) => {
      // Four columns and four rows keep the full buildable catalogue readable
      // above the separate row of unique starter facilities.
      const col = index % 4;
      const row = Math.floor(index / 4);
      const w = Math.max(1, Number(definition.footprintW) || 1);
      const h = Math.max(1, Number(definition.footprintH) || 1);
      return {
        id: `qa_showcase_${type}`, type, x: 27 + col * 4, y: 28 + row * 3,
        w, h, dir: { dx: 1, dy: 0 }, enabled: true,
        inputs: {}, outputs: {}, storage: {}, items: [],
        bufferOut: 0, bufferItem: null, bufferCount: 0,
        splitToggle: false, splitFilter: null, recipeId: "wire_coil",
        durability: 100, maxDurability: 100
      };
    });
    state.hub.x = 26; state.hub.y = 47;
    state.furnaceSite.x = 32; state.furnaceSite.y = 47;
    state.furnaceSite.completed = false;
    state.furnaceSite.deliveredIron = 2; state.furnaceSite.deliveredCoal = 1;
    state.marketPost.x = 38; state.marketPost.y = 47;
    state.expeditionPad.x = 44; state.expeditionPad.y = 47;
    state.launchPad.x = 50; state.launchPad.y = 47;
    state.launchPad.phaseIndex = 2; state.launchPad.completed = false;
    state.player.x = 38; state.player.y = 35;
    state.playerMoveTarget = null; state.playerPath = [];
    guideApi?.close?.();
    // The objective/tutorial card is useful during normal play, but obscures
    // the dedicated building inspection frame. Hide it only in this debug QA scene.
    document.getElementById("tutorial-box")?.classList.add("hidden");
    state.cameraFocus = null;
    state.camera = { x: 38, y: 35 };
    // Keep the buildable catalogue above a separate row of unique facilities.
    state.zoom = 0.68;
    return true;
  };

  // Full-map visual QA seam: reveals the authored 80x80 layout without touching saved games.
  window.__factoryDebugVisitFullMap = () => {
    const mapSize = Math.max(1, Number(state.mapSize) || 80);
    for (const zone of state.zones || []) zone.unlocked = true;
    const explored = new Set(Array.isArray(state.exploredTiles) ? state.exploredTiles : []);
    for (let y = 0; y < mapSize; y++) {
      for (let x = 0; x < mapSize; x++) explored.add(y * mapSize + x);
    }
    state.exploredTiles = [...explored];
    state.player.x = mapSize / 2;
    state.player.y = mapSize / 2;
    state.playerMoveTarget = null;
    state.playerPath = [];
    state.camera = { x: mapSize / 2, y: mapSize / 2 };
    state.zoom = 0.22;
    return true;
  };
  // E2E-only setup seam, available exclusively with ?debug.
  window.__factoryDebugPrepareBuildPreview = (x, y) => {
    if (!state.buildMode) return false;
    state.selectedBuildingId = null;
    state.movingBuildingId = null;
    state._explicitBuildingSelect = false;
    state.selectedTool = "belt";
    state.hoverTile = { x: Number(x), y: Number(y) };
    state.credits = Math.max(Number(state.credits) || 0, 9999);
    return true;
  };
}
let fatalError = "";
try {
  setupMobile(state, () => activeSaveSlot);
} catch (err) {
  fatalError = `Mobile: ${err?.message || err}`;
  debugConsole.add("error", fatalError, "mobile-setup");
}

window.addEventListener("error", (e) => {
  fatalError = e.message || "Chyba skriptu";
  state.statusMessage = `CHYBA: ${fatalError}`;
});

window.addEventListener("unhandledrejection", (e) => {
  fatalError = String(e.reason || "Neznáma chyba");
  state.statusMessage = `CHYBA: ${fatalError}`;
});

function resetGame(slot = activeSaveSlot) {
  activeSaveSlot = Math.max(1, Math.min(5, Number(slot) || 1));
  if (coopManager && coopManager.role === "client") {
    coopManager.disconnect();
  }
  clearSave(activeSaveSlot);
  const fresh = createInitialState();
  const prevCoopStatus = coopManager && coopManager.role === "host" ? state.coopStatus : null;
  const prevRemote =
    coopManager && coopManager.role === "host" && state.remotePlayer?.active
      ? { ...state.remotePlayer }
      : null;
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  if (prevRemote) {
    state.remotePlayer = prevRemote;
  }
  if (prevCoopStatus) {
    state.coopStatus = prevCoopStatus;
    coopManager.sendStateSnapshot();
  }
  inventoryApi?.closeDrawer?.();
  managementApi?.closeDrawer?.();
  transferApi?.closeModal?.();
  document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));
  document.querySelector('.cat-btn[data-cat="move"]')?.classList.add("active");
  document.getElementById("build-submenu")?.classList.add("hidden");
  lastAutoUnlocked = null;
  state.statusMessage = "Spustená nová hra na Aethel-4";
  saveGame(state, activeSaveSlot);
  updateHud();
  guideApi?.openIfFirstRun?.(activeSaveSlot);
}

function resetClientGuestAvatar() {
  const fresh = createInitialState();
  state.upgrades.backpackTier = 1;
  state.upgrades.exosuitTier = 1;
  state.player = {
    ...fresh.player,
    x: 11.5,
    y: 12.2,
    carryMax: getExpectedCarryMax({ research: state.research, upgrades: state.upgrades }),
    inventory: { ...fresh.player.inventory }
  };
  state.camera = { x: state.player.x, y: state.player.y };
  state.cameraFocus = null;
  state.selectedBuildingId = null;
  state.movingBuildingId = null;
  state.hoverTile = null;
}

let lastCanvasW = 0;
let lastCanvasH = 0;
let lastCanvasDpr = 0;
let lastLayoutSig = "";

function getCanvasViewport() {
  if (!canvas) return { vw: window.innerWidth, vh: window.innerHeight };
  const rect = canvas.getBoundingClientRect();
  return {
    vw: rect.width > 0 ? rect.width : window.innerWidth,
    vh: rect.height > 0 ? rect.height : window.innerHeight
  };
}

function updateDisplayLayout(vw, vh) {
  if (typeof document === "undefined" || !document.body) return;
  let layout = "phone-portrait";
  if (vw > vh && Math.min(vw, vh) < 560) {
    layout = "phone-landscape";
  } else if (vw < 620 && vh >= vw) {
    layout = "phone-portrait";
  } else if (vw >= 1100 && vh >= 660) {
    layout = "desktop";
  } else if (vw > vh) {
    layout = "tablet-landscape";
  } else {
    layout = "tablet-portrait";
  }

  if (document.body.dataset.layout !== layout) {
    document.body.dataset.layout = layout;
  }

  const hudTopEl = document.getElementById("hud-top");
  const topRect = hudTopEl ? hudTopEl.getBoundingClientRect() : null;
  const safeTop = topRect && topRect.bottom > 0 ? Math.ceil(topRect.bottom) + 6 : 68;

  const subEl = document.getElementById("build-submenu");
  const botEl = document.getElementById("hud-bottom");
  const subOpen = subEl && !subEl.classList.contains("hidden") && subEl.style.display !== "none";
  const topEdgeEl = subOpen ? subEl : botEl;
  const botRect = topEdgeEl ? topEdgeEl.getBoundingClientRect() : null;
  const safeBottom = botRect && botRect.height > 0 ? Math.ceil(vh - botRect.top) + 8 : 88;

  state._hudSafeTop = safeTop;
  state._hudSafeBottom = safeBottom;

  const sig = `${layout}:${safeTop}`;
  if (sig !== lastLayoutSig) {
    lastLayoutSig = sig;
    document.documentElement.style.setProperty("--hud-safe-top", `${safeTop}px`);
  }
}

function resizeCanvas() {
  if (!canvas || !ctx) return;
  // Touch zariadenia (najmä tablety s vysokým DPR) nepotrebujú
  // vykresľovať každý pixel displeja pre plynulú strategickú hru.
  const dpr = Math.min(window.devicePixelRatio || 1, getGraphicsDprLimit());
  const { vw, vh } = getCanvasViewport();
  const targetW = Math.max(1, Math.round(vw * dpr));
  const targetH = Math.max(1, Math.round(vh * dpr));
  if (targetW !== lastCanvasW || targetH !== lastCanvasH || dpr !== lastCanvasDpr) {
    lastCanvasW = targetW;
    lastCanvasH = targetH;
    lastCanvasDpr = dpr;
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ctx.setTransform(targetW / vw, 0, 0, targetH / vh, 0, 0);
  updateDisplayLayout(vw, vh);
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
window.addEventListener("factory-graphics-settings-changed", () => {
  lastCanvasW = 0;
  lastCanvasH = 0;
  lastCanvasDpr = 0;
  resizeCanvas();
});
window.addEventListener("orientationchange", () => {
  resizeCanvas();
  setTimeout(resizeCanvas, 150);
});
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", resizeCanvas);
}

let menuApi = null;
let guideApi = null;
let inventoryApi = null;
let managementApi = null;
let transferApi = null;
let minimapApi = null;

try {
  managementApi = setupManagementUi(state);
} catch (err) {
  fatalError = `Management: ${err?.message || err}`;
  debugConsole.add("error", fatalError, "management-setup");
}

try {
  menuApi = setupMainMenu(state, resetGame, (slot) => {
    const restored = loadGame(slot);
    if (!restored) return false;
    activeSaveSlot = slot;
    Object.keys(state).forEach((k) => delete state[k]);
    Object.assign(state, restored);
    updateHud();
    return true;
  });
  window.__factoryMenuReady = true;
  window.dispatchEvent(new Event("factory-menu-ready"));
} catch (err) {
  fatalError = `Menu: ${err?.message || err}`;
  debugConsole.add("error", fatalError, "menu-setup");
  const diagnostic = document.getElementById("menu-diagnostic");
  if (diagnostic) diagnostic.textContent = `CHYBA MENU: ${fatalError}`;
}

try {
  inventoryApi = setupInventoryUi(state);
  guideApi = setupColonyGuide(state);
} catch (err) {
  fatalError = `Inventory: ${err?.message || err}`;
  debugConsole.add("error", fatalError, "inventory-setup");
}

try {
  transferApi = setupTransferModal(state);
} catch (err) {
  fatalError = `Transfer: ${err?.message || err}`;
  debugConsole.add("error", fatalError, "transfer-setup");
}

function handleActionTap(explicitTarget = null) {
  const target = explicitTarget || getPlayerInteractionTarget(state);
  if (!target) return false;
  if (["hub", "market", "expedition", "furnace", "assembler", "nuclear_reactor", "launchPad", "storage", "ruin"].includes(target.kind)) {
    if (transferApi) {
      transferApi.openModal(target);
      return true;
    }
  }
  return false;
}

try {
  if (canvas) {
    setupControls(canvas, state, {
      onActionTap: handleActionTap,
      onBuildingSelect: (building) => managementApi?.openBuildingDetails?.(building.id) || false
    });
  }
} catch (err) {
  fatalError = `Controls: ${err?.message || err}`;
  debugConsole.add("error", fatalError, "controls-setup");
}

try {
  minimapApi = setupMinimap(() => state);
} catch (err) {
  fatalError = `Minimapa: ${err?.message || err}`;
  debugConsole.add("error", fatalError, "minimap-setup");
}

let coopManager = null;
try {
  coopManager = new CoopManager(
    state,
    (payload) => applyHostCoopAction(state, payload),
    (ack) => {
      applyClientCoopAck(state, ack);
      if (transferApi?.isOpen?.()) transferApi.refreshModal();
      if (managementApi?.isOpen?.()) managementApi.refreshDrawer();
      inventoryApi?.refreshDrawer?.();
    },
    resetClientGuestAvatar
  );
  window.coopManager = coopManager;
} catch (err) {
  fatalError = `Coop: ${err?.message || err}`;
  debugConsole.add("error", fatalError, "coop-setup");
}

const elPlanet = document.getElementById("hud-planet");
const elCredits = document.getElementById("hud-credits");
const elInv = document.getElementById("hud-inv");
const elHubOre = document.getElementById("hud-hub-ore");
const elHubIngot = document.getElementById("hud-hub-ingot");
const elPower = document.getElementById("hud-power");
const elOrder = document.getElementById("hud-order");
const elActionBtn = document.getElementById("btn-action");
const elTutStep = document.getElementById("tutorial-step");
const elTutText = document.getElementById("tutorial-text");
let lastStatusMsg = "";
let lastStatusAt = 0;
let lastAutoUnlocked = null;
const catBtnBuildings = document.querySelector('.cat-btn[data-cat="buildings"]');
const catBtnLogistics = document.querySelector('.cat-btn[data-cat="logistics"]');

function updateHud() {
  if (elPlanet) {
    const coopTag = coopManager && coopManager.role !== "none"
      ? ` (CO-OP ${coopManager.role === "host" ? "HOST" : "HRÁČ 2"})`
      : "";
    elPlanet.textContent = `${state.planetName || "AETHEL-4"}${coopTag}`;
  }
  if (elCredits) elCredits.textContent = String(state.credits ?? 0);
  if (elInv) {
    const carried = getTotalCarried(state.player);
    elInv.textContent = `${carried} / ${state.player?.carryMax || STARTER_CONFIG.carryMax || 12}`;
  }

  const autoUnlocked = isBuildingUnlocked(state, "miner");
  if (autoUnlocked !== lastAutoUnlocked) {
    lastAutoUnlocked = autoUnlocked;
    if (catBtnBuildings) {
      catBtnBuildings.classList.toggle("locked", !autoUnlocked);
      catBtnBuildings.textContent = autoUnlocked ? "BUDOVY" : "🔒 BUDOVY";
    }
    if (catBtnLogistics) {
      catBtnLogistics.classList.toggle("locked", !autoUnlocked);
      catBtnLogistics.textContent = autoUnlocked ? "LOGISTIKA" : "🔒 LOGISTIKA";
    }
    if (!autoUnlocked && state.selectedTool && !["move", "demolish"].includes(state.selectedTool)) {
      state.selectedTool = "move";
      state.hoverTile = null;
      document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));
      document.querySelector('.cat-btn[data-cat="move"]')?.classList.add("active");
      document.getElementById("build-submenu")?.classList.add("hidden");
    }
  }

  const st = state.hub?.storage || {};
  const oreSum = (st.iron_ore || 0) + (st.copper_ore || 0) + (st.silicon_ore || 0);
  const ingotSum =
    (st.iron_ingot || 0) +
    (st.copper_ingot || 0) +
    (st.silicon_wafer || 0) +
    (st.wire_coil || 0) +
    (st.iron_plate || 0) +
    (st.power_coil || 0);
  if (elHubOre) elHubOre.textContent = String(oreSum);
  if (elHubIngot) elHubIngot.textContent = String(ingotSum);
  if (elPower) elPower.textContent = `${state.powerUsed || 0} / ${state.powerGenerated || 0} MW`;

  if (elOrder) {
    const activeOrder = state.orders?.activeId
      ? ORDERS.find((o) => o.id === state.orders.activeId)
      : null;
    if (activeOrder) {
      const parts = Object.entries(activeOrder.needs).map(
        ([k, q]) => `${ITEMS[k]?.name || k}: ${Math.min(st[k] || 0, q)}/${q}`
      );
      const ready = Object.entries(activeOrder.needs).every(([k, q]) => (st[k] || 0) >= q);
      elOrder.textContent = ready
        ? `ZÁKAZKA: ${activeOrder.name} (PRIPRAVENÁ!)`
        : `ZÁKAZKA: ${activeOrder.name} (${parts.join(", ")})`;
      elOrder.classList.remove("hidden");
    } else {
      elOrder.classList.add("hidden");
    }
  }

  if (elActionBtn) {
    elActionBtn.textContent = getActionButtonLabel(state);
  }

  if (state.statusMessage !== lastStatusMsg) {
    lastStatusMsg = state.statusMessage || "";
    lastStatusAt = performance.now();
    if (/^Vyťažené:/.test(lastStatusMsg)) playGameCue("mining");
    else if (/^Objavené:/.test(lastStatusMsg)) playGameCue("discovery");
    else if (/^Postavené:/.test(lastStatusMsg)) playGameCue("construction");
    else if (/výskum dokončený|technológia odomknutá/i.test(lastStatusMsg)) playGameCue("research");
    else if (/misia dokončená|planéta.*obnovená|aethel-4.*dokončen/i.test(lastStatusMsg)) playGameCue("campaign_complete");
  } else if (lastStatusMsg && performance.now() - lastStatusAt > 4000) {
    state.statusMessage = "";
    lastStatusMsg = "";
  }

  const tut = getTutorialPrompt(state);
  const debugErrorVisible = window.__factoryDebugMode === true && Boolean(fatalError);
  const visibleStatusMessage = state.statusMessage &&
    (window.__factoryDebugMode === true || !/^CHYBA/i.test(String(state.statusMessage)));
  if (elTutStep) elTutStep.textContent = debugErrorVisible ? "CHYBA KÓDU" : tut.step;
  if (elTutText) {
    if (debugErrorVisible) {
      elTutText.textContent = fatalError;
    } else {
      elTutText.textContent = visibleStatusMessage
        ? `${tut.text} — ${state.statusMessage}`
        : tut.text;
    }
  }
}

let lastTime = performance.now();
let diagnosticTimer = 0;
let saveTimer = 0;
let uiSyncTimer = 0;
const machineAudioLevels = new Map();
const beltAudioLevels = new Map();
let machineAudioPrimed = false;
let lastBeltAudioAt = -Infinity;
let lastWeatherCue = null;

function syncMachineAudio() {
  let cue = null;
  let beltMoved = false;
  const weather = state.environment?.weather || "clear";
  if (lastWeatherCue !== null && weather !== lastWeatherCue && ["wind", "rain", "storm"].includes(weather)) {
    playEnvironmentCue(weather);
  }
  lastWeatherCue = weather;
  const activeIds = new Set();
  for (const building of state.placedBuildings || []) {
    if (!["miner", "smelter", "refinery", "assembler", "nuclear_reactor"].includes(building.type)) continue;
    activeIds.add(building.id);
    const output = building.type === "miner"
      ? Math.max(0, Number(building.bufferOut) || 0)
      : Object.values(building.outputs || {}).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
    const previous = machineAudioLevels.get(building.id);
    if (machineAudioPrimed && previous !== undefined && output > previous + 0.001 && !cue) {
      cue = building.type === "miner" ? "mining_machine" : "processing_machine";
    }
    machineAudioLevels.set(building.id, output);
  }
  for (const belt of (state.placedBuildings || []).filter((item) => item.type === "belt")) {
    const progress = Number(belt.items?.[0]?.progress ?? belt.beltProgress) || 0;
    const count = Array.isArray(belt.items) ? belt.items.length : (belt.itemOnBelt ? 1 : 0);
    const previous = beltAudioLevels.get(belt.id);
    if (machineAudioPrimed && previous && (progress > previous.progress + 0.2 || count > previous.count)) beltMoved = true;
    beltAudioLevels.set(belt.id, { progress, count });
  }
  for (const id of beltAudioLevels.keys()) {
    if (!(state.placedBuildings || []).some((item) => item.id === id && item.type === "belt")) beltAudioLevels.delete(id);
  }
  for (const id of machineAudioLevels.keys()) {
    if (!activeIds.has(id)) machineAudioLevels.delete(id);
  }
  machineAudioPrimed = true;
  if (cue) playMachineCue(cue);
  else if (beltMoved && performance.now() - lastBeltAudioAt > 1800) {
    if (playMachineCue("conveyor")) lastBeltAudioAt = performance.now();
  }
}



function drawBiomePreviewGallery(context, vw, vh) {
  if (!context) return;
  const biomes = [
    { id: "rustlands", name: "RUSTLANDS", motif: "strata", base: "#332820", accent: "#9b6840", buildings: ["hub", "smelter", "storage"] },
    { id: "copper_dunes", name: "COPPER DUNES", motif: "dune", base: "#473021", accent: "#e28a45", buildings: ["miner", "refinery", "generator"] },
    { id: "silicon_highlands", name: "SILICON HIGHLANDS", motif: "crystal", base: "#263848", accent: "#78d8ef", buildings: ["assembler", "research_station", "storage"] },
    { id: "carbon_basin", name: "CARBON BASIN", motif: "mire", base: "#27322f", accent: "#8da18b", buildings: ["generator", "refinery", "logistics_office"] },
    { id: "volcanic_rift", name: "VOLCANIC RIFT", motif: "lava", base: "#3e2528", accent: "#fb784a", buildings: ["nuclear_reactor", "smelter", "hub"] }
  ];
  const margin = 14, gap = 10, panelW = (vw - margin * 2 - gap * 4) / 5;
  const panelY = 58, panelH = vh - 76;
  context.save();
  context.fillStyle = "rgba(7, 15, 23, .94)";
  context.fillRect(0, 0, vw, vh);
  context.fillStyle = "#e7f6fb";
  context.font = "800 20px system-ui,sans-serif";
  context.textAlign = "left";
  context.fillText("AETHEL-4  /  BIOME ATLAS", margin, 30);
  context.fillStyle = "#9bb6c3";
  context.font = "600 10px system-ui,sans-serif";
  context.textAlign = "right";
  context.fillText("TERÉN • PRECHODY • DEKORÁCIE • PRIEMYSEL", vw - margin, 30);
  const terrainColors = {
    strata: ["#332820", "#49372a"], dune: ["#473021", "#68452b"],
    crystal: ["#263848", "#355366"], mire: ["#27322f", "#3b4a3f"],
    lava: ["#3e2528", "#5a3030"]
  };
  biomes.forEach((biome, index) => {
    const x = margin + index * (panelW + gap);
    context.fillStyle = "rgba(28, 43, 55, .88)";
    context.fillRect(x, panelY, panelW, panelH);
    context.strokeStyle = biome.accent + "aa";
    context.lineWidth = 1.4;
    context.strokeRect(x, panelY, panelW, panelH);
    context.fillStyle = "#edf7fa";
    context.font = "800 12px system-ui,sans-serif";
    context.textAlign = "center";
    context.fillText(biome.name, x + panelW / 2, panelY + 22);
    const groundY = panelY + 42, groundH = panelH - 150;
    const gradient = context.createLinearGradient(x, groundY, x + panelW, groundY + groundH);
    gradient.addColorStop(0, terrainColors[biome.motif][0]);
    gradient.addColorStop(1, terrainColors[biome.motif][1]);
    context.fillStyle = gradient;
    context.fillRect(x + 8, groundY, panelW - 16, groundH);
    context.save();
    context.beginPath();
    context.rect(x + 8, groundY, panelW - 16, groundH);
    context.clip();
    const tile = Math.max(24, Math.min(42, panelW / 5.4));
    for (let gy = 0; gy < groundH; gy += tile * .5) {
      for (let gx = 0; gx < panelW - 16; gx += tile) {
        const px = x + 8 + gx + ((Math.floor(gy / (tile * .5)) % 2) * tile * .5);
        const py = groundY + gy;
        context.fillStyle = ((Math.floor(gx / tile) + Math.floor(gy / tile)) % 2) ? "#ffffff0a" : "#0000000a";
        context.beginPath();
        context.moveTo(px, py + tile * .25);
        context.lineTo(px + tile * .5, py);
        context.lineTo(px + tile, py + tile * .25);
        context.lineTo(px + tile * .5, py + tile * .5);
        context.closePath();
        context.fill();
        drawBiomeTerrainAtlas(context, biome.motif, px, py, tile, Math.floor(gx / tile), Math.floor(gy / tile));
      }
    }
    // A soft edge wash represents the transition band and keeps the terrain layers legible.
    const edge = context.createLinearGradient(x + 8, groundY, x + panelW - 8, groundY + groundH);
    edge.addColorStop(0, biome.accent + "18");
    edge.addColorStop(.5, "rgba(0,0,0,0)");
    edge.addColorStop(1, biome.accent + "12");
    context.fillStyle = edge;
    context.fillRect(x + 8, groundY, panelW - 16, groundH);
    // Three authored SVG prop variants are mixed deterministically over each terrain sample.
    for (let prop = 0; prop < 7; prop++) {
      const px = x + 24 + ((prop * 37 + index * 19) % Math.max(40, panelW - 48));
      const py = groundY + 42 + ((prop * 53 + index * 17) % Math.max(55, groundH - 70));
      drawBiomeDecorationAtlas(context, biome.motif, px, py, tile * (1.1 + (prop % 3) * .16), Math.sin(prop * .7) * .025, .9, prop % 3);
    }
    // A faint industrial service path and two material nodes add scale and a readable surface layer.
    context.strokeStyle = biome.accent + "66";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x + 16, groundY + groundH * .72);
    context.lineTo(x + panelW * .48, groundY + groundH * .61);
    context.lineTo(x + panelW - 16, groundY + groundH * .72);
    context.stroke();
    context.fillStyle = biome.accent + "99";
    for (let n = 0; n < 3; n++) {
      const nx = x + 28 + n * (panelW - 56) / 2, ny = groundY + groundH * (.34 + (n % 2) * .25);
      context.beginPath(); context.ellipse(nx, ny, 8, 4, -.2, 0, Math.PI * 2); context.fill();
    }
    context.restore();
    // Industrial SVG props are shown as a compact inspection row as well as
    // being scattered around the HUB in the live world renderer.
    const industrialTypes = ["lamp", "fence", "pipe", "crates", "sign"];
    const industrialY = groundY + groundH - 122;
    industrialTypes.forEach((type, slot) => {
      const px = x + panelW * (0.17 + slot * 0.165);
      drawIndustrialDecorationAtlas(context, type, px, industrialY, Math.min(34, panelW * 0.15), 0.98);
    });
    context.fillStyle = "#b8cbd3";
    context.font = "600 7px system-ui,sans-serif";
    context.textAlign = "center";
    context.fillText("LAMP • PLOT • POTRUBIE • DEBNY • ZNAČKA", x + panelW / 2, industrialY + 18);
    // Two 2.5D buildings per biome sit on the same terrain stage as the props.
    const buildingY = groundY + groundH - 64;
    const buildingSize = Math.min(70, panelW * .34);
    biome.buildings.slice(0, 2).forEach((type, slot) => {
      const spriteIndex = getBuildingSpriteIndex(type);
      if (spriteIndex !== null && spriteIndex !== undefined) {
        drawBuildingAtlasSprite(context, spriteIndex, x + panelW * (.27 + slot * .46) - buildingSize / 2, buildingY - buildingSize * .78, buildingSize, buildingSize);
      }
    });
    context.fillStyle = "#d8e8ed";
    context.font = "700 9px system-ui,sans-serif";
    context.textAlign = "center";
    context.fillText("POVRCH  /  DETAIL  /  ATMOSFÉRA", x + panelW / 2, panelY + panelH - 83);
    context.fillStyle = biome.accent;
    context.font = "800 10px system-ui,sans-serif";
    context.fillText("2.5D INDUSTRIAL BIOME", x + panelW / 2, panelY + panelH - 25);
  });
  context.restore();
}

function drawBuildingPreviewGallery(context, vw, vh) {
  if (!context || !isBuildingAtlasReady()) return;
  const items = [
    { type: "hub", name: "HUB" },
    ...Object.values(BUILDINGS).map((definition) => ({
      type: definition.id,
      name: definition.name
    }))
  ];
  const margin = 18;
  const panelX = margin;
  const panelY = margin;
  const panelW = vw - margin * 2;
  const panelH = vh - margin * 2;
  context.save();
  context.fillStyle = "rgba(7, 16, 24, .90)";
  context.fillRect(panelX, panelY, panelW, panelH);
  context.strokeStyle = "rgba(126, 171, 190, .8)";
  context.lineWidth = 1.5;
  context.strokeRect(panelX, panelY, panelW, panelH);
  context.save();
  context.beginPath();
  context.rect(panelX + 1, panelY + 1, panelW - 2, panelH - 2);
  context.clip();
  context.strokeStyle = "rgba(112, 167, 190, .11)";
  context.lineWidth = 1;
  const gridStep = 44;
  for (let offset = -panelH; offset < panelW + panelH; offset += gridStep) {
    context.beginPath();
    context.moveTo(panelX + offset, panelY);
    context.lineTo(panelX + offset + panelH * .5, panelY + panelH);
    context.stroke();
    context.beginPath();
    context.moveTo(panelX + offset + panelH * .5, panelY);
    context.lineTo(panelX + offset, panelY + panelH);
    context.stroke();
  }
  context.restore();

  context.fillStyle = "#e7f6fb";
  context.font = "800 18px system-ui,sans-serif";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText("AETHEL-4  /  KATALÓG BUDOV", panelX + 18, panelY + 22);
  context.fillStyle = "#9bb6c3";
  context.font = "600 10px system-ui,sans-serif";
  context.textAlign = "right";
  context.fillText("2.5D IZOMETRIA • SPOLOČNÝ GRID • SVETLO ZĽAVA ZHORA", panelX + panelW - 18, panelY + 22);

  const cols = 4;
  const gridTop = panelY + 46;
  const stageTop = panelY + panelH - 142;
  const gridBottom = stageTop - 8;
  const cellW = panelW / cols;
  const cellH = (gridBottom - gridTop) / 4;
  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    const col = index % cols;
    const row = Math.floor(index / cols);
    const cellX = panelX + col * cellW;
    const cellY = gridTop + row * cellH;
    context.fillStyle = "rgba(31, 51, 65, .62)";
    context.fillRect(cellX + 5, cellY + 4, cellW - 10, cellH - 8);
    context.strokeStyle = "rgba(113, 157, 176, .26)";
    context.lineWidth = 1;
    context.strokeRect(cellX + 5, cellY + 4, cellW - 10, cellH - 8);

    const centerX = cellX + cellW / 2;
    const anchorY = cellY + cellH * .72;
    const spriteSize = Math.min(92, cellH * .72, cellW * .34);
    const spriteIndex = getBuildingSpriteIndex(item.type);
    if (spriteIndex !== null && spriteIndex !== undefined) {
      drawBuildingAtlasSprite(
        context,
        spriteIndex,
        centerX - spriteSize / 2,
        anchorY - spriteSize * .9,
        spriteSize,
        spriteSize
      );
    } else if (item.type === "belt") {
      const halfW = spriteSize * .42;
      const halfH = spriteSize * .2;
      context.fillStyle = "#253b47";
      context.beginPath();
      context.moveTo(centerX, anchorY - halfH);
      context.lineTo(centerX + halfW, anchorY);
      context.lineTo(centerX, anchorY + halfH);
      context.lineTo(centerX - halfW, anchorY);
      context.closePath();
      context.fill();
      context.strokeStyle = "#c1a05b";
      context.lineWidth = 3;
      context.stroke();
      for (let roller = -2; roller <= 2; roller++) {
        const rx = centerX + roller * spriteSize * .13;
        context.fillStyle = "#d5e0e2";
        context.beginPath();
        context.arc(rx, anchorY, 2.2, 0, Math.PI * 2);
        context.fill();
      }
    }

    context.fillStyle = "#e8f5f8";
    context.font = "800 11px system-ui,sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(item.name.toUpperCase(), centerX, cellY + cellH * .91, cellW - 18);
  }

  if (isSpecialStructureAtlasReady()) {
    context.fillStyle = "#d9eaf0";
    context.font = "800 11px system-ui,sans-serif";
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillText("ŠPECIÁLNE OBJEKTY A VŠETKY STAVEBNÉ FÁZY", panelX + 14, stageTop + 12);
    const variants = [
      ["furnace_0", "PEC 1/4"], ["furnace_1", "PEC 2/4"],
      ["furnace_2", "PEC 3/4"], ["furnace_3", "PEC 4/4"],
      ["launch_module_0", "MODUL 1/5"], ["launch_module_1", "MODUL 2/5"],
      ["launch_module_2", "MODUL 3/5"], ["launch_module_3", "MODUL 4/5"],
      ["launch_module_4", "MODUL 5/5"], ["expedition_center", "EXPEDÍCIE"],
      ["market_post", "VÝKUPŇA"], ["research_station", "VÝSKUM"]
    ];
    const variantW = panelW / variants.length;
    const spriteSize = Math.min(56, panelH * .075, variantW * .58);
    for (let index = 0; index < variants.length; index++) {
      const [id, label] = variants[index];
      const centerX = panelX + variantW * (index + .5);
      const spriteY = stageTop + 26;
      drawSpecialStructureSprite(context, id, centerX - spriteSize / 2, spriteY, spriteSize, spriteSize);
      context.fillStyle = "#bcd0d8";
      context.font = "700 8px system-ui,sans-serif";
      context.textAlign = "center";
      context.fillText(label, centerX, panelY + panelH - 12, variantW - 3);
    }
  }
  context.restore();
}


function drawLogisticsPreviewGallery(context, vw, vh, time) {
  context.save();
  context.fillStyle = "#0a141e";
  context.fillRect(0, 0, vw, vh);
  context.fillStyle = "#e2edf5";
  context.font = "800 22px system-ui,sans-serif";
  context.textAlign = "left";
  context.fillText("LOGISTICS / 2.5D MATERIAL FLOW", 24, 34);
  context.fillStyle = "#8fa8b9";
  context.font = "11px system-ui,sans-serif";
  context.fillText("DOPRAVNÍKY • ZÁKRUTY • ROZBOČENIE • ZLUČOVANIE", 25, 53);
  const samples = [
    { label: "PRIAMY", kind: "straight" }, { label: "OTOČENÝ", kind: "rotated" },
    { label: "L 90°", kind: "elbow" }, { label: "T SPOJ", kind: "tee" },
    { label: "KRÍŽENIE", kind: "cross" }, { label: "ROZDEĽOVAČ", kind: "split" },
    { label: "ZLUČOVAČ", kind: "merge" }
  ];
  const sampleW = (vw - 48) / samples.length;
  const top = 72;
  const trackPaths = {
    straight: [[-48, 23], [48, -23]],
    rotated: [[-23, -48], [23, 48]],
    elbow: [[-48, 23], [0, 0], [0, -48]],
    tee: [[-48, 23], [0, 0], [48, -23], [0, 0], [0, -48]],
    cross: [[-48, 23], [48, -23], [0, -48], [0, 48]],
    split: [[-48, 23], [0, 0], [48, -23], [0, 0], [0, -48]],
    merge: [[-48, 23], [0, 0], [48, -23], [0, 0], [0, 48]]
  };
  const strokeTrack = (points, offset, width, color) => {
    context.beginPath();
    for (let i = 0; i < points.length; i++) {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      const dx = next[0] - prev[0], dy = next[1] - prev[1];
      const length = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / length, ny = dx / length;
      const x = points[i][0] + nx * offset;
      const y = points[i][1] + ny * offset;
      if (i === 0) context.moveTo(x, y); else context.lineTo(x, y);
    }
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();
  };
  for (let i = 0; i < samples.length; i++) {
    const x = 24 + i * sampleW;
    const cx = x + sampleW / 2;
    const cy = top + 74;
    context.fillStyle = "rgba(255,255,255,.035)";
    context.fillRect(x + 2, top, sampleW - 5, 150);
    context.fillStyle = "#b8cbd7";
    context.font = "800 9px system-ui,sans-serif";
    context.textAlign = "center";
    context.fillText(samples[i].label, cx, top + 15);
    context.save();
    context.translate(cx, cy);
    // Isometric ground plate with a bevelled edge and soft contact shadow.
    context.fillStyle = "rgba(0,0,0,.42)";
    context.beginPath(); context.ellipse(0, 21, 54, 25, 0, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.moveTo(0,-38); context.lineTo(55,0); context.lineTo(0,38); context.lineTo(-55,0); context.closePath();
    context.fillStyle = "#1c2c39"; context.fill();
    context.strokeStyle = "#536a7b"; context.lineWidth = 1.5; context.stroke();
    const kind = samples[i].kind;
    const paths = kind === "cross"
      ? [[[-48,23],[48,-23]],[[-23,-48],[23,48]]]
      : kind === "tee" || kind === "split"
        ? [[[-48,23],[48,-23]],[[0,0],[0,-48]]]
        : kind === "merge"
          ? [[[-48,23],[0,0],[48,-23]],[[0,48],[0,0]]]
          : [trackPaths[kind]];
    for (const points of paths) {
      strokeTrack(points, 7, 29, "#0b121a");
      strokeTrack(points, 3, 25, "#42596a");
      strokeTrack(points, 0, 18, "#1c2b37");
      strokeTrack(points, -8, 3.5, "#a9bdcb");
      strokeTrack(points, 8, 3.5, "#70889a");
      // Repeating roller caps give the belt a visible mechanical rhythm.
      for (let n = 0; n < 4; n++) {
        const p = points[0], q = points[points.length - 1];
        const t = (n + .5) / 4;
        const rx = p[0] + (q[0] - p[0]) * t;
        const ry = p[1] + (q[1] - p[1]) * t;
        context.fillStyle = "#9aafbd";
        context.beginPath(); context.ellipse(rx, ry, 2.4, 5, Math.atan2(q[1]-p[1],q[0]-p[0]), 0, Math.PI*2); context.fill();
      }
    }
    if (kind === "split" || kind === "merge") {
      context.fillStyle = kind === "split" ? "#164e63" : "#4c1d95";
      context.beginPath(); context.moveTo(0,-17); context.lineTo(19,-4); context.lineTo(0,9); context.lineTo(-19,-4); context.closePath(); context.fill();
      context.strokeStyle = kind === "split" ? "#67e8f9" : "#d8b4fe"; context.lineWidth = 2; context.stroke();
    }
    const phase = (time * .62 + i * .13) % 1;
    const cargoPath = trackPaths[kind] || trackPaths.straight;
    const p0 = cargoPath[0], p1 = cargoPath[cargoPath.length - 1];
    drawItemSprite(context, i % 2 ? "copper_ore" : "iron_ore", p0[0] + (p1[0]-p0[0])*phase, p0[1] + (p1[1]-p0[1])*phase - 5, 22);
    context.restore();
    context.fillStyle = "#8ea5b5"; context.font = "700 9px system-ui,sans-serif";
    context.fillText("MK-I  •  MK-II  •  MK-III", cx, top + 143);
  }
  const dividerY = 235;
  context.strokeStyle = "rgba(148,163,184,.2)"; context.beginPath(); context.moveTo(24, dividerY); context.lineTo(vw - 24, dividerY); context.stroke();
  context.fillStyle = "#dbe8f0"; context.textAlign = "left"; context.font = "800 15px system-ui,sans-serif";
  context.fillText("KATALÓG SUROVÍN A PRODUKTOV", 24, dividerY + 25);
  context.fillStyle = "#7f98aa"; context.font = "10px system-ui,sans-serif";
  context.fillText("Jedna SVG definícia pre pohybujúci sa náklad aj inventár", 24, dividerY + 42);
  const entries = Object.entries(ITEMS);
  const columns = vw < 600 ? 5 : 8;
  const cellW = (vw - 40) / columns;
  const cellH = Math.min(88, (vh - dividerY - 58) / Math.ceil(entries.length / columns));
  for (let i = 0; i < entries.length; i++) {
    const [id, meta] = entries[i];
    const col = i % columns, row = Math.floor(i / columns);
    const x = 20 + col * cellW, y = dividerY + 52 + row * cellH;
    context.fillStyle = row % 2 ? "rgba(255,255,255,.025)" : "rgba(255,255,255,.05)";
    context.fillRect(x + 2, y + 1, cellW - 4, cellH - 3);
    drawItemSprite(context, id, x + cellW / 2, y + cellH * .43, Math.min(48, cellH * .62));
    context.fillStyle = "#c5d5df"; context.textAlign = "center";
    context.font = "700 9px system-ui,sans-serif";
    const name = meta.name.length > 19 ? meta.name.slice(0, 17) + "…" : meta.name;
    context.fillText(name, x + cellW / 2, y + cellH - 8);
  }
  if (areItemSpritesReady()) window.__factoryLogisticsPreviewReady = true;
  context.restore();
}

function drawCharacterPreviewGallery(context, vw, vh, time) {
  context.save();
  context.fillStyle = "rgba(8, 17, 26, .94)";
  context.fillRect(0, 0, vw, vh);
  context.strokeStyle = "rgba(103, 232, 249, .13)";
  context.lineWidth = 1;
  const step = 32;
  for (let x = -vh; x < vw + vh; x += step) {
    context.beginPath(); context.moveTo(x, 0); context.lineTo(x - vh, vh); context.stroke();
    context.beginPath(); context.moveTo(x, 0); context.lineTo(x + vh, vh); context.stroke();
  }
  context.fillStyle = "#e7f1f7"; context.textAlign = "center"; context.textBaseline = "middle";
  context.font = "800 22px system-ui,sans-serif";
  context.fillText("CHARACTER & DRONE SVG ATLAS", vw / 2, 28);
  context.font = "600 10px system-ui,sans-serif";
  context.fillStyle = "#9fb6c5";
  context.fillText("2.5D • IZOMETRICKÉ SMERY • ANIMÁCIE • KONTAKTNÉ TIENE • ZJEDNOTENÉ MATERIÁLY", vw / 2, 49);
  if (isBuildingAtlasReady()) {
    drawBuildingAtlasSprite(context, getBuildingSpriteIndex("hub"), vw / 2 - 66, 54, 132, 132);
  }
  context.fillStyle = "#dbeafe";
  context.font = "800 12px system-ui,sans-serif";
  context.fillText("Hráč a AI pracovníci", vw * .25, 144);
  context.fillText("Drony • úrovne MK-I až MK-III", vw * .75, 144);
  const roles = [
    ["PLAYER", "player", false], ["BOTANISTA", "botanist", true], ["BANÍK", "miner", true],
    ["TECHNIK", "technician", true], ["INŽINIER", "engineer", true], ["LOGISTIK", "logistician", true],
    ["PRIESKUMNÍK", "scout", true], ["MEDIK", "medic", true], ["ANIMÁTOR", "entertainer", true]
  ];
  const directions = [{x:0,y:1,label:"JV"},{x:1,y:0,label:"SV"},{x:0,y:-1,label:"SZ"},{x:-1,y:0,label:"JZ"}];
  const rowTop = 170, rowH = Math.min(64, (vh - rowTop - 18) / 9);
  const colW = vw * .118;
  const leftStart = vw * .25 - colW * 2;
  const rightStart = vw * .75 - colW * 2;
  for (let i = 0; i < roles.length; i++) {
    const y = rowTop + i * rowH;
    context.fillStyle = i % 2 ? "rgba(255,255,255,.035)" : "rgba(255,255,255,.065)";
    context.fillRect(14, y, vw * .47 - 18, rowH - 2);
    context.fillRect(vw * .53 + 4, y, vw * .47 - 18, rowH - 2);
    context.fillStyle = "#b8cbd7"; context.textAlign = "left";
    context.font = "700 9px system-ui,sans-serif";
    context.fillText(roles[i][0], 22, y + rowH - 10);
    for (let d = 0; d < 4; d++) {
      const px = leftStart + d * colW + colW / 2;
      drawSvgCharacter(context, px / 46, (y + rowH * .78) / 46, 46, time, {
        isBot: roles[i][2], profession: roles[i][1], dirX: directions[d].x, dirY: directions[d].y,
        animState: i % 3 === 0 ? "walk" : i % 3 === 1 ? "work" : "idle",
        fillColor: "#38bdf8", label: "", cargo: i === 2 ? { color: "#d6a64b" } : null, workProfile: i % 3 === 1 ? {color:"#fbbf24"} : null
      });
      context.fillStyle = "#8ea6b6"; context.textAlign = "center";
      context.font = "700 8px system-ui,sans-serif";
      context.fillText(directions[d].label, px, y + rowH - 7);
      const mode = ["repair","supply","logistics"][Math.floor(i / 3)];
      const tier = (i % 3) + 1;
      const rx = rightStart + d * colW + colW / 2;
      drawSvgDrone(context, rx / 46, (y + rowH * .78) / 46, 46, time, mode.toUpperCase(), mode, i * .3, "", {loaded:mode!=="repair",color:mode==="supply"?"#86efac":"#fbbf24"}, {
        tier, altitude: 1.4, dirX: directions[d].x, dirY: directions[d].y
      });
      context.fillStyle = "#8ea6b6"; context.textAlign = "center";
      context.fillText(directions[d].label, rx, y + rowH - 7);
    }
  }
  if (areCharacterSpritesReady()) window.__factoryCharactersPreviewReady = true;
  context.restore();
}

function drawPlayerPreviewGallery(context, vw, vh, time) {
  const directions = [
    { x: 0, y: -1, label: "S" }, { x: Math.SQRT1_2, y: -Math.SQRT1_2, label: "SV" },
    { x: 1, y: 0, label: "V" }, { x: Math.SQRT1_2, y: Math.SQRT1_2, label: "JV" },
    { x: 0, y: 1, label: "J" }, { x: -Math.SQRT1_2, y: Math.SQRT1_2, label: "JZ" },
    { x: -1, y: 0, label: "Z" }, { x: -Math.SQRT1_2, y: -Math.SQRT1_2, label: "SZ" }
  ];
  context.save();
  context.fillStyle = "#101923";
  context.fillRect(0, 0, vw, vh);
  context.fillStyle = "#e7f1f7"; context.textAlign = "center"; context.textBaseline = "middle";
  context.font = "800 26px system-ui,sans-serif";
  context.fillText("ASTRONAUT • 8-SMEROVÁ ANIMÁCIA", vw / 2, Math.max(34, vh * .1));
  context.font = "500 12px system-ui,sans-serif"; context.fillStyle = "#91a9b8";
  context.fillText("PREDOK • PROFIL • ZADNÁ ČASŤ • SAMOSTATNÉ KROKY", vw / 2, Math.max(58, vh * .1 + 26));
  const top = vh * .19, cellW = vw / 8;
  for (let i = 0; i < directions.length; i++) {
    const d = directions[i], centerX = cellW * (i + .5);
    context.fillStyle = i % 2 ? "rgba(255,255,255,.025)" : "rgba(255,255,255,.055)";
    context.fillRect(i * cellW + 2, top, cellW - 4, vh * .68);
    drawPlayerCharacter(context, centerX / 46, (top + vh * .42) / 46, 46, time, {
      facingKey: playerPreviewActors[i], dirX: d.x, dirY: d.y, animState: "walk", forceWalk: true, sizeMultiplier: 1.3
    });
    context.fillStyle = "#d8e6ee"; context.font = "800 16px system-ui,sans-serif";
    context.fillText(d.label, centerX, vh * .86);
  }
  context.restore();
  window.__factoryPlayerPreviewReady = arePlayerSpritesReady();
}

function loop(now) {
  // Na pozadí mobilný prehliadač často obmedzí RAF; simuláciu preto
  // úplne pozastavíme a po návrate nezaúčtujeme veľký časový skok.
  if (document.hidden) {
    lastTime = now;
    requestAnimationFrame(loop);
    return;
  }
  const rawFrameDelta = Math.max(0.001, (now - lastTime) / 1000);
  const dt = Math.min(0.05, rawFrameDelta);
  lastTime = now;

  state._animationTime = (Number(state._animationTime) || 0) + dt;

  // Keep pause state in the animation-loop scope so every loop section can read it.
  let isPausedByUi = false;

  try {
    const isCoopActive =
      Boolean(state.remotePlayer?.active) ||
      Boolean(coopManager && (coopManager.connections?.length > 0 || coopManager.role === "client"));
    isPausedByUi = !isCoopActive && Boolean(menuApi?.isMenuOpen?.() || guideApi?.isOpen?.() || managementApi?.isOpen?.() || transferApi?.isOpen?.());

    if (!isPausedByUi && window.__factoryBuildingPreviewMode !== true && window.__factoryLogisticsPreviewMode !== true && window.__factoryPlayerPreviewMode !== true) {
      updateSimulation(state, dt);
    }
    if (coopManager && typeof coopManager.update === "function") {
      coopManager.update(dt);
    }
    if (ctx) {
      resizeCanvas();
      const { vw, vh } = getCanvasViewport();
      renderGame(ctx, state, vw, vh, getGraphicsSettings());
      if (window.__factoryPlayerPreviewMode === true) {
        drawPlayerPreviewGallery(ctx, vw, vh, now / 1000);
      } else if (window.__factoryLogisticsPreviewMode === true) {
        drawLogisticsPreviewGallery(ctx, vw, vh, now / 1000);
      } else if (window.__factoryCharacterPreviewMode === true) {
        drawCharacterPreviewGallery(ctx, vw, vh, now / 1000);
      } else if (window.__factoryBiomePreviewMode === true) {
        drawBiomePreviewGallery(ctx, vw, vh);
      } else if (window.__factoryBuildingPreviewMode === true) {
        drawBuildingPreviewGallery(ctx, vw, vh);
      }
    }
    updateHud();
    minimapApi?.update?.();
  } catch (err) {
    fatalError = `Loop: ${err?.message || err}`;
  debugConsole.add("error", fatalError, "loop-setup");
    updateHud();
  }

  diagnosticTimer += dt;
  if (diagnosticTimer >= 8) {
    diagnosticTimer = 0;
    try {
      const memory = performance.memory ? { usedMB: Math.round(performance.memory.usedJSHeapSize / 1048576), totalMB: Math.round(performance.memory.totalJSHeapSize / 1048576), limitMB: Math.round(performance.memory.jsHeapSizeLimit / 1048576) } : "nepodporované";
      debugConsole.setContext({
        slot: activeSaveSlot,
        viewport: window.innerWidth + "×" + window.innerHeight,
        layout: document.body.dataset.layout || "unknown",
        canvas: canvas ? canvas.width + "×" + canvas.height : "missing",
        dpr: window.devicePixelRatio || 1,
        fps: Math.round(1 / rawFrameDelta),
        memory,
        player: state.player ? { x: Number(state.player.x.toFixed?.(2) ?? state.player.x), y: Number(state.player.y.toFixed?.(2) ?? state.player.y) } : null,
        buildings: state.placedBuildings?.length || 0,
        buildMode: Boolean(state.buildMode),
        selectedTool: state.selectedTool || "none",
        input: state.input ? { joyX: state.input.joyX || 0, joyY: state.input.joyY || 0, actionHeld: Boolean(state.input.actionHeld), keys: [...(state.input.keys || [])] } : null,
        environment: { weather: state.environment?.weather || "unknown", elapsed: Math.round(state.environment?.elapsed || 0) },
        coop: coopManager ? { role: coopManager.role, connections: coopManager.connections?.length || 0, status: state.coopStatus || "unknown" } : { role: "none", connections: 0 },
        fatalError: fatalError || null
      });
      for (const finding of collectGameDiagnostics(state)) {
        debugConsole.add(finding.level, finding.message, finding.source, finding.key);
      }
    } catch (err) {
      debugConsole.add("error", "Diagnostika zlyhala: " + (err?.stack || err), "diagnostics");
    }
  }

  saveTimer += dt;
  if (saveTimer >= 3) {
    saveTimer = 0;
    if ((!coopManager || coopManager.role !== "client") && !menuApi?.isMenuOpen?.() && !guideApi?.isOpen?.()) {
      saveGame(state, activeSaveSlot);
    }
  }

  uiSyncTimer += dt;
  if (uiSyncTimer >= 0.5) {
    uiSyncTimer = 0;
    syncMachineAudio();
    if (!document.hidden) {
      const ambientPaused = !Boolean(state.remotePlayer?.active) &&
        Boolean(menuApi?.isMenuOpen?.() || guideApi?.isOpen?.() || managementApi?.isOpen?.() || transferApi?.isOpen?.());
      const playerX = Number(state.player?.x) || 0;
      const playerY = Number(state.player?.y) || 0;
      const ambientZone = (state.zones || []).filter((zone) =>
        zone.unlocked && playerX >= zone.x1 && playerX <= zone.x2 && playerY >= zone.y1 && playerY <= zone.y2
      ).sort((a, b) => ((a.x2-a.x1+1)*(a.y2-a.y1+1))-((b.x2-b.x1+1)*(b.y2-b.y1+1)))[0];
      updateAmbientAudio({
        biome: ambientZone?.biome || "rustlands",
        weather: state.environment?.weather || "clear",
        daylight: getDaylight(state.environment),
        active: !ambientPaused
      });
    } else stopAmbientAudio();
    const menuEl = document.getElementById("main-menu");
    if (menuEl && !menuEl.classList.contains("hidden") && menuApi?.refreshMenuUi) {
      menuApi.refreshMenuUi();
    }
    const invPanel = document.getElementById("satisfactory-drawer");
    if (invPanel && !invPanel.classList.contains("hidden") && inventoryApi?.refreshDrawer) {
      inventoryApi.refreshDrawer();
    }
    const mgmtPanel = document.getElementById("management-drawer");
    if (mgmtPanel && !mgmtPanel.classList.contains("hidden") && managementApi?.refreshDrawer) {
      managementApi.refreshDrawer();
    }
    if (transferApi?.isOpen?.()) {
      transferApi.refreshModal();
    }
  }

  requestAnimationFrame(loop);
}

updateHud();
if (window.__factoryLogisticsPreviewMode === true) {
  document.getElementById("main-menu")?.classList.add("hidden");
  document.getElementById("tutorial-box")?.classList.add("hidden");
  window.__factoryLogisticsPreviewReady = false;
} else if (window.__factoryBiomePreviewMode === true) {
  document.getElementById("main-menu")?.classList.add("hidden");
  document.getElementById("tutorial-box")?.classList.add("hidden");
  window.__factoryDebugVisitBuildingShowcase?.();
  window.__factoryBiomePreviewReady = true;
} else if (window.__factoryBuildingPreviewMode === true) {
  // A shareable visual inspection route: use a disposable fresh state and the
  // same production renderer/atlas as gameplay, without opening the menu/HUD.
  document.getElementById("main-menu")?.classList.add("hidden");
  window.__factoryDebugVisitBuildingShowcase?.();
  document.getElementById("tutorial-box")?.classList.add("hidden");
  window.__factoryBuildingPreviewReady = true;
} else {
  menuApi?.openMenu?.();
}
requestAnimationFrame(loop);
