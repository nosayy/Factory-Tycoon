import { getTotalCarried } from "../Core/state.js";

const TABS = [
  { id: "overview", label: "Prehľad" },
  { id: "production", label: "Výroba" },
  { id: "energy", label: "Energia" },
  { id: "logistics", label: "Logistika" },
  { id: "storages", label: "Sklady" },
  { id: "orders", label: "Objednávky" },
  { id: "upgrades", label: "Vylepšenia" }
];

const BUILDING_META = {
  miner: { name: "Vrták", cost: 120, bufferMax: 12, cycleSec: 1.5, powerUse: 15, powerGen: 0 },
  generator: { name: "Generátor", cost: 150, bufferMax: 0, cycleSec: 1, powerUse: 0, powerGen: 60 },
  smelter: { name: "Tavná pec", cost: 180, bufferMax: 20, cycleSec: 2, powerUse: 25, powerGen: 0 },
  assembler: { name: "Lis", cost: 240, bufferMax: 24, cycleSec: 2.5, powerUse: 35, powerGen: 0 },
  belt: { name: "Dopravný pás", cost: 15, bufferMax: 3, cycleSec: 1, powerUse: 0, powerGen: 0 }
};

const ITEM_META = {
  iron_ore: { name: "Železná ruda", sellPrice: 8 },
  copper_ore: { name: "Medená ruda", sellPrice: 10 },
  silicon_ore: { name: "Kremíková ruda", sellPrice: 14 },
  iron_ingot: { name: "Železný ingot", sellPrice: 18 },
  copper_ingot: { name: "Medený ingot", sellPrice: 22 },
  silicon_wafer: { name: "Kremíkový blok", sellPrice: 30 },
  wire_coil: { name: "Medený drôt", sellPrice: 36 },
  iron_plate: { name: "Železný plát", sellPrice: 34 },
  power_coil: { name: "Silová cievka", sellPrice: 75 }
};

function computeFactoryValuation(state) {
  const buildings = Array.isArray(state?.placedBuildings) ? state.placedBuildings : [];
  let buildingsValue = 0;
  for (const b of buildings) {
    buildingsValue += Number(BUILDING_META?.[b?.type]?.cost) || 0;
  }

  let hubItemsValue = 0;
  const st = state?.hub?.storage || {};
  for (const [itemId, qty] of Object.entries(st)) {
    const n = Number(qty) || 0;
    if (n > 0) {
      hubItemsValue += n * (Number(ITEM_META?.[itemId]?.sellPrice) || 10);
    }
  }

  let carriedValue = 0;
  const inv = state?.player?.inventory || {};
  for (const [itemId, qty] of Object.entries(inv)) {
    const n = Number(qty) || 0;
    if (n > 0) {
      carriedValue += n * (Number(ITEM_META?.[itemId]?.sellPrice) || 10);
    }
  }

  const unlockedZones = Array.isArray(state?.zones)
    ? state.zones.filter((z) => Boolean(z?.unlocked)).length
    : 1;

  return {
    buildingsCount: buildings.length,
    buildingsValue,
    hubItemsValue,
    carriedValue,
    totalValue: (Number(state?.credits) || 0) + buildingsValue + hubItemsValue + carriedValue,
    unlockedZones,
    totalZones: Array.isArray(state?.zones) ? state.zones.length : 1
  };
}

function getMachineStatusInfo(state, b) {
  const eff = Number(state?.powerEfficiency ?? 1);
  if (b?.enabled === false) {
    return { label: "VYPNUTÝ", color: "#94a3b8", ratePerMin: 0, recipeLabel: "—" };
  }
  if ((Number(state?.powerUsed) || 0) > (Number(state?.powerGenerated) || 0) && eff <= 0.2) {
    return { label: "BEZ ENERGIE", color: "#f87171", ratePerMin: 0, recipeLabel: "—" };
  }

  if (b?.type === "miner") {
    const dep = (state?.deposits || []).find((d) => d.x === b.x && d.y === b.y);
    const itemId = dep?.item || "iron_ore";
    const richMult = dep?.richness === 2 ? 1.25 : 1;
    const cycle = Number(BUILDING_META.miner.cycleSec) || 1.5;
    const maxBuf = Number(BUILDING_META.miner.bufferMax) || 12;
    const rate = +((60 / cycle) * eff * richMult).toFixed(1);
    if ((Number(b.bufferOut) || 0) >= maxBuf) {
      return {
        label: "PLNÝ VÝSTUP",
        color: "#fb923c",
        ratePerMin: 0,
        recipeLabel: ITEM_META[itemId]?.name || itemId
      };
    }
    return {
      label: "PRACUJE",
      color: "#4ade80",
      ratePerMin: rate,
      recipeLabel: ITEM_META[itemId]?.name || itemId
    };
  }

  if (b?.type === "smelter") {
    const inputs = b.inputs || {};
    const outputs = b.outputs || {};
    const maxOut = Number(BUILDING_META.smelter.bufferMax) || 20;
    const activeOre = ["iron_ore", "copper_ore", "silicon_ore"].find((k) => (Number(inputs[k]) || 0) > 0);
    if (!activeOre) {
      return { label: "ČAKÁ NA VSTUP", color: "#facc15", ratePerMin: 0, recipeLabel: "Čaká na rudu" };
    }
    const outMap = { iron_ore: "iron_ingot", copper_ore: "copper_ingot", silicon_ore: "silicon_wafer" };
    const outId = outMap[activeOre] || "iron_ingot";
    if ((Number(outputs[outId]) || 0) >= maxOut) {
      return {
        label: "PLNÝ VÝSTUP",
        color: "#fb923c",
        ratePerMin: 0,
        recipeLabel: `${ITEM_META[activeOre]?.name || activeOre} → ${ITEM_META[outId]?.name || outId}`
      };
    }
    return {
      label: "PRACUJE",
      color: "#4ade80",
      ratePerMin: +(30 * eff).toFixed(1),
      recipeLabel: `${ITEM_META[activeOre]?.name || activeOre} → ${ITEM_META[outId]?.name || outId}`
    };
  }

  if (b?.type === "assembler") {
    const recId = b.recipeId || "wire_coil";
    const recNames = {
      wire_coil: "Medený drôt",
      iron_plate: "Železný plát",
      power_coil: "Silová cievka"
    };
    return {
      label: "PRIPRAVENÝ",
      color: "#38bdf8",
      ratePerMin: +(24 * eff).toFixed(1),
      recipeLabel: recNames[recId] || recId
    };
  }

  return { label: "AKTÍVNY", color: "#38bdf8", ratePerMin: 0, recipeLabel: "—" };
}

function formatStockMap(mapObj) {
  if (!mapObj || typeof mapObj !== "object") return "0";
  const parts = Object.entries(mapObj)
    .filter(([, v]) => (Number(v) || 0) > 0)
    .map(([k, v]) => `${ITEM_META[k]?.name || k}: ${v}`);
  return parts.length > 0 ? parts.join(", ") : "0";
}

function ensureTriggerButton() {
  let btn = document.getElementById("btn-management");
  if (btn) return btn;

  btn = document.createElement("button");
  btn.id = "btn-management";
  btn.type = "button";
  btn.textContent = "MANAŽMENT";
  btn.style.cssText = [
    "position:fixed",
    "bottom:58px",
    "left:50%",
    "transform:translateX(-50%)",
    "z-index:25",
    "display:block",
    "padding:6px 12px",
    "border-radius:8px",
    "border:1px solid #38bdf8",
    "background:rgba(15,23,42,0.92)",
    "color:#e0f2fe",
    "font-size:10.5px",
    "font-weight:800",
    "letter-spacing:0.4px",
    "cursor:pointer",
    "touch-action:manipulation"
  ].join(";");
  document.body.appendChild(btn);
  return btn;
}

function ensurePanelElement() {
  let panel = document.getElementById("management-drawer");
  if (panel) return panel;

  panel = document.createElement("div");
  panel.id = "management-drawer";
  panel.className = "hidden";
  panel.style.cssText = [
    "position:fixed",
    "top:74px",
    "left:8px",
    "right:8px",
    "bottom:64px",
    "max-width:520px",
    "margin:0 auto",
    "background:#0f172a",
    "border:1px solid rgba(56,189,248,0.75)",
    "border-radius:12px",
    "padding:10px",
    "z-index:30",
    "overflow-y:auto",
    "display:none",
    "flex-direction:column",
    "gap:9px",
    "touch-action:pan-y",
    "color:#f8fafc"
  ].join(";");
  document.body.appendChild(panel);
  return panel;
}

function setGameplayHudHidden(hidden) {
  const ids = [
    "joystick-zone",
    "btn-action",
    "hud-controls",
    "tutorial-box",
    "build-submenu",
    "satisfactory-drawer",
    "btn-management"
  ];
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    if (id === "satisfactory-drawer") {
      if (hidden) {
        el.classList.add("hidden");
        el.style.display = "none";
      }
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

export function setupManagementUi(state) {
  const panel = ensurePanelElement();
  const triggerBtn = ensureTriggerButton();
  let activeTab = "overview";

  function closeDrawer() {
    if (!panel) return;
    panel.classList.add("hidden");
    panel.style.display = "none";
    panel.innerHTML = "";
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

  triggerBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (panel.classList.contains("hidden")) {
      openDrawer();
    } else {
      closeDrawer();
    }
  });

  function renderOverviewTab() {
    const val = computeFactoryValuation(state);
    const effPct = Math.round((Number(state?.powerEfficiency ?? 1)) * 100);
    const carried = getTotalCarried(state?.player);
    const carryMax = Number(state?.player?.carryMax) || 24;

    return `
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;font-size:11px;">
        <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);">
          <div style="color:#94a3b8;font-size:10px;">KREDITY</div>
          <div style="font-size:14px;font-weight:800;color:#4ade80;">${Number(state?.credits) || 0} CR</div>
        </div>
        <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);">
          <div style="color:#94a3b8;font-size:10px;">HODNOTA TOVÁRNE</div>
          <div style="font-size:14px;font-weight:800;color:#38bdf8;">${val.totalValue} CR</div>
        </div>
        <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);">
          <div style="color:#94a3b8;font-size:10px;">POSTAVENÉ BUDOVY</div>
          <div style="font-size:13px;font-weight:800;">${val.buildingsCount} <span style="color:#94a3b8;font-size:10px;font-weight:600;">(${val.buildingsValue} CR)</span></div>
        </div>
        <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);">
          <div style="color:#94a3b8;font-size:10px;">EFEKTIVITA SIETE</div>
          <div style="font-size:13px;font-weight:800;color:${effPct < 100 ? "#facc15" : "#4ade80"};">${effPct}% <span style="color:#94a3b8;font-size:10px;font-weight:600;">(${Number(state?.powerUsed) || 0}/${Number(state?.powerGenerated) || 0} MW)</span></div>
        </div>
      </div>

      <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);font-size:11px;line-height:1.5;">
        <div style="font-weight:700;color:#7dd3fc;margin-bottom:4px;">STAV SVETA — ${state?.planetName || "AETHEL-4"}</div>
        <div>Odomknuté zóny: <strong>${val.unlockedZones} / ${val.totalZones}</strong></div>
        <div>Hodnota zásob v HUB-e: <strong>${val.hubItemsValue} CR</strong> | V batohu: <strong>${carried} / ${carryMax}</strong> (${val.carriedValue} CR)</div>
        <div>Režim / Co-op: <strong>${state?.coopStatus || "Singleplayer"}</strong></div>
      </div>
    `;
  }

  function renderProductionTab() {
    const prodBuildings = (Array.isArray(state?.placedBuildings) ? state.placedBuildings : []).filter(
      (b) => ["miner", "smelter", "assembler"].includes(b?.type)
    );

    if (prodBuildings.length === 0) {
      return `
        <div style="background:#1e293b;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);font-size:11px;color:#cbd5e1;">
          Zatiaľ nie sú postavené žiadne výrobné stroje (Vrták, Tavná pec, Lis). Postav ich na mape cez <strong>BUDOVY</strong>.
        </div>
      `;
    }

    const totalRate = prodBuildings.reduce((acc, b) => {
      const info = getMachineStatusInfo(state, b);
      return acc + (Number(info.ratePerMin) || 0);
    }, 0);

    const rowsHtml = prodBuildings
      .map((b) => {
        const def = BUILDING_META[b.type] || { name: b.type, bufferMax: 12 };
        const stInfo = getMachineStatusInfo(state, b);
        const isSelected = state?.selectedBuildingId === b.id;
        const isEnabled = b.enabled !== false;

        const stockSummary =
          b.type === "miner"
            ? `Výstup: <strong>${Number(b.bufferOut) || 0}</strong> / ${def.bufferMax}`
            : `Vstup: <strong>${formatStockMap(b.inputs)}</strong> • Výstup: <strong>${formatStockMap(b.outputs)}</strong>`;

        return `
          <div style="background:#1e293b;padding:7px 8px;border-radius:8px;border:1px solid ${isSelected ? "#7dd3fc" : "rgba(148,163,184,0.22)"};font-size:10.5px;display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div>
                <strong>${def.name}</strong> <span style="color:#94a3b8;">(${b.x}, ${b.y})</span>
              </div>
              <span style="font-size:9.5px;font-weight:800;color:${stInfo.color};">${stInfo.label}</span>
            </div>

            <div style="color:#cbd5e1;">
              ${stInfo.recipeLabel} • <strong>${stInfo.ratePerMin}/min</strong> • ${stockSummary}
            </div>

            <div style="display:flex;gap:6px;margin-top:1px;">
              <button type="button" data-focus-machine="${b.id}" style="padding:3px 7px;border-radius:5px;border:1px solid #38bdf8;background:#0369a1;color:#fff;font-size:9.5px;font-weight:700;cursor:pointer;">
                ZAMERAŤ
              </button>
              <button type="button" data-toggle-machine="${b.id}" style="padding:3px 7px;border-radius:5px;border:1px solid ${isEnabled ? "#f59e0b" : "#22c55e"};background:${isEnabled ? "#78350f" : "#14532d"};color:#fff;font-size:9.5px;font-weight:700;cursor:pointer;">
                ${isEnabled ? "VYPNÚŤ" : "ZAPNÚŤ"}
              </button>
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div style="background:#1e293b;padding:7px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);font-size:11px;display:flex;justify-content:space-between;align-items:center;">
        <span>Stroje: <strong>${prodBuildings.length}</strong></span>
        <span>Produkcia: <strong style="color:#4ade80;">${totalRate.toFixed(1)} / min</strong></span>
      </div>

      <div style="display:flex;flex-direction:column;gap:5px;">
        ${rowsHtml}
      </div>
    `;
  }

  function renderEnergyTab() {
    const buildings = Array.isArray(state?.placedBuildings) ? state.placedBuildings : [];
    const gen = Number(state?.powerGenerated) || 0;
    const used = Number(state?.powerUsed) || 0;
    const effPct = Math.round((Number(state?.powerEfficiency ?? 1)) * 100);
    const delta = gen - used;

    let netStatus = "STABILNÁ";
    let netColor = "#4ade80";
    if (gen <= 0 && used > 0) {
      netStatus = "BEZ ZDROJA";
      netColor = "#f87171";
    } else if (delta < 0) {
      netStatus = `PREŤAŽENIE (${delta} MW)`;
      netColor = "#facc15";
    }

    const byType = {};
    for (const b of buildings) {
      if (b?.enabled === false) continue;
      const meta = BUILDING_META[b?.type];
      if (!meta) continue;
      const pGen = Number(meta.powerGen) || 0;
      const pUse = Number(meta.powerUse) || 0;
      if (pGen === 0 && pUse === 0) continue;
      if (!byType[b.type]) {
        byType[b.type] = { name: meta.name, count: 0, gen: 0, use: 0 };
      }
      byType[b.type].count += 1;
      byType[b.type].gen += pGen;
      byType[b.type].use += pUse;
    }

    const breakdownRows = Object.values(byType).map(
      (item) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid rgba(148,163,184,0.12);font-size:10.5px;">
          <span><strong>${item.name}</strong> <span style="color:#94a3b8;">(${item.count}×)</span></span>
          <span>
            ${item.gen > 0 ? `<strong style="color:#4ade80;">+${item.gen} MW</strong>` : ""}
            ${item.use > 0 ? `<strong style="color:#fbbf24;">-${item.use} MW</strong>` : ""}
          </span>
        </div>
      `
    );

    const consumers = buildings.filter(
      (b) => (Number(BUILDING_META?.[b?.type]?.powerUse) || 0) > 0 || (Number(BUILDING_META?.[b?.type]?.powerGen) || 0) > 0
    );

    const deviceRows =
      consumers.length > 0
        ? consumers
            .map((b) => {
              const meta = BUILDING_META[b.type] || { name: b.type, powerUse: 0, powerGen: 0 };
              const isEnabled = b.enabled !== false;
              const pLabel =
                (Number(meta.powerGen) || 0) > 0
                  ? `+${meta.powerGen} MW`
                  : `-${meta.powerUse} MW`;
              return `
                <div style="background:#1e293b;padding:6px 8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);font-size:10.5px;display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <div>
                    <strong>${meta.name}</strong> <span style="color:#94a3b8;">(${b.x}, ${b.y})</span> • <span>${isEnabled ? pLabel : "0 MW"}</span>
                  </div>
                  <button type="button" data-toggle-machine="${b.id}" style="padding:3px 7px;border-radius:5px;border:1px solid ${isEnabled ? "#f59e0b" : "#22c55e"};background:${isEnabled ? "#78350f" : "#14532d"};color:#fff;font-size:9.5px;font-weight:700;cursor:pointer;">
                    ${isEnabled ? "VYPNÚŤ" : "ZAPNÚŤ"}
                  </button>
                </div>
              `;
            })
            .join("")
        : `<div style="font-size:10.5px;color:#94a3b8;">Zatiaľ žiadne generátory ani spotrebiče.</div>`;

    return `
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;font-size:11px;">
        <div style="background:#1e293b;padding:7px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);">
          <div style="color:#94a3b8;font-size:9.5px;">VÝROBA</div>
          <div style="font-size:13px;font-weight:800;color:#4ade80;">${gen} MW</div>
        </div>
        <div style="background:#1e293b;padding:7px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);">
          <div style="color:#94a3b8;font-size:9.5px;">SPOTREBA</div>
          <div style="font-size:13px;font-weight:800;color:#fbbf24;">${used} MW</div>
        </div>
        <div style="background:#1e293b;padding:7px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);">
          <div style="color:#94a3b8;font-size:9.5px;">SIEŤ (${effPct}%)</div>
          <div style="font-size:11px;font-weight:800;color:${netColor};">${netStatus}</div>
        </div>
      </div>

      <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);font-size:11px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="color:#7dd3fc;">BILANCIA PODĽA TYPU</strong>
          <span style="font-size:10.5px;color:#cbd5e1;">Rezerva: <strong>${delta >= 0 ? `+${delta} MW` : `${delta} MW`}</strong></span>
        </div>
        ${
          breakdownRows.length > 0
            ? breakdownRows.join("")
            : `<div style="font-size:10.5px;color:#94a3b8;">Žiadna aktívna záťaž ani výroba.</div>`
        }
      </div>

      <div style="display:flex;flex-direction:column;gap:5px;">
        ${deviceRows}
      </div>
    `;
  }

  function renderPlaceholderTab(tabId) {
    const tab = TABS.find((t) => t.id === tabId);
    return `
      <div style="background:#1e293b;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);font-size:11px;line-height:1.45;">
        <div style="font-weight:700;color:#fde047;margin-bottom:4px;">${tab?.label || tabId}</div>
        <div style="color:#cbd5e1;">Pripravené na doplnenie ďalších funkcií.</div>
      </div>
    `;
  }

  function renderDrawer() {
    if (!panel || panel.classList.contains("hidden") || panel.style.display === "none") return;

    const tabsHtml = TABS.map((t) => {
      const isAct = t.id === activeTab;
      return `
        <button type="button" data-mgmt-tab="${t.id}" style="padding:5px 7px;border-radius:6px;border:1px solid ${isAct ? "#7dd3fc" : "rgba(148,163,184,0.25)"};background:${isAct ? "#0369a1" : "#1e293b"};color:#fff;font-size:10px;font-weight:700;cursor:pointer;text-align:center;">
          ${t.label}
        </button>
      `;
    }).join("");

    const bodyHtml =
      activeTab === "overview"
        ? renderOverviewTab()
        : activeTab === "production"
        ? renderProductionTab()
        : activeTab === "energy"
        ? renderEnergyTab()
        : renderPlaceholderTab(activeTab);

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <strong style="font-size:12px;color:#7dd3fc;">MANAŽÉRSKE CENTRUM</strong>
        <button type="button" id="btn-close-mgmt" style="padding:4px 9px;border-radius:6px;border:1px solid #94a3b8;background:#334155;color:#fff;font-size:10.5px;font-weight:700;cursor:pointer;">ZAVRIEŤ</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;">
        ${tabsHtml}
      </div>

      ${bodyHtml}
    `;

    panel.querySelector("#btn-close-mgmt")?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeDrawer();
    });

    panel.querySelectorAll("[data-mgmt-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.getAttribute("data-mgmt-tab") || "overview";
        renderDrawer();
      });
    });

    panel.querySelectorAll("[data-focus-machine]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-focus-machine");
        const b = (state?.placedBuildings || []).find((item) => item.id === id);
        if (!b || !state) return;
        state.selectedBuildingId = b.id;
        state.camera = state.camera || { x: b.x + 0.5, y: b.y + 0.5 };
        state.camera.x = b.x + 0.5;
        state.camera.y = b.y + 0.5;
        state.statusMessage = `Zamerané na ${BUILDING_META[b.type]?.name || b.type} (${b.x}, ${b.y})`;
        closeDrawer();
      });
    });

    panel.querySelectorAll("[data-toggle-machine]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-machine");
        const b = (state?.placedBuildings || []).find((item) => item.id === id);
        if (!b || !state) return;
        b.enabled = b.enabled === false ? true : false;
        state.statusMessage = `${BUILDING_META[b.type]?.name || b.type}: ${b.enabled ? "zapnutý" : "vypnutý"}`;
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
