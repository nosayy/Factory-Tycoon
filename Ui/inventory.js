import {
  ITEMS,
  SMELTER_RECIPES,
  ASSEMBLER_RECIPES,
  LAUNCH_PHASES,
  STARTER_CONFIG,
  MANUAL_CRAFT_RECIPES
} from "../Data/items.js";
import { BUILDINGS } from "../Data/buildings.js";
import { RESEARCH_NODES } from "../Data/research.js";
import { getTotalCarried } from "../Core/state.js";
import { buyUpgrade, cycleAssemblerRecipe, craftManualRecipe, getBiomeMiningMultiplier } from "../Core/simulation.js";
import { getActiveLaunchRequirement } from "../Core/logistics.js";

function setGameplayOverlaysHidden(hidden) {
  const ids = [
    "joystick-zone",
    "btn-action",
    "hud-controls",
    "tutorial-box",
    "build-submenu",
    "management-drawer",
    "btn-management"
  ];
  
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    
    if (id === "management-drawer" && hidden) {
      el.classList.add("hidden");
      el.style.display = "none";
      el.innerHTML = "";
      continue;
    }
    
    if (hidden) {
      if (!("prevDisplay" in el.dataset)) {
        el.dataset.prevDisplay = el.style.display || "";
      }
      el.style.display = "none";
    } else if ("prevDisplay" in el.dataset) {
      el.style.display = el.dataset.prevDisplay || (id === "btn-management" ? "block" : "");
      delete el.dataset.prevDisplay;
    } else if (id === "btn-management") {
      el.style.display = "block";
    }
  }
}

function formatBuildingDetails(state, b) {
  if (!b) return "";
  const def = BUILDINGS[b.type] || { name: b.type };
  const dirLabel =
    b.dir?.dx === 1 ?
    "VPRAVO" :
    b.dir?.dx === -1 ?
    "VĽAVO" :
    b.dir?.dy === 1 ?
    "DOLE" :
    "HORE";
  
  if (b.type === "miner") {
    const dep = (state.deposits || []).find((d) => d.x === b.x && d.y === b.y);
    const itemName = ITEMS[dep?.item || "iron_ore"]?.name || "Ruda";
    const biomeBonus = Math.round((getBiomeMiningMultiplier(state, dep) - 1) * 100);
    return `
      <div>Typ: <strong>${def.name}</strong> (${b.x}, ${b.y}) • Smer výstupu: <strong>${dirLabel}</strong></div>
      <div>Ťaží: <strong>${itemName}</strong> • Zásobník: <strong>${b.bufferOut || 0} / ${def.bufferMax || 12}</strong></div>
      ${biomeBonus > 0 ? `<div>Bonus biómu: <strong>+${biomeBonus} % rýchlosť ťažby</strong></div>` : ""}
    `;
  }
  
  if (b.type === "smelter") {
    const inStr = Object.entries(b.inputs || {})
      .filter(([, q]) => (Number(q) || 0) > 0)
      .map(([k, q]) => `${ITEMS[k]?.name || k}: ${q}`)
      .join(", ") || "žiadne";
    const outStr = Object.entries(b.outputs || {})
      .filter(([, q]) => (Number(q) || 0) > 0)
      .map(([k, q]) => `${ITEMS[k]?.name || k}: ${q}`)
      .join(", ") || "žiadne";
    return `
      <div>Typ: <strong>${def.name}</strong> (${b.x}, ${b.y}) • Smer výstupu: <strong>${dirLabel}</strong></div>
      <div>Vstup: <strong>${inStr}</strong> • Výstup: <strong>${outStr}</strong></div>
    `;
  }
  
  if (b.type === "assembler") {
    const recId = b.recipeId || "wire_coil";
    const rec = ASSEMBLER_RECIPES[recId];
    const inStr = Object.entries(b.inputs || {})
      .filter(([, q]) => (Number(q) || 0) > 0)
      .map(([k, q]) => `${ITEMS[k]?.name || k}: ${q}`)
      .join(", ") || "žiadne";
    const outStr = Object.entries(b.outputs || {})
      .filter(([, q]) => (Number(q) || 0) > 0)
      .map(([k, q]) => `${ITEMS[k]?.name || k}: ${q}`)
      .join(", ") || "žiadne";
    return `
      <div>Typ: <strong>${def.name}</strong> (${b.x}, ${b.y}) • Smer výstupu: <strong>${dirLabel}</strong></div>
      <div>Receptúra: <strong>${rec?.name || recId}</strong></div>
      <div>Vstup: <strong>${inStr}</strong> • Výstup: <strong>${outStr}</strong></div>
    `;
  }
  
  return `
    <div>Typ: <strong>${def.name}</strong> (${b.x}, ${b.y}) • Smer: <strong>${dirLabel}</strong></div>
  `;
}

export function setupInventoryUi(state) {
  const drawer = document.getElementById("satisfactory-drawer");
  const hudInv = document.getElementById("hud-inv");
  const backpackButton = document.getElementById("btn-backpack");
  let lastHeaderHtml = "";
  let lastBodyHtml = "";

  function ensureShell() {
    let headerEl = drawer.querySelector("#inv-header");
    let scrollEl = drawer.querySelector("#inv-scroll-body");
    if (!headerEl || !scrollEl) {
      drawer.innerHTML = `<div id="inv-header"></div><div id="inv-scroll-body"></div>`;
      headerEl = drawer.querySelector("#inv-header");
      scrollEl = drawer.querySelector("#inv-scroll-body");
    }
    return { headerEl, scrollEl };
  }
  
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.add("hidden");
    drawer.style.display = "none";
    drawer.innerHTML = "";
    lastHeaderHtml = "";
    lastBodyHtml = "";
    setGameplayOverlaysHidden(false);
  }
  
  function openDrawer() {
    if (!drawer) return;
    lastHeaderHtml = "";
    lastBodyHtml = "";
    drawer.classList.remove("hidden");
    drawer.style.display = "flex";
    setGameplayOverlaysHidden(true);
    renderDrawer();
  }
  
  closeDrawer();
  
  if (backpackButton) {
    backpackButton.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!drawer) return;
      if (drawer.classList.contains("hidden")) {
        openDrawer();
      } else {
        closeDrawer();
      }
    });
  }
  
  function renderDrawer() {
    if (!drawer || drawer.classList.contains("hidden")) return;
    
    const p = state.player || {};
    const inv = p.inventory || {};
    const totalCarried = getTotalCarried(p);
    const carryMax = Number(p.carryMax) || STARTER_CONFIG.carryMax || 12;
    
    const itemCardsHtml = Object.entries(ITEMS)
      .map(([itemId, meta]) => {
        const qty = Number(inv[itemId]) || 0;
        const isActive = p.activeItem === itemId;
        return `
          <button type="button" data-select-item="${itemId}" ${qty <= 0 ? "disabled" : ""} aria-pressed="${isActive}" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:7px;border-radius:8px;border:1px solid ${isActive ? "#38bdf8" : "rgba(148,163,184,0.22)"};background:${isActive ? "#0c4a6e" : "#1e293b"};color:#f8fafc;text-align:left;cursor:${qty > 0 ? "pointer" : "not-allowed"};opacity:${qty > 0 ? "1" : "0.55"};font-size:10.5px;">
            <div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:4px;">
              <span style="display:flex;align-items:center;gap:6px;min-width:0;font-weight:700;color:${meta.color || "#f8fafc"};"><span aria-hidden="true" style="width:28px;height:28px;flex:0 0 28px;display:grid;place-items:center;border-radius:6px;border:1px solid ${meta.color || "#64748b"};background:linear-gradient(145deg,${meta.color || "#64748b"} 0%,#172433 78%);color:#f8fafc;font-size:9px;font-weight:900;text-shadow:0 1px 2px #020617;box-shadow:inset 0 1px 0 rgba(255,255,255,.2);">${itemId.split("_").map(part => part[0]).join("").slice(0,2).toUpperCase()}</span><span>${meta.name}</span></span>
              <strong>${qty}×</strong>
            </div>
            <span style="color:#94a3b8;font-size:9.5px;">Predaj: ${meta.sellPrice || 0} CR</span>
          </button>
        `;
      })
      .join("");
    
    const selectedBuilding = state.selectedBuildingId ?
      (state.placedBuildings || []).find((b) => b.id === state.selectedBuildingId) :
      null;
    
    const selectedBuildingHtml = selectedBuilding ?
      `
        <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(56,189,248,0.35);font-size:10.5px;line-height:1.45;display:flex;flex-direction:column;gap:5px;">
          <div style="font-weight:800;color:#7dd3fc;">VYBRANÁ STAVBA</div>
          ${formatBuildingDetails(state, selectedBuilding)}
          ${
            selectedBuilding.type === "assembler"
              ? `<button type="button" id="btn-cycle-recipe" style="align-self:flex-start;padding:5px 9px;border-radius:6px;border:1px solid #38bdf8;background:#0369a1;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">ZMENIŤ RECEPTÚRU LISU</button>`
              : ""
          }
        </div>
      ` :
      "";
    
    const up = state.upgrades || {};
    const bpTier = Number(up.backpackTier) || 1;
    const exoTier = Number(up.exosuitTier) || 1;
    const logTier = Number(up.logisticsTier) || 1;
    
    const lp = state.launchPad || {};
    const { phase, missing } = getActiveLaunchRequirement(state);
    const launchLines = Object.entries(phase?.requirements || {})
      .map(([k, req]) => {
        const done = Number(lp.delivered?.[k]) || 0;
        return `${ITEMS[k]?.name || k}: <strong>${done} / ${req}</strong>`;
      })
      .join(" • ");
    
    const { headerEl, scrollEl } = ensureShell();

    const headerHtml = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong style="font-size:12px;color:#7dd3fc;">BATOH A VÝBAVA</strong>
          <span style="margin-left:6px;font-size:11px;color:#cbd5e1;">(${totalCarried} / ${carryMax} • ${Number(state.credits) || 0} CR)</span>
        </div>
        <button type="button" id="btn-close-inv" style="padding:4px 9px;border-radius:6px;border:1px solid #94a3b8;background:#334155;color:#fff;font-size:10.5px;font-weight:700;cursor:pointer;">ZAVRIEŤ</button>
      </div>
    `;

    const isChapterZero = !state.research?.unlocked?.basic_automation;
    const autoNode = RESEARCH_NODES.basic_automation;
    const manualCraftRows = Object.values(MANUAL_CRAFT_RECIPES)
      .map((rec) => {
        let fromBag = 0;
        const canInputs = Object.entries(rec.inputs).every(([k, q]) => {
          const have = Number(inv[k]) || 0;
          fromBag += Math.min(have, q);
          return have >= q;
        });
        const spaceOk = totalCarried - fromBag + (rec.outputQty || 1) <= carryMax;
        const canCraft = canInputs && spaceOk;
        const reqStr = Object.entries(rec.inputs)
          .map(([k, q]) => `${ITEMS[k]?.name || k}: ${inv[k] || 0}/${q}`)
          .join(", ");
        const btnLabel = !spaceOk && canInputs ? "PLNÝ BATOH" : `VYROBIŤ +${rec.outputQty || 1}×`;
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid rgba(148,163,184,0.12);">
            <div>
              <div style="font-weight:700;color:#f8fafc;">${ITEMS[rec.output]?.name || rec.name}</div>
              <div style="color:#94a3b8;font-size:10px;">Potrebuje: ${reqStr}</div>
            </div>
            <button type="button" data-manual-craft="${rec.id}" ${canCraft ? "" : "disabled"} style="padding:4px 10px;border-radius:6px;border:1px solid ${canCraft ? "#38bdf8" : "#475569"};background:${canCraft ? "#0369a1" : "#334155"};color:#fff;font-size:10px;font-weight:700;cursor:pointer;">${btnLabel}</button>
          </div>
        `;
      })
      .join("");

    const manualCraftHtml = `
      <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid ${isChapterZero ? "rgba(250,204,21,0.55)" : "rgba(148,163,184,0.2)"};font-size:10.5px;display:flex;flex-direction:column;gap:4px;">
        <div style="font-weight:800;color:#fde047;">RUČNÁ VÝROBA (Z BATOHA)</div>
        ${manualCraftRows}
        ${isChapterZero && autoNode ? `<div style="color:#cbd5e1;font-size:10px;margin-top:2px;">Tip: Odomkni <strong>${autoNode.name}</strong> v HUB-e alebo v Manažmente → Výskum.</div>` : ""}
      </div>
    `;

    const bodyHtml = `
      ${isChapterZero ? manualCraftHtml : ""}

      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">
        ${itemCardsHtml}
      </div>

      ${isChapterZero ? "" : manualCraftHtml}

      <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);font-size:10.5px;line-height:1.45;">
        <div style="font-weight:800;color:#fde047;margin-bottom:3px;">ŠTARTOVACÍ MODUL — ${phase?.title || "FÁZA"} (${(lp.phaseIndex || 0) + 1}/${LAUNCH_PHASES.length})</div>
        <div>${launchLines || "Žiadne požiadavky"}</div>
        <div style="color:#94a3b8;font-size:10px;margin-top:2px;">${Object.keys(missing || {}).length === 0 ? "Fáza pripravená na dokončenie." : "Doruč požadovaný materiál priamo pri module."}</div>
      </div>

      ${selectedBuildingHtml}

      <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);display:flex;flex-direction:column;gap:6px;font-size:10.5px;">
        <div style="font-weight:800;color:#4ade80;">OSOBNÉ A LOGISTICKÉ VYLEPŠENIA</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span>Batoh (Úr. ${bpTier} • kap. ${carryMax})</span>
          <button type="button" data-buy-up="backpack" style="padding:4px 8px;border-radius:6px;border:1px solid #4ade80;background:#14532d;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">${bpTier * 160} CR</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span>Exoskelet (Úr. ${exoTier} • rýchl. ${(Number(p.speed) || 4.5).toFixed(1)})</span>
          <button type="button" data-buy-up="exosuit" style="padding:4px 8px;border-radius:6px;border:1px solid #4ade80;background:#14532d;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">${exoTier * 180} CR</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span>Logistika pásov (Úr. ${logTier})</span>
          <button type="button" data-buy-up="logistics" style="padding:4px 8px;border-radius:6px;border:1px solid #4ade80;background:#14532d;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">${logTier * 200} CR</button>
        </div>
      </div>

      <div style="background:rgba(30,41,59,0.55);padding:6px 8px;border-radius:8px;font-size:10px;color:#94a3b8;">
        Pece: ${Object.values(SMELTER_RECIPES || {}).map((r) => `${ITEMS[r.input]?.name || r.input} → ${ITEMS[r.output]?.name || r.output} (${r.time} s)`).join(" • ")}
      </div>
    `;

    if (headerHtml !== lastHeaderHtml) {
      lastHeaderHtml = headerHtml;
      headerEl.innerHTML = headerHtml;
      headerEl.querySelector("#btn-close-inv")?.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeDrawer();
      });
    }

    if (bodyHtml !== lastBodyHtml) {
      const prevScrollTop = scrollEl.scrollTop;
      lastBodyHtml = bodyHtml;
      scrollEl.innerHTML = bodyHtml;
      scrollEl.scrollTop = prevScrollTop;

      scrollEl.querySelectorAll("[data-select-item]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-select-item");
          if (!itemId || !state.player) return;
          state.player.activeItem = itemId;
          state.statusMessage = `Aktívny predmet: ${ITEMS[itemId]?.name || itemId}`;
          renderDrawer();
        });
      });
      
      scrollEl.querySelector("#btn-cycle-recipe")?.addEventListener("click", () => {
        if (!selectedBuilding) return;
        cycleAssemblerRecipe(state, selectedBuilding.id);
        renderDrawer();
      });
      
      scrollEl.querySelectorAll("[data-manual-craft]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const recId = btn.getAttribute("data-manual-craft");
          if (!recId) return;
          craftManualRecipe(state, recId, false);
          renderDrawer();
        });
      });

      scrollEl.querySelectorAll("[data-buy-up]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const kind = btn.getAttribute("data-buy-up");
          if (!kind) return;
          buyUpgrade(state, kind);
          renderDrawer();
        });
      });
    }
  }
  
  return {
    openDrawer,
    closeDrawer,
    refreshDrawer: renderDrawer
  };
}