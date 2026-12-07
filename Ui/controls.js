import { BASE_TILE } from "../Core/state.js";
import { placeBuildingAt, triggerPlayerAction, rotateBuildDirection } from "../Core/simulation.js";

export function setupControls(canvas, state, onReset) {
  function screenToTile(clientX, clientY) {
    const tile = BASE_TILE * state.zoom;
    const ox = window.innerWidth / 2 - state.camera.x * tile;
    const oy = window.innerHeight / 2 - state.camera.y * tile;
    return {
      x: Math.floor((clientX - ox) / tile),
      y: Math.floor((clientY - oy) / tile)
    };
  }

  function confirmPlacement() {
    if (state.selectedTool === "move") return;
    const target = state.hoverTile;
    if (!target) {
      state.statusMessage = "Najprv ťukni na políčko pre náhľad stavby";
      return;
    }
    placeBuildingAt(state, state.selectedTool, target.x, target.y);
  }

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    state.input.keys.add(k);
    if (k === "e" || k === " ") triggerPlayerAction(state, 0.15);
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
    state.input.actionHeld = true;
    triggerPlayerAction(state, 0.25);
  });
  window.addEventListener("pointerup", () => {
    state.input.actionHeld = false;
  });

  document.querySelectorAll(".build-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".build-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.selectedTool = btn.dataset.tool;
      if (state.selectedTool === "move") {
        state.hoverTile = null;
      } else if (!state.hoverTile) {
        // Prednastaví náhľad pred hráča, aby hneď videl smer
        const dir = state.buildDir || state.beltDir || { dx: 1, dy: 0 };
        state.hoverTile = {
          x: Math.floor(state.player.x + dir.dx),
          y: Math.floor(state.player.y + dir.dy)
        };
      }
    });
  });

  canvas.addEventListener("pointermove", (e) => {
    if (state.selectedTool === "move") return;
    if (e.pointerType === "mouse") {
      state.hoverTile = screenToTile(e.clientX, e.clientY);
    }
  });

  canvas.addEventListener("pointerup", (e) => {
    if (state.selectedTool === "move") return;
    const tilePos = screenToTile(e.clientX, e.clientY);
    const prev = state.hoverTile;

    // Prvé ťuknutie presunie náhľad na dané políčko, druhé ťuknutie na to isté políčko stavbu položí
    if (prev && prev.x === tilePos.x && prev.y === tilePos.y) {
      placeBuildingAt(state, state.selectedTool, tilePos.x, tilePos.y);
    } else {
      state.hoverTile = tilePos;
      state.statusMessage = "Náhľad nastavený — ťukni znova na políčko alebo stlač POLOŽIŤ";
    }
  });

  document.getElementById("btn-zoom-in").addEventListener("click", () => {
    state.zoom = Math.min(1.8, +(state.zoom + 0.15).toFixed(2));
  });

  document.getElementById("btn-zoom-out").addEventListener("click", () => {
    state.zoom = Math.max(0.6, +(state.zoom - 0.15).toFixed(2));
  });

  document.getElementById("btn-reset-save").addEventListener("click", onReset);
}
