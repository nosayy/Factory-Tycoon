import { getTutorialPrompt } from "../Core/simulation.js";

// Hláška sa ukáže na 4 sekundy, potom sa vráti úloha tutoriálu.
let shownMessage = "";
let shownAt = 0;

export function updateHud(state) {
  document.getElementById("hud-planet").textContent = state.planetName;
  document.getElementById("hud-credits").textContent = state.credits;
  document.getElementById("hud-inv").textContent = `${state.player.carryCount} / ${state.player.carryMax}`;
  document.getElementById("hud-hub-ore").textContent = state.hub.storage.iron_ore || 0;
  document.getElementById("hud-hub-ingot").textContent = state.hub.storage.iron_ingot || 0;
  document.getElementById("hud-power").textContent = `${state.powerUsed} / ${state.powerGenerated} MW`;

  const prompt = getTutorialPrompt(state);
  document.getElementById("tutorial-step").textContent = prompt.step;
  if (state.statusMessage !== shownMessage) {
    shownMessage = state.statusMessage;
    shownAt = Date.now();
  } else if (shownMessage && Date.now() - shownAt > 4000) {
    state.statusMessage = "";
    shownMessage = "";
  }
  document.getElementById("tutorial-text").textContent = state.statusMessage || prompt.text;
}
