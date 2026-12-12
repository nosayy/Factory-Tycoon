import { ITEMS, LAUNCH_PHASES, STARTER_CONFIG } from "../Data/items.js";
import { PLANETS, getPlanetDeposits } from "../Data/planets.js";
import { RESEARCH_NODES } from "../Data/research.js";
import { createEnvironmentState } from "./environment.js";
import { createBiomeEventState } from "./biome-events.js";

export const MAP_SIZE = 80;
const LEGACY_MAP_SIZE = 34;
const WORLD_LAYOUT_VERSION = 4;
const migrateVersionTwoCoordinate = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return value;
  return Math.max(0, Math.min(33, Math.round((numeric - 24) * 33 / 31)));
};
const migrateVersionTwoPoint = (point, keys = ["x", "y"]) => {
  if (!point || typeof point !== "object") return point;
  const migrated = { ...point };
  for (const key of keys) if (Number.isFinite(Number(point[key]))) migrated[key] = migrateVersionTwoCoordinate(point[key]);
  return migrated;
};
const remapLegacyExploration = (values, oldSize, isVersionTwoLayout = false) => {
  const migrated = new Set();
  for (const value of Array.isArray(values) ? values : []) {
    const index = Math.floor(Number(value));
    if (!Number.isSafeInteger(index) || index < 0 || index >= oldSize * oldSize) continue;
    const oldX = index % oldSize;
    const oldY = Math.floor(index / oldSize);
    const x = isVersionTwoLayout ? migrateVersionTwoCoordinate(oldX) : oldX;
    const y = isVersionTwoLayout ? migrateVersionTwoCoordinate(oldY) : oldY;
    if (x < MAP_SIZE && y < MAP_SIZE) migrated.add(y * MAP_SIZE + x);
  }
  return [...migrated].slice(0, MAP_SIZE * MAP_SIZE);
};
export const BASE_TILE = 44;
export const SAVE_SLOT_COUNT = 5;
export const SAVE_KEY_A = "factory_tycoon_save_slotA_v3";
export const SAVE_KEY_B = "factory_tycoon_save_slotB_v3";
const getSlotKeys = (slot) => {
  const index = Math.max(1, Math.min(SAVE_SLOT_COUNT, Number(slot) || 1));
  if (index === 1) return [SAVE_KEY_A, SAVE_KEY_B];
  return [`factory_tycoon_slot_${index}_a_v1`, `factory_tycoon_slot_${index}_b_v1`];
};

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
  const mapSize = planetDef.mapSize || MAP_SIZE;

  const firstPhase = LAUNCH_PHASES[0];

  return {
    version: 3,
    worldLayoutVersion: WORLD_LAYOUT_VERSION,
    planetId: planetDef.id,
    planetName: planetDef.name,
    mapSize: mapSize,
    exploredTiles: [],
    planetCompleted: false,
    environment: createEnvironmentState(),
    biomeEvents: createBiomeEventState(),
    credits: STARTER_CONFIG.credits ?? 150,
    colony: { housing: 3, morale: 82, rations: 8, rationTimer: 0, upkeepTimer: 0, medicalTimer: 0, nextColonistId: 2, colonists: [{ id: "colonist-1", name: "Mira", profession: "botanist", morale: 82, sick: false, sicknessTimer: 0 }] },
    drones: { nextId: 1, units: [] },
    blueprints: [],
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
      unlocked: {},
      archaeologyData: 0,
      surveyedBiomes: [],
      biomeStoryClues: [],
      allBiomesSurveyRewardClaimed: false,
      expeditionsCompleted: {},
      expeditionsTotal: 0
    },

    playerPath: [],
    playerMoveTarget: null,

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
      mineProgress: 0,
      terrainExposure: { featureId: null, seconds: 0, warningLevel: 0 }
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
      carryCount: 0,
      carryMax: STARTER_CONFIG.carryMax || 12,
      upgrades: { backpackTier: 1, exosuitTier: 1 }
    },

    zones: planetDef.zones.map((z) => ({ ...z })),
    deposits: getPlanetDeposits(planetDef.id),
    ruins: (planetDef.ruins || []).map((r) => ({ ...r, discovered: false })),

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
      x: 14,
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
      smeltCursor: 0,
      smeltDuration: 1.6
    },

    // Samostatná obchodná výkupňa; expedície majú vlastné centrum na inom mieste.
    marketPost: {
      x: 14,
      y: 11,
      w: 2,
      h: 2
    },

    expeditionPad: {
      x: 16,
      y: 6,
      w: 2,
      h: 2,
      mission: { status: "idle", remaining: 0, completedRuns: 0, missionId: null, dispatchWeather: null, riskPenalty: 0, lastMissionId: null, lastRiskPenalty: 0 }
    },

    launchPad: {
      x: 9,
      y: 16,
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
    orders: { activeId: null, completed: 0, completedIds: [] },
    campaign: { chapterOneCompleted: false, chapterOneRewardClaimed: false, chapterTwoCompleted: false, chapterTwoRewardClaimed: false, chapterThreeCompleted: false, chapterThreeRewardClaimed: false, chapterFourCompleted: false, chapterFourRewardClaimed: false, chapterFiveCompleted: false, chapterFiveRewardClaimed: false, chapterSixCompleted: false, chapterSixRewardClaimed: false, chapterSevenCompleted: false, chapterSevenRewardClaimed: false },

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
  const finiteNumber = (value, fallback) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  };
  const safeWorldCoordinate = (value, fallback) =>
    Math.max(0.5, Math.min(MAP_SIZE - 0.5, finiteNumber(value, fallback)));
  const safeTier = (value, fallback) => Math.max(1, Math.floor(finiteNumber(value, fallback)));

  // World geometry is authored for the current 80x80 map; only unlock progress is restored.
  const mergedZones = base.zones.map((bz) => {
    const found = Array.isArray(raw.zones) ? raw.zones.find((rz) => rz && rz.id === bz.id) : null;
    return { ...bz, unlocked: found?.unlocked === true };
  });
  const oldMapSize = Math.max(1, Number(raw.mapSize) || LEGACY_MAP_SIZE);
  const requiresMapMigration = Number(raw.worldLayoutVersion) !== WORLD_LAYOUT_VERSION;
  const isVersionTwoLayout = Number(raw.worldLayoutVersion) === 2;
  const migratePoint = (point, keys = ["x", "y"]) => isVersionTwoLayout ? migrateVersionTwoPoint(point, keys) : point;
  const mergeFixedStructure = (baseValue, rawValue) => ({
    ...baseValue,
    ...(rawValue || {}),
    x: baseValue.x,
    y: baseValue.y,
    w: baseValue.w,
    h: baseValue.h
  });

  // Merge deposits by id and include newly added starter deposits in existing saves
  const rawDeposits = Array.isArray(raw.deposits) ? raw.deposits : [];
  // Keep depletion/production metadata from saves, but always use current authored coordinates.
  const mergedDeposits = base.deposits.map((bd) => {
    const saved = rawDeposits.find((deposit) => deposit?.id === bd.id);
    return saved ? { ...bd, ...saved, x: bd.x, y: bd.y } : { ...bd };
  });
  for (const saved of rawDeposits) {
    if (saved?.id && !mergedDeposits.some((deposit) => deposit.id === saved.id)) mergedDeposits.push(migratePoint(saved));
  }

  const merged = {
    ...base,
    ...raw,
    version: 3,
    environment: { ...createEnvironmentState(), ...(raw.environment || {}) },
    biomeEvents: (() => { const saved = raw.biomeEvents || {}; const valid = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"]; return { cooldown: Math.max(0, Math.min(90, Number.isFinite(Number(saved.cooldown)) ? Number(saved.cooldown) : 90)), activeBiome: valid.includes(saved.activeBiome) ? saved.activeBiome : null, activeRemaining: Math.max(0, Math.min(60, Number(saved.activeRemaining) || 0)), eventIndex: Math.max(0, Math.floor(Number(saved.eventIndex) || 0)) % 5, totalEvents: Math.max(0, Math.floor(Number(saved.totalEvents) || 0)) }; })(),
    drones: { ...base.drones, ...(raw.drones || {}), units: Array.isArray(raw.drones?.units) ? raw.drones.units.map((d, i) => ({ id: d.id || `drone-${i+1}`, name: (() => { const fallback = ["ISKRA", "BLIK"][i] || `DRON-${String(i+1).padStart(2, "0")}`; const saved = typeof d.name === "string" && d.name.trim() ? d.name.trim() : fallback; return /^Servisný dron \d+$/i.test(saved) ? fallback : saved; })(), targetBuildingId: typeof d.targetBuildingId === "string" ? d.targetBuildingId : null, mode: ["logistics", "supply", "colony_supply"].includes(d.mode) ? d.mode : "repair", sourceStorageId: typeof d.sourceStorageId === "string" ? d.sourceStorageId : null, itemId: typeof d.itemId === "string" ? d.itemId : null, battery: Math.max(0, Math.min(100, Number.isFinite(Number(d.battery)) ? Number(d.battery) : 100)), timer: Math.max(0, Number(d.timer) || 0) })) : [] },
    blueprints: Array.isArray(raw.blueprints) ? raw.blueprints.filter((b) => b && typeof b.id === "string" && Array.isArray(b.buildings)).slice(0, 12).map((blueprint) => requiresMapMigration ? { ...blueprint, buildings: blueprint.buildings.map((building) => migratePoint(building)) } : blueprint) : [],
    colony: { ...base.colony, ...(raw.colony || {}), colonists: Array.isArray(raw.colony?.colonists) ? raw.colony.colonists.map((c, i) => ({ id: c.id || `colonist-${i+1}`, name: c.name || `Kolonista ${i+1}`, profession: ["botanist","miner","engineer","technician","logistician","scout","medic","entertainer"].includes(c.profession) ? c.profession : "technician", sick: Boolean(c.sick), sicknessTimer: Math.max(0, Number(c.sicknessTimer) || 0), morale: Math.max(0, Math.min(100, Number.isFinite(Number(c.morale)) ? Number(c.morale) : 70) ), workBuildingId: typeof c.workBuildingId === "string" ? c.workBuildingId : null })) : base.colony.colonists },
    mapSize: base.mapSize,
    worldLayoutVersion: WORLD_LAYOUT_VERSION,
    exploredTiles: requiresMapMigration
      ? remapLegacyExploration(raw.exploredTiles, oldMapSize, isVersionTwoLayout)
      : (Array.isArray(raw.exploredTiles)
        ? [...new Set(raw.exploredTiles.map((value) => Math.floor(Number(value))).filter((value) => Number.isSafeInteger(value) && value >= 0 && value < base.mapSize * base.mapSize))].slice(0, base.mapSize * base.mapSize)
        : []),
    camera: {
      ...base.camera,
      ...migratePoint(raw.camera || {}),
      x: safeWorldCoordinate(migratePoint(raw.camera || {}).x, base.camera.x),
      y: safeWorldCoordinate(migratePoint(raw.camera || {}).y, base.camera.y)
    },
    playerPath: Array.isArray(raw.playerPath) ? raw.playerPath.map((point) => migratePoint(point)) : [],
    playerMoveTarget: raw.playerMoveTarget ? migratePoint(raw.playerMoveTarget) : null,
    cameraFocus: raw.cameraFocus ? migratePoint(raw.cameraFocus) : null,
    biomeDiscoveryReveal: raw.biomeDiscoveryReveal ? migratePoint(raw.biomeDiscoveryReveal) : null,
    upgrades: {
      ...base.upgrades,
      ...(raw.upgrades || {}),
      backpackTier: safeTier(raw.upgrades?.backpackTier, base.upgrades.backpackTier),
      exosuitTier: safeTier(raw.upgrades?.exosuitTier, base.upgrades.exosuitTier),
      logisticsTier: safeTier(raw.upgrades?.logisticsTier, base.upgrades.logisticsTier)
    },
    player: {
      ...base.player,
      ...migratePoint(raw.player || {}),
      x: safeWorldCoordinate(migratePoint(raw.player || {}).x, base.player.x),
      y: safeWorldCoordinate(migratePoint(raw.player || {}).y, base.player.y),
      speed: Math.max(0.1, Math.min(20, finiteNumber(raw.player?.speed, base.player.speed))),
      inventory: {
        ...base.player.inventory,
        ...((raw.player && raw.player.inventory) || {})
      },
      terrainExposure: { featureId: null, seconds: 0, warningLevel: 0 }
    },
    remotePlayer: {
      ...base.remotePlayer,
      ...migratePoint(raw.remotePlayer || {}, ["x", "y", "targetX", "targetY"]),
      inventory: { ...base.remotePlayer.inventory, ...((raw.remotePlayer && raw.remotePlayer.inventory) || {}) },
      upgrades: { ...base.remotePlayer.upgrades, ...((raw.remotePlayer && raw.remotePlayer.upgrades) || {}) }
    },
    hub: {
      ...mergeFixedStructure(base.hub, raw.hub),
      storage: {
        ...base.hub.storage,
        ...((raw.hub && raw.hub.storage) || {})
      }
    },
    furnaceSite: mergeFixedStructure(base.furnaceSite, raw.furnaceSite),
    expeditionPad: {
      ...mergeFixedStructure(base.expeditionPad, raw.expeditionPad),
      mission: { ...base.expeditionPad.mission, ...(raw.expeditionPad?.mission || {}) }
    },
    launchPad: mergeFixedStructure(base.launchPad, raw.launchPad),
    orders: {
      ...base.orders,
      ...(raw.orders || {}),
      completedIds: Array.isArray(raw.orders?.completedIds) ? [...new Set(raw.orders.completedIds)] : []
    },
    campaign: { ...base.campaign, ...(raw.campaign || {}) },
    zones: mergedZones,
    deposits: mergedDeposits,
    ruins: (base.ruins || []).map((br) => {
      const saved = Array.isArray(raw.ruins) ? raw.ruins.find((rr) => rr && rr.id === br.id) : null;
      const discovered = saved?.discovered === true;
      const choice = discovered && (saved.choice === "survey" || saved.choice === "recover")
        ? saved.choice
        : (discovered ? "recover" : null);
      return { ...br, discovered, choice };
    }),
    marketPost: mergeFixedStructure(base.marketPost, raw.marketPost),
    expeditionPad: {
      ...mergeFixedStructure(base.expeditionPad, raw.expeditionPad),
      mission: (() => {
        const saved = raw.expeditionPad?.mission && typeof raw.expeditionPad.mission === "object"
          ? raw.expeditionPad.mission
          : {};
        const status = ["idle", "active", "ready"].includes(saved.status) ? saved.status : "idle";
        const missionId = typeof saved.missionId === "string" ? saved.missionId : null;
        return {
          status: missionId && status !== "idle" ? status : "idle",
          remaining: Math.max(0, Number(saved.remaining) || 0),
          completedRuns: Math.max(0, Math.floor(Number(saved.completedRuns) || 0)),
          missionId: status === "idle" ? null : missionId,
          duration: Math.max(0, Number(saved.duration) || 0),
          scoutCount: Math.max(0, Math.min(2, Math.floor(Number(saved.scoutCount) || 0))),
          dispatchWeather: typeof saved.dispatchWeather === "string" ? saved.dispatchWeather : null,
          riskPenalty: Math.max(0, Math.min(0.9, Number(saved.riskPenalty) || 0)),
          lastMissionId: typeof saved.lastMissionId === "string" ? saved.lastMissionId : null,
          lastRiskPenalty: Math.max(0, Math.min(0.9, Number(saved.lastRiskPenalty) || 0))
        };
      })()
    },
    placedBuildings: Array.isArray(raw.placedBuildings) ? raw.placedBuildings.map((building) => migratePoint(building)) : [],
    research: {
      ...base.research,
      ...(raw.research || {}),
      unlocked: { ...((raw.research && raw.research.unlocked) || {}) },
      archaeologyData: Math.max(0, Number(raw.research?.archaeologyData) || 0),
      surveyedBiomes: Array.isArray(raw.research?.surveyedBiomes) ? [...new Set(raw.research.surveyedBiomes.filter((id) => ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"].includes(id)))] : [],
      biomeStoryClues: Array.isArray(raw.research?.biomeStoryClues) ? [...new Set(raw.research.biomeStoryClues.filter((id) => ["rust_archive", "rust_signal", "copper_relay", "copper_expedition", "silicon_lab", "silicon_survey", "carbon_pump", "carbon_expedition", "volcanic_vault", "volcanic_signal"].includes(id)))] : [],
      allBiomesSurveyRewardClaimed: Boolean(raw.research?.allBiomesSurveyRewardClaimed),
      expeditionsCompleted: raw.research?.expeditionsCompleted && typeof raw.research.expeditionsCompleted === "object" ? Object.fromEntries(Object.entries(raw.research.expeditionsCompleted).filter(([id, count]) => ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"].includes(id)).map(([id, count]) => [id, Math.max(0, Math.floor(Number(count) || 0))])) : {},
      expeditionsTotal: Math.max(0, Math.floor(Number(raw.research?.expeditionsTotal) || 0))
    },
    input: {
      joyX: 0,
      joyY: 0,
      keys: new Set(),
      actionHeld: false
    }
  };

  if (requiresMapMigration) {
    merged.statusMessage = "Svet AETHEL-4 dostal nové rozloženie. Tvoja základňa, stroje a objavené územia boli bezpečne prenesené do pôvodného štartovacieho sektora.";
  }

  // Staršie uloženia používali miesto dnešnej výkupne ako expedičnú plochu.
  // Zachovaj rozbehnutú misiu, ale premiestni expedičné centrum na samostatné miesto.
  if (!raw.marketPost && Number(raw.expeditionPad?.x) === 13 && Number(raw.expeditionPad?.y) === 12) {
    merged.expeditionPad.x = 16;
    merged.expeditionPad.y = 6;
  }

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
  // Older saves did not persist campaign flags. A completed first order is
  // the final objective of chapter one, so treat it as already rewarded.
  if (!raw.campaign && merged.research.unlocked.basic_automation && Number(merged.orders?.completed) > 0) {
    merged.campaign.chapterOneCompleted = true;
    merged.campaign.chapterOneRewardClaimed = true;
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

const SAVE_FORMAT = "factory-tycoon-save";
const SAVE_FORMAT_VERSION = 1;

function checksumSavePayload(payloadJson) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payloadJson.length; i += 1) {
    hash ^= payloadJson.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function validateSavePayload(payload) {
  return Boolean(
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    Number.isFinite(Number(payload.version)) &&
    payload.player &&
    typeof payload.player === "object" &&
    !Array.isArray(payload.player) &&
    payload.player.inventory &&
    typeof payload.player.inventory === "object" &&
    Array.isArray(payload.zones) &&
    Array.isArray(payload.placedBuildings) &&
    Number.isFinite(Number(payload.credits))
  );
}

function readSaveSlot(key) {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch (_) {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;

    if (parsed.format === SAVE_FORMAT) {
      if (
        parsed.formatVersion !== SAVE_FORMAT_VERSION ||
        !Number.isSafeInteger(parsed.sequence) ||
        parsed.sequence < 1 ||
        typeof parsed.checksum !== "string" ||
        !parsed.payload ||
        typeof parsed.payload !== "object" ||
        Array.isArray(parsed.payload)
      ) return null;

      const payloadJson = JSON.stringify(parsed.payload);
      if (checksumSavePayload(payloadJson) !== parsed.checksum) return null;
      if (!validateSavePayload(parsed.payload)) return null;

      return {
        key,
        sequence: parsed.sequence,
        payload: parsed.payload,
        legacy: false
      };
    }

    // Compatibility with existing v3 saves, which stored the payload directly.
    if (!validateSavePayload(parsed)) return null;
    return { key, sequence: 0, payload: parsed, legacy: true };
  } catch (_) {
    return null;
  }
}

function getSaveSlots(slot = 1) {
  const keys = getSlotKeys(slot);
  return keys.map(readSaveSlot).filter(Boolean).sort((a, b) => b.sequence - a.sequence);
}

export function getSaveSlotInfo(slot = 1) {
  const saved = getSaveSlots(slot)[0] || null;
  if (!saved) return { slot: Number(slot), occupied: false, credits: 0, buildings: 0 };
  const payload = saved.payload || {};
  return {
    slot: Number(slot),
    occupied: true,
    credits: Number(payload.credits) || 0,
    buildings: Array.isArray(payload.placedBuildings) ? payload.placedBuildings.length : 0,
    planetName: payload.planetName || "AETHEL-4",
    chapter: Number(payload.campaign?.chapter) || (payload.campaign?.chapterOneCompleted ? 1 : 0),
    sequence: saved.sequence || 0
  };
}

function buildSavePayload(state) {
  return {
    version: 3,
    worldLayoutVersion: state.worldLayoutVersion || WORLD_LAYOUT_VERSION,
    planetId: state.planetId,
    planetName: state.planetName,
    mapSize: state.mapSize,
    planetCompleted: state.planetCompleted,
    environment: { ...createEnvironmentState(), ...(state.environment || {}) },
    biomeEvents: { ...createBiomeEventState(), ...(state.biomeEvents || {}) },
    colony: state.colony,
    drones: state.drones,
    blueprints: state.blueprints,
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
    remotePlayer: {
      inventory: state.remotePlayer?.inventory || {},
      carryMax: state.remotePlayer?.carryMax || STARTER_CONFIG.carryMax || 12,
      upgrades: state.remotePlayer?.upgrades || { backpackTier: 1, exosuitTier: 1 }
    },
    zones: state.zones,
    exploredTiles: Array.isArray(state.exploredTiles) ? state.exploredTiles : [],
    deposits: state.deposits,
    ruins: state.ruins || [],
    hub: state.hub,
    furnaceSite: state.furnaceSite,
    expeditionPad: state.expeditionPad,
    marketPost: state.marketPost,
    launchPad: state.launchPad,
    placedBuildings: state.placedBuildings,
    orders: state.orders,
    campaign: state.campaign,
    research: state.research
  };
}

export function saveGame(state, slot = 1) {
  try {
    if (!state?.player || !state.player.inventory) return false;

    const payload = buildSavePayload(state);
    if (!validateSavePayload(payload)) return false;

    const payloadJson = JSON.stringify(payload);
    const keys = getSlotKeys(slot);
    const slots = getSaveSlots(slot);
    const newest = slots[0] || null;
    const sequence = (newest?.sequence || 0) + 1;

    // Always write to the other slot, preserving the newest valid save.
    let targetKey = keys[0];
    if (newest?.key === keys[0]) targetKey = keys[1];
    else if (newest?.key === keys[1]) targetKey = keys[0];
    else {
      try {
        targetKey = localStorage.getItem(keys[0]) && !localStorage.getItem(keys[1]) ? keys[1] : keys[0];
      } catch (_) {
        return false;
      }
    }

    const envelope = {
      format: SAVE_FORMAT,
      formatVersion: SAVE_FORMAT_VERSION,
      sequence,
      checksum: checksumSavePayload(payloadJson),
      payload
    };
    const encoded = JSON.stringify(envelope);

    localStorage.setItem(targetKey, encoded);

    // Read-after-write verification: do not report success for a truncated or corrupt write.
    const verified = readSaveSlot(targetKey);
    if (!verified || verified.sequence !== sequence) return false;
    return true;
  } catch (_) {
    return false;
  }
}

export function loadGame(slot = 1) {
  const keys = getSlotKeys(slot);
  const slots = getSaveSlots(slot);
  let invalidSlotFound = false;

  try {
    invalidSlotFound = keys.some((key) => {
      const raw = localStorage.getItem(key);
      return Boolean(raw) && !readSaveSlot(key);
    });
  } catch (_) {
    // A storage read failure is handled by returning the best valid slot, if any.
  }

  for (const slot of slots) {
    try {
      const restored = normalizeState(slot.payload);
      if (slot.legacy && !/nové rozloženie/.test(restored.statusMessage || "")) {
        restored.statusMessage = "Načítaná staršia pozícia — pri ďalšom ukladaní sa prevedie na nový bezpečný formát.";
      } else if (!slot.legacy && (invalidSlotFound || (slots.length > 1 && slots[0].key !== slot.key))) {
        restored.statusMessage = "Obnovená záložná pozícia po kontrole uložených dát.";
      }
      return restored;
    } catch (_) {
      // Try the other slot if this payload cannot be migrated.
    }
  }
  return null;
}

export function clearSave(slot = 1) {
  try {
    for (const key of getSlotKeys(slot)) localStorage.removeItem(key);
    if (Number(slot) === 1) {
      localStorage.removeItem(SAVE_KEY_A);
      localStorage.removeItem(SAVE_KEY_B);
      localStorage.removeItem("factory_tycoon_aethel4_v3");
    }
  } catch (_) {}
}
