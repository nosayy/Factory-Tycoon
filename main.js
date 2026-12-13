import { createInitialState, loadGame, saveGame, clearSave, getTotalCarried, getExpectedCarryMax, getTileSize } from "./Core/state.js";
import {
  updateSimulation,
  getTutorialPrompt,
  getActionButtonLabel,
  getPlayerInteractionTarget,
  applyHostCoopAction,
  applyClientCoopAck,
  isBuildingUnlocked
} from "./Core/simulation.js";
import { renderGame, floatingActionButtons } from "./Render/renderer.js";
import { setupControls } from "./Ui/controls.js";
import { setupMainMenu } from "./Ui/menu-v2.js";
import { setupInventoryUi } from "./Ui/inventory.js";
import { setupManagementUi } from "./Ui/management.js";
import { setupTransferModal } from "./Ui/transfer.js";
import { setupColonyGuide } from "./Ui/guide.js";
import { CoopManager } from "./Coop/coopManager.js";
import { setupMobile } from "./Ui/mobile.js";
import { setupMinimap } from "./Ui/minimap.js";
import { BUILDINGS } from "./Data/buildings.js";
import { getBiomeRegionAt } from "./Data/planets.js";
import { ORDERS } from "./Data/orders.js";
import { ITEMS, STARTER_CONFIG } from "./Data/items.js";
import { playGameCue, playMachineCue, playEnvironmentCue, updateAmbientAudio, stopAmbientAudio } from "./Core/audio.js";
import { playBuild, playCoin, playUpgrade, playError } from "./sfx.js";
import { getDaylight } from "./Core/environment.js";
import { getGraphicsSettings, getGraphicsDprLimit } from "./Core/graphics-settings.js";
import { installDebugConsole, collectGameDiagnostics } from "./Ui/debug-console.js?v=debug-input-copy-fix-20261212";

const debugConsole = installDebugConsole();
const canvas = document.getElementById("gameCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;

let activeSaveSlot = 1;
let state = loadGame(1) || createInitialState();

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
    interactionTarget: getPlayerInteractionTarget(state)?.kind || null,
    isMoving: Boolean(state.playerMoveTarget || state.playerPath?.length),
    environmentElapsed: Number(state.environment?.elapsed) || 0,
    furnaceCompleted: Boolean(state.furnaceSite?.completed),
    colonistCount: Array.isArray(state.colony?.colonists) ? state.colony.colonists.length : 0,
    placedBuildings: Array.isArray(state.placedBuildings) ? state.placedBuildings.length : 0,
    floatingButtons: floatingActionButtons.map(({ id, x, y, r }) => ({ id, x, y, r })),
    unlockedZones: Array.isArray(state.zones) ? state.zones.filter(zone => zone.unlocked).length : 0
  });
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

  const setDebugCamera = (x, y, zoom = 1) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    state.camera = { x, y };
    state.cameraFocus = null;
    state.playerMoveTarget = null;
    state.playerPath = [];
    state.hoverTile = null;
    state.zoom = Math.max(0.6, Math.min(1.8, zoom));
    return true;
  };

  window.__factoryDebugVisitStarterBase = () => {
    const hub = state.hub || { x: 10, y: 8, w: 2, h: 2 };
    return setDebugCamera(hub.x + (hub.w || 2) / 2, hub.y + (hub.h || 2) / 2, 1.2);
  };

  window.__factoryDebugVisitBuildingShowcase = () => {
    const structures = [state.hub, state.furnaceSite, state.expeditionPad, state.marketPost, state.launchPad,
      ...(state.placedBuildings || [])].filter(item => item && Number.isFinite(Number(item.x)) && Number.isFinite(Number(item.y)));
    if (!structures.length) return false;
    const minX = Math.min(...structures.map(item => Number(item.x)));
    const minY = Math.min(...structures.map(item => Number(item.y)));
    const maxX = Math.max(...structures.map(item => Number(item.x) + Math.max(1, Number(item.w) || 1)));
    const maxY = Math.max(...structures.map(item => Number(item.y) + Math.max(1, Number(item.h) || 1)));
    return setDebugCamera((minX + maxX) / 2, (minY + maxY) / 2, 0.9);
  };

  const qaVisualColonists = [];
  Object.defineProperty(state, "__qaVisualColonists", {
    configurable: true,
    enumerable: false,
    value: qaVisualColonists
  });
  window.__factoryDebugPopulateBotsNearCamera = () => {
    qaVisualColonists.length = 0;
    const hub = state.hub || { x: 10, y: 8, w: 2, h: 2 };
    const centerX = hub.x + (hub.w || 2) / 2;
    const centerY = hub.y + (hub.h || 2) / 2;
    const professions = ["botanist", "miner", "technician", "engineer", "logistician", "scout", "medic", "entertainer"];
    for (let index = 0; index < 12; index++) {
      const angle = (Math.PI * 2 * index) / 12;
      qaVisualColonists.push({
        id: "qa-visual-colonist-" + index,
        name: "QA-" + String(index + 1).padStart(2, "0"),
        profession: professions[index % professions.length],
        morale: 82,
        sick: false,
        __qaPosition: { x: centerX + Math.cos(angle) * 3.2, y: centerY + Math.sin(angle) * 2.6 }
      });
    }
    return qaVisualColonists.length;
  };

  window.__factoryDebugClearQaBots = () => {
    const removed = qaVisualColonists.length;
    qaVisualColonists.length = 0;
    return removed;
  };

  window.__factoryDebugVisitFullMap = () => setDebugCamera((Number(state.mapSize) || 80) / 2, (Number(state.mapSize) || 80) / 2, 0.6);

  window.__factoryDebugVisitBiome = (biomeId) => {
    const size = Number(state.mapSize) || 80;
    let xTotal = 0, yTotal = 0, count = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (getBiomeRegionAt(state.planetId, x, y)?.biome !== biomeId) continue;
        xTotal += x + 0.5;
        yTotal += y + 0.5;
        count++;
      }
    }
    return count > 0 && setDebugCamera(xTotal / count, yTotal / count, 1.0);
  };
}

window.__GAME_DEBUG__?.register({
  providers: {
    gameState: () => ({
      planetId: state.planetId, planetName: state.planetName, mapSize: state.mapSize,
      credits: Number(state.credits), powerGenerated: Number(state.powerGenerated) || 0,
      powerUsed: Number(state.powerUsed) || 0, powerEfficiency: Number(state.powerEfficiency) || 0,
      buildMode: Boolean(state.buildMode), selectedTool: state.selectedTool || null,
      selectedBuildingId: state.selectedBuildingId || null, movingBuildingId: state.movingBuildingId || null,
      zoom: Number(state.zoom) || 1, layout: document.body.dataset.layout || null,
      debugBalance: { ...(state.debugBalance || { furnaceProductionMultiplier: 1, incomeMultiplier: 1 }) },
      activeOrderId: state.orders?.activeId || null, completedOrders: Number(state.orders?.completed) || 0,
      statusMessage: state.statusMessage || "",
      environmentElapsed: Number(state.environment?.elapsed) || 0,
      weather: state.environment?.weather || "unknown",
      pausedByUi: Boolean(menuApi?.isMenuOpen?.() || guideApi?.isOpen?.() || managementApi?.isOpen?.() || transferApi?.isOpen?.())
    }),
    player: () => state.player ? ({
      x: Number(state.player.x), y: Number(state.player.y), speed: Number(state.player.speed) || 4.5,
      dirX: Number(state.player.dirX) || 0, dirY: Number(state.player.dirY) || 0,
      animState: state.player.animState || "unknown",
      inventory: { ...(state.player.inventory || {}) },
      carryCount: Number(state.player.carryCount) || 0, carryMax: Number(state.player.carryMax) || 0,
      activeItem: state.player.activeItem || null, mineProgress: Number(state.player.mineProgress) || 0,
      moving: Boolean(state.playerMoveTarget || state.playerPath?.length)
    }) : null,
    entities: () => {
      const buildings = Array.isArray(state.placedBuildings) ? state.placedBuildings : [];
      const byType = {};
      for (const building of buildings) {
        const type = building?.type || "unknown";
        byType[type] = (byType[type] || 0) + 1;
      }
      return {
        totalBuildings: buildings.length, buildingsByType: byType,
        colonists: Array.isArray(state.colony?.colonists) ? state.colony.colonists.length : 0,
        drones: Array.isArray(state.drones?.units) ? state.drones.units.length : 0,
        deposits: Array.isArray(state.deposits) ? state.deposits.length : 0,
        ruins: Array.isArray(state.ruins) ? state.ruins.length : 0,
        remotePlayerActive: Boolean(state.remotePlayer?.active),
        remotePlayer: state.remotePlayer?.active ? { x: Number(state.remotePlayer.x), y: Number(state.remotePlayer.y), targetX: Number(state.remotePlayer.targetX), targetY: Number(state.remotePlayer.targetY), animState: state.remotePlayer.animState || "idle" } : null,
        structures: ["hub", "furnaceSite", "marketPost", "expeditionPad", "launchPad"]
          .filter((key) => state[key]).map((key) => ({ id: key, x: state[key].x, y: state[key].y, w: state[key].w, h: state[key].h }))
      };
    },
    economy: () => ({
      credits: Number(state.credits),
      power: { generated: Number(state.powerGenerated) || 0, used: Number(state.powerUsed) || 0, efficiency: Number(state.powerEfficiency) || 0 },
      hubStorage: { ...(state.hub?.storage || {}) },
      playerInventory: { ...(state.player?.inventory || {}) },
      colony: { morale: Number(state.colony?.morale) || 0, rations: Number(state.colony?.rations) || 0, housing: Number(state.colony?.housing) || 0 }
    }),
    network: () => {
      const role = coopManager?.role || "none";
      const hostPeers = Array.isArray(coopManager?.connections)
        ? coopManager.connections.filter((connection) => Boolean(connection?.open)).length
        : 0;
      const clientConnected = role === "client" && Boolean(coopManager?.conn?.open);
      const peerCount = role === "host" ? hostPeers : (clientConnected ? 1 : 0);
      return {
        role,
        roomId: role === "host" ? (coopManager?.myId || "") : (role === "client" ? (coopManager?._roomCode || "") : ""),
        transport: coopManager?.transport || "none",
        connected: peerCount > 0,
        peerCount,
        lastPacketTick: Number(coopManager?.lastPacketTick) || 0,
        lastPacketAt: Number(coopManager?.lastPacketAt) || 0,
        status: state.coopStatus || "Singleplayer",
        connections: peerCount,
        peerOpen: Boolean(coopManager?.peer?.open),
        peerDisconnected: Boolean(coopManager?.peer?.disconnected),
        dataConnectionOpen: Boolean(coopManager?.conn?.open),
        remotePlayerActive: Boolean(state.remotePlayer?.active)
      };
    },
    modals: () => ["main-menu", "colony-guide", "management-drawer", "satisfactory-drawer", "transfer-modal", "minimap-panel", "factory-debug-panel"]
      .filter((id) => {
        const element = document.getElementById(id);
        if (!element || element.classList.contains("hidden")) return false;
        const style = getComputedStyle(element);
        return style.display !== "none" && style.visibility !== "hidden" && Number.parseFloat(style.opacity || "1") > 0;
      }),
    asciiMap: () => {
      const size = Math.max(1, Number(state.mapSize) || 80);
      const px = Number(state.player?.x) || 0, py = Number(state.player?.y) || 0;
      const radius = 12;
      const left = Math.max(0, Math.floor(px) - radius), top = Math.max(0, Math.floor(py) - radius);
      const right = Math.min(size - 1, Math.floor(px) + radius), bottom = Math.min(size - 1, Math.floor(py) + radius);
      const grid = Array.from({ length: bottom-top+1 }, () => Array(right-left+1).fill("."));
      const biomeChars = { rustlands:"r", crystal:"c", volcanic:"v", fungal:"f", glacial:"g", verdant:"v", desert:"d", ocean:"o" };
      for (let y=top;y<=bottom;y++) for (let x=left;x<=right;x++) {
        const biome = getBiomeRegionAt(state.planetId,x,y)?.biome;
        if (biome) grid[y-top][x-left] = biomeChars[biome] || String(biome).slice(0,1).toLowerCase();
      }
      const mark = (x,y,ch,w=1,h=1) => {
        const sx=Math.floor(Number(x)), sy=Math.floor(Number(y));
        for(let yy=sy;yy<sy+h;yy++) for(let xx=sx;xx<sx+w;xx++)
          if(xx>=left&&xx<=right&&yy>=top&&yy<=bottom) grid[yy-top][xx-left]=ch;
      };
      for (const d of state.deposits || []) mark(d.x,d.y,"D");
      for (const ruin of state.ruins || []) if (!ruin.discovered) mark(ruin.x,ruin.y,"R");
      mark(state.hub?.x,state.hub?.y,"H",state.hub?.w||1,state.hub?.h||1);
      mark(state.furnaceSite?.x,state.furnaceSite?.y,"F",state.furnaceSite?.w||1,state.furnaceSite?.h||1);
      mark(state.marketPost?.x,state.marketPost?.y,"S",state.marketPost?.w||1,state.marketPost?.h||1);
      mark(state.expeditionPad?.x,state.expeditionPad?.y,"E",state.expeditionPad?.w||1,state.expeditionPad?.h||1);
      mark(state.launchPad?.x,state.launchPad?.y,"L",state.launchPad?.w||1,state.launchPad?.h||1);
      for (const b of state.placedBuildings || []) mark(b.x,b.y,"B",b.w||1,b.h||1);
      mark(px,py,"P");
      return `ASCII MAP x=${left}.. ${right}, y=${top}..${bottom} (center=player)\n${grid.map(row=>row.join("")).join("\n")}\nLegend: P player, H hub, F furnace, S shop, E expedition, L launch, B building, D deposit, R ruin, . biome terrain`;
    },
    invariants: () => {
      const issues = [], size = Number(state.mapSize) || 80;
      const finite = (value) => Number.isFinite(Number(value));
      const inBounds = (value) => finite(value) && Number(value) >= 0 && Number(value) < size;
      if (!finite(state.credits) || Number(state.credits) < 0) issues.push("credits must be finite and >= 0");
      if (!state.player || !inBounds(state.player.x) || !inBounds(state.player.y)) issues.push("player coordinates must be finite and inside map bounds");
      for (const [item, amount] of Object.entries(state.player?.inventory || {}))
        if (!finite(amount) || Number(amount) < 0) issues.push(`player inventory ${item} must be finite and >= 0`);
      for (const [item, amount] of Object.entries(state.hub?.storage || {}))
        if (!finite(amount) || Number(amount) < 0) issues.push(`hub storage ${item} must be finite and >= 0`);
      for (const building of state.placedBuildings || [])
        if (!inBounds(building.x) || !inBounds(building.y)) issues.push(`building ${building.id || building.type || "unknown"} is outside map bounds`);
      if (!Array.isArray(state.deposits) || !Array.isArray(state.ruins) || !Array.isArray(state.placedBuildings))
        issues.push("world entity collections must be arrays");
      return issues;
    },
    uiLayout: () => {
      const nodes = Array.from(document.querySelectorAll('[data-ui], #hud-top, #tutorial-box, #hud-controls, #minimap-panel, #hud-bottom, #build-submenu, #joystick-zone, #btn-action, .modal, .drawer'))
        .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).display !== "none")
        .map((el) => {
          const r=el.getBoundingClientRect();
          return { id:el.id||el.className?.baseVal||el.className||el.tagName.toLowerCase(),
            x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height),
            right:Math.round(r.right),bottom:Math.round(r.bottom),
            clipped: r.left < -1 || r.top < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1 };
        });
      return { viewport:{width:innerWidth,height:innerHeight}, nodes, clipped:nodes.filter(n=>n.clipped).map(n=>n.id) };
    }
  },
  act: {
    fastForward: (seconds) => {
      const total=Number(seconds);
      if (!window.__GAME_DEBUG__?.qaEnabled || (coopManager?.role && coopManager.role !== "none") || !Number.isFinite(total) || total<=0 || total>30) return false;
      const steps=Math.ceil(total/0.05), dt=total/steps;
      for(let i=0;i<steps;i++) updateSimulation(state,dt);
      updateHud(); return true;
    },
    setPlayerSpeed: (value) => {
      const speed = Number(value);
      if (!window.__GAME_DEBUG__?.qaEnabled || (coopManager?.role && coopManager.role !== "none") || !Number.isFinite(speed) || speed < 1 || speed > 12) return false;
      state.player.speed = speed; updateHud(); return true;
    },
    setZoom: (value) => {
      const zoom = Number(value);
      if (!window.__GAME_DEBUG__?.qaEnabled || !Number.isFinite(zoom) || zoom < 0.6 || zoom > 1.8) return false;
      state.zoom = zoom; updateHud(); return true;
    },
    setFurnaceProductionMultiplier: (value) => {
      const multiplier = Number(value);
      if (!window.__GAME_DEBUG__?.qaEnabled || (coopManager?.role && coopManager.role !== "none") || !Number.isFinite(multiplier) || multiplier < 0.5 || multiplier > 2) return false;
      state.debugBalance = { ...(state.debugBalance || {}), furnaceProductionMultiplier: multiplier };
      return true;
    },
    setIncomeMultiplier: (value) => {
      const multiplier = Number(value);
      if (!window.__GAME_DEBUG__?.qaEnabled || (coopManager?.role && coopManager.role !== "none") || !Number.isFinite(multiplier) || multiplier < 0.5 || multiplier > 2) return false;
      state.debugBalance = { ...(state.debugBalance || {}), incomeMultiplier: multiplier };
      return true;
    },
  }
});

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
  document.querySelector('.cat-btn[data-cat="belts"]')?.classList.add("active");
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
  const hudSafeTop = topRect && topRect.bottom > 0 ? Math.ceil(topRect.bottom) + 6 : 68;
  const previewCard = document.querySelector(".build-preview-card.active");
  const previewRect = previewCard ? previewCard.getBoundingClientRect() : null;
  // Floating canvas actions must sit fully below the visual build card. Keep this
  // separate from the shared CSS safe area so the minimap and management UI do not move.
  const actionSafeTop = previewRect && previewRect.height > 0
    ? Math.max(hudSafeTop, Math.ceil(previewRect.bottom) + 22)
    : hudSafeTop;

  const subEl = document.getElementById("build-submenu");
  const botEl = document.getElementById("hud-bottom");
  const subOpen = subEl && !subEl.classList.contains("hidden") && subEl.style.display !== "none";
  const topEdgeEl = subOpen ? subEl : botEl;
  const botRect = topEdgeEl ? topEdgeEl.getBoundingClientRect() : null;
  const safeBottom = botRect && botRect.height > 0 ? Math.ceil(vh - botRect.top) + 8 : 88;

  state._hudSafeTop = actionSafeTop;
  state._hudSafeBottom = safeBottom;

  const sig = `${layout}:${hudSafeTop}`;
  if (sig !== lastLayoutSig) {
    lastLayoutSig = sig;
    document.documentElement.style.setProperty("--hud-safe-top", `${hudSafeTop}px`);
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
  document.getElementById("btn-management-open")?.addEventListener("click", () => managementApi?.openDrawer?.());
  document.getElementById("btn-mira-bot")?.addEventListener("click", () => managementApi?.openDrawer?.());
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
const catBtnBuildings = document.querySelector('.cat-btn[data-cat="mining"]');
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
  const taskSummary = document.getElementById("task-summary");
  const currentTask = getTutorialPrompt(state).text || "Preskúmaj AETHEL-4";
  if (taskSummary) taskSummary.textContent = currentTask.replace(/\\s+/g, " ").slice(0, 68) + (currentTask.length > 68 ? "…" : "");
  const buildCard = document.getElementById("build-preview-card");
  if (buildCard) {
    buildCard.classList.toggle("active", Boolean(state.buildMode));
    const type = state.movingBuildingId ? state.placedBuildings?.find(b => b.id === state.movingBuildingId)?.type : state.selectedTool;
    const def = type && BUILDINGS[type];
    const inRange = Boolean(state.hoverTile && state.player && Math.hypot(state.player.x - (state.hoverTile.x + 0.5), state.player.y - (state.hoverTile.y + 0.5)) <= 5.5);
    const name = document.getElementById("build-preview-name"), effect = document.getElementById("build-preview-effect"), range = document.getElementById("build-preview-range"), cost = document.getElementById("build-preview-cost");
    if (name) name.textContent = def?.name || (type === "demolish" ? "Demontáž" : "Vyber budovu");
    if (effect) effect.textContent = def?.description || (type === "demolish" ? "Vyber objekt na rozobratie" : "Umiestnenie na mriežku AETHEL-4");
    if (range) { range.textContent = state.hoverTile ? (inRange ? "DOSAH: V DOSAHU" : "MIMO DOSAHU") : "DOSAH: 5,5 POLÍČKA"; range.classList.toggle("out-of-range", Boolean(state.hoverTile) && !inRange); }
    const placeButton = document.getElementById("btn-place");
    const stock = state.hub?.storage || {};
    const missingMaterials = Object.entries(def?.requiredMaterials || {}).some(([id, qty]) => (Number(stock[id]) || 0) < qty);
    const outsideRange = !state.hoverTile || !state.player || Math.hypot(state.player.x - (state.hoverTile.x + 0.5), state.player.y - (state.hoverTile.y + 0.5)) > 5.5;
    if (placeButton) {
      placeButton.disabled = Boolean(state.buildMode && (outsideRange || !def && type !== "demolish" || (def && Number(state.credits) < Number(def.cost || 0)) || missingMaterials));
      placeButton.title = outsideRange ? "Mimo stavebného dosahu (5,5 políčka)" : missingMaterials ? "Chýbajú materiály v HUB-e" : "Potvrdiť umiestnenie";
    }
    if (cost) {
      const stock = state.hub?.storage || {};
      const missing = missingMaterials;
      cost.textContent = def ? `${def.cost || 0} CR${missing ? " • CHÝBA MATERIÁL" : ""}` : "— CR";
      cost.classList.toggle("out-of-range", Boolean(def) && (Number(state.credits) < Number(def.cost || 0) || missing));
    }
  }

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
    else if (/^Postavené:/.test(lastStatusMsg)) playBuild();
    else if (/výskum dokončený|technológia odomknutá/i.test(lastStatusMsg)) playGameCue("research");
    else if (/vylepšen/i.test(lastStatusMsg)) playUpgrade();
    else if (/predané .* za \+|\+\d+ CR/i.test(lastStatusMsg)) playCoin();
    else if (/CHYBA|NEDOSTATOK|NEDÁ SA|NIE JE MOŽNÉ/i.test(lastStatusMsg)) playError();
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
let layoutSyncTimer = 0;
let hudSyncTimer = 0;
let minimapSyncTimer = 0;
let cachedHudRects = [];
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


function collectVisibleHudRects() {
  if (typeof document === "undefined") return [];
  const ids = ["hud-top", "tutorial-box", "hud-controls", "minimap-panel", "hud-bottom", "build-submenu", "joystick-zone", "btn-action"];
  const rects = [];
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el || el.classList.contains("hidden")) continue;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") continue;
    const r = el.getBoundingClientRect();
    if (r.width > 1 && r.height > 1) {
      rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    }
  }
  return rects;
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
  window.__GAME_DEBUG_TICK__?.(dt);
  lastTime = now;
  layoutSyncTimer += dt;
  hudSyncTimer += dt;
  minimapSyncTimer += dt;

  // Keep pause state in the animation-loop scope so every loop section can read it.
  let isPausedByUi = false;

  try {
    const isCoopActive =
      Boolean(state.remotePlayer?.active) ||
      Boolean(coopManager && (coopManager.connections?.length > 0 || coopManager.role === "client"));
    isPausedByUi = !isCoopActive && Boolean(menuApi?.isMenuOpen?.() || guideApi?.isOpen?.() || managementApi?.isOpen?.() || transferApi?.isOpen?.());

    if (!isPausedByUi) updateSimulation(state, dt);
    if (!state.buildMode && state.player && state.camera) {
      const cameraEase = Math.min(1, dt * 3.8);
      state.camera.x += (state.player.x - state.camera.x) * cameraEase;
      state.camera.y += (state.player.y - state.camera.y) * cameraEase;
    }
    if (coopManager && typeof coopManager.update === "function") {
      coopManager.update(dt);
    }
    if (ctx) {
      const { vw, vh } = getCanvasViewport();
      // Canvas dimensions are updated by resize/orientation events, not every frame.
      // HUD safe-area measurements only need refreshing when the layout can change.
      if (layoutSyncTimer >= 0.25) {
        layoutSyncTimer = 0;
        updateDisplayLayout(vw, vh);
      }
      renderGame(ctx, state, vw, vh, { ...getGraphicsSettings(), hudRects: cachedHudRects });
    }
    // DOM-heavy HUD and minimap work is intentionally decoupled from the render FPS.
    if (hudSyncTimer >= 0.1) {
      hudSyncTimer = 0;
      updateHud();
      cachedHudRects = collectVisibleHudRects();
    }
    if (minimapSyncTimer >= 0.2) {
      minimapSyncTimer = 0;
      minimapApi?.update?.();
    }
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
cachedHudRects = collectVisibleHudRects();
menuApi?.openMenu?.();
requestAnimationFrame(loop);
