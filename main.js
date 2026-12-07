import { createInitialState, loadGame, saveGame, clearSave } from "./Core/state.js";
import { updateSimulation, getTutorialPrompt } from "./Core/simulation.js";
import { renderGame } from "./Render/renderer.js";
import { setupControls } from "./Ui/controls.js";
import { setupMainMenu } from "./Ui/menu.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;

let state = loadGame() || createInitialState();
let fatalError = "";

window.addEventListener("error", (e) => {
  fatalError = e.message || "Chyba skriptu";
  state.statusMessage = `CHYBA: ${fatalError}`;
});

window.addEventListener("unhandledrejection", (e) => {
  fatalError = String(e.reason || "Neznáma chyba");
  state.statusMessage = `CHYBA: ${fatalError}`;
});

function resetGame() {
  clearSave();
  const fresh = createInitialState();
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  state.statusMessage = "Spustená nová hra na Aethel-4";
}

function resizeCanvas() {
  if (!canvas || !ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  canvas.width = Math.floor(vw * dpr);
  canvas.height = Math.floor(vh * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

let menuApi = null;

try {
  menuApi = setupMainMenu(state, resetGame);
} catch (err) {
  fatalError = `Menu: ${err?.message || err}`;
}

try {
  if (canvas) {
    setupControls(canvas, state);
  }
} catch (err) {
  fatalError = `Controls: ${err?.message || err}`;
}

const elPlanet = document.getElementById("hud-planet");
const elCredits = document.getElementById("hud-credits");
const elInv = document.getElementById("hud-inv");
const elHubOre = document.getElementById("hud-hub-ore");
const elHubIngot = document.getElementById("hud-hub-ingot");
const elPower = document.getElementById("hud-power");
const elTutStep = document.getElementById("tutorial-step");
const elTutText = document.getElementById("tutorial-text");

function updateHud() {
  if (elPlanet) elPlanet.textContent = state.planetName || "AETHEL-4";
  if (elCredits) elCredits.textContent = String(state.credits ?? 0);
  if (elInv) elInv.textContent = `${state.player?.carryCount || 0} / ${state.player?.carryMax || 10}`;

  const st = state.hub?.storage || {};
  const oreSum = (st.iron_ore || 0) + (st.copper_ore || 0);
  const ingotSum = (st.iron_ingot || 0) + (st.copper_ingot || 0);
  if (elHubOre) elHubOre.textContent = String(oreSum);
  if (elHubIngot) elHubIngot.textContent = String(ingotSum);
  if (elPower) elPower.textContent = `${state.powerUsed || 0} / ${state.powerGenerated || 0} MW`;

  const tut = getTutorialPrompt(state);
  if (elTutStep) elTutStep.textContent = fatalError ? "CHYBA KÓDU" : tut.step;
  if (elTutText) {
    if (fatalError) {
      elTutText.textContent = fatalError;
    } else {
      elTutText.textContent = state.statusMessage
        ? `${tut.text} — ${state.statusMessage}`
        : tut.text;
    }
  }
}

let lastTime = performance.now();
let saveTimer = 0;
let menuSyncTimer = 0;

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  try {
    updateSimulation(state, dt);
    if (ctx) {
      renderGame(ctx, state, window.innerWidth, window.innerHeight);
    }
    updateHud();
  } catch (err) {
    fatalError = `Loop: ${err?.message || err}`;
    updateHud();
  }

  saveTimer += dt;
  if (saveTimer >= 3) {
    saveTimer = 0;
    saveGame(state);
  }

  menuSyncTimer += dt;
  if (menuSyncTimer >= 0.5) {
    menuSyncTimer = 0;
    const menuEl = document.getElementById("main-menu");
    if (menuEl && !menuEl.classList.contains("hidden") && menuApi?.refreshMenuUi) {
      menuApi.refreshMenuUi();
    }
  }

  requestAnimationFrame(loop);
}

updateHud();
requestAnimationFrame(loop);
