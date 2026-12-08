import { ITEMS, LAUNCH_PHASES } from "../Data/items.js";

export const MAP_SIZE = 34;
export const BASE_TILE = 44;
export const SAVE_KEY = "factory_tycoon_aethel4_v3";

export function getTotalCarried(player) {
  if (!player) return 0;
  if (player.inventory && typeof player.inventory === "object") {
    return Object.values(player.inventory).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }
  return Number(player.carryCount) || 0;
}

export function createInitialState() {
  const firstPhase = LAUNCH_PHASES[0];

  return {
    planetName: "AETHEL-4",
    mapSize: MAP_SIZE,
    planetCompleted: false,
    credits: 300,
    powerGenerated: 0,
    powerUsed: 0,
    powerEfficiency: 1,
    coopStatus: "Singleplayer",
    statusMessage: "Vitaj na Aethel-4 — postav základňu, energiu a prvé linky.",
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

    player: {
      x: 11,
      y: 12,
      speed: 4.5,
      carryMax: 24,
      activeItem: "iron_ore",
      inventory: {
        iron_ore: 0,
        copper_ore: 0,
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
      inventory: {},
      activeItem: null,
      carryItem: null,
      carryCount: 0
    },

    // Podložky odomykania zón sú na hranici odomknutej oblasti (x6..17, y6..18),
    // aby sa k nim hráč vždy vedel dostať.
    zones: [
      {
        id: "start_zone",
        name: "Centrálna plošina",
        x1: 6,
        y1: 6,
        x2: 17,
        y2: 18,
        unlocked: true,
        cost: 0,
        padX: null,
        padY: null
      },
      {
        id: "east_copper_zone",
        name: "Východná medená pláň",
        x1: 18,
        y1: 6,
        x2: 26,
        y2: 18,
        unlocked: false,
        cost: 220,
        padX: 17,
        padY: 11
      },
      {
        id: "north_silicon_zone",
        name: "Severný kremíkový hrebeň",
        x1: 6,
        y1: 2,
        x2: 26,
        y2: 5,
        unlocked: false,
        cost: 360,
        padX: 12,
        padY: 6
      },
      {
        id: "south_industrial_zone",
        name: "Južný priemyselný sektor",
        x1: 6,
        y1: 19,
        x2: 28,
        y2: 29,
        unlocked: false,
        cost: 520,
        padX: 12,
        padY: 18
      }
    ],

    deposits: [
      // Centrálna plošina — železo + menšie ložisko medi
      { id: "dep_fe_1", item: "iron_ore", x: 8, y: 10, richness: 1 },
      { id: "dep_fe_2", item: "iron_ore", x: 9, y: 10, richness: 1 },
      { id: "dep_fe_3", item: "iron_ore", x: 8, y: 11, richness: 1 },
      { id: "dep_cu_early", item: "copper_ore", x: 15, y: 13, richness: 1 },

      // Východná medená pláň — bohatá meď + železo
      { id: "dep_cu_1", item: "copper_ore", x: 20, y: 9, richness: 2 },
      { id: "dep_cu_2", item: "copper_ore", x: 21, y: 9, richness: 2 },
      { id: "dep_cu_3", item: "copper_ore", x: 20, y: 10, richness: 2 },
      { id: "dep_fe_4", item: "iron_ore", x: 23, y: 14, richness: 2 },

      // Severný kremíkový hrebeň — kremík
      { id: "dep_si_1", item: "silicon_ore", x: 10, y: 3, richness: 2 },
      { id: "dep_si_2", item: "silicon_ore", x: 11, y: 3, richness: 2 },
      { id: "dep_si_3", item: "silicon_ore", x: 14, y: 4, richness: 2 },

      // Južný priemyselný sektor — veľké ložiská pre finálne linky
      { id: "dep_fe_5", item: "iron_ore", x: 9, y: 22, richness: 2 },
      { id: "dep_cu_4", item: "copper_ore", x: 16, y: 22, richness: 2 },
      { id: "dep_si_4", item: "silicon_ore", x: 22, y: 23, richness: 2 }
    ],

    hub: {
      x: 10,
      y: 8,
      w: 2,
      h: 2,
      storage: {
        iron_ore: 0,
        copper_ore: 0,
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
      deliveredOre: 0,
      requiredOre: 6,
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

    // Štartovací modul umiestnený v odomknutej začiatočnej zóne, aby bol hneď prístupný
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

  const merged = {
    ...base,
    ...raw,
    mapSize: MAP_SIZE,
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
    zones: Array.isArray(raw.zones) && raw.zones.length > 0 ? raw.zones : base.zones,
    deposits: Array.isArray(raw.deposits) && raw.deposits.length > 0 ? raw.deposits : base.deposits,
    placedBuildings: Array.isArray(raw.placedBuildings) ? raw.placedBuildings : [],
    input: {
      joyX: 0,
      joyY: 0,
      keys: new Set(),
      actionHeld: false
    }
  };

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
      planetName: state.planetName,
      mapSize: MAP_SIZE,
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
      orders: state.orders
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch (_) {}
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return normalizeState(JSON.parse(raw));
  } catch (_) {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (_) {}
}
