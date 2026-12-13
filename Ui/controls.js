import { getTileSize } from "../Core/state.js";
import { BUILDINGS } from "../Data/buildings.js";
import {
  placeBuildingAt,
  triggerPlayerAction,
  rotateBuildDirection,
  startMoveSelectedBuilding,
  cancelMoveSelectedBuilding,
  sellSelectedBuilding,
  saveFactoryBlueprint,
  deployFactoryBlueprint,
  distToRect,
  isBuildingUnlocked,
  getPlayerInteractionTarget,
  setPlayerMoveTarget,
  setPlayerMoveTargetNearRect
} from "../Core/simulation.js";
import { floatingActionButtons } from "../Render/renderer.js";
import { isPointInBuildingSpriteHitbox } from "../Data/buildingHitboxes.js";
import { handleBack } from "./mobile.js";

const buildItemLabel = (type) => {
  const b = BUILDINGS[type];
  return b ? `${b.name.toUpperCase()} (${b.cost} CR)` : type.toUpperCase();
};

const SUBMENU_ITEMS = {
  belts: [
    { tool: "belt", label: buildItemLabel("belt") },
    { tool: "splitter", label: buildItemLabel("splitter") },
    { tool: "merger", label: buildItemLabel("merger") }
  ],
  mining: [{ tool: "miner", label: buildItemLabel("miner") }],
  production: [
    { tool: "smelter", label: buildItemLabel("smelter") },
    { tool: "refinery", label: buildItemLabel("refinery") },
    { tool: "assembler", label: buildItemLabel("assembler") }
  ],
  energy: [
    { tool: "generator", label: buildItemLabel("generator") },
    { tool: "nuclear_reactor", label: buildItemLabel("nuclear_reactor") }
  ],
  logistics: [
    { tool: "storage", label: buildItemLabel("storage") },
    { tool: "greenhouse", label: buildItemLabel("greenhouse") },
    { tool: "habitat_dome", label: buildItemLabel("habitat_dome") },
    { tool: "logistics_office", label: buildItemLabel("logistics_office") }
  ]
};

export function setupControls(canvas, state, options = {}) {
  const submenuEl = document.getElementById("build-submenu");
  let activeCategory = "move";
  let buildMode = false;
  state.buildMode = false;
  const btnBuildMode = document.getElementById("btn-build-mode");
  const btnBuildExit = document.getElementById("btn-build-exit");
  const btnDemolishTool = document.getElementById("btn-demolish-tool");
  function setBuildMode(enabled) {
    buildMode = Boolean(enabled);
    state.buildMode = buildMode;

    // Cancel held input and pointer gestures on both mode transitions.
    state.input.joyX = 0;
    state.input.joyY = 0;
    if (state.input.keys) state.input.keys.clear();
    state.input.actionHeld = false;
    state.playerPath = [];
    state.playerMoveTarget = null;
    state.hoverTile = null;
    joyActive = false;
    joyId = null;
    if (joyStick) joyStick.style.transform = "translate(0px, 0px)";
    pointerActionHeld = false;
    keyActionHeld = false;
    syncActionHeld();
    activeCanvasPointers.clear();
    resetPointerState();
    hadMultiTouch = false;
    lastPinchDist = null;

    if (buildMode) {
      activeCategory = "belts";
      const beltsUnlocked = isBuildingUnlocked(state, "belt");
      state.selectedTool = beltsUnlocked ? "belt" : "move";
      if (beltsUnlocked) {
        renderSubmenu("belts");
      } else if (submenuEl) {
        // Keep construction tools inaccessible until the starter progression unlocks them.
        submenuEl.classList.add("hidden");
        submenuEl.innerHTML = "";
      }
      document.querySelectorAll(".cat-btn").forEach((el) => el.classList.toggle("active", el.dataset.cat === "belts"));
    } else {
      state.movingBuildingId = null;
      state.selectedTool = "move";
      state.selectedBuildingId = null;
      state._explicitBuildingSelect = false;
      activeCategory = "move";
      document.querySelectorAll(".cat-btn").forEach((el) => el.classList.remove("active"));
      // Player Mode must not render a construction submenu: renderSubmenu()
      // can replace the "move" tool with the first tool in its category.
      if (submenuEl) {
        submenuEl.classList.add("hidden");
        submenuEl.innerHTML = "";
      }
      syncMoveControls();
    }
    document.body.classList.toggle("build-mode", buildMode);
    if (btnBuildMode) {
      btnBuildMode.classList.toggle("active", buildMode);
      btnBuildMode.setAttribute("aria-pressed", String(buildMode));
      btnBuildMode.innerHTML = buildMode ? "<span>HRANIE</span>" : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6"/></svg><span>STAVAŤ</span>';
      btnBuildMode.title = buildMode ? "Prepnúť do režimu hrania" : "Prepnúť do režimu stavania";
    }
    options.onBuildModeChange?.(buildMode);
  }
  btnBuildMode?.addEventListener("click", () => setBuildMode(!buildMode));
  btnBuildExit?.addEventListener("click", () => setBuildMode(false));
  btnDemolishTool?.addEventListener("click", () => {
    if (!buildMode) return;
    state.movingBuildingId = null;
    state.selectedTool = "demolish";
    state._explicitBuildingSelect = false;
    ensurePreviewTile();
  });


  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || window.innerWidth || 1;
    const h = rect.height || window.innerHeight || 1;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
      vw: w,
      vh: h
    };
  }

  function screenToTile(clientX, clientY) {
    const pt = toCanvasCoords(clientX, clientY);
    const tile = getTileSize(state, pt.vw, pt.vh);
    const ox = pt.vw / 2 - state.camera.x * tile;
    const oy = pt.vh / 2 - state.camera.y * tile;
    return {
      x: Math.floor((pt.x - ox) / tile),
      y: Math.floor((pt.y - oy) / tile)
    };
  }

  function findPlacedBuildingAt(clientX, clientY, tilePos) {
    const point = toCanvasCoords(clientX, clientY);
    const tile = getTileSize(state, point.vw, point.vh);
    const originX = point.vw / 2 - state.camera.x * tile;
    const originY = point.vh / 2 - state.camera.y * tile;
    const worldPoint = { x: (point.x - originX) / tile, y: (point.y - originY) / tile };
    return [...(state.placedBuildings || [])].reverse().find((building) => {
      const spriteHit = isPointInBuildingSpriteHitbox(
        building.type, worldPoint.x, worldPoint.y, Number(building.x), Number(building.y)
      );
      if (spriteHit !== null) return spriteHit;
      return tilePos.x >= Number(building.x) &&
        tilePos.x < Number(building.x) + Math.max(1, Number(building.w) || 1) &&
        tilePos.y >= Number(building.y) &&
        tilePos.y < Number(building.y) + Math.max(1, Number(building.h) || 1);
    }) || null;
  }

  function ensurePreviewTile() {
    if (!state.hoverTile) {
      const dir = state.buildDir || state.beltDir || { dx: 1, dy: 0 };
      state.hoverTile = {
        x: Math.floor(state.player.x + dir.dx),
        y: Math.floor(state.player.y + dir.dy)
      };
    }
  }

  function renderSubmenu(cat) {
    if (!submenuEl) return;
    const items = SUBMENU_ITEMS[cat];
    if (!items || items.length === 0) {
      submenuEl.classList.add("hidden");
      submenuEl.innerHTML = "";
      return;
    }

    submenuEl.classList.remove("hidden");
    submenuEl.innerHTML = "";

    items.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "build-btn" + (state.selectedTool === item.tool ? " active" : "");
      btn.dataset.tool = item.tool;
      btn.textContent = item.label;
      btn.addEventListener("click", () => {
        if (!buildMode) return;
        submenuEl.querySelectorAll(".build-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.selectedTool = item.tool;
        state.movingBuildingId = null;
        syncMoveControls();
        state._explicitBuildingSelect = false;
        ensurePreviewTile();
      });
      submenuEl.appendChild(btn);

      if (idx === 0 && !items.some((i) => i.tool === state.selectedTool)) {
        btn.classList.add("active");
        state.selectedTool = item.tool;
      }
    });

    // Blueprints are construction tools, not colony-management content.
    const blueprintToggle = document.createElement("button");
    blueprintToggle.type = "button";
    blueprintToggle.className = "build-btn build-blueprints-toggle";
    blueprintToggle.textContent = "PLÁNY";
    blueprintToggle.setAttribute("aria-expanded", "false");
    const blueprintPanel = document.createElement("section");
    blueprintPanel.className = "build-blueprints-panel";
    blueprintPanel.hidden = true;
    blueprintPanel.style.cssText = "flex:1 0 100%;width:100%;box-sizing:border-box;padding:10px;background:rgba(12,24,38,.96);border:1px solid #3b6478;border-radius:10px;color:#e2e8f0;";
    blueprintPanel.innerHTML = '<div style="display:flex;gap:7px;align-items:center;margin-bottom:8px;"><input data-build-blueprint-name maxlength="32" value="Výrobná zostava" aria-label="Názov plánu" placeholder="Názov plánu" style="min-width:0;flex:1;padding:9px;border-radius:7px;background:#0b1722;color:#fff;border:1px solid #496579;"><button type="button" data-build-blueprint-save style="padding:9px 12px;border-radius:7px;background:#087e91;color:white;border:1px solid #39c7d7;font-weight:800;">ULOŽIŤ</button></div><div data-build-blueprint-list></div>';
    function renderBlueprintList() {
      const list = blueprintPanel.querySelector("[data-build-blueprint-list]");
      const blueprints = Array.isArray(state.blueprints) ? state.blueprints : [];
      const client = typeof window !== "undefined" && window.coopManager?.role === "client";
      list.innerHTML = blueprints.length ? blueprints.map((bp) => {
        const cost = (bp.buildings || []).reduce((sum, b) => sum + (BUILDINGS[b.type]?.cost || 0), 0);
        return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px solid #294354;"><div style="min-width:0;"><strong style="display:block;font-size:12px;">' + bp.name + '</strong><small style="color:#9bb0bf;">' + bp.buildings.length + ' budov · ' + bp.width + ' × ' + bp.height + ' · ' + cost + ' CR</small></div><button type="button" data-build-blueprint-place="' + bp.id + '" ' + (client || Number(state.credits) < cost ? "disabled" : "") + ' style="flex:0 0 auto;padding:9px;border-radius:7px;background:#164e63;color:white;border:1px solid #22b8cf;font-weight:800;">POLOŽIŤ</button></div>';
      }).join("") : '<p style="margin:4px 0;color:#9bb0bf;font-size:12px;">Zatiaľ nemáš uložený žiadny plán.</p>';
      list.querySelectorAll("[data-build-blueprint-place]").forEach((button) => button.addEventListener("click", () => {
        ensurePreviewTile();
        const target = state.hoverTile;
        if (target && deployFactoryBlueprint(state, button.getAttribute("data-build-blueprint-place"), target.x, target.y)) {
          blueprintPanel.hidden = true;
          submenuEl.style.flexWrap = "nowrap";
          submenuEl.style.overflowY = "hidden";
          submenuEl.style.maxHeight = "";
          blueprintToggle.setAttribute("aria-expanded", "false");
          blueprintToggle.classList.remove("active");
        }
      }));
    }
    blueprintToggle.addEventListener("click", () => {
      const open = blueprintPanel.hidden;
      blueprintPanel.hidden = !open;
      submenuEl.style.flexWrap = open ? "wrap" : "nowrap";
      submenuEl.style.overflowY = open ? "auto" : "hidden";
      submenuEl.style.maxHeight = open ? "45vh" : "";
      blueprintToggle.setAttribute("aria-expanded", String(open));
      blueprintToggle.classList.toggle("active", open);
      if (open) renderBlueprintList();
    });
    blueprintPanel.querySelector("[data-build-blueprint-save]").addEventListener("click", () => {
      saveFactoryBlueprint(state, blueprintPanel.querySelector("[data-build-blueprint-name]").value);
      renderBlueprintList();
    });
    submenuEl.appendChild(blueprintToggle);
    submenuEl.appendChild(blueprintPanel);
  }

  const btnCancelMove = document.getElementById("btn-cancel-move");

  function syncMoveControls() {
    const moving = Boolean(state.movingBuildingId);
    if (btnCancelMove) btnCancelMove.classList.toggle("hidden", !moving);
    const placeButton = document.getElementById("btn-place");
    if (placeButton) placeButton.textContent = moving ? "POTVRDIŤ PRESUN" : "POLOŽIŤ";
  }

  function beginSelectedBuildingMove() {
    const started = startMoveSelectedBuilding(state);
    syncMoveControls();
    return started;
  }

  function cancelBuildingMove() {
    const cancelled = cancelMoveSelectedBuilding(state);
    if (cancelled) syncMoveControls();
    return cancelled;
  }

  function confirmPlacement() {
    if (state.movingBuildingId) {
      const target = state.hoverTile;
      if (target && placeBuildingAt(state, "move", target.x, target.y)) syncMoveControls();
      return;
    }
    if (state.selectedTool === "move" || state._explicitBuildingSelect) {
      if (state.selectedBuildingId) {
        state.selectedBuildingId = null;
        state._explicitBuildingSelect = false;
      }
      return;
    }
    const target = state.hoverTile;
    if (!target) {
      state.statusMessage = "Najprv ťukni na políčko pre náhľad stavby";
      return;
    }
    placeBuildingAt(state, state.selectedTool, target.x, target.y);
  }

  function hitFloatingButton(clientX, clientY) {
    const pt = toCanvasCoords(clientX, clientY);
    let bestId = null;
    let bestDist = Infinity;
    for (const btn of floatingActionButtons) {
      const d = Math.hypot(pt.x - btn.x, pt.y - btn.y);
      if (d <= btn.r + 6 && d < bestDist) {
        bestDist = d;
        bestId = btn.id;
      }
    }
    return bestId;
  }

  const catBtns = Array.from(document.querySelectorAll(".cat-btn"));

  let pointerActionHeld = false;
  let keyActionHeld = false;

  function syncActionHeld() {
    state.input.actionHeld = pointerActionHeld || keyActionHeld;
  }

  function isOverlayModalOpen() {
    const ids = ["main-menu", "colony-guide", "transfer-modal", "management-drawer", "satisfactory-drawer"];
    return ids.some((id) => {
      const el = document.getElementById(id);
      return Boolean(el) && !el.classList.contains("hidden") && el.style.display !== "none";
    });
  }

  function startHeldAction(isKeyboardRepeat = false) {
    if (isKeyboardRepeat) return false;
    if (options.onActionTap?.()) {
      return false;
    }
    const target = getPlayerInteractionTarget(state);
    // Krátky dotyk pridá čas ťažby; podržanie tlačidla pokračuje plynulo ďalej.
    // Čiastočný postup sa nestratí pri pustení tlačidla, pokiaľ hráč ostáva pri ložisku.
    triggerPlayerAction(state, target?.kind === "deposit" ? 1 : 0.25);
    return true;
  }

  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") {
      document.body.classList.remove("mouse-mode");
    } else if (e.pointerType === "mouse") {
      document.body.classList.add("mouse-mode");
    }
  }, true);

  window.addEventListener("keydown", (e) => {
    const activeTag = document.activeElement?.tagName?.toLowerCase();
    if (activeTag === "input" || activeTag === "textarea") return;

    if (e.key === "Escape") {
      e.preventDefault();
      if (cancelBuildingMove()) return;
      handleBack();
      return;
    }

    const k = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
      document.body.classList.add("mouse-mode");
    }

    if (k === "1") {
      e.preventDefault();
      setBuildMode(!buildMode);
      return;
    }
    if (buildMode && ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "e", " "].includes(k)) {
      e.preventDefault();
      return;
    }
    state.input.keys.add(k);
    if (k === "m") {
      document.getElementById("btn-management")?.click();
    } else if (buildMode && (k === "2" || k === "3" || k === "4")) {
      catBtns[Number(k) - 1]?.click();
    } else if (k === "+" || k === "=") {
      state.zoom = Math.min(1.8, +(state.zoom + 0.15).toFixed(2));
    } else if (k === "-" || k === "_") {
      state.zoom = Math.max(0.6, +(state.zoom - 0.15).toFixed(2));
    } else if (k === "e" || e.code === "KeyE" || k === " " || e.code === "Space") {
      if (k === " " || e.code === "Space") e.preventDefault();
      if (isOverlayModalOpen()) return;
      if (!e.repeat) {
        keyActionHeld = startHeldAction(false);
        syncActionHeld();
      }
    }
    if (!buildMode && k === "r") return;
    if (buildMode && k === "r") rotateBuildDirection(state);
    if (buildMode && k === "enter") confirmPlacement();
  });

  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    state.input.keys.delete(k);
    if (k === "e" || e.code === "KeyE" || k === " " || e.code === "Space") {
      keyActionHeld = false;
      syncActionHeld();
    }
  });

  window.addEventListener("blur", () => {
    state.input.keys.clear();
    pointerActionHeld = false;
    keyActionHeld = false;
    syncActionHeld();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      state.input.keys.clear();
      pointerActionHeld = false;
      keyActionHeld = false;
      syncActionHeld();
    }
  });

  const btnRotate = document.getElementById("btn-rotate");
  if (btnRotate) {
    btnRotate.addEventListener("click", () => {
      if (!buildMode) return;
      rotateBuildDirection(state);
    });
  }

  const btnPlace = document.getElementById("btn-place");
  if (btnPlace) {
    btnPlace.addEventListener("click", () => {
      if (!buildMode) return;
      confirmPlacement();
    });
  }

  if (btnCancelMove) {
    btnCancelMove.addEventListener("click", () => {
      if (!buildMode) return;
      cancelBuildingMove();
    });
  }

  const joyZone = document.getElementById("joystick-zone");
  const joyStick = document.getElementById("joystick-stick");
  let joyActive = false;
  let joyId = null;
  const maxDist = 34;

  joyZone.addEventListener("pointerdown", (e) => {
    if (buildMode) return;
    joyActive = true;
    joyId = e.pointerId;
    joyZone.setPointerCapture(e.pointerId);
    moveJoy(e);
  });

  joyZone.addEventListener("pointermove", (e) => {
    if (!buildMode && joyActive && e.pointerId === joyId) moveJoy(e);
  });

  function stopJoy(e) {
    if (e && e.pointerId !== joyId) return;
    joyActive = false;
    joyId = null;
    state.input.joyX = 0;
    state.input.joyY = 0;
    joyStick.style.transform = "translate(0px, 0px)";
  }

  joyZone.addEventListener("pointerup", stopJoy);
  joyZone.addEventListener("pointercancel", stopJoy);

  function moveJoy(e) {
    const rect = joyZone.getBoundingClientRect();
    let dx = e.clientX - (rect.left + rect.width / 2);
    let dy = e.clientY - (rect.top + rect.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > maxDist) {
      dx = (dx / d) * maxDist;
      dy = (dy / d) * maxDist;
    }
    joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
    state.input.joyX = dx / maxDist;
    state.input.joyY = dy / maxDist;
  }

  const btnAction = document.getElementById("btn-action");
  btnAction.addEventListener("pointerdown", () => {
    if (buildMode) return;
    pointerActionHeld = startHeldAction(false);
    syncActionHeld();
  });
  const stopPointerAction = () => {
    if (!pointerActionHeld) return;
    pointerActionHeld = false;
    syncActionHeld();
  };
  window.addEventListener("pointerup", stopPointerAction);
  window.addEventListener("pointercancel", stopPointerAction);

  document.querySelectorAll(".cat-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!buildMode) return;
      const nextCat = btn.dataset.cat;
      const items = SUBMENU_ITEMS[nextCat] || [];
      const firstTool = items[0]?.tool;
      if (firstTool && !isBuildingUnlocked(state, firstTool)) {
        state.statusMessage = state.furnaceSite?.completed
          ? "Zamknuté: dokonči výskum Základná automatizácia (HUB alebo Manažment)"
          : "Kapitola 0: najprv ručne oprav Pec a dokonči Základnú automatizáciu!";
        return;
      }
      document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = nextCat;
      state.movingBuildingId = null;
      syncMoveControls();
      state._explicitBuildingSelect = false;
      state.selectedTool = firstTool || "move";
      renderSubmenu(nextCat);
      ensurePreviewTile();
    });
  });

  let isCanvasDragging = false;
  let lastDragTileKey = "";
  let primaryDragPointerId = null;
  let downHitButtonId = null;
  let downClientX = 0;
  let downClientY = 0;
  let downTilePos = null;
  let hadMoved = false;
  let hadMultiTouch = false;
  let actedInMove = false;
  let dragMoveCandidate = null;
  let dragMoveOffset = null;
  const activeCanvasPointers = new Map();
  let lastPinchDist = null;

  function resetPointerState() {
    isCanvasDragging = false;
    primaryDragPointerId = null;
    lastDragTileKey = "";
    downHitButtonId = null;
    downTilePos = null;
    hadMoved = false;
    actedInMove = false;
    dragMoveCandidate = null;
    dragMoveOffset = null;
  }

  canvas.addEventListener("pointerdown", (e) => {
    activeCanvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    if (activeCanvasPointers.size >= 2) {
      hadMultiTouch = true;
      const pts = Array.from(activeCanvasPointers.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      resetPointerState();
      return;
    }

    primaryDragPointerId = e.pointerId;
    isCanvasDragging = true;
    lastDragTileKey = "";
    hadMoved = false;
    hadMultiTouch = false;
    actedInMove = false;
    downClientX = e.clientX;
    downClientY = e.clientY;
    downHitButtonId = hitFloatingButton(e.clientX, e.clientY);
    downTilePos = screenToTile(e.clientX, e.clientY);

    dragMoveCandidate = buildMode && state.buildMode && !downHitButtonId && state.selectedTool === "move"
      ? findPlacedBuildingAt(e.clientX, e.clientY, downTilePos)
      : null;
    if (buildMode && state.movingBuildingId) {
      const moving = state.placedBuildings.find((b) => b.id === state.movingBuildingId);
      dragMoveOffset = moving ? {
        x: downTilePos.x - Number(moving.x),
        y: downTilePos.y - Number(moving.y)
      } : null;
    }
    if (!downHitButtonId) {
      state.hoverTile = downTilePos;
    }
  });

  // A cancelled gesture must never activate a floating build action.
  window.addEventListener("pointercancel", (e) => {
    activeCanvasPointers.delete(e.pointerId);
    if (e.pointerId === primaryDragPointerId) resetPointerState();
    if (activeCanvasPointers.size === 0) {
      hadMultiTouch = false;
      lastPinchDist = null;
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") {
      document.body.classList.add("mouse-mode");
    }
    if (activeCanvasPointers.has(e.pointerId)) {
      activeCanvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (buildMode && activeCanvasPointers.size === 1 && isCanvasDragging && e.pointerId === primaryDragPointerId && !downHitButtonId && !(dragMoveCandidate && state.selectedTool === "move")) {
      if (state.movingBuildingId && dragMoveOffset) {
        const tilePos = screenToTile(e.clientX, e.clientY);
        if (Math.hypot(e.clientX - downClientX, e.clientY - downClientY) > 3) hadMoved = true;
        state.hoverTile = { x: tilePos.x - dragMoveOffset.x, y: tilePos.y - dragMoveOffset.y };
        return;
      }
      const dx = e.clientX - downClientX, dy = e.clientY - downClientY;
      if (Math.hypot(dx, dy) > 3) hadMoved = true;
      if (hadMoved) {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        const tile = getTileSize(state, pt.vw, pt.vh);
        state.camera.x -= dx / tile; state.camera.y -= dy / tile;
        downClientX = e.clientX; downClientY = e.clientY;
      }
      state.hoverTile = screenToTile(e.clientX, e.clientY);
      return;
    }
    if (activeCanvasPointers.size === 2) {
      hadMultiTouch = true;
      const pts = Array.from(activeCanvasPointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist && lastPinchDist > 10) {
        const delta = (dist - lastPinchDist) * 0.0045;
        if (Math.abs(delta) > 0.005) {
          state.zoom = Math.max(0.6, Math.min(1.8, +(state.zoom + delta).toFixed(2)));
          lastPinchDist = dist;
        }
      } else {
        lastPinchDist = dist;
      }
      return;
    }

    const tilePos = screenToTile(e.clientX, e.clientY);
    state.hoverTile = tilePos;

    if (isCanvasDragging && e.pointerId === primaryDragPointerId) {
      if (Math.hypot(e.clientX - downClientX, e.clientY - downClientY) > 12) {
        hadMoved = true;
      }
      if (buildMode && state.buildMode && hadMoved && !hadMultiTouch && !downHitButtonId && dragMoveCandidate && !state.movingBuildingId) {
        state.selectedBuildingId = dragMoveCandidate.id;
        state._explicitBuildingSelect = true;
        beginSelectedBuildingMove();
        dragMoveOffset = {
          x: downTilePos.x - Number(dragMoveCandidate.x),
          y: downTilePos.y - Number(dragMoveCandidate.y)
        };
        actedInMove = true;
      }
      if (state.movingBuildingId && dragMoveOffset && hadMoved && !hadMultiTouch) {
        state.hoverTile = { x: tilePos.x - dragMoveOffset.x, y: tilePos.y - dragMoveOffset.y };
      }
      if (
        buildMode &&
        state.buildMode &&
        hadMoved &&
        !hadMultiTouch &&
        !downHitButtonId &&
        !state.movingBuildingId &&
        (state.selectedTool === "belt" || state.selectedTool === "demolish")
      ) {
        if (!actedInMove && downTilePos) {
          const startKey = `${downTilePos.x}:${downTilePos.y}`;
          lastDragTileKey = startKey;
          actedInMove = true;
          placeBuildingAt(state, state.selectedTool, downTilePos.x, downTilePos.y);
        }
        const tKey = `${tilePos.x}:${tilePos.y}`;
        if (tKey !== lastDragTileKey) {
          lastDragTileKey = tKey;
          actedInMove = true;
          placeBuildingAt(state, state.selectedTool, tilePos.x, tilePos.y);
        }
      }
    }
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.12 : -0.12;
    state.zoom = Math.max(0.6, Math.min(1.8, +(state.zoom + step).toFixed(2)));
  }, { passive: false });

  window.addEventListener("pointerup", (e) => {
    activeCanvasPointers.delete(e.pointerId);
    if (activeCanvasPointers.size < 2) {
      lastPinchDist = null;
    }
    if (e.pointerId !== primaryDragPointerId) {
      if (activeCanvasPointers.size === 0) hadMultiTouch = false;
      return;
    }

    const hitOnDown = downHitButtonId;
    const savedDownTile = downTilePos;
    const movedDist = Math.hypot(e.clientX - downClientX, e.clientY - downClientY);
    const wasMultiTouch = hadMultiTouch;
    const wasActedInMove = actedInMove;
    const wasMoved = hadMoved || movedDist > 14;
    const savedDragOffset = dragMoveOffset ? { ...dragMoveOffset } : null;

    resetPointerState();
    if (activeCanvasPointers.size === 0) hadMultiTouch = false;

    if (wasMultiTouch) return;

    if (buildMode) {
      if (hitOnDown) {
        // Použi tlačidlo zachytené pri pointerdown. Renderer obnovuje
        // floatingActionButtons každý frame, preto druhý hit-test pri
        // pointerup môže minúť už zmenené/prekreslené súradnice.
        if (movedDist <= 14) {
          if (hitOnDown === "rotate") rotateBuildDirection(state, true);
          else if (hitOnDown === "confirm") confirmPlacement();
          else if (hitOnDown === "move_b") beginSelectedBuildingMove();
          else if (hitOnDown === "sell_b") sellSelectedBuilding(state);
        }
        return;
      }
      if (state.movingBuildingId && wasMoved && savedDragOffset) {
        const target = state.hoverTile || screenToTile(e.clientX, e.clientY);
        if (placeBuildingAt(state, "move", target.x, target.y)) syncMoveControls();
        return;
      }
      if (wasMoved) return;
      const tilePos = savedDownTile || screenToTile(e.clientX, e.clientY);
      state.hoverTile = tilePos;
      if (state.movingBuildingId) {
        if (placeBuildingAt(state, "move", tilePos.x, tilePos.y)) syncMoveControls();
        return;
      }
      const clicked = findPlacedBuildingAt(e.clientX, e.clientY, tilePos);
      if (clicked) {
        state.selectedBuildingId = clicked.id;
        state._explicitBuildingSelect = true;
        state.statusMessage = "Vybrané: " + (BUILDINGS[clicked.type]?.name || clicked.type) + ". Použi ovládanie presunu alebo otočenia.";
      } else if (state.selectedTool === "demolish") {
        placeBuildingAt(state, "demolish", tilePos.x, tilePos.y);
      } else if (state.selectedTool !== "move") {
        placeBuildingAt(state, state.selectedTool, tilePos.x, tilePos.y);
      }
      return;
    }
    // Plávajúce stavebné akcie sú neplatné mimo Build Mode.
    // Nevykonávame ich ani pri zastaranom pointer hit-teste.
    if (hitOnDown) return;

    const tilePos = movedDist <= 8 && savedDownTile ? savedDownTile : screenToTile(e.clientX, e.clientY);
    state.hoverTile = tilePos;

    if (state.movingBuildingId) {
      const dropX = savedDragOffset ? tilePos.x - savedDragOffset.x : tilePos.x;
      const dropY = savedDragOffset ? tilePos.y - savedDragOffset.y : tilePos.y;
      if (placeBuildingAt(state, "move", dropX, dropY)) syncMoveControls();
      return;
    }

    if (state.selectedTool === "move") {
      if (wasMoved) return;
      const clickPoint = toCanvasCoords(e.clientX, e.clientY);
      const clickTileSize = getTileSize(state, clickPoint.vw, clickPoint.vh);
      const clickOriginX = clickPoint.vw / 2 - state.camera.x * clickTileSize;
      const clickOriginY = clickPoint.vh / 2 - state.camera.y * clickTileSize;
      const worldPoint = {
        x: (clickPoint.x - clickOriginX) / clickTileSize,
        y: (clickPoint.y - clickOriginY) / clickTileSize
      };
      // Check newest/topmost buildings first. Sprite buildings use their visible
      // silhouette (including the ground platform), not the old rectangular tile footprint.
      const clickedBuilding = [...state.placedBuildings].reverse().find((b) => {
        const spriteHit = isPointInBuildingSpriteHitbox(
          b.type, worldPoint.x, worldPoint.y, Number(b.x), Number(b.y)
        );
        if (spriteHit !== null) return spriteHit;
        return tilePos.x >= Number(b.x) &&
          tilePos.x < Number(b.x) + Math.max(1, Number(b.w) || 1) &&
          tilePos.y >= Number(b.y) &&
          tilePos.y < Number(b.y) + Math.max(1, Number(b.h) || 1);
      });
      if (clickedBuilding) {
        state.selectedBuildingId = clickedBuilding.id;
        state._explicitBuildingSelect = true;
        // A direct tap opens the selected machine's operational details.
        // The player no longer has to find the machine through Management first.
        if (options.onBuildingSelect?.(clickedBuilding)) return;
        const distB = distToRect(
          state.player.x, state.player.y, clickedBuilding.x, clickedBuilding.y,
          clickedBuilding.w || 1, clickedBuilding.h || 1
        );
        if (distB > 3.2) setPlayerMoveTargetNearRect(state, clickedBuilding);
        else if (clickedBuilding.type === "storage" || clickedBuilding.type === "assembler") {
          options.onActionTap?.({ kind: clickedBuilding.type, building: clickedBuilding });
        }
        return;
      }
      state.selectedBuildingId = null;
      state._explicitBuildingSelect = false;

      const hitRect = (r) => r && tilePos.x >= r.x && tilePos.x < r.x + r.w && tilePos.y >= r.y && tilePos.y < r.y + r.h;
      let clickedWorld = null;
      if (hitRect(state.hub)) {
        clickedWorld = { rect: state.hub, label: "HUB-u", target: { kind: "hub", hub: state.hub } };
      } else if (hitRect(state.furnaceSite)) {
        clickedWorld = {
          rect: state.furnaceSite,
          label: "Peci",
          target: { kind: state.furnaceSite.completed ? "furnace" : "furnaceSite", furnace: state.furnaceSite }
        };
      } else if (hitRect(state.marketPost)) {
        clickedWorld = { rect: state.marketPost, label: "Výkupni surovín", target: { kind: "market", market: state.marketPost } };
      } else if (hitRect(state.expeditionPad)) {
        clickedWorld = { rect: state.expeditionPad, label: "Expedičnému centru", target: { kind: "expedition", expedition: state.expeditionPad } };
      } else if (state.launchPad && !state.launchPad.completed && hitRect(state.launchPad)) {
        clickedWorld = { rect: state.launchPad, label: "Štartovaciemu modulu", target: { kind: "launchPad", launchPad: state.launchPad } };
      }

      if (clickedWorld) {
        const dist = distToRect(
          state.player.x,
          state.player.y,
          clickedWorld.rect.x,
          clickedWorld.rect.y,
          clickedWorld.rect.w,
          clickedWorld.rect.h
        );
        // Completed world facilities expose their information/action panel immediately;
        // only the unfinished furnace worksite still requires physical proximity.
        if (clickedWorld.target.kind !== "furnaceSite" && options.onActionTap?.(clickedWorld.target)) {
          return;
        }
        if (dist <= 3.2) {
          triggerPlayerAction(state, 0.25);
        } else {
          setPlayerMoveTargetNearRect(state, clickedWorld.rect);
        }
        return;
      }

      const zonePad = (state.zones || []).find(
        (z) => !z.unlocked && z.padX !== null && z.padY !== null && tilePos.x === z.padX && tilePos.y === z.padY
      );
      if (zonePad) {
        const distPad = Math.hypot(state.player.x - (zonePad.padX + 0.5), state.player.y - (zonePad.padY + 0.5));
        if (distPad <= 1.6) triggerPlayerAction(state, 0.25);
        else setPlayerMoveTarget(state, zonePad.padX, zonePad.padY);
        return;
      }

      // Ťuknutie na voľnú dlaždicu v režime pohybu zadá cieľ postave.
      setPlayerMoveTarget(state, tilePos.x, tilePos.y);
      return;
    }

    if (state.selectedTool === "demolish") {
      if (!wasActedInMove && !wasMoved) {
        placeBuildingAt(state, "demolish", tilePos.x, tilePos.y);
      }
      return;
    }

    if (state.selectedTool === "belt") {
      if (wasActedInMove) return;
      const existingBelt = state.placedBuildings.find((b) => b.x === tilePos.x && b.y === tilePos.y);
      if (existingBelt) {
        state.selectedBuildingId = existingBelt.id;
        state._explicitBuildingSelect = true;
      } else {
        placeBuildingAt(state, "belt", tilePos.x, tilePos.y);
      }
      return;
    }

    if (wasMoved) return;

    const existingBuilding = state.placedBuildings.find((b) => b.x === tilePos.x && b.y === tilePos.y);
    if (existingBuilding) {
      state.selectedBuildingId = existingBuilding.id;
      state._explicitBuildingSelect = true;
      return;
    }

    placeBuildingAt(state, state.selectedTool, tilePos.x, tilePos.y);
  });

  window.addEventListener("pointerup", (e) => {
    activeCanvasPointers.delete(e.pointerId);
    if (activeCanvasPointers.size < 2) lastPinchDist = null;
    if (e.pointerId === primaryDragPointerId) {
      resetPointerState();
    }
    if (activeCanvasPointers.size === 0) hadMultiTouch = false;
  });

  canvas.addEventListener("pointercancel", (e) => {
    activeCanvasPointers.delete(e.pointerId);
    if (activeCanvasPointers.size < 2) lastPinchDist = null;
    if (e.pointerId === primaryDragPointerId) {
      resetPointerState();
    }
    if (activeCanvasPointers.size === 0) hadMultiTouch = false;
  });

  function setupHorizontalBarScroll(el) {
    if (!el) return;
    let down = false;
    let dragged = false;
    let startX = 0;
    let startLeft = 0;

    el.addEventListener("wheel", (e) => {
      if (el.scrollWidth <= el.clientWidth) return;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (delta !== 0) {
        e.preventDefault();
        el.scrollLeft += delta;
      }
    }, { passive: false });

    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return;
      down = true;
      dragged = false;
      startX = e.clientX;
      startLeft = el.scrollLeft;
    });

    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) {
        dragged = true;
        el.scrollLeft = startLeft - dx;
      }
    });

    const stop = () => {
      down = false;
    };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);

    el.addEventListener("click", (e) => {
      if (dragged) {
        dragged = false;
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  function setupVerticalPanelDragScroll(panelEl, innerScrollSelector) {
    if (!panelEl) return;
    let down = false;
    let dragged = false;
    let startY = 0;
    let startTop = 0;
    let activeScroller = null;

    panelEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      const inner = innerScrollSelector ? panelEl.querySelector(innerScrollSelector) : null;
      if (inner && inner.scrollHeight > inner.clientHeight + 2) {
        activeScroller = inner;
      } else if (panelEl.scrollHeight > panelEl.clientHeight + 2) {
        activeScroller = panelEl;
      } else {
        activeScroller = null;
        return;
      }

      down = true;
      dragged = false;
      startY = e.clientY;
      startTop = activeScroller.scrollTop;
    });

    window.addEventListener("pointermove", (e) => {
      if (!down || !activeScroller) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 6) {
        dragged = true;
        activeScroller.scrollTop = startTop - dy;
      }
    });

    const stop = () => {
      down = false;
      activeScroller = null;
    };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);

    panelEl.addEventListener("click", (e) => {
      if (dragged) {
        dragged = false;
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  setupHorizontalBarScroll(document.getElementById("build-submenu"));
  setupHorizontalBarScroll(document.getElementById("hud-bottom"));
  setupVerticalPanelDragScroll(document.getElementById("management-drawer"), "#mgmt-scroll-body");
  setupVerticalPanelDragScroll(document.getElementById("satisfactory-drawer"), "#inv-scroll-body");
  setupVerticalPanelDragScroll(document.getElementById("transfer-modal"), "#transfer-scroll-body");
  // The main menu uses native overflow scrolling. Do not attach the generic
  // drag-to-scroll click-cancelling handler here: it can swallow button clicks
  // when a pointer moves slightly between pointerdown and click.

  document.getElementById("btn-zoom-in").addEventListener("click", () => {
    state.zoom = Math.min(1.8, +(state.zoom + 0.15).toFixed(2));
  });

  document.getElementById("btn-zoom-out").addEventListener("click", () => {
    state.zoom = Math.max(0.6, +(state.zoom - 0.15).toFixed(2));
  });
}
