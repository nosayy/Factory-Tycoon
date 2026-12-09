import { ITEMS, LAUNCH_PHASES, STARTER_CONFIG } from "../Data/items.js";
import { PLANETS } from "../Data/planets.js";
import { RESEARCH_NODES } from "../Data/research.js";

export const MAP_SIZE = 34;
export const BASE_TILE = 44;
export const SAVE_KEY_A = "factory_tycoon_save_slotA_v3";
export const SAVE_KEY_B = "factory_tycoon_save_slotB_v3";

export function getExpectedCarryMax(state) {
  let cap = STARTER_CONFIG.carryMax || 12;
  const unlocked = state?.research?.unlocked || {};
  for (const nodeId of Object.keys(unlocked)) {
    if (!unlocked[nodeId]) continue;
    const bonus = Number(RESEARCH_NODES[nodeId]?.effect?.carryMaxBonus) || 0;
    cap += bonus;
  }
  const bpTier = Math.max(1, Number(state?.upgrades?.backpackTier) || 1);
  cap += (bpTier - 1) * (STARTER_CONFIG.backpackTierStep || 16);
  return cap;
}

export function getTileSize(state, vw = 800, vh = 600) {
  const minDim = Math.max(240, Math.min(vw || 800, vh || 600));
  const adaptiveBase =
    minDim <= 500
      ? BASE_TILE
      : Math.min(56, Math.round(BASE_TILE + (minDim - 500) * 0.025));
  return adaptiveBase * (state?.zoom || 1);
}

export function getTotalCarried(player) {
  if (!player) return 0;
  if (player.inventory && typeof player.inventory === "object") {
    return Object.values(player.inventory).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }
  return Number(player.carryCount) || 0;
}

export function createInitialState() {
  const planetDef = PLANETS["aethel-4"];
  const mapSize = planetDef.mapSize || 34;
  const firstPhase = LAUNCH_PHASES[0];

  return {
    version: 3,
    planetId: planetDef.id,
    planetName: planetDef.name,
    mapSize: mapSize,
    planetCompleted: false,
    credits: STARTER_CONFIG.credits ?? 150,
    powerGenerated: 0,
    powerUsed: 0,
    powerEfficiency: 1,
    coopStatus: "Singleplayer",
    statusMessage: "Kapitola 0: Vyťaž ručne železo, meď a uhlie (AKCIA) a oprav Centrálnu pec.",
    selectedTool: "move",
    selectedBuildingId: null,
    movingBuildingId: null,
    hoverTile: null,
    beltDir: { dx: 1, dy: 0 },
    buildDir: { dx: 1, dy: 0 },
    zoom: 1,
    camera: { x: 11, y: 12 },

    upgrades: {
      backpackTier: 1,
      exosuitTier: 1,
      logisticsTier: 1
    },

    research: {
      unlocked: {}
    },

    player: {
      x: 11,
      y: 12,
      dirX: 1,
      dirY: 0,
      animState: "idle",
      speed: 4.5,
      carryMax: STARTER_CONFIG.carryMax || 12,
      activeItem: "iron_ore",
      inventory: {
        iron_ore: 0,
        copper_ore: 0,
        coal: 0,
        silicon_ore: 0,
        iron_ingot: 0,
        copper_ingot: 0,
        silicon_wafer: 0,
        wire_coil: 0,
        iron_plate: 0,
        power_coil: 0
      },
      carryItem: null,
      carryCount: 0,
      mineProgress: 0
    },

    remotePlayer: {
      active: false,
      x: 12,
      y: 12,
      targetX: 12,
      targetY: 12,
      dirX: 1,
      dirY: 0,
      animState: "idle",
      mineProgress: 0,
      inventory: {},
      activeItem: null,
      carryItem: null,
      carryCount: 0
    },

    zones: planetDef.zones.map((z) => ({ ...z })),
    deposits: planetDef.deposits.map((d) => ({ ...d })),

    hub: {
      x: 10,
      y: 8,
      w: 2,
      h: 2,
      storage: {
        iron_ore: 0,
        copper_ore: 0,
        coal: 0,
        silicon_ore: 0,
        iron_ingot: 0,
        copper_ingot: 0,
        silicon_wafer: 0,
        wire_coil: 0,
        iron_plate: 0,
        power_coil: 0
      }
    },

    furnaceSite: {
      x: 13,
      y: 8,
      w: 2,
      h: 2,
      completed: false,
      deliveredIron: 0,
      requiredIron: STARTER_CONFIG.furnaceRepair.iron_ore || 4,
      deliveredCoal: 0,
      requiredCoal: STARTER_CONFIG.furnaceRepair.coal || 2,
      deliveredOre: 0,
      requiredOre: (STARTER_CONFIG.furnaceRepair.iron_ore || 4) + (STARTER_CONFIG.furnaceRepair.coal || 2),
      inputOre: 0,
      inputCopperOre: 0,
      inputSiliconOre: 0,
      outputIngot: 0,
      outputCopperIngot: 0,
      outputSiliconWafer: 0,
      smeltTimer: 0,
      smeltDuration: 1.6
    },

    expeditionPad: {
      x: 13,
      y: 12,
      w: 2,
      h: 2
    },

    launchPad: {
      x: 9,
      y: 15,
      w: 3,
      h: 2,
      phaseIndex: 0,
      completed: false,
      delivered: Object.fromEntries(
        Object.keys(firstPhase.requirements).map((k) => [k, 0])
      ),
      totalDelivered: {},
      ironIngot: 0,
      copperIngot: 0,
      wireCoil: 0,
      reqIronIngot: 12,
      reqCopperIngot: 8,
      reqWireCoil: 10
    },

    placedBuildings: [],
    orders: { activeId: null, completed: 0 },

    input: {
      joyX: 0,
      joyY: 0,
      keys: new Set(),
      actionHeld: false
    }
  };
}

function normalizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== "object") return base;

  // Merge zones by id (preserve saved unlock status, adopt new zones if added)
  const mergedZones = base.zones.map((bz) => {
    const found = (raw.zones || []).find((rz) => rz.id === bz.id);
    return found ? { ...bz, ...found } : bz;
  });

  // Merge deposits by id and include newly added starter deposits in existing saves
  const rawDeposits = Array.isArray(raw.deposits) && raw.deposits.length > 0 ? [...raw.deposits] : [];
  const mergedDeposits = rawDeposits.length > 0 ? rawDeposits : base.deposits;
  if (rawDeposits.length > 0) {
    for (const bd of base.deposits) {
      if (!mergedDeposits.some((d) => d.id === bd.id)) {
        mergedDeposits.push({ ...bd });
      }
    }
  }

  const merged = {
    ...base,
    ...raw,
    version: 3,
    mapSize: raw.mapSize || MAP_SIZE,
    upgrades: { ...base.upgrades, ...(raw.upgrades || {}) },
    player: {
      ...base.player,
      ...(raw.player || {}),
      inventory: {
        ...base.player.inventory,
        ...((raw.player && raw.player.inventory) || {})
      }
    },
    remotePlayer: {
      ...base.remotePlayer,
      ...(raw.remotePlayer || {})
    },
    hub: {
      ...base.hub,
      ...(raw.hub || {}),
      storage: {
        ...base.hub.storage,
        ...((raw.hub && raw.hub.storage) || {})
      }
    },
    furnaceSite: { ...base.furnaceSite, ...(raw.furnaceSite || {}) },
    expeditionPad: { ...base.expeditionPad, ...(raw.expeditionPad || {}) },
    launchPad: { ...base.launchPad, ...(raw.launchPad || {}) },
    zones: mergedZones,
    deposits: mergedDeposits,
    placedBuildings: Array.isArray(raw.placedBuildings) ? raw.placedBuildings : [],
    research: { unlocked: { ...((raw.research && raw.research.unlocked) || {}) } },
    input: {
      joyX: 0,
      joyY: 0,
      keys: new Set(),
      actionHeld: false
    }
  };

  // Migrácia starších uložených pozícií: ak už bola postavená pec alebo stroje, zachovaj odomknutú automatizáciu.
  if (
    merged.research.unlocked.basic_automation === undefined &&
    (merged.furnaceSite.completed || merged.placedBuildings.length > 0)
  ) {
    merged.research.unlocked.basic_automation = true;
  }
  if (merged.furnaceSite.completed) {
    merged.furnaceSite.deliveredIron = Math.max(
      Number(merged.furnaceSite.deliveredIron) || 0,
      merged.furnaceSite.requiredIron || 4
    );
    merged.furnaceSite.deliveredCoal = Math.max(
      Number(merged.furnaceSite.deliveredCoal) || 0,
      merged.furnaceSite.requiredCoal || 2
    );
  }
  merged.player.carryMax = getExpectedCarryMax(merged);

  if (raw.player?.carryItem && raw.player?.carryCount > 0 && ITEMS[raw.player.carryItem]) {
    const cur = merged.player.inventory[raw.player.carryItem] || 0;
    if (cur === 0) {
      merged.player.inventory[raw.player.carryItem] = raw.player.carryCount;
    }
    merged.player.activeItem = raw.player.carryItem;
  }

  return merged;
}

export function saveGame(state) {
  try {
    const payload = {
      version: 3,
      planetId: state.planetId,
      planetName: state.planetName,
      mapSize: state.mapSize,
      planetCompleted: state.planetCompleted,
      credits: state.credits,
      upgrades: state.upgrades,
      player: {
        x: state.player.x,
        y: state.player.y,
        speed: state.player.speed,
        carryMax: state.player.carryMax,
        activeItem: state.player.activeItem,
        inventory: state.player.inventory
      },
      zones: state.zones,
      deposits: state.deposits,
      hub: state.hub,
      furnaceSite: state.furnaceSite,
      expeditionPad: state.expeditionPad,
      launchPad: state.launchPad,
      placedBuildings: state.placedBuildings,
      orders: state.orders,
      research: state.research
    };
    const jsonStr = JSON.stringify(payload);
    // A/B slot redundancy saving for data protection
    localStorage.setItem(SAVE_KEY_A, jsonStr);
    localStorage.setItem(SAVE_KEY_B, jsonStr);
  } catch (_) {}
}

export function loadGame() {
  try {
    let raw = null;
    try {
      raw = localStorage.getItem(SAVE_KEY_A);
      if (!raw) raw = localStorage.getItem(SAVE_KEY_B);
    } catch (_) {
      try {
        raw = localStorage.getItem(SAVE_KEY_B);
      } catch (_) {}
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeState(parsed);
  } catch (_) {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY_A);
    localStorage.removeItem(SAVE_KEY_B);
    localStorage.removeItem("factory_tycoon_aethel4_v3"); // legacy key cleanup
  } catch (_) {}
}
