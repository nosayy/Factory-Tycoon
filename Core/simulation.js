import { MAP_SIZE, getTotalCarried, getExpectedCarryMax } from "./state.js";

import { BUILDINGS } from "../Data/buildings.js";
import { isCircleOverlappingBuildingSprite } from "../Data/buildingHitboxes.js?v=fixed-facility-hitboxes-v2";
import {
  ITEMS,
  SMELTER_RECIPES,
  REFINERY_RECIPES,
  ASSEMBLER_RECIPES,
  LAUNCH_PHASES,
  STARTER_CONFIG,
  MANUAL_CRAFT_RECIPES
} from "../Data/items.js";
import {
  syncLegacyCarry,
  addToInventory,
  removeFromInventory,
  getActiveLaunchRequirement,
  deliverToLaunchPad,
  deliverItemToTarget,
  getBuildingOutputPort,
  updateBelts,
  getResearchMultiplier
} from "./logistics.js";
import { RESEARCH_NODES } from "../Data/research.js";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";
import { recordBiomeDiscoveryClue, getBiomeZoneDiscoveryStatus, createBiomeDiscoveryReveal } from "../Data/biome-discovery.js";
import { updateEnvironment } from "./environment.js";
import { advanceBiomeEvents, getBiomeEventMiningMultiplier, BIOME_FIELD_EVENTS } from "./biome-events.js";
import { ORDERS, markOrderCompleted } from "../Data/orders.js";
import { getTerrainFeatureAt, getTerrainFeatureSpeedMultiplier, advanceTerrainHazardExposure } from "../Data/terrain-features.js";
import { CHAPTER_ONE, CHAPTER_TWO, CHAPTER_THREE, CHAPTER_FOUR, CHAPTER_FIVE, CHAPTER_SIX, CHAPTER_SEVEN, FINAL_REACTOR_FUEL_RESERVE, getChapterOneObjective, getChapterThreeObjective, getChapterFourObjective, getChapterFiveObjective, getChapterSixObjective, getChapterSevenObjective } from "../Data/quests.js";

export { getResearchMultiplier };

const MAINTAINABLE_BUILDING_TYPES = new Set(["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"]);

export function isColonistHealthy(colonist) { return !colonist?.sick; }

export function getColonistWorkContribution(colonist) {
  if (!isColonistHealthy(colonist)) return 0;
  const morale = Math.max(0, Math.min(100, Number.isFinite(Number(colonist?.morale)) ? Number(colonist.morale) : 70));
  if (morale < 25) return 0.5;
  if (morale < 50) return 0.75;
  return 1;
}

export function getAssignedColonistWorkforce(state, profession, buildingId) {
  return (state?.colony?.colonists || []).reduce((total, colonist) =>
    colonist.profession === profession && colonist.workBuildingId === buildingId
      ? total + getColonistWorkContribution(colonist)
      : total, 0);
}

export function getTechnicianProductionMultiplier(state, building) {
  if (!building || !["smelter", "refinery", "assembler"].includes(building.type)) return 1;
  const assigned = getAssignedColonistWorkforce(state, "technician", building.id);
  return 1 + Math.min(2, assigned) * 0.05;
}

export function getBuildingDurabilityMultiplier(building) {
  const durability = Number.isFinite(Number(building?.durability))
    ? Math.max(0, Math.min(100, Number(building.durability)))
    : 100;
  // Bežná prevádzka zostáva plná až do polovice životnosti;
  // pod 50 % sa výkon postupne znižuje až na nulu.
  return durability >= 50 ? 1 : durability / 50;
}

export function isBuildingUnderLoad(building, state = null) {
  if (!building || building.enabled === false) return false;
  if (building.type === "generator") {
    return (state?.placedBuildings || []).some((other) =>
      other !== building && other.enabled !== false &&
      MAINTAINABLE_BUILDING_TYPES.has(other.type) &&
      (BUILDINGS[other.type]?.powerUse || 0) > 0 &&
      isBuildingUnderLoad(other)
    );
  }
  if (building.type === "nuclear_reactor") {
    return (Number(building.inputs?.uranium_cell) || 0) > 0 &&
      (Number(building.inputs?.crystal_capacitor) || 0) > 0;
  }
  if (building.type === "miner") {
    return (Number(building.bufferOut) || 0) < (BUILDINGS.miner.bufferMax || 12);
  }
  if (building.type === "smelter") {
    const inputs = building.inputs || {};
    const outputs = building.outputs || {};
    return Object.entries(SMELTER_RECIPES).some(([ore, recipe]) =>
      (Number(inputs[ore]) || 0) > 0 &&
      (Number(outputs[recipe.output]) || 0) < (BUILDINGS.smelter.bufferMax || 20)
    );
  }
  if (building.type === "refinery") {
    const inputs = building.inputs || {};
    const outputs = building.outputs || {};
    return Object.entries(REFINERY_RECIPES).some(([input, recipe]) =>
      (Number(inputs[input]) || 0) > 0 &&
      (Number(outputs[recipe.output]) || 0) < (BUILDINGS.refinery.bufferMax || 20)
    );
  }
  if (building.type === "assembler") {
    const recipe = ASSEMBLER_RECIPES[building.recipeId || "wire_coil"];
    return Boolean(recipe) &&
      (Number(building.outputs?.[recipe.output]) || 0) < (BUILDINGS.assembler.bufferMax || 24) &&
      Object.entries(recipe.inputs).every(([item, amount]) => (Number(building.inputs?.[item]) || 0) >= amount);
  }
  return false;
}

export function repairBuilding(state, buildingId) {
  const building = (state?.placedBuildings || []).find((item) => item.id === buildingId);
  if (!building || !MAINTAINABLE_BUILDING_TYPES.has(building.type)) {
    return { ok: false, message: "Opravovaný stroj sa nenašiel" };
  }
  const durability = Number.isFinite(Number(building.durability))
    ? Math.max(0, Math.min(100, Number(building.durability)))
    : 100;
  if (durability >= 99.99) return { ok: false, message: "Stroj je v perfektnom stave" };
  const baseCost = Number(BUILDINGS[building.type]?.cost) || 20;
  const cost = Math.max(5, Math.ceil(baseCost * (100 - durability) / 100 * 0.25));
  if ((Number(state.credits) || 0) < cost) {
    return { ok: false, message: "Nedostatok kreditov na opravu (" + cost + " CR)" };
  }
  state.credits -= cost;
  building.durability = 100;
  state.statusMessage = (BUILDINGS[building.type]?.name || "Stroj") + " opravený za " + cost + " CR";
  return { ok: true, message: state.statusMessage, cost };
}


export function canUnlockResearch(state, nodeId) {
  const node = RESEARCH_NODES[nodeId];
  if (!node || state?.research?.unlocked?.[nodeId]) return false;
  if (node.requiresFurnace && !state?.furnaceSite?.completed) return false;
  if (node.requires && !state?.research?.unlocked?.[node.requires]) return false;
  if (node.requiresLaunchPad && !state?.launchPad?.completed) return false;
  if ((Number(state?.research?.archaeologyData) || 0) < (Number(node.requiresArchaeologyData) || 0)) return false;
  return true;
}

export function isBuildingUnlocked(state, type) {
  const req = BUILDINGS[type]?.requiredResearch;
  if (!req) return true;
  return Boolean(state?.research?.unlocked?.[req]);
}

export function craftManualRecipe(state, recipeId, allowHub = false) {
  const rec = MANUAL_CRAFT_RECIPES[recipeId];
  const p = state?.player;
  if (!rec || !p) return false;
  p.inventory = p.inventory || {};
  const carryMax = Number(p.carryMax) || getExpectedCarryMax(state);
  const hubStorage = allowHub ? (state.hub?.storage || {}) : {};

  let fromBagTotal = 0;
  for (const [itemId, reqQty] of Object.entries(rec.inputs)) {
    const bagHave = Number(p.inventory[itemId]) || 0;
    const hubHave = allowHub ? (Number(hubStorage[itemId]) || 0) : 0;
    if (bagHave + hubHave < reqQty) {
      state.statusMessage = `Nedostatok surovín pre ${rec.name}`;
      return false;
    }
    fromBagTotal += Math.min(bagHave, reqQty);
  }

  const netCarried = getTotalCarried(p) - fromBagTotal + (rec.outputQty || 1);
  if (netCarried > carryMax) {
    state.statusMessage = "Batoh je plný! Uvoľni miesto alebo vlož suroviny do HUB-u.";
    return false;
  }

  if (window.coopManager?.role === "client") {
    if (window.coopManager.isPending("craft")) return false;
    window.coopManager.sendClientAction(
      {
        kind: "craft_manual",
        recipeId,
        allowHub: Boolean(allowHub),
        clientInv: { ...(p.inventory || {}) },
        clientCarryMax: carryMax
      },
      "craft"
    );
    state.statusMessage = `Ručná výroba (${rec.name}) odoslaná hostovi...`;
    return true;
  }

  for (const [itemId, reqQty] of Object.entries(rec.inputs)) {
    let rem = reqQty;
    const takeBag = Math.min(p.inventory[itemId] || 0, rem);
    if (takeBag > 0) {
      removeFromInventory(p, itemId, takeBag);
      rem -= takeBag;
    }
    if (rem > 0 && allowHub && state.hub?.storage) {
      state.hub.storage[itemId] = Math.max(0, (state.hub.storage[itemId] || 0) - rem);
    }
  }

  const added = addToInventory(p, rec.output, rec.outputQty || 1);
  state.statusMessage = `Ručne vyrobené: +${added}× ${ITEMS[rec.output]?.name || rec.output}`;
  return added > 0;
}

export function unlockResearch(state, nodeId) {
  const node = RESEARCH_NODES[nodeId];
  if (!node || state.research?.unlocked?.[nodeId]) return false;
  if (node.requiresFurnace && !state.furnaceSite?.completed) {
    state.statusMessage = "Najprv obnov Centrálnu pec, až potom môžeš spustiť základnú automatizáciu.";
    return false;
  }
  if (node.requiresLaunchPad && !state.launchPad?.completed) {
    state.statusMessage = "Najprv dokonči Štartovací modul, až potom môžeš pokračovať vo výskume.";
    return false;
  }
  if (node.requires && !state.research?.unlocked?.[node.requires]) {
    state.statusMessage = `Najprv dokonči výskum: ${RESEARCH_NODES[node.requires]?.name || node.requires}`;
    return false;
  }

  if ((Number(state.research?.archaeologyData) || 0) < (Number(node.requiresArchaeologyData) || 0)) {
    state.statusMessage = "Výskum vyžaduje " + node.requiresArchaeologyData + " archívne dáta zo skenovania ruín.";
    return false;
  }

  if (window.coopManager?.role === "client") {
    if (window.coopManager.isPending("research")) return false;
    window.coopManager.sendClientAction(
      { kind: "unlock_research", nodeId, clientInv: { ...(state.player?.inventory || {}) } },
      "research"
    );
    state.statusMessage = "Požiadavka na výskum odoslaná hostovi...";
    return true;
  }

  state.hub = state.hub || { storage: {} };
  state.hub.storage = state.hub.storage || {};
  state.player = state.player || { inventory: {} };
  state.player.inventory = state.player.inventory || {};

  const stockHub = state.hub.storage;
  const stockInv = state.player.inventory;

  for (const [itemId, qty] of Object.entries(node.cost)) {
    const totalAvail = (stockHub[itemId] || 0) + (stockInv[itemId] || 0);
    if (totalAvail < qty) {
      state.statusMessage = `Nedostatok surovín (HUB + Batoh) pre výskum: ${node.name}`;
      return false;
    }
  }

  for (const [itemId, qty] of Object.entries(node.cost)) {
    let rem = qty;
    const fromHub = Math.min(stockHub[itemId] || 0, rem);
    stockHub[itemId] = (stockHub[itemId] || 0) - fromHub;
    rem -= fromHub;
    if (rem > 0) {
      removeFromInventory(state.player, itemId, rem);
    }
  }

  state.research.unlocked = state.research.unlocked || {};
  state.research.unlocked[nodeId] = true;
  if (node.rewardCredits) {
    state.credits = (Number(state.credits) || 0) + node.rewardCredits;
  }
  state.player.carryMax = getExpectedCarryMax(state);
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

// Postavenú stavbu otáča vždy cez ↻ (forceSelected), v režime POHYB, pri ručne vybranej budove alebo pri ne-pásových budovách.
// Pri pokladaní pásov (bez ručného výberu) R/OTOČIŤ mení smer pre ďalší pás a ukáže náhľad šípky.
export function rotateBuildDirection(state, forceSelected = false) {
  const targetId = state.movingBuildingId || state.selectedBuildingId;
  const targetBuilding = targetId
    ? state.placedBuildings.find((item) => item.id === targetId)
    : null;
  const rotateSelected =
    Boolean(targetBuilding) &&
    (forceSelected ||
      state.selectedTool === "move" ||
      Boolean(state._explicitBuildingSelect) ||
      targetBuilding.type !== "belt");

  if (rotateSelected && targetBuilding) {
    const next = nextDir(targetBuilding.dir || state.buildDir || state.beltDir);
    if (!canPlaceBuilding(state, targetBuilding.type, targetBuilding.x, targetBuilding.y, targetBuilding.id, next)) {
      state.statusMessage = "Po otočení sa stavba nezmestí na toto miesto";
      return;
    }
    const footprint = getBuildingFootprint(targetBuilding.type, next);
    targetBuilding.dir = { ...next };
    targetBuilding.w = footprint.w;
    targetBuilding.h = footprint.h;
    state.beltDir = { ...next };
    state.buildDir = { ...next };

    if (window.coopManager?.role === "client") {
      const reqId = window.coopManager.sendClientAction({
        kind: "rotate_building",
        buildingId: targetBuilding.id,
        dir: { ...next }
      }, "rotate");
      window.coopManager.setOptimisticBuildingPatch?.(targetBuilding.id, { dir: { ...next }, w: footprint.w, h: footprint.h, reqId });
      state.statusMessage = "Otočená stavba";
      return;
    }

    state.statusMessage = "Otočená postavená stavba";
    return;
  }

  if (state.selectedBuildingId && !state._explicitBuildingSelect && state.selectedTool === "belt") {
    state.selectedBuildingId = null;
  }

  const next = nextDir(state.buildDir || state.beltDir);
  state.beltDir = { ...next };
  state.buildDir = { ...next };
  const label = next.dx === 1 ? "VPRAVO" : next.dx === -1 ? "VĽAVO" : next.dy === 1 ? "DOLE" : "HORE";
  state.statusMessage = `Smer stavby: ${label}`;
}

export function setAssemblerRecipe(state, buildingId, nextId) {
  const targetId = buildingId || state.selectedBuildingId;
  if (window.coopManager?.role === "client") {
    if (window.coopManager.isPending("recipe")) return false;
    const b = state.placedBuildings.find((item) => item.id === targetId && item.type === "assembler");
    if (!b || !ASSEMBLER_RECIPES[nextId] || b.recipeId === nextId) return false;
    b.recipeId = nextId;
    const reqId = window.coopManager.sendClientAction({
      kind: "set_recipe",
      buildingId: targetId,
      recipeId: nextId
    }, "recipe");
    window.coopManager.setOptimisticBuildingPatch?.(b.id, { recipeId: nextId, reqId });
    state.statusMessage = `Receptúra Lisu: ${ASSEMBLER_RECIPES[nextId]?.name || nextId}`;
    return true;
  }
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
  if (!state?.selectedBuildingId) return false;
  const b = state.placedBuildings.find((item) => item.id === state.selectedBuildingId);
  if (!b) return false;
  state.movingBuildingId = b.id;
  state.hoverTile = { x: b.x, y: b.y };
  state.statusMessage = "Presuň stavbu potiahnutím alebo ťukni na cieľové miesto";
  return true;
}

export function cancelMoveSelectedBuilding(state) {
  if (!state?.movingBuildingId) return false;
  const buildingId = state.movingBuildingId;
  state.movingBuildingId = null;
  state.hoverTile = null;
  state.selectedBuildingId = state.placedBuildings.some((item) => item.id === buildingId) ? buildingId : null;
  state._explicitBuildingSelect = Boolean(state.selectedBuildingId);
  state.statusMessage = "Presun stavby zrušený";
  return true;
}

// Pred odstránením stavby presunie všetky jej fyzicky uložené predmety do HUB-u.
// itemOnBelt je iba legacy zrkadlo poľa items, preto ho čítame len pri prázdnom zozname.
export function recoverBuildingContentsToHub(state, building) {
  if (!state || !building) return {};
  state.hub = state.hub || { storage: {} };
  state.hub.storage = state.hub.storage || {};
  const recovered = {};
  const add = (itemId, amount) => {
    const qty = Math.max(0, Math.floor(Number(amount) || 0));
    if (!ITEMS[itemId] || qty <= 0) return;
    state.hub.storage[itemId] = (Number(state.hub.storage[itemId]) || 0) + qty;
    recovered[itemId] = (recovered[itemId] || 0) + qty;
  };
  const addMap = (map) => {
    if (!map || typeof map !== "object" || Array.isArray(map)) return;
    for (const [itemId, qty] of Object.entries(map)) add(itemId, qty);
  };

  addMap(building.storage);
  addMap(building.inputs);
  addMap(building.outputs);

  if (Array.isArray(building.items)) {
    for (const item of building.items) add(item?.id, 1);
    if (building.items.length === 0 && building.itemOnBelt) add(building.itemOnBelt, 1);
  } else if (building.itemOnBelt) {
    add(building.itemOnBelt, 1);
  }

  if (building.bufferItem) add(building.bufferItem, 1);
  if (building.type === "miner" && Number(building.bufferOut) > 0) {
    const deposit = (state.deposits || []).find((d) => d.x === building.x && d.y === building.y);
    add(deposit?.item || "iron_ore", building.bufferOut);
  }
  return recovered;
}

export function sellSelectedBuilding(state) {
  if (!state.selectedBuildingId) return;
  if (window.coopManager?.role === "client") {
    window.coopManager.sendClientAction({
      kind: "sell_building",
      buildingId: state.selectedBuildingId
    });
    state.selectedBuildingId = null;
    state.movingBuildingId = null;
    state._explicitBuildingSelect = false;
    state.statusMessage = "Predaj odoslaný hostovi...";
    return;
  }
  const idx = state.placedBuildings.findIndex((item) => item.id === state.selectedBuildingId);
  if (idx === -1) return;
  const removed = state.placedBuildings[idx];
  if (distToRect(state.player.x, state.player.y, removed.x, removed.y, removed.w || 1, removed.h || 1) > BUILD_ACTION_RANGE) {
    state.statusMessage = "Príď bližšie k budove, ktorú chceš predať";
    return false;
  }
  const recovered = recoverBuildingContentsToHub(state, removed);
  state.placedBuildings.splice(idx, 1);
  if (state.movingBuildingId === removed.id) state.movingBuildingId = null;
  state.selectedBuildingId = null;
  state._explicitBuildingSelect = false;

  const refund = Math.max(5, Math.floor((BUILDINGS[removed.type]?.cost || 10) * 0.7));
  state.credits += refund;
  const recoveredCount = Object.values(recovered).reduce((sum, qty) => sum + qty, 0);
  state.statusMessage = recoveredCount > 0
    ? `Predané za +${refund} CR • vrátené ${recoveredCount} ks do HUB-u`
    : `Predané za +${refund} CR`;
}

export function buyUpgrade(state, kind) {
  const up = state.upgrades;
  if (window.coopManager?.role === "client") {
    if (window.coopManager.isPending("upgrade")) return false;
    const tier =
      kind === "backpack"
        ? up.backpackTier || 1
        : kind === "exosuit"
        ? up.exosuitTier || 1
        : up.logisticsTier || 1;
    window.coopManager.sendClientAction({
      kind: "buy_upgrade",
      upgradeKind: kind,
      currentTier: tier
    }, "upgrade");
    state.statusMessage = "Nákup vylepšenia odoslaný hostovi...";
    return true;
  }

  if (kind === "backpack") {
    const tier = up.backpackTier || 1;
    const cost = tier * 160;
    if (state.credits < cost) {
      state.statusMessage = `Batoh vylepšenie stojí ${cost} CR`;
      return false;
    }
    state.credits -= cost;
    up.backpackTier = tier + 1;
    state.player.carryMax = getExpectedCarryMax(state);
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
  const zones = state?.zones || [];
  const region = getBiomeRegionAt(state?.planetId, tx, ty);
  const owningZone = region && zones.find((zone) => zone.id === region.zoneId);
  if (owningZone) return owningZone.unlocked === true;
  // Minimal/custom test states and older third-party map definitions may not include region IDs.
  return zones.some((zone) => zone.unlocked && tx >= zone.x1 && tx <= zone.x2 && ty >= zone.y1 && ty <= zone.y2);
}

const EXPLORATION_REVEAL_RADIUS = 3.25;
const exploredTileSetCache = new WeakMap();

export function isTileExplored(state, tx, ty) {
  const mapSize = Math.max(1, Number(state?.mapSize) || MAP_SIZE);
  const x = Math.floor(Number(tx));
  const y = Math.floor(Number(ty));
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x >= mapSize || y >= mapSize) return false;
  const explored = state?.exploredTiles;
  if (!Array.isArray(explored)) return false;
  let exploredSet = exploredTileSetCache.get(explored);
  if (!exploredSet) {
    exploredSet = new Set(explored);
    exploredTileSetCache.set(explored, exploredSet);
  }
  return exploredSet.has(y * mapSize + x);
}

export function revealExploredTiles(state, worldX, worldY, radius = EXPLORATION_REVEAL_RADIUS) {
  if (!state || !Number.isFinite(Number(worldX)) || !Number.isFinite(Number(worldY))) return 0;
  const mapSize = Math.max(1, Number(state.mapSize) || MAP_SIZE);
  const revealRadius = Math.max(0.5, Math.min(8, Number(radius) || EXPLORATION_REVEAL_RADIUS));
  const minX = Math.max(0, Math.floor(worldX - revealRadius));
  const maxX = Math.min(mapSize - 1, Math.floor(worldX + revealRadius));
  const minY = Math.max(0, Math.floor(worldY - revealRadius));
  const maxY = Math.min(mapSize - 1, Math.floor(worldY + revealRadius));
  const tiles = new Set(Array.isArray(state.exploredTiles) ? state.exploredTiles : []);
  let added = 0;
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      const dx = tx + 0.5 - worldX;
      const dy = ty + 0.5 - worldY;
      if (dx * dx + dy * dy > revealRadius * revealRadius || !isTileUnlocked(state, tx, ty)) continue;
      const key = ty * mapSize + tx;
      if (!tiles.has(key)) {
        tiles.add(key);
        added++;
      }
    }
  }
  if (added) state.exploredTiles = [...tiles].slice(-mapSize * mapSize);
  else if (!Array.isArray(state.exploredTiles)) state.exploredTiles = [];
  return added;
}

/**
 * Gives a newly discovered story sector a small first-look around its relay pad.
 * Further exploration still depends on the player's movement and normal Fog of War.
 */
export function revealBiomeLandingTiles(state, zone, radius = 2.15) {
  if (!state || !zone?.unlocked || !Number.isFinite(Number(zone.padX)) || !Number.isFinite(Number(zone.padY))) return 0;
  return revealExploredTiles(state, Number(zone.padX) + 0.5, Number(zone.padY) + 0.5, radius);
}

const BUILD_ACTION_RANGE = 5.5;

export function isPlayerWithinBuildRange(state, tx, ty, player = state?.player) {
  return Boolean(player) && Number.isFinite(player.x) && Number.isFinite(player.y) &&
    distToRect(player.x, player.y, tx, ty, 1, 1) <= BUILD_ACTION_RANGE;
}

export function distToRect(px, py, rx, ry, rw, rh) {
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
  const market = state.marketPost;
  if (market && tx >= market.x && tx < market.x + market.w && ty >= market.y && ty < market.y + market.h) {
    return "market";
  }
  const e = state.expeditionPad;
  if (tx >= e.x && tx < e.x + e.w && ty >= e.y && ty < e.y + e.h) {
    return "expedition";
  }
  const lp = state.launchPad;
  if (lp && tx >= lp.x && tx < lp.x + lp.w && ty >= lp.y && ty < lp.y + lp.h) {
    return "launchPad";
  }
  for (const b of state.placedBuildings || []) {
    if (b.id === ignoreId) continue;
    const def = BUILDINGS[b.type] || {};
    const width = Math.max(1, Number(b.w || def.footprintW) || 1);
    const height = Math.max(1, Number(b.h || def.footprintH) || 1);
    if (tx >= b.x && tx < b.x + width && ty >= b.y && ty < b.y + height) return b;
  }
  return null;
}

export function getBuildingFootprint(type, dir = { dx: 1, dy: 0 }) {
  const def = BUILDINGS[type] || {};
  const width = Math.max(1, Number(def.footprintW) || 1);
  const height = Math.max(1, Number(def.footprintH) || 1);
  const vertical = Number(dir?.dx) === 0 && Number(dir?.dy) !== 0;
  return vertical ? { w: height, h: width } : { w: width, h: height };
}

export function canPlaceBuilding(state, type, tx, ty, ignoreId = null, dir = state?.buildDir || state?.beltDir) {
  const mapSize = state?.mapSize || MAP_SIZE;
  const def = BUILDINGS[type];
  if (!def || tx < 0 || ty < 0 || tx >= mapSize || ty >= mapSize) return false;
  const footprint = getBuildingFootprint(type, dir);
  const width = footprint.w;
  const height = footprint.h;
  if (tx + width > mapSize || ty + height > mapSize) return false;
  if (!isBuildingUnlocked(state, type)) return false;

  const deposits = state.deposits || [];
  const ruins = state.ruins || [];
  const fixedStructures = [
    state.hub,
    state.furnaceSite,
    state.expeditionPad,
    state.marketPost,
    state.launchPad
  ].filter(Boolean);
  for (let ox = 0; ox < width; ox++) {
    for (let oy = 0; oy < height; oy++) {
      const x = tx + ox;
      const y = ty + oy;
      if (!isTileUnlocked(state, x, y) || getBuildingAt(state, x, y, ignoreId)) return false;
      if (fixedStructures.some((building) => {
        const bx = Number(building.x) || 0;
        const by = Number(building.y) || 0;
        const bw = Math.max(1, Number(building.w) || 1);
        const bh = Math.max(1, Number(building.h) || 1);
        return x >= bx && x < bx + bw && y >= by && y < by + bh;
      })) return false;
      if (ruins.some((item) => item.x === x && item.y === y)) return false;
      const hasDeposit = deposits.some((item) => item.x === x && item.y === y);
      if (hasDeposit && !(type === "miner" && x === tx && y === ty)) return false;
    }
  }

  if (type === "miner" && !deposits.some((item) => item.x === tx && item.y === ty)) return false;
  return true;
}

export function placeBuildingAt(state, type, tx, ty, actor = state?.player) {
  if (window.coopManager?.role === "client") {
    if (!actor || !isPlayerWithinBuildRange(state, tx, ty, actor)) {
      state.statusMessage = "Cieľ stavby je mimo dosahu hráča";
      return false;
    }
    if (state.movingBuildingId) {
      const movingRangeTarget = state.placedBuildings.find((item) => item.id === state.movingBuildingId);
      if (!movingRangeTarget || distToRect(actor.x, actor.y, movingRangeTarget.x, movingRangeTarget.y, movingRangeTarget.w || 1, movingRangeTarget.h || 1) > BUILD_ACTION_RANGE) {
        state.statusMessage = "Príď bližšie k budove, ktorú chceš presunúť";
        return false;
      }
      const movingB = state.placedBuildings.find((item) => item.id === state.movingBuildingId);
      if (!movingB || !canPlaceBuilding(state, movingB.type, tx, ty, movingB.id, movingB.dir)) {
        state.statusMessage =
          movingB?.type === "miner" ? "Vrták musí stáť na ložisku rudy!" : "Na toto miesto sa nedá presunúť";
        return false;
      }
      movingB.x = tx;
      movingB.y = ty;
      const reqId = window.coopManager.sendClientAction({
        kind: "move_building",
        buildingId: state.movingBuildingId,
        x: tx,
        y: ty
      }, "move_building");
      window.coopManager.setOptimisticBuildingPatch?.(movingB.id, { x: tx, y: ty, reqId });
      state.movingBuildingId = null;
      state.selectedBuildingId = movingB.id;
      state.statusMessage = "Stavba posunutá";
      return true;
    }

    if (type === "demolish") {
      const target = state.placedBuildings.find((b) => b.x === tx && b.y === ty);
      if (!target) {
        state.statusMessage = "Tu nie je žiadna rozoberateľná stavba";
        return false;
      }
      const key = `demolish:${tx}:${ty}`;
      if (state._lastClientBuildKey === key && Date.now() - (state._lastClientBuildAt || 0) < 600) {
        return false;
      }
      state._lastClientBuildKey = key;
      state._lastClientBuildAt = Date.now();
      if (state.selectedBuildingId === target.id) {
        state.selectedBuildingId = null;
        state._explicitBuildingSelect = false;
      }
      window.coopManager.sendClientAction({
        kind: "demolish",
        tool: "demolish",
        x: tx,
        y: ty
      });
      state.statusMessage = "Zbúranie odoslané hostovi...";
      return true;
    }

    const def = BUILDINGS[type];
    if (!def) return false;
    if (!isBuildingUnlocked(state, type)) {
      state.statusMessage = state.furnaceSite.completed
        ? "Najprv odomkni výskum Základná automatizácia (Kapitola 0)!"
        : "Najprv ručne oprav Pec a dokonči Kapitolu 0!";
      return false;
    }
    if (state.credits < def.cost) {
      state.statusMessage = `Nedostatok kreditov (${def.cost} CR)`;
      return false;
    }
    if (!canPlaceBuilding(state, type, tx, ty, null, state.buildDir || state.beltDir)) {
      state.statusMessage =
        type === "miner" ? "Vrták musí stáť na ložisku rudy!" : "Na toto pole sa nedá postaviť";
      return false;
    }

    const key = `${type}:${tx}:${ty}`;
    if (state._lastClientBuildKey === key && Date.now() - (state._lastClientBuildAt || 0) < 650) {
      return false;
    }
    state._lastClientBuildKey = key;
    state._lastClientBuildAt = Date.now();

    state._explicitBuildingSelect = false;
    state._pendingSelectTile = { x: tx, y: ty, at: Date.now() };
    window.coopManager.sendClientAction({
      kind: "build",
      tool: type,
      x: tx,
      y: ty,
      dir: state.buildDir || state.beltDir || { dx: 1, dy: 0 }
    });
    state.statusMessage = `Staviam ${def.name}...`;
    return true;
  }

  if (state.movingBuildingId) {
    const b = state.placedBuildings.find((item) => item.id === state.movingBuildingId);
    if (!b) {
      state.movingBuildingId = null;
      return false;
    }
    if (!actor || distToRect(actor.x, actor.y, b.x, b.y, b.w || 1, b.h || 1) > BUILD_ACTION_RANGE || !isPlayerWithinBuildRange(state, tx, ty, actor)) {
      state.statusMessage = "Príď bližšie k budove a cieľovému miestu";
      return false;
    }
    if (!canPlaceBuilding(state, b.type, tx, ty, b.id, b.dir)) {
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
    if (!isPlayerWithinBuildRange(state, tx, ty, actor)) {
      state.statusMessage = "Príď bližšie k budove, ktorú chceš zbúrať";
      return false;
    }
    const recovered = recoverBuildingContentsToHub(state, removed);
    state.placedBuildings.splice(idx, 1);
    if (state.movingBuildingId === removed.id) state.movingBuildingId = null;
    if (state.selectedBuildingId === removed.id) {
      state.selectedBuildingId = null;
      state._explicitBuildingSelect = false;
    }
    const refund = Math.max(5, Math.floor((BUILDINGS[removed.type]?.cost || 10) * 0.7));
    state.credits += refund;
    const recoveredCount = Object.values(recovered).reduce((sum, qty) => sum + qty, 0);
    state.statusMessage = recoveredCount > 0
      ? `Zbúrané za +${refund} CR • vrátené ${recoveredCount} ks do HUB-u`
      : `Predané za +${refund} CR`;
    return true;
  }

  const def = BUILDINGS[type];
  if (!def) return false;

  if (!isBuildingUnlocked(state, type)) {
    state.statusMessage = state.furnaceSite.completed
      ? "Najprv odomkni výskum Základná automatizácia (Kapitola 0)!"
      : "Najprv ručne oprav Pec a dokonči Kapitolu 0!";
    return false;
  }

  if (state.credits < def.cost) {
    state.statusMessage = `Nedostatok kreditov (${def.cost} CR)`;
    return false;
  }
  const materialStock = state.hub?.storage || {};
  const materialNeeds = def.requiredMaterials || {};
  const missingMaterials = Object.entries(materialNeeds).filter(([id, qty]) => (Number(materialStock[id]) || 0) < qty);
  if (missingMaterials.length) {
    state.statusMessage = "Nedostatok materiálov v HUB-e: " + missingMaterials.map(([id, qty]) => `${ITEMS[id]?.name || id} ${Math.max(0, qty - (Number(materialStock[id]) || 0))}`).join(", ");
    return false;
  }
  if (type === "habitat_dome" && (state.placedBuildings || []).filter((item) => item.type === "habitat_dome").length >= 3) {
    state.statusMessage = "Dosiahnutý limit troch obytných kupol.";
    return false;
  }
  if (!isPlayerWithinBuildRange(state, tx, ty, actor)) {
    state.statusMessage = "Príď bližšie k miestu stavby";
    return false;
  }
  if (!canPlaceBuilding(state, type, tx, ty)) {
    state.statusMessage =
      type === "miner" ? "Vrták musí stáť na ložisku rudy!" : "Na toto pole sa nedá postaviť";
    return false;
  }

  const dir = state.buildDir || state.beltDir || { dx: 1, dy: 0 };
  state.credits -= def.cost;
  for (const [itemId, qty] of Object.entries(materialNeeds)) materialStock[itemId] -= qty;
  const created = {
    id: `${type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    x: tx,
    y: ty,
    w: getBuildingFootprint(type, dir).w,
    h: getBuildingFootprint(type, dir).h,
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
  state._explicitBuildingSelect = false;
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

  const nearbyRuin = (state.ruins || []).find((ruin) => !ruin.discovered && isTileUnlocked(state, ruin.x, ruin.y) && Math.hypot(p.x - (ruin.x + 0.5), p.y - (ruin.y + 0.5)) < 1.5);
  if (nearbyRuin) return { kind: "ruin", ruin: nearbyRuin };

  const lp = state.launchPad;
  if (lp && !lp.completed && distToRect(p.x, p.y, lp.x, lp.y, lp.w, lp.h) < 1.2) {
    return { kind: "launchPad", launchPad: lp };
  }

  const nearReactor = (state.placedBuildings || []).find(
    (b) => b.type === "nuclear_reactor" && Math.hypot(p.x - (b.x + 0.5), p.y - (b.y + 0.5)) < 1.2
  );
  if (nearReactor) return { kind: "nuclear_reactor", building: nearReactor };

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

  const market = state.marketPost;
  if (market && distToRect(p.x, p.y, market.x, market.y, market.w, market.h) < 1.2) {
    return { kind: "market", market };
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
    case "ruin": return "PRESKÚMAŤ (E)";
    case "zone": return `ODOMKNÚŤ (${target.zone.cost})`;
    case "launchPad": return "MODUL (E)";
    case "nuclear_reactor": return "REAKTOR (E)";
    case "assembler": return "LIS (E)";
    case "storage": return "SKLAD (E)";
    case "furnaceSite": return "STAVAŤ (E)";
    case "furnace": return "PEC (E)";
    case "hub": return "HUB (E)";
    case "market": return "PREDAŤ SUROVINY (E)";
    case "expedition": return "EXPEDÍCIE (E)";
    default: return "AKCIA (E)";
  }
}

export function discoverRuin(state, ruinId, choice = "recover") {
  const ruin = (state?.ruins || []).find((item) => item.id === ruinId);
  if (!ruin || ruin.discovered || !isTileUnlocked(state, ruin.x, ruin.y)) return false;
  const player = state.player;
  if (!player || Math.hypot(player.x - (ruin.x + 0.5), player.y - (ruin.y + 0.5)) >= 1.5) return false;
  if (choice !== "recover" && choice !== "survey") return false;
  ruin.discovered = true;
  ruin.choice = choice;
  const baseReward = Math.max(0, Math.floor(Number(ruin.rewardCredits) || 0));
  const reward = choice === "survey" ? Math.round(baseReward * 1.5) : baseReward;
  state.credits = (Number(state.credits) || 0) + reward;
  const storyClue = recordBiomeDiscoveryClue(state, ruin.biome, "ruin", ruin.id);
  const storyMessage = storyClue ? " • PRÍBEHOVÁ STOPA: " + storyClue.title + " — " + storyClue.description : "";
  if (choice === "recover") {
    const salvageId = ruin.salvageItem;
    const salvageQty = Math.max(0, Math.floor(Number(ruin.salvageQuantity) || 0));
    const salvageName = salvageQty > 0 && ITEMS[salvageId] ? ITEMS[salvageId].name : null;
    if (salvageName) {
      state.hub = state.hub || { storage: {} };
      state.hub.storage = state.hub.storage || {};
      state.hub.storage[salvageId] = (Number(state.hub.storage[salvageId]) || 0) + salvageQty;
    }
    state.statusMessage = "Objavené: " + ruin.name + " • " + ruin.lore + " • Obnova: +" + reward + " CR" + (salvageName ? " • HUB: +" + salvageQty + "× " + salvageName : "") + storyMessage;
  } else {
    state.research = state.research || { unlocked: {} };
    state.research.unlocked = state.research.unlocked || {};
    state.research.archaeologyData = Math.max(0, Number(state.research.archaeologyData) || 0) + 1;
    const biomeId = ruin.biome;
    const surveyableBiomes = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"];
    state.research.surveyedBiomes = Array.isArray(state.research.surveyedBiomes) ? state.research.surveyedBiomes : [];
    if (surveyableBiomes.includes(biomeId) && !state.research.surveyedBiomes.includes(biomeId)) state.research.surveyedBiomes.push(biomeId);
    const surveyCount = surveyableBiomes.filter((id) => state.research.surveyedBiomes.includes(id)).length;
    let milestoneMessage = "";
    if (surveyCount === surveyableBiomes.length && !state.research.allBiomesSurveyRewardClaimed) {
      state.research.allBiomesSurveyRewardClaimed = true;
      state.credits += 300;
      state.hub = state.hub || { storage: {} };
      state.hub.storage = state.hub.storage || {};
      state.hub.storage.crystal_core = (Number(state.hub.storage.crystal_core) || 0) + 1;
      milestoneMessage = " • MILNÍK: všetkých 5 biómov zmapovaných • +300 CR • HUB: +1× Energetické jadro";
    }
    state.statusMessage = "Objavené: " + ruin.name + " • Prieskumný sken uložený do výskumu • +" + reward + " CR • Dáta starých civilizácií: " + state.research.archaeologyData + " • Biómy: " + surveyCount + "/5" + milestoneMessage + storyMessage;
  }
  return true;
}

export function triggerPlayerAction(state, dt = 0.016) {
  const p = state.player;
  p.inventory = p.inventory || {};
  p.carryMax = p.carryMax || getExpectedCarryMax(state);
  syncLegacyCarry(p);
  const totalCarried = getTotalCarried(p);

  const isCoopClient = window.coopManager?.role === "client";
  if (isCoopClient && window.coopManager.isPending("action")) {
    return;
  }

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
    const baseMineSec = STARTER_CONFIG.manualMiningSec || 4.0;
    p.mineProgress = (p.mineProgress || 0) + (dt / baseMineSec) * exoBonus;
    if (p.mineProgress >= 1) {
      p.mineProgress = 0;
      if (isCoopClient) {
        const reqId = window.coopManager.sendClientAction({ kind: "mine", depositId: nearDeposit.id }, "action");
        if (reqId == null) p.mineProgress = 0.95;
        else state.statusMessage = "Ťažba potvrdená u hosta...";
      } else {
        const added = addToInventory(p, nearDeposit.item, 1);
        if (added > 0) {
          p.activeItem = nearDeposit.item;
          state.statusMessage = `Vyťažené: +1× ${ITEMS[nearDeposit.item]?.name} (Batoh: ${getTotalCarried(p)}/${p.carryMax})`;
        }
      }
    }
    return;
  }

  const nearbyRuin = (state.ruins || []).find((ruin) =>
    !ruin.discovered &&
    isTileUnlocked(state, ruin.x, ruin.y) &&
    Math.hypot(p.x - (ruin.x + 0.5), p.y - (ruin.y + 0.5)) < 1.5
  );
  if (nearbyRuin) {
    if (isCoopClient) {
      state.statusMessage = "Objavovanie ruín vykonáva hostiteľ — počkaj na synchronizáciu.";
    } else {
      discoverRuin(state, nearbyRuin.id);
    }
    return;
  }

  for (const z of state.zones) {
    if (!z.unlocked && z.padX !== null && z.padY !== null) {
      const d = Math.hypot(p.x - (z.padX + 0.5), p.y - (z.padY + 0.5));
      if (d < 1.25) {
        if (isCoopClient) {
          window.coopManager.sendClientAction({ kind: "unlock_zone", zoneId: z.id }, "action");
          state.statusMessage = `Odomykám zónu ${z.name} u hosta...`;
          return;
        }
        const discovery = getBiomeZoneDiscoveryStatus(state, z.id);
        if (discovery.required && !discovery.ready) {
          state.statusMessage = "Neznáma oblasť: " + discovery.requirement.title + " • Chýbajúce stopy: " +
            discovery.missing.map((id) => ({
              rust_archive: "archív prvej kolónie",
              rust_signal: "záchranná expedícia",
              copper_relay: "medený komunikačný uzol",
              copper_expedition: "obnova relé",
              silicon_lab: "kryštálové laboratórium",
              silicon_survey: "vedecký prieskum kryštálov",
              carbon_pump: "opustená čerpacia stanica",
              carbon_expedition: "prieskum hlbinnej studne"
            }[id] || id)).join(", ");
        } else if (discovery.required || state.credits >= z.cost) {
          if (!discovery.required) state.credits -= z.cost;
          z.unlocked = true;
          if (discovery.required) {
            createBiomeDiscoveryReveal(state, z.id);
            revealBiomeLandingTiles(state, z, 2.15);
          }
          state.statusMessage = discovery.required
            ? "SIGNÁL POTVRDENÝ • OBLASŤ ODHALENÁ: " + z.name + " • " + discovery.requirement.title
            : "Odomknutá zóna: " + z.name;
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
        const qty = Math.min(need, have);
        if (isCoopClient) {
          window.coopManager.sendClientAction({
            kind: "transfer",
            targetKind: "launchPad",
            mode: "put",
            itemId,
            qty,
            clientHave: have
          }, "action");
          return;
        }
        const removed = removeFromInventory(p, itemId, qty);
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
      const freeBag = p.carryMax - totalCarried;
      const taken = Math.min(nearAssembler.outputs[readyKey], freeBag);
      if (isCoopClient) {
        window.coopManager.sendClientAction({
          kind: "transfer",
          targetKind: "assembler",
          mode: "take",
          buildingId: nearAssembler.id,
          itemId: readyKey,
          qty: taken,
          clientFreeBag: freeBag
        }, "action");
        return;
      }
      const added = addToInventory(p, readyKey, taken);
      nearAssembler.outputs[readyKey] -= added;
      state.statusMessage = `Zobrané z Lisu: ${added}× ${ITEMS[readyKey]?.name}`;
      return;
    }

    for (const [reqItem, reqQty] of Object.entries(recipe.inputs)) {
      const have = p.inventory[reqItem] || 0;
      if (have > 0) {
        const moveQty = Math.min(have, reqQty * 3);
        if (isCoopClient) {
          window.coopManager.sendClientAction({
            kind: "transfer",
            targetKind: "assembler",
            mode: "put",
            buildingId: nearAssembler.id,
            itemId: reqItem,
            qty: moveQty,
            clientHave: have
          }, "action");
          return;
        }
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
    const reqIron = f.requiredIron ?? STARTER_CONFIG.furnaceRepair.iron_ore ?? 4;
    const reqCoal = f.requiredCoal ?? STARTER_CONFIG.furnaceRepair.coal ?? 2;
    const repairNeeds = [
      ["iron_ore", "deliveredIron", reqIron],
      ["coal", "deliveredCoal", reqCoal]
    ];
    for (const [k, prop, reqAmt] of repairNeeds) {
      const curDone = f[prop] || 0;
      const need = Math.max(0, reqAmt - curDone);
      const have = p.inventory[k] || 0;
      if (need > 0 && have > 0) {
        const qty = Math.min(need, have);
        if (isCoopClient) {
          window.coopManager.sendClientAction({
            kind: "transfer",
            targetKind: "furnaceSite",
            mode: "put",
            itemId: k,
            qty,
            clientHave: have
          }, "action");
          return;
        }
        const take = removeFromInventory(p, k, qty);
        f[prop] = curDone + take;
        f.deliveredOre = (f.deliveredIron || 0) + (f.deliveredCoal || 0);
        f.requiredOre = reqIron + reqCoal;
        if ((f.deliveredIron || 0) >= reqIron && (f.deliveredCoal || 0) >= reqCoal) {
          f.completed = true;
          const starterCost = RESEARCH_NODES.basic_automation?.cost || { iron_plate: 40, wire_coil: 40, coal: 20 };
          state.statusMessage = `Centrálna pec je opravená! Vytav ingoty, vyrob ${starterCost.iron_plate}× Plát a ${starterCost.wire_coil}× Drôt, priprav ${starterCost.coal}× Uhlie a odomkni Základnú automatizáciu.`;
        } else {
          state.statusMessage = `Oprava pece: Fe ${f.deliveredIron || 0}/${reqIron} • Uhlie ${f.deliveredCoal || 0}/${reqCoal}`;
        }
        return;
      }
    }
    state.statusMessage = `Oprava pece (Fe: ${f.deliveredIron || 0}/${reqIron}, Uhlie: ${f.deliveredCoal || 0}/${reqCoal}) — vyťaž železo a uhlie pri ložiskách.`;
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
        const freeBag = p.carryMax - totalCarried;
        if (isCoopClient) {
          window.coopManager.sendClientAction({
            kind: "transfer",
            targetKind: "furnace",
            mode: "take",
            itemId,
            qty: Math.min(avail, freeBag),
            clientFreeBag: freeBag
          }, "action");
          return;
        }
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
        const qty = Math.min(have, 8);
        if (isCoopClient) {
          window.coopManager.sendClientAction({
            kind: "transfer",
            targetKind: "furnace",
            mode: "put",
            itemId,
            qty,
            clientHave: have
          }, "action");
          return;
        }
        const rem = removeFromInventory(p, itemId, qty);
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
        const have = p.inventory[targetKey];
        if (isCoopClient) {
          window.coopManager.sendClientAction({
            kind: "transfer",
            targetKind: "hub",
            mode: "put",
            itemId: targetKey,
            qty: have,
            clientHave: have
          }, "action");
          return;
        }
        const count = removeFromInventory(p, targetKey, have);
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
        "uranium",
        "crystal",
        "titanium",
        "oil",
        "coal",
        "silicon_ore",
        "copper_ore",
        "iron_ore"
      ];
      for (const key of priority) {
        const avail = state.hub.storage[key] || 0;
        if (avail > 0) {
          const freeBag = p.carryMax - totalCarried;
          const take = Math.min(freeBag, avail);
          if (isCoopClient) {
            window.coopManager.sendClientAction({
              kind: "transfer",
              targetKind: "hub",
              mode: "take",
              itemId: key,
              qty: take,
              clientFreeBag: freeBag
            }, "action");
            return;
          }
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

  const market = state.marketPost;
  const distMarket = market ? distToRect(p.x, p.y, market.x, market.y, market.w, market.h) : Infinity;
  if (distMarket < 1.2) {
    if (totalCarried <= 0) {
      state.statusMessage = "Výkupňa surovín: batoh je prázdny. Prines rudu alebo vyrobený materiál a vymeň ho za CR.";
      return;
    }
    const sellKey =
      p.activeItem && (p.inventory[p.activeItem] || 0) > 0
        ? p.activeItem
        : Object.keys(p.inventory).find((k) => (p.inventory[k] || 0) > 0);
    if (sellKey) {
      const have = p.inventory[sellKey];
      if (isCoopClient) {
        window.coopManager.sendClientAction({
          kind: "transfer",
          targetKind: "market",
          mode: "sell",
          itemId: sellKey,
          qty: have,
          clientHave: have
        }, "action");
        return;
      }
      const qty = removeFromInventory(p, sellKey, have);
      const unitPrice = ITEMS[sellKey]?.sellPrice || 10;
      const earned = qty * unitPrice * Math.max(0.5, Math.min(2, Number(state.debugBalance?.incomeMultiplier) || 1));
      state.credits += earned;
      state.statusMessage = `Výkupňa: predané ${qty}× ${ITEMS[sellKey]?.name} za +${earned} CR. V menu môžeš zvoliť aj iný materiál.`;
    }
  }
}

const PLAYER_COLLISION_RADIUS = 0.22;

export const EXPEDITION_MISSIONS = {
  signal: {
    id: "signal", name: "Stopa starého signálu", biome: "volcanic_rift", requiredBiome: "volcanic_rift",
    description: "Preverenie starého vysielača za vulkanickou roklinou.",
    duration: 120, costs: { fuel: 4, wire_coil: 4 }, credits: 180,
    rewards: { silicon_wafer: 4, crystal_core: 1, titanium_ingot: 2 },
    weatherRisk: ["storm"], riskLoss: 0.25
  },
  salvage: {
    id: "salvage", name: "Zber opusteného skladu", biome: "rustlands", requiredBiome: "rustlands",
    description: "Záchranný tím prehľadá opustený priemyselný sklad a odvezie použiteľné diely.",
    duration: 90, costs: { fuel: 3, wire_coil: 2 }, credits: 110,
    rewards: { iron_plate: 6, copper_ingot: 4 },
    weatherRisk: ["storm", "rain"], riskLoss: 0.2
  },
  relay: {
    id: "relay", name: "Obnova medeného relé", biome: "copper_dunes",
    description: "Technici obnovia starý komunikačný uzol a vytiahnu medené vodiče z piesku.",
    duration: 105, costs: { fuel: 3, wire_coil: 2 }, credits: 150,
    rewards: { copper_ingot: 5, wire_coil: 3 },
    requiredBiome: "copper_dunes", weatherRisk: ["storm", "wind"], riskLoss: 0.18
  },
  deepwell: {
    id: "deepwell", name: "Prieskum ropnej studne", biome: "carbon_basin",
    description: "Ťažobný tím preverí starú ropnú studňu a zabezpečí zvyšné zásoby paliva.",
    duration: 140, costs: { fuel: 5, wire_coil: 3 }, credits: 220,
    rewards: { fuel: 6, iron_plate: 4, crystal_core: 1 },
    requiredBiome: "carbon_basin", weatherRisk: ["storm", "rain"], riskLoss: 0.2
  },
  survey: {
    id: "survey", name: "Vedecký prieskum kryštálov", biome: "silicon_highlands",
    description: "Geologický tím zmapuje kryštálové žily a odoberie vzorky.",
    duration: 160, costs: { fuel: 5, wire_coil: 3 }, credits: 260,
    rewards: { silicon_wafer: 3, crystal_core: 2 },
    archaeologyData: 1, requiredBiome: "silicon_highlands",
    weatherRisk: ["storm"], riskLoss: 0.15
  }
};

export function startExpedition(state, missionId = "signal") {
  const pad = state?.expeditionPad;
  if (!pad || !state.player || distToRect(state.player.x, state.player.y, pad.x, pad.y, pad.w, pad.h) > 1.2) {
    if (state) state.statusMessage = "Príď bližšie k expedičnému centru.";
    return false;
  }
  if (!state.launchPad?.completed || !state.research?.unlocked?.thermal_suit || (Number(state.research?.archaeologyData) || 0) < 2) {
    state.statusMessage = "Expedícia vyžaduje dokončený Štartovací modul, Termálnu ochranu a 2 archívne dáta.";
    return false;
  }
  const config = EXPEDITION_MISSIONS[missionId];
  if (!config) { state.statusMessage = "Neznámy typ expedície."; return false; }
  if (config.requiredBiome && !(state.zones || []).some((zone) => zone.unlocked && zone.biome === config.requiredBiome)) {
    state.statusMessage = "Táto expedícia vyžaduje odomknutý bióm: " + config.requiredBiome + ".";
    return false;
  }
  const mission = pad.mission || (pad.mission = { status: "idle", remaining: 0, completedRuns: 0 });
  if (mission.status !== "idle") {
    state.statusMessage = mission.status === "active" ? "Expedičný tím je stále v teréne." : "Expedícia čaká na vyzdvihnutie návratovej zásielky.";
    return false;
  }
  const inventory = state.player.inventory || (state.player.inventory = {});
  const storage = state.hub?.storage || {};
  for (const [item, qty] of Object.entries(config.costs)) {
    if ((Number(storage[item]) || 0) + (Number(inventory[item]) || 0) < qty) {
      state.statusMessage = config.name + " nemôže vyraziť: chýbajú suroviny (" + Object.entries(config.costs).map(([id, amount]) => amount + "× " + (ITEMS[id]?.name || id)).join(", ") + ").";
      return false;
    }
  }
  state.hub = state.hub || { storage: {} };
  state.hub.storage = state.hub.storage || {};
  for (const [item, qty] of Object.entries(config.costs)) {
    const fromHub = Math.min(Number(state.hub.storage[item]) || 0, qty);
    state.hub.storage[item] = (Number(state.hub.storage[item]) || 0) - fromHub;
    const rest = qty - fromHub;
    if (rest > 0) inventory[item] = (Number(inventory[item]) || 0) - rest;
  }
  const weather = state.environment?.weather || "clear";
  const scouts = Math.min(2, (state.colony?.colonists || []).filter((c) => c.profession === "scout" && isColonistHealthy(c) && c.workBuildingId === "expedition_pad").length);
  const duration = Math.max(30, Math.ceil(config.duration * (1 - scouts * 0.1)));
  mission.status = "active";
  mission.missionId = config.id;
  mission.duration = duration;
  mission.scoutCount = scouts;
  mission.remaining = duration;
  mission.dispatchWeather = weather;
  mission.riskPenalty = config.weatherRisk.includes(weather) ? config.riskLoss : 0;
  state.statusMessage = config.name + " vyrazila. Návrat približne o " + duration + " sekúnd herného času." + (scouts ? " Prieskumníci skracujú cestu o " + (scouts * 10) + " %." : "") +
    (mission.riskPenalty > 0 ? " Aktuálne počasie zvyšuje riziko straty časti nákladu." : "");
  return true;
}

export function advanceExpedition(state, dt) {
  const mission = state?.expeditionPad?.mission;
  if (!mission || mission.status !== "active") return false;
  mission.remaining = Math.max(0, (Number(mission.remaining) || 0) - Math.max(0, Number(dt) || 0));
  if (mission.remaining <= 0) {
    mission.status = "ready";
    state.statusMessage = "Expedičný tím sa vrátil! V expedičnom centre čaká návratová zásielka.";
    return true;
  }
  return false;
}

export function claimExpeditionReward(state) {
  const mission = state?.expeditionPad?.mission;
  if (!mission || mission.status !== "ready") {
    if (state) state.statusMessage = "Návratová zásielka zatiaľ nie je pripravená.";
    return false;
  }
  const config = EXPEDITION_MISSIONS[mission.missionId];
  if (!config) {
    state.statusMessage = "Návratová zásielka obsahuje neznámy typ expedície. Náklad zostal bezpečne uzamknutý.";
    return false;
  }
  state.hub = state.hub || { storage: {} };
  state.hub.storage = state.hub.storage || {};
  const penalty = Math.max(0, Math.min(0.9, Number(mission.riskPenalty) || 0));
  const delivered = [];
  for (const [item, qty] of Object.entries(config.rewards)) {
    const amount = Math.max(0, Math.floor(qty * (1 - penalty)));
    state.hub.storage[item] = (Number(state.hub.storage[item]) || 0) + amount;
    if (amount > 0) delivered.push(amount + "× " + (ITEMS[item]?.name || item));
  }
  const credits = Math.floor(config.credits * (1 - penalty));
  state.credits = (Number(state.credits) || 0) + credits;
  state.research = state.research || { unlocked: {} };
  if (config.archaeologyData) {
    state.research.archaeologyData = Math.max(0, Number(state.research.archaeologyData) || 0) + config.archaeologyData;
  }
  const completedId = config.id;
  const storyClue = recordBiomeDiscoveryClue(state, config.biome, "expedition", config.id);
  const storyMessage = storyClue ? " • PRÍBEHOVÁ STOPA: " + storyClue.title + " — " + storyClue.description : "";
  state.research.expeditionsCompleted = state.research.expeditionsCompleted || {};
  state.research.expeditionsCompleted[config.biome] = (Number(state.research.expeditionsCompleted[config.biome]) || 0) + 1;
  state.research.expeditionsTotal = (Number(state.research.expeditionsTotal) || 0) + 1;
  mission.status = "idle";
  mission.remaining = 0;
  mission.completedRuns = (Number(mission.completedRuns) || 0) + 1;
  mission.lastMissionId = completedId;
  mission.lastRiskPenalty = penalty;
  mission.missionId = null;
  mission.dispatchWeather = null;
  mission.riskPenalty = 0;
  mission.duration = 0;
  mission.scoutCount = 0;
  const biomeRuns = state.research.expeditionsCompleted[config.biome];
  state.statusMessage = "Expedícia dokončená (" + config.name + "): " + delivered.join(", ") + " a +" + credits + " CR" +
    (config.archaeologyData ? " • +" + config.archaeologyData + " archívne dáta" : "") +
    " • Dokončené výpravy v bióme: " + biomeRuns +
    (penalty > 0 ? " • Počasie znížilo časť nákladu." : "") + " (uložené v HUB-e)." + storyMessage;
  return true;
}
export function getBiomeMiningMultiplier(state, deposit) {
  if (!state || !deposit) return 1;
  const region = getBiomeRegionAt(state.planetId, deposit.x, deposit.y);
  const zone = region && (state.zones || []).find((item) => item.id === region.zoneId && item.unlocked);
  const biomeId = region?.biome || zone?.biome;
  if (!zone) return 1;
  let biomeMultiplier = 1;
  if (biomeId === "rustlands" && deposit.item === "iron_ore") biomeMultiplier = 1.1;
  if (biomeId === "rustlands" && deposit.item === "nickel_ore") biomeMultiplier = 1.25;
  if (biomeId === "copper_dunes" && deposit.item === "malachite") biomeMultiplier = 1.25;
  if (biomeId === "silicon_highlands" && deposit.item === "prism_shard") biomeMultiplier = 1.25;
  if (biomeId === "carbon_basin" && deposit.item === "sulfur_crystal") biomeMultiplier = 1.25;
  if (biomeId === "volcanic_rift" && deposit.item === "geothermal_core") biomeMultiplier = 1.25;
  if (biomeId === "copper_dunes" && deposit.item === "copper_ore") biomeMultiplier = 1.15;
  if (biomeId === "silicon_highlands" && deposit.item === "silicon_ore") biomeMultiplier = 1.15;
  if (biomeId === "carbon_basin" && deposit.item === "oil") biomeMultiplier = 1.2;
  if (biomeId === "volcanic_rift" && ["titanium", "crystal", "uranium"].includes(deposit.item)) biomeMultiplier = 1.15;

  // Vedecký sken ruiny poskytuje trvalý bonus na charakteristickú vzácnu surovinu biómu.
  const biomeDefinition = PLANETS[state.planetId || "aethel-4"]?.biomes?.[biomeId];
  const surveyBonus = biomeDefinition?.surveyBonus;
  if (surveyBonus?.item === deposit.item && (state.research?.surveyedBiomes || []).includes(biomeId)) {
    biomeMultiplier *= Math.max(1, Number(surveyBonus.multiplier) || 1);
  }

  const weather = state.environment?.weather || "clear";
  let weatherMultiplier = 1;
  if (biomeId === "rustlands" && deposit.item === "iron_ore" && weather === "rain") weatherMultiplier = 0.95;
  if (biomeId === "copper_dunes" && deposit.item === "copper_ore" && weather === "wind") weatherMultiplier = 1.1;
  if (biomeId === "silicon_highlands" && deposit.item === "silicon_ore" && weather === "storm") weatherMultiplier = 0.9;
  if (biomeId === "carbon_basin" && deposit.item === "oil" && weather === "rain") weatherMultiplier = 1.1;
  if (biomeId === "volcanic_rift" && ["titanium", "crystal", "uranium"].includes(deposit.item) && weather === "storm") weatherMultiplier = 0.85;
  return biomeMultiplier * weatherMultiplier * getBiomeEventMiningMultiplier(state, deposit);
}

export function getPlayerTerrainSpeedMultiplier(state, x, y) {
  const region = getBiomeRegionAt(state?.planetId, x, y);
  const zoneAt = region && (state?.zones || []).find((item) => item.id === region.zoneId && item.unlocked);
  const biomeAt = zoneAt ? region.biome : null;
  const feature = getTerrainFeatureAt(state, x, y);
  let terrainMultiplier = getTerrainFeatureSpeedMultiplier(feature);

  // Weather affects broad biome conditions; physical hazards are separate
  // continuous world-space shapes and never inherit the construction grid.
  const weather = state?.environment?.weather || "clear";
  let weatherMultiplier = 1;
  if (biomeAt === "rustlands" && weather === "rain") weatherMultiplier = 0.96;
  if (biomeAt === "copper_dunes" && weather === "wind") weatherMultiplier = 0.94;
  if (biomeAt === "silicon_highlands" && weather === "storm") weatherMultiplier = 0.9;
  if (biomeAt === "carbon_basin" && (weather === "rain" || weather === "storm")) weatherMultiplier = 0.92;
  if (biomeAt === "volcanic_rift" && weather === "storm") weatherMultiplier = 0.9;
  return terrainMultiplier * weatherMultiplier;
}
export function isPlayerPositionBlocked(state, x, y) {
  const obstacles = [
    ...(state?.placedBuildings || []),
    state?.hub ? { ...state.hub, type: "hub" } : null,
    state?.furnaceSite ? { ...state.furnaceSite, type: "furnaceSite" } : null,
    state?.expeditionPad ? { ...state.expeditionPad, type: "expeditionPad" } : null,
    state?.marketPost ? { ...state.marketPost, type: "marketPost" } : null,
    state?.launchPad ? { ...state.launchPad, type: "launchPad" } : null
  ].filter((building) => building && Number.isFinite(Number(building.x)) && Number.isFinite(Number(building.y)));
  for (const building of obstacles) {
    const spriteCollision = isCircleOverlappingBuildingSprite(
      building.type, x, y, PLAYER_COLLISION_RADIUS, Number(building.x) || 0, Number(building.y) || 0,
      Number(building.w) || 1, Number(building.h) || 1, building.dir
    );
    if (spriteCollision !== null) {
      if (spriteCollision) return true;
      continue;
    }
    const left = Number(building.x) || 0;
    const top = Number(building.y) || 0;
    const right = left + Math.max(1, Number(building.w) || 1);
    const bottom = top + Math.max(1, Number(building.h) || 1);
    const closestX = Math.max(left, Math.min(x, right));
    const closestY = Math.max(top, Math.min(y, bottom));
    const dx = x - closestX;
    const dy = y - closestY;
    if (dx * dx + dy * dy < PLAYER_COLLISION_RADIUS * PLAYER_COLLISION_RADIUS) return true;
  }
  // Rudy sú fyzické prekážky: ich stred je v strede dlaždice a obrys
  // musí blokovať aj joystickový pohyb aj automatické hľadanie cesty.
  const depositRadius = 0.38;
  const combinedRadius = PLAYER_COLLISION_RADIUS + depositRadius;
  const combinedRadiusSquared = combinedRadius * combinedRadius;
  for (const deposit of state?.deposits || []) {
    if (!deposit || !Number.isFinite(Number(deposit.x)) || !Number.isFinite(Number(deposit.y))) continue;
    const depositRadius = Math.max(0.12, Math.min(0.5, Number.isFinite(Number(deposit.collisionRadius)) ? Number(deposit.collisionRadius) : 0.38));
    const obstacleRadius = PLAYER_COLLISION_RADIUS + depositRadius;
    const dx = x - (Number(deposit.x) + 0.5);
    const dy = y - (Number(deposit.y) + 0.5);
    if (dx * dx + dy * dy < obstacleRadius * obstacleRadius) return true;
  }

  // Archeologické ruiny majú pevnú kamennú základňu; hráč nimi nesmie prechádzať.
  // Interakcia zostáva možná z okolia podľa existujúceho dosahu skenovania.
  const ruinRadius = 0.44;
  const ruinCollisionRadius = PLAYER_COLLISION_RADIUS + ruinRadius;
  const ruinCollisionRadiusSquared = ruinCollisionRadius * ruinCollisionRadius;
  for (const ruin of state?.ruins || []) {
    if (!ruin || !Number.isFinite(Number(ruin.x)) || !Number.isFinite(Number(ruin.y))) continue;
    const dx = x - (Number(ruin.x) + 0.5);
    const dy = y - (Number(ruin.y) + 0.5);
    if (dx * dx + dy * dy < ruinCollisionRadiusSquared) return true;
  }
  return false;
}

export function isPlayerPathAllowed(state, fromX, fromY, toX, toY) {
  const distance = Math.hypot(toX - fromX, toY - fromY);
  const steps = Math.max(1, Math.ceil(distance / 0.1));
  // Staršie uloženia môžu mať hráča na mieste, ktoré teraz kolízie blokujú.
  // Umožni mu vyjsť von; po opustení prvej prekážky už kolízie platia normálne.
  let escapedBlockedStart = !isPlayerPositionBlocked(state, fromX, fromY);
  for (let step = 1; step <= steps; step++) {
    const t = step / steps;
    const x = fromX + (toX - fromX) * t;
    const y = fromY + (toY - fromY) * t;
    if (!isTileUnlocked(state, Math.floor(x), Math.floor(y))) return false;
    const blocked = isPlayerPositionBlocked(state, x, y);
    if (blocked && escapedBlockedStart) return false;
    if (!blocked) escapedBlockedStart = true;
  }
  return true;
}

/** Find a walkable route to a map tile using a bounded breadth-first search. */
export function setPlayerMoveTarget(state, tileX, tileY) {
  const player = state?.player;
  const mapSize = Math.max(1, Number(state?.mapSize) || MAP_SIZE);
  const tx = Math.floor(Number(tileX));
  const ty = Math.floor(Number(tileY));
  if (!player || !Number.isFinite(tx) || !Number.isFinite(ty) ||
      tx < 0 || ty < 0 || tx >= mapSize || ty >= mapSize ||
      !isTileUnlocked(state, tx, ty) ||
      isPlayerPositionBlocked(state, tx + 0.5, ty + 0.5)) {
    if (state) state.statusMessage = "Na toto miesto sa momentálne nedá presunúť.";
    return false;
  }

  const sx = Math.max(0, Math.min(mapSize - 1, Math.floor(player.x)));
  const sy = Math.max(0, Math.min(mapSize - 1, Math.floor(player.y)));
  const start = sx + "," + sy;
  const goal = tx + "," + ty;
  const queue = [[sx, sy]];
  const parent = new Map([[start, null]]);
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  for (let head = 0; head < queue.length && !parent.has(goal); head++) {
    const [x, y] = queue[head];
    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;
      const key = nx + "," + ny;
      if (nx < 0 || ny < 0 || nx >= mapSize || ny >= mapSize || parent.has(key)) continue;
      if (!isTileUnlocked(state, nx, ny) ||
          isPlayerPositionBlocked(state, nx + 0.5, ny + 0.5)) continue;
      parent.set(key, x + "," + y);
      queue.push([nx, ny]);
    }
  }

  if (!parent.has(goal)) {
    if (state) state.statusMessage = "K cieľu nevedie voľná cesta. Skús iné miesto.";
    return false;
  }

  const reversed = [];
  let cursor = goal;
  while (cursor && cursor !== start) {
    const [x, y] = cursor.split(",").map(Number);
    reversed.push({ x: x + 0.5, y: y + 0.5 });
    cursor = parent.get(cursor);
  }
  reversed.reverse();
  state.playerPath = reversed;
  state.playerMoveTarget = { x: tx, y: ty };
  state.statusMessage = "Presúvam sa na označené miesto.";
  return true;
}

export function setPlayerMoveTargetNearRect(state, rect) {
  if (!state?.player || !rect) return false;
  const x = Math.floor(Number(rect.x) || 0);
  const y = Math.floor(Number(rect.y) || 0);
  const w = Math.max(1, Math.floor(Number(rect.w) || 1));
  const h = Math.max(1, Math.floor(Number(rect.h) || 1));
  const candidates = [];
  for (let dx = 0; dx < w; dx++) {
    candidates.push({ x: x + dx, y: y - 1 });
    candidates.push({ x: x + dx, y: y + h });
  }
  for (let dy = 0; dy < h; dy++) {
    candidates.push({ x: x - 1, y: y + dy });
    candidates.push({ x: x + w, y: y + dy });
  }
  candidates.sort((a, b) =>
    Math.hypot(a.x + 0.5 - state.player.x, a.y + 0.5 - state.player.y) -
    Math.hypot(b.x + 0.5 - state.player.x, b.y + 0.5 - state.player.y)
  );
  for (const candidate of candidates) {
    if (setPlayerMoveTarget(state, candidate.x, candidate.y)) return true;
  }
  state.statusMessage = "K objektu nevedie voľná cesta.";
  return false;
}


export const COLONIST_PROFESSIONS = {
  botanist: { name: "Botanik", effect: "Pestuje dávky potravín pre posádku." },
  miner: { name: "Baník", effect: "Zvyšuje výkon prideleného vrtáka o 12 %." },
  engineer: { name: "Inžinier", effect: "Opravuje iba pridelenú budovu alebo stroj." },
  technician: { name: "Technik", effect: "Zvyšuje efektivitu prideleného výrobného stroja o 5 %." },
  logistician: { name: "Logistik", effect: "Zvyšuje dávku zásobovacích dronov o 2 kusy za cyklus; najviac dvaja pri kancelárii." },
  scout: { name: "Prieskumník", effect: "Skracuje trvanie expedície o 10 % za osobu; najviac dvaja v expedičnom centre." },
  medic: { name: "Medik", effect: "Lieči chorých kolonistov v Klinike; najviac dvaja na pracovisku." },
  entertainer: { name: "Animátor", effect: "Zvyšuje morálku celej kolónie po úspešnom zásobovacom cykle; najviac dvaja v rekreačných centrách." }
};

export function getColonyHousingCapacity(state) {
  const base = Math.max(0, Number(state?.colony?.housing) || 0);
  const domes = (state?.placedBuildings || []).filter((b) => b.type === "habitat_dome").length;
  return base + domes * (BUILDINGS.habitat_dome.housingBonus || 2);
}

export function recruitColonist(state) {
  const colony = state?.colony;
  if (!colony) return false;
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Nových kolonistov môže verbovať iba hostiteľ."; return false; }
  if (colony.colonists.length >= getColonyHousingCapacity(state)) { state.statusMessage = "Obytná kapacita je plná. Postav Obytnú kupolu alebo rozšír obytný modul."; return false; }
  const cost = 100 + colony.colonists.length * 40;
  if ((Number(state.credits) || 0) < cost) { state.statusMessage = `Nábor potrebuje ${cost} CR.`; return false; }
  const id = Math.max(1, Number(colony.nextColonistId) || 1);
  const names = ["Tomas", "Iva", "Niko", "Sana", "Oren", "Lena"];
  const name = names[(id - 1) % names.length];
  state.credits -= cost;
  colony.colonists.push({ id: "colonist-" + id, name, profession: "technician", morale: Math.max(45, Number(colony.morale) || 70) });
  colony.nextColonistId = id + 1;
  state.statusMessage = `Do kolónie nastúpil ${name}. Nábor stál ${cost} CR.`;
  return true;
}

export function expandColonyHousing(state) {
  const colony = state?.colony;
  if (!colony) return false;
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Obytný modul môže rozšíriť iba hostiteľ."; return false; }
  const cost = 180 + Math.max(0, (Number(colony.housing) || 3) - 3) * 60;
  const needs = { iron_plate: 6, wire_coil: 4 };
  const stock = state.hub?.storage || {};
  if ((Number(state.credits) || 0) < cost || !Object.entries(needs).every(([id, qty]) => (Number(stock[id]) || 0) >= qty)) {
    state.statusMessage = `Rozšírenie obytného modulu potrebuje ${cost} CR, 6× Konštrukčný plát a 4× Medený drôt v HUB-e.`;
    return false;
  }
  state.credits -= cost;
  for (const [id, qty] of Object.entries(needs)) stock[id] -= qty;
  colony.housing = Math.max(3, Number(colony.housing) || 3) + 2;
  state.statusMessage = `Obytný modul rozšírený. Kapacita kolónie je teraz ${colony.housing} osôb.`;
  return true;
}

export function assignColonistWorkplace(state, colonistId, buildingId) {
  const colony = state?.colony;
  if (!colony || (typeof window !== "undefined" && window.coopManager?.role === "client")) { if (state) state.statusMessage = "Pracoviská kolonistov môže meniť iba hostiteľ."; return false; }
  const colonist = colony.colonists.find((c) => c.id === colonistId);
  if (!colonist || !["botanist", "miner", "technician", "engineer", "logistician", "scout", "medic", "entertainer"].includes(colonist.profession)) return false;
  if (!buildingId) { colonist.workBuildingId = null; state.statusMessage = colonist.name + " už nemá pridelený konkrétny stroj."; return true; }
  if (colonist.profession === "entertainer" && (state.placedBuildings || []).some((b) => b.id === buildingId && b.type === "recreation_hub")) {
    const assigned = colony.colonists.filter((c) => c.id !== colonistId && c.profession === "entertainer" && c.workBuildingId === buildingId).length;
    const totalAssigned = colony.colonists.filter((c) => c.id !== colonistId && c.profession === "entertainer" && c.workBuildingId).length;
    if (assigned >= 1) { state.statusMessage = "Rekreačné centrum má kapacitu jedného animátora."; return false; }
    if (totalAssigned >= 2) { state.statusMessage = "Kolónia môže mať najviac dvoch aktívnych animátorov."; return false; }
    colonist.workBuildingId = buildingId;
    state.statusMessage = colonist.name + " nastúpil do Rekreačného centra.";
    return true;
  }
  if (colonist.profession === "medic" && (state.placedBuildings || []).some((b) => b.id === buildingId && b.type === "clinic")) {
    const assignedMedics = colony.colonists.filter((c) => c.id !== colonistId && c.profession === "medic" && c.workBuildingId === buildingId).length;
    if (assignedMedics >= 2) { state.statusMessage = "Klinika má kapacitu dvoch medikov."; return false; }
    colonist.workBuildingId = buildingId;
    state.statusMessage = colonist.name + " nastúpil do Kliniky.";
    return true;
  }
  if (colonist.profession === "scout" && buildingId === "expedition_pad") {
    const assignedScouts = colony.colonists.filter((c) => c.id !== colonistId && c.profession === "scout" && c.workBuildingId === "expedition_pad").length;
    if (assignedScouts >= 2) { state.statusMessage = "Expedičné centrum má kapacitu dvoch prieskumníkov."; return false; }
    colonist.workBuildingId = "expedition_pad";
    state.statusMessage = colonist.name + " bol pridelený do expedičného centra.";
    return true;
  }
  const target = (state.placedBuildings || []).find((b) => b.id === buildingId);
  const valid = target && (colonist.profession === "botanist" ? target.type === "greenhouse" : colonist.profession === "miner" ? target.type === "miner" : colonist.profession === "engineer" ? MAINTAINABLE_BUILDING_TYPES.has(target.type) : colonist.profession === "logistician" ? target.type === "logistics_office" : colonist.profession === "medic" ? target.type === "clinic" : colonist.profession === "entertainer" ? target.type === "recreation_hub" : ["smelter", "refinery", "assembler"].includes(target.type));
  if (!valid) { state.statusMessage = colonist.profession === "miner" ? "Baníka možno prideliť iba k vrtáku." : colonist.profession === "engineer" ? "Inžiniera možno prideliť iba k udržiavateľnej budove." : colonist.profession === "botanist" ? "Botanika možno prideliť iba ku skleníku." : colonist.profession === "logistician" ? "Logistika možno prideliť iba k Logistickej kancelárii." : colonist.profession === "medic" ? "Medika možno prideliť iba ku Klinike." : colonist.profession === "entertainer" ? "Animátora možno prideliť iba do Rekreačného centra." : "Technika možno prideliť iba k taviarni, rafinérii alebo montážnemu lisu."; return false; }
  const limit = colonist.profession === "miner" ? 3 : colonist.profession === "entertainer" ? 1 : 2;
  const assigned = colony.colonists.filter((c) => c.id !== colonistId && c.profession === colonist.profession && c.workBuildingId === buildingId).length;
  if (assigned >= limit) { state.statusMessage = "Toto pracovisko už má maximálny počet pracovníkov (" + limit + ")."; return false; }
  colonist.workBuildingId = buildingId;
  state.statusMessage = colonist.name + " bol pridelený k " + (BUILDINGS[target.type]?.name || target.type) + ".";
  return true;
}
export function assignColonistProfession(state, colonistId, profession) {
  const colony = state?.colony;
  if (!colony || !COLONIST_PROFESSIONS[profession]) return false;
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Pracovné zaradenie môže meniť iba hostiteľ."; return false; }
  const colonist = colony.colonists.find((c) => c.id === colonistId);
  if (!colonist) return false;
  if (colonist.profession !== profession) colonist.workBuildingId = null;
  colonist.profession = profession;
  state.statusMessage = `${colonist.name} je teraz zaradený ako ${COLONIST_PROFESSIONS[profession].name}.`;
  return true;
}

export function purchaseServiceDrone(state) {
  if (!state?.drones) return false;
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Drony môže obstarať iba hostiteľ."; return false; }
  const units = state.drones.units || (state.drones.units = []);
  if (units.length >= 2) { state.statusMessage = "Servisná flotila má maximálnu kapacitu dvoch dronov."; return false; }
  const cost = 220;
  const needs = { wire_coil: 2, power_coil: 1 };
  const stock = state.hub?.storage || {};
  if ((Number(state.credits) || 0) < cost || !Object.entries(needs).every(([id, qty]) => (Number(stock[id]) || 0) >= qty)) {
    state.statusMessage = "Dron potrebuje 220 CR, 2× drôtovú cievku a 1× energetickú cievku v HUB-e.";
    return false;
  }
  state.credits -= cost;
  for (const [id, qty] of Object.entries(needs)) stock[id] -= qty;
  const id = Math.max(1, Number(state.drones.nextId) || 1);
  const callsign = ["ISKRA", "BLIK"][id - 1] || "DRON-" + String(id).padStart(2, "0");
  units.push({ id: "drone-" + id, name: callsign, mode: "repair", targetBuildingId: null, sourceStorageId: null, itemId: null, battery: 100, timer: 0 });
  state.drones.nextId = id + 1;
  state.statusMessage = callsign + " je pripravený. Priraď mu stroj na údržbu.";
  return true;
}

export function assignServiceDrone(state, droneId, buildingId) {
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Drony môže riadiť iba hostiteľ."; return false; }
  const drone = state?.drones?.units?.find((d) => d.id === droneId);
  if (!drone) return false;
  if (buildingId && !(state.placedBuildings || []).some((b) => b.id === buildingId && MAINTAINABLE_BUILDING_TYPES.has(b.type))) {
    state.statusMessage = "Vybraný stroj nie je dostupný na servis.";
    return false;
  }
  if (buildingId && state.drones.units.some((d) => d.id !== droneId && d.mode === "repair" && d.targetBuildingId === buildingId)) {
    state.statusMessage = "Tento stroj už obsluhuje iný dron.";
    return false;
  }
  drone.mode = "repair"; drone.sourceStorageId = null; drone.itemId = null;
  drone.targetBuildingId = buildingId || null;
  state.statusMessage = buildingId ? drone.name + " bol pridelený na servis stroja." : drone.name + " čaká v HUB-e.";
  return true;
}

export function assignLogisticsDrone(state, droneId, storageId, itemId) {
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Logistiku dronov môže meniť iba hostiteľ."; return false; }
  const drone = state?.drones?.units?.find((d) => d.id === droneId);
  const source = (state?.placedBuildings || []).find((b) => b.id === storageId && b.type === "storage");
  if (!drone) return false;
  if (!source || !itemId || !ITEMS[itemId]) { state.statusMessage = "Vyber platný sklad a surovinu."; return false; }
  if (state.drones.units.some((d) => d.id !== droneId && d.mode === "logistics" && d.targetBuildingId === storageId && d.itemId === itemId)) {
    state.statusMessage = "Túto surovinu z daného skladu už prepravuje iný dron.";
    return false;
  }
  drone.mode = "logistics";
  drone.targetBuildingId = storageId;
  drone.itemId = itemId;
  drone.timer = 0;
  state.statusMessage = drone.name + " bude automaticky prevážať " + (ITEMS[itemId]?.name || itemId) + " zo skladu do HUB-u.";
  return true;
}

function isValidProductionInput(target, itemId) {
  if (!target || !ITEMS[itemId]) return false;
  if (target.type === "smelter") return Object.values(SMELTER_RECIPES).some(r => r.input === itemId);
  if (target.type === "refinery") return Object.values(REFINERY_RECIPES).some(r => r.input === itemId);
  if (target.type === "assembler") return Object.values(ASSEMBLER_RECIPES).some(r => Object.prototype.hasOwnProperty.call(r.inputs || {}, itemId));
  if (target.type === "nuclear_reactor") return ["uranium_cell", "crystal_capacitor"].includes(itemId);
  return false;
}

export function assignProductionDrone(state, droneId, storageId, buildingId, itemId) {
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Výrobné zásobovanie môže meniť iba hostiteľ."; return false; }
  const drone = state?.drones?.units?.find(d => d.id === droneId);
  const source = (state?.placedBuildings || []).find(b => b.id === storageId && b.type === "storage");
  const target = (state?.placedBuildings || []).find(b => b.id === buildingId);
  if (!drone || !source || !isValidProductionInput(target, itemId)) {
    if (state) state.statusMessage = "Vyber platný sklad, výrobný stroj a surovinu pre jeho recept.";
    return false;
  }
  if (state.drones.units.some(d => d.id !== droneId && d.mode === "supply" && d.targetBuildingId === buildingId && d.itemId === itemId)) {
    state.statusMessage = "Túto surovinu už do stroja dodáva iný dron.";
    return false;
  }
  drone.mode = "supply";
  drone.sourceStorageId = storageId;
  drone.targetBuildingId = buildingId;
  drone.itemId = itemId;
  drone.timer = 0;
  state.statusMessage = drone.name + " bude zásobovať " + (BUILDINGS[target.type]?.name || target.type) + " surovinou " + (ITEMS[itemId]?.name || itemId) + ".";
  return true;
}

export function assignColonySupplyDrone(state, droneId, storageId) {
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Zásobovanie kolónie môže meniť iba hostiteľ."; return false; }
  const drone = state?.drones?.units?.find(d => d.id === droneId);
  const source = (state?.placedBuildings || []).find(b => b.id === storageId && b.type === "storage");
  if (!drone || !source || !state?.colony?.colonists?.length) {
    if (state) state.statusMessage = "Na zásobovanie kolónie potrebuješ dron, sklad a aspoň jedného kolonistu.";
    return false;
  }
  drone.mode = "colony_supply";
  drone.sourceStorageId = storageId;
  drone.targetBuildingId = null;
  drone.itemId = "ration_pack";
  drone.timer = 0;
  state.statusMessage = drone.name + " bude zásobovať kolóniu potravinovými dávkami.";
  return true;
}

export function advanceDroneLogistics(state, dt) {
  const drones = state?.drones?.units;
  if (!Array.isArray(drones) || !drones.length) return;
  const step = Math.max(0, Math.min(5, Number(dt) || 0));
  for (const drone of drones) {
    if (drone.mode !== "logistics" && drone.mode !== "supply" && drone.mode !== "colony_supply") continue;
    const sourceId = drone.mode === "logistics" ? drone.targetBuildingId : drone.sourceStorageId;
    const source = (state.placedBuildings || []).find((b) => b.id === sourceId && b.type === "storage");
    const target = drone.mode === "supply" ? (state.placedBuildings || []).find(b => b.id === drone.targetBuildingId) : null;
    if (!source || !ITEMS[drone.itemId] || (drone.mode === "supply" && !isValidProductionInput(target, drone.itemId)) || (drone.mode === "colony_supply" && (drone.itemId !== "ration_pack" || !state.colony?.colonists?.length))) continue;
    if ((Number(drone.battery) || 0) < 5) {
      drone.battery = Math.min(100, (Number(drone.battery) || 0) + step * 0.8);
      continue;
    }
    drone.timer = (Number(drone.timer) || 0) + step;
    if (drone.timer < 10) continue;
    drone.timer %= 10;
    const available = Math.max(0, Math.floor(Number(source.storage?.[drone.itemId]) || 0));
    const targetStock = drone.mode === "supply" ? (Number(target.inputs?.[drone.itemId]) || 0) : 0;
    const logisticians = Math.min(2, (state.colony?.colonists || []).reduce((total, colonist) =>
      colonist.profession === "logistician" && (state.placedBuildings || []).some((b) => b.id === colonist.workBuildingId && b.type === "logistics_office")
        ? total + getColonistWorkContribution(colonist)
        : total, 0));
    const batchCapacity = 5 + logisticians * 2;
    const capacity = drone.mode === "supply" ? Math.max(0, 20 - targetStock) : batchCapacity;
    const moved = Math.min(batchCapacity, available, capacity);
    if (moved <= 0) continue;
    source.storage[drone.itemId] -= moved;
    if (drone.mode === "supply") { target.inputs = target.inputs || {}; target.inputs[drone.itemId] = targetStock + moved; }
    else if (drone.mode === "colony_supply") { state.colony.rations = Math.max(0, Number(state.colony.rations) || 0) + moved; }
    else {
      state.hub = state.hub || { storage: {} }; state.hub.storage = state.hub.storage || {};
      state.hub.storage[drone.itemId] = (Number(state.hub.storage[drone.itemId]) || 0) + moved;
    }
    drone.battery = Math.max(0, drone.battery - 5);
  }
}

export function advanceServiceDrones(state, dt) {
  const drones = state?.drones?.units;
  if (!Array.isArray(drones) || !drones.length) return;
  const step = Math.max(0, Math.min(5, Number(dt) || 0));
  for (const drone of drones) {
    if (drone.mode !== "repair") continue;
    const target = (state.placedBuildings || []).find((b) => b.id === drone.targetBuildingId && MAINTAINABLE_BUILDING_TYPES.has(b.type));
    if (!target || (Number.isFinite(Number(target.durability)) ? Number(target.durability) : 100) >= 100) {
      drone.targetBuildingId = target ? drone.targetBuildingId : null;
      drone.battery = Math.min(100, (Number(drone.battery) || 0) + step * 0.8);
      continue;
    }
    if ((Number(drone.battery) || 0) < 1) {
      drone.battery = Math.min(100, (Number(drone.battery) || 0) + step * 0.8);
      continue;
    }
    const durability = Number.isFinite(Number(target.durability)) ? Number(target.durability) : 100;
    const repair = Math.min(100 - durability, step * 0.22, (drone.battery / 0.12) * 0.22);
    target.durability = Math.min(100, durability + repair);
    drone.battery = Math.max(0, drone.battery - (repair / 0.22) * 0.12);
  }
}

export function saveFactoryBlueprint(state, name = "Výrobná zostava") {
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Blueprinty môže ukladať iba hostiteľ."; return false; }
  const buildings = (state?.placedBuildings || []).filter((b) => Boolean(BUILDINGS[b.type]));
  if (!buildings.length) { state.statusMessage = "Najprv postav aspoň jednu budovu, ktorú chceš uložiť."; return false; }
  if (!Array.isArray(state.blueprints)) state.blueprints = [];
  if (state.blueprints.length >= 12) { state.statusMessage = "Archív blueprintov je plný (12 zostáv)."; return false; }
  const minX = Math.min(...buildings.map((b) => b.x));
  const minY = Math.min(...buildings.map((b) => b.y));
  const snapshot = buildings.map((b) => ({ type: b.type, dx: b.x - minX, dy: b.y - minY, dir: { ...(b.dir || { dx: 1, dy: 0 }) }, recipeId: b.recipeId || null, splitFilter: b.splitFilter || null }));
  const cleanName = String(name || "").trim().slice(0, 32) || "Výrobná zostava";
  const id = "blueprint-" + (state.blueprints.length + 1) + "-" + Date.now();
  state.blueprints.push({ id, name: cleanName, width: Math.max(...snapshot.map((b) => b.dx)) + 1, height: Math.max(...snapshot.map((b) => b.dy)) + 1, buildings: snapshot });
  state.statusMessage = "Blueprint „" + cleanName + "“ uložený (" + snapshot.length + " budov).";
  return true;
}

export function deployFactoryBlueprint(state, blueprintId, originX, originY) {
  if (typeof window !== "undefined" && window.coopManager?.role === "client") { state.statusMessage = "Blueprint môže umiestniť iba hostiteľ."; return false; }
  const blueprint = state?.blueprints?.find((b) => b.id === blueprintId);
  if (!blueprint || !blueprint.buildings?.length) return false;
  const placements = blueprint.buildings.map((b) => ({ ...b, x: Number(originX) + b.dx, y: Number(originY) + b.dy }));
  const cost = placements.reduce((sum, b) => sum + (Number(BUILDINGS[b.type]?.cost) || 0), 0);
  if ((Number(state.credits) || 0) < cost) { state.statusMessage = "Blueprint potrebuje " + cost + " CR."; return false; }
  const reserved = new Set();
  for (const p of placements) {
    const footprint = getBuildingFootprint(p.type, p.dir);
    const width = footprint.w;
    const height = footprint.h;
    const cells = [];
    for (let ox = 0; ox < width; ox++) {
      for (let oy = 0; oy < height; oy++) cells.push((p.x + ox) + ":" + (p.y + oy));
    }
    if (cells.some((key) => reserved.has(key)) || !canPlaceBuilding(state, p.type, p.x, p.y, null, p.dir)) {
      state.statusMessage = "Blueprint sa sem nezmestí: skontroluj voľné a odomknuté polia aj ložiská vrtákov.";
      return false;
    }
    for (const key of cells) reserved.add(key);
  }
  state.credits -= cost;
  for (const p of placements) {
    const id = p.type + "_bp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    const footprint = getBuildingFootprint(p.type, p.dir);
    state.placedBuildings.push({ id, type: p.type, x: p.x, y: p.y, w: footprint.w, h: footprint.h, dir: { ...(p.dir || { dx: 1, dy: 0 }) }, enabled: true, timer: 0, items: [], itemOnBelt: null, beltProgress: 0, bufferOut: 0, bufferItem: null, splitToggle: 0, mergeCursor: 0, splitFilter: p.splitFilter || null, storage: p.type === "storage" ? {} : undefined, inputs: {}, outputs: {}, recipeId: p.recipeId || (p.type === "assembler" ? "wire_coil" : null), durability: 100 });
  }
  state.statusMessage = "Blueprint „" + blueprint.name + "“ postavený: " + placements.length + " budov za " + cost + " CR.";
  return true;
}

export function getColonyHousingComfort(state) {
  const population = state?.colony?.colonists?.length || 0;
  const capacity = getColonyHousingCapacity(state);
  if (capacity <= 0) return 0;
  const occupancy = population / capacity;
  if (occupancy >= 0.9) return -3;
  if (occupancy >= 0.75) return -1;
  if (occupancy <= 0.5) return 1;
  return 0;
}

export function advanceColony(state, dt) {
  const colony = state?.colony;
  if (!colony || !Array.isArray(colony.colonists)) return;
  const step = Math.max(0, Math.min(3600, Number(dt) || 0));
  colony.medicalTimer = (Number(colony.medicalTimer) || 0) + step;
  const botanists = colony.colonists.filter((c) => c.profession === "botanist" && isColonistHealthy(c)).length;
  const greenhouseBotanists = colony.colonists.filter((c) => c.profession === "botanist" && isColonistHealthy(c) && (state.placedBuildings || []).some((b) => b.id === c.workBuildingId && b.type === "greenhouse")).length;
  colony.rationTimer = (Number(colony.rationTimer) || 0) + step;
  colony.upkeepTimer = (Number(colony.upkeepTimer) || 0) + step;
  while (colony.rationTimer >= 30) {
    colony.rationTimer -= 30;
    const foodStorage = (state.placedBuildings || []).find(b => b.type === "storage");
    const produced = botanists + greenhouseBotanists;
    if (foodStorage && produced > 0) {
      foodStorage.storage = foodStorage.storage || {};
      foodStorage.storage.ration_pack = Math.min(20, (Number(foodStorage.storage.ration_pack) || 0) + produced);
    } else {
      colony.rations = Math.max(0, Number(colony.rations) || 0) + produced;
    }
  }
  while (colony.upkeepTimer >= 60) {
    colony.upkeepTimer -= 60;
    const population = colony.colonists.length;
    const consumed = Math.min(Number(colony.rations) || 0, population);
    colony.rations = Math.max(0, (Number(colony.rations) || 0) - consumed);
    if (consumed < population) {
      const patient = colony.colonists.find((c) => !c.sick);
      if (patient) { patient.sick = true; patient.sicknessTimer = 0; }
      colony.morale = Math.max(0, (Number(colony.morale) || 70) - 6);
      for (const colonist of colony.colonists) colonist.morale = Math.max(0, (Number(colonist.morale) || 70) - 8);
      state.statusMessage = patient ? "Nedostatok potravín spôsobil zdravotné problémy. Klinika a medik pomôžu obnoviť posádku." : "Zásoby potravín nestačia. Morálka osady klesá — priraď ďalšieho botanika.";
    } else {
      colony.morale = Math.min(100, (Number(colony.morale) || 70) + 2);
      for (const colonist of colony.colonists) colonist.morale = Math.min(100, (Number(colonist.morale) || 70) + 2);
      const entertainers = Math.min(2, colony.colonists.filter((c) => c.profession === "entertainer" && isColonistHealthy(c) && (state.placedBuildings || []).some((b) => b.id === c.workBuildingId && b.type === "recreation_hub" && b.enabled !== false)).length);
      if (entertainers > 0) {
        const moraleGain = entertainers * 2;
        colony.morale = Math.min(100, (Number(colony.morale) || 70) + moraleGain);
        for (const colonist of colony.colonists) colonist.morale = Math.min(100, (Number(colonist.morale) || 70) + moraleGain);
      }
    }
    // Bývanie nesmie prekryť ani zosilniť sankciu za nedostatok jedla.
    const housingComfort = consumed >= population ? getColonyHousingComfort(state) : 0;
    if (housingComfort !== 0) {
      colony.morale = Math.max(0, Math.min(100, (Number(colony.morale) || 70) + housingComfort));
      for (const colonist of colony.colonists) colonist.morale = Math.max(0, Math.min(100, (Number(colonist.morale) || 70) + housingComfort));
      if (housingComfort < 0) state.statusMessage = "Obytné kupoly sú preplnené. Rozšír ubytovanie, aby sa obnovila pohoda kolonistov.";
      else if (housingComfort > 0) state.statusMessage = "Kolonisti majú dostatok osobného priestoru. Pohoda osady sa zlepšuje.";
    }
  }
  while (colony.medicalTimer >= 30) {
    colony.medicalTimer -= 30;
    const medics = Math.min(2, colony.colonists.filter((c) => c.profession === "medic" && isColonistHealthy(c) && (state.placedBuildings || []).some((b) => b.id === c.workBuildingId && b.type === "clinic")).length);
    for (let i = 0; i < medics; i++) {
      const patient = colony.colonists.find((c) => c.sick);
      if (!patient) break;
      patient.sick = false; patient.sicknessTimer = 0;
      patient.morale = Math.min(100, (Number(patient.morale) || 0) + 8);
      colony.morale = Math.min(100, (Number(colony.morale) || 0) + 2);
      state.statusMessage = "Klinika ošetrila kolonistu " + patient.name + ".";
    }
  }
  for (const patient of colony.colonists) {
    if (patient.sick) patient.sicknessTimer = (Number(patient.sicknessTimer) || 0) + step;
  }
  for (const building of state.placedBuildings || []) {
    const engineers = Math.min(2, colony.colonists.filter((c) => c.profession === "engineer" && isColonistHealthy(c) && c.workBuildingId === building.id).length);
    if (engineers > 0 && MAINTAINABLE_BUILDING_TYPES.has(building.type) && Number(building.durability) < 100) {
      building.durability = Math.min(100, (Number(building.durability) || 0) + engineers * step * 0.025);
    }
  }
}

export function updateSimulation(state, dt) {
  // Public simulation entry points may be exercised by tools or resumed sessions;
  // invalid frame deltas must never propagate NaN into world coordinates/timers.
  dt = Number.isFinite(dt) && dt > 0 ? dt : 0;
  updateEnvironment(state, dt);
  const fieldEvent = advanceBiomeEvents(state, dt);
  if (fieldEvent) state.statusMessage = "BIÓMOVÁ ANOMÁLIA: " + fieldEvent.name + " • " + fieldEvent.description + " • +35 % výťažnosť " + (ITEMS[fieldEvent.resource]?.name || fieldEvent.resource) + " počas 60 sekúnd.";
  const p = state.player;
  if (!state.input.keys || typeof state.input.keys.has !== "function") {
    state.input.keys = new Set();
  }

  let mx = Number(state.input.joyX) || 0;
  let my = Number(state.input.joyY) || 0;

  if (state.input.keys.has("w") || state.input.keys.has("arrowup")) my -= 1;
  if (state.input.keys.has("s") || state.input.keys.has("arrowdown")) my += 1;
  if (state.input.keys.has("a") || state.input.keys.has("arrowleft")) mx -= 1;
  if (state.input.keys.has("d") || state.input.keys.has("arrowright")) mx += 1;

  let len = Math.hypot(mx, my);
  if (len > 0.05) {
    state.playerPath = [];
    state.playerMoveTarget = null;
  } else {
    const path = Array.isArray(state.playerPath) ? state.playerPath : [];
    let waypoint = path[0];
    while (waypoint && Math.hypot(waypoint.x - p.x, waypoint.y - p.y) < 0.09) {
      path.shift();
      waypoint = path[0];
    }
    if (!waypoint) state.playerMoveTarget = null;
    else {
      const dx = waypoint.x - p.x;
      const dy = waypoint.y - p.y;
      const distance = Math.hypot(dx, dy) || 1;
      mx = dx / distance;
      my = dy / distance;
      len = 1;
    }
  }

  if (len > 1) {
    mx /= len;
    my /= len;
  }

  if (len > 0.05) {
    const directionLength = Math.hypot(mx, my) || 1;
    p.dirX = mx / directionLength;
    p.dirY = my / directionLength;
  }

  const mapSize = state?.mapSize || MAP_SIZE;
  const activeTerrainFeature = getTerrainFeatureAt(state, p.x, p.y);
  const hazardWarning = advanceTerrainHazardExposure(state, activeTerrainFeature, dt);
  if (hazardWarning) state.statusMessage = hazardWarning;
  const effectiveSpeed = Math.max(0.1, Number(p.speed) || 4.5) * getPlayerTerrainSpeedMultiplier(state, p.x, p.y);
  const waypoint = state.playerPath?.[0];
  const distanceToWaypoint = waypoint ? Math.hypot(waypoint.x - p.x, waypoint.y - p.y) : Infinity;
  const moveDistance = Math.min(effectiveSpeed * dt, distanceToWaypoint);
  const nextX = Math.max(0.5, Math.min(mapSize - 0.5, p.x + mx * moveDistance));
  const nextY = Math.max(0.5, Math.min(mapSize - 0.5, p.y + my * moveDistance));
  if (isPlayerPathAllowed(state, p.x, p.y, nextX, p.y)) p.x = nextX;
  if (isPlayerPathAllowed(state, p.x, p.y, p.x, nextY)) p.y = nextY;

  // Reveal map tiles around the authoritative player position. Discovery is
  // persistent and deliberately does not unlock progression-locked sectors.
  if (window.coopManager?.role !== "client") revealExploredTiles(state, p.x, p.y);
  if (window.coopManager?.role !== "client" && state.remotePlayer?.active) {
    revealExploredTiles(state, state.remotePlayer.x, state.remotePlayer.y);
  }

  if (state.input.actionHeld) {
    triggerPlayerAction(state, dt);
  }

  const nearAnyDeposit = state.deposits.some(
    (d) => isTileUnlocked(state, d.x, d.y) && Math.hypot(p.x - (d.x + 0.5), p.y - (d.y + 0.5)) < 1.35
  );
  if (!nearAnyDeposit) p.mineProgress = 0;

  p.animState = state.input.actionHeld && p.mineProgress > 0 ? "mine" : len > 0.05 ? "walk" : "idle";

  // Vzdialeného hráča interpoluje výhradne CoopManager; druhé vyhladzovanie
  // v simulácii spôsobovalo dvojitý sklz a oneskorené animácie.

  if (window.coopManager?.role === "client") {
    if (len > 0.1) state.cameraFocus = null;
    const target = state.cameraFocus || p;
    state.camera.x += (target.x - state.camera.x) * Math.min(1, dt * 8);
    state.camera.y += (target.y - state.camera.y) * Math.min(1, dt * 8);
    syncLegacyCarry(p);
    return;
  }

  advanceExpedition(state, dt);
  advanceColony(state, dt);
  advanceServiceDrones(state, dt);
  advanceDroneLogistics(state, dt);

  let gen = 0;
  let used = 0;
  const powerGenMult = getResearchMultiplier(state, "powerGenMult");
  const maintenanceMult = Math.max(1, getResearchMultiplier(state, "maintenanceDurability"));
  for (const b of state.placedBuildings) {
    if (!MAINTAINABLE_BUILDING_TYPES.has(b.type)) continue;
    if (!Number.isFinite(Number(b.durability))) b.durability = 100;
    if (b.durability > 0 && isBuildingUnderLoad(b, state)) {
      b.durability = Math.max(0, b.durability - dt * 0.0025 / maintenanceMult);
    }
  }
  for (const b of state.placedBuildings) {
    if (b.enabled === false || getBuildingDurabilityMultiplier(b) <= 0) continue;
    const def = BUILDINGS[b.type];
    if (!def) continue;
    const condition = getBuildingDurabilityMultiplier(b);
    if (b.type === "nuclear_reactor") {
      const fueled = (Number(b.inputs?.uranium_cell) || 0) > 0 &&
        (Number(b.inputs?.crystal_capacitor) || 0) > 0;
      if (fueled) gen += (def.powerGen || 0) * powerGenMult * condition;
    } else {
      gen += (def.powerGen || 0) * (b.type === "generator" ? powerGenMult * condition : 1);
    }
    if (isBuildingUnderLoad(b, state)) used += def.powerUse || 0;
  }
  state.powerGenerated = gen;
  state.powerUsed = used;
  const eff = used <= 0 ? 1 : Math.min(1, Math.max(0, gen / used));
  state.powerEfficiency = eff;

  const f = state.furnaceSite;
  if (f.completed) {
    const furnaceRecipes = [
      { ore: "iron_ore", input: "inputOre", output: "outputIngot" },
      { ore: "copper_ore", input: "inputCopperOre", output: "outputCopperIngot" },
      { ore: "silicon_ore", input: "inputSiliconOre", output: "outputSiliconWafer" }
    ];
    const cursor = ((Math.floor(Number(f.smeltCursor) || 0) % furnaceRecipes.length) + furnaceRecipes.length) % furnaceRecipes.length;
    let activeRecipe = null;
    let activeIndex = -1;
    for (let step = 0; step < furnaceRecipes.length; step++) {
      const index = (cursor + step) % furnaceRecipes.length;
      const candidate = furnaceRecipes[index];
      if ((Number(f[candidate.input]) || 0) > 0 && SMELTER_RECIPES[candidate.ore]) {
        activeRecipe = candidate;
        activeIndex = index;
        break;
      }
    }

    const recipe = activeRecipe ? SMELTER_RECIPES[activeRecipe.ore] : null;
    if (recipe) {
      f.smeltTimer = (Number(f.smeltTimer) || 0) + dt * eff * Math.max(0.5, Math.min(2, Number(state.debugBalance?.furnaceProductionMultiplier) || 1));
      if (f.smeltTimer >= recipe.time) {
        f.smeltTimer = 0;
        f[activeRecipe.input] = Math.max(0, (Number(f[activeRecipe.input]) || 0) - 1);
        f[activeRecipe.output] = (Number(f[activeRecipe.output]) || 0) + 1;
        f.smeltCursor = (activeIndex + 1) % furnaceRecipes.length;
      }
    } else {
      f.smeltTimer = 0;
    }
  }

  for (const b of state.placedBuildings) {
    if (b.enabled === false || getBuildingDurabilityMultiplier(b) <= 0) continue;
    const condition = getBuildingDurabilityMultiplier(b);
    const dir = b.dir || { dx: 1, dy: 0 };
    const outputPort = getBuildingOutputPort(b);

    if (b.type === "miner") {
      const deposit = state.deposits.find((d) => d.x === b.x && d.y === b.y);
      const itemType = deposit?.item || "iron_ore";
      const richMult = (deposit?.richness >= 3 ? 1.5 : deposit?.richness === 2 ? 1.25 : 1) * getBiomeMiningMultiplier(state, deposit);
      b.bufferOut = b.bufferOut || 0;

      if (b.bufferOut < (BUILDINGS.miner.bufferMax || 12)) {
        const miningMult = getResearchMultiplier(state, "miningSpeedMult") * (1 + Math.min(3, getAssignedColonistWorkforce(state, "miner", b.id)) * 0.12) * (0.65 + 0.35 * Math.min(1, Math.max(0, Number(state.colony?.morale) || 0) / 80));
        b.timer = (b.timer || 0) + dt * eff * richMult * miningMult * condition;
        if (b.timer >= BUILDINGS.miner.cycleSec) {
          b.timer = 0;
          b.bufferOut += 1;
          b.minedTotal = (Number(b.minedTotal) || 0) + 1;
          if (deposit?.id) {
            b.minedByDeposit = b.minedByDeposit && typeof b.minedByDeposit === "object" ? b.minedByDeposit : {};
            b.minedByDeposit[deposit.id] = (Number(b.minedByDeposit[deposit.id]) || 0) + 1;
          }
        }
      }

      if (b.bufferOut > 0) {
        if (deliverItemToTarget(state, itemType, outputPort.targetX, outputPort.targetY, outputPort.sourceX, outputPort.sourceY)) {
          b.bufferOut -= 1;
        }
      }
    }

    if (b.type === "smelter") {
      b.inputs = b.inputs || {};
      b.outputs = b.outputs || {};
      const oreKeys = Object.keys(SMELTER_RECIPES);
      const outputLimit = BUILDINGS.smelter.bufferMax || 20;
      const canProcessOre = (key) => {
        const recipe = SMELTER_RECIPES[key];
        return Boolean(recipe) &&
          (b.inputs[key] || 0) > 0 &&
          (b.outputs[recipe.output] || 0) < outputLimit;
      };

      let oreKey = b.activeOreKey;
      if (oreKey && !canProcessOre(oreKey)) {
        oreKey = null;
        b.activeOreKey = null;
        b.timer = 0;
      }

      if (!oreKey) {
        const cursor = ((Math.floor(Number(b.smeltCursor) || 0) % oreKeys.length) + oreKeys.length) % oreKeys.length;
        for (let step = 0; step < oreKeys.length; step++) {
          const candidate = oreKeys[(cursor + step) % oreKeys.length];
          if (canProcessOre(candidate)) {
            oreKey = candidate;
            b.activeOreKey = candidate;
            b.timer = 0;
            break;
          }
        }
      }

      if (oreKey) {
        const rec = SMELTER_RECIPES[oreKey];
        const smelterMult = getResearchMultiplier(state, "smelterSpeedMult") * getTechnicianProductionMultiplier(state, b);
        b.timer = (b.timer || 0) + dt * eff * smelterMult * condition;
        if (b.timer >= rec.time) {
          b.inputs[oreKey] -= 1;
          b.outputs[rec.output] = (b.outputs[rec.output] || 0) + 1;
          b.timer = 0;
          b.smeltCursor = (oreKeys.indexOf(oreKey) + 1) % oreKeys.length;
          b.activeOreKey = null;
        }
      } else {
        b.timer = 0;
        b.activeOreKey = null;
      }

      for (const outKey of Object.keys(b.outputs || {})) {
        if ((b.outputs[outKey] || 0) > 0 &&
            deliverItemToTarget(state, outKey, outputPort.targetX, outputPort.targetY, outputPort.sourceX, outputPort.sourceY)) {
          b.outputs[outKey] -= 1;
          break;
        }
      }
    }

    if (b.type === "nuclear_reactor") {
      b.inputs = b.inputs || {};
      b.timer = Number(b.timer) || 0;
      const fueled = (Number(b.inputs.uranium_cell) || 0) > 0 &&
        (Number(b.inputs.crystal_capacitor) || 0) > 0;
      if (fueled) {
        b.timer += dt;
        if (b.timer >= BUILDINGS.nuclear_reactor.cycleSec) {
          const cycles = Math.floor(b.timer / BUILDINGS.nuclear_reactor.cycleSec);
          const consumed = Math.min(Number(b.inputs.uranium_cell) || 0, cycles);
          b.inputs.uranium_cell -= consumed;
          b.timer -= consumed * BUILDINGS.nuclear_reactor.cycleSec;
        }
      } else {
        b.timer = 0;
      }
    }

    if (b.type === "refinery") {
      b.inputs = b.inputs || {};
      b.outputs = b.outputs || {};
      const recipeEntries = Object.entries(REFINERY_RECIPES);
      const activeInput = recipeEntries.find(([input, recipe]) =>
        (Number(b.inputs[input]) || 0) > 0 &&
        (Number(b.outputs[recipe.output]) || 0) < (BUILDINGS.refinery.bufferMax || 20)
      );
      if (activeInput) {
        const [inputId, recipe] = activeInput;
        b.timer = (Number(b.timer) || 0) + dt * eff * condition * getTechnicianProductionMultiplier(state, b);
        if (b.timer >= recipe.time) {
          b.timer = 0;
          b.inputs[inputId] -= 1;
          b.outputs[recipe.output] = (b.outputs[recipe.output] || 0) + 1;
        }
      } else {
        b.timer = 0;
      }
      for (const outKey of Object.keys(b.outputs)) {
        if ((b.outputs[outKey] || 0) > 0 &&
            deliverItemToTarget(state, outKey, outputPort.targetX, outputPort.targetY, outputPort.sourceX, outputPort.sourceY)) {
          b.outputs[outKey] -= 1;
          break;
        }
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
          b.timer = (b.timer || 0) + dt * eff * condition * getResearchMultiplier(state, "assemblerSpeedMult") * getTechnicianProductionMultiplier(state, b);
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
        for (const outKey of Object.keys(b.outputs)) {
          if ((b.outputs[outKey] || 0) > 0 &&
              deliverItemToTarget(state, outKey, outputPort.targetX, outputPort.targetY, outputPort.sourceX, outputPort.sourceY)) {
            b.outputs[outKey] -= 1;
            break;
          }
        }
      }
    }
  }

  updateBelts(state, dt);

  // Odmena kapitoly sa udeľuje iba raz na autoritatívnej simulácii hosta/singleplayera.
  if (state.research?.unlocked?.basic_automation) {
    state.campaign = state.campaign || { chapterOneCompleted: false, chapterOneRewardClaimed: false };
    if (!state.campaign.chapterOneCompleted && !getChapterOneObjective(state)) {
      state.campaign.chapterOneCompleted = true;
      if (!state.campaign.chapterOneRewardClaimed) {
        state.credits = (Number(state.credits) || 0) + CHAPTER_ONE.completionReward;
        state.campaign.chapterOneRewardClaimed = true;
        state.statusMessage = `${CHAPTER_ONE.completionText} +${CHAPTER_ONE.completionReward} CR`;
      }
    }
  }

  // Dokončenie štartovacieho modulu uzatvára druhú kapitolu a uvoľní rezervu
  // na prvé ťažobné stanovištia, opravy a rozšírenie výroby po odomknutí sektorov.
  if (state.launchPad?.completed) {
    state.campaign = state.campaign || {};
    if (!state.campaign.chapterTwoCompleted) {
      state.campaign.chapterTwoCompleted = true;
    }
    if (!state.campaign.chapterTwoRewardClaimed) {
      state.credits = (Number(state.credits) || 0) + CHAPTER_TWO.completionReward;
      state.campaign.chapterTwoRewardClaimed = true;
      state.statusMessage = CHAPTER_TWO.completionText + " +" + CHAPTER_TWO.completionReward + " CR";
    }
  }

  // Odmeny za dokončenie stredných kapitol podporujú ďalšiu expanziu bez opakovania ľahkých zákaziek.
  // Každá odmena sa udeľuje raz; pri starších uloženiach sa chýbajúci príznak bezpečne doplní.
  const campaignMilestones = [
    { objective: getChapterThreeObjective(state), chapter: CHAPTER_THREE, completed: "chapterThreeCompleted", claimed: "chapterThreeRewardClaimed" },
    { objective: getChapterFourObjective(state), requires: "chapterThreeCompleted", chapter: CHAPTER_FOUR, completed: "chapterFourCompleted", claimed: "chapterFourRewardClaimed" },
    { objective: getChapterFiveObjective(state), requires: "chapterFourCompleted", chapter: CHAPTER_FIVE, completed: "chapterFiveCompleted", claimed: "chapterFiveRewardClaimed" },
    { objective: getChapterSixObjective(state), requires: "chapterFiveCompleted", chapter: CHAPTER_SIX, completed: "chapterSixCompleted", claimed: "chapterSixRewardClaimed" }
  ];
  if (state.launchPad?.completed) {
    state.campaign = state.campaign || {};
    for (const milestone of campaignMilestones) {
      if ((milestone.requires && !state.campaign[milestone.requires]) || milestone.objective || state.campaign[milestone.completed]) continue;
      state.campaign[milestone.completed] = true;
      if (!state.campaign[milestone.claimed]) {
        const reward = Number(milestone.chapter.completionReward) || 0;
        state.credits = (Number(state.credits) || 0) + reward;
        state.campaign[milestone.claimed] = true;
        if (reward > 0) state.statusMessage = `${milestone.chapter.title}: míľnik dokončený. +${reward} CR`;
      }
    }
  }

  // Záverečná kapitola sa uzavrie až po skutočnom zásobení reaktora oboma vstupmi.
  // Odmena a stav dokončenia planéty sa zapisujú iba raz do uloženej kampane.
  const finalObjective = getChapterSevenObjective(state);
  const campaignPrerequisitesComplete = state.launchPad?.completed &&
    !getChapterThreeObjective(state) &&
    !getChapterFourObjective(state) &&
    !getChapterFiveObjective(state) &&
    !getChapterSixObjective(state);
  if (campaignPrerequisitesComplete && !finalObjective && !state.campaign?.chapterSevenCompleted) {
    state.campaign = state.campaign || {};
    state.campaign.chapterSevenCompleted = true;
    if (!state.campaign.chapterSevenRewardClaimed) {
      state.credits = (Number(state.credits) || 0) + CHAPTER_SEVEN.completionReward;
      state.campaign.chapterSevenRewardClaimed = true;
    }
    state.planetCompleted = true;
    state.statusMessage = `${CHAPTER_SEVEN.completionText} +${CHAPTER_SEVEN.completionReward} CR`;
  }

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
    const reqIron = f.requiredIron ?? 4;
    const reqCoal = f.requiredCoal ?? 2;
    return {
      step: "KAPITOLA 0 — RUČNÁ DRINA",
      text: `Ťukni na voľné miesto na mape pre presun alebo použi joystick/WASD. Pri ložisku ťukaj alebo podrž AKCIA — čiastočná ťažba sa sčítava. Vyťaž ručne železo a uhlie a oprav Pec (Fe: ${f.deliveredIron || 0}/${reqIron}, Uhlie: ${f.deliveredCoal || 0}/${reqCoal}).`
    };
  }

  if (!state.research?.unlocked?.basic_automation) {
    const hub = state.hub?.storage || {};
    const inv = state.player?.inventory || {};
    const havePlates = (hub.iron_plate || 0) + (inv.iron_plate || 0);
    const haveWires = (hub.wire_coil || 0) + (inv.wire_coil || 0);
    const haveCoal = (hub.coal || 0) + (inv.coal || 0);
    const autoCost = RESEARCH_NODES.basic_automation?.cost || { iron_plate: 40, wire_coil: 40, coal: 20 };
    return {
      step: "KAPITOLA 0 — PRVÉ VÝROBKY",
      text: `Vytav ingoty v Peci, v BATOHU/HUB-e vyrob ručne pláty a drôty a odomkni Základnú automatizáciu (Pláty ${Math.min(havePlates, autoCost.iron_plate)}/${autoCost.iron_plate}, Drôty ${Math.min(haveWires, autoCost.wire_coil)}/${autoCost.wire_coil}, Uhlie ${Math.min(haveCoal, autoCost.coal)}/${autoCost.coal}). Ak potrebuješ kredity, prebytočné suroviny predaj vo VÝKUPNI SUROVÍN označenej symbolom CR.`
    };
  }

  // Kapitola 1 má konkrétny sled cieľov namiesto neurčitého pokynu „rozširuj továreň“.
  const chapterObjective = getChapterOneObjective(state);
  if (chapterObjective) {
    return {
      step: CHAPTER_ONE.title,
      text: `${CHAPTER_ONE.radioIntro} ${chapterObjective.briefing}`
    };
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
      step: `${CHAPTER_TWO.title} • ${phase.title.toUpperCase()} (${lp.phaseIndex + 1}/${LAUNCH_PHASES.length})`,
      text: `${CHAPTER_TWO.phaseBriefings[lp.phaseIndex] || ""} ${reqText} — Odomykaj zóny (Východná meď, Severný kremík, Juh) a stavaj linky.`
    };
  }

  const chapterThreeObjective = getChapterThreeObjective(state);
  if (chapterThreeObjective) {
    return {
      step: CHAPTER_THREE.title,
      text: `${CHAPTER_THREE.radioIntro} ${chapterThreeObjective.briefing}`
    };
  }

  const chapterFourObjective = getChapterFourObjective(state);
  if (chapterFourObjective) {
    return {
      step: CHAPTER_FOUR.title,
      text: `${CHAPTER_FOUR.radioIntro} ${chapterFourObjective.briefing}`
    };
  }

  const chapterFiveObjective = getChapterFiveObjective(state);
  if (chapterFiveObjective) {
    const uniqueOrderCount = new Set(Array.isArray(state.orders?.completedIds) ? state.orders.completedIds : []).size;
    const tradeProgress = chapterFiveObjective.id === "trade_network"
      ? ` Rôzne dokončené zákazky: ${Math.min(4, uniqueOrderCount)}/4.`
      : "";
    return {
      step: CHAPTER_FIVE.title,
      text: `${CHAPTER_FIVE.radioIntro} ${chapterFiveObjective.briefing}${tradeProgress}`
    };
  }

  const chapterSixObjective = getChapterSixObjective(state);
  if (chapterSixObjective) {
    const completedObjectives = CHAPTER_SIX.objectives.filter((objective) => objective.complete(state));
    const sectorObjectives = CHAPTER_SIX.objectives.filter((objective) => objective.id.endsWith("_sector"));
    const outpostObjectives = CHAPTER_SIX.objectives.filter((objective) => objective.id.endsWith("_outpost"));
    const completedSectors = sectorObjectives.filter((objective) => objective.complete(state)).length;
    const completedOutposts = outpostObjectives.filter((objective) => objective.complete(state)).length;
    return {
      step: CHAPTER_SIX.title,
      text: `${CHAPTER_SIX.radioIntro} ${chapterSixObjective.briefing} Prieskum planéty: ${completedObjectives.length}/${CHAPTER_SIX.objectives.length} cieľov (sektory ${completedSectors}/${sectorObjectives.length}, ťažobné stanovištia ${completedOutposts}/${outpostObjectives.length}).`
    };
  }

  const chapterSevenObjective = getChapterSevenObjective(state);
  if (chapterSevenObjective) {
    const reactors = (state.placedBuildings || []).filter((b) => b.type === "nuclear_reactor");
    // HUD má sledovať prevádzkyschopný reaktor, nie prvý historicky postavený.
    const reactor = reactors.sort((a, b) => {
      const score = (item) =>
        (item.enabled !== false && (!Number.isFinite(Number(item.durability)) || Number(item.durability) > 0) ? 100 : 0) +
        Math.min(FINAL_REACTOR_FUEL_RESERVE, Math.max(0, Number(item.inputs?.uranium_cell) || 0)) +
        ((Number(item.inputs?.crystal_capacitor) || 0) > 0 ? 1 : 0);
      return score(b) - score(a);
    })[0];
    const fuel = Math.max(0, Number(reactor?.inputs?.uranium_cell) || 0);
    const hasCapacitor = (Number(reactor?.inputs?.crystal_capacitor) || 0) > 0;
    const reserveProgress = ` Stav reaktora: uránové články ${Math.min(FINAL_REACTOR_FUEL_RESERVE, fuel)}/${FINAL_REACTOR_FUEL_RESERVE}, kondenzátor ${hasCapacitor ? "vložený" : "chýba"}.`;
    return {
      step: CHAPTER_SEVEN.title,
      text: `${CHAPTER_SEVEN.radioIntro} ${chapterSevenObjective.briefing}${reserveProgress}`
    };
  }

  if (state.campaign?.chapterSevenCompleted) {
    return {
      step: "AETHEL-4 — MISIA DOKONČENÁ",
      text: CHAPTER_SEVEN.completionText
    };
  }

  if (state.launchPad?.completed) {
    return {
      step: CHAPTER_SIX.title + " — DOKONČENÁ",
      text: CHAPTER_SIX.completionText
    };
  }

  return {
    step: "AETHEL-4 DOKONČENÁ",
    text: "Štartovací modul je pripravený na štart! Môžeš ďalej rozširovať továreň alebo skúsiť Co-op."
  };
}

export function applyClientCoopAck(state, ack) {
  if (!ack || typeof ack !== "object") return;
  const p = state.player;
  if (ack.invDelta && p) {
    p.inventory = p.inventory || {};
    for (const [itemId, delta] of Object.entries(ack.invDelta)) {
      const d = Number(delta) || 0;
      if (d < 0) {
        removeFromInventory(p, itemId, Math.abs(d));
      }
    }
    for (const [itemId, delta] of Object.entries(ack.invDelta)) {
      const d = Number(delta) || 0;
      if (d > 0) {
        addToInventory(p, itemId, d);
      }
    }
    syncLegacyCarry(p);
  }

  if (ack.researchUnlocked) {
    state.research = state.research || { unlocked: {} };
    state.research.unlocked = state.research.unlocked || {};
    state.research.unlocked[ack.researchUnlocked] = true;
    if (p) {
      p.carryMax = getExpectedCarryMax(state);
    }
  }

  if (ack.upgradeApplied && state.upgrades) {
    const { kind, tier } = ack.upgradeApplied;
    if (kind === "backpack") {
      state.upgrades.backpackTier = tier;
      state.player.carryMax = getExpectedCarryMax(state);
    } else if (kind === "exosuit") {
      state.upgrades.exosuitTier = tier;
      state.player.speed = 4.5 + (tier - 1) * 0.6;
    }
  }

  if (ack.createdBuildingId) {
    state.selectedBuildingId = ack.createdBuildingId;
    state._pendingSelectTile = null;
  }

  if (ack.message) {
    state.statusMessage = ack.message;
  }
}

function isCardinalDirection(dir) {
  return Boolean(dir) &&
    ((dir.dx === 1 && dir.dy === 0) ||
     (dir.dx === -1 && dir.dy === 0) ||
     (dir.dx === 0 && dir.dy === 1) ||
     (dir.dx === 0 && dir.dy === -1));
}

export function applyHostCoopAction(state, payload) {
  if (!payload || typeof payload !== "object") {
    return { ok: false, message: "Neplatná akcia" };
  }

  const rp = state.remotePlayer || { x: state.player.x, y: state.player.y };
  // Never trust a position embedded in the action payload. Use only the
  // host's last accepted movement packet for proximity checks.
  rp.inventory = rp.inventory || {};
  rp.upgrades = rp.upgrades || { backpackTier: 1, exosuitTier: 1 };
  rp.carryMax = getExpectedCarryMax({ research: state.research, upgrades: rp.upgrades });
  const rpx = Number.isFinite(rp.targetX) ? rp.targetX : rp.x;
  const rpy = Number.isFinite(rp.targetY) ? rp.targetY : rp.y;
  const MAX_DIST = 3.2;
  const isNearPoint = (x, y) =>
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    Math.hypot(rpx - (x + 0.5), rpy - (y + 0.5)) <= MAX_DIST;
  const isNearBuilding = (building) =>
    Boolean(building) &&
    distToRect(rpx, rpy, building.x, building.y, building.w || 1, building.h || 1) <= MAX_DIST;

  if (payload.kind === "mine" && typeof payload.depositId === "string") {
    const deposit = (state.deposits || []).find((item) => item.id === payload.depositId);
    if (!deposit || !isTileUnlocked(state, deposit.x, deposit.y)) {
      return { ok: false, message: "Ložisko nie je dostupné" };
    }
    if (Math.hypot(rpx - (deposit.x + 0.5), rpy - (deposit.y + 0.5)) > 1.35) {
      return { ok: false, message: "Príď bližšie k ložisku" };
    }
    if (getTotalCarried(rp) >= rp.carryMax) {
      return { ok: false, message: "Batoh je plný" };
    }
    const exoBonus = 1 + (Math.max(1, Number(rp.upgrades.exosuitTier) || 1) - 1) * 0.25;
    const minInterval = (STARTER_CONFIG.manualMiningSec || 4) / exoBonus * 850;
    const now = Date.now();
    if (rp._lastMineAt && now - rp._lastMineAt < minInterval) {
      return { ok: false, message: "Ťažba ešte nie je dokončená" };
    }
    rp._lastMineAt = now;
    return {
      ok: true,
      message: `Vyťažené: +1× ${ITEMS[deposit.item]?.name || deposit.item}`,
      invDelta: { [deposit.item]: 1 }
    };
  }

  if (payload.kind === "build" && typeof payload.tool === "string") {
    if (!Number.isInteger(payload.x) || !Number.isInteger(payload.y) || !isNearPoint(payload.x, payload.y)) {
      return { ok: false, message: "Príď bližšie k miestu stavby" };
    }
    const prevDir = state.buildDir;
    const prevSel = state.selectedBuildingId;
    const prevMove = state.movingBuildingId;
    const prevExplicit = state._explicitBuildingSelect;
    if (payload.dir !== undefined && !isCardinalDirection(payload.dir)) {
      return { ok: false, message: "Neplatný smer stavby" };
    }
    state.movingBuildingId = null;
    if (payload.dir) state.buildDir = payload.dir;
    const ok = placeBuildingAt(state, payload.tool, payload.x, payload.y, { x: rpx, y: rpy });
    const createdId = ok ? state.selectedBuildingId : null;
    state.buildDir = prevDir;
    state.selectedBuildingId = prevSel;
    state.movingBuildingId = prevMove;
    state._explicitBuildingSelect = prevExplicit;
    return { ok, message: state.statusMessage, createdBuildingId: createdId };
  }

  if (payload.kind === "demolish") {
    if (!Number.isInteger(payload.x) || !Number.isInteger(payload.y) || !isNearPoint(payload.x, payload.y)) {
      return { ok: false, message: "Príď bližšie k budove, ktorú chceš zbúrať" };
    }
    const prevSel = state.selectedBuildingId;
    const prevMove = state.movingBuildingId;
    const prevExplicit = state._explicitBuildingSelect;
    state.movingBuildingId = null;
    const ok = placeBuildingAt(state, "demolish", payload.x, payload.y, { x: rpx, y: rpy });
    state.movingBuildingId = prevMove;
    if (prevSel && state.placedBuildings.some((b) => b.id === prevSel)) {
      state.selectedBuildingId = prevSel;
      state._explicitBuildingSelect = prevExplicit;
    } else {
      state._explicitBuildingSelect = false;
    }
    return { ok, message: state.statusMessage };
  }

  if (payload.kind === "move_building" && payload.buildingId) {
    const b = state.placedBuildings.find((item) => item.id === payload.buildingId);
    if (!b || !isNearBuilding(b)) {
      return { ok: false, message: "Príď bližšie k budove, ktorú chceš presunúť" };
    }
    if (!Number.isInteger(payload.x) || !Number.isInteger(payload.y) ||
        !isNearPoint(payload.x, payload.y) ||
        !canPlaceBuilding(state, b.type, payload.x, payload.y, b.id, b.dir)) {
      return {
        ok: false,
        message: b?.type === "miner" ? "Vrták musí stáť na ložisku rudy!" : "Na toto miesto sa nedá presunúť"
      };
    }
    b.x = payload.x;
    b.y = payload.y;
    return { ok: true, message: "Stavba posunutá" };
  }

  if (payload.kind === "rotate_building" && payload.buildingId) {
    const b = state.placedBuildings.find((item) => item.id === payload.buildingId);
    const nearbyBuilding = state.placedBuildings.find((item) => item.id === payload.buildingId);
    if (!isNearBuilding(nearbyBuilding)) return { ok: false, message: "Príď bližšie k budove, ktorú chceš otočiť" };
    if (!b) return { ok: false, message: "Stavba nenájdená" };
    if (payload.dir !== undefined && !isCardinalDirection(payload.dir)) {
      return { ok: false, message: "Neplatný smer otočenia" };
    }
    const next = payload.dir ? { ...payload.dir } : nextDir(b.dir);
    if (!canPlaceBuilding(state, b.type, b.x, b.y, b.id, next)) {
      return { ok: false, message: "Po otočení sa stavba nezmestí na toto miesto" };
    }
    const footprint = getBuildingFootprint(b.type, next);
    b.dir = next;
    b.w = footprint.w;
    b.h = footprint.h;
    return { ok: true, message: "Otočená postavená stavba" };
  }

  if (payload.kind === "sell_building" && payload.buildingId) {
    const idx = state.placedBuildings.findIndex((item) => item.id === payload.buildingId);
    const nearbyBuilding = state.placedBuildings.find((item) => item.id === payload.buildingId);
    if (!isNearBuilding(nearbyBuilding)) return { ok: false, message: "Príď bližšie k budove, ktorú chceš predať" };
    if (idx === -1) return { ok: false, message: "Stavba nenájdená" };
    const removed = state.placedBuildings[idx];
    const recovered = recoverBuildingContentsToHub(state, removed);
    state.placedBuildings.splice(idx, 1);
    const refund = Math.max(5, Math.floor((BUILDINGS[removed.type]?.cost || 10) * 0.7));
    state.credits += refund;
    const recoveredCount = Object.values(recovered).reduce((sum, qty) => sum + qty, 0);
    return {
      ok: true,
      message: recoveredCount > 0
        ? `Predané za +${refund} CR • vrátené ${recoveredCount} ks do HUB-u`
        : `Predané za +${refund} CR`
    };
  }

  if (payload.kind === "repair_building" && payload.buildingId) {
    const building = state.placedBuildings.find((item) => item.id === payload.buildingId);
    if (!isNearBuilding(building)) return { ok: false, message: "Príď bližšie k stroju, ktorý chceš opraviť" };
    return repairBuilding(state, payload.buildingId);
  }

  if (payload.kind === "toggle_machine" && payload.buildingId) {
    const b = state.placedBuildings.find((item) => item.id === payload.buildingId);
    const nearbyBuilding = state.placedBuildings.find((item) => item.id === payload.buildingId);
    if (!isNearBuilding(nearbyBuilding)) return { ok: false, message: "Príď bližšie k stroju" };
    if (!b) return { ok: false, message: "Stroj nenájdený" };
    b.enabled = b.enabled === false ? true : false;
    return { ok: true, message: `${BUILDINGS[b.type]?.name || b.type}: ${b.enabled ? "zapnutý" : "vypnutý"}` };
  }

  if (payload.kind === "set_recipe" && payload.buildingId && payload.recipeId) {
    const nearbyBuilding = state.placedBuildings.find((item) => item.id === payload.buildingId);
    if (!nearbyBuilding || nearbyBuilding.type !== "assembler" || !isNearBuilding(nearbyBuilding)) {
      return { ok: false, message: "Príď bližšie k lisu" };
    }
    const ok = setAssemblerRecipe(state, payload.buildingId, payload.recipeId);
    return { ok, message: state.statusMessage };
  }

  if (payload.kind === "craft_manual" && payload.recipeId) {
    const rec = MANUAL_CRAFT_RECIPES[payload.recipeId];
    if (!rec) return { ok: false, message: "Neplatný recept ručnej výroby" };
    if (distToRect(rpx, rpy, state.hub.x, state.hub.y, state.hub.w, state.hub.h) > MAX_DIST) {
      return { ok: false, message: "Ručná výroba je dostupná pri HUB-e" };
    }
    const allowHub = Boolean(payload.allowHub);
    const clientInv = rp.inventory;
    const stockHub = state.hub?.storage || {};

    let fromBag = 0;
    const carriedTotal = getTotalCarried(rp);

    for (const [itemId, reqQty] of Object.entries(rec.inputs)) {
      const bagHave = Math.max(0, Number(clientInv[itemId]) || 0);
      const hubHave = allowHub ? Math.max(0, Number(stockHub[itemId]) || 0) : 0;
      if (bagHave + hubHave < reqQty) {
        return { ok: false, message: `Nedostatok surovín pre ${rec.name}` };
      }
      fromBag += Math.min(bagHave, reqQty);
    }

    const clientCap = rp.carryMax;
    if (carriedTotal - fromBag + (rec.outputQty || 1) > clientCap) {
      return { ok: false, message: "Batoh je plný!" };
    }

    const invDelta = {};
    for (const [itemId, reqQty] of Object.entries(rec.inputs)) {
      let rem = reqQty;
      const bagHave = Math.max(0, Number(clientInv[itemId]) || 0);
      const takeBag = Math.min(bagHave, rem);
      if (takeBag > 0) {
        invDelta[itemId] = (invDelta[itemId] || 0) - takeBag;
        rem -= takeBag;
      }
      if (rem > 0 && allowHub && state.hub?.storage) {
        state.hub.storage[itemId] = Math.max(0, (state.hub.storage[itemId] || 0) - rem);
      }
    }
    invDelta[rec.output] = (invDelta[rec.output] || 0) + (rec.outputQty || 1);
    return {
      ok: true,
      message: `Ručne vyrobené: +${rec.outputQty || 1}× ${ITEMS[rec.output]?.name || rec.output}`,
      invDelta
    };
  }

  if (payload.kind === "unlock_research" && payload.nodeId) {
    const node = RESEARCH_NODES[payload.nodeId];
    if (!node || state.research?.unlocked?.[payload.nodeId]) {
      return { ok: false, message: "Výskum nedostupný" };
    }
    if (node.requiresLaunchPad && !state.launchPad?.completed) {
      return { ok: false, message: "Najprv dokonči Štartovací modul, až potom môžeš pokračovať vo výskume." };
    }
    if (node.requires && !state.research?.unlocked?.[node.requires]) {
      return {
        ok: false,
        message: `Najprv dokonči výskum: ${RESEARCH_NODES[node.requires]?.name || node.requires}`
      };
    }
    if ((Number(state.research?.archaeologyData) || 0) < (Number(node.requiresArchaeologyData) || 0)) {
      return { ok: false, message: "Výskum vyžaduje " + node.requiresArchaeologyData + " archívne dáta zo skenovania ruín." };
    }
    if (distToRect(rpx, rpy, state.hub.x, state.hub.y, state.hub.w, state.hub.h) > MAX_DIST) {
      return { ok: false, message: "Výskum je dostupný pri HUB-e" };
    }
    state.hub = state.hub || { storage: {} };
    state.hub.storage = state.hub.storage || {};
    const stock = state.hub.storage;
    const clientInv = rp.inventory;
    for (const [itemId, qty] of Object.entries(node.cost)) {
      const avail = (stock[itemId] || 0) + (Number(clientInv[itemId]) || 0);
      if (avail < qty) {
        return { ok: false, message: `Nedostatok surovín (HUB + Batoh) pre výskum: ${node.name}` };
      }
    }
    const invDelta = {};
    for (const [itemId, qty] of Object.entries(node.cost)) {
      let rem = qty;
      const fromHub = Math.min(stock[itemId] || 0, rem);
      stock[itemId] = (stock[itemId] || 0) - fromHub;
      rem -= fromHub;
      if (rem > 0) {
        invDelta[itemId] = -rem;
      }
    }
    state.research.unlocked = state.research.unlocked || {};
    state.research.unlocked[payload.nodeId] = true;
    if (node.rewardCredits) {
      state.credits = (Number(state.credits) || 0) + node.rewardCredits;
    }
    state.player.carryMax = getExpectedCarryMax(state);
    rp.carryMax = getExpectedCarryMax({ research: state.research, upgrades: rp.upgrades });
    return {
      ok: true,
      message: `Výskum dokončený: ${node.name}!`,
      invDelta,
      researchUnlocked: payload.nodeId
    };
  }

  if (payload.kind === "buy_upgrade") {
    const kind = payload.upgradeKind;
    if (kind === "logistics") {
      const ok = buyUpgrade(state, "logistics");
      return { ok, message: state.statusMessage };
    }
    if (kind === "backpack") {
      const tier = Math.max(1, Number(rp.upgrades.backpackTier) || 1);
      const cost = tier * 160;
      if (state.credits < cost) return { ok: false, message: `Batoh stojí ${cost} CR` };
      state.credits -= cost;
      rp.upgrades.backpackTier = tier + 1;
      rp.carryMax = getExpectedCarryMax({ research: state.research, upgrades: rp.upgrades });
      return {
        ok: true,
        message: `Batoh vylepšený (Úr. ${tier + 1})`,
        upgradeApplied: { kind: "backpack", tier: tier + 1 }
      };
    }
    if (kind === "exosuit") {
      const tier = Math.max(1, Number(rp.upgrades.exosuitTier) || 1);
      const cost = tier * 180;
      if (state.credits < cost) return { ok: false, message: `Exoskelet stojí ${cost} CR` };
      state.credits -= cost;
      rp.upgrades.exosuitTier = tier + 1;
      return {
        ok: true,
        message: `Exoskelet vylepšený (Úr. ${tier + 1})`,
        upgradeApplied: { kind: "exosuit", tier: tier + 1 }
      };
    }
    return { ok: false, message: "Neznáme vylepšenie" };
  }

  if (payload.kind === "order_accept" && payload.orderId) {
    if (state.orders.activeId) return { ok: false, message: "Už máš aktívnu zákazku" };
    const o = ORDERS.find((x) => x.id === payload.orderId);
    if (!o) return { ok: false, message: "Zákazka nenájdená" };
    state.orders.activeId = o.id;
    return { ok: true, message: `Prijatá zákazka: ${o.name}` };
  }

  if (payload.kind === "order_cancel") {
    state.orders.activeId = null;
    return { ok: true, message: "Zákazka zrušená" };
  }

  if (payload.kind === "order_deliver" && payload.orderId) {
    const o = ORDERS.find((x) => x.id === payload.orderId);
    const stock = state.hub.storage;
    if (!o || state.orders.activeId !== o.id) return { ok: false, message: "Zákazka nie je aktívna" };
    if (!Object.entries(o.needs).every(([k, q]) => (stock[k] || 0) >= q)) {
      return { ok: false, message: "Nedostatok tovaru v HUB-e" };
    }
    for (const [k, q] of Object.entries(o.needs)) stock[k] -= q;
    state.credits += o.reward;
    state.orders.activeId = null;
    state.orders.completed += 1;
    markOrderCompleted(state, o.id);
    return { ok: true, message: `Zákazka splnená: +${o.reward} CR` };
  }

  if (payload.kind === "unlock_zone" && payload.zoneId) {
    const z = (state.zones || []).find((item) => item.id === payload.zoneId);
    if (!z || z.unlocked || z.padX === null) return { ok: false, message: "Zóna už je odomknutá" };
    if (Math.hypot(rpx - (z.padX + 0.5), rpy - (z.padY + 0.5)) > MAX_DIST) {
      return { ok: false, message: "Príď bližšie k odomykaciemu bodu zóny" };
    }
    const discovery = getBiomeZoneDiscoveryStatus(state, z.id);
    if (discovery.required && !discovery.ready) {
      return {
        ok: false,
        message: "Chýbajú príbehové stopy: " + discovery.missing.join(", ")
      };
    }
    if (!discovery.required && state.credits < z.cost) {
      return { ok: false, message: `Odomknutie zóny ${z.name} stojí ${z.cost} CR` };
    }
    if (!discovery.required) state.credits -= z.cost;
    z.unlocked = true;
    if (discovery.required) createBiomeDiscoveryReveal(state, z.id);
    return {
      ok: true,
      message: discovery.required
        ? "SIGNÁL POTVRDENÝ • OBLASŤ ODHALENÁ: " + z.name + " • " + discovery.requirement.title
        : `Odomknutá zóna: ${z.name}`
    };
  }

  if (payload.kind === "transfer") {
    const { targetKind, mode, itemId, qty, buildingId } = payload;
    const reqQty = Math.max(0, Number(qty) || 0);
    const remoteHave = Math.max(0, Number(rp.inventory[itemId]) || 0);
    const remoteFreeBag = Math.max(0, rp.carryMax - getTotalCarried(rp));
    if (reqQty <= 0 || !ITEMS[itemId]) return { ok: false, message: "Neplatný presun" };

    if (targetKind === "hub") {
      if (distToRect(rpx, rpy, state.hub.x, state.hub.y, state.hub.w, state.hub.h) > MAX_DIST) {
        return { ok: false, message: "Nie si dostatočne blízko pri HUB-e" };
      }
      state.hub.storage = state.hub.storage || {};
      if (mode === "put") {
        const amt = Math.min(reqQty, remoteHave);
        if (amt <= 0) return { ok: false, message: "V batohu nie je dostatok kusov" };
        state.hub.storage[itemId] = (state.hub.storage[itemId] || 0) + amt;
        return { ok: true, message: `HUB: vložené +${amt}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: -amt } };
      }
      if (mode === "take") {
        const avail = state.hub.storage[itemId] || 0;
        const amt = Math.min(reqQty, avail, remoteFreeBag);
        if (amt <= 0) return { ok: false, message: "Plný batoh alebo prázdny HUB" };
        state.hub.storage[itemId] -= amt;
        return { ok: true, message: `HUB: vybraté ${amt}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: amt } };
      }
    }

    if (targetKind === "market" && mode === "sell") {
      const market = state.marketPost;
      if (!market || distToRect(rpx, rpy, market.x, market.y, market.w, market.h) > MAX_DIST) {
        return { ok: false, message: "Nie si dostatočne blízko pri Výkupni surovín" };
      }
      const amt = Math.min(reqQty, remoteHave);
      if (amt <= 0) return { ok: false, message: "Nemáš nič na predaj" };
      const earn = amt * (ITEMS[itemId].sellPrice || 10);
      state.credits += earn;
      return { ok: true, message: `Výkupňa: predané ${amt}× ${ITEMS[itemId].name} (+${earn} CR)`, invDelta: { [itemId]: -amt } };
    }

    if (targetKind === "furnaceSite" && mode === "put") {
      const f = state.furnaceSite;
      if (!f || f.completed) return { ok: false, message: "Pec je už opravená" };
      if (distToRect(rpx, rpy, f.x, f.y, f.w, f.h) > MAX_DIST) {
        return { ok: false, message: "Príď bližšie k stavenisku Pece" };
      }
      const reqIron = f.requiredIron ?? STARTER_CONFIG.furnaceRepair.iron_ore ?? 4;
      const reqCoal = f.requiredCoal ?? STARTER_CONFIG.furnaceRepair.coal ?? 2;
      const prop = itemId === "iron_ore" ? "deliveredIron" : itemId === "coal" ? "deliveredCoal" : null;
      if (!prop) return { ok: false, message: "Oprava pece vyžaduje Železnú rudu a Uhlie" };
      const reqAmt = itemId === "iron_ore" ? reqIron : reqCoal;
      const curDone = f[prop] || 0;
      const need = Math.max(0, reqAmt - curDone);
      const amt = Math.min(reqQty, need, remoteHave);
      if (amt <= 0) return { ok: false, message: "Tento materiál je už do Pece doplnený" };
      f[prop] = curDone + amt;
      f.deliveredOre = (f.deliveredIron || 0) + (f.deliveredCoal || 0);
      f.requiredOre = reqIron + reqCoal;
      if ((f.deliveredIron || 0) >= reqIron && (f.deliveredCoal || 0) >= reqCoal) {
        f.completed = true;
      }
      return {
        ok: true,
        message: f.completed
          ? "Centrálna pec je opravená!"
          : `Oprava pece: Fe ${f.deliveredIron || 0}/${reqIron} • Uhlie ${f.deliveredCoal || 0}/${reqCoal}`,
        invDelta: { [itemId]: -amt }
      };
    }

    if (targetKind === "furnace") {
      const f = state.furnaceSite;
      if (!f || !f.completed || distToRect(rpx, rpy, f.x, f.y, f.w, f.h) > MAX_DIST) {
        return { ok: false, message: "Nie si pri Centrálnej peci" };
      }
      if (mode === "put") {
        const propMap = { iron_ore: "inputOre", copper_ore: "inputCopperOre", silicon_ore: "inputSiliconOre" };
        const prop = propMap[itemId];
        const amt = Math.min(reqQty, remoteHave);
        if (!prop || amt <= 0) return { ok: false, message: "Neplatná ruda do pece" };
        f[prop] = (f[prop] || 0) + amt;
        return { ok: true, message: `Vložené do pece: ${amt}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: -amt } };
      }
      if (mode === "take") {
        const propMap = { iron_ingot: "outputIngot", copper_ingot: "outputCopperIngot", silicon_wafer: "outputSiliconWafer" };
        const prop = propMap[itemId];
        if (!prop) return { ok: false, message: "Neplatný výstup z pece" };
        const amt = Math.min(reqQty, f[prop] || 0, remoteFreeBag);
        if (amt <= 0) return { ok: false, message: "Plný batoh alebo prázdna pec" };
        f[prop] -= amt;
        return { ok: true, message: `Zobrané z pece: ${amt}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: amt } };
      }
    }

    if (targetKind === "storage") {
      const b = state.placedBuildings.find((x) => x.id === buildingId && x.type === "storage");
      if (!b || Math.hypot(rpx - (b.x + 0.5), rpy - (b.y + 0.5)) > MAX_DIST) {
        return { ok: false, message: "Nie si dostatočne blízko pri sklade" };
      }
      b.storage = b.storage || {};
      if (mode === "put") {
        const storeTotal = Object.values(b.storage).reduce((s, n) => s + (Number(n) || 0), 0);
        const cap = Math.max(0, (BUILDINGS.storage.bufferMax || 100) - storeTotal);
        const amt = Math.min(reqQty, cap, remoteHave);
        if (amt <= 0) return { ok: false, message: "Sklad je plný" };
        b.storage[itemId] = (b.storage[itemId] || 0) + amt;
        return { ok: true, message: `Vložené do skladu: +${amt}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: -amt } };
      }
      if (mode === "take") {
        const amt = Math.min(reqQty, b.storage[itemId] || 0, remoteFreeBag);
        if (amt <= 0) return { ok: false, message: "Plný batoh alebo prázdny sklad" };
        b.storage[itemId] -= amt;
        return { ok: true, message: `Vybraté zo skladu: +${amt}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: amt } };
      }
    }

    if (targetKind === "nuclear_reactor" && mode === "put") {
      const b = state.placedBuildings.find((x) => x.id === buildingId && x.type === "nuclear_reactor");
      if (!b || Math.hypot(rpx - (b.x + 0.5), rpy - (b.y + 0.5)) > MAX_DIST) {
        return { ok: false, message: "Nie si dostatočne blízko pri jadrovom reaktore" };
      }
      if (!["uranium_cell", "crystal_capacitor"].includes(itemId)) {
        return { ok: false, message: "Reaktor prijíma iba uránové články a kryštálový kondenzátor" };
      }
      b.inputs = b.inputs || {};
      const total = Object.values(b.inputs).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
      const capacity = Math.max(0, 12 - total);
      const amt = Math.min(reqQty, remoteHave, capacity);
      if (amt <= 0) return { ok: false, message: capacity <= 0 ? "Vstupný zásobník reaktora je plný" : "V batohu nemáš potrebný materiál" };
      b.inputs[itemId] = (Number(b.inputs[itemId]) || 0) + amt;
      return { ok: true, message: `Vložené do reaktora: ${amt}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: -amt } };
    }

    if (targetKind === "assembler") {
      const b = state.placedBuildings.find((x) => x.id === buildingId && x.type === "assembler");
      if (!b || Math.hypot(rpx - (b.x + 0.5), rpy - (b.y + 0.5)) > MAX_DIST) {
        return { ok: false, message: "Nie si dostatočne blízko pri lise" };
      }
      b.inputs = b.inputs || {};
      b.outputs = b.outputs || {};
      if (mode === "put") {
        const recipe = ASSEMBLER_RECIPES[b.recipeId || "wire_coil"];
        const required = Number(recipe?.inputs?.[itemId]) || 0;
        if (!required) {
          return { ok: false, message: "Tento materiál aktuálna receptúra lisu nepotrebuje" };
        }
        const current = Math.max(0, Number(b.inputs[itemId]) || 0);
        const capacity = Math.max(0, required * 4 - current);
        const amt = Math.min(reqQty, remoteHave, capacity);
        if (amt <= 0) return { ok: false, message: capacity <= 0 ? "Vstupný zásobník pre túto surovinu je plný" : "Nemáš suroviny v batohu" };
        b.inputs[itemId] = current + amt;
        return { ok: true, message: `Vložené do lisu: ${amt}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: -amt } };
      }
      if (mode === "take") {
        const amt = Math.min(reqQty, b.outputs[itemId] || 0, remoteFreeBag);
        if (amt <= 0) return { ok: false, message: "Plný batoh alebo prázdny výstup" };
        b.outputs[itemId] -= amt;
        return { ok: true, message: `Zobrané z lisu: ${amt}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: amt } };
      }
    }

    if (targetKind === "launchPad" && mode === "put") {
      const lp = state.launchPad;
      if (!lp || lp.completed || distToRect(rpx, rpy, lp.x, lp.y, lp.w, lp.h) > MAX_DIST) {
        return { ok: false, message: "Nie si pri Štartovacom module" };
      }
      const { missing } = getActiveLaunchRequirement(state);
      const amt = Math.min(reqQty, missing[itemId] || 0, remoteHave);
      if (amt <= 0) return { ok: false, message: "Tento materiál teraz modul nepotrebuje" };
      const acc = deliverToLaunchPad(state, itemId, amt);
      return acc > 0
        ? { ok: true, message: `Dodané do modulu: ${acc}× ${ITEMS[itemId].name}`, invDelta: { [itemId]: -acc } }
        : { ok: false, message: "Dodávka do modulu zlyhala" };
    }
  }

  return { ok: false, message: "Neplatná požiadavka" };
}
