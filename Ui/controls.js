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

  function screenToTile(clientX, clientY) {
    const tile = BASE_TILE * state.zoom;
    const ox = window.innerWidth / 2 - state.camera.x * tile;
    const oy = window.innerHeight / 2 - state.camera.y * tile;
    return {
      x: Math.floor((clientX - ox) / tile),
      y: Math.floor((clientY - oy) / tile)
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
    if (state.selectedTool === "move") return;
    const target = state.hoverTile;
    if (!target) {
      state.statusMessage = "Najprv ťukni na políčko pre náhľad stavby";
      return;
    }
    placeBuildingAt(state, state.selectedTool, target.x, target.y);
  }

  function hitFloatingButton(clientX, clientY) {
    for (const btn of floatingActionButtons) {
      if (Math.hypot(clientX - btn.x, clientY - btn.y) <= btn.r) {
        return btn.id;
      }
    }
    return null;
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

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") {
      document.body.classList.add("mouse-mode");
      if (state.selectedTool === "move" && !state.movingBuildingId) return;
      state.hoverTile = screenToTile(e.clientX, e.clientY);
    }
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.12 : -0.12;
    state.zoom = Math.max(0.6, Math.min(1.8, +(state.zoom + step).toFixed(2)));
  }, { passive: false });

  canvas.addEventListener("pointerup", (e) => {
    const hitId = hitFloatingButton(e.clientX, e.clientY);
    if (hitId) {
      if (hitId === "rotate") rotateBuildDirection(state, true);
      else if (hitId === "confirm") confirmPlacement();
      else if (hitId === "move_b") startMoveSelectedBuilding(state);
      else if (hitId === "sell_b") sellSelectedBuilding(state);
      return;
    }

    const tilePos = screenToTile(e.clientX, e.clientY);

    if (state.movingBuildingId) {
      const prev = state.hoverTile;
      if (prev && prev.x === tilePos.x && prev.y === tilePos.y) {
        placeBuildingAt(state, "move", tilePos.x, tilePos.y);
      } else {
        state.hoverTile = tilePos;
      }
      return;
    }

    if (state.selectedTool === "move") {
      const clickedBuilding = state.placedBuildings.find((b) => b.x === tilePos.x && b.y === tilePos.y);
      state.selectedBuildingId = clickedBuilding ? clickedBuilding.id : null;
      return;
    }

    const prev = state.hoverTile;
    if (prev && prev.x === tilePos.x && prev.y === tilePos.y) {
      placeBuildingAt(state, state.selectedTool, tilePos.x, tilePos.y);
    } else {
      state.hoverTile = tilePos;
      state.statusMessage = "Náhľad nastavený — použi ✓ alebo ťukni znova";
    }
  });

  document.getElementById("btn-zoom-in").addEventListener("click", () => {
    state.zoom = Math.min(1.8, +(state.zoom + 0.15).toFixed(2));
  });

  document.getElementById("btn-zoom-out").addEventListener("click", () => {
    state.zoom = Math.max(0.6, +(state.zoom - 0.15).toFixed(2));
  });
}
