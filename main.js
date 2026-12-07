import { createInitialState, loadGame, saveGame, clearSave } from "./Core/state.js";
import { updateSimulation } from "./Core/simulation.js";
import { renderGame } from "./Render/renderer.js";
import { setupControls } from "./Ui/controls.js";
import { updateHud } from "./Ui/hud.js";
import { CoopManager } from "./Net/coop.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let state = loadGame() || createInitialState();

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

const coop = new CoopManager(
  (type, payload) => {
    if (type === "player_move" && payload) {
      state.remotePlayer.active = true;
      state.remotePlayer.targetX = payload.x;
      state.remotePlayer.targetY = payload.y;
      state.remotePlayer.carryItem = payload.carryItem || null;
      state.remotePlayer.carryCount = payload.carryCount || 0;
    } else if (type === "sync_state" && payload) {
      if (typeof payload.credits === "number") state.credits = payload.credits;
      if (payload.hub) state.hub = payload.hub;
      if (payload.furnaceSite) state.furnaceSite = payload.furnaceSite;
      if (Array.isArray(payload.placedBuildings)) state.placedBuildings = payload.placedBuildings;
      if (Array.isArray(payload.zones)) state.zones = payload.zones;
    }
  },
  (statusText) => {
    state.coopStatus = statusText;
    state.statusMessage = statusText;
  }
);

window.coopManager = coop;

setupControls(canvas, state, () => {
  clearSave();
  state = createInitialState();
  saveGame(state);
});

let saveTimer = 0;
let syncTimer = 0;
let lastTime = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  updateSimulation(state, dt);

  // Plynulé vyhladenie pohybu druhého hráča
  if (state.remotePlayer.active) {
    const smooth = Math.min(1, dt * 12);
    state.remotePlayer.x += (state.remotePlayer.targetX - state.remotePlayer.x) * smooth;
    state.remotePlayer.y += (state.remotePlayer.targetY - state.remotePlayer.y) * smooth;
  }

  coop.sendMove(state.player.x, state.player.y, state.player.carryItem, state.player.carryCount);

  syncTimer += dt;
  if (coop.connected && syncTimer >= 2.5) {
    syncTimer = 0;
    coop.sendEvent("sync_state", {
      credits: state.credits,
      hub: state.hub,
      furnaceSite: state.furnaceSite,
      placedBuildings: state.placedBuildings,
      zones: state.zones
    });
  }

  renderGame(ctx, state, window.innerWidth, window.innerHeight);
  updateHud(state);

  saveTimer += dt;
  if (saveTimer >= 3) {
    saveTimer = 0;
    saveGame(state);
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
