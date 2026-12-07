export const MAP_SIZE = 60;
export const BASE_TILE = 52;
const SAVE_KEY = "factory_tycoon_aethel4_v1";

export function createInitialState() {
  return {
    planetId: "aethel-4",
    planetName: "AETHEL-4",
    planetCompleted: false,
    credits: 150,
    powerUsed: 0,
    powerGenerated: 0,
    zoom: 1.0,
    selectedTool: "move",
    beltDir: { dx: 1, dy: 0 },
    buildDir: { dx: 1, dy: 0 },
    hoverTile: null,
    selectedBuildingId: null,
    movingBuildingId: null,
    statusMessage: "",
    coopStatus: "Singleplayer",

    zones: [
      { id: "start", name: "Pristávacia zóna", x1: 20, y1: 20, x2: 39, y2: 39, cost: 0, unlocked: true, padX: null, padY: null },
      { id: "north-ore", name: "Severné ložisko", x1: 20, y1: 7, x2: 39, y2: 19, cost: 180, unlocked: false, padX: 30, padY: 19 },
      { id: "east-field", name: "Východná pláň", x1: 40, y1: 20, x2: 52, y2: 39, cost: 300, unlocked: false, padX: 40, padY: 30 }
    ],

    deposits: [
      { x: 24, y: 27, item: "iron_ore", remaining: 9999 },
      { x: 25, y: 27, item: "iron_ore", remaining: 9999 },
      { x: 24, y: 28, item: "iron_ore", remaining: 9999 },
      { x: 28, y: 13, item: "copper_ore", remaining: 9999 },
      { x: 29, y: 13, item: "copper_ore", remaining: 9999 },
      { x: 28, y: 14, item: "iron_ore", remaining: 9999 }
    ],

    hub: {
      x: 30,
      y: 29,
      w: 3,
      h: 3,
      storage: { iron_ore: 0, iron_ingot: 0, copper_ore: 0, copper_ingot: 0, wire_coil: 0 }
    },

    furnaceSite: {
      x: 27,
      y: 23,
      w: 2,
      h: 2,
      requiredOre: 10,
      deliveredOre: 0,
      completed: false,
      smeltTimer: 0,
      smeltDuration: 2.0,
      inputOre: 0,
      outputIngot: 0,
      inputCopperOre: 0,
      outputCopperIngot: 0
    },

    expeditionPad: {
      x: 34,
      y: 29,
      w: 2,
      h: 2
    },

    launchPad: {
      x: 43,
      y: 28,
      w: 3,
      h: 3,
      reqIronIngot: 10,
      reqCopperIngot: 8,
      reqWireCoil: 6,
      ironIngot: 0,
      copperIngot: 0,
      wireCoil: 0,
      completed: false
    },

    placedBuildings: [],

    player: {
      x: 31.5,
      y: 33.5,
      speed: 5.5,
      radius: 0.34,
      carryItem: null,
      carryCount: 0,
      carryMax: 10,
      mineProgress: 0
    },

    remotePlayer: {
      active: false,
      x: 32.5,
      y: 33.5,
      targetX: 32.5,
      targetY: 33.5,
      radius: 0.34,
      carryItem: null,
      carryCount: 0
    },

    camera: {
      x: 31.5,
      y: 33.5
    },

    input: {
      keys: new Set(),
      joyX: 0,
      joyY: 0,
      actionHeld: false
    }
  };
}

export function saveGame(state) {
  try {
    const serializable = {
      ...state,
      input: undefined
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(serializable));
  } catch (_) {}
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      beltDir: parsed.beltDir && typeof parsed.beltDir.dx === "number" ? parsed.beltDir : base.beltDir,
      buildDir: parsed.buildDir && typeof parsed.buildDir.dx === "number" ? parsed.buildDir : base.buildDir,
      hub: { ...base.hub, ...(parsed.hub || {}), storage: { ...base.hub.storage, ...(parsed.hub?.storage || {}) } },
      furnaceSite: { ...base.furnaceSite, ...(parsed.furnaceSite || {}) },
      launchPad: { ...base.launchPad, ...(parsed.launchPad || {}) },
      placedBuildings: Array.isArray(parsed.placedBuildings) ? parsed.placedBuildings : [],
      player: { ...base.player, ...(parsed.player || {}), mineProgress: 0 },
      remotePlayer: { ...base.remotePlayer, active: false },
      hoverTile: null,
      selectedBuildingId: null,
      movingBuildingId: null,
      input: base.input
    };
  } catch (_) {
    return null;
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}
