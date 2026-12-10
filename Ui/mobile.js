// Správanie na telefóne: uloženie pri minimalizovaní a tlačidlo Späť.
import { saveGame } from "../Core/state.js";

function isOpen(id) {
  const el = document.getElementById(id);
  return Boolean(el) && !el.classList.contains("hidden") && el.style.display !== "none";
}

// Zavrie najvrchnejší panel. Ak nič nie je otvorené, ukáže hlavné menu.
// Neskôr sa táto funkcia napojí na tlačidlo Späť v Android aplikácii.
export function handleBack() {
  const panels = [
    ["main-menu", "btn-menu-toggle"],
    ["transfer-modal", "btn-close-transfer"],
    ["management-drawer", "btn-close-mgmt"],
    ["satisfactory-drawer", "btn-close-inv"]
  ];
  for (const [panelId, closeId] of panels) {
    if (isOpen(panelId)) {
      document.getElementById(closeId)?.click();
      return;
    }
  }
  if (isOpen("build-submenu")) {
    // Prvá kategória je POHYB, tá zavrie ponuku stavieb.
    document.querySelector("#hud-bottom .cat-btn")?.click();
    return;
  }
  document.getElementById("btn-menu-toggle")?.click();
}

export function setupMobile(state, getSaveSlot = () => 1) {
  const save = () => {
    if (!window.coopManager || window.coopManager.role !== "client") {
      saveGame(state, typeof getSaveSlot === "function" ? getSaveSlot() : 1);
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") save();
  });
  window.addEventListener("pagehide", save);

  // Záznam v histórii pridáme až po dotyku, inak ho prehliadač môže ignorovať.
  const arm = () => {
    if (!history.state?.game) history.pushState({ game: true }, "");
  };
  window.addEventListener("pointerup", arm, true);
  window.addEventListener("popstate", () => {
    handleBack();
    arm();
  });
}
