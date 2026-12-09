import { getTotalCarried } from "../Core/state.js";
import { BUILDINGS } from "../Data/buildings.js";
import { buyUpgrade, setAssemblerRecipe, unlockResearch, repairBuilding } from "../Core/simulation.js";
import { ITEMS, SMELTER_RECIPES, REFINERY_RECIPES, ASSEMBLER_RECIPES, STARTER_CONFIG } from "../Data/items.js";
import { ORDERS } from "../Data/orders.js";
import { RESEARCH_NODES } from "../Data/research.js";

const TABS = [
  { id: "overview", label: "Prehľad" },
  { id: "production", label: "Výroba" },
  { id: "energy", label: "Energia" },
  { id: "logistics", label: "Logistika" },
  { id: "storages", label: "Sklady" },
  { id: "orders", label: "Objednávky" },
  { id: "upgrades", label: "Vylepšenia" },
  { id: "research", label: "Výskum" }
];

// Všetky čísla sa berú z Data/, aby manažment ukazoval to isté čo simulácia.
const BUILDING_META = Object.fromEntries(
  Object.entries(BUILDINGS).map(([id, d]) => [id, { ...d, bufferMax: d.bufferMax ?? d.maxItems }])
);
const ITEM_META = ITEMS;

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
  const durability = Number.isFinite(Number(b?.durability)) ? Math.max(0, Math.min(100, Number(b.durability))) : 100;
  if (durability <= 0) return { label: "PORUCHA", color: "#f87171", ratePerMin: 0, recipeLabel: "Vyžaduje opravu" };
  const condition = durability >= 50 ? 1 : durability / 50;
  const workLabel = durability < 50 ? "OPOTREBOVANÝ" : eff < 1 ? "SPOMALENÝ (ENERGIA)" : "PRACUJE";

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
      label: workLabel,
      color: durability < 50 ? "#f59e0b" : "#4ade80",
      ratePerMin: +(rate * condition).toFixed(1),
      recipeLabel: ITEM_META[itemId]?.name || itemId
    };
  }

  if (b?.type === "smelter") {
    const inputs = b.inputs || {};
    const outputs = b.outputs || {};
    const maxOut = Number(BUILDING_META.smelter.bufferMax) || 20;
    const activeOre = Object.keys(SMELTER_RECIPES).find((k) => (Number(inputs[k]) || 0) > 0);
    if (!activeOre) {
      return { label: "ČAKÁ NA VSTUP", color: "#facc15", ratePerMin: 0, recipeLabel: "Čaká na rudu" };
    }
    const outId = SMELTER_RECIPES[activeOre].output;
    if ((Number(outputs[outId]) || 0) >= maxOut) {
      return {
        label: "PLNÝ VÝSTUP",
        color: "#fb923c",
        ratePerMin: 0,
        recipeLabel: `${ITEM_META[activeOre]?.name || activeOre} → ${ITEM_META[outId]?.name || outId}`
      };
    }
    return {
      label: workLabel,
      color: "#4ade80",
      ratePerMin: +((60 / SMELTER_RECIPES[activeOre].time) * eff * condition).toFixed(1),
      recipeLabel: `${ITEM_META[activeOre]?.name || activeOre} → ${ITEM_META[outId]?.name || outId}`
    };
  }

  if (b?.type === "refinery") {
    const [inputId, rec] = Object.entries(REFINERY_RECIPES).find(([id]) => (Number(b.inputs?.[id]) || 0) > 0) || [null, Object.values(REFINERY_RECIPES)[0]];
    const recipeLabel = `${ITEM_META[rec.input]?.name || rec.input} → ${ITEM_META[rec.output]?.name || rec.output}`;
    if (!inputId) return { label: "ČAKÁ NA VSTUP", color: "#facc15", ratePerMin: 0, recipeLabel };
    if ((Number(b.outputs?.[rec.output]) || 0) >= BUILDINGS.refinery.bufferMax) return { label: "PLNÝ VÝSTUP", color: "#fb923c", ratePerMin: 0, recipeLabel };
    return { label: workLabel, color: durability < 50 ? "#f59e0b" : "#4ade80", ratePerMin: +((60 / rec.time) * eff * condition).toFixed(1), recipeLabel };
  }

  if (b?.type === "assembler") {
    const rec = ASSEMBLER_RECIPES[b.recipeId || "wire_coil"];
    const recipeLabel = ITEMS[rec.output].name;
    if ((Number(b.outputs?.[rec.output]) || 0) >= BUILDINGS.assembler.bufferMax) {
      return { label: "PLNÝ VÝSTUP", color: "#fb923c", ratePerMin: 0, recipeLabel };
    }
    if (!Object.entries(rec.inputs).every(([k, q]) => (Number(b.inputs?.[k]) || 0) >= q)) {
      return { label: "ČAKÁ NA VSTUP", color: "#facc15", ratePerMin: 0, recipeLabel };
    }
    return { label: workLabel, color: durability < 50 ? "#f59e0b" : "#4ade80", ratePerMin: +((60 / rec.time) * rec.outputQty * eff * condition).toFixed(1), recipeLabel };
  }

  if (b?.type === "nuclear_reactor") {
    const hasCapacitor = (Number(b.inputs?.crystal_capacitor) || 0) > 0;
    const hasFuel = (Number(b.inputs?.uranium_cell) || 0) > 0;
    if (!hasCapacitor || !hasFuel) {
      return { label: "ČAKÁ NA PALIVO", color: "#facc15", ratePerMin: 0, recipeLabel: "Vyžaduje kondenzátor a uránový článok" };
    }
    return { label: workLabel, color: durability < 50 ? "#f59e0b" : "#4ade80", ratePerMin: +((BUILDINGS.nuclear_reactor.powerGen || 0) * condition).toFixed(1), recipeLabel: "Jadrová výroba energie" };
  }

  if (b?.type === "generator") {
    return { label: workLabel, color: durability < 50 ? "#f59e0b" : "#4ade80", ratePerMin: +((BUILDINGS.generator.powerGen || 0) * condition).toFixed(1), recipeLabel: "Výroba energie" };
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
  // Tlačidlo patrí k MENU, aby neprekrývalo mapu.
  (document.getElementById("hud-controls") || document.body).appendChild(btn);
  return btn;
}

function ensurePanelElement() {
  let panel = document.getElementById("management-drawer");
  if (panel) return panel;

  panel = document.createElement("div");
  panel.id = "management-drawer";
  panel.className = "hidden";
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
    "hud-bottom",
    "satisfactory-drawer"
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
  let detailMachineId = null;
  let lastHeaderHtml = "";
  let lastBodyHtml = "";
  let lastRenderedTab = "";

  function ensureShell() {
    let headerEl = panel.querySelector("#mgmt-header");
    let scrollEl = panel.querySelector("#mgmt-scroll-body");
    if (!headerEl || !scrollEl) {
      panel.innerHTML = `<div id="mgmt-header"></div><div id="mgmt-scroll-body"></div>`;
      headerEl = panel.querySelector("#mgmt-header");
      scrollEl = panel.querySelector("#mgmt-scroll-body");
    }
    return { headerEl, scrollEl };
  }

  function closeDrawer() {
    if (!panel) return;
    panel.classList.add("hidden");
    panel.style.display = "none";
    panel.innerHTML = "";
    lastHeaderHtml = "";
    lastBodyHtml = "";
    lastRenderedTab = "";
    setGameplayHudHidden(false);
  }

  function openDrawer() {
    if (!panel) return;
    lastHeaderHtml = "";
    lastBodyHtml = "";
    lastRenderedTab = "";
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
    const carryMax = Number(state?.player?.carryMax) || STARTER_CONFIG.carryMax || 12;

    return `
      <section class="mgmt-overview">
        <header class="mgmt-overview__hero">
          <div class="mgmt-overview__identity">
            <span class="mgmt-overview__eyebrow">AETHEL-4 / CENTRÁLNY DISPEČING</span>
            <h2>STAV KOLÓNIE</h2>
            <p>Ekonomika, infraštruktúra a prevádzková kondícia základne na jednom mieste.</p>
          </div>
          <div class="mgmt-overview__world"><span>SEKTOROVÁ MAPA</span><strong>${val.unlockedZones}<i>/</i>${val.totalZones}</strong><small>SPRÍSTUPNENÉ ZÓNY</small></div>
        </header>
        <div class="mgmt-overview__metrics">
          <article class="mgmt-metric mgmt-metric--credits"><span>KREDITNÁ REZERVA</span><strong>${Number(state?.credits) || 0}<small>CR</small></strong><i>LIKVIDNÉ PROSTRIEDKY</i></article>
          <article class="mgmt-metric mgmt-metric--value"><span>HODNOTA KOLÓNIE</span><strong>${val.totalValue}<small>CR</small></strong><i>CELKOVÝ MAJETOK</i></article>
          <article class="mgmt-metric mgmt-metric--buildings"><span>INFRAŠTRUKTÚRA</span><strong>${val.buildingsCount}<small>STROJOV</small></strong><i>INVESTÍCIA ${val.buildingsValue} CR</i></article>
          <article class="mgmt-metric mgmt-metric--power"><span>ENERGETICKÁ SIEŤ</span><strong>${effPct}<small>%</small></strong><i>${Number(state?.powerUsed) || 0} / ${Number(state?.powerGenerated) || 0} MW</i></article>
        </div>
        <section class="mgmt-overview__status">
          <div class="mgmt-overview__status-head"><span>PREVÁDZKOVÝ PROFIL</span><strong>${state?.planetName || "AETHEL-4"}</strong></div>
          <div class="mgmt-overview__status-grid">
            <div><span>HUB / SKLADOVÁ HODNOTA</span><strong>${val.hubItemsValue} CR</strong></div>
            <div><span>OSOBNÝ INVENTÁR</span><strong>${carried} / ${carryMax} <small>• ${val.carriedValue} CR</small></strong></div>
            <div><span>PREPOJENIE SIETE</span><strong>${state?.coopStatus || "Singleplayer"}</strong></div>
          </div>
        </section>
      </section>
    `;
  }

  function renderProductionTab() {
    const prodBuildings = (Array.isArray(state?.placedBuildings) ? state.placedBuildings : []).filter(
      (b) => ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"].includes(b?.type)
    );

    if (prodBuildings.length === 0) {
      return `
        <div style="background:#1e293b;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);font-size:11px;color:#cbd5e1;">
          Zatiaľ nie sú postavené žiadne výrobné stroje ani generátory. Postav ich na mape cez <strong>BUDOVY</strong>.
        </div>
      `;
    }

    const totalRate = prodBuildings.reduce((acc, b) => {
      const info = getMachineStatusInfo(state, b);
      return acc + (["generator", "nuclear_reactor"].includes(b.type) ? 0 : (Number(info.ratePerMin) || 0));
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
            : b.type === "generator"
            ? `Výkon: <strong>${def.powerGen || 0} MW</strong>`
            : `Vstup: <strong>${formatStockMap(b.inputs)}</strong> • Výstup: <strong>${formatStockMap(b.outputs)}</strong>`;

        const isDetail = detailMachineId === b.id;
        const dirLabel =
          b.dir?.dx === 1 ? "VPRAVO" : b.dir?.dx === -1 ? "VĽAVO" : b.dir?.dy === 1 ? "DOLE" : "HORE";
        let detailHtml = "";
        if (isDetail) {
          const recipePicker =
            b.type === "assembler"
              ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">
                  ${Object.values(ASSEMBLER_RECIPES)
                    .map((r) => {
                      const activeRec = (b.recipeId || "wire_coil") === r.id;
                      return `<button type="button" data-set-recipe="${b.id}:${r.id}" style="padding:4px 8px;border-radius:6px;border:1px solid ${activeRec ? "#7dd3fc" : "#475569"};background:${activeRec ? "#0369a1" : "#0f172a"};color:#fff;font-size:10px;font-weight:700;cursor:pointer;">${r.name}</button>`;
                    })
                    .join("")}
                </div>`
              : "";
          detailHtml = `
            <div style="margin-top:6px;padding:8px;border-radius:8px;background:#0f172a;border:1px solid rgba(56,189,248,0.35);font-size:11px;line-height:1.45;">
              <div><strong>Detail stroja:</strong> ${def.name} (${b.x}, ${b.y}) • Smer: <strong>${dirLabel}</strong> • Spotreba: <strong>${def.powerUse || 0} MW</strong></div>
              <div>${stockSummary}</div>
              ${b.type === "assembler" ? `<div style="color:#94a3b8;margin-top:4px;">Zmena receptu vráti nepoužité vstupné suroviny do HUB-u:</div>${recipePicker}` : ""}
            </div>
          `;
        }

        return `
          <div style="background:#1e293b;padding:7px 8px;border-radius:8px;border:1px solid ${isSelected ? "#7dd3fc" : "rgba(148,163,184,0.22)"};font-size:10.5px;display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div>
                <strong>${def.name}</strong> <span style="color:#94a3b8;">(${b.x}, ${b.y})</span>
              </div>
              <span style="font-size:9.5px;font-weight:800;color:${stInfo.color};">${stInfo.label}</span>
            </div>

            <div style="color:#cbd5e1;">
              ${stInfo.recipeLabel} • <strong>${stInfo.ratePerMin}${b.type === "generator" ? " MW" : "/min"}</strong> • ${stockSummary}
            </div>
            <div style="display:flex;align-items:center;gap:7px;color:#cbd5e1;">
              <span>ŽIVOTNOSŤ</span>
              <div style="height:6px;flex:1;background:#0f172a;border-radius:99px;overflow:hidden;border:1px solid #334155;">
                <div style="height:100%;width:${Math.max(0, Math.min(100, Number.isFinite(Number(b.durability)) ? Number(b.durability) : 100))}%;background:${(Number(b.durability ?? 100)) < 25 ? "#ef4444" : (Number(b.durability ?? 100)) < 60 ? "#f59e0b" : "#22c55e"};"></div>
              </div>
              <strong>${Math.round(Number.isFinite(Number(b.durability)) ? Number(b.durability) : 100)}%</strong>
            </div>


            <div style="display:flex;gap:6px;margin-top:1px;flex-wrap:wrap;">
              <button type="button" data-focus-machine="${b.id}" style="padding:3px 7px;border-radius:5px;border:1px solid #38bdf8;background:#0369a1;color:#fff;font-size:9.5px;font-weight:700;cursor:pointer;">
                ZAMERAŤ
              </button>
              <button type="button" data-detail-machine="${b.id}" style="padding:3px 7px;border-radius:5px;border:1px solid #94a3b8;background:${isDetail ? "#334155" : "#0f172a"};color:#fff;font-size:9.5px;font-weight:700;cursor:pointer;">
                ${isDetail ? "SKRYŤ DETAIL" : "DETAIL"}
              </button>
              <button type="button" data-toggle-machine="${b.id}" style="padding:3px 7px;border-radius:5px;border:1px solid ${isEnabled ? "#f59e0b" : "#22c55e"};background:${isEnabled ? "#78350f" : "#14532d"};color:#fff;font-size:9.5px;font-weight:700;cursor:pointer;">
                ${isEnabled ? "VYPNÚŤ" : "ZAPNÚŤ"}
              </button>
              <button type="button" data-repair-machine="${b.id}" ${Number(b.durability ?? 100) >= 99.99 ? "disabled" : ""} style="padding:3px 7px;border-radius:5px;border:1px solid ${Number(b.durability ?? 100) < 99.99 ? "#22d3ee" : "#475569"};background:${Number(b.durability ?? 100) < 99.99 ? "#164e63" : "#1e293b"};color:${Number(b.durability ?? 100) < 99.99 ? "#cffafe" : "#64748b"};font-size:9.5px;font-weight:700;cursor:pointer;">
                OPRAVIŤ
              </button>

            </div>
            ${detailHtml}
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

  function renderStoragesTab() {
    const box = (title, stock, extraHtml = "") => {
      const rows = Object.entries(stock || {}).filter(([, q]) => Number(q) > 0);
      let total = 0;
      const html = rows.map(([id, q]) => {
        const value = (ITEMS[id]?.sellPrice || 0) * q;
        total += value;
        return `<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
          <span>${ITEMS[id]?.name || id}</span><span><b>${q}×</b> (${value} CR)</span></div>`;
      }).join("");
      return `<div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:12px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <span style="color:#7dd3fc;font-weight:700;">${title}</span>
          ${extraHtml}
        </div>
        ${html || '<div style="color:#94a3b8;">Prázdne</div>'}
        <div style="margin-top:8px;">Spolu: <b>${total} CR</b></div></div>`;
    };
    const storages = (state.placedBuildings || []).filter((b) => b.type === "storage");
    const storageBoxes = storages
      .map((s) =>
        box(
          `SKLAD (${s.x}, ${s.y})`,
          s.storage,
          `<button type="button" data-focus-machine="${s.id}" style="padding:4px 10px;border-radius:6px;border:1px solid #38bdf8;background:#0369a1;color:#fff;font-weight:700;cursor:pointer;">ZAMERAŤ</button>`
        )
      )
      .join("");
    return box("HUB", state.hub?.storage) + box("BATOH", state.player?.inventory) + storageBoxes;
  }

  function renderOrdersTab() {
    const orders = state.orders || (state.orders = { activeId: null, completed: 0 });
    const stock = state.hub?.storage || {};
    const cards = ORDERS.map((o) => {
      const active = orders.activeId === o.id;
      const ready = Object.entries(o.needs).every(([k, q]) => (stock[k] || 0) >= q);
      const needs = Object.entries(o.needs)
        .map(([k, q]) => `${ITEMS[k].name}: ${active ? `${Math.min(stock[k] || 0, q)} / ` : ""}${q}`)
        .join("<br>");
      let button = "";
      if (active) {
        button = `<button type="button" data-order-deliver="${o.id}" ${ready ? "" : "disabled"} style="background:${ready ? "#15803d" : "#334155"};">ODOVZDAŤ Z HUB-u</button>
          <button type="button" data-order-cancel="${o.id}" style="background:#7f1d1d;">ZRUŠIŤ</button>`;
      } else if (!orders.activeId) {
        button = `<button type="button" data-order-accept="${o.id}" style="background:#0369a1;">PRIJAŤ</button>`;
      }
      return `<div style="background:#1e293b;border:1px solid ${active ? "#4ade80" : "#334155"};border-radius:10px;padding:12px;margin-bottom:10px;">
        <div style="color:#7dd3fc;font-weight:700;">${o.name}</div>
        <div style="margin:6px 0;">${needs}</div>
        <div style="margin-bottom:8px;">Odmena: <b style="color:#4ade80;">${o.reward} CR</b></div>
        <div style="display:flex;gap:8px;color:#fff;">${button.replaceAll('style="', 'style="color:#fff;border-radius:8px;padding:0 12px;border:1px solid #64748b;')}</div>
      </div>`;
    }).join("");
    return `<div style="margin-bottom:8px;">Splnené zákazky: <b>${orders.completed}</b></div>${cards}`;
  }

  function renderLogisticsTab() {
    const belts = (state.placedBuildings || []).filter((b) => b.type === "belt");
    // Pás stojí, keď prvý predmet došiel na koniec a cieľ ho neprijal.
    const blocked = belts.filter((b) => (b.items?.[0]?.progress || 0) >= 1);
    const inside = (r, x, y) => r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
    const arrow = (d) => (d?.dx === 1 ? "→" : d?.dx === -1 ? "←" : d?.dy === 1 ? "↓" : "↑");

    const rows = blocked.map((b) => {
      const d = b.dir || { dx: 1, dy: 0 };
      const x = b.x + d.dx;
      const y = b.y + d.dy;
      const target =
        state.placedBuildings.some((o) => o.x === x && o.y === y) ||
        inside(state.hub, x, y) ||
        (state.furnaceSite?.completed && inside(state.furnaceSite, x, y)) ||
        (!state.launchPad?.completed && inside(state.launchPad, x, y));
      const item = ITEMS[b.items[0].id]?.name || b.items[0].id;
      return `<div style="background:#1e293b;border:1px solid #fb923c;border-radius:10px;padding:12px;margin-bottom:10px;">
        <div><b>Pás ${arrow(d)} (${b.x}, ${b.y})</b></div>
        <div style="margin:6px 0;">${item}: ${target ? "cieľ ho neprijíma alebo je plný" : "na konci pásu nič nie je"}</div>
        <button type="button" data-focus-machine="${b.id}" style="background:#0369a1;color:#fff;border:1px solid #7dd3fc;border-radius:8px;padding:0 14px;">ZAMERAŤ</button>
      </div>`;
    }).join("");

    const items = belts.reduce((sum, b) => sum + (b.items?.length || 0), 0);
    return `<div style="margin-bottom:10px;">Pásy: <b>${belts.length}</b> | Predmety na nich: <b>${items}</b> | Stojí: <b>${blocked.length}</b></div>
      ${rows || '<div style="color:#4ade80;">Žiadny pás nestojí.</div>'}`;
  }

  function renderResearchTab() {
    const unlocked = state.research?.unlocked || {};
    const stock = state.hub?.storage || {};
    const inv = state.player?.inventory || {};
    const nodes = Object.values(RESEARCH_NODES);
    const root = nodes.find((node) => !node.requires);
    const branches = nodes.filter((node) => node.requires);
    const getNodeMarkup = (node, rootNode = false) => {
      const isUnlocked = Boolean(unlocked[node.id]);
      const reqMet = !node.requires || Boolean(unlocked[node.requires]);
      const canAfford = reqMet && Object.entries(node.cost).every(
        ([k, q]) => (stock[k] || 0) + (inv[k] || 0) >= q
      );
      const costStr = Object.entries(node.cost).map(([k, q]) => `${ITEMS[k]?.name || k}: ${q}`).join(" · ");
      const rewardStr = node.rewardCredits ? ` · +${node.rewardCredits} CR` : "";
      const status = isUnlocked ? "researched" : reqMet ? "available" : "locked";
      let action = "";
      if (isUnlocked) {
        action = `<span class="research-state researched">✓ VYSKÚMANÉ</span>`;
      } else if (!reqMet) {
        action = `<span class="research-state locked">◈ ZAMKNUTÉ</span>`;
      } else {
        action = `<button type="button" class="research-action" data-unlock-research="${node.id}" ${canAfford ? "" : "disabled"}>${canAfford ? "SPUSTIŤ VÝSKUM" : "NEDOSTATOK ZDROJOV"}</button>`;
      }
      const icon = rootNode ? "◉" : ({
        advanced_mining: "⛏", alloy_smelting: "⚒", express_belts: "⇢",
        grid_optimization: "ϟ", maintenance_tech: "⌬", exploration_radar: "⌖"
      }[node.id] || "◇");
      return `
        <article class="research-node research-node--${status} ${rootNode ? "research-node--root" : ""}" data-research-state="${status}">
          <div class="research-node__top"><span class="research-node__icon">${icon}</span><span class="research-node__index">${rootNode ? "CORE / 00" : "TECH / 0${branches.indexOf(node) + 1}"}</span><span class="research-node__signal"></span></div>
          <h3>${node.name}</h3>
          <p>${node.desc}</p>
          <div class="research-node__cost"><span>VÝSKUMNÉ NÁKLADY</span><strong>${costStr}${rewardStr}</strong></div>
          <div class="research-node__footer">${action}</div>
        </article>
      `;
    };
    const total = nodes.length;
    const completed = nodes.filter((node) => unlocked[node.id]).length;
    return `
      <section class="research-console">
        <header class="research-console__hero">
          <div><span class="research-eyebrow">AETHEL-4 / VÝSKUMNÁ DIVÍZIA</span><h2>TECHNOLOGICKÝ STROM</h2><p>Neurálna sieť vývoja kolónie · vyber dostupnú technológiu na odomknutie.</p></div>
          <div class="research-progress"><strong>${completed}<small> / ${total}</small></strong><span>TECHNOLÓGIE</span><div><i style="width:${Math.round(completed / Math.max(1,total) * 100)}%"></i></div></div>
        </header>
        <div class="research-tree-tools"><span>MAPA TECHNOLÓGIÍ / VOĽNÝ POHYB</span><div><button type="button" data-tree-zoom="out" aria-label="Oddialiť">−</button><button type="button" data-tree-zoom="reset">100%</button><button type="button" data-tree-zoom="in" aria-label="Priblížiť">+</button></div></div>
        <div class="research-tree-viewport" data-research-viewport>
          <div class="research-tree-stage" data-research-stage>
            <div class="research-tree">
              <div class="research-tree__root">${root ? getNodeMarkup(root, true) : ""}</div>
              <div class="research-tree__trunk" aria-hidden="true"></div>
              <div class="research-tree__branches" style="--research-branch-count:${branches.length}">
                ${branches.map((node) => getNodeMarkup(node)).join("")}
              </div>
            </div>
          </div>
        </div>
        <footer class="research-legend"><span><i class="is-researched"></i> VYSKÚMANÉ</span><span><i class="is-available"></i> DOSTUPNÉ</span><span><i class="is-locked"></i> ZAMKNUTÉ</span><span class="research-legend__hint">ŤAHANÍM POSÚVAJ · KOLIESKOM / GESTOM ZOOMUJ</span></footer>
      </section>
    `;
  }

  function renderUpgradesTab() {
    const up = state.upgrades || {};
    const bpTier = Number(up.backpackTier) || 1;
    const exoTier = Number(up.exosuitTier) || 1;
    const logTier = Number(up.logisticsTier) || 1;

    return `
      <div style="background:#1e293b;border:1px solid rgba(148,163,184,0.2);border-radius:10px;padding:10px;margin-bottom:8px;font-size:11px;">
        <div style="font-weight:700;color:#fde047;margin-bottom:6px;">Vylepšenia postavy a logistiky</div>
        
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(148,163,184,0.1);">
          <div>
            <div style="font-weight:700;color:#fff;">Batoh (Úr. ${bpTier})</div>
            <div style="color:#94a3b8;font-size:10px;">Zväčšuje nosnosť postavy</div>
          </div>
          <button type="button" data-mgmt-upgrade="backpack" style="padding:4px 10px;border-radius:6px;border:1px solid #4ade80;background:#15803d;color:#fff;font-weight:700;cursor:pointer;">${bpTier * 160} CR</button>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(148,163,184,0.1);">
          <div>
            <div style="font-weight:700;color:#fff;">Exoskelet (Úr. ${exoTier})</div>
            <div style="color:#94a3b8;font-size:10px;">Zvyšuje rýchlosť pohybu</div>
          </div>
          <button type="button" data-mgmt-upgrade="exosuit" style="padding:4px 10px;border-radius:6px;border:1px solid #4ade80;background:#15803d;color:#fff;font-weight:700;cursor:pointer;">${exoTier * 180} CR</button>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;">
          <div>
            <div style="font-weight:700;color:#fff;">Logistika pásov (Úr. ${logTier})</div>
            <div style="color:#94a3b8;font-size:10px;">Zvyšuje priepustnosť a rýchlosť pásov</div>
          </div>
          <button type="button" data-mgmt-upgrade="logistics" style="padding:4px 10px;border-radius:6px;border:1px solid #4ade80;background:#15803d;color:#fff;font-weight:700;cursor:pointer;">${logTier * 200} CR</button>
        </div>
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

    const { headerEl, scrollEl } = ensureShell();

    const tabMeta = {
      overview: ["◈", "CENTRÁLA"], production: ["⚙", "VÝROBA"],
      energy: ["ϟ", "ENERGIA"], logistics: ["⇢", "LOGISTIKA"],
      storages: ["▤", "SKLADY"], orders: ["◆", "ZÁKAZKY"],
      upgrades: ["⌬", "MODULY"], research: ["⌖", "VÝSKUM"]
    };
    const tabsHtml = TABS.map((t) => {
      const isAct = t.id === activeTab;
      const [glyph, shortLabel] = tabMeta[t.id] || ["◇", t.label.toUpperCase()];
      return `
        <button type="button" class="mgmt-nav__tab mgmt-nav__tab--${t.id}${isAct ? " is-active" : ""}" data-mgmt-tab="${t.id}" aria-pressed="${isAct ? "true" : "false"}">
          <span class="mgmt-nav__glyph" aria-hidden="true">${glyph}</span>
          <span class="mgmt-nav__label">${shortLabel}</span>
        </button>
      `;
    }).join("");

    const headerHtml = `
      <div class="mgmt-header__topline">
        <div class="mgmt-header__brand"><span>AT / 04</span><strong>MANAŽMENT KOLÓNIE</strong><small>INDUSTRIAL COMMAND INTERFACE</small></div>
        <button type="button" id="btn-close-mgmt" aria-label="Zavrieť manažment">ZAVRIEŤ <span aria-hidden="true">×</span></button>
      </div>
      <nav class="mgmt-nav" aria-label="Sekcie manažmentu">
        ${tabsHtml}
      </nav>
    `;

    const bodyHtml =
      activeTab === "overview"
        ? renderOverviewTab()
        : activeTab === "production"
        ? renderProductionTab()
        : activeTab === "upgrades"
        ? renderUpgradesTab()
        : activeTab === "logistics"
        ? renderLogisticsTab()
        : activeTab === "orders"
        ? renderOrdersTab()
        : activeTab === "storages"
        ? renderStoragesTab()
        : activeTab === "energy"
        ? renderEnergyTab()
        : activeTab === "research"
        ? renderResearchTab()
        : renderPlaceholderTab(activeTab);

    if (headerHtml !== lastHeaderHtml) {
      lastHeaderHtml = headerHtml;
      headerEl.innerHTML = headerHtml;

      headerEl.querySelector("#btn-close-mgmt")?.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeDrawer();
      });

      headerEl.querySelectorAll("[data-mgmt-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.getAttribute("data-mgmt-tab") || "overview";
          renderDrawer();
        });
      });
    }

    const tabChanged = lastRenderedTab !== activeTab;
    if (bodyHtml !== lastBodyHtml || tabChanged) {
      const prevScrollTop = tabChanged ? 0 : scrollEl.scrollTop;
      lastBodyHtml = bodyHtml;
      lastRenderedTab = activeTab;
      scrollEl.innerHTML = bodyHtml;
      scrollEl.scrollTop = prevScrollTop;

      scrollEl.querySelectorAll("[data-mgmt-upgrade]").forEach((btn) => {
        btn.addEventListener("click", () => {
          buyUpgrade(state, btn.getAttribute("data-mgmt-upgrade"));
          renderDrawer();
        });
      });

      const treeViewport = scrollEl.querySelector("[data-research-viewport]");
      const treeStage = scrollEl.querySelector("[data-research-stage]");
      if (treeViewport && treeStage) {
        let scale = 1, offsetX = 0, offsetY = 0;
        const pointers = new Map();
        let drag = null, pinchStart = null;
        const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
        const paint = () => {
          treeStage.style.transform = `translate3d(${offsetX}px,${offsetY}px,0) scale(${scale})`;
          const reset = scrollEl.querySelector('[data-tree-zoom="reset"]');
          if (reset) reset.textContent = `${Math.round(scale * 100)}%`;
        };
        const zoomAt = (requested, x, y) => {
          const next = clamp(requested, .35, 2.5);
          const rect = treeViewport.getBoundingClientRect();
          const px = x - rect.left, py = y - rect.top;
          const ratio = next / scale;
          offsetX = px - (px - offsetX) * ratio;
          offsetY = py - (py - offsetY) * ratio;
          scale = next;
          paint();
        };
        treeViewport.addEventListener("pointerdown", (e) => {
          if (e.target.closest("button")) return;
          e.preventDefault();
          pointers.set(e.pointerId, {x:e.clientX,y:e.clientY});
          try { treeViewport.setPointerCapture(e.pointerId); } catch {}
          if (pointers.size === 2) {
            const pts = [...pointers.values()];
            pinchStart = {distance:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y),scale};
            drag = null;
          } else if (pointers.size === 1) {
            drag = {id:e.pointerId,x:e.clientX,y:e.clientY,ox:offsetX,oy:offsetY};
            treeViewport.classList.add("is-panning");
          }
        }, {passive:false});
        treeViewport.addEventListener("pointermove", (e) => {
          if (!pointers.has(e.pointerId)) return;
          e.preventDefault();
          pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
          if (pointers.size === 2 && pinchStart) {
            const pts=[...pointers.values()];
            const distance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
            const midpoint={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2};
            zoomAt(pinchStart.scale*distance/Math.max(1,pinchStart.distance),midpoint.x,midpoint.y);
          } else if (drag && drag.id===e.pointerId) {
            offsetX=drag.ox+e.clientX-drag.x;
            offsetY=drag.oy+e.clientY-drag.y;
            paint();
          }
        }, {passive:false});
        const endPointer=(e)=>{
          pointers.delete(e.pointerId);
          if (treeViewport.hasPointerCapture?.(e.pointerId)) treeViewport.releasePointerCapture(e.pointerId);
          if (pointers.size<2) pinchStart=null;
          if (!pointers.size) {drag=null;treeViewport.classList.remove("is-panning");}
          else if (pointers.size===1) {
            const [id,p]=[...pointers.entries()][0];
            drag={id,x:p.x,y:p.y,ox:offsetX,oy:offsetY};
          }
        };
        treeViewport.addEventListener("pointerup",endPointer);
        treeViewport.addEventListener("pointercancel",endPointer);
        treeViewport.addEventListener("lostpointercapture",endPointer);
        treeViewport.addEventListener("wheel",(e)=>{
          e.preventDefault();
          zoomAt(scale*(e.deltaY<0?1.12:.89),e.clientX,e.clientY);
        },{passive:false});
        scrollEl.querySelectorAll("[data-tree-zoom]").forEach((btn)=>btn.addEventListener("click",()=>{
          const mode=btn.dataset.treeZoom;
          if(mode==="reset"){scale=1;offsetX=0;offsetY=0;paint();}
          else {const rect=treeViewport.getBoundingClientRect();zoomAt(scale*(mode==="in"?1.2:.8333),rect.left+rect.width/2,rect.top+rect.height/2);}
        }));
        paint();
      }

      scrollEl.querySelectorAll("[data-unlock-research]").forEach((btn) => {
        btn.addEventListener("click", () => {
          unlockResearch(state, btn.getAttribute("data-unlock-research"));
          renderDrawer();
        });
      });

      scrollEl.querySelectorAll("[data-order-accept]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const orderId = btn.getAttribute("data-order-accept");
          if (state.orders.activeId) return;
          if (window.coopManager?.role === "client") {
            if (window.coopManager.isPending("order")) return;
            window.coopManager.sendClientAction({ kind: "order_accept", orderId }, "order");
            state.statusMessage = "Prijatie zákazky odoslané hostovi...";
            renderDrawer();
            return;
          }
          state.orders.activeId = orderId;
          renderDrawer();
        });
      });

      scrollEl.querySelectorAll("[data-order-cancel]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (window.coopManager?.role === "client") {
            if (window.coopManager.isPending("order")) return;
            window.coopManager.sendClientAction({ kind: "order_cancel" }, "order");
            state.statusMessage = "Zrušenie zákazky odoslané hostovi...";
            renderDrawer();
            return;
          }
          state.orders.activeId = null;
          renderDrawer();
        });
      });

      scrollEl.querySelectorAll("[data-order-deliver]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const orderId = btn.getAttribute("data-order-deliver");
          if (window.coopManager?.role === "client") {
            if (window.coopManager.isPending("order")) return;
            window.coopManager.sendClientAction({ kind: "order_deliver", orderId }, "order");
            state.statusMessage = "Odovzdanie zákazky odoslané hostovi...";
            renderDrawer();
            return;
          }
          const o = ORDERS.find((x) => x.id === orderId);
          const stock = state.hub.storage;
          // Kontrola aktívnej zákazky bráni dvojitej odmene.
          if (!o || state.orders.activeId !== o.id) return;
          if (!Object.entries(o.needs).every(([k, q]) => (stock[k] || 0) >= q)) return;
          for (const [k, q] of Object.entries(o.needs)) stock[k] -= q;
          state.credits += o.reward;
          state.orders.activeId = null;
          state.orders.completed += 1;
          state.statusMessage = `Zákazka splnená: +${o.reward} CR`;
          renderDrawer();
        });
      });

      scrollEl.querySelectorAll("[data-focus-machine]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-focus-machine");
          const b = (state?.placedBuildings || []).find((item) => item.id === id);
          if (!b || !state) return;
          state.selectedBuildingId = b.id;
          state._explicitBuildingSelect = true;
          state.camera = state.camera || { x: b.x + 0.5, y: b.y + 0.5 };
          state.camera.x = b.x + 0.5;
          state.camera.y = b.y + 0.5;
          state.cameraFocus = { x: b.x + 0.5, y: b.y + 0.5 };
          state.statusMessage = `Zamerané na ${BUILDING_META[b.type]?.name || b.type} (${b.x}, ${b.y})`;
          closeDrawer();
        });
      });

      scrollEl.querySelectorAll("[data-toggle-machine]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-toggle-machine");
          const b = (state?.placedBuildings || []).find((item) => item.id === id);
          if (!b || !state) return;
          if (window.coopManager?.role === "client") {
            if (window.coopManager.isPending("toggle")) return;
            window.coopManager.sendClientAction({ kind: "toggle_machine", buildingId: id }, "toggle");
            state.statusMessage = "Prepnutie stroja odoslané hostovi...";
            renderDrawer();
            return;
          }
          b.enabled = b.enabled === false ? true : false;
          state.statusMessage = `${BUILDING_META[b.type]?.name || b.type}: ${b.enabled ? "zapnutý" : "vypnutý"}`;
          renderDrawer();
        });
      });

      scrollEl.querySelectorAll("[data-repair-machine]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-repair-machine");
          if (!id || !state) return;
          if (window.coopManager?.role === "client") {
            if (window.coopManager.isPending("repair")) return;
            window.coopManager.sendClientAction({ kind: "repair_building", buildingId: id }, "repair");
            state.statusMessage = "Oprava stroja odoslaná hostovi...";
            renderDrawer();
            return;
          }
          const result = repairBuilding(state, id);
          state.statusMessage = result.message;
          renderDrawer();
        });
      });

      scrollEl.querySelectorAll("[data-detail-machine]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-detail-machine");
          detailMachineId = detailMachineId === id ? null : id;
          renderDrawer();
        });
      });

      scrollEl.querySelectorAll("[data-set-recipe]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const [id, recId] = (btn.getAttribute("data-set-recipe") || "").split(":");
          if (!id || !recId) return;
          setAssemblerRecipe(state, id, recId);
          renderDrawer();
        });
      });
    }
  }

  return {
    openDrawer,
    closeDrawer,
    refreshDrawer: renderDrawer,
    isOpen: () => Boolean(panel) && !panel.classList.contains("hidden") && panel.style.display !== "none"
  };
}
