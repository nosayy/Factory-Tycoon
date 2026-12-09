import { BASE_TILE } from "../Core/state.js";
import {
  placeBuildingAt,
  triggerPlayerAction,
  rotateBuildDirection,
  startMoveSelectedBuilding,
  sellSelectedBuilding
} from "../Core/simulation.js";
import { floatingActionButtons } from "../Render/renderer.js";
import { handleBack } from "./mobile.js";

const SUBMENU_ITEMS = {
  buildings: [
    { tool: "miner", label: "VRTÁK (120 CR)" },
    { tool: "generator", label: "GENERÁTOR (150 CR)" },
    { tool: "smelter", label: "TAVNÁ PEC (180 CR)" },
    { tool: "assembler", label: "LIS (240 CR)" }
  ],
  logistics: [
    { tool: "belt", label: "PÁS (15 CR)" },
    { tool: "splitter", label: "ROZDEĽOVAČ (45 CR)" },
    { tool: "merger", label: "ZLUČOVAČ (45 CR)" },
    { tool: "storage", label: "SKLAD (90 CR)" }
  ]
};

export function setupControls(canvas, state, options = {}) {
  const submenuEl = document.getElementById("build-submenu");
  let activeCategory = "move";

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
    const tile = BASE_TILE * state.zoom;
    const ox = pt.vw / 2 - state.camera.x * tile;
    const oy = pt.vh / 2 - state.camera.y * tile;
    return {
      x: Math.floor((pt.x - ox) / tile),
      y: Math.floor((pt.y - oy) / tile)
    };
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
        submenuEl.querySelectorAll(".build-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.selectedTool = item.tool;
        state.movingBuildingId = null;
        state._explicitBuildingSelect = false;
        ensurePreviewTile();
      });
      submenuEl.appendChild(btn);

      if (idx === 0 && !items.some((i) => i.tool === state.selectedTool)) {
        btn.classList.add("active");
        state.selectedTool = item.tool;
      }
    });
  }

  function confirmPlacement() {
    if (state.movingBuildingId) {
      const target = state.hoverTile;
      if (target) {
        placeBuildingAt(state, "move", target.x, target.y);
      }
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
      handleBack();
      return;
    }

    const k = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
      document.body.classList.add("mouse-mode");
    }

    state.input.keys.add(k);
    if (k === "m") {
      document.getElementById("btn-management")?.click();
    } else if (k === "1" || k === "2" || k === "3" || k === "4") {
      catBtns[Number(k) - 1]?.click();
    } else if (k === "+" || k === "=") {
      state.zoom = Math.min(1.8, +(state.zoom + 0.15).toFixed(2));
    } else if (k === "-" || k === "_") {
      state.zoom = Math.max(0.6, +(state.zoom - 0.15).toFixed(2));
    } else if (k === "e" || k === " ") {
      if (!e.repeat && options.onActionTap?.()) return;
      triggerPlayerAction(state, 0.15);
    }
    if (k === "r") rotateBuildDirection(state);
    if (k === "enter") confirmPlacement();
  });

  window.addEventListener("keyup", (e) => state.input.keys.delete(e.key.toLowerCase()));

  const btnRotate = document.getElementById("btn-rotate");
  if (btnRotate) {
    btnRotate.addEventListener("click", () => rotateBuildDirection(state));
  }

  const btnPlace = document.getElementById("btn-place");
  if (btnPlace) {
    btnPlace.addEventListener("click", confirmPlacement);
  }

  const joyZone = document.getElementById("joystick-zone");
  const joyStick = document.getElementById("joystick-stick");
  let joyActive = false;
  let joyId = null;
  const maxDist = 34;

  joyZone.addEventListener("pointerdown", (e) => {
    joyActive = true;
    joyId = e.pointerId;
    joyZone.setPointerCapture(e.pointerId);
    moveJoy(e);
  });

  joyZone.addEventListener("pointermove", (e) => {
    if (joyActive && e.pointerId === joyId) moveJoy(e);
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
    if (options.onActionTap?.()) {
      state.input.actionHeld = false;
      return;
    }
    state.input.actionHeld = true;
    triggerPlayerAction(state, 0.25);
  });
  window.addEventListener("pointerup", () => {
    state.input.actionHeld = false;
  });

  document.querySelectorAll(".cat-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = btn.dataset.cat;
      state.movingBuildingId = null;
      state._explicitBuildingSelect = false;

      if (activeCategory === "move") {
        state.selectedTool = "move";
        state.hoverTile = null;
        renderSubmenu("move");
      } else if (activeCategory === "demolish") {
        state.selectedTool = "demolish";
        renderSubmenu("demolish");
        ensurePreviewTile();
      } else if (activeCategory === "buildings") {
        state.selectedTool = "miner";
        renderSubmenu("buildings");
        ensurePreviewTile();
      } else if (activeCategory === "logistics") {
        state.selectedTool = "belt";
        renderSubmenu("logistics");
        ensurePreviewTile();
      }
    });
  });

  let isCanvasDragging = false;
  let lastDragTileKey = "";
  let primaryDragPointerId = null;
  let downHitButtonId = null;
  const activeCanvasPointers = new Map();
  let lastPinchDist = null;

  canvas.addEventListener("pointerdown", (e) => {
    activeCanvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    if (activeCanvasPointers.size === 2) {
      const pts = Array.from(activeCanvasPointers.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      isCanvasDragging = false;
      primaryDragPointerId = null;
      downHitButtonId = null;
      return;
    }

    if (activeCanvasPointers.size > 1) return;

    primaryDragPointerId = e.pointerId;
    isCanvasDragging = true;
    lastDragTileKey = "";
    downHitButtonId = hitFloatingButton(e.clientX, e.clientY);

    if (!downHitButtonId) {
      const tilePos = screenToTile(e.clientX, e.clientY);
      state.hoverTile = tilePos;
      if (state.selectedTool !== "move" && state.selectedTool !== "demolish" && !state.movingBuildingId) {
        const existingBuilding = state.placedBuildings.find((b) => b.x === tilePos.x && b.y === tilePos.y);
        if (existingBuilding) {
          state.selectedBuildingId = existingBuilding.id;
          state._explicitBuildingSelect = true;
          isCanvasDragging = false;
        } else {
          lastDragTileKey = `${tilePos.x}:${tilePos.y}`;
          placeBuildingAt(state, state.selectedTool, tilePos.x, tilePos.y);
        }
      } else if (state.selectedTool === "demolish" && !state.movingBuildingId) {
        lastDragTileKey = `${tilePos.x}:${tilePos.y}`;
        placeBuildingAt(state, "demolish", tilePos.x, tilePos.y);
      }
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") {
      document.body.classList.add("mouse-mode");
    }
    if (activeCanvasPointers.has(e.pointerId)) {
      activeCanvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activeCanvasPointers.size === 2) {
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

    if (
      isCanvasDragging &&
      e.pointerId === primaryDragPointerId &&
      !downHitButtonId &&
      !state.movingBuildingId &&
      (state.selectedTool === "belt" || state.selectedTool === "demolish")
    ) {
      const tKey = `${tilePos.x}:${tilePos.y}`;
      if (tKey !== lastDragTileKey) {
        lastDragTileKey = tKey;
        placeBuildingAt(state, state.selectedTool, tilePos.x, tilePos.y);
      }
    }
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.12 : -0.12;
    state.zoom = Math.max(0.6, Math.min(1.8, +(state.zoom + step).toFixed(2)));
  }, { passive: false });

  canvas.addEventListener("pointerup", (e) => {
    activeCanvasPointers.delete(e.pointerId);
    if (activeCanvasPointers.size < 2) {
      lastPinchDist = null;
    }
    if (e.pointerId !== primaryDragPointerId) return;

    const wasDraggingKey = lastDragTileKey;
    const hitOnDown = downHitButtonId;
    isCanvasDragging = false;
    primaryDragPointerId = null;
    lastDragTileKey = "";
    downHitButtonId = null;

    const hitId = hitFloatingButton(e.clientX, e.clientY) || hitOnDown;
    if (hitId) {
      if (hitId === "rotate") rotateBuildDirection(state, true);
      else if (hitId === "confirm") confirmPlacement();
      else if (hitId === "move_b") startMoveSelectedBuilding(state);
      else if (hitId === "sell_b") sellSelectedBuilding(state);
      return;
    }

    const tilePos = screenToTile(e.clientX, e.clientY);

    if (state.movingBuildingId) {
      placeBuildingAt(state, "move", tilePos.x, tilePos.y);
      return;
    }

    if (state.selectedTool === "move") {
      const clickedBuilding = state.placedBuildings.find((b) => b.x === tilePos.x && b.y === tilePos.y);
      if (clickedBuilding) {
        state.selectedBuildingId = clickedBuilding.id;
        state._explicitBuildingSelect = true;
        return;
      }
      state.selectedBuildingId = null;
      state._explicitBuildingSelect = false;

      const hitRect = (r) => r && tilePos.x >= r.x && tilePos.x < r.x + r.w && tilePos.y >= r.y && tilePos.y < r.y + r.h;
      if (
        hitRect(state.hub) ||
        hitRect(state.furnaceSite) ||
        hitRect(state.expeditionPad) ||
        hitRect(state.launchPad)
      ) {
        if (!options.onActionTap?.()) {
          triggerPlayerAction(state, 0.25);
        }
      }
      return;
    }

    if (state.selectedTool === "demolish") {
      const tKey = `${tilePos.x}:${tilePos.y}`;
      if (tKey !== wasDraggingKey) {
        placeBuildingAt(state, "demolish", tilePos.x, tilePos.y);
      }
      return;
    }
  });

  window.addEventListener("pointerup", (e) => {
    activeCanvasPointers.delete(e.pointerId);
    if (activeCanvasPointers.size < 2) lastPinchDist = null;
    if (e.pointerId === primaryDragPointerId) {
      isCanvasDragging = false;
      primaryDragPointerId = null;
      lastDragTileKey = "";
      downHitButtonId = null;
    }
  });

  canvas.addEventListener("pointercancel", (e) => {
    activeCanvasPointers.delete(e.pointerId);
    if (activeCanvasPointers.size < 2) lastPinchDist = null;
    if (e.pointerId === primaryDragPointerId) {
      isCanvasDragging = false;
      primaryDragPointerId = null;
      lastDragTileKey = "";
      downHitButtonId = null;
    }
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
  setupVerticalPanelDragScroll(document.getElementById("menu-card"), null);

  document.getElementById("btn-zoom-in").addEventListener("click", () => {
    state.zoom = Math.min(1.8, +(state.zoom + 0.15).toFixed(2));
  });

  document.getElementById("btn-zoom-out").addEventListener("click", () => {
    state.zoom = Math.max(0.6, +(state.zoom - 0.15).toFixed(2));
  });
}
