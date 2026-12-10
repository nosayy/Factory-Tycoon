import { ITEMS, SMELTER_RECIPES, ASSEMBLER_RECIPES, STARTER_CONFIG, MANUAL_CRAFT_RECIPES } from "../Data/items.js";
import { RESEARCH_NODES } from "../Data/research.js";
import { getTotalCarried } from "../Core/state.js";
import {
  addToInventory,
  removeFromInventory,
  getActiveLaunchRequirement,
  deliverToLaunchPad
} from "../Core/logistics.js";
import { cycleAssemblerRecipe, craftManualRecipe, unlockResearch, discoverRuin, startExpedition, claimExpeditionReward, EXPEDITION_MISSIONS } from "../Core/simulation.js";

const QTY_OPTIONS = [1, 5, 10, "all"];

export function setupTransferModal(state) {
  const modal = document.getElementById("transfer-modal");
  let selectedQty = "all";
  let currentTarget = null;
  let lastHeaderHtml = "";
  let lastBodyHtml = "";
  let lastTargetKey = "";

  function setOverlaysHidden(hidden) {
    const ids = [
      "joystick-zone",
      "btn-action",
      "hud-controls",
      "tutorial-box",
      "build-submenu",
      "hud-bottom"
    ];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (hidden) {
        if (!("prevDisplay" in el.dataset)) {
          el.dataset.prevDisplay = el.style.display || "";
        }
        el.style.display = "none";
      } else if ("prevDisplay" in el.dataset) {
        el.style.display = el.dataset.prevDisplay;
        delete el.dataset.prevDisplay;
      }
    }
  }

  function ensureShell() {
    let headerEl = modal.querySelector("#transfer-header");
    let scrollEl = modal.querySelector("#transfer-scroll-body");
    if (!headerEl || !scrollEl) {
      modal.innerHTML = `<div id="transfer-header"></div><div id="transfer-scroll-body"></div>`;
      headerEl = modal.querySelector("#transfer-header");
      scrollEl = modal.querySelector("#transfer-scroll-body");
    }
    return { headerEl, scrollEl };
  }

  function closeModal() {
    if (!modal) return;
    currentTarget = null;
    lastHeaderHtml = "";
    lastBodyHtml = "";
    lastTargetKey = "";
    modal.classList.add("hidden");
    modal.style.display = "none";
    modal.innerHTML = "";
    setOverlaysHidden(false);
  }

  function openModal(target) {
    if (!modal || !target) return;
    currentTarget = target;
    lastHeaderHtml = "";
    lastBodyHtml = "";
    lastTargetKey = "";
    modal.classList.remove("hidden");
    modal.style.display = "flex";
    setOverlaysHidden(true);
    render();
  }

  function isOpen() {
    return Boolean(modal) && !modal.classList.contains("hidden") && modal.style.display !== "none";
  }

  function resolveAmount(avail, maxCap = Infinity) {
    const cap = Math.max(0, Math.min(avail, maxCap));
    if (selectedQty === "all") return cap;
    return Math.min(cap, Number(selectedQty) || 1);
  }

  function getLiveTargetBuilding() {
    const bId = currentTarget?.building?.id;
    if (!bId) return currentTarget?.building || null;
    return (state.placedBuildings || []).find((x) => x.id === bId) || null;
  }

  function render() {
    if (!isOpen() || !currentTarget) return;

    const p = state.player || {};
    const inv = p.inventory || {};
    const store = state.hub?.storage || {};
    const carried = getTotalCarried(p);
    const carryMax = Number(p.carryMax) || STARTER_CONFIG.carryMax || 12;
    const freeBag = Math.max(0, carryMax - carried);
    const kind = currentTarget.kind;
    const isCoopClient = window.coopManager?.role === "client";

    if (kind === "launchPad" && state.launchPad?.completed) {
      closeModal();
      return;
    }

    let liveBuilding = null;
    if (kind === "storage" || kind === "assembler" || kind === "nuclear_reactor") {
      liveBuilding = getLiveTargetBuilding();
      if (!liveBuilding) {
        closeModal();
        return;
      }
      currentTarget.building = liveBuilding;
    }

    const qtyBar = QTY_OPTIONS.map((opt) => {
      const active = selectedQty === opt;
      const label = opt === "all" ? "VŠETKO" : `${opt}×`;
      return `<button type="button" data-qty-opt="${opt}" style="flex:1;border-radius:8px;border:1px solid ${active ? "#7dd3fc" : "#475569"};background:${active ? "#0369a1" : "#1e293b"};color:#fff;font-weight:700;cursor:pointer;">${label}</button>`;
    }).join("");

    let title = "PRESUN SUROVÍN";
    let subtitle = `Batoh: ${carried} / ${carryMax}`;
    let sectionsHtml = "";

    if (kind === "hub" || kind === "storage") {
      const isHub = kind === "hub";
      const boxObj = isHub ? state.hub : liveBuilding;
      boxObj.storage = boxObj.storage || {};
      const store = boxObj.storage;
      const maxStore = isHub ? Infinity : 100;
      const storeTotal = Object.values(store).reduce((s, n) => s + (Number(n) || 0), 0);
      title = isHub ? "HUB — CENTRÁLNY SKLAD" : `SKLAD (${boxObj.x}, ${boxObj.y})`;
      subtitle = isHub
        ? `Batoh: ${carried}/${carryMax} • Kredity: ${state.credits} CR`
        : `Sklad: ${storeTotal}/${maxStore} • Batoh: ${carried}/${carryMax}`;

      const bagRows = Object.entries(inv)
        .filter(([, q]) => (Number(q) || 0) > 0)
        .map(([itemId, q]) => {
          const amt = resolveAmount(q, isHub ? Infinity : maxStore - storeTotal);
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
            <span><strong>${ITEMS[itemId]?.name || itemId}</strong> (${q} ks)</span>
            <button type="button" data-put-item="${itemId}" ${amt > 0 ? "" : "disabled"} style="padding:0 12px;border-radius:8px;border:1px solid #38bdf8;background:${amt > 0 ? "#0369a1" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">VLOŽIŤ ${amt}×</button>
          </div>`;
        }).join("");

      const storeRows = Object.entries(store)
        .filter(([, q]) => (Number(q) || 0) > 0)
        .map(([itemId, q]) => {
          const amt = resolveAmount(q, freeBag);
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
            <span><strong>${ITEMS[itemId]?.name || itemId}</strong> (${q} ks)</span>
            <button type="button" data-take-item="${itemId}" ${amt > 0 ? "" : "disabled"} style="padding:0 12px;border-radius:8px;border:1px solid #4ade80;background:${amt > 0 ? "#15803d" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">VYBRAŤ ${amt}×</button>
          </div>`;
        }).join("");

      let chapter0Card = "";
      if (isHub && !state.research?.unlocked?.basic_automation) {
        const autoNode = RESEARCH_NODES.basic_automation;
        if (autoNode) {
          const canUnlockAuto = Object.entries(autoNode.cost).every(
            ([k, q]) => (Number(store[k]) || 0) + (Number(inv[k]) || 0) >= q
          );
          const progLines = Object.entries(autoNode.cost)
            .map(([k, q]) => {
              const avail = (Number(store[k]) || 0) + (Number(inv[k]) || 0);
              return `<span>${ITEMS[k]?.name || k}: <strong style="color:${avail >= q ? "#4ade80" : "#fde047"};">${Math.min(avail, q)}/${q}</strong></span>`;
            })
            .join(" • ");
          chapter0Card = `
            <div style="background:#1e293b;border:1px solid #facc15;border-radius:10px;padding:10px;">
              <div style="color:#fde047;font-weight:800;margin-bottom:4px;">KAPITOLA 0 — ${autoNode.name}</div>
              <div style="color:#cbd5e1;font-size:11px;margin-bottom:6px;">${autoNode.desc}</div>
              <div style="font-size:11px;margin-bottom:8px;">${progLines}</div>
              <button type="button" data-hub-unlock="${autoNode.id}" ${canUnlockAuto ? "" : "disabled"} style="width:100%;padding:0 12px;border-radius:8px;border:1px solid ${canUnlockAuto ? "#4ade80" : "#475569"};background:${canUnlockAuto ? "#15803d" : "#334155"};color:#fff;font-weight:800;cursor:pointer;">
                ODOMKNÚŤ AUTOMATIZÁCIU (+${autoNode.rewardCredits || 150} CR)
              </button>
            </div>
          `;
        }
      }

      let hubCraftCard = "";
      if (isHub) {
        const craftRows = Object.values(MANUAL_CRAFT_RECIPES).map((rec) => {
          let fromBag = 0;
          const canInputs = Object.entries(rec.inputs).every(([k, q]) => {
            const bagHave = Number(inv[k]) || 0;
            const hubHave = Number(store[k]) || 0;
            fromBag += Math.min(bagHave, q);
            return bagHave + hubHave >= q;
          });
          const spaceOk = carried - fromBag + (rec.outputQty || 1) <= carryMax;
          const canCraft = canInputs && spaceOk;
          const reqLabel = Object.entries(rec.inputs)
            .map(([k, q]) => `${ITEMS[k]?.name || k}: ${(Number(inv[k]) || 0) + (Number(store[k]) || 0)}/${q}`)
            .join(", ");
          const btnText = !spaceOk && canInputs ? "PLNÝ BATOH" : `VYROBIŤ +${rec.outputQty || 1}×`;
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
            <span><strong>${ITEMS[rec.output]?.name || rec.name}</strong><br><small style="color:#94a3b8;">${reqLabel}</small></span>
            <button type="button" data-hub-manual-craft="${rec.id}" ${canCraft ? "" : "disabled"} style="padding:0 12px;border-radius:8px;border:1px solid ${canCraft ? "#38bdf8" : "#475569"};background:${canCraft ? "#0369a1" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">${btnText}</button>
          </div>`;
        }).join("");
        hubCraftCard = `
          <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
            <div style="color:#fde047;font-weight:700;margin-bottom:6px;">RUČNÁ VÝROBA (BATOH + HUB)</div>
            ${craftRows}
          </div>
        `;
      }

      sectionsHtml = `
        ${chapter0Card}
        ${hubCraftCard}
        <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
          <div style="color:#7dd3fc;font-weight:700;margin-bottom:6px;">Z BATOHA DO SKLADU</div>
          ${bagRows || '<div style="color:#94a3b8;">Batoh je prázdny.</div>'}
        </div>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
          <div style="color:#4ade80;font-weight:700;margin-bottom:6px;">ZO SKLADU DO BATOHA</div>
          ${storeRows || '<div style="color:#94a3b8;">Sklad je prázdny.</div>'}
        </div>
      `;
    } else if (kind === "market") {
      title = "VÝKUPŇA SUROVÍN";
      subtitle = `Predaj materiálov za kredity • Batoh: ${carried}/${carryMax} • Stav účtu: ${state.credits} CR`;
      const sellRows = Object.entries(inv)
        .filter(([, q]) => (Number(q) || 0) > 0)
        .map(([itemId, q]) => {
          const amt = resolveAmount(q);
          const price = ITEMS[itemId]?.sellPrice || 10;
          const earn = amt * price;
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #334155;">
            <span><strong>${ITEMS[itemId]?.name || itemId}</strong><br><small style="color:#94a3b8;">${q} ks v batohu • ${price} CR / ks</small></span>
            <button type="button" data-sell-item="${itemId}" ${amt > 0 ? "" : "disabled"} style="padding:7px 10px;border-radius:8px;border:1px solid #4ade80;background:${amt > 0 ? "#15803d" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">PREDAŤ ${amt}×<br>+${earn} CR</button>
          </div>`;
        }).join("");
      sectionsHtml = `
        <div style="background:#172554;border:1px solid #0e7490;border-radius:10px;padding:10px;">
          <div style="color:#67e8f9;font-weight:800;margin-bottom:5px;">AKO FUNGUJE VÝKUPŇA?</div>
          <div style="color:#cbd5e1;font-size:12px;line-height:1.5;">Sem prines rudy, ingoty alebo vyrobené súčiastky. Vyber materiál a predaj ho za uvedenú cenu v CR za kus. Expedície sa vybavujú v samostatnej budove.</div>
        </div>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
          <div style="color:#4ade80;font-weight:700;margin-bottom:6px;">MATERIÁLY V BATOHU</div>
          ${sellRows || '<div style="color:#94a3b8;">Batoh je prázdny. Vyťaž suroviny a vráť sa sem na predaj.</div>'}
        </div>
      `;
    } else if (kind === "expedition") {
      title = "EXPEDIČNÉ CENTRUM";
      subtitle = `Batoh: ${carried}/${carryMax} • Kredity: ${state.credits} CR`;
      const mission = state.expeditionPad?.mission || { status: "idle", remaining: 0, completedRuns: 0 };
      const missionStatus = mission.status === "active"
        ? `Tím je v teréne. Zostáva približne ${Math.ceil(mission.remaining)} s herného času.`
        : mission.status === "ready" ? "Tím sa vrátil. Návratová zásielka čaká na prevzatie."
        : "Vyžaduje Štartovací modul, Termálnu ochranu a 2 archívne dáta.";
      const missionCards = Object.values(EXPEDITION_MISSIONS).map((config) => {
        const canPay = Object.entries(config.costs).every(([item, qty]) =>
          (Number(inv[item]) || 0) + (Number(store[item]) || 0) >= qty
        );
        const biomeReady = !config.requiredBiome || (state.zones || []).some((zone) => zone.unlocked && zone.biome === config.requiredBiome);
        const prerequisites = state.launchPad?.completed && state.research?.unlocked?.thermal_suit &&
          (Number(state.research?.archaeologyData) || 0) >= 2 && biomeReady;
        const canLaunch = prerequisites && canPay && mission.status === "idle" && !isCoopClient;
        const costsText = Object.entries(config.costs).map(([id, qty]) => `${qty}× ${ITEMS[id]?.name || id}`).join(" + ");
        const rewardsText = Object.entries(config.rewards).map(([id, qty]) => `${qty}× ${ITEMS[id]?.name || id}`).join(", ");
        const riskText = config.weatherRisk.join("/") + " môže znížiť náklad o " + Math.round(config.riskLoss * 100) + "%";
        const selected = mission.missionId === config.id;
        const buttonText = mission.status === "active" && selected ? "TÍM JE V TERÉNE" : mission.status === "ready" ? "ČAKÁ NA NÁVRAT" : `VYSLAŤ — ${config.duration} s`;
        return `<div style="background:#172554;border:1px solid ${selected ? "#fbbf24" : "#3b82f6"};border-radius:10px;padding:10px;margin-bottom:8px;">
          <div style="color:#93c5fd;font-weight:700;margin-bottom:5px;">${config.name}</div>
          <div style="color:#cbd5e1;font-size:12px;line-height:1.45;margin-bottom:6px;">${config.description}</div>
          <div style="color:#cbd5e1;font-size:12px;margin-bottom:4px;">Náklady: ${costsText}</div>
          <div style="color:#4ade80;font-size:12px;margin-bottom:4px;">Odmena: ${rewardsText} + ${config.credits} CR${config.archaeologyData ? " + " + config.archaeologyData + " archívne dáta" : ""}</div>
          <div style="color:#fbbf24;font-size:11px;margin-bottom:8px;">Riziko počasia: ${riskText}.</div>
          <button type="button" data-start-expedition="${config.id}" ${canLaunch ? "" : "disabled"} style="padding:8px 12px;border-radius:8px;border:1px solid ${canLaunch ? "#38bdf8" : "#475569"};background:${canLaunch ? "#0369a1" : "#334155"};color:#fff;font-weight:700;opacity:${canLaunch ? "1" : ".65"};">${buttonText}</button>
        </div>`;
      }).join("");
      const missionAction = mission.status === "ready"
        ? `<button type="button" data-claim-expedition ${isCoopClient ? "disabled" : ""} style="padding:8px 12px;border-radius:8px;border:1px solid #fbbf24;background:#92400e;color:#fff;font-weight:700;">PREVZIAŤ NÁVRATOVÚ ZÁSIELKU</button>`
        : mission.status === "active" ? `<span style="color:#fbbf24;font-weight:700;">EXPEDÍCIA PREBIEHA</span>` : "";
      const missionCard = `
        <div style="background:#0f172a;border:1px solid #334155;border-radius:10px;padding:10px;margin-bottom:10px;">
          <div style="color:#93c5fd;font-weight:700;margin-bottom:6px;">VÝPRAVY A PRIESKUM</div>
          <div style="color:#94a3b8;font-size:12px;margin-bottom:8px;">${missionStatus} • Dokončené výpravy: ${Number(mission.completedRuns) || 0}</div>
          ${missionAction}
        </div>
        ${missionCards}
      `;
      sectionsHtml = missionCard;
    } else if (kind === "ruin") {
      const ruin = (state.ruins || []).find((item) => item.id === currentTarget.ruin?.id);
      if (!ruin || ruin.discovered) { closeModal(); return; }
      const biomeNames = {
        rustlands: "Planina železnej hrdze",
        copper_dunes: "Medené duny",
        silicon_highlands: "Kremíkové výšiny",
        carbon_basin: "Uhoľná panva",
        volcanic_rift: "Vulkanická roklina"
      };
      title = "RUINA — " + ruin.name;
      subtitle = (biomeNames[ruin.biome] || "AETHEL-4") + " • Vyber jednu nevratnú možnosť";
      const salvageName = ITEMS[ruin.salvageItem]?.name || ruin.salvageItem;
      const surveyCredits = Math.round(ruin.rewardCredits * 1.5);
      const biomeBriefings = {
        rustlands: "Ťažiarne železnej rudy pracujú o 10 % rýchlejšie. Spevnené servisné pásy zrýchľujú pohyb o 8 %.",
        copper_dunes: "Ťažiarne medi pracujú o 15 % rýchlejšie. Exponované pieskové koridory spomaľujú pohyb o 10 %.",
        silicon_highlands: "Ťažiarne kremíkovej rudy pracujú o 15 % rýchlejšie. Rezonančné platne zrýchľujú pohyb o 12 %.",
        carbon_basin: "Ropné ťažiarne pracujú o 20 % rýchlejšie. Mäkké rašeliniská spomaľujú pohyb o 18 %.",
        volcanic_rift: state.research?.unlocked?.thermal_suit
          ? "Ťažiarne titánu, kryštálov a uránu pracujú o 15 % rýchlejšie. Termálny oblek neutralizuje horúčavu rokliny a umožňuje bezpečný pohyb."
          : "Ťažiarne titánu, kryštálov a uránu pracujú o 15 % rýchlejšie. Bez termálnej ochrany je pohyb v roklíne o 28 % pomalší; výskum Termálny oblek tento postih odstráni."
      };
      const biomeBriefing = biomeBriefings[ruin.biome] || "Preskúmaj terén a sleduj miestne ložiská.";
      sectionsHtml =
        '<div style="background:#1e293b;border:1px solid #475569;border-radius:10px;padding:12px;"><strong>ARCHÍVNY ZÁZNAM</strong><p style="color:#cbd5e1;font-size:12px;line-height:1.5;">' + ruin.lore + '</p><small style="color:#94a3b8;">Lokalita: ' + (biomeNames[ruin.biome] || "Neznámy bióm") + '</small></div>' +
        '<div style="background:#172b2b;border:1px solid #2dd4bf;border-radius:10px;padding:12px;"><strong style="color:#99f6e4;">TERÉNNY SPRIEVODCA</strong><p style="color:#cbd5e1;font-size:12px;line-height:1.5;">' + biomeBriefing + '</p></div>' +
        '<div style="background:#172554;border:1px solid #60a5fa;border-radius:10px;padding:12px;"><strong style="color:#93c5fd;">OBNOVA MATERIÁLU</strong><p style="color:#cbd5e1;font-size:12px;">Získaš <strong>' + ruin.salvageQuantity + "× " + salvageName + "</strong> do HUB-u a <strong>" + ruin.rewardCredits + ' CR</strong>. Vhodné, ak potrebuješ suroviny pre výrobu.</p><button type="button" data-ruin-choice="recover" ' + (isCoopClient ? "disabled" : "") + '>ZABEZPEČIŤ ZÁSOBY</button></div>' +
        '<div style="background:#1c1917;border:1px solid #d97706;border-radius:10px;padding:12px;"><strong style="color:#fbbf24;">VEDECKÝ PRIESKUM</strong><p style="color:#cbd5e1;font-size:12px;">Získaš <strong>1 archívny dátový záznam</strong> pre výskum a <strong>' + surveyCredits + ' CR</strong>, ale bez materiálovej koristi.</p><button type="button" data-ruin-choice="survey" ' + (isCoopClient ? "disabled" : "") + '>VYKONAŤ VEDECKÝ SKEN</button></div>' +
        '<p style="color:#fbbf24;font-size:11px;text-align:center;">Rozhodnutie je trvalé. Túto ruinu už nebude možné preskúmať druhýkrát.</p>' +
        (isCoopClient ? '<p style="color:#fca5a5;font-size:11px;">V kooperácii musí voľbu potvrdiť hostiteľ.</p>' : '');
    } else if (kind === "furnace") {
      const f = state.furnaceSite;
      title = "CENTRÁLNA PEC";
      const inMap = [
        ["iron_ore", "inputOre"],
        ["copper_ore", "inputCopperOre"],
        ["silicon_ore", "inputSiliconOre"]
      ];
      const outMap = [
        ["iron_ingot", "outputIngot"],
        ["copper_ingot", "outputCopperIngot"],
        ["silicon_wafer", "outputSiliconWafer"]
      ];

      const putRows = inMap.map(([itemId, prop]) => {
        const have = Number(inv[itemId]) || 0;
        const amt = resolveAmount(have);
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
          <span><strong>${ITEMS[itemId]?.name || itemId}</strong> (v peci: ${f[prop] || 0}, batoh: ${have})</span>
          <button type="button" data-furnace-put="${itemId}" ${amt > 0 ? "" : "disabled"} style="padding:0 12px;border-radius:8px;border:1px solid #fb923c;background:${amt > 0 ? "#c2410c" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">VLOŽIŤ ${amt}×</button>
        </div>`;
      }).join("");

      const takeRows = outMap.map(([itemId, prop]) => {
        const avail = Number(f[prop]) || 0;
        const amt = resolveAmount(avail, freeBag);
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
          <span><strong>${ITEMS[itemId]?.name || itemId}</strong> (hotové: ${avail})</span>
          <button type="button" data-furnace-take="${itemId}" ${amt > 0 ? "" : "disabled"} style="padding:0 12px;border-radius:8px;border:1px solid #4ade80;background:${amt > 0 ? "#15803d" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">VYBRAŤ ${amt}×</button>
        </div>`;
      }).join("");

      sectionsHtml = `
        <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
          <div style="color:#fdba74;font-weight:700;margin-bottom:6px;">VLOŽIŤ RUDU DO PECE</div>
          ${putRows}
        </div>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
          <div style="color:#4ade80;font-weight:700;margin-bottom:6px;">VYBRAŤ HOTOVÉ INGOTY</div>
          ${takeRows}
        </div>
      `;
    } else if (kind === "assembler") {
      const b = liveBuilding;
      b.inputs = b.inputs || {};
      b.outputs = b.outputs || {};
      const rec = ASSEMBLER_RECIPES[b.recipeId || "wire_coil"];
      title = `LIS (${b.x}, ${b.y})`;
      subtitle = `Recept: ${rec?.name || b.recipeId} • Batoh: ${carried}/${carryMax}`;

      const inRows = Object.keys(rec?.inputs || {}).map((itemId) => {
        const have = Number(inv[itemId]) || 0;
        const amt = resolveAmount(have);
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
          <span><strong>${ITEMS[itemId]?.name || itemId}</strong> (v lise: ${b.inputs[itemId] || 0}, batoh: ${have})</span>
          <button type="button" data-asm-put="${itemId}" ${amt > 0 ? "" : "disabled"} style="padding:0 12px;border-radius:8px;border:1px solid #38bdf8;background:${amt > 0 ? "#0369a1" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">VLOŽIŤ ${amt}×</button>
        </div>`;
      }).join("");

      const outRows = Object.entries(b.outputs)
        .filter(([, q]) => (Number(q) || 0) > 0)
        .map(([itemId, avail]) => {
          const amt = resolveAmount(avail, freeBag);
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
            <span><strong>${ITEMS[itemId]?.name || itemId}</strong> (hotové: ${avail})</span>
            <button type="button" data-asm-take="${itemId}" ${amt > 0 ? "" : "disabled"} style="padding:0 12px;border-radius:8px;border:1px solid #4ade80;background:${amt > 0 ? "#15803d" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">VYBRAŤ ${amt}×</button>
          </div>`;
        }).join("");

      sectionsHtml = `
        <button type="button" id="btn-modal-cycle-recipe" style="border-radius:8px;border:1px solid #38bdf8;background:#0369a1;color:#fff;font-weight:700;cursor:pointer;">ZMENIŤ RECEPTÚRU (vráti vstupy do HUB-u)</button>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
          <div style="color:#7dd3fc;font-weight:700;margin-bottom:6px;">VLOŽIŤ SUROVINY DO LISU</div>
          ${inRows}
        </div>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
          <div style="color:#4ade80;font-weight:700;margin-bottom:6px;">VYBRAŤ VÝROBKY Z LISU</div>
          ${outRows || '<div style="color:#94a3b8;">Výstup je prázdny.</div>'}
        </div>
      `;
    } else if (kind === "nuclear_reactor") {
      const b = liveBuilding;
      b.inputs = b.inputs || {};
      title = `JADROVÝ REAKTOR (${b.x}, ${b.y})`;
      const accepted = ["uranium_cell", "crystal_capacitor"];
      subtitle = `Články: ${Number(b.inputs.uranium_cell) || 0} • Kondenzátor: ${Number(b.inputs.crystal_capacitor) || 0} • Batoh: ${carried}/${carryMax}`;
      const rows = accepted.map((itemId) => {
        const have = Number(inv[itemId]) || 0;
        const total = Object.values(b.inputs).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
        const amt = resolveAmount(have, Math.max(0, 12 - total));
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
          <span><strong>${ITEMS[itemId]?.name || itemId}</strong> (v reaktore: ${Number(b.inputs[itemId]) || 0}, batoh: ${have})</span>
          <button type="button" data-reactor-put="${itemId}" ${amt > 0 ? "" : "disabled"} style="padding:0 12px;border-radius:8px;border:1px solid #4ade80;background:${amt > 0 ? "#15803d" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">VLOŽIŤ ${amt}×</button>
        </div>`;
      }).join("");
      sectionsHtml = `
        <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
          <div style="color:#4ade80;font-weight:700;margin-bottom:6px;">PALIVO A STABILIZÁCIA REAKTORA</div>
          ${rows}
          <div style="color:#94a3b8;font-size:11px;margin-top:8px;">Kondenzátor sa používa opakovane. Reaktor spotrebúva jeden uránový článok za 30 sekúnd.</div>
        </div>
      `;
    } else if (kind === "launchPad") {
      const { phase, missing } = getActiveLaunchRequirement(state);
      title = `ŠTARTOVACÍ MODUL — ${phase.title}`;
      subtitle = `Odmena: +${phase.rewardCredits} CR • Batoh: ${carried}/${carryMax}`;

      const rows = Object.entries(phase.requirements).map(([itemId, req]) => {
        const done = state.launchPad?.delivered?.[itemId] || 0;
        const need = missing[itemId] || 0;
        const have = Number(inv[itemId]) || 0;
        const amt = resolveAmount(have, need);
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #334155;">
          <span><strong>${ITEMS[itemId]?.name || itemId}</strong> (${done}/${req} • batoh: ${have})</span>
          <button type="button" data-launch-put="${itemId}" ${amt > 0 ? "" : "disabled"} style="padding:0 12px;border-radius:8px;border:1px solid #c084fc;background:${amt > 0 ? "#7e22ce" : "#334155"};color:#fff;font-weight:700;cursor:pointer;">DOPLNIŤ ${amt}×</button>
        </div>`;
      }).join("");

      sectionsHtml = `
        <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px;">
          <div style="color:#d8b4fe;font-weight:700;margin-bottom:6px;">POŽIADAVKY FÁZY</div>
          ${rows}
        </div>
      `;
    }

    const { headerEl, scrollEl } = ensureShell();
    const headerHtml = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong style="color:#7dd3fc;">${title}</strong>
          <div style="color:#94a3b8;font-size:11px;">${subtitle}</div>
        </div>
        <button type="button" id="btn-close-transfer" style="padding:0 12px;border-radius:8px;border:1px solid #94a3b8;background:#334155;color:#fff;font-weight:700;cursor:pointer;">ZAVRIEŤ</button>
      </div>

      <div style="display:flex;gap:6px;">${qtyBar}</div>
    `;

    if (headerHtml !== lastHeaderHtml) {
      lastHeaderHtml = headerHtml;
      headerEl.innerHTML = headerHtml;

      headerEl.querySelector("#btn-close-transfer")?.addEventListener("click", (e) => {
        e.preventDefault();
        closeModal();
      });

      headerEl.querySelectorAll("[data-qty-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.getAttribute("data-qty-opt");
          selectedQty = val === "all" ? "all" : Number(val);
          render();
        });
      });
    }

    const targetKey = `${kind}:${liveBuilding?.id || ""}`;
    const targetChanged = lastTargetKey !== targetKey;
    if (sectionsHtml !== lastBodyHtml || targetChanged) {
      const prevScrollTop = targetChanged ? 0 : scrollEl.scrollTop;
      lastBodyHtml = sectionsHtml;
      lastTargetKey = targetKey;
      scrollEl.innerHTML = sectionsHtml;
      scrollEl.scrollTop = prevScrollTop;

      scrollEl.querySelectorAll("[data-hub-unlock]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nodeId = btn.getAttribute("data-hub-unlock");
          if (!nodeId) return;
          unlockResearch(state, nodeId);
          render();
        });
      });

      scrollEl.querySelectorAll("[data-hub-manual-craft]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const recId = btn.getAttribute("data-hub-manual-craft");
          if (!recId) return;
          craftManualRecipe(state, recId, true);
          render();
        });
      });

      scrollEl.querySelectorAll("[data-put-item]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-put-item");
          const boxObj = kind === "hub" ? state.hub : liveBuilding;
          const storeTotal = Object.values(boxObj.storage || {}).reduce((s, n) => s + (Number(n) || 0), 0);
          const cap = kind === "hub" ? Infinity : 100 - storeTotal;
          const have = inv[itemId] || 0;
          const amt = resolveAmount(have, cap);
          if (amt <= 0) return;
          if (isCoopClient) {
            if (window.coopManager.isPending("transfer")) return;
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: kind,
              mode: "put",
              itemId,
              qty: amt,
              buildingId: liveBuilding?.id,
              clientHave: have
            }, "transfer");
            state.statusMessage = "Presun odoslaný hostovi...";
            return;
          }
          const taken = removeFromInventory(p, itemId, amt);
          if (taken > 0) {
            boxObj.storage[itemId] = (boxObj.storage[itemId] || 0) + taken;
            state.statusMessage = `Vložené: +${taken}× ${ITEMS[itemId]?.name || itemId}`;
          }
          render();
        });
      });

      scrollEl.querySelectorAll("[data-take-item]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-take-item");
          const boxObj = kind === "hub" ? state.hub : liveBuilding;
          const amt = resolveAmount(boxObj.storage?.[itemId] || 0, freeBag);
          if (amt <= 0) return;
          if (isCoopClient) {
            if (window.coopManager.isPending("transfer")) return;
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: kind,
              mode: "take",
              itemId,
              qty: amt,
              buildingId: liveBuilding?.id,
              clientFreeBag: freeBag
            }, "transfer");
            state.statusMessage = "Výber odoslaný hostovi...";
            return;
          }
          const added = addToInventory(p, itemId, amt);
          if (added > 0) {
            boxObj.storage[itemId] -= added;
            state.statusMessage = `Vybraté: +${added}× ${ITEMS[itemId]?.name || itemId}`;
          }
          render();
        });
      });

      scrollEl.querySelectorAll("[data-ruin-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (isCoopClient) { state.statusMessage = "Objavovanie ruín zatiaľ musí potvrdiť hostiteľ."; return; }
          const choice = btn.getAttribute("data-ruin-choice");
          const ruinId = currentTarget?.ruin?.id;
          if (discoverRuin(state, ruinId, choice)) { closeModal(); return; }
          state.statusMessage = "Prieskum sa nepodarilo potvrdiť.";
          render();
        });
      });

      scrollEl.querySelectorAll("[data-start-expedition]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (isCoopClient) return;
          startExpedition(state, btn.getAttribute("data-start-expedition"));
          render();
        });
      });
      scrollEl.querySelectorAll("[data-claim-expedition]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (isCoopClient) return;
          claimExpeditionReward(state);
          render();
        });
      });

      scrollEl.querySelectorAll("[data-sell-item]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-sell-item");
          const have = inv[itemId] || 0;
          const amt = resolveAmount(have);
          if (amt <= 0) return;
          if (isCoopClient) {
            if (window.coopManager.isPending("transfer")) return;
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: "market",
              mode: "sell",
              itemId,
              qty: amt,
              clientHave: have
            }, "transfer");
            state.statusMessage = "Predaj odoslaný hostovi...";
            return;
          }
          const qty = removeFromInventory(p, itemId, amt);
          if (qty > 0) {
            const earn = qty * (ITEMS[itemId]?.sellPrice || 10);
            state.credits += earn;
            state.statusMessage = `Predané: ${qty}× ${ITEMS[itemId]?.name || itemId} (+${earn} CR)`;
          }
          render();
        });
      });

      scrollEl.querySelectorAll("[data-furnace-put]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-furnace-put");
          const propMap = { iron_ore: "inputOre", copper_ore: "inputCopperOre", silicon_ore: "inputSiliconOre" };
          const prop = propMap[itemId];
          const have = inv[itemId] || 0;
          const amt = resolveAmount(have);
          if (amt <= 0 || !prop) return;
          if (isCoopClient) {
            if (window.coopManager.isPending("transfer")) return;
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: "furnace",
              mode: "put",
              itemId,
              qty: amt,
              clientHave: have
            }, "transfer");
            state.statusMessage = "Vloženie do pece odoslané hostovi...";
            return;
          }
          const taken = removeFromInventory(p, itemId, amt);
          if (taken > 0) {
            state.furnaceSite[prop] = (state.furnaceSite[prop] || 0) + taken;
            state.statusMessage = `Vložené do pece: ${taken}× ${ITEMS[itemId]?.name || itemId}`;
          }
          render();
        });
      });

      scrollEl.querySelectorAll("[data-furnace-take]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-furnace-take");
          const propMap = { iron_ingot: "outputIngot", copper_ingot: "outputCopperIngot", silicon_wafer: "outputSiliconWafer" };
          const prop = propMap[itemId];
          const amt = resolveAmount(state.furnaceSite[prop] || 0, freeBag);
          if (amt <= 0 || !prop) return;
          if (isCoopClient) {
            if (window.coopManager.isPending("transfer")) return;
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: "furnace",
              mode: "take",
              itemId,
              qty: amt,
              clientFreeBag: freeBag
            }, "transfer");
            state.statusMessage = "Výber z pece odoslaný hostovi...";
            return;
          }
          const added = addToInventory(p, itemId, amt);
          if (added > 0) {
            state.furnaceSite[prop] -= added;
            state.statusMessage = `Zobrané z pece: ${added}× ${ITEMS[itemId]?.name || itemId}`;
          }
          render();
        });
      });

      scrollEl.querySelector("#btn-modal-cycle-recipe")?.addEventListener("click", () => {
        if (!liveBuilding) return;
        cycleAssemblerRecipe(state, liveBuilding.id);
        render();
      });

      scrollEl.querySelectorAll("[data-reactor-put]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-reactor-put");
          const have = Number(inv[itemId]) || 0;
          const total = Object.values(liveBuilding?.inputs || {}).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
          const amt = resolveAmount(have, Math.max(0, 12 - total));
          if (amt <= 0 || !liveBuilding) return;
          if (isCoopClient) {
            if (window.coopManager.isPending("transfer")) return;
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: "nuclear_reactor",
              mode: "put",
              itemId,
              qty: amt,
              buildingId: liveBuilding.id,
              clientHave: have
            }, "transfer");
            state.statusMessage = "Zásobenie reaktora odoslané hostovi...";
            return;
          }
          const taken = removeFromInventory(p, itemId, amt);
          if (taken > 0) {
            liveBuilding.inputs[itemId] = (Number(liveBuilding.inputs[itemId]) || 0) + taken;
            state.statusMessage = `Vložené do reaktora: ${taken}× ${ITEMS[itemId]?.name || itemId}`;
          }
          render();
        });
      });

      scrollEl.querySelectorAll("[data-asm-put]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-asm-put");
          const have = inv[itemId] || 0;
          const amt = resolveAmount(have);
          if (amt <= 0 || !liveBuilding) return;
          if (isCoopClient) {
            if (window.coopManager.isPending("transfer")) return;
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: "assembler",
              mode: "put",
              itemId,
              qty: amt,
              buildingId: liveBuilding.id,
              clientHave: have
            }, "transfer");
            state.statusMessage = "Vloženie do lisu odoslané hostovi...";
            return;
          }
          const taken = removeFromInventory(p, itemId, amt);
          if (taken > 0) {
            liveBuilding.inputs[itemId] = (liveBuilding.inputs[itemId] || 0) + taken;
            state.statusMessage = `Vložené do lisu: ${taken}× ${ITEMS[itemId]?.name || itemId}`;
          }
          render();
        });
      });

      scrollEl.querySelectorAll("[data-asm-take]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-asm-take");
          const avail = liveBuilding?.outputs?.[itemId] || 0;
          const amt = resolveAmount(avail, freeBag);
          if (amt <= 0 || !liveBuilding) return;
          if (isCoopClient) {
            if (window.coopManager.isPending("transfer")) return;
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: "assembler",
              mode: "take",
              itemId,
              qty: amt,
              buildingId: liveBuilding.id,
              clientFreeBag: freeBag
            }, "transfer");
            state.statusMessage = "Výber z lisu odoslaný hostovi...";
            return;
          }
          const added = addToInventory(p, itemId, amt);
          if (added > 0) {
            liveBuilding.outputs[itemId] -= added;
            state.statusMessage = `Zobrané z lisu: ${added}× ${ITEMS[itemId]?.name || itemId}`;
          }
          render();
        });
      });

      scrollEl.querySelectorAll("[data-launch-put]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemId = btn.getAttribute("data-launch-put");
          const { missing } = getActiveLaunchRequirement(state);
          const have = inv[itemId] || 0;
          const amt = resolveAmount(have, missing[itemId] || 0);
          if (amt <= 0) return;
          if (isCoopClient) {
            if (window.coopManager.isPending("transfer")) return;
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: "launchPad",
              mode: "put",
              itemId,
              qty: amt,
              clientHave: have
            }, "transfer");
            state.statusMessage = "Dodávka do modulu odoslaná hostovi...";
            return;
          }
          const taken = removeFromInventory(p, itemId, amt);
          if (taken > 0) {
            deliverToLaunchPad(state, itemId, taken);
            if (state.launchPad.completed) {
              closeModal();
              return;
            }
          }
          render();
        });
      });
    }
  }

  return { openModal, closeModal, isOpen, refreshModal: render };
}
