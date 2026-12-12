import { getTotalCarried } from "../Core/state.js";
import { BUILDINGS } from "../Data/buildings.js";
import { PLANETS } from "../Data/planets.js";
import { buyUpgrade, setAssemblerRecipe, unlockResearch, repairBuilding, canUnlockResearch, getBiomeMiningMultiplier, recruitColonist, assignColonistProfession, expandColonyHousing, assignColonistWorkplace, getColonyHousingCapacity, getColonyHousingComfort, getColonistWorkContribution, isBuildingUnderLoad, COLONIST_PROFESSIONS, purchaseServiceDrone, assignServiceDrone, assignLogisticsDrone, assignProductionDrone, assignColonySupplyDrone, saveFactoryBlueprint, deployFactoryBlueprint, EXPEDITION_MISSIONS, startExpedition, claimExpeditionReward } from "../Core/simulation.js";
import { ITEMS, SMELTER_RECIPES, REFINERY_RECIPES, ASSEMBLER_RECIPES, STARTER_CONFIG } from "../Data/items.js";
import { ORDERS, markOrderCompleted } from "../Data/orders.js";
import { RESEARCH_NODES } from "../Data/research.js";
import { getResearchMultiplier, setSplitterFilter } from "../Core/logistics.js";
import { analyzeProductionLines } from "../Core/production-planner.js";
import { BIOME_DISCOVERY_ORDER, BIOME_DISCOVERY_STORIES } from "../Data/biome-discovery.js";
import { getMachineOperationalStatus } from "../Render/renderer.js";

const TABS = [
  { id: "overview", label: "PREHĽAD" },
  { id: "research", label: "VÝSKUM" },
  { id: "production", label: "VÝROBA" },
  { id: "energy", label: "ENERGIA" },
  { id: "logistics", label: "LOGISTIKA" },
  { id: "storages", label: "ZÁSOBY" },
  { id: "drones", label: "DRONY" },
  { id: "orders", label: "ZÁKAZKY" },
  { id: "expeditions", label: "EXPEDÍCIE" },
  { id: "blueprints", label: "PLÁNY" },
  { id: "upgrades", label: "VYLEPŠENIA" },
  { id: "colony", label: "KOLÓNIA" }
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
    const richMult = (dep?.richness === 2 ? 1.25 : 1) * getBiomeMiningMultiplier(state, dep);
    const researchMult = getResearchMultiplier(state, "miningMult");
    const cycle = Number(BUILDING_META.miner.cycleSec) || 1.5;
    const maxBuf = Number(BUILDING_META.miner.bufferMax) || 12;
    const rate = +((60 / cycle) * eff * richMult * researchMult).toFixed(1);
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
    return { label: workLabel, color: durability < 50 ? "#f59e0b" : "#4ade80", ratePerMin: +((BUILDINGS.nuclear_reactor.powerGen || 0) * getResearchMultiplier(state, "powerGenMult") * condition).toFixed(1), recipeLabel: "Jadrová výroba energie" };
  }

  if (b?.type === "generator") {
    return { label: workLabel, color: durability < 50 ? "#f59e0b" : "#4ade80", ratePerMin: +((BUILDINGS.generator.powerGen || 0) * getResearchMultiplier(state, "powerGenMult") * condition).toFixed(1), recipeLabel: "Výroba energie" };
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
  let btn = document.getElementById("btn-management-open") || document.getElementById("btn-management");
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
    "hud-top",
    "task-collapse",
    "minimap-panel",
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
  let researchFilter = "available";
  let logisticsView = "segments";
  let logisticsBeltSearch = "";
  let detailMachineId = null;
  let lastHeaderHtml = "";
  let lastBodyHtml = "";
  let lastRenderedTab = "";

  function ensureShell() {
    let headerEl = panel.querySelector("#mgmt-header");
    let scrollEl = panel.querySelector("#mgmt-scroll-body");
    let footerEl = panel.querySelector("#mgmt-footer");
    if (!headerEl || !scrollEl || !footerEl) {
      panel.innerHTML = `<div id="mgmt-header"></div><div id="mgmt-scroll-body"></div><div id="mgmt-footer" hidden></div>`;
      headerEl = panel.querySelector("#mgmt-header");
      scrollEl = panel.querySelector("#mgmt-scroll-body");
      footerEl = panel.querySelector("#mgmt-footer");
    }
    return { headerEl, scrollEl, footerEl };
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

  // Delegate tab clicks from the drawer root. The nav stays mounted while its
  // content changes, and delegation remains reliable if the header is rebuilt.
  panel.addEventListener("click", (event) => {
    const logisticsViewButton = event.target?.closest?.("[data-logistics-view]");
    if (logisticsViewButton && panel.contains(logisticsViewButton)) {
      logisticsView = logisticsViewButton.getAttribute("data-logistics-view") || "segments";
      lastBodyHtml = "";
      renderDrawer();
      return;
    }
    const beltSearchButton = event.target?.closest?.("[data-belt-search-submit]");
    if (beltSearchButton && panel.contains(beltSearchButton)) {
      logisticsBeltSearch = String(panel.querySelector("#mgmt-belt-search")?.value || "").trim().toLowerCase();
      lastBodyHtml = "";
      renderDrawer();
      return;
    }
    const filterButton = event.target?.closest?.("[data-research-filter]");
    if (filterButton && panel.contains(filterButton)) {
      researchFilter = filterButton.getAttribute("data-research-filter") || "all";
      lastBodyHtml = "";
      renderDrawer();
      return;
    }
    const tabButton = event.target?.closest?.("[data-mgmt-tab]");
    if (!tabButton || !panel.contains(tabButton)) return;
    activeTab = tabButton.getAttribute("data-mgmt-tab") || "overview";
    renderDrawer();
  });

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

  function renderMoreTab() {
    const items = [
      ["orders", "Zákazky", "Aktívne objednávky a odmeny"],
      ["drones", "Drony", "Servisné a logistické jednotky"],
      ["expeditions", "Expedície", "Výpravy mimo základne"],
      ["blueprints", "Plány", "Uložené výrobné zostavy"],
      ["upgrades", "Vylepšenia", "Trvalé technologické bonusy"]
    ];
    return `
      <section class="mgmt-more">
        <h2>ĎALŠIE SYSTÉMY</h2>
        <p>Vyber systém, ktorý chceš spravovať.</p>
        <div class="mgmt-more__grid">
          ${items.map(([id, title, description]) => `
            <button type="button" class="mgmt-more__item" data-mgmt-tab="${id}">
              <strong>${title}</strong><span>${description}</span><b aria-hidden="true">›</b>
            </button>
          `).join("")}
        </div>
      </section>
    `;
  }

  function renderColonyTab() {
    const colony = state.colony || { housing: 0, morale: 0, rations: 0, colonists: [] };
    const people = Array.isArray(colony.colonists) ? colony.colonists : [];
    const roleCounts = Object.fromEntries(Object.keys(COLONIST_PROFESSIONS).map((id) => [id, people.filter((p) => p.profession === id).length]));
    const morale = Math.max(0, Math.min(100, Number(colony.morale) || 0));
    const moraleLabel = morale >= 75 ? "STABILNÁ" : morale >= 45 ? "NAPÄTÁ" : "KRITICKÁ";
    const housingCapacity = getColonyHousingCapacity(state);
    const occupancy = housingCapacity > 0 ? people.length / housingCapacity : 0;
    const housingComfort = getColonyHousingComfort(state);
    const housingLabel = housingComfort < 0 ? "PREPLNENÉ" : housingComfort > 0 ? "PRIESTRANNÉ" : "VYVÁŽENÉ";
    const client = window.coopManager?.role === "client";
    const rows = people.map((person) => `
      <article style="display:grid;grid-template-columns:minmax(90px,1fr) minmax(130px,1.2fr);gap:10px;align-items:center;padding:10px;background:#172554;border:1px solid #334155;border-radius:9px;margin-bottom:8px;">
        <div><strong style="display:block;color:#e2e8f0;">${person.name}</strong><small style="color:#94a3b8;">Morálka ${Math.round(Number(person.morale) || 0)} %</small><small style="display:block;color:${person.sick ? "#fb7185" : "#86efac"};">${person.sick ? "ZDRAVOTNÝ PROBLÉM" : "Zdravotný stav: v poriadku"}</small><small style="display:block;color:#fbbf24;">Pracovný prínos: ${Math.round(getColonistWorkContribution(person) * 100)} %</small><small style="display:block;color:#7dd3fc;margin-top:3px;">${person.workBuildingId ? `Pracovisko: ${person.workBuildingId === "expedition_pad" ? "Expedičné centrum" : BUILDINGS[(state.placedBuildings || []).find((b) => b.id === person.workBuildingId)?.type]?.name || "neznáme"}` : person.profession === "botanist" ? "Pracovisko: potravinová osada" : "Pracovisko: nepridelené"}</small></div>
        <select data-colonist-role="${person.id}" ${client ? "disabled" : ""} style="width:100%;min-width:0;padding:8px;border-radius:7px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;">
          ${Object.entries(COLONIST_PROFESSIONS).map(([id, role]) => `<option value="${id}" ${person.profession === id ? "selected" : ""}>${role.name}</option>`).join("")}
        </select>
        ${["botanist", "miner", "technician", "engineer", "logistician", "scout", "medic", "entertainer"].includes(person.profession) ? `<select data-colonist-workplace="${person.id}" ${client ? "disabled" : ""} style="width:100%;min-width:0;padding:8px;border-radius:7px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;"><option value="">Bez prideleného pracoviska</option>${person.profession === "scout" ? `<option value="expedition_pad" ${person.workBuildingId === "expedition_pad" ? "selected" : ""}>Expedičné centrum</option>` : ""}${(state.placedBuildings || []).filter((b) => (person.profession === "botanist" ? b.type === "greenhouse" : person.profession === "miner" ? b.type === "miner" : person.profession === "engineer" ? ["miner","generator","smelter","refinery","assembler","nuclear_reactor"].includes(b.type) : person.profession === "logistician" ? b.type === "logistics_office" : person.profession === "medic" ? b.type === "clinic" : person.profession === "entertainer" ? b.type === "recreation_hub" : ["smelter","refinery","assembler"].includes(b.type))).map((b) => `<option value="${b.id}" ${person.workBuildingId === b.id ? "selected" : ""}>${BUILDINGS[b.type]?.name || b.type} (${b.x}, ${b.y})</option>`).join("")}</select>` : ""}
      </article>
    `).join("");
    const cost = 100 + people.length * 40;
    return `
      <section style="color:#e2e8f0;">
        <header style="padding:14px;background:linear-gradient(120deg,#123047,#172554);border:1px solid #25637a;border-radius:12px;margin-bottom:12px;">
          <div style="font-size:10px;letter-spacing:1.5px;color:#7dd3fc;font-weight:800;">AETHEL-4 / SOCIÁLNA INFRAŠTRUKTÚRA</div>
          <h2 style="margin:5px 0;font-size:21px;">ŽIVÁ KOLÓNIA</h2>
          <p style="margin:0;color:#cbd5e1;font-size:12px;">Kolonisti zabezpečujú zásoby, výrobu, údržbu, liečenie aj oddych. Rekreačné centrum potrebuje animátora a energiu; morálku zvyšuje iba vtedy, keď má posádka dostatok potravín.</p>
        </header>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px;">
          <div style="padding:12px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">OBYVATELIA</small><strong style="display:block;font-size:22px;">${people.length} / ${getColonyHousingCapacity(state)}</strong></div>
          <div style="padding:12px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">MORÁLKA • ${moraleLabel}</small><strong style="display:block;font-size:22px;">${Math.round(morale)} %</strong></div>
          <div style="padding:12px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">DÁVKY POTRAVÍN</small><strong style="display:block;font-size:22px;">${Math.floor(Number(colony.rations) || 0)}</strong></div>
          <div style="padding:12px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">VOĽNÉ MIESTA</small><strong style="display:block;font-size:22px;">${Math.max(0, getColonyHousingCapacity(state) - people.length)}</strong></div>
          <div style="padding:12px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">KOMFORT BÝVANIA • ${housingLabel}</small><strong style="display:block;font-size:22px;">${Math.round(occupancy * 100)} %</strong></div>
          <div style="padding:12px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">CHORÍ KOLONISTI</small><strong style="display:block;font-size:22px;">${people.filter((p) => p.sick).length}</strong></div>
          <div style="padding:12px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">ANIMÁTORI V SLUŽBE</small><strong style="display:block;font-size:22px;">${people.filter((p) => p.profession === "entertainer" && !p.sick && (state.placedBuildings || []).some((b) => b.id === p.workBuildingId && b.type === "recreation_hub" && b.enabled !== false)).length} / 2</strong></div>
        </div>
        <div style="padding:12px;background:#0f172a;border:1px solid #334155;border-radius:10px;margin-bottom:12px;">
          <strong style="display:block;margin-bottom:8px;color:#7dd3fc;">PRACOVNÉ PROFESIE</strong>
          ${Object.entries(COLONIST_PROFESSIONS).map(([id, role]) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #263449;font-size:12px;"><span>${role.name}</span><strong>${roleCounts[id] || 0}</strong></div>`).join("")}
        </div>
        <strong style="display:block;margin:10px 0;color:#7dd3fc;">POSÁDKA A ZARADENIE</strong>
        ${rows || '<p style="color:#94a3b8;">Zatiaľ nemáš žiadnych kolonistov.</p>'}
        <button type="button" data-colony-expand ${client || Number(state.credits) < (180 + Math.max(0, (Number(colony.housing) || 3) - 3) * 60) || (Number(state.hub?.storage?.iron_plate) || 0) < 6 || (Number(state.hub?.storage?.wire_coil) || 0) < 4 ? "disabled" : ""} style="width:100%;padding:11px;border-radius:9px;border:1px solid #a78bfa;background:#4c1d95;color:white;font-weight:800;margin-top:8px;">ROZŠÍRIŤ OBYTNÝ MODUL — +2 MIESTA</button>
        <button type="button" data-colony-recruit ${client || people.length >= getColonyHousingCapacity(state) || Number(state.credits) < cost ? "disabled" : ""} style="width:100%;padding:12px;border-radius:9px;border:1px solid #38bdf8;background:#075985;color:white;font-weight:800;margin-top:8px;">VERBOVAŤ KOLONISTU — ${cost} CR</button>
        <p style="font-size:11px;color:#94a3b8;line-height:1.5;margin-top:10px;">Botanik pestuje 1 dávku každých 30 s; pridelenie ku skleníku pridá ďalšiu dávku za cyklus. Každý kolonista spotrebuje 1 dávku za 60 s. Obytný modul pridá 2 miesta za 180 CR + 6 plátov + 4 drôty; Obytná kupola pridá ďalšie 2 miesta, vyžaduje Odolnú priemyselnú sieť, 320 CR, 1× Termálny kompozit a 1× Prizmatické pole (max. 3). Baníci zrýchľujú vrtáky, technici výrobu, inžinieri opravujú stroje a logisti zvyšujú dávku dronov o 2 kusy za cyklus (max. 2 v Logistickej kancelárii). Nedostatok jedla znižuje morálku a môže spôsobiť ochorenie; medik pridelený ku Klinike vylieči jedného chorého každých 30 s (max. dvaja medici). Pri obsadenosti bývania 90 % a viac klesá morálka o 3 body za zásobovací cyklus; pri obsadenosti do 50 % získava osada +1 bod. Rozšírenie obytných modulov alebo kupoly preto pomáha udržať pohodlie aj pri raste populácie.</p>
      </section>
    `;
  }

  function renderExpeditionsTab() {
    const mission = state.expeditionPad?.mission || { status: "idle", completedRuns: 0 };
    const records = state.research?.expeditionsCompleted || {};
    const biomeNames = {
      rustlands: "Rustlands", copper_dunes: "Copper Dunes",
      silicon_highlands: "Silicon Highlands", carbon_basin: "Carbon Basin",
      volcanic_rift: "Volcanic Rift"
    };
    const client = window.coopManager?.role === "client";
    const assignedScouts = Math.min(2, (state.colony?.colonists || []).filter((p) => p.profession === "scout" && p.workBuildingId === "expedition_pad").length);
    const ready = Boolean(state.launchPad?.completed && state.research?.unlocked?.thermal_suit && (Number(state.research?.archaeologyData) || 0) >= 2);
    const cards = Object.values(EXPEDITION_MISSIONS).map((contract) => {
      const unlocked = (state.zones || []).some((zone) => zone.unlocked && zone.biome === contract.requiredBiome);
      const affordable = Object.entries(contract.costs).every(([id, qty]) => (Number(state.hub?.storage?.[id]) || 0) + (Number(state.player?.inventory?.[id]) || 0) >= qty);
      const rewards = Object.entries(contract.rewards).map(([id, qty]) => (qty + "× " + (ITEMS[id]?.name || id))).join(" • ");
      const costs = Object.entries(contract.costs).map(([id, qty]) => (qty + "× " + (ITEMS[id]?.name || id))).join(" • ");
      const count = Number(records[contract.biome]) || 0;
      const expeditionDuration = Math.max(30, Math.ceil(contract.duration * (1 - assignedScouts * 0.1)));
      return `<article style="padding:12px;background:#172554;border:1px solid #334155;border-radius:10px;margin-bottom:9px;">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;"><strong>${contract.name}</strong><span style="font-size:10px;color:#67e8f9;white-space:nowrap;">${biomeNames[contract.biome] || contract.biome}</span></div>
        <p style="font-size:11px;color:#cbd5e1;line-height:1.45;margin:7px 0;">${contract.description}</p>
        <div style="font-size:11px;color:#94a3b8;line-height:1.6;">Trvanie: <strong>${expeditionDuration} s</strong> • Odmeny: <strong>+${contract.credits} CR</strong><br>Materiály: ${costs}<br>Návrat: ${rewards}<br>Dokončené v bióme: <strong>${count}</strong>${contract.weatherRisk.length ? "<br>Rizikové počasie: " + contract.weatherRisk.join(", ") + " (strata " + Math.round(contract.riskLoss * 100) + " %)" : ""}</div>
        <button type="button" data-expedition-start="${contract.id}" ${client || mission.status !== "idle" || !ready || !unlocked || !affordable ? "disabled" : ""} style="width:100%;padding:10px;margin-top:9px;border-radius:8px;border:1px solid #0e7490;background:#155e75;color:white;font-weight:800;">VYSLIŤ EXPEDÍCIU</button>
        ${!unlocked ? '<small style="display:block;color:#fbbf24;margin-top:5px;">Najprv odomkni tento bióm.</small>' : ""}
        ${!ready ? '<small style="display:block;color:#fbbf24;margin-top:5px;">Vyžaduje Štartovací modul, Termálnu ochranu a 2 archívne dáta.</small>' : ""}
        ${!affordable ? '<small style="display:block;color:#fbbf24;margin-top:5px;">V HUB-e a inventári chýbajú potrebné suroviny.</small>' : ""}
      </article>`;
    }).join("");
    const biomeTotal = Object.keys(biomeNames).filter((id) => (Number(records[id]) || 0) > 0).length;
    const active = mission.status === "active" ? `<div style="padding:12px;background:#422006;border:1px solid #a16207;border-radius:9px;margin-bottom:10px;"><strong>EXPEDÍCIA V TERÉNE</strong><div style="font-size:12px;margin-top:5px;">${EXPEDITION_MISSIONS[mission.missionId]?.name || mission.missionId} • Zostáva ${Math.ceil(Number(mission.remaining) || 0)} s</div><div style="height:7px;background:#713f12;border-radius:8px;margin-top:8px;overflow:hidden;"><div style="height:100%;width:${Math.max(0,Math.min(100,100*(1-(Number(mission.remaining)||0)/(Number(mission.duration) || EXPEDITION_MISSIONS[mission.missionId]?.duration || 1))))}%;background:#fbbf24;"></div></div></div>` : mission.status === "ready" ? `<div style="padding:12px;background:#14532d;border:1px solid #22c55e;border-radius:9px;margin-bottom:10px;"><strong>VÝPRAVA SA VRÁTILA</strong><p style="font-size:12px;margin:5px 0;">${EXPEDITION_MISSIONS[mission.missionId]?.name || "Expedícia"} – zásielka čaká na vyzdvihnutie.</p><button type="button" data-expedition-claim ${client ? "disabled" : ""} style="width:100%;padding:10px;border-radius:8px;background:#166534;color:white;border:1px solid #4ade80;font-weight:800;">VYZDVIHNÚŤ NÁKLAD</button></div>` : "";
    return `<section style="color:#e2e8f0;">
      <header style="padding:14px;background:linear-gradient(120deg,#164e63,#172554);border:1px solid #0e7490;border-radius:12px;margin-bottom:12px;">
        <div style="font-size:10px;letter-spacing:1.5px;color:#67e8f9;font-weight:800;">AETHEL-4 / TERÉNNY PRIESKUM</div>
        <h2 style="margin:5px 0;font-size:21px;">EXPEDIČNÉ CENTRUM</h2>
        <p style="margin:0;color:#cbd5e1;font-size:12px;">Vyber výpravu podľa biómu. Každá má vlastné náklady, trvanie, zásielku a riziko počasia. Pridelení prieskumníci skrátia výpravy o 10 % za osobu (max. 2). Aktívni prieskumníci: ${assignedScouts}/2.</p>
      </header>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:10px;">
        <div style="padding:11px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">DOKONČENÉ VÝPRAVY</small><strong style="display:block;font-size:22px;">${Number(state.research?.expeditionsTotal) || 0}</strong></div>
        <div style="padding:11px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">ZASTÚPENÉ BIÓMY</small><strong style="display:block;font-size:22px;">${biomeTotal} / 5</strong></div>
      </div>
      ${active}
      ${cards}
      <p style="font-size:11px;color:#94a3b8;line-height:1.5;">Výpravy sa spúšťajú iba v singleplayeri alebo na hostiteľovi, keď stojíš pri expedičnom centre. Počasie sa zaznamená pri odchode a riziko sa už počas výpravy nemení.</p>
    </section>`;
  }

  function renderDronesTab() {
    const drones = state.drones?.units || [];
    const machines = (state.placedBuildings || []).filter((b) => ["miner","generator","smelter","refinery","assembler","nuclear_reactor"].includes(b.type));
    const storages = (state.placedBuildings || []).filter((b) => b.type === "storage");
    const productionMachines = (state.placedBuildings || []).filter(b => ["smelter","refinery","assembler","nuclear_reactor"].includes(b.type));
    const supplyItems = Object.entries(ITEMS).filter(([id]) => [...Object.values(SMELTER_RECIPES).map(r=>r.input), ...Object.values(REFINERY_RECIPES).map(r=>r.input), ...Object.values(ASSEMBLER_RECIPES).flatMap(r=>Object.keys(r.inputs || {})), "uranium_cell", "crystal_capacitor"].includes(id));
    const logisticsItems = Object.entries(ITEMS).filter(([id]) => storages.some(s => (Number(s.storage?.[id]) || 0) > 0));
    const client = window.coopManager?.role === "client";
    return `
      <section style="color:#e2e8f0;">
        <header style="padding:14px;background:linear-gradient(120deg,#123047,#164e63);border:1px solid #0e7490;border-radius:12px;margin-bottom:12px;">
          <div style="font-size:10px;letter-spacing:1.5px;color:#67e8f9;font-weight:800;">AUTONÓMNA ÚDRŽBA</div>
          <h2 style="margin:5px 0;font-size:21px;">SERVISNÉ DRONY</h2>
          <p style="margin:0;color:#cbd5e1;font-size:12px;">Priraď dron k stroju. Dron automaticky obnovuje jeho odolnosť a po práci sa dobíja v HUB-e.</p>
        </header>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px;">
          <div style="padding:12px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">FLOTILA</small><strong style="display:block;font-size:22px;">${drones.length} / 2</strong></div>
          <div style="padding:12px;background:#172554;border-radius:9px;"><small style="color:#94a3b8;">STROJE NA SERVISE</small><strong style="display:block;font-size:22px;">${drones.filter(d => d.targetBuildingId).length}</strong></div>
        </div>
        ${drones.map((drone) => {
          const target = machines.find(b => b.id === drone.targetBuildingId);
          return `<article style="padding:11px;background:#172554;border:1px solid #334155;border-radius:9px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;gap:8px;"><strong>${drone.name}</strong><strong style="color:#67e8f9;">${Math.round(drone.battery)} % batérie</strong></div>
            <div style="height:6px;background:#334155;border-radius:6px;margin:8px 0 10px;overflow:hidden;"><div style="height:100%;width:${Math.max(0,Math.min(100,drone.battery))}%;background:#22d3ee;"></div></div>
            <small style="display:block;color:#94a3b8;margin-bottom:7px;">${drone.mode === "logistics" ? "Logistika → HUB: " + (ITEMS[drone.itemId]?.name || drone.itemId || "") : drone.mode === "supply" ? "Zásobuje: " + (BUILDINGS[target?.type]?.name || target?.type || "stroj") + " • " + (ITEMS[drone.itemId]?.name || drone.itemId || "") : drone.mode === "colony_supply" ? "Zásobuje kolóniu potravinami" : target ? "Servisuje: " + (BUILDINGS[target.type]?.name || target.type) + " • " + Math.round(target.durability || 100) + " %" : "Čaká alebo sa dobíja v HUB-e"}</small>
            <select data-drone-mode="${drone.id}" ${client ? "disabled" : ""} style="width:100%;padding:8px;margin-bottom:7px;border-radius:7px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;">
              <option value="repair" ${drone.mode === "repair" ? "selected" : ""}>Servis strojov</option>
              <option value="logistics" ${drone.mode === "logistics" ? "selected" : ""}>Preprava do HUB-u</option>
              <option value="supply" ${drone.mode === "supply" ? "selected" : ""}>Zásobovanie výroby</option>
              <option value="colony_supply" ${drone.mode === "colony_supply" ? "selected" : ""}>Zásobovanie kolónie</option>
            </select>
            <select data-drone-target="${drone.id}" ${client || drone.mode !== "repair" ? "disabled" : ""} style="width:100%;padding:8px;border-radius:7px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;">
              <option value="">Bez prideleného stroja</option>
              ${machines.map(b => `<option value="${b.id}" ${drone.targetBuildingId === b.id && drone.mode === "repair" ? "selected" : ""}>${BUILDINGS[b.type]?.name || b.type} • (${b.x}, ${b.y}) • ${Math.round(b.durability || 100)} %</option>`).join("")}
            </select>
            <select data-drone-storage="${drone.id}" ${client || !["logistics","supply","colony_supply"].includes(drone.mode) ? "disabled" : ""} style="width:100%;padding:8px;margin-top:7px;border-radius:7px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;">
              <option value="">Vyber sklad</option>
              ${storages.map(b => `<option value="${b.id}" ${(drone.mode === "supply" || drone.mode === "colony_supply" ? drone.sourceStorageId : drone.targetBuildingId) === b.id ? "selected" : ""}>Sklad (${b.x}, ${b.y})</option>`).join("")}
            </select>
            <select data-drone-item="${drone.id}" ${client || drone.mode !== "logistics" ? "disabled" : ""} style="width:100%;padding:8px;margin-top:7px;border-radius:7px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;">
              <option value="">Vyber surovinu</option>
              ${logisticsItems.map(([id, item]) => `<option value="${id}" ${drone.itemId === id ? "selected" : ""}>${item.name} • ${id}</option>`).join("")}
            </select>
            <select data-drone-supply-target="${drone.id}" ${client || drone.mode !== "supply" ? "disabled" : ""} style="width:100%;padding:8px;margin-top:7px;border-radius:7px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;">
              <option value="">Vyber výrobný stroj</option>
              ${productionMachines.map(b => `<option value="${b.id}" ${drone.targetBuildingId === b.id && drone.mode === "supply" ? "selected" : ""}>${BUILDINGS[b.type]?.name || b.type} • (${b.x}, ${b.y})</option>`).join("")}
            </select>
            <select data-drone-supply-item="${drone.id}" ${client || drone.mode !== "supply" ? "disabled" : ""} style="width:100%;padding:8px;margin-top:7px;border-radius:7px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;">
              <option value="">Vyber vstupnú surovinu</option>
              ${supplyItems.map(([id, item]) => `<option value="${id}" ${drone.itemId === id && drone.mode === "supply" ? "selected" : ""}>${item.name} • ${id}</option>`).join("")}
            </select>
            <div style="padding:8px;margin-top:7px;border-radius:7px;background:#14532d;color:#dcfce7;font-size:11px;">Kolónia: automatická preprava balených dávok potravín zo skladu do zásob posádky.</div>
          </article>`;
        }).join("") || '<p style="color:#94a3b8;">Zatiaľ nemáš servisný dron.</p>'}
        <button type="button" data-drone-buy ${client || drones.length >= 2 || Number(state.credits) < 220 || (Number(state.hub?.storage?.wire_coil) || 0) < 2 || (Number(state.hub?.storage?.power_coil) || 0) < 1 ? "disabled" : ""} style="width:100%;padding:12px;border-radius:9px;border:1px solid #22d3ee;background:#155e75;color:white;font-weight:800;">OBSTARAŤ DRON — 220 CR + 2 DRÔTOVÉ + 1 ENERGETICKÁ CIEVKA</button>
        <p style="font-size:11px;color:#94a3b8;line-height:1.5;">Dron môže opravovať stroj, prevážať skladové zásoby do HUB-u alebo zásobovať vstup konkrétneho výrobného stroja. Každých 10 sekúnd prepraví najviac 5 kusov a spotrebuje 5 % batérie. Pri nízkej energii sa dobíja. Maximálne dva drony.</p>
      </section>`;
  }

  function renderBlueprintsTab() {
    const blueprints = state.blueprints || [];
    const buildings = state.placedBuildings || [];
    const client = window.coopManager?.role === "client";
    return `
      <section style="color:#e2e8f0;">
        <header style="padding:14px;background:linear-gradient(120deg,#312e81,#1e3a8a);border:1px solid #6366f1;border-radius:12px;margin-bottom:12px;">
          <div style="font-size:10px;letter-spacing:1.5px;color:#c4b5fd;font-weight:800;">KONŠTRUKČNÝ ARCHÍV</div>
          <h2 style="margin:5px 0;font-size:21px;">FACTORY BLUEPRINTY</h2>
          <p style="margin:0;color:#cbd5e1;font-size:12px;">Ulož rozloženie existujúcej továrne a postav jeho kópiu na inom mieste. Blueprint zachová typy budov, smer pásov a recepty lisov.</p>
        </header>
        <div style="padding:12px;background:#172554;border-radius:9px;margin-bottom:12px;">
          <strong style="display:block;margin-bottom:8px;">ULOŽIŤ AKTUÁLNU ZOSTAVU</strong>
          <small style="display:block;color:#94a3b8;margin-bottom:8px;">Zachytí všetky ${buildings.length} umiestnené budovy v ich vzájomných pozíciách.</small>
          <input data-blueprint-name maxlength="32" placeholder="Názov blueprintu" value="Výrobná zostava" style="box-sizing:border-box;width:100%;padding:9px;border-radius:7px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;margin-bottom:8px;">
          <button type="button" data-blueprint-save ${client || !buildings.length || blueprints.length >= 12 ? "disabled" : ""} style="width:100%;padding:10px;border-radius:8px;background:#4338ca;color:white;border:1px solid #818cf8;font-weight:800;">ULOŽIŤ BLUEPRINT</button>
        </div>
        <strong style="display:block;margin:10px 0;color:#c4b5fd;">ULOŽENÉ ZOSTAVY (${blueprints.length}/12)</strong>
        ${blueprints.map(bp => `<article style="padding:11px;background:#172554;border:1px solid #334155;border-radius:9px;margin-bottom:9px;">
          <strong>${bp.name}</strong><small style="display:block;color:#94a3b8;margin:4px 0 8px;">${bp.buildings.length} budov • ${bp.width} × ${bp.height} polí</small>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
            <label style="font-size:11px;color:#94a3b8;">X <input type="number" data-blueprint-x="${bp.id}" value="15" min="0" max="${(state.mapSize || 34)-1}" style="width:100%;box-sizing:border-box;padding:8px;background:#0f172a;color:white;border:1px solid #475569;border-radius:6px;"></label>
            <label style="font-size:11px;color:#94a3b8;">Y <input type="number" data-blueprint-y="${bp.id}" value="15" min="0" max="${(state.mapSize || 34)-1}" style="width:100%;box-sizing:border-box;padding:8px;background:#0f172a;color:white;border:1px solid #475569;border-radius:6px;"></label>
          </div>
          <button type="button" data-blueprint-deploy="${bp.id}" ${client || Number(state.credits) < bp.buildings.reduce((sum,b)=>sum+(BUILDINGS[b.type]?.cost || 0),0) ? "disabled" : ""} style="width:100%;padding:10px;margin-top:8px;border-radius:8px;background:#3730a3;color:white;border:1px solid #818cf8;font-weight:800;">POSTAVIŤ KÓPIU • ${bp.buildings.reduce((sum,b)=>sum+(BUILDINGS[b.type]?.cost || 0),0)} CR</button>
        </article>`).join("") || '<p style="color:#94a3b8;">Archív je prázdny. Ulož svoju prvú výrobnú zostavu.</p>'}
        <p style="font-size:11px;color:#94a3b8;line-height:1.5;">Umiestnenie sa vykoná celé alebo vôbec: hra najprv skontroluje všetky polia, výskum, ložiská a kredity. Blueprinty neobsahujú zásoby ani rozpracovanú výrobu. Maximálne 12 zostáv.</p>
      </section>`;
  }

  function renderBuildingWorkers(building) {
    const workers = (Array.isArray(state?.colony?.colonists) ? state.colony.colonists : [])
      .filter((person) => person?.workBuildingId === building?.id);
    const rows = workers.map((person) => {
      const profession = COLONIST_PROFESSIONS[person.profession]?.name || person.profession || "Nezaradený";
      const condition = person.sick ? "ZDRAVOTNÝ PROBLÉM" : "V PORIADKU";
      const conditionColor = person.sick ? "#fb7185" : "#86efac";
      const contribution = Math.round(getColonistWorkContribution(person) * 100);
      return '<div class="mgmt-worker-row">' +
        '<strong>' + (person.name || "Kolonista") + '</strong>' +
        '<span>' + profession + '</span>' +
        '<span>Morálka ' + Math.round(Number(person.morale) || 0) + ' %</span>' +
        '<span style="color:' + conditionColor + '">' + condition + '</span>' +
        '<b>Prínos ' + contribution + ' %</b>' +
      '</div>';
    }).join("");
    return '<div class="mgmt-selected-building__workers">' +
      '<div class="mgmt-selected-building__workers-head"><small>PRIDELENÍ PRACOVNÍCI</small><strong>' + workers.length + '</strong></div>' +
      (rows || '<p>Na tejto budove momentálne nikto nepracuje.</p>') +
    '</div>';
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

    const lineHealth = analyzeProductionLines(state);
    const lineCounts = lineHealth.counts;
    const logisticsCounts = lineHealth.logistics?.counts || {};
    const logisticsTotal = lineHealth.logistics?.total || 0;
    const network = lineHealth.network?.summary || {};
    const machineIssuesHtml = lineHealth.bottlenecks.slice(0, 6).map((machine) => `
        <div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(148,163,184,.12);">
          <span><strong>${machine.name}</strong> <span style="color:#94a3b8;">(${machine.id})</span> <span style="color:#7dd3fc;">[${machine.x ?? "?"}, ${machine.y ?? "?"}]</span><br><span style="color:#cbd5e1;">${machine.action}</span></span>
          <strong style="color:${["broken", "power", "blocked"].includes(machine.status) ? "#f87171" : "#fbbf24"};white-space:nowrap;">${machine.label}</strong>
        </div>`).join("");
    const networkIssues = (lineHealth.network?.routes || []).filter((route) => route.status !== "connected");
    const networkIssuesHtml = networkIssues.slice(0, 4).map((route) => `
        <div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(148,163,184,.12);">
          <span><strong>Trasa ${route.sourceType}</strong> <span style="color:#94a3b8;">(${route.sourceId})</span> <span style="color:#7dd3fc;">[${route.x}, ${route.y}]</span><br><span style="color:#cbd5e1;">${route.loops ? "Slučka sa vracia do zdroja alebo vlastnej trasy." : route.truncated ? "Trasovanie dosiahlo bezpečnostný limit." : "Chýbajúci úsek dopravníka: " + route.gaps + "."}</span></span>
          <strong style="color:#f87171;white-space:nowrap;">${route.status === "isolated" ? "ODPOJENÁ" : "SKONTROLOVAŤ"}</strong>
        </div>`).join("");
    const bottleneckHtml = machineIssuesHtml + networkIssuesHtml ||
      '<div style="color:#4ade80;">Žiadne zjavné úzke miesto. Stroje, logistické uzly aj výrobné trasy sú priechodné.</div>';
    const lineHealthHtml = `
      <details style="background:#0f172a;border-radius:9px;border:1px solid rgba(56,189,248,.3);font-size:10.5px;padding:8px;">
        <summary style="cursor:pointer;color:#bae6fd;font-weight:800;font-size:11px;">Rozšírená diagnostika výroby a logistiky</summary>
        <div style="padding-top:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <strong style="font-size:11.5px;color:#e0f2fe;">DIAGNOSTIKA VÝROBY A LOGISTIKY</strong>
          <span style="color:#94a3b8;">${lineCounts.running || 0}/${lineHealth.total} strojov · ${logisticsCounts.running || 0}/${logisticsTotal} uzlov OK</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px;">
          <span style="background:#14532d;padding:3px 6px;border-radius:5px;color:#bbf7d0;">Stroje OK: ${lineCounts.running || 0}</span>
          <span style="background:#78350f;padding:3px 6px;border-radius:5px;color:#fde68a;">Vstupy: ${(lineCounts.input || 0) + (logisticsCounts.input || 0)}</span>
          <span style="background:#7c2d12;padding:3px 6px;border-radius:5px;color:#fed7aa;">Výstupy: ${(lineCounts.output || 0) + (logisticsCounts.output || 0)}</span>
          <span style="background:#7f1d1d;padding:3px 6px;border-radius:5px;color:#fecaca;">Blokované uzly: ${logisticsCounts.blocked || 0}</span>
          <span style="background:#334155;padding:3px 6px;border-radius:5px;color:#cbd5e1;">Logistika OK: ${logisticsCounts.running || 0}</span>
          <span style="background:#164e63;padding:3px 6px;border-radius:5px;color:#cffafe;">Sieť: ${network.connected || 0}/${network.sources || 0} prepojených · vetvy: ${network.branches || 0}</span>
          <span style="background:#7c2d12;padding:3px 6px;border-radius:5px;color:#fed7aa;">Trasy na kontrolu: ${(network.attention || 0) + (network.isolated || 0)}</span>
          <span style="background:#7f1d1d;padding:3px 6px;border-radius:5px;color:#fecaca;">Energia/porucha: ${(lineCounts.power || 0) + (lineCounts.broken || 0)}</span>
        </div>
        <div style="color:#94a3b8;margin-bottom:4px;">PRIORITNÉ ZÁSAHY — STROJE, UZLY A PRERUŠENÉ TRASY</div>
        ${bottleneckHtml}
        <div style="color:#64748b;margin-top:6px;">Diagnostika kontroluje zásobníky, recepty, napájanie, fyzické porty, kapacitu pásov a priechod celej siete cez rozdeľovače, zlučovače a sklady.</div>
        </div>
      </details>`;

    const rowsHtml = prodBuildings
      .map((b) => {
        const def = BUILDING_META[b.type] || { name: b.type, bufferMax: 12 };
        const stInfo = getMachineStatusInfo(state, b);
        const operational = getMachineOperationalStatus(state, b);
        stInfo.label = operational.label;
        stInfo.color = operational.color;
        if (!operational.active) stInfo.ratePerMin = 0;
        const isSelected = state?.selectedBuildingId === b.id;
        const isEnabled = b.enabled !== false;

        const stockSummary =
          b.type === "miner"
            ? `Výstup: <strong>${Number(b.bufferOut) || 0}</strong> / ${def.bufferMax}`
            : b.type === "generator"
            ? `Výkon: <strong>${stInfo.ratePerMin} MW</strong>`
            : `Vstup: <strong>${formatStockMap(b.inputs)}</strong> • Výstup: <strong>${formatStockMap(b.outputs)}</strong>`;

        const isDetail = detailMachineId === b.id;
        const dirLabel =
          b.dir?.dx === 1 ? "VPRAVO" : b.dir?.dx === -1 ? "VĽAVO" : b.dir?.dy === 1 ? "DOLE" : "HORE";
        let detailHtml = "";
        if (isDetail) {
          const minerDeposit = b.type === "miner"
            ? (state?.deposits || []).find((d) => d.x === b.x && d.y === b.y)
            : null;
          const biomeMiningBonus = minerDeposit ? getBiomeMiningMultiplier(state, minerDeposit) : 1;
          const biomeMiningNote = biomeMiningBonus > 1
            ? `<div style="color:#99f6e4;margin-top:4px;">Bióm: +${Math.round((biomeMiningBonus - 1) * 100)} % k rýchlosti ťažby (započítané vo výkone stroja).</div>`
            : "";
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
              <div style="display:flex;align-items:center;gap:7px;padding:6px 8px;margin:5px 0;background:#111827;border:1px solid ${operational.color}66;border-radius:6px;">
                <i style="width:8px;height:8px;border-radius:50%;background:${operational.color};box-shadow:0 0 8px ${operational.color};flex:none;"></i>
                <strong style="color:${operational.color};">${operational.label}</strong>
                <span style="color:#94a3b8;margin-left:auto;">${operational.active ? "PREVÁDZKA AKTÍVNA" : "VYŽADUJE ZÁSAH / POHOTOVOSŤ"}</span>
              </div>
              <div>${stockSummary}</div>
              ${renderBuildingWorkers(b)}
              ${biomeMiningNote}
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
      ${lineHealthHtml}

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
    const loadPct = gen > 0 ? Math.max(0, Math.min(100, used / gen * 100)) : used > 0 ? 100 : 0;
    const powerGenMult = getResearchMultiplier(state, "powerGenMult");

    let netStatus = "STABILNÁ";
    let netColor = "#4ade80";
    if (gen <= 0 && used > 0) {
      netStatus = "BEZ ZDROJA";
      netColor = "#f87171";
    } else if (delta < 0) {
      netStatus = `PREŤAŽENIE (${delta} MW)`;
      netColor = "#f87171";
    } else if (used > 0 && delta <= 0) {
      netStatus = "BEZ REZERVY";
      netColor = "#facc15";
    }

    const byType = {};
    for (const b of buildings) {
      if (b?.enabled === false) continue;
      const meta = BUILDING_META[b?.type];
      if (!meta) continue;
      const condition = Number.isFinite(Number(b.durability))
        ? (Number(b.durability) >= 50 ? 1 : Math.max(0, Number(b.durability)) / 50)
        : 1;
      const fueledReactor = b.type !== "nuclear_reactor" ||
        ((Number(b.inputs?.uranium_cell) || 0) > 0 && (Number(b.inputs?.crystal_capacitor) || 0) > 0);
      const pGen = (Number(meta.powerGen) || 0) *
        (b.type === "generator" || b.type === "nuclear_reactor" ? powerGenMult : 1) *
        condition * (fueledReactor ? 1 : 0);
      const pUse = isBuildingUnderLoad(b, state) ? (Number(meta.powerUse) || 0) : 0;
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
              const durability = Number.isFinite(Number(b.durability))
                ? (Number(b.durability) >= 50 ? 1 : Math.max(0, Number(b.durability)) / 50)
                : 1;
              const fueledReactor = b.type !== "nuclear_reactor" ||
                ((Number(b.inputs?.uranium_cell) || 0) > 0 && (Number(b.inputs?.crystal_capacitor) || 0) > 0);
              const effectiveUse = isBuildingUnderLoad(b, state) ? (Number(meta.powerUse) || 0) : 0;
              const effectiveGen = (Number(meta.powerGen) || 0) *
                (b.type === "generator" || b.type === "nuclear_reactor" ? powerGenMult : 1) *
                durability * (fueledReactor ? 1 : 0);
              const pLabel =
                (Number(meta.powerGen) || 0) > 0
                  ? `+${Math.round(effectiveGen)} MW`
                  : effectiveUse > 0 ? `-${effectiveUse} MW` : "0 MW";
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

      <div class="mgmt-energy-load"><div><span>ZAŤAŽENIE SIETE</span><strong>${loadPct.toFixed(0)}%</strong></div><i><b style="width:${loadPct}%;background:${loadPct >= 95 ? "#ef4444" : loadPct >= 75 ? "#f59e0b" : "#10b981"}"></b></i></div>
      <div style="background:#1e293b;padding:8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);font-size:11px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="color:#7dd3fc;">BILANCIA PODĽA TYPU</strong>
          <span style="font-size:10.5px;color:${delta <= 0 && used > 0 ? "#facc15" : "#cbd5e1"};">Rezerva: <strong>${delta >= 0 ? `+${delta} MW` : `${delta} MW`}</strong></span>
        </div>
        ${
          breakdownRows.length > 0
            ? breakdownRows.join("")
            : `<div style="font-size:10.5px;color:#94a3b8;">Žiadna aktívna záťaž ani výroba.</div>`
        }
        ${used > 0 && delta <= 0 ? `<div style="margin-top:6px;color:#facc15;font-size:10.5px;">Sieť nemá výkonovú rezervu. Ďalší aktívny stroj môže spomaliť celú výrobu; zváž postavenie ďalšieho generátora alebo vypnutie nepotrebného spotrebiča.</div>` : ""}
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
    const hubCount = Object.values(state.hub?.storage || {}).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
    const backpackCount = getTotalCarried(state?.player);
    const backpackMax = Number(state?.player?.carryMax) || STARTER_CONFIG.carryMax || 12;
    return box("HUB", state.hub?.storage, `<span class="mgmt-capacity">${hubCount} PREDMETOV</span>`) + box("BATOH", state.player?.inventory, `<span class="mgmt-capacity">${backpackCount} / ${backpackMax}</span>`) + storageBoxes;
  }

  function renderOrdersTab() {
    const orders = state.orders || (state.orders = { activeId: null, completed: 0 });
    const stock = state.hub?.storage || {};
    const cards = ORDERS.map((o) => {
      const active = orders.activeId === o.id;
      const ready = Object.entries(o.needs).every(([k, q]) => (stock[k] || 0) >= q);
      const needs = Object.entries(o.needs)
        .map(([k, q]) => {
          const available = Math.max(0, Number(stock[k]) || 0);
          return `${ITEMS[k].name}: ${Math.min(available, q)} / ${q} v HUB-e`;
        })
        .join("<br>");
      const directSaleValue = Object.entries(o.needs)
        .reduce((sum, [itemId, qty]) => sum + (Number(ITEMS[itemId]?.sellPrice) || 0) * qty, 0);
      const orderPremium = o.reward - directSaleValue;
      const completedBefore = Array.isArray(orders.completedIds) && orders.completedIds.includes(o.id);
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
        <div style="margin-bottom:5px;">Odmena: <b style="color:#4ade80;">${o.reward} CR</b> <span style="color:#94a3b8;font-size:11px;">(+${orderPremium} CR oproti priamemu predaju hotového tovaru)</span></div>
        ${completedBefore ? '<div style="color:#4ade80;font-size:11px;margin-bottom:6px;">✓ Tento typ zákazky už bol splnený; možno ho opakovať.</div>' : ""}
        <div style="display:flex;gap:8px;color:#fff;">${button.replaceAll('style="', 'style="color:#fff;border-radius:8px;padding:0 12px;border:1px solid #64748b;')}</div>
      </div>`;
    }).join("");
    return `<div style="margin-bottom:8px;">Splnené zákazky: <b>${orders.completed}</b></div>${cards}`;
  }

  function renderLogisticsTab() {
    const buildings = state.placedBuildings || [];
    const belts = buildings.filter((b) => b.type === "belt");
    const splitters = buildings.filter((b) => b.type === "splitter");
    const smartRouting = Boolean(state.research?.unlocked?.smart_routing);
    const itemOptions = Object.values(ITEMS).map((item) => `<option value="${item.id}">${item.name}</option>`).join("");
    const beltByCell = new Map(belts.map((b) => [`${b.x},${b.y}`, b]));
    const machineByCell = new Map(buildings.filter((b) => b.type !== "belt" && b.type !== "splitter").map((b) => [`${b.x},${b.y}`, b]));
    const inside = (r, x, y) => r && x >= r.x && x < r.x + (r.w || 1) && y >= r.y && y < r.y + (r.h || 1);
    const arrow = (d) => (d?.dx === 1 ? "→" : d?.dx === -1 ? "←" : d?.dy === 1 ? "↓" : "↑");
    const cell = (x, y) => `${x},${y}`;
    const machineName = (b) => BUILDING_META[b.type]?.name || b.type;
    const endpointName = (x, y, upstream) => {
      const machine = machineByCell.get(cell(x, y));
      if (machine) return machineName(machine);
      if (inside(state.hub, x, y)) return "HUB";
      if (state.furnaceSite?.completed && inside(state.furnaceSite, x, y)) return "Centrálna pec";
      if (state.launchPad?.completed && inside(state.launchPad, x, y)) return "Štartovací modul";
      return upstream ? "Neznámy zdroj" : "Nepripojený cieľ";
    };
    const visited = new Set();
    const starts = belts.filter((b) => {
      const d = b.dir || { dx: 1, dy: 0 };
      return !beltByCell.has(cell(b.x - d.dx, b.y - d.dy));
    });
    const chains = [];
    const trace = (first) => {
      const chain = [];
      let current = first;
      while (current && !visited.has(current.id)) {
        visited.add(current.id);
        chain.push(current);
        const d = current.dir || { dx: 1, dy: 0 };
        current = beltByCell.get(cell(current.x + d.dx, current.y + d.dy));
      }
      return chain;
    };
    starts.forEach((b) => { const chain = trace(b); if (chain.length) chains.push(chain); });
    belts.forEach((b) => { if (!visited.has(b.id)) { const chain = trace(b); if (chain.length) chains.push(chain); } });

    const segmentCards = chains.map((chain, index) => {
      const first = chain[0];
      const last = chain[chain.length - 1];
      const fd = first.dir || { dx: 1, dy: 0 };
      const ld = last.dir || { dx: 1, dy: 0 };
      const source = endpointName(first.x - fd.dx, first.y - fd.dy, true);
      const target = endpointName(last.x + ld.dx, last.y + ld.dy, false);
      const blocked = chain.some((b) => (b.items || []).some((item) => (Number(item.progress) || 0) >= 1));
      const connected = source !== "Neznámy zdroj" && target !== "Nepripojený cieľ";
      const label = `${source} → ${target}`;
      const transported = chain.reduce((sum, b) => sum + (b.items?.length || 0), 0);
      return `<article class="logistics-segment ${blocked ? "is-blocked" : connected ? "is-running" : "is-incomplete"}">
        <div class="logistics-segment__top"><span>SEGMENT ${String(index + 1).padStart(2, "0")}</span><b>${blocked ? "BLOKOVANÝ" : connected ? "PREPOJENÝ" : "NEÚPLNÉ PREPOJENIE"}</b></div>
        <h3>${label}</h3>
        <div class="logistics-segment__flow"><span>${source}</span><i>⟶</i><span>${target}</span></div>
        <div class="logistics-segment__meta"><span>${chain.length} pásov</span><span>${transported} predmetov v preprave</span></div>
        ${blocked ? '<p class="logistics-segment__warning">Materiál čaká na výstupe. Skontroluj prijímacie zariadenie a jeho kapacitu.</p>' : ""}
        <button type="button" data-focus-machine="${first.id}">ZAMERAŤ SEGMENT NA MAPE</button>
      </article>`;
    }).join("");

    const filteredBelts = logisticsBeltSearch
      ? belts.filter((b) => String(b.id).toLowerCase().includes(logisticsBeltSearch) || `${b.x},${b.y}`.includes(logisticsBeltSearch))
      : [];
    const beltDirectory = logisticsView === "belts" ? `
      <section class="logistics-directory">
        <label for="mgmt-belt-search">VYHĽADAŤ KONKRÉTNY PÁS</label>
        <div><input id="mgmt-belt-search" type="search" value="${logisticsBeltSearch}" placeholder="ID pásu alebo súradnice X,Y"><button type="button" data-belt-search-submit>HĽADAŤ</button></div>
        <small>Adresár sa načíta až po vyhľadaní, aby tisíce pásov nezaťažovali manažment.</small>
        ${logisticsBeltSearch ? (filteredBelts.slice(0, 40).map((b) => {
          const d = b.dir || { dx: 1, dy: 0 };
          return `<article><span><b>${arrow(d)} PÁS ${b.x}, ${b.y}</b><small>ID: ${b.id}</small></span><button type="button" data-focus-machine="${b.id}">ZAMERAŤ</button></article>`;
        }).join("") || '<p>Nenašiel sa žiadny pás.</p>') : ""}
        ${filteredBelts.length > 40 ? `<small>Zobrazených prvých 40 z ${filteredBelts.length} výsledkov. Spresni vyhľadávanie.</small>` : ""}
      </section>` : "";

    const routingPanel = splitters.length ? `
      <section class="logistics-routing">
        <strong>ROZDEĽOVAČE TOKU <span>${splitters.length}</span></strong>
        <p>Vyber materiál pre bočnú vetvu. Ostatné materiály pokračujú rovno.</p>
        ${splitters.map((b) => `<label><span>ROZDEĽOVAČ ${b.x}, ${b.y}<small>${b.splitFilter ? "Bočne: " + (ITEMS[b.splitFilter]?.name || b.splitFilter) : "Striedavé rozdeľovanie"}</small></span>
          <select data-split-filter="${b.id}" ${!smartRouting || window.coopManager?.role === "client" ? "disabled" : ""}><option value="">Striedavo</option>${itemOptions}</select></label>`).join("")}
        ${!smartRouting ? '<small>Vyžaduje výskum Inteligentné triedenie toku.</small>' : window.coopManager?.role === "client" ? '<small>Nastavenie filtrov môže meniť iba hostiteľ.</small>' : ""}
      </section>` : "";

    return `
      <section class="logistics-console">
        <header class="logistics-console__hero"><span>PRIEMYSELNÁ SIEŤ / LOGISTIKA</span><h2>PREPRAVNÉ TOKY</h2><p>Prehľad prepojených výrobných trás. Jednotlivé pásy sú dostupné v adresári.</p>
          <div class="logistics-console__stats"><span><b>${chains.length}</b> SEGMENTOV</span><span><b>${belts.length}</b> PÁSOV V SIETI</span><span><b>${chains.filter((c) => c.some((b) => (b.items || []).some((item) => (Number(item.progress) || 0) >= 1))).length}</b> BLOKOVANÝCH TOKOV</span></div>
        </header>
        <nav class="logistics-view-tabs" aria-label="Zobrazenie logistiky">
          <button type="button" data-logistics-view="segments" class="${logisticsView === "segments" ? "is-active" : ""}">FUNKČNÉ SEGMENTY</button>
          <button type="button" data-logistics-view="belts" class="${logisticsView === "belts" ? "is-active" : ""}">ADRESÁR PÁSOV</button>
        </nav>
        ${logisticsView === "segments" ? (segmentCards || '<p class="logistics-empty">Zatiaľ nie sú položené žiadne prepravné pásy.</p>') + routingPanel : beltDirectory}
      </section>`;
  }

  function renderResearchTab() {
    const unlocked = state.research?.unlocked || {};
    const stock = state.hub?.storage || {};
    const inv = state.player?.inventory || {};
    const nodes = Object.values(RESEARCH_NODES);
    const icons = {
      basic_automation: "◈", advanced_mining: "⌖", alloy_smelting: "⚒",
      express_belts: "⇢", grid_optimization: "ϟ", maintenance_tech: "⌬",
      exploration_radar: "⌖", thermal_suit: "♨", rare_metallurgy: "⚒",
      deep_core_engineering: "⌘", resilient_industry: "⬡", smart_routing: "⇄"
    };
    const total = nodes.length;
    const completed = nodes.filter((node) => unlocked[node.id]).length;
    const archaeology = Math.max(0, Number(state.research?.archaeologyData) || 0);
    const surveyed = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"]
      .filter((id) => (state.research?.surveyedBiomes || []).includes(id)).length;
    const firstAvailableNodeId = nodes.find((node) => !unlocked[node.id] && canUnlockResearch(state, node.id))?.id;

    const getNodeMarkup = (node) => {
      const isUnlocked = Boolean(unlocked[node.id]);
      const reqMet = canUnlockResearch(state, node.id);
      const canAfford = reqMet && Object.entries(node.cost).every(
        ([key, amount]) => (Number(stock[key]) || 0) + (Number(inv[key]) || 0) >= amount
      );
      const status = isUnlocked ? "researched" : reqMet ? "available" : "locked";
      const costs = Object.entries(node.cost).map(([key, amount]) => {
        const available = (Number(stock[key]) || 0) + (Number(inv[key]) || 0);
        const enough = available >= amount;
        return `<span class="research-cost-chip ${enough ? "is-enough" : "is-missing"}"><b>${enough ? "✓" : "!"}</b><strong>${amount}</strong><span>${ITEMS[key]?.name || key}</span></span>`;
      }).join("");
      const action = isUnlocked
        ? `<span class="research-action research-action--done">✓ VÝSKUM DOKONČENÝ</span>`
        : !reqMet
        ? `<span class="research-state locked">${node.requiresLaunchPad && !state.launchPad?.completed
            ? "◈ VYŽADUJE DOKONČENÝ ŠTARTOVACÍ MODUL"
            : `◈ VYŽADUJE: ${(archaeology < (Number(node.requiresArchaeologyData) || 0)) ? node.requiresArchaeologyData + " ARCHÍVNYCH DÁT" : (RESEARCH_NODES[node.requires]?.name || "PREDCHÁDZAJÚCI VÝSKUM")}`}</span>`
        : `<button type="button" class="research-action" data-unlock-research="${node.id}" ${canAfford ? "" : "disabled"}><span aria-hidden="true">ϟ</span>${canAfford ? "SPUSTIŤ VÝSKUM" : "CHÝBAJÚ MATERIÁLY"}</button>`;
      return `
        <details class="research-node research-node--${status}" data-research-state="${status}" ${node.id === firstAvailableNodeId ? "open" : ""}>
          <summary class="research-node__summary">
            <div class="research-node__heading">
              <h3>${node.name.replace(/\\s*\\([^)]*\\)/g, "")}</h3>
              <span class="research-node__status">${isUnlocked ? "DOKONČENÉ" : reqMet ? "DOSTUPNÉ" : "ZAMKNUTÉ"}</span>
            </div>
            <span class="research-node__expand" aria-hidden="true">⌄</span>
          </summary>
          <p class="research-node__description">${node.desc}</p>
          <div class="research-node__materials">
            <h4>POTREBNÉ MATERIÁLY</h4>
            <div class="research-cost-list">${costs}</div>
          </div>
          ${node.rewardCredits ? `<div class="research-reward"><span aria-hidden="true">◉</span> ODMENA ZA VÝSKUM: +${node.rewardCredits} CR</div>` : ""}
          <div class="research-node__footer">${action}</div>
        </details>
      `;
    };

    const filteredNodes = nodes.filter((node) => {
      const isUnlocked = Boolean(unlocked[node.id]);
      const available = canUnlockResearch(state, node.id);
      return researchFilter === "all" ||
        (researchFilter === "researched" && isUnlocked) ||
        (researchFilter === "available" && !isUnlocked && available) ||
        (researchFilter === "locked" && !isUnlocked && !available);
    });

    const archiveHtml = `
      <details class="research-archive">
        <summary>ARCHÍVNE DÁTA A PRIESKUM BIÓMOV <span>${archaeology} DÁT · ${surveyed}/5 BIÓMOV</span></summary>
        <div class="research-archive__content">
          <p>Preskúmané lokality a objavené stopy na planéte AETHEL-4.</p>
          <div class="research-archive__ruins">${(state.ruins || []).map((ruin) => {
            const surveyedRuin = ruin.discovered && ruin.choice === "survey";
            const restored = ruin.discovered && !surveyedRuin;
            const biomeName = PLANETS[state.planetId || "aethel-4"]?.biomes?.[ruin.biome]?.name || ruin.biome;
            return `<span class="research-archive__tag">${surveyedRuin ? "✓" : restored ? "◇" : "○"} ${ruin.name} · ${biomeName}</span>`;
          }).join("")}</div>
          ${BIOME_DISCOVERY_ORDER.map((biomeId) => {
            const story = BIOME_DISCOVERY_STORIES[biomeId];
            const found = story.clues.filter((clue) => (state.research?.biomeStoryClues || []).includes(clue.id));
            return `<div class="research-archive__story"><strong>${story.title} · ${found.length}/${story.clues.length}</strong><p>${found.length === story.clues.length ? story.reveal.description : story.premise}</p></div>`;
          }).join("")}
        </div>
      </details>`;

    return `
      <section class="research-console">
        <header class="research-console__hero">
          <div class="research-console__emblem" aria-hidden="true">⚛</div>
          <div class="research-console__intro">
            <span class="research-eyebrow">AETHEL-4 / VÝSKUMNÁ DIVÍZIA</span>
            <h2>TECHNOLOGICKÝ STROM</h2>
            <p>Vyber technológiu a over potrebné materiály na jej výskum.</p>
            <div class="research-console__stats"><span>ARCHÍVNE DÁTA: <b>${archaeology}</b></span><span>PRESKÚMANÉ: <b>${completed} / ${total}</b></span></div>
          </div>
        </header>
        <div class="research-list" role="region" tabindex="0" aria-label="Zoznam technológií">
          ${filteredNodes.map(getNodeMarkup).join("") || '<div class="research-empty">V TOMTO FILTRI NIE SÚ ŽIADNE TECHNOLÓGIE.</div>'}
          ${archiveHtml}
        </div>
        <footer class="research-legend" aria-label="Filter výskumu">
          <button type="button" data-research-filter="researched" class="${researchFilter === "researched" ? "is-active" : ""}"><i class="is-researched"></i>DOKONČENÉ</button>
          <button type="button" data-research-filter="available" class="${researchFilter === "available" ? "is-active" : ""}"><i class="is-available"></i>DOSTUPNÉ</button>
          <button type="button" data-research-filter="locked" class="${researchFilter === "locked" ? "is-active" : ""}"><i class="is-locked"></i>ZAMKNUTÉ</button>
        </footer>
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

  function renderSelectedBuildingContext() {
    const building = (state?.placedBuildings || []).find((item) => item.id === state?.selectedBuildingId);
    if (!building || ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"].includes(building.type)) return "";
    const def = BUILDING_META[building.type] || { name: building.type, powerUse: 0 };
    const durability = Math.max(0, Math.min(100, Number(building.durability ?? 100)));
    const enabled = building.enabled !== false;
    const powerUse = Number(def.powerUse) || 0;
    const inputText = formatStockMap(building.inputs);
    const outputText = formatStockMap(building.outputs);
    const bufferText = Number.isFinite(Number(building.bufferOut))
      ? `Výstupný zásobník: ${Number(building.bufferOut)} / ${Number(def.bufferMax ?? def.maxItems ?? 0) || "—"}`
      : "";
    const recipeText = building.recipeId
      ? `Aktívny recept: ${String(building.recipeId).replaceAll("_", " ")}`
      : "";
    return `
      <section class="mgmt-selected-building" aria-label="Detail vybranej budovy">
        <header><div><span>PRIAMY DETAIL / ${String(building.type).toUpperCase()}</span><h3>${def.name}</h3></div><button type="button" data-clear-selected-building>ZAVRIEŤ DETAIL ×</button></header>
        <div class="mgmt-selected-building__facts">
          <div><small>POLOHA</small><strong>${Number(building.x)}, ${Number(building.y)}</strong></div>
          <div><small>PREVÁDZKA</small><strong class="${enabled ? "is-running" : "is-stopped"}">${enabled ? "ZAPNUTÁ" : "VYPNUTÁ"}</strong></div>
          <div><small>ŽIVOTNOSŤ</small><strong>${Math.round(durability)} %</strong></div>
          <div><small>SPOTREBA</small><strong>${powerUse} MW</strong></div>
        </div>
        ${inputText ? `<div class="mgmt-selected-building__flow"><small>VSTUPY</small><strong>${inputText}</strong></div>` : ""}
        ${outputText ? `<div class="mgmt-selected-building__flow"><small>VÝSTUPY</small><strong>${outputText}</strong></div>` : ""}
        ${bufferText ? `<div class="mgmt-selected-building__flow"><small>ZÁSOBNÍK</small><strong>${bufferText}</strong></div>` : ""}
        ${recipeText ? `<div class="mgmt-selected-building__flow"><small>RECEPT</small><strong>${recipeText}</strong></div>` : ""}
        ${renderBuildingWorkers(building)}
        <div class="mgmt-selected-building__actions">
          <button type="button" data-toggle-machine="${building.id}">${enabled ? "VYPNÚŤ" : "ZAPNÚŤ"}</button>
          <button type="button" data-repair-machine="${building.id}" ${durability >= 99.99 ? "disabled" : ""}>OPRAVIŤ</button>
          <button type="button" data-focus-machine="${building.id}">ZAMERAŤ NA MAPE</button>
        </div>
      </section>
    `;
  }

  function renderDrawer() {
    if (!panel || panel.classList.contains("hidden") || panel.style.display === "none") return;

    const { headerEl, scrollEl, footerEl } = ensureShell();
    panel.classList.toggle("management-drawer--research", activeTab === "research");

    const tabIcons = {"research":"<svg viewBox=\"0 0 24 24\"><path d=\"M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4\"/><circle cx=\"12\" cy=\"12\" r=\"7\"/></svg>","production":"<svg viewBox=\"0 0 24 24\"><path d=\"M4 20V9l8-5 8 5v11M8 20v-6h8v6M2 9l10-6 10 6\"/></svg>","energy":"<svg viewBox=\"0 0 24 24\"><path d=\"m13 2-9 12h7l-1 8 10-13h-7z\"/></svg>","logistics":"<svg viewBox=\"0 0 24 24\"><path d=\"M3 7h12M11 3l4 4-4 4M21 17H9m4-4-4 4 4 4\"/></svg>","storages":"<svg viewBox=\"0 0 24 24\"><path d=\"M3 7h18v14H3zM3 7l2-4h14l2 4M8 11h8M8 15h8\"/></svg>","drones":"<svg viewBox=\"0 0 24 24\"><path d=\"M12 9V4m-5 5-3-3m13 3 3-3M5 14h14l2 5H3z\"/><circle cx=\"12\" cy=\"13\" r=\"2\"/></svg>","orders":"<svg viewBox=\"0 0 24 24\"><path d=\"M7 3h10l4 4v14H3V3zM7 3v5h10V3M7 13h10M7 17h7\"/></svg>","expeditions":"<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 3v6m9 3h-6m-3 9v-6M3 12h6\"/></svg>","blueprints":"<svg viewBox=\"0 0 24 24\"><path d=\"M4 4h16v16H4zM4 9h16M9 4v16m6-16v16\"/></svg>","upgrades":"<svg viewBox=\"0 0 24 24\"><path d=\"M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1\"/><circle cx=\"12\" cy=\"12\" r=\"5\"/></svg>","overview":"<svg viewBox=\"0 0 24 24\"><path d=\"M3 20h18M5 17V8l7-5 7 5v9M9 17v-5h6v5\"/></svg>"};
    const tabsHtml = TABS.map((t) => `
        <button type="button" class="mgmt-nav__tab mgmt-nav__tab--${t.id}" data-mgmt-tab="${t.id}" aria-pressed="false">
          <span class="mgmt-nav__glyph" aria-hidden="true">${tabIcons[t.id] || tabIcons.overview}</span>
          <span class="mgmt-nav__label">${t.label}</span>
        </button>
      `).join("");

    const headerHtml = `
      <div class="mgmt-header__topline">
        <div class="mgmt-header__brand"><span class="mgmt-brand-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 3 28 10v12l-12 7L4 22V10zM16 3v26M4 10l12 7 12-7M4 22l12-5 12 5"/><circle cx="16" cy="16" r="3"/></svg></span><span class="mgmt-brand-copy"><strong>MANAŽMENT</strong></span></div>
        <button type="button" id="btn-close-mgmt" aria-label="Zavrieť manažment"><span>ZAVRIEŤ</span><b aria-hidden="true">×</b></button>
      </div>
      <nav class="mgmt-nav" aria-label="Sekcie manažmentu">
        ${tabsHtml}
      </nav>
    `;

    const tabBodyHtml =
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
        : activeTab === "colony"
        ? renderColonyTab()
        : activeTab === "drones"
        ? renderDronesTab()
        : activeTab === "blueprints"
        ? renderBlueprintsTab()
        : activeTab === "expeditions"
        ? renderExpeditionsTab()
        : renderPlaceholderTab(activeTab);
    const bodyHtml = renderSelectedBuildingContext() + tabBodyHtml;

    if (headerHtml !== lastHeaderHtml) {
      lastHeaderHtml = headerHtml;
      headerEl.innerHTML = headerHtml;

      // Let the browser handle touch scrolling natively for stable, direct finger tracking.
      const nav = headerEl.querySelector(".mgmt-nav");
      if (nav && !nav.dataset.scrollReady) {
        nav.dataset.scrollReady = "true";
        let mouseX = 0;
        let mouseLeft = 0;
        let mouseDown = false;
        nav.addEventListener("pointerdown", (event) => {
          if (event.pointerType !== "mouse" || event.button !== 0 || event.target.closest("button")) return;
          mouseDown = true;
          mouseX = event.clientX;
          mouseLeft = nav.scrollLeft;
          nav.setPointerCapture?.(event.pointerId);
        });
        nav.addEventListener("pointermove", (event) => {
          if (!mouseDown) return;
          nav.scrollLeft = mouseLeft - (event.clientX - mouseX);
        });
        const stopMouseDrag = () => { mouseDown = false; };
        nav.addEventListener("pointerup", stopMouseDrag);
        nav.addEventListener("pointercancel", stopMouseDrag);
        nav.addEventListener("wheel", (event) => {
          if (nav.scrollWidth > nav.clientWidth && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
            nav.scrollLeft += event.deltaY;
            event.preventDefault();
          }
        }, { passive: false });
      }

      headerEl.querySelector("#btn-close-mgmt")?.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeDrawer();
      });

    }

    if (activeTab !== "research") footerEl.hidden = true;

    // Keep the navigation DOM stable while changing tabs. Replacing the whole
    // header on every selection caused pointer targets to detach mid-click.
    headerEl.querySelectorAll("[data-mgmt-tab]").forEach((btn) => {
      const isActive = btn.getAttribute("data-mgmt-tab") === activeTab;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    const tabChanged = lastRenderedTab !== activeTab;
    if (bodyHtml !== lastBodyHtml || tabChanged) {
      const prevScrollTop = tabChanged ? 0 : scrollEl.scrollTop;
      lastBodyHtml = bodyHtml;
      lastRenderedTab = activeTab;
      scrollEl.innerHTML = bodyHtml;
      const researchFooter = scrollEl.querySelector(".research-legend");
      footerEl.innerHTML = "";
      if (activeTab === "research" && researchFooter) {
        footerEl.appendChild(researchFooter);
        footerEl.hidden = false;
      } else {
        footerEl.hidden = true;
      }
      scrollEl.scrollTop = prevScrollTop;



      scrollEl.querySelectorAll("[data-mgmt-upgrade]").forEach((btn) => {
        btn.addEventListener("click", () => {
          buyUpgrade(state, btn.getAttribute("data-mgmt-upgrade"));
          renderDrawer();
        });
      });

      scrollEl.querySelector("[data-drone-buy]")?.addEventListener("click", () => { purchaseServiceDrone(state); renderDrawer(); });
      scrollEl.querySelectorAll("[data-drone-mode]").forEach((select) => select.addEventListener("change", () => {
        const droneId = select.getAttribute("data-drone-mode");
        const drone = state.drones?.units?.find(d => d.id === droneId);
        if (!drone) return;
        drone.mode = ["logistics","supply","colony_supply"].includes(select.value) ? select.value : "repair";
        drone.targetBuildingId = null; drone.sourceStorageId = null; drone.itemId = null; drone.timer = 0;
        if (drone.mode === "colony_supply") drone.itemId = "ration_pack";
        renderDrawer();
      }));
      scrollEl.querySelectorAll("[data-drone-item]").forEach((select) => select.addEventListener("change", () => {
        const droneId = select.getAttribute("data-drone-item");
        const sourceId = scrollEl.querySelector("[data-drone-storage=\"" + droneId + "\"]")?.value;
        assignLogisticsDrone(state, droneId, sourceId, select.value); renderDrawer();
      }));
      scrollEl.querySelectorAll("[data-drone-storage]").forEach((select) => select.addEventListener("change", () => {
        const droneId = select.getAttribute("data-drone-storage");
        const drone = state.drones?.units?.find(d => d.id === droneId);
        if (drone?.mode === "logistics") {
          const itemId = scrollEl.querySelector("[data-drone-item=\"" + droneId + "\"]")?.value;
          if (itemId) assignLogisticsDrone(state, droneId, select.value, itemId); else renderDrawer();
        } else if (drone?.mode === "supply") {
          const itemId = scrollEl.querySelector("[data-drone-supply-item=\"" + droneId + "\"]")?.value;
          const targetId = scrollEl.querySelector("[data-drone-supply-target=\"" + droneId + "\"]")?.value;
          if (itemId && targetId) assignProductionDrone(state, droneId, select.value, targetId, itemId); else renderDrawer();
        } else if (drone?.mode === "colony_supply") {
          assignColonySupplyDrone(state, droneId, select.value); renderDrawer();
        }
      }));

      scrollEl.querySelectorAll("[data-drone-supply-item]").forEach(select => select.addEventListener("change", () => {
        const droneId = select.getAttribute("data-drone-supply-item");
        const storageId = scrollEl.querySelector('[data-drone-storage="' + droneId + '"]')?.value;
        const targetId = scrollEl.querySelector('[data-drone-supply-target="' + droneId + '"]')?.value;
        assignProductionDrone(state, droneId, storageId, targetId, select.value);
        renderDrawer();
      }));
      scrollEl.querySelectorAll("[data-drone-supply-target]").forEach(select => select.addEventListener("change", () => {
        const droneId = select.getAttribute("data-drone-supply-target");
        const storageId = scrollEl.querySelector('[data-drone-storage="' + droneId + '"]')?.value;
        const itemId = scrollEl.querySelector('[data-drone-supply-item="' + droneId + '"]')?.value;
        if (itemId) assignProductionDrone(state, droneId, storageId, select.value, itemId); else renderDrawer();
      }));
      scrollEl.querySelectorAll("[data-drone-target]").forEach((select) => select.addEventListener("change", () => { assignServiceDrone(state, select.getAttribute("data-drone-target"), select.value || null); renderDrawer(); }));
      scrollEl.querySelector("[data-blueprint-save]")?.addEventListener("click", () => { saveFactoryBlueprint(state, scrollEl.querySelector("[data-blueprint-name]")?.value); renderDrawer(); });
      scrollEl.querySelectorAll("[data-blueprint-deploy]").forEach((button) => button.addEventListener("click", () => {
        const id = button.getAttribute("data-blueprint-deploy");
        const x = Number(scrollEl.querySelector("[data-blueprint-x='" + id + "']")?.value);
        const y = Number(scrollEl.querySelector("[data-blueprint-y='" + id + "']")?.value);
        deployFactoryBlueprint(state, id, x, y);
        renderDrawer();
      }));

      scrollEl.querySelectorAll("[data-expedition-start]").forEach((btn) => btn.addEventListener("click", () => {
        startExpedition(state, btn.getAttribute("data-expedition-start"));
        renderDrawer();
      }));
      scrollEl.querySelector("[data-expedition-claim]")?.addEventListener("click", () => {
        claimExpeditionReward(state);
        renderDrawer();
      });

      scrollEl.querySelectorAll("[data-colonist-workplace]").forEach((select) => select.addEventListener("change", () => { assignColonistWorkplace(state, select.getAttribute("data-colonist-workplace"), select.value); renderDrawer(); }));
      scrollEl.querySelectorAll("[data-colonist-role]").forEach((select) => {
        select.addEventListener("change", () => {
          assignColonistProfession(state, select.getAttribute("data-colonist-role"), select.value);
          renderDrawer();
        });
      });
      scrollEl.querySelector("[data-colony-expand]")?.addEventListener("click", () => {
        expandColonyHousing(state);
        renderDrawer();
      });
      scrollEl.querySelector("[data-colony-recruit]")?.addEventListener("click", () => {
        recruitColonist(state);
        renderDrawer();
      });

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
          markOrderCompleted(state, o.id);
          state.statusMessage = `Zákazka splnená: +${o.reward} CR`;
          renderDrawer();
        });
      });

      scrollEl.querySelector("[data-clear-selected-building]")?.addEventListener("click", () => {
        state.selectedBuildingId = null;
        state._explicitBuildingSelect = false;
        renderDrawer();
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

      scrollEl.querySelectorAll("[data-split-filter]").forEach((select) => {
        const splitter = state.placedBuildings?.find((b) => b.id === select.getAttribute("data-split-filter"));
        if (!splitter) return;
        select.value = splitter.splitFilter || "";
        select.addEventListener("change", () => {
          if (setSplitterFilter(state, splitter.id, select.value)) renderDrawer();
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

  function openBuildingDetails(buildingId) {
    const building = (state?.placedBuildings || []).find((item) => item.id === buildingId);
    if (!building) return false;
    const productionTypes = ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"];
    detailMachineId = productionTypes.includes(building.type) ? buildingId : null;
    activeTab = productionTypes.includes(building.type) ? "production" : "overview";
    openDrawer();
    return true;
  }

  return {
    openDrawer,
    closeDrawer,
    openBuildingDetails,
    refreshDrawer: renderDrawer,
    isOpen: () => Boolean(panel) && !panel.classList.contains("hidden") && panel.style.display !== "none"
  };
}
