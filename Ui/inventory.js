import { ITEMS, ASSEMBLER_RECIPES, LAUNCH_PHASES } from "../Data/items.js";
import { BUILDINGS } from "../Data/buildings.js";
import { getTotalCarried } from "../Core/state.js";
import { cycleAssemblerRecipe, buyUpgrade } from "../Core/simulation.js";
import { getActiveLaunchRequirement } from "../Core/logistics.js";

function ensurePanelElement() {
  let panel = document.getElementById("satisfactory-drawer");
  if (panel) return panel;

  panel = document.createElement("div");
  panel.id = "satisfactory-drawer";
  panel.className = "hidden";
  panel.style.cssText = [
    "position:fixed",
    "top:68px",
    "left:8px",
    "right:8px",
    "bottom:64px",
    "max-width:460px",
    "margin:0 auto",
    "background:#0f172a",
    "border:1px solid rgba(56,189,248,0.65)",
    "border-radius:11px",
    "padding:10px",
    "z-index:25",
    "overflow-y:auto",
    "display:none",
    "flex-direction:column",
    "gap:9px",
    "touch-action:pan-y"
  ].join(";");
  document.body.appendChild(panel);
  return panel;
}

function setGameplayHudHidden(hidden) {
  const ids = ["joystick-zone", "btn-action", "hud-controls", "tutorial-box", "build-submenu"];
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    if (hidden) {
      el.dataset.prevDisplay = el.style.display || "";
      el.style.display = "none";
    } else {
      el.style.display = el.dataset.prevDisplay || "";
    }
  }
}

export function setupInventoryUi(state) {
  const panel = ensurePanelElement();
  const invHudEl = document.getElementById("hud-inv");

  function closeDrawer() {
    if (!panel) return;
    panel.classList.add("hidden");
    panel.style.display = "none";
    setGameplayHudHidden(false);
  }

  function openDrawer() {
    if (!panel) return;
    panel.classList.remove("hidden");
    panel.style.display = "flex";
    setGameplayHudHidden(true);
    renderDrawer();
  }

  closeDrawer();

  if (invHudEl && invHudEl.parentElement) {
    invHudEl.parentElement.style.pointerEvents = "auto";
    invHudEl.parentElement.style.cursor = "pointer";
    invHudEl.parentElement.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (panel.classList.contains("hidden")) {
        openDrawer();
      } else {
        closeDrawer();
      }
    });
  }

  function renderDrawer() {
    if (!panel || panel.classList.contains("hidden")) return;

    const total = getTotalCarried(state.player);
    const max = state.player.carryMax || 24;
    const inv = state.player.inventory || {};
    const { phase } = getActiveLaunchRequirement(state);

    const itemRows = Object.keys(ITEMS)
      .map((id) => {
        const meta = ITEMS[id];
        const qty = inv[id] || 0;
        const isActive = state.player.activeItem === id;
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;border-radius:7px;background:${isActive ? "rgba(2,132,199,0.32)" : "#1e293b"};border:1px solid ${isActive ? "#7dd3fc" : "rgba(148,163,184,0.22)"};font-size:11px;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="width:10px;height:10px;border-radius:50%;background:${meta.color};display:inline-block;"></span>
              <strong>${meta.name}</strong>
              <span style="color:#94a3b8;">(${meta.sellPrice} CR)</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <span><strong>${qty}</strong></span>
              <button type="button" data-pick-item="${id}" style="padding:3px 7px;border-radius:5px;border:1px solid #7dd3fc;background:#0369a1;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">
                ${isActive ? "AKTÍVNE" : "VYBRAŤ"}
              </button>
            </div>
          </div>
        `;
      })
      .join("");

    const selected = state.selectedBuildingId
      ? state.placedBuildings.find((b) => b.id === state.selectedBuildingId)
      : null;

    let inspectorHtml = `<div style="font-size:11px;color:#94a3b8;">Ťukni na stavbu v režime POHYB pre zobrazenie detailu a receptúry.</div>`;
    if (selected) {
      const bDef = BUILDINGS[selected.type] || {};
      const effPct = Math.round((state.powerEfficiency || 1) * 100);
      let extra = "";
      if (selected.type === "miner") {
        extra = `Zásobník výstupu: ${selected.bufferOut || 0} / ${bDef.bufferMax || 12}`;
      } else if (selected.type === "smelter") {
        const inTxt =
          Object.entries(selected.inputs || {})
            .filter(([, v]) => v > 0)
            .map(([k, v]) => `${ITEMS[k]?.name || k}: ${v}`)
            .join(", ") || "prázdny";
        const outTxt =
          Object.entries(selected.outputs || {})
            .filter(([, v]) => v > 0)
            .map(([k, v]) => `${ITEMS[k]?.name || k}: ${v}`)
            .join(", ") || "nič";
        extra = `Vstup: ${inTxt} | Výstup: ${outTxt}`;
      } else if (selected.type === "assembler") {
        const rec = ASSEMBLER_RECIPES[selected.recipeId || "wire_coil"];
        const inTxt =
          Object.entries(selected.inputs || {})
            .filter(([, v]) => v > 0)
            .map(([k, v]) => `${ITEMS[k]?.name || k}: ${v}`)
            .join(", ") || "žiadne";
        const outQty = selected.outputs?.[rec?.output] || 0;
        extra = `
          <div>Receptúra: <strong>${rec?.name || "—"}</strong></div>
          <div>Vstup: ${inTxt} | Hotové (${ITEMS[rec?.output]?.name || ""}): <strong>${outQty}</strong></div>
          <button type="button" id="btn-cycle-recipe" style="margin-top:5px;padding:4px 8px;border-radius:6px;border:1px solid #c084fc;background:#6b21a8;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">ZMENIŤ RECEPTÚRU LISU</button>
        `;
      } else if (selected.type === "belt") {
        extra = `Na páse: ${(selected.items || []).length} / ${bDef.maxItems || 3}`;
      }

      inspectorHtml = `
        <div style="font-size:11px;line-height:1.4;">
          <div><strong>${bDef.name || selected.type}</strong> (${selected.x}, ${selected.y}) — Výkon siete: <strong>${effPct}%</strong></div>
          ${extra}
        </div>
      `;
    }

    const phaseReqLines = Object.entries(phase.requirements)
      .map(([k, req]) => {
        const cur = state.launchPad?.delivered?.[k] || 0;
        return `${ITEMS[k]?.name || k}: <strong>${cur}/${req}</strong>`;
      })
      .join(" • ");

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:12px;color:#7dd3fc;">BATOH & VÝROBA (SATISFACTORY PREHĽAD)</strong>
        <button type="button" id="btn-close-inv" style="padding:4px 9px;border-radius:6px;border:1px solid #94a3b8;background:#334155;color:#fff;font-size:10.5px;font-weight:700;cursor:pointer;">ZAVRIEŤ</button>
      </div>

      <div style="font-size:11px;background:#1e293b;padding:6px 8px;border-radius:7px;">
        Kapacita batohu: <strong>${total} / ${max}</strong> | Aktívny predmet: <strong>${ITEMS[state.player.activeItem]?.name || "—"}</strong>
      </div>

      <div style="display:flex;flex-direction:column;gap:4px;">
        ${itemRows}
      </div>

      <div style="background:#1e293b;padding:7px 8px;border-radius:7px;">
        <div style="font-size:11px;font-weight:700;color:#fde047;margin-bottom:4px;">INŠPEKTOR STAVBY</div>
        ${inspectorHtml}
      </div>

      <div style="background:#1e293b;padding:7px 8px;border-radius:7px;font-size:11px;">
        <div style="font-weight:700;color:#7dd3fc;margin-bottom:3px;">ŠTARTOVACÍ MODUL — ${phase.title} (${state.launchPad.phaseIndex + 1}/${LAUNCH_PHASES.length})</div>
        <div>${phaseReqLines}</div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        <button type="button" data-upg="backpack" style="flex:1;padding:6px;border-radius:6px;border:1px solid #7dd3fc;background:#0369a1;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">
          BATOH (${(state.upgrades.backpackTier || 1) * 160} CR)
        </button>
        <button type="button" data-upg="exosuit" style="flex:1;padding:6px;border-radius:6px;border:1px solid #7dd3fc;background:#0369a1;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">
          POHYB (${(state.upgrades.exosuitTier || 1) * 180} CR)
        </button>
        <button type="button" data-upg="logistics" style="flex:1;padding:6px;border-radius:6px;border:1px solid #7dd3fc;background:#0369a1;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">
          PÁSY (${(state.upgrades.logisticsTier || 1) * 200} CR)
        </button>
      </div>
    `;

    panel.querySelector("#btn-close-inv")?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeDrawer();
    });

    panel.querySelectorAll("[data-pick-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const itemId = btn.getAttribute("data-pick-item");
        state.player.activeItem = itemId;
        state.player.carryItem = itemId;
        state.statusMessage = `Aktívny predmet v batohu: ${ITEMS[itemId]?.name || itemId}`;
        renderDrawer();
      });
    });

    panel.querySelector("#btn-cycle-recipe")?.addEventListener("click", () => {
      cycleAssemblerRecipe(state);
      renderDrawer();
    });

    panel.querySelectorAll("[data-upg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        buyUpgrade(state, btn.getAttribute("data-upg"));
        renderDrawer();
      });
    });
  }

  return {
    openDrawer,
    closeDrawer,
    refreshDrawer: renderDrawer
  };
}
