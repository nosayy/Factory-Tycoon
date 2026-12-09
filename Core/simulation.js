import { MAP_SIZE, getTotalCarried } from "./state.js";
import { BUILDINGS } from "../Data/buildings.js";
import { ITEMS, SMELTER_RECIPES, ASSEMBLER_RECIPES, LAUNCH_PHASES } from "../Data/items.js";
import {
  syncLegacyCarry,
  addToInventory,
  removeFromInventory,
  getActiveLaunchRequirement,
  deliverToLaunchPad,
  deliverItemToTarget,
  updateBelts,
  getResearchMultiplier
} from "./logistics.js";
import { RESEARCH_NODES } from "../Data/research.js";

export { getResearchMultiplier };

export function unlockResearch(state, nodeId) {
  const node = RESEARCH_NODES[nodeId];
  if (!node || state.research?.unlocked?.[nodeId]) return false;

  state.hub = state.hub || { storage: {} };
  state.hub.storage = state.hub.storage || {};
  const stock = state.hub.storage;

  for (const [itemId, qty] of Object.entries(node.cost)) {
    if ((stock[itemId] || 0) < qty) {
      state.statusMessage = `Nedostatok surovín v HUB-e pre výskum: ${node.name}`;
      return false;
    }
  }

  for (const [itemId, qty] of Object.entries(node.cost)) {
    stock[itemId] -= qty;
  }

  state.research.unlocked = state.research.unlocked || {};
  state.research.unlocked[nodeId] = true;
  state.statusMessage = `Výskum dokončený: ${node.name}!`;
  return true;
}

const DIRS = [
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: -1 }
];

const ASSEMBLER_ORDER = ["wire_coil", "iron_plate", "power_coil"];

function nextDir(dir) {
  const cur = dir || { dx: 1, dy: 0 };
  const idx = DIRS.findIndex((d) => d.dx === cur.dx && d.dy === cur.dy);
  return { ...DIRS[(idx + 1) % DIRS.length] };
}

// Ak je zvolený stavebný nástroj, R/OTOČIŤ mení len smer pre ĎALŠIU stavbu.
// Postavenú stavbu otáča len v režime POHYB alebo cez ↻ nad vybranou stavbou (forceSelected).
export function rotateBuildDirection(state, forceSelected = false) {
  const next = nextDir(state.buildDir || state.beltDir);
  state.beltDir = { ...next };
  state.buildDir = { ...next };

  const rotateSelected = forceSelected || state.selectedTool === "move";
  if (rotateSelected && state.selectedBuildingId) {
    const b = state.placedBuildings.find((item) => item.id === state.selectedBuildingId);
    if (b) {
      b.dir = { ...next };
      state.statusMessage = "Otočená postavená stavba";
      return;
    }
  }

  const label = next.dx === 1 ? "VPRAVO" : next.dx === -1 ? "VĽAVO" : next.dy === 1 ? "DOLE" : "HORE";
  state.statusMessage = `Smer stavby: ${label}`;
}

export function setAssemblerRecipe(state, buildingId, nextId) {
  const targetId = buildingId || state.selectedBuildingId;
  const b = state.placedBuildings.find((item) => item.id === targetId && item.type === "assembler");
  if (!b || !ASSEMBLER_RECIPES[nextId]) return false;
  if (b.recipeId === nextId) return false;

  b.inputs = b.inputs || {};
  state.hub = state.hub || { storage: {} };
  state.hub.storage = state.hub.storage || {};

  let returned = 0;
  for (const [itemId, qty] of Object.entries(b.inputs)) {
    const n = Number(qty) || 0;
    if (n > 0) {
      state.hub.storage[itemId] = (state.hub.storage[itemId] || 0) + n;
      b.inputs[itemId] = 0;
      returned += n;
    }
  }

  b.recipeId = nextId;
  b.timer = 0;
  const rec = ASSEMBLER_RECIPES[nextId];
  state.statusMessage = returned > 0
    ? `Receptúra Lisu: ${rec?.name || nextId} (vrátené ${returned} ks do HUB-u)`
    : `Receptúra Lisu: ${rec?.name || nextId}`;
  return true;
}

export function cycleAssemblerRecipe(state, buildingId = null) {
  const targetId = buildingId || state.selectedBuildingId;
  const b = state.placedBuildings.find((item) => item.id === targetId && item.type === "assembler");
  if (!b) return;

  const cur = b.recipeId || "wire_coil";
  const idx = ASSEMBLER_ORDER.indexOf(cur);
  const nextId = ASSEMBLER_ORDER[(idx + 1) % ASSEMBLER_ORDER.length];
  setAssemblerRecipe(state, b.id, nextId);
}

export function startMoveSelectedBuilding(state) {
  if (!state.selectedBuildingId) return;
  const b = state.placedBuildings.find((item) => item.id === state.selectedBuildingId);
  if (!b) return;
  state.movingBuildingId = b.id;
  state.hoverTile = { x: b.x, y: b.y };
  state.statusMessage = "Ťukni na nové miesto pre presun stavby";
}

export function sellSelectedBuilding(state) {
  if (!state.selectedBuildingId) return;
  const idx = state.placedBuildings.findIndex((item) => item.id === state.selectedBuildingId);
  if (idx === -1) return;
  const removed = state.placedBuildings[idx];
  state.placedBuildings.splice(idx, 1);
  if (state.movingBuildingId === removed.id) state.movingBuildingId = null;
  state.selectedBuildingId = null;

  const refund = Math.max(5, Math.floor((BUILDINGS[removed.type]?.cost || 10) * 0.7));
  state.credits += refund;
  state.statusMessage = `Predané za +${refund} CR`;
}

export function buyUpgrade(state, kind) {
  const up = state.upgrades;
  if (kind === "backpack") {
    const tier = up.backpackTier || 1;
    const cost = tier * 160;
    if (state.credits < cost) {
      state.statusMessage = `Batoh vylepšenie stojí ${cost} CR`;
      return false;
    }
    state.credits -= cost;
    up.backpackTier = tier + 1;
    state.player.carryMax = 24 + (up.backpackTier - 1) * 16;
    state.statusMessage = `Batoh vylepšený (kapacita ${state.player.carryMax})`;
    return true;
  }

  if (kind === "exosuit") {
    const tier = up.exosuitTier || 1;
    const cost = tier * 180;
    if (state.credits < cost) {
      state.statusMessage = `Exoskelet vylepšenie stojí ${cost} CR`;
      return false;
    }
    state.credits -= cost;
    up.exosuitTier = tier + 1;
    state.player.speed = 4.5 + (up.exosuitTier - 1) * 0.6;
    state.statusMessage = `Exoskelet vylepšený (rýchlosť ${state.player.speed.toFixed(1)})`;
    return true;
  }

  if (kind === "logistics") {
    const tier = up.logisticsTier || 1;
    const cost = tier * 200;
    if (state.credits < cost) {
      state.statusMessage = `Logistika vylepšenie stojí ${cost} CR`;
      return false;
    }
    state.credits -= cost;
    up.logisticsTier = tier + 1;
    state.statusMessage = `Pásy zrýchlené (úroveň ${up.logisticsTier})`;
    return true;
  }

  return false;
}

export function isTileUnlocked(state, tx, ty) {
  for (const z of state.zones) {
    if (z.unlocked && tx >= z.x1 && tx <= z.x2 && ty >= z.y1 && ty <= z.y2) {
      return true;
    }
  }
  return false;
}

function distToRect(px, py, rx, ry, rw, rh) {
  const cx = Math.max(rx, Math.min(px, rx + rw));
  const cy = Math.max(ry, Math.min(py, ry + rh));
  return Math.hypot(px - cx, py - cy);
}

export function getBuildingAt(state, tx, ty, ignoreId = null) {
  if (
    tx >= state.hub.x &&
    tx < state.hub.x + state.hub.w &&
    ty >= state.hub.y &&
    ty < state.hub.y + state.hub.h
  ) {
    return "hub";
  }
  const f = state.furnaceSite;
  if (tx >= f.x && tx < f.x + f.w && ty >= f.y && ty < f.y + f.h) {
    return "furnace";
  }
  const e = state.expeditionPad;
  if (tx >= e.x && tx < e.x + e.w && ty >= e.y && ty < e.y + e.h) {
    return "expedition";
  }
  const lp = state.launchPad;
  if (lp && tx >= lp.x && tx < lp.x + lp.w && ty >= lp.y && ty < lp.y + lp.h) {
    return "launchPad";
  }
  for (const b of state.placedBuildings) {
    if (b.id !== ignoreId && b.x === tx && b.y === ty) return b;
  }
  return null;
}

export function canPlaceBuilding(state, type, tx, ty, ignoreId = null) {
  const mapSize = state?.mapSize || MAP_SIZE;
  if (tx < 0 || ty < 0 || tx >= mapSize || ty >= mapSize) return false;
  if (!isTileUnlocked(state, tx, ty)) return false;
  if (getBuildingAt(state, tx, ty, ignoreId)) return false;

  if (!state.furnaceSite.completed && type !== "belt") {
    return false;
  }

  if (type === "miner") {
    const onDeposit = state.deposits.some((d) => d.x === tx && d.y === ty);
    if (!onDeposit) return false;
  }
  return true;
}

export function placeBuildingAt(state, type, tx, ty) {
  if (window.coopManager?.role === "client") {
    window.coopManager.sendClientAction({
      kind: type === "demolish" ? "demolish" : "build",
      tool: type,
      x: tx,
      y: ty,
      dir: state.buildDir
    });
    state.statusMessage = "Akcia odoslaná hostovi na overenie...";
    return true;
  }

  if (state.movingBuildingId) {
    const b = state.placedBuildings.find((item) => item.id === state.movingBuildingId);
    if (!b) {
      state.movingBuildingId = null;
      return false;
    }
    if (!canPlaceBuilding(state, b.type, tx, ty, b.id)) {
      state.statusMessage =
        b.type === "miner" ? "Vrták musí stáť na ložisku rudy!" : "Na toto miesto sa nedá presunúť";
      return false;
    }
    b.x = tx;
    b.y = ty;
    state.movingBuildingId = null;
    state.selectedBuildingId = b.id;
    state.statusMessage = "Stavba posunutá";
    return true;
  }

  if (type === "demolish") {
    const idx = state.placedBuildings.findIndex((b) => b.x === tx && b.y === ty);
    if (idx === -1) {
      state.statusMessage = "Tu nie je žiadna rozoberateľná stavba";
      return false;
    }
    const removed = state.placedBuildings[idx];
    state.placedBuildings.splice(idx, 1);
    if (state.movingBuildingId === removed.id) state.movingBuildingId = null;
    if (state.selectedBuildingId === removed.id) state.selectedBuildingId = null;
    const refund = Math.max(5, Math.floor((BUILDINGS[removed.type]?.cost || 10) * 0.7));
    state.credits += refund;
    state.statusMessage = `Predané za +${refund} CR`;
    return true;
  }

  const def = BUILDINGS[type];
  if (!def) return false;

  if (!state.furnaceSite.completed) {
    state.statusMessage = "Najprv ručne dostavaj Pec na centrálnej plošine!";
    return false;
  }

  if (state.credits < def.cost) {
    state.statusMessage = `Nedostatok kreditov (${def.cost} CR)`;
    return false;
  }
  if (!canPlaceBuilding(state, type, tx, ty)) {
    state.statusMessage =
      type === "miner" ? "Vrták musí stáť na ložisku rudy!" : "Na toto pole sa nedá postaviť";
    return false;
  }

  const dir = state.buildDir || state.beltDir || { dx: 1, dy: 0 };
  state.credits -= def.cost;
  const created = {
    id: `${type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    x: tx,
    y: ty,
    dir: { ...dir },
    enabled: true,
    timer: 0,
    items: [],
    itemOnBelt: null,
    beltProgress: 0,
    bufferOut: 0,
    bufferItem: null,
    splitToggle: 0,
    mergeCursor: 0,
    storage: type === "storage" ? {} : undefined,
    inputs: {},
    outputs: {},
    recipeId: type === "assembler" ? "wire_coil" : null
  };
  state.placedBuildings.push(created);
  state.selectedBuildingId = created.id;
  state.statusMessage = `Postavené: ${def.name}`;
  return true;
}

export function getPlayerInteractionTarget(state) {
  const p = state?.player;
  if (!p) return null;

  const nearDeposit = (state.deposits || []).find(
    (d) => isTileUnlocked(state, d.x, d.y) && Math.hypot(p.x - (d.x + 0.5), p.y - (d.y + 0.5)) < 1.35
  );
  if (nearDeposit) return { kind: "deposit", deposit: nearDeposit };

  for (const z of state.zones || []) {
    if (!z.unlocked && z.padX !== null && z.padY !== null) {
      if (Math.hypot(p.x - (z.padX + 0.5), p.y - (z.padY + 0.5)) < 1.25) {
        return { kind: "zone", zone: z };
      }
    }
  }

  const lp = state.launchPad;
  if (lp && !lp.completed && distToRect(p.x, p.y, lp.x, lp.y, lp.w, lp.h) < 1.2) {
    return { kind: "launchPad", launchPad: lp };
  }

  const nearAssembler = (state.placedBuildings || []).find(
    (b) => b.type === "assembler" && Math.hypot(p.x - (b.x + 0.5), p.y - (b.y + 0.5)) < 1.2
  );
  if (nearAssembler) return { kind: "assembler", building: nearAssembler };

  const nearStorage = (state.placedBuildings || []).find(
    (b) => b.type === "storage" && Math.hypot(p.x - (b.x + 0.5), p.y - (b.y + 0.5)) < 1.2
  );
  if (nearStorage) return { kind: "storage", building: nearStorage };

  const f = state.furnaceSite;
  if (f && distToRect(p.x, p.y, f.x, f.y, f.w, f.h) < 1.2) {
    return { kind: f.completed ? "furnace" : "furnaceSite", furnace: f };
  }

  const h = state.hub;
  if (h && distToRect(p.x, p.y, h.x, h.y, h.w, h.h) < 1.2) {
    return { kind: "hub", hub: h };
  }

  const exp = state.expeditionPad;
  if (exp && distToRect(p.x, p.y, exp.x, exp.y, exp.w, exp.h) < 1.2) {
    return { kind: "expedition", expedition: exp };
  }

  return null;
}

export function getActionButtonLabel(state) {
  const target = getPlayerInteractionTarget(state);
  if (!target) return "AKCIA (E)";
  switch (target.kind) {
    case "deposit": return "ŤAŽIŤ (E)";
    case "zone": return `ODOMKNÚŤ (${target.zone.cost})`;
    case "launchPad": return "MODUL (E)";
    case "assembler": return "LIS (E)";
    case "storage": return "SKLAD (E)";
    case "furnaceSite": return "STAVAŤ (E)";
    case "furnace": return "PEC (E)";
    case "hub": return "HUB (E)";
    case "expedition": return "PREDAŤ (E)";
    default: return "AKCIA (E)";
  }
}

export function triggerPlayerAction(state, dt = 0.016) {
  const p = state.player;
  p.inventory = p.inventory || {};
  p.carryMax = p.carryMax || 24;
  syncLegacyCarry(p);
  const totalCarried = getTotalCarried(p);

  const nearDeposit = state.deposits.find(
    (d) => isTileUnlocked(state, d.x, d.y) && Math.hypot(p.x - (d.x + 0.5), p.y - (d.y + 0.5)) < 1.35
  );
  if (nearDeposit) {
    if (totalCarried >= p.carryMax) {
      state.statusMessage = "Batoh je plný! Choď vyložiť alebo predať na príslušný bod.";
      p.mineProgress = 0;
      return;
    }
    const exoBonus = 1 + ((state.upgrades?.exosuitTier || 1) - 1) * 0.25;
    p.mineProgress = (p.mineProgress || 0) + dt * 2.6 * exoBonus;
    if (p.mineProgress >= 1) {
      p.mineProgress = 0;
      const added = addToInventory(p, nearDeposit.item, 1);
      if (added > 0) {
        p.activeItem = nearDeposit.item;
        state.statusMessage = `Vyťažené: +1× ${ITEMS[nearDeposit.item]?.name} (Batoh: ${getTotalCarried(p)}/${p.carryMax})`;
      }
    }
    return;
  }

  for (const z of state.zones) {
    if (!z.unlocked && z.padX !== null && z.padY !== null) {
      const d = Math.hypot(p.x - (z.padX + 0.5), p.y - (z.padY + 0.5));
      if (d < 1.25) {
        if (state.credits >= z.cost) {
          state.credits -= z.cost;
          z.unlocked = true;
          state.statusMessage = `Odomknutá zóna: ${z.name}`;
        } else {
          state.statusMessage = `Odomknutie zóny ${z.name} stojí ${z.cost} CR`;
        }
        return;
      }
    }
  }

  const lp = state.launchPad;
  if (lp && !lp.completed && distToRect(p.x, p.y, lp.x, lp.y, lp.w, lp.h) < 1.2) {
    const { missing } = getActiveLaunchRequirement(state);
    const candidateOrder = [p.activeItem, ...Object.keys(missing)].filter(Boolean);

    for (const itemId of candidateOrder) {
      const need = missing[itemId] || 0;
      const have = p.inventory[itemId] || 0;
      if (need > 0 && have > 0) {
        const removed = removeFromInventory(p, itemId, Math.min(need, have));
        const acc = deliverToLaunchPad(state, itemId, removed);
        if (acc > 0) {
          state.statusMessage = `Dodané do modulu: ${acc}× ${ITEMS[itemId]?.name || itemId}`;
          return;
        }
      }
    }

    const neededNames = Object.entries(missing)
      .map(([id, n]) => `${n}× ${ITEMS[id]?.name || id}`)
      .join(", ");
    state.statusMessage = `Modul potrebuje: ${neededNames || "nič"}`;
    return;
  }

  const nearAssembler = state.placedBuildings.find(
    (b) => b.type === "assembler" && Math.hypot(p.x - (b.x + 0.5), p.y - (b.y + 0.5)) < 1.2
  );
  if (nearAssembler) {
    nearAssembler.outputs = nearAssembler.outputs || {};
    nearAssembler.inputs = nearAssembler.inputs || {};
    const recipe = ASSEMBLER_RECIPES[nearAssembler.recipeId || "wire_coil"];

    const readyKey = Object.keys(nearAssembler.outputs).find((k) => nearAssembler.outputs[k] > 0);
    if (readyKey && totalCarried < p.carryMax) {
      const taken = Math.min(nearAssembler.outputs[readyKey], p.carryMax - totalCarried);
      const added = addToInventory(p, readyKey, taken);
      nearAssembler.outputs[readyKey] -= added;
      state.statusMessage = `Zobrané z Lisu: ${added}× ${ITEMS[readyKey]?.name}`;
      return;
    }

    for (const [reqItem, reqQty] of Object.entries(recipe.inputs)) {
      const have = p.inventory[reqItem] || 0;
      if (have > 0) {
        const moveQty = Math.min(have, reqQty * 3);
        const rem = removeFromInventory(p, reqItem, moveQty);
        nearAssembler.inputs[reqItem] = (nearAssembler.inputs[reqItem] || 0) + rem;
        state.statusMessage = `Vložené do Lisu: ${rem}× ${ITEMS[reqItem]?.name}`;
        return;
      }
    }
    return;
  }

  const f = state.furnaceSite;
  const distFurnace = distToRect(p.x, p.y, f.x, f.y, f.w, f.h);
  if (!f.completed && distFurnace < 1.2) {
    const oreKeys = ["iron_ore", "copper_ore", "silicon_ore"];
    for (const k of oreKeys) {
      const have = p.inventory[k] || 0;
      if (have > 0) {
        const need = Math.max(0, f.requiredOre - f.deliveredOre);
        const take = removeFromInventory(p, k, Math.min(need, have));
        f.deliveredOre += take;
        if (f.deliveredOre >= f.requiredOre) {
          f.completed = true;
          state.statusMessage = "Pec je postavená! Odomkla sa výroba strojov.";
        } else {
          state.statusMessage = `Stavba pece: ${f.deliveredOre} / ${f.requiredOre}`;
        }
        return;
      }
    }
    state.statusMessage = `Stavba pece (${f.deliveredOre}/${f.requiredOre}) — najskôr vyťaž rudu pri ložisku.`;
    return;
  }

  if (f.completed && distFurnace < 1.2) {
    const outMap = [
      ["iron_ingot", "outputIngot"],
      ["copper_ingot", "outputCopperIngot"],
      ["silicon_wafer", "outputSiliconWafer"]
    ];
    for (const [itemId, prop] of outMap) {
      const avail = f[prop] || 0;
      if (avail > 0 && totalCarried < p.carryMax) {
        const added = addToInventory(p, itemId, avail);
        f[prop] -= added;
        if (added > 0) {
          state.statusMessage = `Zobrané z pece: ${added}× ${ITEMS[itemId]?.name}`;
          return;
        }
      }
    }

    const inMap = [
      ["iron_ore", "inputOre"],
      ["copper_ore", "inputCopperOre"],
      ["silicon_ore", "inputSiliconOre"]
    ];
    for (const [itemId, prop] of inMap) {
      const have = p.inventory[itemId] || 0;
      if (have > 0) {
        const rem = removeFromInventory(p, itemId, Math.min(have, 8));
        f[prop] = (f[prop] || 0) + rem;
        state.statusMessage = `Vložené do pece: ${rem}× ${ITEMS[itemId]?.name}`;
        return;
      }
    }
    return;
  }

  const distHub = distToRect(p.x, p.y, state.hub.x, state.hub.y, state.hub.w, state.hub.h);
  if (distHub < 1.2) {
    state.hub.storage = state.hub.storage || {};
    const hubEntries = Object.entries(state.hub.storage).filter(([, q]) => (Number(q) || 0) > 0);
    const hubSummary =
      hubEntries.length > 0
        ? hubEntries.map(([k, q]) => `${ITEMS[k]?.name || k}: ${q}`).join(", ")
        : "prázdny";

    if (totalCarried > 0) {
      const targetKey =
        p.activeItem && (p.inventory[p.activeItem] || 0) > 0
          ? p.activeItem
          : Object.keys(p.inventory).find((k) => (p.inventory[k] || 0) > 0);
      if (targetKey) {
        const count = removeFromInventory(p, targetKey, p.inventory[targetKey]);
        state.hub.storage[targetKey] = (state.hub.storage[targetKey] || 0) + count;
        const leftInHub = state.hub.storage[targetKey];
        state.statusMessage = `HUB: vložené +${count}× ${ITEMS[targetKey]?.name || targetKey} (v HUB-e teraz: ${leftInHub})`;
        return;
      }
    } else {
      const priority = [
        "power_coil",
        "wire_coil",
        "iron_plate",
        "silicon_wafer",
        "copper_ingot",
        "iron_ingot",
        "silicon_ore",
        "copper_ore",
        "iron_ore"
      ];
      for (const key of priority) {
        const avail = state.hub.storage[key] || 0;
        if (avail > 0) {
          const take = Math.min(p.carryMax, avail);
          const added = addToInventory(p, key, take);
          state.hub.storage[key] -= added;
          const remInHub = state.hub.storage[key];
          state.statusMessage = `HUB: vybraté ${added}× ${ITEMS[key]?.name || key} (v HUB-e ostáva: ${remInHub})`;
          return;
        }
      }
      state.statusMessage = `HUB je prázdny (Batoh: ${totalCarried}/${p.carryMax})`;
      return;
    }

    state.statusMessage = `HUB (${hubSummary})`;
    return;
  }

  const exp = state.expeditionPad;
  const distExp = distToRect(p.x, p.y, exp.x, exp.y, exp.w, exp.h);
  if (distExp < 1.2) {
    if (totalCarried <= 0) {
      state.statusMessage = "Predajná sekcia: v batohu nemáš nič na predaj.";
      return;
    }
    const sellKey =
      p.activeItem && (p.inventory[p.activeItem] || 0) > 0
        ? p.activeItem
        : Object.keys(p.inventory).find((k) => (p.inventory[k] || 0) > 0);
    if (sellKey) {
      const qty = removeFromInventory(p, sellKey, p.inventory[sellKey]);
      const unitPrice = ITEMS[sellKey]?.sellPrice || 10;
      const earned = qty * unitPrice;
      state.credits += earned;
      state.statusMessage = `Predané na expedícii: ${qty}× ${ITEMS[sellKey]?.name} za +${earned} CR`;
    }
  }
}

export function updateSimulation(state, dt) {
  const p = state.player;
  if (!state.input.keys || typeof state.input.keys.has !== "function") {
    state.input.keys = new Set();
  }

  let mx = state.input.joyX || 0;
  let my = state.input.joyY || 0;

  if (state.input.keys.has("w") || state.input.keys.has("arrowup")) my -= 1;
  if (state.input.keys.has("s") || state.input.keys.has("arrowdown")) my += 1;
  if (state.input.keys.has("a") || state.input.keys.has("arrowleft")) mx -= 1;
  if (state.input.keys.has("d") || state.input.keys.has("arrowright")) mx += 1;

  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }

  const mapSize = state?.mapSize || MAP_SIZE;
  const nextX = Math.max(1, Math.min(mapSize - 1, p.x + mx * p.speed * dt));
  const nextY = Math.max(1, Math.min(mapSize - 1, p.y + my * p.speed * dt));
  if (isTileUnlocked(state, Math.floor(nextX), Math.floor(nextY))) {
    p.x = nextX;
    p.y = nextY;
  }

  if (state.input.actionHeld) {
    triggerPlayerAction(state, dt);
  }

  const nearAnyDeposit = state.deposits.some(
    (d) => isTileUnlocked(state, d.x, d.y) && Math.hypot(p.x - (d.x + 0.5), p.y - (d.y + 0.5)) < 1.35
  );
  if (!state.input.actionHeld || !nearAnyDeposit) {
    p.mineProgress = 0;
  }

  let gen = 0;
  let used = 0;
  const powerGenMult = getResearchMultiplier(state, "powerGenMult");
  for (const b of state.placedBuildings) {
    if (b.enabled === false) continue;
    const def = BUILDINGS[b.type];
    if (!def) continue;
    gen += (def.powerGen || 0) * (b.type === "generator" ? powerGenMult : 1);
    used += def.powerUse || 0;
  }
  state.powerGenerated = gen;
  state.powerUsed = used;
  const eff = used <= 0 ? 1 : gen >= used ? 1 : Math.max(0.2, gen / used);
  state.powerEfficiency = eff;

  const f = state.furnaceSite;
  if (f.completed) {
    const activeOreKey =
      (f.inputOre || 0) > 0
        ? "iron_ore"
        : (f.inputCopperOre || 0) > 0
        ? "copper_ore"
        : (f.inputSiliconOre || 0) > 0
        ? "silicon_ore"
        : null;
    const recipe = activeOreKey ? SMELTER_RECIPES[activeOreKey] : null;
    if (recipe) {
      f.smeltTimer = (f.smeltTimer || 0) + dt * eff;
      if (f.smeltTimer >= recipe.time) {
        f.smeltTimer = 0;
        if (activeOreKey === "iron_ore") {
          f.inputOre -= 1;
          f.outputIngot = (f.outputIngot || 0) + 1;
        } else if (activeOreKey === "copper_ore") {
          f.inputCopperOre -= 1;
          f.outputCopperIngot = (f.outputCopperIngot || 0) + 1;
        } else if (activeOreKey === "silicon_ore") {
          f.inputSiliconOre -= 1;
          f.outputSiliconWafer = (f.outputSiliconWafer || 0) + 1;
        }
      }
    } else {
      f.smeltTimer = 0;
    }
  }

  for (const b of state.placedBuildings) {
    if (b.enabled === false) continue;
    const dir = b.dir || { dx: 1, dy: 0 };

    if (b.type === "miner") {
      const deposit = state.deposits.find((d) => d.x === b.x && d.y === b.y);
      const itemType = deposit?.item || "iron_ore";
      const richMult = deposit?.richness === 2 ? 1.25 : 1;
      b.bufferOut = b.bufferOut || 0;

      if (b.bufferOut < (BUILDINGS.miner.bufferMax || 12)) {
        const miningMult = getResearchMultiplier(state, "miningSpeedMult");
        b.timer = (b.timer || 0) + dt * eff * richMult * miningMult;
        if (b.timer >= BUILDINGS.miner.cycleSec) {
          b.timer = 0;
          b.bufferOut += 1;
        }
      }

      if (b.bufferOut > 0) {
        if (deliverItemToTarget(state, itemType, b.x + dir.dx, b.y + dir.dy)) {
          b.bufferOut -= 1;
        }
      }
    }

    if (b.type === "smelter") {
      b.inputs = b.inputs || {};
      b.outputs = b.outputs || {};
      const oreKey = Object.keys(SMELTER_RECIPES).find((k) => (b.inputs[k] || 0) > 0);
      if (oreKey) {
        const rec = SMELTER_RECIPES[oreKey];
        if ((b.outputs[rec.output] || 0) < (BUILDINGS.smelter.bufferMax || 20)) {
          const smelterMult = getResearchMultiplier(state, "smelterSpeedMult");
          b.timer = (b.timer || 0) + dt * eff * smelterMult;
          if (b.timer >= rec.time) {
            b.timer = 0;
            b.inputs[oreKey] -= 1;
            b.outputs[rec.output] = (b.outputs[rec.output] || 0) + 1;
          }
        }
      } else {
        b.timer = 0;
      }

      const outKey = Object.keys(b.outputs || {}).find((k) => (b.outputs[k] || 0) > 0);
      if (outKey && deliverItemToTarget(state, outKey, b.x + dir.dx, b.y + dir.dy)) {
        b.outputs[outKey] -= 1;
      }
    }

    if (b.type === "assembler") {
      b.inputs = b.inputs || {};
      b.outputs = b.outputs || {};
      const rec = ASSEMBLER_RECIPES[b.recipeId || "wire_coil"];
      if (rec) {
        const canCraft =
          (b.outputs[rec.output] || 0) < (BUILDINGS.assembler.bufferMax || 24) &&
          Object.entries(rec.inputs).every(([inKey, req]) => (b.inputs[inKey] || 0) >= req);

        if (canCraft) {
          b.timer = (b.timer || 0) + dt * eff;
          if (b.timer >= rec.time) {
            b.timer = 0;
            for (const [inKey, req] of Object.entries(rec.inputs)) {
              b.inputs[inKey] -= req;
            }
            b.outputs[rec.output] = (b.outputs[rec.output] || 0) + (rec.outputQty || 1);
          }
        } else {
          b.timer = 0;
        }

        // Najprv odíde aj výstup zo starého receptu.
        const outKey = Object.keys(b.outputs).find((k) => b.outputs[k] > 0);
        if (outKey && deliverItemToTarget(state, outKey, b.x + dir.dx, b.y + dir.dy)) {
          b.outputs[outKey] -= 1;
        }
      }
    }
  }

  updateBelts(state, dt);

  // Zameranie zo správy drží kameru, kým sa hráč nepohne.
  if (len > 0.1) state.cameraFocus = null;
  const target = state.cameraFocus || p;
  state.camera.x += (target.x - state.camera.x) * Math.min(1, dt * 8);
  state.camera.y += (target.y - state.camera.y) * Math.min(1, dt * 8);
  syncLegacyCarry(p);
}

export function getTutorialPrompt(state) {
  const f = state.furnaceSite;
  const lp = state.launchPad;

  if (!f.completed) {
    return {
      step: "FÁZA 0 — PEC NA AETHEL-4",
      text: `Vyťaž rudu (AKCIA) a dostavaj Pec (${f.deliveredOre}/${f.requiredOre}), aby sa odomkla výroba a energia.`
    };
  }

  // Prvé kroky automatizácie, kým je hráč v prvej fáze modulu.
  if (lp && !lp.completed && lp.phaseIndex === 0) {
    const has = (type) => (state.placedBuildings || []).some((b) => b.type === type);
    const next = [
      ["generator", "Otvor BUDOVY a postav Generátor, aby mali stroje energiu."],
      ["miner", "Postav Vrták priamo na ložisko rudy."],
      ["belt", "Otvor LOGISTIKA a polož Pás v smere výstupu vrtáka."]
    ].find(([type]) => !has(type));
    if (next) return { step: "AUTOMATIZÁCIA", text: next[1] };
  }

  if (lp && !lp.completed) {
    const { phase, missing } = getActiveLaunchRequirement(state);
    const reqText = Object.entries(phase.requirements)
      .map(([k, r]) => `${ITEMS[k]?.name || k}:${lp.delivered?.[k] || 0}/${r}`)
      .join(" | ");
    if (Object.keys(missing).length === 0) {
      return {
        step: phase.title.toUpperCase(),
        text: "Požiadavky fázy splnené."
      };
    }
    return {
      step: `${phase.title.toUpperCase()} (${lp.phaseIndex + 1}/${LAUNCH_PHASES.length})`,
      text: `${reqText} — Odomykaj zóny (Východná meď, Severný kremík, Juh) a stavaj linky.`
    };
  }

  return {
    step: "AETHEL-4 DOKONČENÁ",
    text: "Štartovací modul je pripravený na štart! Môžeš ďalej rozširovať továreň alebo skúsiť Co-op."
  };
}
