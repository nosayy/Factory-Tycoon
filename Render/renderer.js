import { MAP_SIZE, getTileSize } from "../Core/state.js";
import { BUILDINGS } from "../Data/buildings.js";
import { SMELTER_RECIPES as SMELTER_RECIPES_FOR_RENDER, REFINERY_RECIPES as REFINERY_RECIPES_FOR_RENDER, ASSEMBLER_RECIPES as ASSEMBLER_RECIPES_FOR_RENDER } from "../Data/items.js";
import { ITEMS, LAUNCH_PHASES } from "../Data/items.js";
import { isTileUnlocked, isTileExplored, isPlayerPositionBlocked, getBuildingAt, canPlaceBuilding, getBuildingFootprint, getBiomeMiningMultiplier, isBuildingUnderLoad, getBuildingDurabilityMultiplier, EXPEDITION_MISSIONS } from "../Core/simulation.js";
import { getActiveLaunchRequirement, getResearchMultiplier, getBuildingOutputPort } from "../Core/logistics.js";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";
import { getDaylight } from "../Core/environment.js";
import { BIOME_FIELD_EVENTS, getBiomeFieldEventVisualProfile } from "../Core/biome-events.js";
import { getBiomeZoneSignalProfile } from "../Data/biome-discovery.js";
import { TEXTURE_ATLASES, getAtlasCellRect } from "./textureAtlases.js";

const BUILDING_SPRITE_INDEX = Object.freeze({
  hub: 0, miner: 1, smelter: 2, generator: 3, refinery: 4, assembler: 5,
  habitat_dome: 6, greenhouse: 7, storage: 8,
  recreation_hub: 9, clinic: 10, logistics_office: 11,
  nuclear_reactor: 12, splitter: 13, merger: 14
});

export function getBuildingSpriteBounds(tile, footprint = { w: 1, h: 1 }) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  const w = Math.max(1, Number.isFinite(Number(footprint?.w)) ? Number(footprint.w) : 1);
  const h = Math.max(1, Number.isFinite(Number(footprint?.h)) ? Number(footprint.h) : 1);
  const width = size * w * 0.96;
  const height = size * h * 0.96;
  return {
    x: (size * w - width) / 2,
    y: (size * h - height) / 2,
    width,
    height
  };
}

export function getBuildingSpriteIndex(type) {
  return Object.prototype.hasOwnProperty.call(BUILDING_SPRITE_INDEX, type)
    ? BUILDING_SPRITE_INDEX[type]
    : null;
}

export function getMinerConveyorLinkProfile(miner, placedBuildings = []) {
  if (!miner || miner.type !== "miner") return null;
  const port = getBuildingOutputPort(miner);
  const dir = miner.dir || { dx: 1, dy: 0 };
  const belt = placedBuildings.find((candidate) =>
    candidate.type === "belt" &&
    candidate.x === port.targetX && candidate.y === port.targetY &&
    (candidate.dir?.dx ?? 1) === dir.dx && (candidate.dir?.dy ?? 0) === dir.dy
  ) || null;
  return {
    connected: Boolean(belt),
    sourceX: port.sourceX,
    sourceY: port.sourceY,
    targetX: port.targetX,
    targetY: port.targetY,
    beltId: belt?.id || null,
    direction: { dx: dir.dx, dy: dir.dy }
  };
}

export function getBeltItemVisualPosition(belt, item, tileSize, placedBuildings = []) {
  if (!belt || belt.type !== "belt" || !item || typeof item !== "object") return null;
  const tile = Number(tileSize);
  if (!Number.isFinite(tile) || tile <= 0) return null;
  const x = Number(belt.x);
  const y = Number(belt.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const rawDx = Number(belt.dir?.dx);
  const rawDy = Number(belt.dir?.dy);
  const dx = Number.isFinite(rawDx) ? rawDx : 1;
  const dy = Number.isFinite(rawDy) ? rawDy : 0;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;
  const rawProgress = Number(item.progress);
  const progress = Number.isFinite(rawProgress) ? Math.max(0, Math.min(1, rawProgress)) : 0.5;
  const turn = getBeltTurnProfile(belt, placedBuildings);
  let localX;
  let localY;
  if (turn) {
    // Match the drawn elbow and enter from the side occupied by the source belt.
    const t = progress;
    const u = 1 - t;
    const side = -turn.entrySide;
    localX = 3 * u * u * t * 0.02 + 3 * u * t * t * 0.20 + t * t * t * 0.47;
    localY = side * (u * u * u * 0.5 + 3 * u * u * t * 0.20 + 3 * u * t * t * 0.02);
  } else {
    // The direction vector is already applied by the rotation below.
    // Applying dx/dy here as well reverses left- and vertical-facing belts twice.
    localX = progress - 0.5;
    localY = 0;
  }
  const angle = Math.atan2(dy, dx);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: (x + 0.5) * tile + (localX * cos - localY * sin) * tile,
    y: (y + 0.5) * tile + (localX * sin + localY * cos) * tile,
    progress
  };
}

export function getBeltFlowVisualProfile(belt, placedBuildings = []) {
  if (!belt || belt.type !== "belt") return null;
  const dir = belt.dir || { dx: 1, dy: 0 };
  const items = Array.isArray(belt.items) ? belt.items : (belt.itemOnBelt ? [{ id: belt.itemOnBelt, progress: belt.beltProgress || 0 }] : []);
  const validItems = items.filter((item) => item && typeof item.id === "string");
  const leadProgress = validItems.reduce((max, item) => Math.max(max, Math.max(0, Math.min(1, Number(item.progress) || 0))), 0);
  const nextX = Number(belt.x) + dir.dx;
  const nextY = Number(belt.y) + dir.dy;
  const next = placedBuildings.find((candidate) => candidate !== belt && candidate.x === nextX && candidate.y === nextY) || null;
  const nextIsBelt = next?.type === "belt";
  const connectedBelt = nextIsBelt; // Receiving belts may turn 90° when their input side meets this belt's output.
  const nextBeltFull = connectedBelt && Array.isArray(next.items) && next.items.length >= (BUILDINGS.belt.maxItems || 3);
  let status = "EMPTY";
  if (validItems.length) {
    if (nextBeltFull && leadProgress >= 0.82) status = "BLOCKED";
    else if (validItems.length >= 2) status = "QUEUE";
    else status = "MOVING";
  } else if (!next || (nextIsBelt && !connectedBelt)) {
    status = "NO_ROUTE";
  } else {
    status = "CONNECTED";
  }
  return {
    status,
    itemCount: validItems.length,
    leadProgress,
    nextType: next?.type || null,
    connected: Boolean(next) && (!nextIsBelt || connectedBelt),
    nextBeltFull: Boolean(nextBeltFull),
    color: status === "BLOCKED" ? "#fb7185" : status === "QUEUE" ? "#fbbf24" : status === "NO_ROUTE" ? "#f59e0b" : status === "MOVING" ? "#4ade80" : "#64748b"
  };
}

export function getBeltTurnProfile(belt, placedBuildings = []) {
  if (!belt || belt.type !== "belt") return null;
  const dir = belt.dir || { dx: 1, dy: 0 };
  const dx = Number(dir.dx) || 0;
  const dy = Number(dir.dy) || 0;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;
  const source = placedBuildings.find((candidate) => {
    if (candidate === belt || candidate.type !== "belt") return false;
    const sourceDir = candidate.dir || { dx: 1, dy: 0 };
    return candidate.x + sourceDir.dx === belt.x && candidate.y + sourceDir.dy === belt.y;
  });
  if (!source) return null;
  const side = { dx: -dy, dy: dx };
  const incomingX = belt.x - source.x;
  const incomingY = belt.y - source.y;
  const along = incomingX * dx + incomingY * dy;
  const across = incomingX * side.dx + incomingY * side.dy;
  if (along !== 0 || Math.abs(across) !== 1) return null;
  return { entrySide: Math.sign(across), outgoing: { dx, dy } };
}

export function getDroneDockPoint(building, fallback = { x: 10, y: 8, w: 2, h: 2 }) {
  const target = building && typeof building === "object" ? building : fallback;
  const x = Number.isFinite(Number(target?.x)) ? Number(target.x) : Number(fallback?.x) || 0;
  const y = Number.isFinite(Number(target?.y)) ? Number(target.y) : Number(fallback?.y) || 0;
  const w = Math.max(1, Number.isFinite(Number(target?.w)) ? Number(target.w) : (target === fallback ? Number(fallback?.w) || 1 : 1));
  const h = Math.max(1, Number.isFinite(Number(target?.h)) ? Number(target.h) : (target === fallback ? Number(fallback?.h) || 1 : 1));
  return { x: x + w / 2, y: y + h / 2 };
}

export function getDroneRoutePoints(state, drone) {
  const hub = getDroneDockPoint(state?.hub);
  const buildings = Array.isArray(state?.placedBuildings) ? state.placedBuildings : [];
  const findBuilding = (id, type = null) => buildings.find((building) => building.id === id && (!type || building.type === type)) || null;
  if (drone?.mode === "repair") {
    const target = findBuilding(drone.targetBuildingId);
    return { from: hub, to: getDroneDockPoint(target, hub), source: null, target };
  }
  if (drone?.mode === "logistics") {
    const source = findBuilding(drone.targetBuildingId, "storage");
    return { from: getDroneDockPoint(source, hub), to: hub, source, target: null };
  }
  const source = findBuilding(drone?.sourceStorageId, "storage");
  if (drone?.mode === "supply") {
    const target = findBuilding(drone.targetBuildingId);
    return { from: getDroneDockPoint(source, hub), to: getDroneDockPoint(target, hub), source, target };
  }
  if (drone?.mode === "colony_supply") {
    return { from: getDroneDockPoint(source, hub), to: hub, source, target: null };
  }
  return { from: hub, to: hub, source: null, target: null };
}

export function getDroneFlightProfile(from, to, progress, direction = "outbound") {
  const safeFrom = { x: Number.isFinite(Number(from?.x)) ? Number(from.x) : 0, y: Number.isFinite(Number(from?.y)) ? Number(from.y) : 0 };
  const safeTo = { x: Number.isFinite(Number(to?.x)) ? Number(to.x) : safeFrom.x, y: Number.isFinite(Number(to?.y)) ? Number(to.y) : safeFrom.y };
  const raw = Number.isFinite(Number(progress)) ? Math.max(0, Math.min(1, Number(progress))) : 0;
  const eased = raw * raw * (3 - 2 * raw);
  const dx = safeTo.x - safeFrom.x;
  const dy = safeTo.y - safeFrom.y;
  const distance = Math.hypot(dx, dy);
  const lift = Math.sin(raw * Math.PI);
  const altitude = lift * Math.min(0.42, 0.12 + distance * 0.035);
  const stage = raw <= 0.16 ? "takeoff" : raw >= 0.84 ? "landing" : "cruise";
  return {
    x: safeFrom.x + dx * eased,
    y: safeFrom.y + dy * eased,
    altitude,
    shadowOpacity: 0.28 - lift * 0.17,
    shadowScale: 1 + lift * 0.7,
    rotorSpeed: stage === "cruise" ? 22 : 17,
    bobScale: stage === "cruise" ? 1 : 0.45,
    heading: Math.atan2(dy, dx),
    progress: raw,
    docked: raw <= 0.025 || raw >= 0.975,
    stage,
    phase: direction === "returning" ? "returning" : "outbound"
  };
}

export function getDroneVisualProfile(mode) {
  if (mode === "repair") return { color: "#67e8f9", shell: "#075985", task: "repair", cargo: false };
  if (mode === "supply" || mode === "colony_supply") return { color: "#86efac", shell: "#166534", task: "supply", cargo: true };
  return { color: "#fbbf24", shell: "#854d0e", task: "logistics", cargo: true };
}

export function getDroneCargoVisualProfile(mode, itemId, phase = "outbound", battery = 100) {
  const hasCargo = mode !== "repair" && ["logistics", "supply", "colony_supply"].includes(mode) &&
    phase === "outbound" && Number(battery) >= 5 && Boolean(ITEMS[itemId]);
  const item = hasCargo ? ITEMS[itemId] : null;
  const name = String(item?.name || itemId || "");
  return {
    loaded: hasCargo,
    itemId: hasCargo ? itemId : null,
    label: hasCargo ? (name.length > 13 ? name.slice(0, 12) + "…" : name) : "",
    color: mode === "repair" ? "#67e8f9" : (hasCargo ? "#fbbf24" : "#64748b")
  };
}

export function getColonistActivityProfile(timeSeconds, index = 0) {
  const safeTime = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const phase = ((safeTime / 14 + Math.max(0, Number(index) || 0) * 0.29) % 1 + 1) % 1;
  const travelOut = 0.28;
  const workEnd = 0.76;
  if (phase < travelOut) return { phase: "outbound", progress: phase / travelOut, direction: 1, atWork: false };
  if (phase < workEnd) return { phase: "working", progress: 1, direction: 0, atWork: true };
  return { phase: "returning", progress: 1 - (phase - workEnd) / (1 - workEnd), direction: -1, atWork: false };
}

export function getBotWorkVisualProfile(profession, buildingType) {
  if (buildingType === "miner" || profession === "miner") return { task: "extract", color: "#fbbf24", tool: "drill" };
  if (buildingType === "smelter" || buildingType === "refinery") return { task: "process", color: "#fb923c", tool: "wrench" };
  if (buildingType === "assembler" || buildingType === "logistics_office") return { task: "assemble", color: "#c4b5fd", tool: "wrench" };
  if (buildingType === "greenhouse" || profession === "botanist") return { task: "tend", color: "#86efac", tool: "scanner" };
  if (buildingType === "clinic" || profession === "medic") return { task: "medical", color: "#fda4af", tool: "scanner" };
  return { task: "service", color: "#67e8f9", tool: "scanner" };
}

export function getRobotWorkAnimationProfile(workProfile, timeSeconds = 0) {
  if (!workProfile || typeof workProfile !== "object" || !workProfile.tool) {
    return { active: false, tool: null, rotation: 0, reach: 0, pulse: 0 };
  }
  const time = Number.isFinite(Number(timeSeconds)) ? Number(timeSeconds) : 0;
  const pulse = 0.5 + 0.5 * Math.sin(time * 18);
  const tool = workProfile.tool;
  const rotation = tool === "drill" ? Math.sin(time * 24) * 0.22
    : tool === "wrench" ? Math.sin(time * 8) * 0.34
    : tool === "scanner" ? Math.sin(time * 3.2) * 0.48
    : Math.sin(time * 5) * 0.12;
  const reach = tool === "drill" ? 0.48 + pulse * 0.08
    : tool === "wrench" ? 0.34 + pulse * 0.035
    : tool === "scanner" ? 0.32 + pulse * 0.025
    : 0.3;
  return { active: true, tool, rotation, reach, pulse };
}

export function getCharacterVisualUnit(tile, isBot = false) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  // Hráč zostáva o trochu vyšší; servisní roboti sú kompaktnejší.
  return size * 0.34 * (isBot ? 0.88 : 1);
}

export function getDroneVisualDimensions(tile) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  return {
    bodyWidth: size * 0.30,
    bodyHeight: size * 0.20,
    rotorRadius: size * 0.075
  };
}

export function getRobotVisualProfile(profession) {
  const profiles = {
    botanist: { accent: "#86efac", panel: "#14532d", tool: "scanner" },
    miner: { accent: "#fbbf24", panel: "#78350f", tool: "drill" },
    technician: { accent: "#67e8f9", panel: "#164e63", tool: "wrench" },
    engineer: { accent: "#c4b5fd", panel: "#4c1d95", tool: "welder" },
    logistician: { accent: "#f97316", panel: "#713f12", tool: "cargo" },
    scout: { accent: "#fb7185", panel: "#881337", tool: "survey_scanner" },
    medic: { accent: "#fda4af", panel: "#9f1239", tool: "medical" },
    entertainer: { accent: "#a78bfa", panel: "#5b21b6", tool: "signal" }
  };
  return profiles[profession] || { accent: "#cbd5e1", panel: "#334155", tool: "utility" };
}

const BIOME_TERRAIN_ATLAS_INDEX = Object.freeze({ strata: 0, dune: 1, crystal: 2, mire: 3, lava: 4 });

export function getBiomeTerrainAtlasIndex(motif) {
  return Object.prototype.hasOwnProperty.call(BIOME_TERRAIN_ATLAS_INDEX, motif)
    ? BIOME_TERRAIN_ATLAS_INDEX[motif]
    : BIOME_TERRAIN_ATLAS_INDEX.strata;
}

const terrainAtlasLayout = TEXTURE_ATLASES.terrain;
const terrainAtlasImage = typeof Image !== "undefined" ? new Image() : null;
let terrainAtlasBitmap = null;
if (terrainAtlasImage) {
  terrainAtlasImage.decoding = "async";
  terrainAtlasImage.onload = () => {
    if (typeof createImageBitmap !== "function") return;
    createImageBitmap(terrainAtlasImage).then((bitmap) => {
      terrainAtlasBitmap?.close?.();
      terrainAtlasBitmap = bitmap;
    }).catch(() => {});
  };
  terrainAtlasImage.src = new URL(terrainAtlasLayout.src, import.meta.url).href;
}

function drawBiomeTerrainAtlas(ctx, motif, px, py, tile, tx, ty) {
  const source = terrainAtlasBitmap || (terrainAtlasImage?.complete && terrainAtlasImage.naturalWidth ? terrainAtlasImage : null);
  const cell = getAtlasCellRect(terrainAtlasLayout, getBiomeTerrainAtlasIndex(motif));
  if (!source || !cell) return false;
  ctx.save();
  if (biomeTileNoise(tx, ty, 151) > 0.5) {
    ctx.translate(px + tile, py);
    ctx.scale(-1, 1);
    ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, 0, 0, tile, tile);
  } else {
    ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, px, py, tile, tile);
  }
  ctx.restore();
  return true;
}

const RESOURCE_ATLAS_INDEX = Object.freeze({
  iron_ore: 0, copper_ore: 1, silicon_ore: 2, oil: 3, coal: 4,
  titanium: 5, titanium_ore: 5, nickel_ore: 6, malachite: 7,
  prism_shard: 8, sulfur_crystal: 9, geothermal_core: 10,
  crystal: 11, uranium: 12, crystal_core: 13
});

export function getResourceAtlasIndex(itemId) {
  return Object.prototype.hasOwnProperty.call(RESOURCE_ATLAS_INDEX, itemId)
    ? RESOURCE_ATLAS_INDEX[itemId]
    : 14;
}

const resourceAtlasLayout = TEXTURE_ATLASES.resources;
const resourceAtlasImage = typeof Image !== "undefined" ? new Image() : null;
let resourceAtlasBitmap = null;
if (resourceAtlasImage) {
  resourceAtlasImage.decoding = "async";
  resourceAtlasImage.onload = () => {
    if (typeof createImageBitmap !== "function") return;
    createImageBitmap(resourceAtlasImage).then((bitmap) => {
      resourceAtlasBitmap?.close?.();
      resourceAtlasBitmap = bitmap;
    }).catch(() => {});
  };
  resourceAtlasImage.src = new URL(resourceAtlasLayout.src, import.meta.url).href;
}

function drawResourceAtlasSprite(ctx, itemId, cx, cy, radius, alpha = 1) {
  const source = resourceAtlasBitmap || (resourceAtlasImage?.complete && resourceAtlasImage.naturalWidth ? resourceAtlasImage : null);
  const cell = getAtlasCellRect(resourceAtlasLayout, getResourceAtlasIndex(itemId));
  if (!source || !cell) return false;
  const size = radius * 2.5;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, cx - size / 2, cy - size / 2, size, size);
  ctx.restore();
  return true;
}

const RUIN_ATLAS_INDEX = Object.freeze({
  rustlands: 0, copper_dunes: 1, silicon_highlands: 2, carbon_basin: 3, volcanic_rift: 4
});

export function getRuinAtlasIndex(biomeId) {
  return Object.prototype.hasOwnProperty.call(RUIN_ATLAS_INDEX, biomeId) ? RUIN_ATLAS_INDEX[biomeId] : 0;
}

const ruinAtlasLayout = TEXTURE_ATLASES.ruins;
const ruinAtlasImage = typeof Image !== "undefined" ? new Image() : null;
let ruinAtlasBitmap = null;
if (ruinAtlasImage) {
  ruinAtlasImage.decoding = "async";
  ruinAtlasImage.onload = () => {
    if (typeof createImageBitmap !== "function") return;
    createImageBitmap(ruinAtlasImage).then((bitmap) => {
      ruinAtlasBitmap?.close?.();
      ruinAtlasBitmap = bitmap;
    }).catch(() => {});
  };
  ruinAtlasImage.src = new URL(ruinAtlasLayout.src, import.meta.url).href;
}

function drawRuinAtlasSprite(ctx, ruin, cx, cy, size) {
  const source = ruinAtlasBitmap || (ruinAtlasImage?.complete && ruinAtlasImage.naturalWidth ? ruinAtlasImage : null);
  const cell = getAtlasCellRect(ruinAtlasLayout, getRuinAtlasIndex(ruin?.biome));
  if (!source || !cell) return false;
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, cx - size / 2, cy - size / 2, size, size);
  return true;
}

const BIOME_DECORATION_INDEX = Object.freeze({ strata: 0, dune: 1, crystal: 2, mire: 3, lava: 4 });
export function getBiomeDecorationAtlasIndex(motif) {
  return Object.prototype.hasOwnProperty.call(BIOME_DECORATION_INDEX, motif) ? BIOME_DECORATION_INDEX[motif] : 0;
}
const decorationAtlasLayout = TEXTURE_ATLASES.decorations;
const decorationAtlasImage = typeof Image !== "undefined" ? new Image() : null;
let decorationAtlasBitmap = null;
if (decorationAtlasImage) {
  decorationAtlasImage.decoding = "async";
  decorationAtlasImage.onload = () => {
    if (typeof createImageBitmap !== "function") return;
    createImageBitmap(decorationAtlasImage).then((bitmap) => {
      decorationAtlasBitmap?.close?.();
      decorationAtlasBitmap = bitmap;
    }).catch(() => {});
  };
  decorationAtlasImage.src = new URL(decorationAtlasLayout.src, import.meta.url).href;
}
function drawBiomeDecorationAtlas(ctx, motif, cx, cy, size, sway = 0, alpha = 1) {
  const source = decorationAtlasBitmap || (decorationAtlasImage?.complete && decorationAtlasImage.naturalWidth ? decorationAtlasImage : null);
  const cell = getAtlasCellRect(decorationAtlasLayout, getBiomeDecorationAtlasIndex(motif));
  if (!source || !cell) return false;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sway);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, -size / 2, -size, size, size);
  ctx.restore();
  return true;
}

const buildingAtlasLayout = TEXTURE_ATLASES.buildings;
const buildingAtlasImage = typeof Image !== "undefined" ? new Image() : null;
let buildingAtlasBitmap = null;
if (buildingAtlasImage) {
  buildingAtlasImage.decoding = "async";
  buildingAtlasImage.onload = () => {
    if (typeof createImageBitmap !== "function") return;
    createImageBitmap(buildingAtlasImage).then((bitmap) => {
      buildingAtlasBitmap?.close?.();
      buildingAtlasBitmap = bitmap;
    }).catch(() => {
      // Keep the decoded HTMLImageElement as a safe fallback on older devices.
    });
  };
  buildingAtlasImage.src = new URL(buildingAtlasLayout.src, import.meta.url).href;
}

function drawBuildingAtlasSprite(ctx, index, x, y, width, height) {
  const source = buildingAtlasBitmap ||
    (buildingAtlasImage?.complete && buildingAtlasImage.naturalWidth ? buildingAtlasImage : null);
  const cell = getAtlasCellRect(buildingAtlasLayout, index);
  if (!source || !cell) return false;
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, x, y, width, height);
  return true;
}


export function getBuildingRenderRotation(dir = { dx: 1, dy: 0 }) {
  const dx = Number(dir?.dx) || 0;
  const dy = Number(dir?.dy) || 0;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? Math.PI : 0;
  if (Math.abs(dy) > 0) return dy > 0 ? Math.PI / 2 : -Math.PI / 2;
  return 0;
}

export function getBuildingAtlasSpriteTransform(tile, footprint, baseFootprint, dir) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  const width = Math.max(1, Number(footprint?.w) || 1);
  const height = Math.max(1, Number(footprint?.h) || 1);
  return {
    angle: getBuildingRenderRotation(dir),
    centerX: width * size / 2,
    centerY: height * size / 2,
    width: Math.max(1, Number(baseFootprint?.w) || width) * size * 0.96,
    height: Math.max(1, Number(baseFootprint?.h) || height) * size * 0.96
  };
}

function drawProductionMachine(ctx, type, px, py, tile, color, selected, time, dir, footprint, status) {
  const angle = getBuildingRenderRotation(dir);
  if (!angle) {
    drawProductionMachineUnrotated(ctx, type, px, py, tile, color, selected, time, footprint, status);
    return;
  }
  const width = Math.max(1, Number(footprint?.w) || 1) * tile;
  const height = Math.max(1, Number(footprint?.h) || 1) * tile;
  ctx.save();
  ctx.translate(px + width / 2, py + height / 2);
  ctx.rotate(angle);
  ctx.translate(-(px + width / 2), -(py + height / 2));
  drawProductionMachineUnrotated(ctx, type, px, py, tile, color, selected, time, footprint, status);
  ctx.restore();
}

export const floatingActionButtons = [];

const avatarFacingCache = new WeakMap();

export function smoothAvatarFacingAngle(currentAngle, targetAngle, deltaSeconds, turnSpeed = 12) {
  const delta = Math.atan2(
    Math.sin(targetAngle - currentAngle),
    Math.cos(targetAngle - currentAngle)
  );
  const elapsed = Math.max(0, Math.min(0.1, Number(deltaSeconds) || 0));
  const speed = Math.max(0, Number(turnSpeed) || 0);
  return currentAngle + delta * (1 - Math.exp(-speed * elapsed));
}

export function getSmoothedAvatarDirection(entity, dirX, dirY, nowSec) {
  let x = Number(dirX) || 0;
  let y = Number(dirY) || 0;
  const hasDirection = Math.hypot(x, y) >= 0.001;
  if (!hasDirection) {
    const cached = entity && typeof entity === "object" ? avatarFacingCache.get(entity) : null;
    // Idle characters keep the direction they last walked toward instead of
    // snapping east whenever their movement vector becomes zero.
    if (cached) {
      cached.time = nowSec;
      return { x: Math.cos(cached.angle), y: Math.sin(cached.angle) };
    }
    x = 1;
    y = 0;
  }
  const targetAngle = Math.atan2(y, x);
  if (!entity || typeof entity !== "object") return { x, y };
  const cached = avatarFacingCache.get(entity);
  if (!cached) {
    avatarFacingCache.set(entity, { angle: targetAngle, time: nowSec });
    return { x: Math.cos(targetAngle), y: Math.sin(targetAngle) };
  }
  cached.angle = smoothAvatarFacingAngle(cached.angle, targetAngle, nowSec - cached.time);
  cached.time = nowSec;
  return { x: Math.cos(cached.angle), y: Math.sin(cached.angle) };
}

/**
 * Quantizes a movement vector to one of eight stable character facings.
 * The character stays upright; left-facing poses are mirrored rather than rotated.
 */
export function getAvatarWalkMotion(phase, facing, unit, isBot = false) {
  const gait = Math.sin(Number(phase) || 0);
  const size = Math.max(0, Number(unit) || 0);
  const horizontal = Math.max(0, Math.min(1, Number(facing?.horizontalWeight) || 0));
  const vertical = Math.max(0, Math.min(1, Number(facing?.verticalWeight) || 0));
  return {
    strideX: gait * size * 0.42 * horizontal,
    strideY: gait * size * 0.2 * vertical,
    armSwingX: -gait * size * 0.24 * horizontal,
    armSwingY: gait * size * 0.12 * vertical,
    botArmSwingX: isBot ? -gait * size * 0.2 * horizontal : 0,
    botArmSwingY: isBot ? gait * size * 0.1 * vertical : 0
  };
}

export function getAvatarFacingPose(dirX = 1, dirY = 0) {
  let x = Number(dirX) || 0;
  let y = Number(dirY) || 0;
  const length = Math.hypot(x, y);
  if (length < 0.001) {
    x = 1;
    y = 0;
  } else {
    x /= length;
    y /= length;
  }

  const sector = Math.round(Math.atan2(y, x) / (Math.PI / 4));
  const angle = sector * (Math.PI / 4);
  const facingX = Math.cos(angle);
  const facingY = Math.sin(angle);
  const mirrorX = facingX < -0.2;
  const localFacingX = mirrorX ? -facingX : facingX;
  const backFacing = facingY < -0.35 && Math.abs(facingX) < 0.72;

  return {
    facingX,
    facingY,
    mirrorX,
    backFacing,
    frontAlpha: backFacing ? 0.12 : 1,
    visorAlpha: backFacing ? 0.08 : Math.max(0.42, Math.min(1, 0.72 + facingY * 0.18 + Math.abs(facingX) * 0.1)),
    faceX: localFacingX * 0.3,
    faceY: facingY * 0.14,
    horizontalWeight: Math.abs(facingX) < 1e-9 ? 0 : Math.abs(facingX),
    verticalWeight: Math.abs(facingY) < 1e-9 ? 0 : Math.abs(facingY)
  };
}


const colonistRouteCache = new WeakMap();
const colonistWalkabilityCache = new WeakMap();

function getColonistWalkabilityGrid(state, layoutSignature, mapSize) {
  const cached = colonistWalkabilityCache.get(state);
  if (cached?.key === layoutSignature) return cached.grid;
  const grid = new Uint8Array(mapSize * mapSize);
  for (let y = 0; y < mapSize; y++) {
    for (let x = 0; x < mapSize; x++) {
      if (isTileUnlocked(state, x, y) && !isPlayerPositionBlocked(state, x + .5, y + .5)) {
        grid[y * mapSize + x] = 1;
      }
    }
  }
  colonistWalkabilityCache.set(state, { key: layoutSignature, grid });
  return grid;
}

function getColonistVisualRoute(state, colonist, home, workplace, layoutSignature) {
  const mapSize = Math.max(1, Number(state.mapSize) || MAP_SIZE);
  const layoutKey = [
    home.x, home.y, home.w, home.h,
    workplace?.id || "home", workplace?.x || 0, workplace?.y || 0,
    workplace?.w || 1, workplace?.h || 1,
    layoutSignature
  ].join("/");
  const cached = colonistRouteCache.get(colonist);
  if (cached?.key === layoutKey) return cached.route;
  const walkable = getColonistWalkabilityGrid(state, layoutSignature, mapSize);

  const exitTiles = (rect) => {
    const x=Math.floor(rect.x), y=Math.floor(rect.y);
    const w=Math.max(1,Math.floor(rect.w||1)), h=Math.max(1,Math.floor(rect.h||1));
    const candidates=[];
    for(let dx=0;dx<w;dx++){candidates.push({x:x+dx,y:y-1});candidates.push({x:x+dx,y:y+h});}
    for(let dy=0;dy<h;dy++){candidates.push({x:x-1,y:y+dy});candidates.push({x:x+w,y:y+dy});}
    return candidates.filter(p=>p.x>=0&&p.y>=0&&p.x<mapSize&&p.y<mapSize&&
      walkable[p.y * mapSize + p.x] === 1);
  };
  const homePoint={x:home.x+home.w/2,y:home.y+home.h/2};
  const targetRect=workplace||home;
  const targetPoint={x:targetRect.x+(targetRect.w||1)/2,y:targetRect.y+(targetRect.h||1)/2};
  const starts=exitTiles(home).sort((a,b)=>Math.hypot(a.x+.5-homePoint.x,a.y+.5-homePoint.y)-Math.hypot(b.x+.5-homePoint.x,b.y+.5-homePoint.y));
  const goals=exitTiles(targetRect).sort((a,b)=>Math.hypot(a.x+.5-targetPoint.x,a.y+.5-targetPoint.y)-Math.hypot(b.x+.5-targetPoint.x,b.y+.5-targetPoint.y));
  if(!starts.length||!goals.length){
    const fallback=[homePoint,targetPoint];
    colonistRouteCache.set(colonist,{key:layoutKey,route:fallback});
    return fallback;
  }
  const start=starts[0], goal=goals[0];
  const startIndex=start.y*mapSize+start.x, goalIndex=goal.y*mapSize+goal.x;
  const parent=new Int32Array(mapSize*mapSize); parent.fill(-2); parent[startIndex]=-1;
  const queue=new Int32Array(mapSize*mapSize); let head=0,tail=0; queue[tail++]=startIndex;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  while(head<tail&&parent[goalIndex]===-2){
    const index=queue[head++],x=index%mapSize,y=Math.floor(index/mapSize);
    for(const [dx,dy] of dirs){
      const nx=x+dx,ny=y+dy;
      if(nx<0||ny<0||nx>=mapSize||ny>=mapSize)continue;
      const next=ny*mapSize+nx;
      if(parent[next]!==-2||walkable[next]!==1)continue;
      parent[next]=index;queue[tail++]=next;
    }
  }
  const route=[];
  if(parent[goalIndex]!==-2){
    let cursor=goalIndex;
    while(cursor!==-1){route.push({x:cursor%mapSize+.5,y:Math.floor(cursor/mapSize)+.5});cursor=parent[cursor];}
    route.reverse();
  } else {
    route.push({x:start.x+.5,y:start.y+.5},{x:goal.x+.5,y:goal.y+.5});
  }
  colonistRouteCache.set(colonist,{key:layoutKey,route});
  return route;
}

function sampleVisualRoute(route, progress) {
  if(!route?.length)return {x:0,y:0,dx:0,dy:0};
  if(route.length===1)return {x:route[0].x,y:route[0].y,dx:0,dy:0};
  const lengths=[];let total=0;
  for(let i=1;i<route.length;i++){const len=Math.hypot(route[i].x-route[i-1].x,route[i].y-route[i-1].y);lengths.push(len);total+=len;}
  let remaining=Math.max(0,Math.min(1,progress))*total;
  for(let i=0;i<lengths.length;i++){
    const a=route[i],b=route[i+1],len=lengths[i];
    if(remaining<=len||i===lengths.length-1){
      const t=len?Math.max(0,Math.min(1,remaining/len)):0;
      return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,dx:b.x-a.x,dy:b.y-a.y};
    }
    remaining-=len;
  }
  const last=route[route.length-1],prev=route[route.length-2];
  return {x:last.x,y:last.y,dx:last.x-prev.x,dy:last.y-prev.y};
}

const RUIN_BIOME_COLORS = {
  rustlands: ["rgba(155, 104, 64, 0.18)", "#d7a36c"],
  copper_dunes: ["rgba(226, 138, 69, 0.18)", "#f4b56b"],
  silicon_highlands: ["rgba(120, 216, 239, 0.18)", "#8be9f5"],
  carbon_basin: ["rgba(141, 161, 139, 0.18)", "#a3e6b5"],
  volcanic_rift: ["rgba(251, 120, 74, 0.18)", "#fb8b62"]
};

const SHORT_LABELS = {
  iron_ore: "FeRuda",
  copper_ore: "CuRuda",
  coal: "Uhlie",
  silicon_ore: "SiRuda",
  iron_ingot: "FeIng",
  copper_ingot: "CuIng",
  silicon_wafer: "SiBlok",
  wire_coil: "Drôt",
  iron_plate: "Plát",
  power_coil: "Cievka"
};

function drawDirArrow(ctx, cx, cy, dir, size, color = "#ffffff") {
  const d = dir || { dx: 1, dy: 0 };
  const angle = Math.atan2(d.dy, d.dx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.65, -size * 0.55);
  ctx.lineTo(-size * 0.65, size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function getProductionMachineAccent(type) {
  const accents = {
    miner: "#7dd3fc",
    generator: "#86efac",
    smelter: "#fb923c",
    refinery: "#fbbf24",
    assembler: "#d8b4fe",
    nuclear_reactor: "#4ade80"
  };
  return accents[type] || "#94a3b8";
}

export function getConveyorVisualProfile() {
  return {
    bed: "#182635",
    frame: "#263746",
    lane: "#101c27",
    rail: "#718596",
    roller: "#425565",
    motion: "#9fb4c4",
    accent: "#d6a64b"
  };
}

export function getBeltMachineConnectionProfile(belt, placedBuildings = []) {
  if (!belt || belt.type !== "belt") return { input: false, output: false };
  const dir = belt.dir || { dx: 1, dy: 0 };
  if (Math.abs(Number(dir.dx) || 0) + Math.abs(Number(dir.dy) || 0) !== 1) {
    return { input: false, output: false };
  }
  const outputTypes = new Set(["miner", "smelter", "refinery", "assembler"]);
  const inputTypes = new Set(["smelter", "refinery", "assembler"]);
  const input = placedBuildings.some((candidate) => {
    if (!outputTypes.has(candidate?.type)) return false;
    const port = getBuildingOutputPort(candidate);
    return port.targetX === belt.x && port.targetY === belt.y;
  });
  const targetX = belt.x + dir.dx;
  const targetY = belt.y + dir.dy;
  const output = placedBuildings.some((candidate) => {
    if (!inputTypes.has(candidate?.type)) return false;
    const def = BUILDINGS[candidate.type] || {};
    const vertical = candidate.dir?.dx === 0 && candidate.dir?.dy !== 0;
    const width = Math.max(1, Number(candidate.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
    const height = Math.max(1, Number(candidate.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
    return targetX >= candidate.x && targetX < candidate.x + width &&
      targetY >= candidate.y && targetY < candidate.y + height;
  });
  return { input, output };
}

export function getMachineDetailProfile(type) {
  const profiles = {
    miner: { panel: "#263746", trim: "#7dd3fc", warning: "#fbbf24" },
    generator: { panel: "#243b31", trim: "#86efac", warning: "#facc15" },
    smelter: { panel: "#472b22", trim: "#fb923c", warning: "#f97316" },
    refinery: { panel: "#49391f", trim: "#fbbf24", warning: "#f59e0b" },
    assembler: { panel: "#352d50", trim: "#d8b4fe", warning: "#c084fc" },
    nuclear_reactor: { panel: "#1d3b32", trim: "#4ade80", warning: "#bef264" }
  };
  return profiles[type] || { panel: "#263445", trim: "#94a3b8", warning: "#fbbf24" };
}


export function getStormLightningProfile(elapsed = 0) {
  const safeElapsed = Number.isFinite(Number(elapsed)) ? Math.max(0, Number(elapsed)) : 0;
  const period = 11.7;
  const cycleIndex = Math.floor(safeElapsed / period);
  const phase = safeElapsed - cycleIndex * period;
  let flash = 0;
  if (phase >= 2.2 && phase <= 2.42) {
    flash = 1 - Math.abs(phase - 2.31) / 0.11;
  } else if (phase >= 2.58 && phase <= 2.66) {
    flash = 0.32 * (1 - Math.abs(phase - 2.62) / 0.04);
  }
  const seed = Math.sin((cycleIndex + 1) * 127.1) * 43758.5453;
  const strikeX = 0.24 + (seed - Math.floor(seed)) * 0.52;
  return { flash: Math.max(0, Math.min(1, flash)), strikeX, cycleIndex };
}

export function getLogisticsConnectionVisuals(state, building) {
  if (!building || !["storage", "splitter", "merger"].includes(building.type)) return [];
  const placed = state?.placedBuildings || [];
  const dir = building.dir || { dx: 1, dy: 0 };
  const right = { dx: -dir.dy, dy: dir.dx };
  const buildingDef = BUILDINGS[building.type] || {};
  const verticalBuilding = dir.dx === 0 && dir.dy !== 0;
  const footprintW = Math.max(1, Number(building.w) || (verticalBuilding ? Number(buildingDef.footprintH) : Number(buildingDef.footprintW)) || 1);
  const footprintH = Math.max(1, Number(building.h) || (verticalBuilding ? Number(buildingDef.footprintW) : Number(buildingDef.footprintH)) || 1);
  const footprintContains = (candidate, x, y) => {
    const def = BUILDINGS[candidate.type] || {};
    const vertical = candidate.dir?.dx === 0 && candidate.dir?.dy !== 0;
    const w = Math.max(1, Number(candidate.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
    const h = Math.max(1, Number(candidate.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
    return x >= candidate.x && x < candidate.x + w && y >= candidate.y && y < candidate.y + h;
  };
  const hasInputBelt = (x, y) => placed.some((candidate) => {
    if (candidate.type !== "belt" || candidate.x !== x || candidate.y !== y) return false;
    const beltDir = candidate.dir || { dx: 1, dy: 0 };
    const targetX = candidate.x + beltDir.dx;
    const targetY = candidate.y + beltDir.dy;
    return targetX >= building.x && targetX < building.x + footprintW &&
      targetY >= building.y && targetY < building.y + footprintH;
  });
  const hasOutputTarget = (x, y, outputDir) => placed.some((candidate) => {
    if (candidate === building || !footprintContains(candidate, x, y)) return false;
    if (candidate.type !== "belt") return true;
    const beltDir = candidate.dir || { dx: 1, dy: 0 };
    return beltDir.dx === outputDir.dx && beltDir.dy === outputDir.dy;
  });
  const ports = [];
  if (building.type === "splitter") {
    const input = { x: building.x - dir.dx, y: building.y - dir.dy };
    ports.push({ role: "INPUT", x: input.x, y: input.y, connected: hasInputBelt(input.x, input.y), direction: { dx: dir.dx, dy: dir.dy } });
    for (const [label, offset] of [["OUT", dir], ["SIDE", right]]) {
      const x = building.x + offset.dx;
      const y = building.y + offset.dy;
      ports.push({ role: label, x, y, connected: hasOutputTarget(x, y, offset), direction: offset });
    }
  } else if (building.type === "merger") {
    const inputOffsets = [
      { dx: -dir.dx, dy: -dir.dy },
      { dx: dir.dy, dy: -dir.dx },
      { dx: -dir.dy, dy: dir.dx }
    ];
    for (const offset of inputOffsets) {
      const x = building.x + offset.dx;
      const y = building.y + offset.dy;
      ports.push({ role: "INPUT", x, y, connected: hasInputBelt(x, y), direction: { dx: -offset.dx, dy: -offset.dy } });
    }
    const x = building.x + dir.dx;
    const y = building.y + dir.dy;
    ports.push({ role: "OUT", x, y, connected: hasOutputTarget(x, y, dir), direction: { dx: dir.dx, dy: dir.dy } });
  } else {
    const port = getBuildingOutputPort(building);
    ports.push({ role: "OUT", x: port.targetX, y: port.targetY, connected: hasOutputTarget(port.targetX, port.targetY, dir), direction: { dx: dir.dx, dy: dir.dy } });
    for (let x = building.x; x < building.x + footprintW; x++) {
      for (const y of [building.y - 1, building.y + footprintH]) {
        if (hasInputBelt(x, y)) ports.push({ role: "INPUT", x, y, connected: true, direction: { dx: 0, dy: y < building.y ? 1 : -1 } });
      }
    }
    for (let y = building.y; y < building.y + footprintH; y++) {
      for (const x of [building.x - 1, building.x + footprintW]) {
        if (hasInputBelt(x, y)) ports.push({ role: "INPUT", x, y, connected: true, direction: { dx: x < building.x ? 1 : -1, dy: 0 } });
      }
    }
  }
  return ports.map((port) => ({ ...port, color: port.connected ? "#4ade80" : port.role === "INPUT" ? "#64748b" : "#fbbf24" }));
}

export function getLogisticsTransferVisualProfile(state, building, timeSeconds = 0) {
  if (!building || !["splitter", "merger"].includes(building.type) || typeof building.bufferItem !== "string") return null;
  const ports = getLogisticsConnectionVisuals(state, building);
  const buildings = state?.placedBuildings || [];
  const getTarget = (port) => buildings.find((candidate) => {
    const def = BUILDINGS[candidate.type] || {};
    const vertical = candidate.dir?.dx === 0 && candidate.dir?.dy !== 0;
    const w = Math.max(1, Number(candidate.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
    const h = Math.max(1, Number(candidate.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
    return candidate !== building && port.x >= candidate.x && port.x < candidate.x + w && port.y >= candidate.y && port.y < candidate.y + h;
  });
  const canAccept = (target) => {
    if (!target || target.enabled === false) return false;
    if (target.type === "belt") {
      const items = target.items || [];
      const last = items[items.length - 1];
      return items.length < (BUILDINGS.belt?.maxItems || 3) && (!last || Number(last.progress) > 0.34);
    }
    if (target.type === "storage") {
      const total = Object.values(target.storage || {}).reduce((sum, qty) => sum + Math.max(0, Number(qty) || 0), 0);
      return total < (BUILDINGS.storage?.bufferMax || 100);
    }
    if (target.type === "splitter" || target.type === "merger") return !target.bufferItem;
    return Boolean(target);
  };
  let candidates = [];
  if (building.type === "merger") {
    candidates = [ports.find((port) => port.role === "OUT")].filter(Boolean);
  } else {
    const preferred = building.splitFilter
      ? (building.bufferItem === building.splitFilter ? "SIDE" : "OUT")
      : (building.splitToggle ? "SIDE" : "OUT");
    const first = ports.find((port) => port.role === preferred);
    const second = ports.find((port) => port.role === (preferred === "OUT" ? "SIDE" : "OUT"));
    candidates = building.splitFilter ? [first].filter(Boolean) : [first, second].filter(Boolean);
  }
  let selected = null;
  for (const port of candidates) {
    if (!port.connected) continue;
    if (canAccept(getTarget(port))) {
      selected = port;
      break;
    }
  }
  if (!selected) {
    const preferred = candidates[0];
    return { itemId: building.bufferItem, ready: false, blocked: true, targetX: preferred?.x ?? null, targetY: preferred?.y ?? null, progress: 0 };
  }
  const phase = Number.isFinite(timeSeconds) ? ((timeSeconds % 0.72) + 0.72) % 0.72 / 0.72 : 0;
  return { itemId: building.bufferItem, ready: true, blocked: false, targetX: selected.x, targetY: selected.y, progress: phase };
}

export function getLogisticsNodeVisualProfile(state, building) {
  if (!building || !["storage", "splitter", "merger"].includes(building.type)) return null;
  const buildings = state?.placedBuildings || [];
  const findOutputTarget = (x, y, dir) => buildings.find((candidate) =>
    candidate.x === x && candidate.y === y &&
    (candidate.type !== "belt" ||
      ((candidate.dir?.dx ?? 1) === dir.dx && (candidate.dir?.dy ?? 0) === dir.dy))
  ) || null;
  if (building.enabled === false) {
    return { type: building.type, status: "DISABLED", label: "VYPNUTÉ", color: "#94a3b8", item: null, connected: false, fill: 0 };
  }
  if (building.type === "storage") {
    const total = Object.values(building.storage || {}).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
    const capacity = Math.max(1, Number(BUILDINGS.storage?.bufferMax) || 100);
    const port = getBuildingOutputPort(building);
    const dir = building.dir || { dx: 1, dy: 0 };
    const connected = Boolean(findOutputTarget(port.targetX, port.targetY, dir));
    const status = total >= capacity ? "FULL" : total > 0 ? (connected ? "READY" : "NO_ROUTE") : "EMPTY";
    return { type: building.type, status, label: status === "FULL" ? "PLNÝ" : status === "READY" ? "ZÁSOBY" : status === "NO_ROUTE" ? "BEZ ODBERU" : "PRÁZDNY", color: status === "FULL" ? "#fbbf24" : status === "READY" ? "#4ade80" : status === "NO_ROUTE" ? "#fb923c" : "#94a3b8", item: null, connected, fill: Math.min(1, total / capacity), total, capacity };
  }
  const item = typeof building.bufferItem === "string" ? building.bufferItem : null;
  const dir = building.dir || { dx: 1, dy: 0 };
  const outputs = building.type === "splitter"
    ? [{ dx: dir.dx, dy: dir.dy }, { dx: -dir.dy, dy: dir.dx }]
    : [{ dx: dir.dx, dy: dir.dy }];
  const connectedCount = outputs.filter((offset) => findOutputTarget(building.x + offset.dx, building.y + offset.dy, offset)).length;
  const status = item ? (connectedCount ? "LOADED" : "BLOCKED") : "EMPTY";
  return {
    type: building.type,
    status,
    label: status === "LOADED" ? "PRENOSÍ" : status === "BLOCKED" ? "BLOK" : "ČAKÁ",
    color: status === "LOADED" ? "#4ade80" : status === "BLOCKED" ? "#fb7185" : "#94a3b8",
    item,
    connected: connectedCount > 0,
    connectedCount,
    fill: item ? 1 : 0
  };
}

export function getMachineFlowVisualProfile(state, building) {
  if (!building || !["smelter", "refinery", "assembler"].includes(building.type)) return null;
  const sum = (record) => Object.values(record || {}).reduce((total, value) => total + Math.max(0, Number(value) || 0), 0);
  const inputCount = sum(building.inputs);
  const outputCount = sum(building.outputs);
  const outputCapacity = Math.max(1, Number(BUILDINGS[building.type]?.bufferMax) || 20);
  const port = getBuildingOutputPort(building);
  const direction = building.dir || { dx: 1, dy: 0 };
  const outputBelt = (state?.placedBuildings || []).find((candidate) =>
    candidate.type === "belt" &&
    candidate.x === port.targetX && candidate.y === port.targetY &&
    (candidate.dir?.dx ?? 1) === direction.dx &&
    (candidate.dir?.dy ?? 0) === direction.dy
  ) || null;
  const outputRatio = Math.max(0, Math.min(1, outputCount / outputCapacity));
  return {
    inputCount,
    outputCount,
    outputCapacity,
    outputRatio,
    outputConnected: Boolean(outputBelt),
    outputBeltId: outputBelt?.id || null,
    outputPort: { x: port.targetX, y: port.targetY },
    inputState: inputCount > 0 ? "LOADED" : "EMPTY",
    outputState: outputCount >= outputCapacity ? "FULL" : outputCount > 0 ? "READY" : "EMPTY"
  };
}

export function getMachineInputTransferVisualProfiles(state, building) {
  if (!building || !["smelter", "refinery", "assembler"].includes(building.type)) return [];
  let accepted = [];
  if (building.type === "smelter") accepted = Object.keys(SMELTER_RECIPES_FOR_RENDER);
  else if (building.type === "refinery") accepted = Object.keys(REFINERY_RECIPES_FOR_RENDER);
  else {
    const recipe = ASSEMBLER_RECIPES_FOR_RENDER[building.recipeId || "wire_coil"];
    accepted = Object.keys(recipe?.inputs || {});
  }
  if (!accepted.length) return [];
  const def = BUILDINGS[building.type] || {};
  const vertical = building.dir?.dx === 0 && building.dir?.dy !== 0;
  const w = Math.max(1, Number(building.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
  const h = Math.max(1, Number(building.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
  const x = Number(building.x) || 0;
  const y = Number(building.y) || 0;
  return (state?.placedBuildings || []).filter((belt) => belt.type === "belt").flatMap((belt) => {
    const dir = belt.dir || { dx: 1, dy: 0 };
    const targetX = belt.x + dir.dx;
    const targetY = belt.y + dir.dy;
    if (targetX < x || targetX >= x + w || targetY < y || targetY >= y + h) return [];
    const items = Array.isArray(belt.items) ? belt.items : (belt.itemOnBelt ? [{ id: belt.itemOnBelt, progress: belt.beltProgress || 0 }] : []);
    const item = items.filter((entry) => accepted.includes(entry.id)).sort((a, b) => (Number(b.progress) || 0) - (Number(a.progress) || 0))[0];
    if (!item) return [];
    return [{
      beltId: belt.id || null, itemId: item.id, targetX, targetY,
      beltX: belt.x, beltY: belt.y,
      progress: Math.max(0, Math.min(1, Number(item.progress) || 0)),
      color: ITEMS[item.id]?.color || "#facc15"
    }];
  });
}

export function getMachineOutputTransferVisualProfile(state, building, timeSeconds = 0) {
  if (!building || !["smelter", "refinery", "assembler"].includes(building.type)) return null;
  const outputEntry = Object.entries(building.outputs || {})
    .find(([, quantity]) => Number.isFinite(Number(quantity)) && Number(quantity) > 0);
  if (!outputEntry) return { status: "EMPTY", itemId: null, ready: false, blocked: false, connected: false };
  const [itemId] = outputEntry;
  const port = getBuildingOutputPort(building);
  const direction = building.dir || { dx: 1, dy: 0 };
  const belt = (state?.placedBuildings || []).find((candidate) =>
    candidate.type === "belt" && candidate.x === port.targetX && candidate.y === port.targetY &&
    (candidate.dir?.dx ?? 1) === direction.dx && (candidate.dir?.dy ?? 0) === direction.dy
  );
  if (!belt) {
    return { status: "NO_ROUTE", itemId, ready: false, blocked: false, connected: false, ...port };
  }
  const items = Array.isArray(belt.items) ? belt.items : [];
  const last = items[items.length - 1];
  const capacity = Math.max(1, Number(BUILDINGS.belt?.maxItems) || 3);
  const ready = items.length < capacity && (!last || Number(last.progress) > 0.34);
  const phase = Number.isFinite(timeSeconds) ? ((timeSeconds % 0.64) + 0.64) % 0.64 / 0.64 : 0;
  return {
    status: ready ? "READY" : "BLOCKED", itemId, ready, blocked: !ready, connected: true,
    progress: ready ? phase : 0, ...port, beltId: belt.id || null
  };
}

export function getMachineOperationalStatus(state, building) {
  if (!building || !["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"].includes(building.type)) {
    return { id: "idle", label: "POHOTOVOSŤ", color: "#94a3b8", active: false };
  }
  if (building.enabled === false) return { id: "disabled", label: "VYPNUTÉ", color: "#94a3b8", active: false };
  if (getBuildingDurabilityMultiplier(building) <= 0) return { id: "damaged", label: "PORUCHA", color: "#fb7185", active: false };
  const efficiency = Number.isFinite(Number(state?.powerEfficiency))
    ? Math.max(0, Math.min(1, Number(state.powerEfficiency)))
    : 1;
  if (isBuildingUnderLoad(building, state) && efficiency < 0.999) {
    return { id: "low_power", label: "MÁLO ENERGIE", color: "#fbbf24", active: false };
  }
  if (building.type === "miner") {
    if ((Number(building.bufferOut) || 0) >= (BUILDINGS.miner.bufferMax || 12)) {
      return { id: "blocked", label: "VÝSTUP PLNÝ", color: "#fbbf24", active: false };
    }
    const deposit = (state?.deposits || []).find((item) => item.x === building.x && item.y === building.y);
    return deposit
      ? { id: "working", label: "ŤAŽÍ", color: "#4ade80", active: true }
      : { id: "waiting_input", label: "CHÝBA LOŽISKO", color: "#fbbf24", active: false };
  }
  if (building.type === "generator") {
    const hasDemand = (state?.placedBuildings || []).some((other) =>
      other !== building && other.enabled !== false && isBuildingUnderLoad(other, state)
    );
    return hasDemand
      ? { id: "working", label: "VYRÁBA ENERGIU", color: "#4ade80", active: true }
      : { id: "standby", label: "POHOTOVOSŤ", color: "#94a3b8", active: false };
  }
  if (building.type === "nuclear_reactor") {
    const fueled = (Number(building.inputs?.uranium_cell) || 0) > 0 &&
      (Number(building.inputs?.crystal_capacitor) || 0) > 0;
    return fueled
      ? { id: "working", label: "REAKCIA AKTÍVNA", color: "#4ade80", active: true }
      : { id: "waiting_input", label: "CHÝBA PALIVO", color: "#fbbf24", active: false };
  }
  const outputs = building.outputs || {};
  const outputLimit = BUILDINGS[building.type]?.bufferMax || 20;
  let hasInputs = false;
  let outputBlocked = false;
  if (building.type === "smelter") {
    const availableRecipes = Object.entries(SMELTER_RECIPES_FOR_RENDER)
      .filter(([item]) => Number(building.inputs?.[item]) > 0);
    hasInputs = availableRecipes.length > 0;
    outputBlocked = hasInputs && availableRecipes.every(([, recipe]) => Number(outputs[recipe.output]) >= outputLimit);
  } else if (building.type === "refinery") {
    const availableRecipes = Object.entries(REFINERY_RECIPES_FOR_RENDER)
      .filter(([item]) => Number(building.inputs?.[item]) > 0);
    hasInputs = availableRecipes.length > 0;
    outputBlocked = hasInputs && availableRecipes.every(([, recipe]) => Number(outputs[recipe.output]) >= outputLimit);
  } else if (building.type === "assembler") {
    const recipe = ASSEMBLER_RECIPES_FOR_RENDER[building.recipeId || "wire_coil"];
    hasInputs = Boolean(recipe) && Object.entries(recipe.inputs).every(([item, amount]) => Number(building.inputs?.[item]) >= amount);
    outputBlocked = Boolean(recipe) && Number(outputs[recipe.output]) >= outputLimit;
  }
  if (outputBlocked) return { id: "blocked", label: "VÝSTUP PLNÝ", color: "#fbbf24", active: false };
  if (!hasInputs) return { id: "waiting_input", label: "ČAKÁ NA SUROVINY", color: "#fbbf24", active: false };
  return { id: "working", label: "VYRÁBA", color: "#4ade80", active: true };
}

export function getMachineAnimationProfile(type) {
  const profiles = {
    miner: { motion: "drill", color: "#7dd3fc", speed: 5.2 },
    generator: { motion: "rotor", color: "#86efac", speed: 7.4 },
    smelter: { motion: "heat", color: "#fb923c", speed: 3.8 },
    refinery: { motion: "flow", color: "#fbbf24", speed: 2.2 },
    assembler: { motion: "arm", color: "#d8b4fe", speed: 3.1 },
    nuclear_reactor: { motion: "containment", color: "#4ade80", speed: 1.8 }
  };
  return profiles[type] || { motion: "idle", color: "#94a3b8", speed: 1 };
}

export function getMinerExtractionVisualProfile(building, deposit, timeSeconds = 0) {
  if (!building || building.type !== "miner") return null;
  const cycleSec = Math.max(0.1, Number(BUILDINGS.miner?.cycleSec) || 1);
  const rawTimer = Number(building.timer);
  const progress = Number.isFinite(rawTimer) ? Math.max(0, Math.min(1, rawTimer / cycleSec)) : 0;
  const bufferMax = Math.max(1, Number(BUILDINGS.miner?.bufferMax) || 12);
  const rawBuffer = Number(building.bufferOut);
  const buffer = Number.isFinite(rawBuffer) ? Math.max(0, Math.min(bufferMax, rawBuffer)) : 0;
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const active = building.enabled !== false && Number(building.durability ?? 100) > 0 && buffer < bufferMax;
  const richness = Number.isFinite(Number(deposit?.richness)) ? Math.max(1, Math.min(3, Math.round(Number(deposit.richness)))) : 1;
  const footprintW = Math.max(1, Number.isFinite(Number(building.w)) ? Number(building.w) : Number(BUILDINGS.miner?.footprintW) || 2);
  const footprintH = Math.max(1, Number.isFinite(Number(building.h)) ? Number(building.h) : Number(BUILDINGS.miner?.footprintH) || 2);
  const x = Number.isFinite(Number(building.x)) ? Number(building.x) : 0;
  const y = Number.isFinite(Number(building.y)) ? Number(building.y) : 0;
  return {
    active,
    progress,
    bufferRatio: buffer / bufferMax,
    richness,
    footprintW,
    footprintH,
    centerX: x + footprintW / 2,
    centerY: y + footprintH / 2,
    rotation: active ? time * 8.5 : 0,
    contactPulse: active ? 0.5 + 0.5 * Math.sin(time * 9.5) : 0,
    item: typeof deposit?.item === "string" ? deposit.item : "iron_ore"
  };
}

function drawMachineInputTransferOverlay(ctx, tile, building, state) {
  const profiles = getMachineInputTransferVisualProfiles(state, building);
  if (!profiles.length) return;
  const def = BUILDINGS[building.type] || {};
  const vertical = building.dir?.dx === 0 && building.dir?.dy !== 0;
  const w = Math.max(1, Number(building.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
  const h = Math.max(1, Number(building.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
  const x = Number(building.x) || 0;
  const y = Number(building.y) || 0;
  ctx.save();
  for (const profile of profiles) {
    const sx = (profile.beltX + 0.5) * tile;
    const sy = (profile.beltY + 0.5) * tile;
    const tx = (profile.targetX + 0.5) * tile;
    const ty = (profile.targetY + 0.5) * tile;
    const edgeX = Math.max(x + 0.08, Math.min(x + w - 0.08, profile.targetX + 0.5));
    const edgeY = Math.max(y + 0.08, Math.min(y + h - 0.08, profile.targetY + 0.5));
    const ex = edgeX * tile;
    const ey = edgeY * tile;
    ctx.strokeStyle = profile.color;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = Math.max(2, tile * 0.05);
    ctx.setLineDash([tile * 0.07, tile * 0.05]);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.setLineDash([]);
    const t = Math.max(0.04, Math.min(0.96, profile.progress));
    const px = sx + (tx - sx) * t;
    const py = sy + (ty - sy) * t;
    ctx.globalAlpha = 1;
    ctx.fillStyle = profile.color;
    ctx.shadowColor = profile.color;
    ctx.shadowBlur = tile * 0.13;
    ctx.beginPath(); ctx.arc(px, py, Math.max(2.5, tile * 0.065), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = Math.max(1, tile * 0.016);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMachineOutputTransferOverlay(ctx, tile, building, state, time) {
  const profile = getMachineOutputTransferVisualProfile(state, building, time);
  if (!profile || profile.status === "EMPTY") return;
  const sourceX = ((profile.sourceX ?? building.x) + 0.5) * tile;
  const sourceY = ((profile.sourceY ?? building.y) + 0.5) * tile;
  const targetX = ((profile.targetX ?? building.x) + 0.5) * tile;
  const targetY = ((profile.targetY ?? building.y) + 0.5) * tile;
  const color = profile.ready ? (ITEMS[profile.itemId]?.color || "#4ade80") : profile.blocked ? "#fb7185" : "#fbbf24";
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = profile.ready ? 0.82 : 0.48;
  ctx.lineWidth = Math.max(2, tile * 0.055);
  ctx.setLineDash(profile.ready ? [tile * 0.08, tile * 0.055] : [tile * 0.035, tile * 0.06]);
  ctx.beginPath(); ctx.moveTo(sourceX, sourceY); ctx.lineTo(targetX, targetY); ctx.stroke();
  ctx.setLineDash([]);
  if (profile.ready) {
    const t = 0.12 + profile.progress * 0.76;
    const x = sourceX + (targetX - sourceX) * t;
    const y = sourceY + (targetY - sourceY) * t;
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = tile * 0.14;
    ctx.beginPath(); ctx.arc(x, y, Math.max(2.5, tile * 0.07), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = Math.max(1, tile * 0.018);
    ctx.stroke();
  } else {
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(targetX, targetY, Math.max(2.5, tile * 0.075), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawMachineFlowOverlay(ctx, tile, building, profile) {
  if (!profile) return;
  const x = building.x * tile;
  const y = building.y * tile;
  const width = Math.max(1, Number(building.w) || 2) * tile;
  const height = Math.max(1, Number(building.h) || 2) * tile;
  const barW = Math.min(width * 0.62, tile * 1.35);
  const barH = Math.max(2, tile * 0.045);
  const left = x + (width - barW) / 2;
  const baseY = y + height - tile * 0.12;
  const outputColor = profile.outputState === "FULL" ? "#fb7185" : profile.outputState === "READY" ? "#4ade80" : "#64748b";
  ctx.save();
  ctx.fillStyle = "rgba(2,8,18,.9)";
  ctx.beginPath();
  ctx.roundRect(left - tile * 0.045, baseY - tile * 0.18, barW + tile * 0.09, tile * 0.31, tile * 0.045);
  ctx.fill();
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(left, baseY - tile * 0.105, barW * Math.min(1, profile.inputCount / 12), barH);
  ctx.fillStyle = outputColor;
  ctx.fillRect(left, baseY - tile * 0.025, barW * profile.outputRatio, barH);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `700 ${Math.max(5, Math.floor(tile * 0.07))}px ui-monospace,monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = profile.outputState === "FULL" ? "VYSTUP PLNÝ" : profile.outputCount > 0 ? "VÝSTUP PRIPRAVENÝ" : profile.inputCount > 0 ? "VSTUP NALOŽENÝ" : "ČAKÁ NA SUROVINY";
  ctx.fillText(label, x + width / 2, baseY + tile * 0.105, width * 0.92);
  ctx.restore();
}

function drawLogisticsPortOverlay(ctx, tile, building, state) {
  const ports = getLogisticsConnectionVisuals(state, building);
  if (!ports.length) return;
  const centerX = (building.x + Math.max(1, Number(building.w) || Number(BUILDINGS[building.type]?.footprintW) || 1) / 2) * tile;
  const centerY = (building.y + Math.max(1, Number(building.h) || Number(BUILDINGS[building.type]?.footprintH) || 1) / 2) * tile;
  ctx.save();
  for (const port of ports) {
    const targetX = (port.x + 0.5) * tile;
    const targetY = (port.y + 0.5) * tile;
    const dx = targetX - centerX;
    const dy = targetY - centerY;
    const length = Math.hypot(dx, dy) || 1;
    const startX = centerX + dx / length * tile * 0.27;
    const startY = centerY + dy / length * tile * 0.27;
    ctx.strokeStyle = port.color;
    ctx.globalAlpha = port.connected ? 0.9 : 0.45;
    ctx.lineWidth = Math.max(1.5, tile * 0.035);
    ctx.setLineDash(port.connected ? [] : [tile * 0.045, tile * 0.04]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(targetX, targetY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = port.color;
    ctx.beginPath();
    ctx.arc(targetX, targetY, Math.max(2, tile * 0.055), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawLogisticsTransferPulse(ctx, tile, building, state, time, cx, cy) {
  const profile = getLogisticsTransferVisualProfile(state, building, time);
  if (!profile || !profile.ready) return;
  const endX = (profile.targetX + 0.5) * tile;
  const endY = (profile.targetY + 0.5) * tile;
  const t = 0.2 + profile.progress * 0.58;
  const x = cx + (endX - cx) * t;
  const y = cy + (endY - cy) * t;
  const color = ITEMS[profile.itemId]?.color || "#facc15";
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, tile * 0.07);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(endX, endY); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = tile * 0.16;
  ctx.beginPath(); ctx.arc(x, y, Math.max(2.5, tile * 0.075), 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1, tile * 0.018); ctx.stroke();
  ctx.restore();
}

function drawLogisticsNodeOverlay(ctx, tile, building, profile, cx, cy) {
  if (!profile) return;
  const width = Math.max(1, Number(building.w) || 1) * tile;
  const left = building.x * tile + width / 2 - tile * 0.3;
  const top = building.y * tile + Math.max(0.72, (Number(building.h) || 1) - 0.18) * tile;
  ctx.save();
  ctx.fillStyle = "rgba(2,8,18,.9)";
  ctx.beginPath();
  ctx.roundRect(left, top, tile * 0.6, tile * 0.19, tile * 0.035);
  ctx.fill();
  ctx.fillStyle = profile.color;
  ctx.fillRect(left + tile * 0.035, top + tile * 0.035, tile * 0.53 * profile.fill, tile * 0.035);
  ctx.fillStyle = "#f8fafc";
  ctx.font = `800 ${Math.max(5, Math.floor(tile * 0.065))}px system-ui,sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(profile.label, left + tile * 0.3, top + tile * 0.13);
  ctx.restore();
}

function drawMinerConveyorLink(ctx, tile, miner, placedBuildings, time) {
  const profile = getMinerConveyorLinkProfile(miner, placedBuildings);
  if (!profile) return;
  const color = profile.connected ? "#4ade80" : "#fbbf24";
  const sx = (profile.sourceX + 0.5) * tile;
  const sy = (profile.sourceY + 0.5) * tile;
  const tx = (profile.targetX + 0.5) * tile;
  const ty = (profile.targetY + 0.5) * tile;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(2,8,18,.9)";
  ctx.lineWidth = Math.max(3, tile * 0.105);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, tile * 0.045);
  ctx.setLineDash(profile.connected ? [tile * 0.09, tile * 0.055] : [tile * 0.035, tile * 0.09]);
  ctx.lineDashOffset = profile.connected ? -((time * tile * 0.3) % (tile * 0.145)) : 0;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(tx, ty, Math.max(2, tile * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = Math.max(1, tile * 0.018);
  ctx.stroke();
  ctx.restore();
}

function drawMinerExtractionOverlay(ctx, tile, building, deposit, time, status) {
  const profile = getMinerExtractionVisualProfile(building, deposit, time);
  if (!profile) return;
  const cx = profile.centerX * tile;
  const cy = profile.centerY * tile;
  const active = profile.active && Boolean(status?.active);
  ctx.save();
  ctx.globalAlpha = active ? 0.88 : 0.42;
  const contactX = cx + tile * 0.2;
  const contactY = cy + tile * 0.31;
  ctx.strokeStyle = active ? "#7dd3fc" : "#64748b";
  ctx.fillStyle = active ? "#bae6fd" : "#475569";
  ctx.lineWidth = Math.max(1.2, tile * 0.025);
  ctx.beginPath();
  ctx.moveTo(contactX, cy - tile * 0.03);
  ctx.lineTo(contactX, contactY);
  ctx.stroke();
  ctx.translate(contactX, contactY);
  ctx.rotate(profile.rotation);
  for (let blade = 0; blade < 3; blade++) {
    ctx.rotate(Math.PI * 2 / 3);
    ctx.beginPath();
    ctx.moveTo(0, -tile * 0.105);
    ctx.lineTo(tile * 0.035, -tile * 0.025);
    ctx.lineTo(0, tile * 0.025);
    ctx.lineTo(-tile * 0.035, -tile * 0.025);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = active ? 0.22 + profile.contactPulse * 0.5 : 0.16;
  ctx.strokeStyle = active ? "#67e8f9" : "#64748b";
  ctx.lineWidth = Math.max(1, tile * 0.018);
  ctx.beginPath();
  ctx.ellipse(contactX, contactY + tile * 0.045, tile * (0.08 + profile.contactPulse * 0.045), tile * 0.035, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (active) {
    for (let spark = 0; spark < 3; spark++) {
      const angle = time * 4 + spark * Math.PI * 2 / 3;
      const distance = tile * (0.045 + profile.contactPulse * 0.04);
      ctx.beginPath();
      ctx.arc(contactX + Math.cos(angle) * distance, contactY + Math.sin(angle) * distance, Math.max(1, tile * 0.012), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  const barX = cx - tile * 0.23;
  const barY = cy + tile * 0.39;
  const barW = tile * 0.46;
  ctx.fillStyle = "rgba(8,15,24,.88)";
  ctx.fillRect(barX, barY, barW, Math.max(2, tile * 0.045));
  ctx.fillStyle = active ? "#38bdf8" : "#64748b";
  ctx.fillRect(barX, barY, barW * profile.progress, Math.max(2, tile * 0.045));
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `700 ${Math.max(6, Math.floor(tile * 0.075))}px ui-monospace,monospace`;
  ctx.textAlign = "center";
  ctx.fillText(`OUT ${Math.round(profile.bufferRatio * 100)}%`, cx, barY + tile * 0.105);
  ctx.restore();
}

function drawMachineStatusIndicator(ctx, status, px, py, tile) {
  if (!status || status.id === "idle") return;
  const radius = Math.max(3, tile * 0.055);
  const x = px + tile * 0.78;
  const y = py + tile * 0.16;
  ctx.save();
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = "rgba(8, 15, 24, 0.88)";
  ctx.beginPath(); ctx.arc(x, y, radius * 1.65, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = status.color;
  ctx.lineWidth = Math.max(1.3, tile * 0.022);
  ctx.beginPath(); ctx.arc(x, y, radius * 1.25, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = status.color;
  ctx.beginPath(); ctx.arc(x, y, radius * (status.active ? 0.72 : 0.48), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSpriteMachineActivity(ctx, type, px, py, tile, time) {
  const profile = getMachineAnimationProfile(type);
  const cx = px + tile * 0.5;
  const cy = py + tile * 0.48;
  const phase = time * profile.speed + px * 0.013 + py * 0.009;
  const pulse = 0.5 + 0.5 * Math.sin(phase);
  ctx.save();
  ctx.globalAlpha = 0.62 + pulse * 0.32;
  ctx.strokeStyle = profile.color;
  ctx.fillStyle = profile.color;
  ctx.lineWidth = Math.max(1.2, tile * 0.018);
  if (profile.motion === "drill") {
    // Vrták: otáčajúca sa hlava, pulzujúci kontakt s ložiskom a vibrácie.
    ctx.save();
    ctx.translate(cx + tile * 0.19, cy + tile * 0.11);
    ctx.rotate(phase * 1.25);
    const radius = tile * 0.075;
    for (let blade = 0; blade < 4; blade++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, -radius * 0.62, radius * 0.22, radius * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, tile * 0.025, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    for (let ring = 0; ring < 2; ring++) {
      const radius = tile * (0.11 + ((time * 0.7 + ring * 0.5) % 1) * 0.1);
      ctx.globalAlpha = (1 - ((time * 0.7 + ring * 0.5) % 1)) * 0.35;
      ctx.beginPath(); ctx.arc(cx + tile * 0.19, cy + tile * 0.2, radius, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (profile.motion === "rotor") {
    // Generátor: rotor a pulzujúce elektrické kontakty.
    ctx.save();
    ctx.translate(cx + tile * 0.19, cy + tile * 0.11);
    ctx.rotate(phase * 1.8);
    const radius = tile * 0.075;
    for (let blade = 0; blade < 4; blade++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.ellipse(0, -radius * 0.62, radius * 0.22, radius * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, tile * 0.025, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 0.25 + pulse * 0.55;
    ctx.beginPath(); ctx.arc(cx + tile * 0.19, cy + tile * 0.11, tile * 0.13, phase, phase + Math.PI * 0.8); ctx.stroke();
  } else if (profile.motion === "heat") {
    // Tavná pec: živý plameň a stúpajúce iskry.
    const flicker = 0.5 + 0.5 * Math.sin(phase * 1.7);
    ctx.lineWidth = Math.max(1.4, tile * 0.028);
    ctx.beginPath();
    ctx.moveTo(cx + tile * 0.12, cy + tile * 0.18);
    ctx.quadraticCurveTo(cx + tile * (0.06 + flicker * 0.04), cy + tile * 0.02, cx + tile * 0.2, cy - tile * (0.025 + flicker * 0.035));
    ctx.quadraticCurveTo(cx + tile * 0.31, cy + tile * 0.08, cx + tile * 0.25, cy + tile * 0.18);
    ctx.stroke();
    for (let spark = 0; spark < 3; spark++) {
      const drift = (time * (0.34 + spark * 0.07) + spark * 0.31) % 1;
      const sx = cx + tile * (0.13 + spark * 0.07) + Math.sin(phase + spark) * tile * 0.025;
      const sy = cy + tile * 0.03 - drift * tile * 0.19;
      ctx.globalAlpha = (1 - drift) * 0.75;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(1, tile * 0.018), 0, Math.PI * 2); ctx.fill();
    }
  } else if (profile.motion === "flow") {
    // Rafinéria: kvapky alebo tlakové impulzy prechádzajú potrubím.
    const flow = (time * 0.42) % 1;
    for (let bead = 0; bead < 4; bead++) {
      const progress = (flow + bead / 4) % 1;
      const x = cx - tile * 0.2 + progress * tile * 0.4;
      ctx.globalAlpha = 0.25 + (1 - progress) * 0.65;
      ctx.beginPath(); ctx.arc(x, cy + tile * 0.13 + Math.sin(progress * Math.PI * 2) * tile * 0.018, tile * 0.022, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.35 + pulse * 0.45;
    ctx.beginPath(); ctx.arc(cx + tile * 0.2, cy + tile * 0.1, tile * (0.075 + pulse * 0.012), -Math.PI * 0.7, Math.PI * 0.7); ctx.stroke();
  } else if (profile.motion === "arm") {
    // Lis: rameno vykoná opakovaný lisovací zdvih a krátky návrat.
    const cycle = (time * 0.52) % 1;
    const press = cycle < 0.58 ? cycle / 0.58 : 1 - (cycle - 0.58) / 0.42;
    const angle = -0.5 + press * 0.78;
    ctx.save(); ctx.translate(cx + tile * 0.18, cy + tile * 0.05); ctx.rotate(angle);
    ctx.lineWidth = Math.max(2, tile * 0.04);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, tile * 0.16); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, tile * 0.17, tile * 0.03, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 0.25 + (1 - press) * 0.6;
    ctx.beginPath(); ctx.ellipse(cx + tile * 0.18, cy + tile * 0.24, tile * 0.12, tile * 0.035, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (profile.motion === "containment") {
    // Reaktor: stabilizačný prstenec a obiehajúca energetická kapsula.
    ctx.beginPath(); ctx.arc(cx + tile * 0.18, cy + tile * 0.1, tile * (0.07 + pulse * 0.018), 0, Math.PI * 2); ctx.stroke();
    const angle = phase * 0.7;
    ctx.beginPath(); ctx.arc(cx + tile * 0.18 + Math.cos(angle) * tile * 0.075, cy + tile * 0.1 + Math.sin(angle) * tile * 0.075, tile * 0.022, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.2 + pulse * 0.35;
    ctx.beginPath(); ctx.arc(cx + tile * 0.18, cy + tile * 0.1, tile * 0.14, angle - 0.8, angle + 0.8); ctx.stroke();
  }
  ctx.restore();
}
function drawProductionMachineUnrotated(ctx, type, px, py, tile, color, selected, time, footprint, status) {
  const spriteIndex = getBuildingSpriteIndex(type);
  const spriteBounds = getBuildingSpriteBounds(tile, footprint);
  if (spriteIndex !== null && spriteIndex > 0 && drawBuildingAtlasSprite(
    ctx, spriteIndex, px + spriteBounds.x, py + spriteBounds.y, spriteBounds.width, spriteBounds.height
  )) {
    // Atlas sprites already contain their own lamps and material highlights.
    // Keep only one operational marker so the machines do not look over-decorated.
    if (!status || status.active) drawSpriteMachineActivity(ctx, type, px, py, tile, time);
    drawMachineStatusIndicator(ctx, status, px, py, tile);
    ctx.save();
    if (selected) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(2, tile * 0.035);
      ctx.strokeRect(px + 2, py + 2, Math.max(1, (Number(footprint?.w) || 1) * tile - 4), Math.max(1, (Number(footprint?.h) || 1) * tile - 4));
    }
    ctx.restore();
    return;
  }
  const x = px + tile * 0.12;
  const y = py + tile * 0.12;
  const w = tile * 0.76;
  const h = tile * 0.76;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4 + px * 0.03 + py * 0.02);
  const accent = getProductionMachineAccent(type);
  if (!status || status.active) drawSpriteMachineActivity(ctx, type, px, py, tile, time);
  drawMachineStatusIndicator(ctx, status, px, py, tile);
  const detail = getMachineDetailProfile(type);
  ctx.save();
  // Základňa a spodný tieň dávajú strojom hĺbku bez samostatných sprite assetov.
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(x + tile * 0.04, y + h - tile * 0.02, w, tile * 0.09);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
  ctx.fillStyle = color;
  ctx.fillRect(x + tile * 0.035, y + h * 0.12, w - tile * 0.07, h * 0.62);
  ctx.strokeStyle = selected ? "#ffffff" : "#cbd5e1";
  ctx.lineWidth = selected ? 2.8 : Math.max(1, tile * 0.035);
  ctx.strokeRect(x + tile * 0.035, y + h * 0.12, w - tile * 0.07, h * 0.62);

  // Horná hrana a bočný panel vytvárajú konzistentný priemyselný jazyk.
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.moveTo(x + tile * 0.035, y + h * 0.12);
  ctx.lineTo(x + tile * 0.16, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - tile * 0.12, y + h * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = Math.max(1, tile * 0.025);
  ctx.stroke();

  const vent = (vx, vy, vw, vh, count = 3) => {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(vx, vy, vw, vh);
    ctx.strokeStyle = "rgba(226,232,240,0.55)";
    ctx.lineWidth = Math.max(1, tile * 0.018);
    for (let i = 1; i < count; i++) {
      const sx = vx + (vw / count) * i;
      ctx.beginPath(); ctx.moveTo(sx, vy + 2); ctx.lineTo(sx, vy + vh - 2); ctx.stroke();
    }
  };

  if (type === "miner") {
    // Vŕtacia hlava a teleskopický hrot.
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + w * 0.3, y + h * 0.23, w * 0.4, h * 0.38);
    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.53);
    ctx.rotate(time * 2.8);
    ctx.fillStyle = accent;
    ctx.beginPath();
    for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2===0?w*.29:w*.12;const px=Math.cos(a)*rr,py=Math.sin(a)*rr;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
    ctx.closePath();ctx.fill();
    ctx.strokeStyle="#e0f2fe";ctx.lineWidth=Math.max(1,tile*.025);ctx.stroke();
    ctx.fillStyle="#0f172a";ctx.beginPath();ctx.arc(0,0,tile*.07,0,Math.PI*2);ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + w * 0.2, y + h * 0.2, w * 0.6, h * 0.1);
  } else if (type === "generator") {
    vent(x + w * 0.13, y + h * 0.28, w * 0.42, h * 0.28, 4);
    const fanX=x+w*.72,fanY=y+h*.43,fanR=tile*.105;
    ctx.fillStyle="#0f172a";ctx.beginPath();ctx.arc(fanX,fanY,fanR*1.35,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.translate(fanX,fanY);ctx.rotate(time*5);ctx.fillStyle=accent;
    for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.ellipse(0,-fanR*.55,fanR*.23,fanR*.55,0,0,Math.PI*2);ctx.fill();}
    ctx.restore();
    ctx.strokeStyle="#ecfccb";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(fanX,fanY,fanR*1.35,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle="#0f172a";ctx.fillRect(x+w*.64,y+h*.62,w*.17,h*.07);
  } else if (type === "smelter") {
    ctx.fillStyle = "#431407";
    ctx.fillRect(x + w * 0.26, y + h * 0.2, w * 0.48, h * 0.48);
    ctx.fillStyle="#7c2d12";ctx.fillRect(x+w*.34,y+h*.08,w*.32,h*.16);
    ctx.fillStyle="#fdba74";ctx.globalAlpha=.55+pulse*.4;
    ctx.beginPath();ctx.moveTo(x+w*.35,y+h*.62);ctx.quadraticCurveTo(x+w*(.28+pulse*.05),y+h*.36,x+w*.5,y+h*.27);ctx.quadraticCurveTo(x+w*(.72-pulse*.04),y+h*.39,x+w*.65,y+h*.62);ctx.closePath();ctx.fill();
    ctx.fillStyle="#fff7ed";ctx.globalAlpha=.8;ctx.beginPath();ctx.ellipse(x+w*.5,y+h*.51,w*.075,h*.11,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  } else if (type === "refinery") {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(x + w * 0.16, y + h * 0.2, w * 0.2, h * 0.5);
    ctx.fillRect(x + w * 0.64, y + h * 0.2, w * 0.2, h * 0.5);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(x + w * 0.22, y + h * 0.13, w * 0.08, h * 0.12);
    ctx.fillRect(x + w * 0.7, y + h * 0.13, w * 0.08, h * 0.12);
    ctx.strokeStyle=accent;ctx.lineWidth=Math.max(2,tile*.045);
    ctx.beginPath();ctx.moveTo(x+w*.25,y+h*.3);ctx.lineTo(x+w*.75,y+h*.3);ctx.lineTo(x+w*.75,y+h*.55);ctx.stroke();
    const flow=(time*1.4)%1;ctx.fillStyle="#fef3c7";ctx.beginPath();ctx.arc(x+w*(.25+.5*flow),y+h*.3,tile*.045,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#fbbf24";ctx.fillRect(x+w*.43,y+h*.66,w*.14,h*.05);
  } else if (type === "assembler") {
    vent(x + w * 0.13, y + h * 0.24, w * 0.74, h * 0.12, 5);
    ctx.fillStyle = "#312e81";
    ctx.fillRect(x + w * 0.28, y + h * 0.4, w * 0.44, h * 0.25);
    ctx.fillStyle=accent;const armAngle=Math.sin(time*2.7)*.28;
    ctx.save();ctx.translate(x+w*.5,y+h*.42);ctx.rotate(armAngle);ctx.fillRect(-w*.07,0,w*.14,h*.25);
    ctx.fillStyle="#f5d0fe";ctx.beginPath();ctx.arc(0,h*.27,tile*.065,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.fillStyle="#0f172a";ctx.fillRect(x+w*.25,y+h*.68,w*.5,h*.045);
  } else if (type === "nuclear_reactor") {
    ctx.fillStyle = "#14532d";
    ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.43, w * 0.29, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = Math.max(2, tile * 0.055);
    ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.43, w * (0.2 + pulse * 0.018), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#dcfce7";
    ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.43, tile * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + w * 0.18, y + h * 0.08, w * 0.16, h * 0.2);
    ctx.fillRect(x + w * 0.66, y + h * 0.08, w * 0.16, h * 0.2);
    ctx.strokeStyle = "rgba(134,239,172,.75)";
    ctx.lineWidth = Math.max(1.2,tile*.025);
    ctx.beginPath();
    ctx.arc(x+w*.5,y+h*.43,w*.38,-pulse*1.1,Math.PI+pulse*1.1); ctx.stroke();
  }
  // Kontrolky a pásy na podstavci.
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.55 + pulse * 0.4;
  ctx.fillRect(x + w * 0.12, y + h * 0.79, w * 0.12, h * 0.06);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(x + w * 0.36, y + h * 0.79, w * 0.52, h * 0.06);

  // Recessed service bay, corner fasteners and a three-state diagnostic strip.
  // These details stay deliberately broad so they remain legible on a tablet.
  ctx.fillStyle = detail.panel;
  ctx.fillRect(x + w * .69, y + h * .53, w * .19, h * .17);
  ctx.strokeStyle = detail.trim;
  ctx.lineWidth = Math.max(1, tile * .018);
  ctx.strokeRect(x + w * .69, y + h * .53, w * .19, h * .17);
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(x + w * .715, y + h * .565, w * .14, h * .035);
  for (let i = 0; i < 3; i++) {
    const lit = Math.sin(time * 3 + i * 1.7 + px * .01) > -.35;
    ctx.fillStyle = lit ? (i === 0 ? detail.trim : detail.warning) : "#334155";
    ctx.beginPath();
    ctx.arc(x + w * (.735 + i * .045), y + h * .65, Math.max(1.2, tile * .018), 0, Math.PI * 2);
    ctx.fill();
  }
  // Four visible casing fasteners anchor the machine to its foundation.
  ctx.fillStyle = "#cbd5e1";
  for (const [bx, by] of [[.09,.18],[.91,.18],[.09,.72],[.91,.72]]) {
    const radius = Math.max(1, tile * .018);
    ctx.beginPath(); ctx.arc(x + w * bx, y + h * by, radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#475569"; ctx.lineWidth = Math.max(.7, tile * .012);
    ctx.beginPath(); ctx.moveTo(x + w * bx - radius*.55, y + h * by); ctx.lineTo(x + w * bx + radius*.55, y + h * by); ctx.stroke();
  }
  // Short hazard-marked service lip is type-tinted, not a generic yellow stripe.
  ctx.fillStyle = detail.warning;
  ctx.globalAlpha = .72;
  ctx.fillRect(x + w * .39, y + h * .735, w * .23, Math.max(1.2, tile * .022));
  ctx.globalAlpha = 1;

  // Fine industrial edge lighting unifies the silhouettes without hiding their
  // distinct working parts. Keep the brightest accents on the upper-left edge.
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = "rgba(226, 240, 252, 0.78)";
  ctx.lineWidth = Math.max(0.8, tile * 0.018);
  ctx.beginPath();
  ctx.moveTo(x + tile * 0.055, y + h * 0.16);
  ctx.lineTo(x + tile * 0.16, y + tile * 0.025);
  ctx.lineTo(x + w - tile * 0.14, y + tile * 0.025);
  ctx.stroke();

  // A short, material-tinted service strip makes machine type accents readable
  // at normal mobile zoom without relying on tiny labels.
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = accent;
  ctx.fillRect(x + w * 0.08, y + h * 0.9, w * 0.2, Math.max(1.5, tile * 0.025));
  ctx.globalAlpha = 0.42 + pulse * 0.18;
  ctx.fillRect(x + w * 0.34, y + h * 0.9, w * 0.58, Math.max(1.5, tile * 0.025));
  ctx.restore();
}

function drawWorldStructure(ctx, tile, rect, fillColor, borderColor, title, subtitleLines = []) {
  const px = rect.x * tile;
  const py = rect.y * tile;
  const pw = rect.w * tile;
  const ph = rect.h * tile;
  const inset = Math.max(1, tile * .035);
  const corner = Math.max(3, tile * .13);

  ctx.save();
  // Ground shadow and layered foundation give every world structure depth.
  ctx.fillStyle = "rgba(2, 6, 14, .42)";
  ctx.beginPath();
  ctx.roundRect(px + inset * 2, py + inset * 3, pw - inset * 4, ph - inset * 2, Math.max(2, tile * .08));
  ctx.fill();
  ctx.fillStyle = "#111c29";
  ctx.fillRect(px + inset, py + ph - tile * .12, pw - inset * 2, tile * .1);

  const panel = ctx.createLinearGradient(px, py, px + pw, py + ph);
  panel.addColorStop(0, "rgba(255,255,255,.10)");
  panel.addColorStop(.22, fillColor);
  panel.addColorStop(1, "rgba(2,6,14,.32)");
  ctx.fillStyle = panel;
  ctx.fillRect(px + inset, py + inset, pw - inset * 2, ph - inset * 2);

  // Recessed inner frame, bright upper edge and four reinforced corners.
  ctx.strokeStyle = "rgba(2,6,14,.72)";
  ctx.lineWidth = Math.max(2, tile * .065);
  ctx.strokeRect(px + inset * 2, py + inset * 2, pw - inset * 4, ph - inset * 4);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = Math.max(1.2, tile * .028);
  ctx.strokeRect(px + inset * 2, py + inset * 2, pw - inset * 4, ph - inset * 4);
  ctx.globalAlpha = .72;
  ctx.lineWidth = Math.max(1.5, tile * .045);
  for (const [sx, sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]) {
    const cx = sx > 0 ? px + inset * 2 : px + pw - inset * 2;
    const cy = sy > 0 ? py + inset * 2 : py + ph - inset * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * corner);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * corner, cy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Narrow title rail keeps labels legible without hiding the building art.
  const railY = py + tile * .08;
  const railH = Math.max(3, tile * .055);
  ctx.fillStyle = borderColor;
  ctx.globalAlpha = .78;
  ctx.fillRect(px + tile * .12, railY, pw - tile * .24, railH);
  ctx.globalAlpha = 1;

  ctx.fillStyle = "#f8fafc";
  ctx.font = `800 ${Math.max(10, Math.floor(tile * .25))}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(0,0,0,.85)";
  ctx.shadowBlur = Math.max(2, tile * .045);
  ctx.fillText(title, px + pw / 2, py + tile * .36, Math.max(20, pw - tile * .2));

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `650 ${Math.max(8.5, Math.floor(tile * .19))}px system-ui, sans-serif`;
  const stepY = tile * .24;
  const startY = py + tile * .64;
  subtitleLines.forEach((line, idx) => {
    const yPos = startY + idx * stepY;
    if (yPos < py + ph - 4) {
      ctx.fillText(line, px + pw / 2, yPos, Math.max(20, pw - tile * .18));
    }
  });
  ctx.restore();
}


export function getFurnaceConstructionStage(furnace) {
  const total = Math.max(1, (Number(furnace?.requiredIron) || 4) + (Number(furnace?.requiredCoal) || 2));
  const delivered = Math.max(0, Number(furnace?.deliveredIron) || 0) + Math.max(0, Number(furnace?.deliveredCoal) || 0);
  return furnace?.completed ? 3 : delivered <= 0 ? 0 : delivered >= Math.ceil(total * .5) ? 2 : 1;
}

export function getLaunchModuleVisualStage(module) {
  return module?.completed ? 4 : Math.max(0, Math.min(3, Math.floor(Number(module?.phaseIndex) || 0)));
}

function drawFurnaceSiteStructure(ctx, tile, furnace, time) {
  const stage = getFurnaceConstructionStage(furnace);
  const labels = [
    "STAVENISKO",
    "KONŠTRUKCIA PECE",
    "TAKMER HOTOVÁ",
    "CENTRÁLNA PEC"
  ];
  const fill = ["rgba(120,72,35,.28)","rgba(100,116,139,.34)","rgba(154,72,24,.4)","rgba(194,65,12,.42)"][stage];
  const edge = ["#d6a36a","#cbd5e1","#fdba74","#fb923c"][stage];
  drawWorldStructure(ctx,tile,furnace,fill,edge,labels[stage],[
    `Fe ${furnace.deliveredIron||0}/${furnace.requiredIron||4} • C ${furnace.deliveredCoal||0}/${furnace.requiredCoal||2}`
  ]);
  const x=furnace.x*tile,y=furnace.y*tile,w=furnace.w*tile,h=furnace.h*tile;
  ctx.save();
  ctx.lineCap="round";ctx.lineJoin="round";
  // Ťažká základová platňa a servisné koľajnice.
  ctx.fillStyle="#1e293b";ctx.fillRect(x+tile*.18,y+tile*1.52,w-tile*.36,tile*.25);
  ctx.fillStyle="#64748b";ctx.fillRect(x+tile*.22,y+tile*1.72,w-tile*.44,tile*.045);
  if(stage===0){
    // Počiatočné stavenisko: výkopy, drevené podpery a žeriavové lešenie.
    ctx.strokeStyle="#c08457";ctx.lineWidth=Math.max(2,tile*.055);
    for(const xx of [.28,.72]){ctx.beginPath();ctx.moveTo(x+tile*xx,y+tile*.68);ctx.lineTo(x+tile*xx,y+tile*1.58);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(x+tile*.22,y+tile*.72);ctx.lineTo(x+tile*.78,y+tile*.72);ctx.moveTo(x+tile*.28,y+tile*1.08);ctx.lineTo(x+tile*.72,y+tile*1.08);ctx.stroke();
    ctx.fillStyle="#d97706";ctx.fillRect(x+tile*.38,y+tile*1.28,tile*.24,tile*.14);
    ctx.strokeStyle="#fbbf24";ctx.setLineDash([tile*.08,tile*.06]);ctx.strokeRect(x+tile*.12,y+tile*.55,w-tile*.24,tile*.95);ctx.setLineDash([]);
  }else if(stage===1){
    // Prvá dodávka materiálu: oceľový skelet a nosníky pece.
    ctx.fillStyle="#475569";ctx.fillRect(x+tile*.23,y+tile*.82,tile*.54,tile*.72);
    ctx.strokeStyle="#cbd5e1";ctx.lineWidth=Math.max(2,tile*.05);
    ctx.strokeRect(x+tile*.23,y+tile*.82,tile*.54,tile*.72);
    ctx.beginPath();ctx.moveTo(x+tile*.23,y+tile*1.02);ctx.lineTo(x+tile*.77,y+tile*1.02);
    ctx.moveTo(x+tile*.23,y+tile*1.34);ctx.lineTo(x+tile*.77,y+tile*1.34);
    ctx.moveTo(x+tile*.23,y+tile*.82);ctx.lineTo(x+tile*.77,y+tile*1.54);
    ctx.moveTo(x+tile*.77,y+tile*.82);ctx.lineTo(x+tile*.23,y+tile*1.54);ctx.stroke();
    ctx.fillStyle="#94a3b8";ctx.fillRect(x+tile*.39,y+tile*.66,tile*.22,tile*.16);
  }else{
    // Takmer hotová a hotová pec: žiaruvzdorné telo, komín, dvierka a žiara.
    ctx.fillStyle=stage===3?"#7c2d12":"#713f12";
    ctx.fillRect(x+tile*.2,y+tile*.88,tile*.6,tile*.66);
    ctx.strokeStyle="#fdba74";ctx.lineWidth=Math.max(2,tile*.045);ctx.strokeRect(x+tile*.2,y+tile*.88,tile*.6,tile*.66);
    ctx.fillStyle="#292524";ctx.fillRect(x+tile*.37,y+tile*1.12,tile*.26,tile*.34);
    const glow=.55+.35*Math.sin(time*4);
    ctx.fillStyle="#fb923c";ctx.globalAlpha=glow;ctx.fillRect(x+tile*.4,y+tile*1.17,tile*.2,tile*.24);ctx.globalAlpha=1;
    ctx.fillStyle="#57534e";ctx.fillRect(x+tile*.58,y+tile*.45,tile*.16,tile*.48);
    ctx.fillStyle="#94a3b8";ctx.fillRect(x+tile*.55,y+tile*.42,tile*.22,tile*.08);
    if(stage===3){
      ctx.fillStyle="#334155";ctx.fillRect(x+tile*.22,y+tile*.72,tile*.56,tile*.12);
      ctx.strokeStyle="#f97316";ctx.lineWidth=Math.max(2,tile*.04);ctx.beginPath();ctx.arc(x+tile*.5,y+tile*1.3,tile*.22,Math.PI,Math.PI*2);ctx.stroke();
      ctx.fillStyle="#fdba74";ctx.globalAlpha=.5+.4*Math.sin(time*3);ctx.beginPath();ctx.arc(x+tile*.5,y+tile*1.3,tile*.12,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    }else{
      ctx.strokeStyle="#fbbf24";ctx.lineWidth=Math.max(2,tile*.04);ctx.setLineDash([tile*.07,tile*.05]);ctx.strokeRect(x+tile*.15,y+tile*.62,w-tile*.3,tile*.94);ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

function drawLaunchModuleStructure(ctx, tile, module, phaseIndex, completed, phaseText, detailText, time) {
  const stage = getLaunchModuleVisualStage({ completed, phaseIndex });
  const titles=["ZÁKLADNÝ TRUP","KONŠTRUKCIA MODULU","ENERGETICKÉ JADRO","ŠTARTOVACIE ZOSTAVY","MODUL PRIPRAVENÝ"];
  drawWorldStructure(ctx,tile,module,completed?"rgba(22,163,74,.4)":"rgba(91,33,182,.34)",completed?"#86efac":"#c4b5fd",titles[stage],[phaseText]);
  const x=module.x*tile,y=module.y*tile,w=module.w*tile;
  ctx.save();
  ctx.lineJoin="round";
  ctx.fillStyle="#1e293b";ctx.fillRect(x+tile*.18,y+tile*1.48,w-tile*.36,tile*.3);
  ctx.fillStyle="#64748b";ctx.fillRect(x+tile*.22,y+tile*1.72,w-tile*.44,tile*.05);
  // Základný trup je prítomný od začiatku.
  ctx.fillStyle="#475569";ctx.fillRect(x+tile*.92,y+tile*.88,tile*1.16,tile*.64);
  ctx.strokeStyle="#c4b5fd";ctx.lineWidth=Math.max(2,tile*.045);ctx.strokeRect(x+tile*.92,y+tile*.88,tile*1.16,tile*.64);
  ctx.fillStyle="#94a3b8";ctx.fillRect(x+tile*.78,y+tile*1.42,tile*1.44,tile*.12);
  if(stage>=1){
    // Po fáze 1 pribudnú nosné rámy a bočné servisné ramená.
    ctx.fillStyle="#64748b";ctx.fillRect(x+tile*.72,y+tile*.7,tile*.13,tile*.84);ctx.fillRect(x+tile*2.15,y+tile*.7,tile*.13,tile*.84);
    ctx.strokeStyle="#e9d5ff";ctx.beginPath();ctx.moveTo(x+tile*.78,y+tile*.76);ctx.lineTo(x+tile*2.22,y+tile*.76);ctx.stroke();
    ctx.fillStyle="#a78bfa";ctx.fillRect(x+tile*.85,y+tile*.66,tile*1.3,tile*.09);
  }
  if(stage>=2){
    // Po fáze 2 sa rozsvieti energetické jadro a rozvody.
    const pulse=.6+.4*Math.sin(time*3.5);
    ctx.fillStyle="#0e7490";ctx.fillRect(x+tile*1.28,y+tile*.96,tile*.44,tile*.42);
    ctx.strokeStyle="#67e8f9";ctx.lineWidth=Math.max(2,tile*.04);ctx.globalAlpha=pulse;ctx.strokeRect(x+tile*1.28,y+tile*.96,tile*.44,tile*.42);
    ctx.beginPath();ctx.arc(x+tile*1.5,y+tile*1.17,tile*.13,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    ctx.strokeStyle="#67e8f9";ctx.lineWidth=Math.max(1.5,tile*.025);
    for(const xx of [1.02,1.98]){ctx.beginPath();ctx.moveTo(x+tile*xx,y+tile*1.18);ctx.lineTo(x+tile*1.28,y+tile*1.18);ctx.stroke();}
  }
  if(stage>=3){
    // Štartovacie svorky, stabilizačné krídla a servisné panely.
    ctx.fillStyle="#94a3b8";ctx.fillRect(x+tile*.38,y+tile*.62,tile*.2,tile*.96);ctx.fillRect(x+tile*2.42,y+tile*.62,tile*.2,tile*.96);
    ctx.fillStyle="#cbd5e1";ctx.fillRect(x+tile*.28,y+tile*.58,tile*.4,tile*.1);ctx.fillRect(x+tile*2.32,y+tile*.58,tile*.4,tile*.1);
    ctx.strokeStyle="#ddd6fe";ctx.lineWidth=Math.max(2,tile*.04);ctx.beginPath();ctx.moveTo(x+tile*.48,y+tile*.62);ctx.lineTo(x+tile*1.5,y+tile*.35);ctx.lineTo(x+tile*2.52,y+tile*.62);ctx.stroke();
    ctx.fillStyle="#312e81";ctx.fillRect(x+tile*.88,y+tile*1.53,tile*.34,tile*.1);ctx.fillRect(x+tile*1.78,y+tile*1.53,tile*.34,tile*.1);
    ctx.strokeStyle="#c4b5fd";ctx.lineWidth=Math.max(1,tile*.025);ctx.strokeRect(x+tile*.88,y+tile*1.53,tile*.34,tile*.1);ctx.strokeRect(x+tile*1.78,y+tile*1.53,tile*.34,tile*.1);
    const beacon=.55+.45*Math.sin(time*2.8);
    ctx.fillStyle=completed?"#86efac":"#a78bfa";ctx.globalAlpha=beacon;
    ctx.beginPath();ctx.arc(x+tile*1.5,y+tile*.43,tile*(completed?.22:.12),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    if(completed){
      ctx.strokeStyle="#86efac";ctx.globalAlpha=.35+.25*beacon;ctx.lineWidth=Math.max(2,tile*.035);
      ctx.beginPath();ctx.ellipse(x+tile*1.5,y+tile*.98,tile*.88,tile*.62,0,Math.PI,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    }
  }
  ctx.restore();
}

function drawExpeditionCenter(ctx,tile,rect,mission,time){
  const active=mission.status==="active",ready=mission.status==="ready";
  drawWorldStructure(ctx,tile,rect,active?"rgba(120,53,15,.38)":ready?"rgba(21,128,61,.38)":"rgba(8,91,105,.34)",active?"#fbbf24":ready?"#86efac":"#67e8f9",ready?"NÁVRAT TÍMU":active?"V TERÉNE":"EXPEDÍCIE",[active?`NÁVRAT ${Math.ceil(mission.remaining||0)} s`:ready?"VYZDVIHNI ZÁSIELKU":"VÝPRAVY A PRIESKUM"]);
  const x=rect.x*tile,y=rect.y*tile;
  ctx.save();
  ctx.fillStyle="#164e63";ctx.fillRect(x+tile*.2,y+tile*.86,tile*1.6,tile*.7);
  ctx.strokeStyle="#67e8f9";ctx.lineWidth=Math.max(2,tile*.04);ctx.strokeRect(x+tile*.2,y+tile*.86,tile*1.6,tile*.7);
  // Otočná radarová anténa odlišuje centrum od obchodnej budovy.
  ctx.strokeStyle="#cbd5e1";ctx.lineWidth=Math.max(2,tile*.05);ctx.beginPath();ctx.moveTo(x+tile*1.08,y+tile*.9);ctx.lineTo(x+tile*1.08,y+tile*.35);ctx.stroke();
  ctx.save();ctx.translate(x+tile*1.08,y+tile*.38);ctx.rotate(time*.65);ctx.strokeStyle="#67e8f9";ctx.lineWidth=Math.max(2,tile*.055);ctx.beginPath();ctx.ellipse(0,0,tile*.42,tile*.18,-.25,Math.PI,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(-tile*.42,0);ctx.lineTo(tile*.42,0);ctx.stroke();ctx.restore();
  ctx.fillStyle=active?"#fbbf24":ready?"#86efac":"#67e8f9";ctx.globalAlpha=.65+.35*Math.sin(time*3);ctx.beginPath();ctx.arc(x+tile*.48,y+tile*1.05,tile*.07,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  // Skenovací lúč radaru sa pohybuje nezávisle od pevnej antény.
  const sweep=(time*.65)%(Math.PI*2);
  ctx.strokeStyle=ready?"rgba(134,239,172,.52)":"rgba(103,232,249,.42)";
  ctx.lineWidth=Math.max(1,tile*.018);ctx.beginPath();
  ctx.moveTo(x+tile*1.08,y+tile*.38);
  ctx.lineTo(x+tile*(1.08+Math.cos(sweep)*.48),y+tile*(.38+Math.sin(sweep)*.2));ctx.stroke();
  // Dve servisné nohy a svetelné vodiace značky pri vstupe.
  ctx.fillStyle="#334155";ctx.fillRect(x+tile*.3,y+tile*1.48,tile*.16,tile*.18);ctx.fillRect(x+tile*1.55,y+tile*1.48,tile*.16,tile*.18);
  ctx.fillStyle=ready?"#86efac":"#22d3ee";
  for(let i=0;i<4;i++){ctx.globalAlpha=.45+.45*Math.sin(time*3-i*.65);ctx.fillRect(x+tile*(.62+i*.22),y+tile*1.65,tile*.1,tile*.035);}
  ctx.globalAlpha=1;
  // Predný panel zobrazuje živý radarový sweep; centrum je tak jasne prieskumné.
  ctx.fillStyle="#082f49";ctx.fillRect(x+tile*.72,y+tile*1.22,tile*.72,tile*.28);
  ctx.strokeStyle="#67e8f9";ctx.lineWidth=Math.max(1.5,tile*.025);ctx.strokeRect(x+tile*.72,y+tile*1.22,tile*.72,tile*.28);
  ctx.save();ctx.beginPath();ctx.rect(x+tile*.74,y+tile*1.24,tile*.68,tile*.24);ctx.clip();
  ctx.strokeStyle="rgba(103,232,249,.5)";ctx.lineWidth=Math.max(1,tile*.018);
  ctx.beginPath();ctx.moveTo(x+tile*.82,y+tile*1.36);ctx.lineTo(x+tile*1.34,y+tile*1.36);ctx.moveTo(x+tile*1.08,y+tile*1.25);ctx.lineTo(x+tile*1.08,y+tile*1.46);ctx.stroke();
  ctx.strokeStyle="#a5f3fc";ctx.beginPath();ctx.moveTo(x+tile*1.08,y+tile*1.36);ctx.lineTo(x+tile*(1.08+Math.cos(sweep)*.28),y+tile*(1.36+Math.sin(sweep)*.1));ctx.stroke();
  ctx.fillStyle="#cffafe";ctx.beginPath();ctx.arc(x+tile*(1.08+Math.cos(sweep)*.2),y+tile*(1.36+Math.sin(sweep)*.07),Math.max(1.5,tile*.025),0,Math.PI*2);ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawMarketPost(ctx,tile,rect,time){
  drawWorldStructure(ctx,tile,rect,"rgba(120,53,15,.34)","#fbbf24","VÝKUPŇA",["SUROVINY • CR","PREDAJ MATERIÁLU"]);
  const x=rect.x*tile,y=rect.y*tile;
  ctx.save();
  // Samostatný obchodný pavilón: markíza, váha a prepravné debny.
  ctx.fillStyle="#78350f";ctx.fillRect(x+tile*.2,y+tile*.92,tile*1.6,tile*.62);
  ctx.strokeStyle="#fbbf24";ctx.lineWidth=Math.max(2,tile*.04);ctx.strokeRect(x+tile*.2,y+tile*.92,tile*1.6,tile*.62);
  ctx.fillStyle="#d97706";ctx.beginPath();ctx.moveTo(x+tile*.12,y+tile*.9);ctx.lineTo(x+tile*.42,y+tile*.62);ctx.lineTo(x+tile*1.58,y+tile*.62);ctx.lineTo(x+tile*1.88,y+tile*.9);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#fde68a";ctx.lineWidth=Math.max(1.5,tile*.025);ctx.stroke();
  // Veľká cenová tabuľa je z diaľky čitateľným znakom miesta na predaj.
  ctx.fillStyle="#451a03";ctx.fillRect(x+tile*.72,y+tile*1.08,tile*.58,tile*.42);
  ctx.strokeStyle="#fcd34d";ctx.lineWidth=Math.max(1.5,tile*.025);ctx.strokeRect(x+tile*.72,y+tile*1.08,tile*.58,tile*.42);
  ctx.fillStyle="#fef3c7";ctx.font=`900 ${Math.max(10,tile*.32)}px system-ui`;ctx.textAlign="center";ctx.fillText("CR",x+tile*1.01,y+tile*1.38);
  ctx.fillStyle="#92400e";ctx.fillRect(x+tile*1.38,y+tile*1.12,tile*.28,tile*.32);
  ctx.strokeStyle="#fcd34d";ctx.strokeRect(x+tile*1.28,y+tile*1.12,tile*.38,tile*.32);
  ctx.fillStyle="#d6d3d1";ctx.fillRect(x+tile*.3,y+tile*1.55,tile*.42,tile*.14);
  ctx.fillStyle="#a8a29e";ctx.fillRect(x+tile*.34,y+tile*1.49,tile*.34,tile*.07);
  // Predajný pult má čitateľnú pásovú markízu a váhovú plošinu.
  for(let i=0;i<5;i++){
    ctx.fillStyle=i%2===0?"#fef3c7":"#b45309";
    ctx.fillRect(x+tile*(.4+i*.24),y+tile*.64,tile*.12,tile*.23);
  }
  ctx.fillStyle="#292524";ctx.fillRect(x+tile*.28,y+tile*1.57,tile*.5,tile*.09);
  ctx.fillStyle="#fcd34d";ctx.fillRect(x+tile*.34,y+tile*1.55,tile*.38,tile*.035);
  ctx.strokeStyle="#fef3c7";ctx.lineWidth=Math.max(1,tile*.02);
  ctx.beginPath();ctx.moveTo(x+tile*.52,y+tile*1.48);ctx.lineTo(x+tile*.52,y+tile*1.58);ctx.stroke();
  const blink=.5+.5*Math.sin(time*3);ctx.fillStyle="#fde68a";ctx.globalAlpha=blink;ctx.beginPath();ctx.arc(x+tile*1.62,y+tile*.76,tile*.045,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.restore();
}

export function getRuinDiscoverySignalProfile(ruin, timeSeconds = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  if (!ruin || typeof ruin !== "object") return null;
  const discovered = Boolean(ruin.discovered);
  const x = Number.isFinite(Number(ruin.x)) ? Number(ruin.x) : 0;
  const y = Number.isFinite(Number(ruin.y)) ? Number(ruin.y) : 0;
  const phase = time * (discovered ? 0.55 : 1.35) + x * 0.7 + y * 0.4;
  return {
    discovered,
    pulse: 0.5 + 0.5 * Math.sin(phase),
    sweep: ((time * (discovered ? 0.08 : 0.22) + x * 0.13 + y * 0.07) % 1 + 1) % 1,
    color: discovered ? "#67e8f9" : "#fbbf24"
  };
}

function drawRuinDiscoveryGroundSignal(ctx, ruin, tile, cx, cy, time) {
  const profile = getRuinDiscoverySignalProfile(ruin, time);
  if (!profile || tile < 14) return;
  const radius = tile * (profile.discovered ? 0.54 : 0.68);
  ctx.save();
  ctx.globalAlpha = profile.discovered ? 0.2 + profile.pulse * 0.12 : 0.28 + profile.pulse * 0.2;
  ctx.strokeStyle = profile.color;
  ctx.lineWidth = Math.max(1, tile * 0.025);
  ctx.setLineDash([tile * 0.09, tile * 0.055]);
  ctx.beginPath();
  ctx.ellipse(cx, cy + tile * 0.17, radius, radius * 0.43, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (!profile.discovered) {
    ctx.globalAlpha = 0.32 + profile.pulse * 0.2;
    ctx.lineWidth = Math.max(1.2, tile * 0.03);
    ctx.beginPath();
    ctx.arc(cx, cy + tile * 0.17, radius * 0.82, profile.sweep * Math.PI * 2, profile.sweep * Math.PI * 2 + Math.PI * 0.42);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const angle = profile.sweep * Math.PI * 2 + i * Math.PI * 2 / 3;
      ctx.fillStyle = profile.color;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * radius * 0.82, cy + tile * 0.17 + Math.sin(angle) * radius * 0.34, Math.max(1.2, tile * 0.025), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawRuinLandmark(ctx, ruin, tile, cx, cy, time) {
  const palette = RUIN_BIOME_COLORS[ruin.biome] || ["rgba(45, 212, 191, 0.12)", "#99f6e4"];
  const surveyed = ruin.discovered && ruin.choice === "survey";
  const restored = ruin.discovered && !surveyed;
  const accent = surveyed ? "#67e8f9" : restored ? "#cbd5e1" : palette[1];
  const metal = surveyed ? "#164e63" : restored ? "#475569" : "#334155";
  const stone = ruin.biome === "volcanic_rift" ? "#29232a" : ruin.biome === "silicon_highlands" ? "#263746" : "#3b332d";
  const pulse = (Math.sin(time * 2.2 + ruin.x * 0.7 + ruin.y * 0.4) + 1) * 0.5;
  const s = getRuinLandmarkScale(tile);

  // The atlas supplies the authored silhouette; discovery state and label
  // are rendered separately so atlas loading never hides gameplay information.
  const hasAtlasSprite = drawRuinAtlasSprite(ctx, ruin, cx, cy, s * 1.42);
  ctx.save();
  ctx.translate(cx, cy);
  if (!hasAtlasSprite) {
    ctx.globalAlpha = surveyed ? 0.94 : restored ? 0.82 : 0.9;

  // Spoločná kamenná základňa a tieň.
  ctx.fillStyle = "rgba(2, 6, 12, 0.42)";
  ctx.beginPath();
  ctx.ellipse(0, s * 0.12, s * 0.48, s * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = stone;
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1.2, s * 0.035);
  ctx.beginPath();
  ctx.roundRect(-s * 0.43, -s * 0.12, s * 0.86, s * 0.42, s * 0.06);
  ctx.fill();
  ctx.stroke();

  if (ruin.biome === "rustlands") {
    // Zrútený železitý archív s nosnými piliermi a vrstvenou strechou.
    ctx.fillStyle = metal;
    ctx.fillRect(-s * 0.34, -s * 0.54, s * 0.13, s * 0.63);
    ctx.fillRect(s * 0.21, -s * 0.43, s * 0.13, s * 0.52);
    ctx.fillRect(-s * 0.34, -s * 0.55, s * 0.68, s * 0.12);
    ctx.fillStyle = accent;
    ctx.fillRect(-s * 0.25, -s * 0.29, s * 0.49, s * 0.035);
    ctx.fillRect(-s * 0.22, -s * 0.17, s * 0.38, s * 0.025);
  } else if (ruin.biome === "copper_dunes") {
    // Komunikačný relé so stožiarom, parabolou a panelom.
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(2, s * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.08); ctx.lineTo(0, -s * 0.62);
    ctx.moveTo(-s * 0.18, -s * 0.08); ctx.lineTo(0, -s * 0.53); ctx.lineTo(s * 0.18, -s * 0.08);
    ctx.stroke();
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.ellipse(s * 0.16, -s * 0.5, s * 0.2, s * 0.1, -0.5, Math.PI, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f4b56b";
    ctx.fillRect(-s * 0.33, -s * 0.04, s * 0.19, s * 0.13);
  } else if (ruin.biome === "silicon_highlands") {
    // Laboratórium obklopené tromi prizmatickými ihlami.
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(-s * 0.25, -s * 0.1); ctx.lineTo(-s * 0.18, -s * 0.4);
    ctx.lineTo(0, -s * 0.5); ctx.lineTo(s * 0.18, -s * 0.4);
    ctx.lineTo(s * 0.25, -s * 0.1); ctx.closePath();
    ctx.fill(); ctx.stroke();
    for (const [x, h] of [[-0.31, 0.36], [0, 0.62], [0.3, 0.43]]) {
      ctx.fillStyle = "#67c8df";
      ctx.beginPath();
      ctx.moveTo(s * x, -s * 0.08 - s * h);
      ctx.lineTo(s * (x + 0.075), -s * 0.08 - s * h * 0.36);
      ctx.lineTo(s * x, -s * 0.08);
      ctx.lineTo(s * (x - 0.075), -s * 0.08 - s * h * 0.36);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = "#d9faff";
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, -s * 0.02); ctx.lineTo(-s * 0.16, s * 0.19);
    ctx.lineTo(s * 0.16, s * 0.19); ctx.lineTo(s * 0.16, -s * 0.02);
    ctx.stroke();
  } else if (ruin.biome === "carbon_basin") {
    // Opustená čerpacia stanica s tlakovými nádržami a ramenom pumpy.
    ctx.fillStyle = metal; ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.2, s * 0.03);
    ctx.beginPath();
    ctx.roundRect(-s * 0.32, -s * 0.43, s * 0.2, s * 0.48, s * 0.07);
    ctx.roundRect(s * 0.12, -s * 0.33, s * 0.2, s * 0.38, s * 0.07);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.46); ctx.lineTo(s * 0.24, -s * 0.57);
    ctx.lineTo(s * 0.34, -s * 0.48); ctx.moveTo(s * 0.24, -s * 0.57);
    ctx.lineTo(s * 0.18, -s * 0.18); ctx.stroke();
    ctx.fillStyle = "#a3e6b5";
    ctx.fillRect(-s * 0.25, -s * 0.3, s * 0.06, s * 0.08);
  } else if (ruin.biome === "volcanic_rift") {
    // Vulkanický dátový trezor s masívnym kruhovým pancierovým uzáverom.
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, -s * 0.08); ctx.lineTo(-s * 0.34, -s * 0.49);
    ctx.lineTo(-s * 0.18, -s * 0.62); ctx.lineTo(s * 0.2, -s * 0.62);
    ctx.lineTo(s * 0.38, -s * 0.42); ctx.lineTo(s * 0.43, -s * 0.08);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#171b24";
    ctx.beginPath(); ctx.arc(0, -s * 0.29, s * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = Math.max(2, s * 0.045);
    ctx.beginPath(); ctx.arc(0, -s * 0.29, s * 0.16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.14); ctx.lineTo(-s * 0.2, s * 0.04); ctx.lineTo(-s * 0.08, s * 0.17);
    ctx.moveTo(s * 0.18, s * 0.16); ctx.lineTo(s * 0.3, s * 0.03); ctx.lineTo(s * 0.42, s * 0.12);
    ctx.stroke();
  }

  }

  // Amber značí neobjavenú lokalitu, S vedecký sken a R obnovenú ruinu.
  if (!ruin.discovered) {
    ctx.globalAlpha = 0.42 + pulse * 0.28;
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = Math.max(1.2, s * 0.025);
    ctx.beginPath(); ctx.arc(0, -s * 0.4, s * (0.48 + pulse * 0.035), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#fef3c7";
    ctx.font = `700 ${Math.max(9, Math.floor(s * 0.25))}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("✧", 0, -s * 0.4);
  } else {
    ctx.globalAlpha = surveyed ? 0.55 + pulse * 0.3 : 0.9;
    ctx.strokeStyle = accent; ctx.lineWidth = Math.max(1.2, s * 0.03);
    ctx.beginPath(); ctx.arc(0, -s * 0.34, s * 0.46, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = `700 ${Math.max(8, Math.floor(s * 0.19))}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(surveyed ? "S" : "R", 0, -s * 0.34);
  }

  // Názov lokality zostáva pri jej siluete; šírka štítku sa prispôsobí dlhším názvom.
  const label = String(ruin.name || "STARÁ LOKALITA");
  ctx.font = `700 ${Math.max(7, Math.min(10, Math.floor(s * 0.17)))}px system-ui, sans-serif`;
  const labelWidth = Math.min(s * 2.8, ctx.measureText(label).width + s * 0.24);
  ctx.fillStyle = "rgba(8, 13, 22, 0.88)";
  ctx.beginPath();
  ctx.roundRect(-labelWidth / 2, s * 0.34, labelWidth, s * 0.25, s * 0.045);
  ctx.fill();
  ctx.fillStyle = surveyed ? "#a5f3fc" : restored ? "#e2e8f0" : "#fde68a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, s * 0.465, labelWidth - s * 0.12);
  ctx.restore();
}

function formatHubStorageLines(storage) {
  const st = storage || {};
  const entries = Object.entries(st)
    .filter(([, qty]) => (Number(qty) || 0) > 0)
    .map(([id, qty]) => `${SHORT_LABELS[id] || ITEMS[id]?.name || id}:${qty}`);

  if (entries.length === 0) {
    return ["Prázdny sklad"];
  }

  const lines = [];
  for (let i = 0; i < entries.length; i += 2) {
    lines.push(entries.slice(i, i + 2).join("  "));
  }
  return lines.slice(0, 5);
}


export function getHubVisualProfile() {
  return {
    shell: "#102b3c",
    deck: "#1e5268",
    edge: "#38bdf8",
    glass: "#7dd3fc",
    core: "#bae6fd",
    accent: "#fef08a"
  };
}

export function getHubOperationalVisualProfile(storage, timeSeconds = 0) {
  const values = Object.values(storage || {}).map((value) => Math.max(0, Number(value) || 0));
  const totalItems = values.reduce((sum, value) => sum + value, 0);
  const activeSlots = values.filter((value) => value > 0).length;
  const time = Number.isFinite(Number(timeSeconds)) ? Number(timeSeconds) : 0;
  return {
    totalItems,
    activeSlots,
    pulse: 0.5 + 0.5 * Math.sin(time * 2.4),
    scanAngle: ((time * 0.72) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2),
    status: totalItems > 0 ? "STORAGE_ACTIVE" : "STANDBY"
  };
}

export function getHubDroneTrafficProfile(state, timeSeconds = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const units = Array.isArray(state?.drones?.units) ? state.drones.units : [];
  const hub = getDroneDockPoint(state?.hub);
  let docked = 0;
  let approaching = 0;
  let active = 0;
  for (let index = 0; index < units.length; index++) {
    const drone = units[index];
    const route = getDroneRoutePoints(state, drone);
    const cycle = ((time / 5.5 + index * 0.37) % 2 + 2) % 2;
    const returning = cycle > 1;
    const progress = returning ? 2 - cycle : cycle;
    const flight = getDroneFlightProfile(returning ? route.to : route.from, returning ? route.from : route.to, progress, returning ? "returning" : "outbound");
    const distance = Math.hypot(flight.x - hub.x, flight.y - hub.y);
    if (distance <= 0.16) docked++;
    else if (distance <= 0.8) approaching++;
    if (distance > 0.16) active++;
  }
  return { docked, approaching, active, total: units.length, status: docked > 0 ? "DOCKED" : approaching > 0 ? "APPROACHING" : active > 0 ? "IN_FLIGHT" : "IDLE" };
}

export function getHubDockingVisualProfile(timeSeconds = 0, dockedDroneCount = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const count = Math.max(0, Math.floor(Number(dockedDroneCount) || 0));
  return {
    pulse: 0.5 + 0.5 * Math.sin(time * 1.8),
    beaconPhase: ((time * 0.45) % 1 + 1) % 1,
    occupiedBays: Math.min(4, count),
    availableBays: Math.max(0, 4 - Math.min(4, count))
  };
}

function drawHubAtlasDockingOverlay(ctx, tile, hub, state, time) {
  const x = hub.x * tile, y = hub.y * tile, w = hub.w * tile, h = hub.h * tile;
  const cx = x + w / 2, front = y + h + tile * 0.13;
  const profile = getHubDockingVisualProfile(time, getHubDroneTrafficProfile(state, time).docked);
  ctx.save();
  // A compact four-bay landing apron remains visible with either atlas or procedural art.
  ctx.globalAlpha = 0.34 + profile.pulse * 0.22;
  ctx.fillStyle = "#0b2535";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = Math.max(1, tile * 0.025);
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.34, front - tile * 0.075, w * 0.68, tile * 0.15, tile * 0.06);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 0.72;
  const beaconIndex = Math.floor(profile.beaconPhase * 4);
  for (let i = 0; i < 4; i++) {
    const bx = cx + (i - 1.5) * w * 0.16;
    ctx.fillStyle = i < profile.occupiedBays ? "#86efac" : i === beaconIndex ? "#e0f2fe" : (i < 2 ? "#67e8f9" : "#0e7490");
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = i === beaconIndex ? tile * 0.09 : 0;
    ctx.fillRect(bx - tile * 0.035, front - tile * 0.012, tile * 0.07, tile * 0.024);
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.5 + profile.pulse * 0.4;
  ctx.strokeStyle = "#bae6fd";
  ctx.beginPath();
  ctx.moveTo(cx, y + h * 0.88);
  ctx.lineTo(cx, front + tile * 0.11);
  ctx.stroke();
  ctx.restore();
}

function drawHubAtlasOperationalOverlay(ctx, tile, hub, storage, time) {
  const x = hub.x * tile, y = hub.y * tile, w = hub.w * tile, h = hub.h * tile;
  const cx = x + w / 2, cy = y + h * 0.43;
  const profile = getHubOperationalVisualProfile(storage, time);
  const radius = Math.min(w, h) * 0.24;
  ctx.save();
  // Animated reactor halo and a rotating scan arc remain visible over the atlas sprite.
  ctx.globalAlpha = 0.16 + profile.pulse * 0.18;
  ctx.strokeStyle = "#67e8f9";
  ctx.lineWidth = Math.max(1.2, tile * 0.035);
  ctx.beginPath();
  ctx.arc(cx, cy, radius * (0.9 + profile.pulse * 0.12), 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = "#bae6fd";
  ctx.lineWidth = Math.max(1.5, tile * 0.045);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, profile.scanAngle, profile.scanAngle + Math.PI * 0.72);
  ctx.stroke();
  ctx.globalAlpha = 0.35 + profile.pulse * 0.55;
  ctx.fillStyle = profile.totalItems > 0 ? "#86efac" : "#7dd3fc";
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = tile * 0.16;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2, tile * 0.055), 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Three small status lamps expose activity even when the sprite atlas is loaded.
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = i < profile.activeSlots ? 0.95 : 0.28;
    ctx.fillStyle = i < profile.activeSlots ? "#86efac" : "#64748b";
    ctx.beginPath();
    ctx.arc(cx + (i - 1) * tile * 0.13, y + h * 0.79, Math.max(1.5, tile * 0.025), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function getBuildingGroundIdentity(type) {
  const groups = {
    storage: { group: "storage", color: "#38bdf8", pattern: "slots" },
    miner: { group: "production", color: "#fb923c", pattern: "workzone" },
    smelter: { group: "production", color: "#fb923c", pattern: "workzone" },
    refinery: { group: "production", color: "#fb923c", pattern: "workzone" },
    assembler: { group: "production", color: "#fb923c", pattern: "workzone" },
    generator: { group: "power", color: "#facc15", pattern: "warning" },
    nuclear_reactor: { group: "power", color: "#facc15", pattern: "warning" },
    habitat_dome: { group: "colony", color: "#86efac", pattern: "habitat" },
    greenhouse: { group: "colony", color: "#86efac", pattern: "habitat" },
    clinic: { group: "colony", color: "#86efac", pattern: "habitat" },
    recreation_hub: { group: "colony", color: "#86efac", pattern: "habitat" }
  };
  return groups[type] || null;
}

export function getBuildingGroundApron(building, tileSize) {
  const identity = getBuildingGroundIdentity(building?.type);
  const tile = Number.isFinite(Number(tileSize)) ? Math.max(0, Number(tileSize)) : 0;
  if (!identity || tile <= 0) return null;
  const x = Number.isFinite(Number(building?.x)) ? Number(building.x) : 0;
  const y = Number.isFinite(Number(building?.y)) ? Number(building.y) : 0;
  const w = Math.max(1, Number.isFinite(Number(building?.w)) ? Number(building.w) : 1);
  const h = Math.max(1, Number.isFinite(Number(building?.h)) ? Number(building.h) : 1);
  const margin = tile * 0.14;
  return {
    group: identity.group,
    color: identity.color,
    x: x * tile - margin,
    y: y * tile - margin,
    width: Math.round((w * tile + margin * 2) * 100) / 100,
    height: Math.round((h * tile + margin * 2) * 100) / 100,
    margin: Math.round(margin * 100) / 100
  };
}

function drawBuildingGroundIdentity(ctx, tile, building) {
  const profile = getBuildingGroundIdentity(building?.type);
  const apronProfile = getBuildingGroundApron(building, tile);
  if (!profile || !apronProfile) return;
  const x = Number(building.x) || 0, y = Number(building.y) || 0;
  const px = x * tile, py = y * tile;
  const width = Math.max(1, Number(building.w) || 1) * tile;
  const height = Math.max(1, Number(building.h) || 1) * tile;
  const apron = apronProfile.margin;

  ctx.save();
  // One restrained modular foundation language for every facility:
  // dark steel apron, a quiet metal rim and a short type-colour edge.
  // Avoid animated halos and interior markings that compete with the sprite.
  ctx.fillStyle = "rgba(5, 12, 19, 0.42)";
  ctx.beginPath();
  ctx.roundRect(px - apron, py - apron, width + apron * 2, height + apron * 2, tile * 0.12);
  ctx.fill();

  ctx.strokeStyle = "rgba(137, 157, 172, 0.34)";
  ctx.lineWidth = Math.max(1, tile * 0.022);
  ctx.beginPath();
  ctx.roundRect(px - apron * 0.68, py - apron * 0.68, width + apron * 1.36, height + apron * 1.36, tile * 0.09);
  ctx.stroke();

  ctx.globalAlpha = 0.62;
  ctx.fillStyle = profile.color;
  const edge = Math.max(1, tile * 0.028);
  ctx.fillRect(px + tile * 0.14, py + height + apron * 0.34, Math.max(tile * 0.28, width * 0.22), edge);

  ctx.globalAlpha = 0.52;
  ctx.fillStyle = "#9aabb7";
  const bolt = Math.max(1, tile * 0.035);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const bx = sx < 0 ? px - apron * 0.68 : px + width + apron * 0.68;
    const by = sy < 0 ? py - apron * 0.68 : py + height + apron * 0.68;
    ctx.fillRect(bx - bolt / 2, by - bolt / 2, bolt, bolt);
  }
  ctx.restore();
}

export function getHubPerimeterVisualProfile(timeSeconds = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  return {
    pulse: 0.5 + 0.5 * Math.sin(time * 1.35),
    sweep: ((time * 0.22) % 1 + 1) % 1,
    intensity: 0.22 + 0.18 * (0.5 + 0.5 * Math.sin(time * 1.35))
  };
}

function drawHubPerimeter(ctx, tile, hub, time) {
  if (!hub) return;
  const x = Number(hub.x) || 0, y = Number(hub.y) || 0;
  const w = Math.max(1, Number(hub.w) || 2), h = Math.max(1, Number(hub.h) || 2);
  const cx = (x + w / 2) * tile, cy = (y + h / 2) * tile;
  const halfW = (w / 2 + 0.62) * tile, halfH = (h / 2 + 0.62) * tile;
  const profile = getHubPerimeterVisualProfile(time);
  ctx.save();
  // Ground-only perimeter markings: decorative guidance, not a road or placement blocker.
  ctx.globalAlpha = profile.intensity;
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = Math.max(1, tile * 0.018);
  ctx.setLineDash([tile * 0.12, tile * 0.09]);
  ctx.beginPath();
  ctx.roundRect(cx - halfW, cy - halfH, halfW * 2, halfH * 2, tile * 0.16);
  ctx.stroke();
  ctx.setLineDash([]);
  const sweepIndex = Math.floor(profile.sweep * 4);
  const markers = [
    [cx, cy - halfH], [cx + halfW, cy], [cx, cy + halfH], [cx - halfW, cy]
  ];
  markers.forEach(([mx, my], index) => {
    ctx.fillStyle = index === sweepIndex ? "#e0f2fe" : "#0e7490";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = index === sweepIndex ? tile * 0.12 : 0;
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(1.5, tile * 0.035), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.12 + profile.pulse * 0.1;
  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = Math.max(1, tile * 0.012);
  ctx.beginPath();
  ctx.ellipse(cx, cy, halfW * 0.72, halfH * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawHubStructure(ctx, tile, hub, storage, time, state = null) {
  if (!hub) return;
  const x = hub.x * tile, y = hub.y * tile, w = hub.w * tile, h = hub.h * tile;
  const cx = x + w / 2, cy = y + h / 2;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  const material = getHubVisualProfile();
  if (drawBuildingAtlasSprite(ctx, 0, x - tile * 0.34, y - tile * 0.34, w + tile * 0.68, h + tile * 0.68)) {
    drawHubAtlasDockingOverlay(ctx, tile, hub, state, time);
    drawHubAtlasOperationalOverlay(ctx, tile, hub, storage, time);
    const lines = formatHubStorageLines(storage);
    ctx.save();
    ctx.fillStyle = "#e0f2fe";
    ctx.font = `900 ${Math.max(10, Math.floor(tile * 0.2))}px system-ui,sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,.9)";
    ctx.shadowBlur = 4;
    ctx.fillText("HUB", cx, y + h - tile * 0.22);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#bae6fd";
    ctx.font = `700 ${Math.max(7, Math.floor(tile * 0.105))}px ui-monospace,monospace`;
    lines.slice(0, 3).forEach((line, index) => ctx.fillText(line, cx, y + h + tile * (0.18 + index * 0.12), w * 1.35));
    ctx.restore();
    return;
  }
  ctx.save();
  // Broad docking halo, segmented service ring and four illuminated clamps.
  ctx.strokeStyle = "rgba(56,189,248,.24)";
  ctx.lineWidth = Math.max(2, tile * .09);
  ctx.beginPath(); ctx.ellipse(cx, y + h * .7, w * .68, h * .3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = material.edge;
  ctx.globalAlpha = .28 + pulse * .18;
  ctx.lineWidth = Math.max(1.2, tile * .025);
  ctx.setLineDash([tile * .18, tile * .11]);
  ctx.beginPath(); ctx.ellipse(cx, y + h * .7, w * .68, h * .3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  for (const [dx,dy] of [[-.5,.7],[.5,.7],[0,.42],[0,.98]]) {
    ctx.fillStyle = "#0b1725";
    ctx.fillRect(cx + dx*w - tile*.09, y + dy*h - tile*.045, tile*.18, tile*.09);
    ctx.fillStyle = pulse > .5 ? "#67e8f9" : "#0e7490";
    ctx.fillRect(cx + dx*w - tile*.045, y + dy*h - tile*.018, tile*.09, tile*.036);
  }
  ctx.fillStyle = "rgba(0,0,0,.38)";
  ctx.beginPath(); ctx.ellipse(cx, y + h * .78, w * .56, h * .2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = material.shell;
  ctx.beginPath(); ctx.roundRect(x + tile*.05, y + tile*.17, w - tile*.1, h - tile*.23, tile*.16); ctx.fill();
  ctx.strokeStyle = material.edge; ctx.lineWidth = Math.max(2, tile*.055); ctx.stroke();
  ctx.fillStyle = material.deck;
  ctx.beginPath(); ctx.roundRect(x + tile*.2, y + tile*.28, w - tile*.4, h - tile*.43, tile*.13); ctx.fill();
  ctx.strokeStyle = "rgba(125,211,252,.8)"; ctx.lineWidth = Math.max(1, tile*.025); ctx.stroke();
  // Four docking bays and their status lights.
  for (const [dx,dy] of [[-.34,-.25],[.34,-.25],[-.34,.25],[.34,.25]]) {
    const bx = cx + dx*w, by = cy + dy*h;
    ctx.fillStyle = "#0b1725"; ctx.beginPath(); ctx.roundRect(bx-tile*.14,by-tile*.1,tile*.28,tile*.2,tile*.04); ctx.fill();
    ctx.fillStyle = pulse > .5 ? "#67e8f9" : "#0e7490";
    ctx.fillRect(bx-tile*.08,by-tile*.025,tile*.16,tile*.05);
  }
  // Central command core and glass roof.
  ctx.fillStyle = "#0c2434";
  ctx.beginPath(); ctx.ellipse(cx,cy-tile*.02,tile*.42,tile*.34,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "rgba(56,189,248,.24)";
  ctx.beginPath(); ctx.ellipse(cx,cy-tile*.08,tile*.32,tile*.23,0,Math.PI,Math.PI*2); ctx.fill();
  ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = Math.max(1.5,tile*.04);
  ctx.beginPath(); ctx.ellipse(cx,cy-tile*.02,tile*.42,tile*.34,0,0,Math.PI*2); ctx.stroke();
  ctx.fillStyle = material.core; ctx.beginPath(); ctx.arc(cx,cy-tile*.06,tile*.09,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = Math.max(1,tile*.025);
  ctx.beginPath(); ctx.moveTo(cx, y+tile*.22); ctx.lineTo(cx, y+tile*.02); ctx.stroke();
  ctx.fillStyle = pulse > .5 ? material.accent : material.edge;
  ctx.beginPath(); ctx.arc(cx,y+tile*.02,tile*.045,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#e0f2fe";
  ctx.font = `900 ${Math.max(10,Math.floor(tile*.24))}px system-ui,sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("HUB",cx,y+h-tile*.13);
  // Docking bay lights mirror drones physically present at the HUB.
  const traffic = getHubDroneTrafficProfile(state, time);
  for (let i = 0; i < 4; i++) {
    const bx = cx + (i - 1.5) * w * 0.16;
    ctx.fillStyle = i < traffic.docked ? "#86efac" : traffic.approaching > 0 && i === traffic.docked ? "#e0f2fe" : "#0e7490";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = i < traffic.docked ? tile * 0.1 : 0;
    ctx.fillRect(bx - tile * 0.035, y + h * 0.86, tile * 0.07, tile * 0.035);
  }
  ctx.shadowBlur = 0;
  // Front service ramp and raised access lights make the entrance readable at a glance.
  ctx.fillStyle = "#334155";
  ctx.beginPath(); ctx.moveTo(cx-tile*.28,y+h-tile*.02); ctx.lineTo(cx+tile*.28,y+h-tile*.02);
  ctx.lineTo(cx+tile*.42,y+h+tile*.22); ctx.lineTo(cx-tile*.42,y+h+tile*.22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = material.glass; ctx.lineWidth = Math.max(1.2,tile*.025);
  ctx.beginPath(); ctx.moveTo(cx-tile*.3,y+h+tile*.02); ctx.lineTo(cx+tile*.3,y+h+tile*.02); ctx.stroke();
  ctx.fillStyle = "#67e8f9";
  for (const side of [-1,1]) {
    ctx.beginPath(); ctx.arc(cx+side*tile*.33,y+h+tile*.1,tile*.025,0,Math.PI*2); ctx.fill();
  }
  const lines = formatHubStorageLines(storage);
  ctx.font = `700 ${Math.max(7,Math.floor(tile*.12))}px ui-monospace,monospace`;
  ctx.fillStyle = "#bae6fd";
  lines.slice(0,3).forEach((line,index)=>ctx.fillText(line,cx,y+h+tile*(.12+index*.13),w*1.35));
  ctx.restore();
}

export function shouldDrawBiomeFormation(tileSize, seed, nearDeposit = false, nearLandmark = false) {
  const tile = Number(tileSize);
  const normalizedSeed = Number(seed);
  return Number.isFinite(tile) && tile >= 16 &&
    Number.isFinite(normalizedSeed) && normalizedSeed === 0 &&
    !nearDeposit && !nearLandmark;
}

export function getBiomeDecorationClearanceTiles(deposits = [], ruins = []) {
  const tiles = new Set();
  const addRadius = (x, y, radius) => {
    const centerX = Number(x);
    const centerY = Number(y);
    if (!Number.isFinite(centerX) || !Number.isFinite(centerY)) return;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= radius) {
          tiles.add(`${centerX + dx},${centerY + dy}`);
        }
      }
    }
  };

  for (const deposit of deposits || []) {
    addRadius(deposit?.x, deposit?.y, deposit?.item === "oil" ? 2 : 1);
  }
  for (const ruin of ruins || []) addRadius(ruin?.x, ruin?.y, 2);
  return tiles;
}

export function getDepositVisualRadius(tile, richness = 1) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  const level = Number.isFinite(Number(richness)) ? Math.max(1, Math.min(3, Math.round(Number(richness)))) : 1;
  const scale = level === 1 ? 0.84 : level === 2 ? 1 : 1.16;
  return size * 0.34 * scale;
}

export function getRuinLandmarkScale(tile) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  return size * 1.08;
}

export function getDepositVisualProfile(deposit, timeSeconds = 0) {
  if (!deposit || typeof deposit !== "object" || typeof deposit.item !== "string") return null;
  const rawRichness = Number(deposit.richness);
  const richness = Number.isFinite(rawRichness) ? Math.max(1, Math.min(3, Math.round(rawRichness))) : 1;
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const x = Number.isFinite(Number(deposit.x)) ? Number(deposit.x) : 0;
  const y = Number.isFinite(Number(deposit.y)) ? Number(deposit.y) : 0;
  return {
    item: deposit.item,
    richness,
    sizeScale: richness === 1 ? 0.84 : richness === 2 ? 1 : 1.16,
    ringCount: richness,
    pulse: 0.5 + 0.5 * Math.sin(time * 1.7 + x * 0.31 + y * 0.47),
    label: richness === 3 ? "RICH" : richness === 2 ? "MED" : "LOW"
  };
}

function drawOreDeposit(ctx, itemId, cx, cy, radius, tile, time, alpha = 1) {
  if (drawResourceAtlasSprite(ctx, itemId, cx, cy, radius, alpha)) return;
  const palettes = {
    iron_ore: { base:"#513b35", dark:"#292b32", mid:"#9b6447", light:"#e7a36c", label:"Fe" },
    copper_ore: { base:"#31545a", dark:"#17424a", mid:"#c46d3b", light:"#ffc078", label:"Cu" },
    silicon_ore: { base:"#294a61", dark:"#163044", mid:"#53b9d5", light:"#c2f5ff", label:"Si" },
    coal: { base:"#343b45", dark:"#151b25", mid:"#687786", light:"#c4d0d9", label:"C" },
    titanium: { base:"#48515e", dark:"#222c3a", mid:"#9eafc5", light:"#f0f7ff", label:"Ti" },
    titanium_ore: { base:"#48515e", dark:"#222c3a", mid:"#9eafc5", light:"#f0f7ff", label:"Ti" },
    nickel_ore: { base:"#51483e", dark:"#282a31", mid:"#c0ad96", light:"#f3e5d0", label:"Ni" },
    malachite: { base:"#145344", dark:"#063b35", mid:"#34d399", light:"#bbf7d0", label:"Ma" },
    prism_shard: { base:"#164e63", dark:"#082f49", mid:"#67e8f9", light:"#ecfeff", label:"Pr" },
    sulfur_crystal: { base:"#66551b", dark:"#44320b", mid:"#eab308", light:"#fef9c3", label:"S" },
    geothermal_core: { base:"#6b263c", dark:"#3b1025", mid:"#fb7185", light:"#ffe4e6", label:"Geo" },
    oil: { base:"#202b38", dark:"#080e17", mid:"#475569", light:"#94a3b8", label:"Oil" },
    crystal: { base:"#164e63", dark:"#083344", mid:"#22d3ee", light:"#cffafe", label:"Cr" },
    uranium: { base:"#244c2f", dark:"#102c1a", mid:"#4ade80", light:"#dcfce7", label:"U" },
    crystal_core: { base:"#48345f", dark:"#211536", mid:"#a78bfa", light:"#ede9fe", label:"Cr" }
  };
  const p = palettes[itemId] || { base:"#46515e", dark:"#202a36", mid:"#94a3b8", light:"#e2e8f0", label:"?" };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(0,0,0,.38)";
  ctx.beginPath(); ctx.ellipse(cx,cy+radius*.55,radius*1.15,radius*.48,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = p.base;
  ctx.beginPath(); ctx.ellipse(cx,cy,radius*1.15,radius*.82,0,0,Math.PI*2); ctx.fill();
  const shard = (ox,oy,sx,sy,flip=1) => {
    ctx.beginPath();
    ctx.moveTo(cx+ox*radius,cy+oy*radius);
    ctx.lineTo(cx+(ox+sx*.48)*radius,cy+(oy-sy)*radius);
    ctx.lineTo(cx+(ox+sx)*radius,cy+(oy+sy*.1)*radius);
    ctx.lineTo(cx+(ox+sx*.42)*radius,cy+(oy+sy*.62)*radius);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=p.dark; ctx.lineWidth=Math.max(1,tile*.018); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx+(ox+sx*.48)*radius,cy+(oy-sy)*radius);
    ctx.lineTo(cx+(ox+sx*.42)*radius,cy+(oy+sy*.62)*radius);
    ctx.lineTo(cx+(ox+sx)*radius,cy+(oy+sy*.1)*radius); ctx.closePath();
    ctx.fillStyle=p.light; ctx.globalAlpha=alpha*.72; ctx.fill(); ctx.globalAlpha=alpha;
  };
  ctx.fillStyle=p.mid;
  if(itemId==="oil"){
    ctx.fillStyle=p.dark;ctx.beginPath();ctx.ellipse(cx,cy+radius*.12,radius*1.15,radius*.7,-.12,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=p.mid;ctx.globalAlpha=alpha*.8;ctx.beginPath();ctx.ellipse(cx-radius*.15,cy-radius*.08,radius*.52,radius*.2,-.25,0,Math.PI*2);ctx.fill();ctx.globalAlpha=alpha;
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1,tile*.025);ctx.beginPath();ctx.ellipse(cx,cy+radius*.12,radius*.82,radius*.42,-.12,.2,Math.PI*1.4);ctx.stroke();
  } else if(itemId==="geothermal_core"){
    ctx.strokeStyle=p.mid;ctx.lineWidth=Math.max(2,tile*.07);ctx.beginPath();ctx.arc(cx,cy,radius*.95,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle=p.dark;ctx.beginPath();ctx.arc(cx,cy,radius*.62,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=p.light;ctx.globalAlpha=alpha*(.55+.4*Math.sin(time*5));ctx.beginPath();ctx.arc(cx,cy,radius*.36,0,Math.PI*2);ctx.fill();ctx.globalAlpha=alpha;
  } else if(itemId==="coal"){
    for(const [ox,oy,s] of [[-.6,-.15,.42],[-.1,-.38,.48],[.35,-.12,.42],[-.25,.25,.5],[.45,.3,.3]]){
      ctx.beginPath();ctx.arc(cx+ox*radius,cy+oy*radius,radius*s,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=p.dark;ctx.lineWidth=Math.max(1,tile*.025);ctx.stroke();
    }
  } else if(itemId==="iron_ore"){
    shard(-.72,.05,.72,.72);shard(-.1,-.3,.65,.82);shard(.35,.05,.5,.65);
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1,tile*.025);
    ctx.beginPath();ctx.moveTo(cx-radius*.55,cy+radius*.05);ctx.lineTo(cx-radius*.08,cy-radius*.35);ctx.stroke();
  } else if(itemId==="copper_ore"){
    shard(-.62,.08,.6,.7);shard(-.08,-.28,.65,.8);shard(.36,.1,.48,.58);
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1.5,tile*.035);
    ctx.beginPath();ctx.moveTo(cx-radius*.58,cy+radius*.18);ctx.lineTo(cx-radius*.12,cy-radius*.12);ctx.lineTo(cx+radius*.52,cy+radius*.1);ctx.stroke();
  } else if(itemId==="malachite"){
    shard(-.62,.12,.58,.75);shard(-.18,-.34,.7,.95);shard(.32,.08,.56,.78);
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1.2,tile*.035);
    ctx.beginPath();ctx.moveTo(cx-radius*.7,cy+radius*.15);ctx.quadraticCurveTo(cx,cy-radius*.3,cx+radius*.7,cy+radius*.12);ctx.moveTo(cx-radius*.48,cy+radius*.35);ctx.quadraticCurveTo(cx,cy-radius*.05,cx+radius*.52,cy+radius*.32);ctx.stroke();
  } else if(itemId==="sulfur_crystal"){
    shard(-.7,.12,.52,.9);shard(-.18,-.4,.62,1.05);shard(.36,.1,.5,.82);
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1,tile*.025);ctx.beginPath();ctx.moveTo(cx-radius*.2,cy-radius*.25);ctx.lineTo(cx+radius*.25,cy+radius*.25);ctx.stroke();
  } else {
    shard(-.62,.12,.58,.75);shard(-.18,-.34,.7,.95);shard(.32,.08,.56,.78);
  }
  const pulse = .65 + .35*Math.sin(time*2.6+cx*.01);
  ctx.globalAlpha=alpha*pulse;
  ctx.fillStyle=p.light;
  ctx.beginPath();ctx.arc(cx-radius*.48,cy-radius*.36,Math.max(1,tile*.035),0,Math.PI*2);ctx.fill();
  if(tile>=24){
    ctx.globalAlpha=alpha;
    ctx.fillStyle="#f8fafc";ctx.font=`900 ${Math.max(7,Math.floor(tile*.13))}px system-ui,sans-serif`;
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(p.label,cx,cy+radius*1.05);
  }
  ctx.restore();
}

const BIOME_SURFACE_PROFILES = {
  strata: { highlight: "#d6a56c", shadow: "rgba(13, 9, 7, 0.22)", grain: "#c18a57" },
  dune: { highlight: "#f4b56b", shadow: "rgba(28, 15, 7, 0.2)", grain: "#e7ad70" },
  crystal: { highlight: "#c7f5ff", shadow: "rgba(5, 18, 30, 0.24)", grain: "#78d8ef" },
  mire: { highlight: "#b7d3a2", shadow: "rgba(4, 17, 15, 0.28)", grain: "#8da18b" },
  lava: { highlight: "#ffb08a", shadow: "rgba(22, 7, 9, 0.3)", grain: "#fb784a" }
};

export function getBiomeSurfaceProfile(motif) {
  return BIOME_SURFACE_PROFILES[motif] || BIOME_SURFACE_PROFILES.strata;
}

function biomeTileNoise(x, y, salt = 0) {
  let value = (Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263) + Math.imul(salt + 1, 1442695041)) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

export function getBiomeVegetationProfile(motif, timeSeconds = 0, seed = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const safeSeed = Number.isFinite(Number(seed)) ? Number(seed) : 0;
  if (!Object.prototype.hasOwnProperty.call(BIOME_DECORATION_INDEX, motif)) return null;
  const phase = time * (motif === "mire" ? 1.15 : 0.78) + safeSeed * 0.37;
  return {
    motif,
    sway: Math.sin(phase) * (motif === "mire" ? 0.12 : 0.075),
    pulse: 0.5 + 0.5 * Math.sin(phase * 1.7)
  };
}

function drawBiomeVegetation(ctx, motif, px, py, tile, tx, ty, time) {
  const profile = getBiomeVegetationProfile(motif, time, tx * 17 + ty * 11);
  if (!profile || tile < 14) return;
  const cx = px + tile * (0.28 + ((tx + ty) % 3) * 0.2);
  const baseY = py + tile * (0.72 - ((tx * 3 + ty) % 2) * 0.08);
  const scale = 0.72 + ((tx * 5 + ty * 7) % 4) * 0.1;
  if (drawBiomeDecorationAtlas(ctx, motif, cx, baseY, tile * 0.9, profile.sway,
    motif === "mire" ? 0.62 + profile.pulse * 0.2 : 0.52 + profile.pulse * 0.16)) return;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(profile.sway);
  ctx.globalAlpha = motif === "mire" ? 0.62 + profile.pulse * 0.2 : 0.52 + profile.pulse * 0.16;
  ctx.strokeStyle = motif === "mire" ? "#8da98b" : "#b5a078";
  ctx.fillStyle = motif === "mire" ? "#466b50" : "#817653";
  ctx.lineWidth = Math.max(1, tile * 0.025);
  const height = tile * 0.22 * scale;
  for (let i = -1; i <= 1; i++) {
    const offset = i * tile * 0.075;
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.quadraticCurveTo(offset - tile * 0.035, -height * 0.62, offset + tile * 0.025, -height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, tile * 0.11, tile * 0.035, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function getBiomeTransitionEdges(currentBiome, neighbors = {}) {
  if (!currentBiome) return [];
  return ["north", "east", "south", "west"].filter(side => {
    const neighbor = neighbors?.[side];
    return Boolean(neighbor && neighbor !== currentBiome);
  });
}

function drawBiomeTransition(ctx, biomeId, biome, px, py, tile, tx, ty, state) {
  if (!biomeId || !biome || tile < 12) return;
  const neighbors = {
    north: getBiomeRegionAt(state.planetId, tx, ty - 1)?.biome,
    east: getBiomeRegionAt(state.planetId, tx + 1, ty)?.biome,
    south: getBiomeRegionAt(state.planetId, tx, ty + 1)?.biome,
    west: getBiomeRegionAt(state.planetId, tx - 1, ty)?.biome
  };
  const edges = getBiomeTransitionEdges(biomeId, neighbors);
  if (!edges.length) return;
  ctx.save();
  const depth = tile * 0.22;
  const tint = biome.accent || "#cbd5e1";
  for (const side of edges) {
    let gradient;
    if (side === "north") gradient = ctx.createLinearGradient(0, py, 0, py + depth);
    else if (side === "south") gradient = ctx.createLinearGradient(0, py + tile - depth, 0, py + tile);
    else if (side === "west") gradient = ctx.createLinearGradient(px, 0, px + depth, 0);
    else gradient = ctx.createLinearGradient(px + tile - depth, 0, px + tile, 0);
    gradient.addColorStop(0, tint + "2b");
    gradient.addColorStop(1, tint + "00");
    ctx.fillStyle = gradient;
    if (side === "north") ctx.fillRect(px, py, tile, depth);
    else if (side === "south") ctx.fillRect(px, py + tile - depth, tile, depth);
    else if (side === "west") ctx.fillRect(px, py, depth, tile);
    else ctx.fillRect(px + tile - depth, py, depth, tile);
  }
  ctx.restore();
}

function drawBiomeTileSurface(ctx, biome, px, py, tile, tx, ty) {
  if (!biome || tile < 12) return;
  const profile = getBiomeSurfaceProfile(biome.motif);
  ctx.save();

  // Subtle upper-left light and lower-right contact shadow give flat cells
  // a material surface without changing the map's tile geometry.
  const bevel = ctx.createLinearGradient(px, py, px + tile, py + tile);
  bevel.addColorStop(0, "rgba(255,255,255,0.075)");
  bevel.addColorStop(0.48, "rgba(255,255,255,0.012)");
  bevel.addColorStop(1, profile.shadow);
  ctx.fillStyle = bevel;
  ctx.fillRect(px + 0.5, py + 0.5, tile - 1, tile - 1);

  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = profile.highlight;
  ctx.lineWidth = Math.max(0.7, tile * 0.018);
  ctx.beginPath();
  ctx.moveTo(px + tile * 0.08, py + tile * 0.045);
  ctx.lineTo(px + tile * 0.92, py + tile * 0.045);
  ctx.stroke();

  // Coordinate-seeded mineral grains remain stable while the camera moves.
  if (tile >= 18) {
    ctx.fillStyle = profile.grain;
    for (let i = 0; i < 2; i++) {
      const rx = biomeTileNoise(tx, ty, i * 7 + 1);
      const ry = biomeTileNoise(tx, ty, i * 11 + 3);
      const radius = tile * (0.012 + biomeTileNoise(tx, ty, i * 13 + 5) * 0.012);
      ctx.globalAlpha = 0.12 + biomeTileNoise(tx, ty, i * 17 + 9) * 0.1;
      ctx.beginPath();
      ctx.arc(px + tile * (0.14 + rx * 0.72), py + tile * (0.16 + ry * 0.68), radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Sparse, deterministic micro-relief gives each biome a readable ground signature.
  // Features are coordinate-seeded, so they never shimmer or crawl with camera movement.
  if (tile >= 22 && biomeTileNoise(tx, ty, 29) > 0.38) {
    const nx = px + tile * (0.22 + biomeTileNoise(tx, ty, 31) * 0.5);
    const ny = py + tile * (0.24 + biomeTileNoise(tx, ty, 37) * 0.48);
    const variant = biomeTileNoise(tx, ty, 41);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(0.7, tile * 0.014);
    ctx.globalAlpha = 0.14 + variant * 0.08;
    ctx.strokeStyle = profile.highlight;
    ctx.fillStyle = profile.grain;
    ctx.beginPath();
    if (biome.motif === "strata") {
      ctx.moveTo(nx - tile * .19, ny - tile * .035);
      ctx.quadraticCurveTo(nx, ny - tile * (.11 + variant * .04), nx + tile * .2, ny - tile * .015);
      ctx.moveTo(nx - tile * .12, ny + tile * .075);
      ctx.quadraticCurveTo(nx + tile * .02, ny + tile * .025, nx + tile * .15, ny + tile * .08);
      ctx.stroke();
    } else if (biome.motif === "dune") {
      ctx.moveTo(nx - tile * .22, ny + tile * .04);
      ctx.quadraticCurveTo(nx - tile * .015, ny - tile * (.12 + variant * .05), nx + tile * .22, ny + tile * .025);
      ctx.stroke();
    } else if (biome.motif === "crystal") {
      ctx.moveTo(nx - tile * .12, ny - tile * .12);
      ctx.lineTo(nx - tile * .025, ny + tile * .015);
      ctx.lineTo(nx + tile * .12, ny - tile * .075);
      ctx.moveTo(nx - tile * .025, ny + tile * .015);
      ctx.lineTo(nx + tile * .025, ny + tile * .14);
      ctx.stroke();
    } else if (biome.motif === "mire") {
      ctx.ellipse(nx, ny, tile * (.12 + variant * .06), tile * .045, -.12, .15, Math.PI * 1.8);
      ctx.stroke();
      ctx.globalAlpha *= .45;
      ctx.beginPath(); ctx.arc(nx, ny, tile * .025, 0, Math.PI * 2); ctx.fill();
    } else if (biome.motif === "lava") {
      ctx.moveTo(nx - tile * .13, ny - tile * .12);
      ctx.lineTo(nx - tile * .015, ny - tile * .015);
      ctx.lineTo(nx - tile * .055, ny + tile * .055);
      ctx.lineTo(nx + tile * .14, ny + tile * .14);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}


const BIOME_SURFACE_DETAIL_PROFILES = {
  strata: { pattern: "bands", accent: "#f0c18a", density: 0.34 },
  dune: { pattern: "ripple", accent: "#ffd29a", density: 0.42 },
  crystal: { pattern: "facets", accent: "#e5fcff", density: 0.38 },
  mire: { pattern: "reeds", accent: "#c5e0ad", density: 0.3 },
  lava: { pattern: "fissures", accent: "#ffd0a8", density: 0.36 }
};

export function getBiomeSurfaceDetailProfile(motif) {
  return BIOME_SURFACE_DETAIL_PROFILES[motif] || BIOME_SURFACE_DETAIL_PROFILES.strata;
}

export function shouldDrawBiomeSurfaceDetail(tileSize) {
  const tile = Number(tileSize);
  return Number.isFinite(tile) && tile >= 16;
}

function drawBiomeSurfaceDetail(ctx, motif, px, py, tile, tx, ty) {
  if (!shouldDrawBiomeSurfaceDetail(tile)) return;
  const profile = getBiomeSurfaceDetailProfile(motif);
  const seed = biomeTileNoise(tx, ty, 83);
  if (seed > profile.density) return;
  const x = px + tile * (0.18 + biomeTileNoise(tx, ty, 89) * 0.56);
  const y = py + tile * (0.2 + biomeTileNoise(tx, ty, 97) * 0.55);
  const span = tile * (0.16 + biomeTileNoise(tx, ty, 101) * 0.12);
  const variation = biomeTileNoise(tx, ty, 107);
  ctx.save();
  ctx.globalAlpha = 0.12 + variation * 0.09;
  ctx.strokeStyle = profile.accent;
  ctx.fillStyle = profile.accent;
  ctx.lineWidth = Math.max(0.65, tile * 0.012);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (profile.pattern === "bands") {
    for (let i = 0; i < 3; i++) {
      const offset = (i - 1) * tile * 0.055;
      ctx.moveTo(x - span, y + offset);
      ctx.quadraticCurveTo(x, y + offset - tile * 0.025, x + span, y + offset + tile * 0.008);
    }
    ctx.stroke();
  } else if (profile.pattern === "ripple") {
    for (let i = 0; i < 3; i++) {
      const offset = i * tile * 0.045;
      ctx.moveTo(x - span, y + offset);
      ctx.quadraticCurveTo(x - span * 0.1, y - tile * 0.045 + offset, x + span, y + offset);
    }
    ctx.stroke();
  } else if (profile.pattern === "facets") {
    ctx.moveTo(x - span * 0.55, y + tile * 0.06);
    ctx.lineTo(x - span * 0.12, y - tile * 0.08);
    ctx.lineTo(x + span * 0.22, y + tile * 0.025);
    ctx.lineTo(x + span * 0.62, y - tile * 0.055);
    ctx.moveTo(x - span * 0.12, y - tile * 0.08);
    ctx.lineTo(x + span * 0.02, y + tile * 0.1);
    ctx.stroke();
  } else if (profile.pattern === "reeds") {
    for (let i = 0; i < 3; i++) {
      const stemX = x + (i - 1) * tile * 0.045;
      ctx.moveTo(stemX, y + tile * 0.08);
      ctx.quadraticCurveTo(stemX - tile * 0.025, y, stemX + tile * 0.012, y - tile * (0.07 + variation * 0.035));
    }
    ctx.stroke();
    ctx.globalAlpha *= 0.65;
    ctx.beginPath();
    ctx.ellipse(x + span * 0.55, y + tile * 0.055, span * 0.55, tile * 0.025, -0.08, 0, Math.PI * 2);
    ctx.stroke();
  } else if (profile.pattern === "fissures") {
    ctx.moveTo(x - span * 0.8, y - tile * 0.07);
    ctx.lineTo(x - span * 0.18, y - tile * 0.012);
    ctx.lineTo(x - span * 0.34, y + tile * 0.055);
    ctx.lineTo(x + span * 0.72, y + tile * 0.1);
    ctx.stroke();
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = Math.max(0.5, tile * 0.006);
    ctx.strokeStyle = "#ff754d";
    ctx.beginPath();
    ctx.moveTo(x - span * 0.8, y - tile * 0.07);
    ctx.lineTo(x - span * 0.18, y - tile * 0.012);
    ctx.lineTo(x - span * 0.34, y + tile * 0.055);
    ctx.stroke();
  }
  drawBiomeSurfaceDetail(ctx, biome.motif, px, py, tile, tx, ty);
  ctx.restore();
}

const BIOME_PROP_HIGHLIGHTS = {
  strata: "#f0c18a",
  dune: "#ffd29a",
  crystal: "#e5fcff",
  mire: "#c5e0ad",
  lava: "#ffd0a8"
};

export function getBiomePropHighlight(motif) {
  return BIOME_PROP_HIGHLIGHTS[motif] || BIOME_PROP_HIGHLIGHTS.strata;
}

function drawBiomePropLighting(ctx, motif, cx, cy, tile) {
  const highlight = getBiomePropHighlight(motif);
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "rgba(5, 9, 14, 0.8)";
  ctx.beginPath();
  ctx.ellipse(cx + tile * 0.025, cy + tile * 0.14, tile * 0.24, tile * 0.085, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.68;
  ctx.strokeStyle = highlight;
  ctx.lineWidth = Math.max(0.8, tile * 0.018);
  ctx.lineCap = "round";
  ctx.beginPath();
  if (motif === "crystal") {
    ctx.moveTo(cx - tile * 0.16, cy - tile * 0.08);
    ctx.lineTo(cx - tile * 0.13, cy - tile * 0.32);
    ctx.moveTo(cx + tile * 0.015, cy - tile * 0.12);
    ctx.lineTo(cx + tile * 0.015, cy - tile * 0.3);
  } else if (motif === "mire") {
    ctx.moveTo(cx - tile * 0.18, cy + tile * 0.025);
    ctx.quadraticCurveTo(cx - tile * 0.02, cy - tile * 0.08, cx + tile * 0.12, cy + tile * 0.015);
  } else if (motif === "lava") {
    ctx.moveTo(cx - tile * 0.12, cy - tile * 0.13);
    ctx.lineTo(cx - tile * 0.015, cy - tile * 0.005);
  } else {
    ctx.moveTo(cx - tile * 0.15, cy - tile * 0.1);
    ctx.quadraticCurveTo(cx - tile * 0.02, cy - tile * 0.22, cx + tile * 0.11, cy - tile * 0.07);
  }
  ctx.stroke();
  ctx.restore();
}

const BIOME_LANDMARK_PROFILES = {
  rustlands: { base: "#4b3024", edge: "#d5a06b", glow: "rgba(214, 143, 83, .16)" },
  copper_dunes: { base: "#62351f", edge: "#ffd08a", glow: "rgba(255, 176, 91, .2)" },
  silicon_highlands: { base: "#173d4d", edge: "#b9f4ff", glow: "rgba(99, 220, 255, .2)" },
  carbon_basin: { base: "#1d332b", edge: "#c5e5a9", glow: "rgba(158, 212, 139, .16)" },
  volcanic_rift: { base: "#3d2020", edge: "#ff9b69", glow: "rgba(255, 91, 52, .22)" }
};

export function getBiomeLandmarkProfile(biomeId) {
  return BIOME_LANDMARK_PROFILES[biomeId] || BIOME_LANDMARK_PROFILES.rustlands;
}

function drawBiomeLandmark(ctx, biomeId, x, y, tile, time) {
  const cx = (x + 0.5) * tile;
  const cy = (y + 0.5) * tile;
  const pulse = (Math.sin(time * 0.8 + x * 0.6 + y * 0.35) + 1) * 0.5;
  const profile = getBiomeLandmarkProfile(biomeId);
  ctx.save();
  ctx.translate(cx, cy);
  // Landmarks read as large, grounded world features rather than flat stamps.
  ctx.fillStyle = "rgba(3, 8, 13, .48)";
  ctx.beginPath();
  ctx.ellipse(tile * 0.035, tile * 0.27, tile * 0.78, tile * 0.22, -0.035, 0, Math.PI * 2);
  ctx.fill();
  const aura = ctx.createRadialGradient(0, tile * 0.02, tile * 0.08, 0, tile * 0.02, tile * 0.78);
  aura.addColorStop(0, profile.glow);
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.55 + pulse * 0.18;
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(0, tile * 0.04, tile * 0.78, tile * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // A low, biome-specific plinth separates landmark silhouettes from flat terrain.
  ctx.fillStyle = profile.base;
  ctx.strokeStyle = profile.edge;
  ctx.lineWidth = Math.max(1, tile * 0.024);
  ctx.beginPath();
  if (biomeId === "silicon_highlands") {
    ctx.moveTo(-tile * .66, tile * .2); ctx.lineTo(-tile * .42, tile * .38);
    ctx.lineTo(tile * .46, tile * .38); ctx.lineTo(tile * .68, tile * .16);
    ctx.lineTo(tile * .42, tile * .04); ctx.lineTo(-tile * .44, tile * .04);
  } else if (biomeId === "volcanic_rift") {
    ctx.moveTo(-tile * .72, tile * .18); ctx.lineTo(-tile * .48, tile * .39);
    ctx.lineTo(tile * .52, tile * .39); ctx.lineTo(tile * .72, tile * .13);
    ctx.lineTo(tile * .18, tile * .02); ctx.lineTo(-tile * .42, tile * .05);
  } else {
    ctx.ellipse(0, tile * .2, tile * .7, tile * .2, 0, 0, Math.PI * 2);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = .34;
  ctx.strokeStyle = profile.edge;
  ctx.beginPath();
  ctx.moveTo(-tile * .48, tile * .23); ctx.lineTo(tile * .45, tile * .23);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(1, tile * 0.035);
  ctx.strokeStyle = "rgba(10, 15, 22, 0.72)";
  if (biomeId === "rustlands") {
    ctx.fillStyle = "#795039";
    ctx.beginPath();
    ctx.moveTo(-tile * 0.72, tile * 0.28); ctx.lineTo(-tile * 0.56, -tile * 0.42);
    ctx.lineTo(-tile * 0.18, -tile * 0.66); ctx.lineTo(tile * 0.18, -tile * 0.38);
    ctx.lineTo(tile * 0.62, -tile * 0.48); ctx.lineTo(tile * 0.76, tile * 0.3);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#c18a57"; ctx.beginPath();
    ctx.moveTo(-tile * 0.52, -tile * 0.02); ctx.lineTo(tile * 0.57, -tile * 0.02);
    ctx.moveTo(-tile * 0.62, tile * 0.19); ctx.lineTo(tile * 0.65, tile * 0.19); ctx.stroke();
  } else if (biomeId === "copper_dunes") {
    ctx.fillStyle = "#a85d32";
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * tile * 0.08, tile * 0.34);
      ctx.quadraticCurveTo(side * tile * 0.25, -tile * 0.78, side * tile * 0.67, -tile * 0.2);
      ctx.quadraticCurveTo(side * tile * 0.42, -tile * 0.05, side * tile * 0.24, tile * 0.34);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = "#f0ae69"; ctx.beginPath();
    ctx.moveTo(-tile * 0.54, tile * 0.2); ctx.quadraticCurveTo(0, tile * 0.02, tile * 0.55, tile * 0.2); ctx.stroke();
  } else if (biomeId === "silicon_highlands") {
    ctx.fillStyle = "rgba(82, 178, 205, 0.58)";
    const spire = (sx, h, w) => {
      ctx.beginPath(); ctx.moveTo(sx, -h); ctx.lineTo(sx + w * 0.5, -h * 0.18);
      ctx.lineTo(sx + w * 0.32, tile * 0.34); ctx.lineTo(sx - w * 0.32, tile * 0.34);
      ctx.lineTo(sx - w * 0.5, -h * 0.18); ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    spire(-tile * 0.28, tile * 0.86, tile * 0.48); spire(tile * 0.22, tile * 0.62, tile * 0.38);
    ctx.strokeStyle = "rgba(218, 250, 255, 0.8)"; ctx.beginPath();
    ctx.moveTo(-tile * 0.28, -tile * 0.78); ctx.lineTo(-tile * 0.28, tile * 0.1); ctx.stroke();
  } else if (biomeId === "carbon_basin") {
    ctx.fillStyle = "#293d38"; ctx.beginPath();
    ctx.ellipse(0, tile * 0.18, tile * 0.68, tile * 0.3, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#9eaf8c"; ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(i * tile * 0.17, tile * 0.16);
      ctx.quadraticCurveTo(i * tile * 0.22, -tile * (0.25 + (i % 2) * 0.08), i * tile * 0.3, -tile * 0.58);
    }
    ctx.stroke(); ctx.globalAlpha = 0.22 + pulse * 0.14; ctx.fillStyle = "#c3e3ad";
    ctx.beginPath(); ctx.arc(tile * 0.04, -tile * 0.24, tile * 0.18, 0, Math.PI * 2); ctx.fill();
  } else if (biomeId === "volcanic_rift") {
    ctx.fillStyle = "#33272b"; ctx.beginPath();
    ctx.moveTo(-tile * 0.68, tile * 0.34); ctx.lineTo(-tile * 0.46, -tile * 0.32);
    ctx.lineTo(-tile * 0.12, -tile * 0.82); ctx.lineTo(tile * 0.18, -tile * 0.42);
    ctx.lineTo(tile * 0.48, -tile * 0.58); ctx.lineTo(tile * 0.7, tile * 0.34);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.48 + pulse * 0.22; ctx.strokeStyle = "#ff8958"; ctx.lineWidth = tile * 0.075;
    ctx.beginPath(); ctx.moveTo(-tile * 0.12, -tile * 0.58);
    ctx.lineTo(tile * 0.02, -tile * 0.12); ctx.lineTo(-tile * 0.1, tile * 0.28); ctx.stroke();
  }
  // Fine authored accents give each landmark a recognizable material language.
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = profile.edge;
  ctx.fillStyle = profile.edge;
  ctx.lineWidth = Math.max(1, tile * .018);
  ctx.globalAlpha = .72;
  if (biomeId === "rustlands") {
    // Industrial ruins: exposed rivets and a pair of weathered support braces.
    for (const px of [-.48, .48]) {
      ctx.beginPath(); ctx.arc(tile * px, tile * .12, tile * .035, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(-tile * .4, tile * .24); ctx.lineTo(-tile * .16, -tile * .24);
    ctx.moveTo(tile * .34, tile * .2); ctx.lineTo(tile * .14, -tile * .18); ctx.stroke();
  } else if (biomeId === "copper_dunes") {
    // Wind-cut dune bands with a bright sunward crest.
    for (let band = 0; band < 3; band++) {
      ctx.globalAlpha = .22 + band * .1;
      ctx.beginPath(); ctx.ellipse(0, tile * (.12 + band * .075), tile * (.34 + band * .12), tile * .07, -.04, .08, Math.PI - .08); ctx.stroke();
    }
  } else if (biomeId === "silicon_highlands") {
    // Crystal facets catch the cold light on alternating faces.
    ctx.beginPath(); ctx.moveTo(-tile * .28, -tile * .78); ctx.lineTo(-tile * .06, -tile * .2);
    ctx.lineTo(-tile * .28, tile * .12); ctx.moveTo(tile * .22, -tile * .54);
    ctx.lineTo(tile * .04, -tile * .08); ctx.stroke();
    ctx.globalAlpha = .35 + pulse * .3;
    ctx.beginPath(); ctx.arc(-tile * .28, -tile * .52, tile * .045, 0, Math.PI * 2); ctx.fill();
  } else if (biomeId === "carbon_basin") {
    // Bioluminescent seed pods along the swamp growth.
    for (const [px, py] of [[-.36, -.22], [.34, -.34], [.16, -.56]]) {
      ctx.globalAlpha = .42 + pulse * .28;
      ctx.beginPath(); ctx.arc(tile * px, tile * py, tile * .035, 0, Math.PI * 2); ctx.fill();
    }
  } else if (biomeId === "volcanic_rift") {
    // Ember vents pulse around the cooled basalt rim.
    ctx.globalAlpha = .35 + pulse * .35;
    for (const [px, py] of [[-.42, .04], [.38, .12], [.12, -.28]]) {
      ctx.beginPath(); ctx.arc(tile * px, tile * py, tile * .045, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  // Shared lit footing and a restrained pulse tie the landmark into the biome lighting.
  ctx.globalAlpha = 0.42 + pulse * 0.16;
  ctx.strokeStyle = profile.edge;
  ctx.lineWidth = Math.max(1, tile * 0.022);
  ctx.beginPath();
  ctx.ellipse(0, tile * 0.25, tile * 0.66, tile * 0.16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}


function drawBiomeFieldEventAtmosphere(ctx, biomeId, width, height, time, remaining) {
  const profile = getBiomeFieldEventVisualProfile(biomeId);
  if (!profile || !(remaining > 0)) return;
  const intensity = Math.min(1, Math.max(0, remaining / 8));
  const wrap = (value, size) => ((value % size) + size) % size;
  ctx.save();
  const glow = ctx.createRadialGradient(width * 0.52, height * 0.52, 0, width * 0.52, height * 0.52, Math.max(width, height) * 0.72);
  glow.addColorStop(0, profile.glow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.55 + intensity * 0.45;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < profile.density; i++) {
    const seed = i * 91.73;
    const phase = time * (profile.motion === "sweeping" ? 0.34 : profile.motion === "falling" ? 0.2 : 0.13) + seed;
    const x = wrap(seed * 4.7 + phase * (profile.motion === "sweeping" ? width * 0.22 : 13), width);
    const y = wrap(seed * 7.1 + (profile.motion === "falling" ? time * 34 : profile.motion === "embers" ? -time * 24 : Math.sin(phase) * 20), height);
    const pulse = 0.38 + (Math.sin(time * 2.2 + i * 1.7) + 1) * 0.22;
    const size = 1.1 + (i % 3) * 0.65;
    ctx.globalAlpha = pulse * (0.45 + intensity * 0.45);
    ctx.strokeStyle = profile.color;
    ctx.fillStyle = profile.color;
    ctx.lineWidth = 1.15;
    if (profile.motion === "resonance") {
      const r = size * (1.4 + (Math.sin(time * 3 + i) + 1) * 0.8);
      ctx.beginPath(); ctx.moveTo(x, y - r * 2); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 2); ctx.lineTo(x - r, y); ctx.closePath(); ctx.stroke();
    } else if (profile.motion === "bubbling") {
      ctx.beginPath(); ctx.arc(x, y, size * (1 + pulse), 0, Math.PI * 2); ctx.stroke();
    } else if (profile.motion === "sweeping") {
      ctx.beginPath(); ctx.moveTo(x - size * 4, y + size); ctx.quadraticCurveTo(x, y - size, x + size * 4, y); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(x, y - size * 2); ctx.lineTo(x + size * 0.6, y + size * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, size * 0.65, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

const BIOME_ATMOSPHERE_PROFILES = {
  rustlands: { glow: "rgba(201, 126, 70, 0.075)", haze: "rgba(125, 75, 43, 0.035)" },
  copper_dunes: { glow: "rgba(238, 151, 77, 0.085)", haze: "rgba(173, 101, 48, 0.045)" },
  silicon_highlands: { glow: "rgba(113, 207, 238, 0.085)", haze: "rgba(74, 139, 173, 0.04)" },
  carbon_basin: { glow: "rgba(143, 180, 139, 0.075)", haze: "rgba(66, 104, 79, 0.045)" },
  volcanic_rift: { glow: "rgba(255, 104, 64, 0.09)", haze: "rgba(130, 45, 37, 0.05)" }
};

const FOG_BOUNDARY_PROFILES = Object.freeze({
  rustlands: { edge: "rgba(224, 153, 94, 0.46)", glow: "rgba(211, 133, 75, 0.16)" },
  copper_dunes: { edge: "rgba(246, 184, 112, 0.5)", glow: "rgba(235, 151, 74, 0.19)" },
  silicon_highlands: { edge: "rgba(139, 226, 247, 0.52)", glow: "rgba(94, 197, 232, 0.2)" },
  carbon_basin: { edge: "rgba(166, 207, 159, 0.48)", glow: "rgba(105, 157, 116, 0.18)" },
  volcanic_rift: { edge: "rgba(255, 139, 99, 0.52)", glow: "rgba(237, 88, 59, 0.2)" }
});

export function getFogBoundaryProfile(biomeId) {
  return FOG_BOUNDARY_PROFILES[biomeId] || FOG_BOUNDARY_PROFILES.rustlands;
}

export function getBiomeAtmosphereProfile(biomeId) {
  return BIOME_ATMOSPHERE_PROFILES[biomeId] || BIOME_ATMOSPHERE_PROFILES.rustlands;
}

function drawBiomeAtmosphere(ctx, biomeId, width, height, time, weather = "clear") {
  // Malý počet deterministických častíc vytvára pohyb bez alokovania particle objektov.
  const count = 12;
  const wind = weather === "storm" ? 1.65 : weather === "wind" ? 1.35 : weather === "rain" ? 0.82 : 1;
  const wrap = (value, size) => ((value % size) + size) % size;
  const profile = getBiomeAtmosphereProfile(biomeId);
  ctx.save();

  // Jemný farebný bloom a vzdialený opar dávajú každému sektoru vlastnú náladu.
  // Vrstvy sú nízko kontrastné, aby neznižovali čitateľnosť strojov ani ložísk.
  const weatherBoost = weather === "storm" ? 1.22 : weather === "rain" ? 1.1 : 1;
  const glow = ctx.createRadialGradient(
    width * 0.5, height * 0.48, Math.min(width, height) * 0.04,
    width * 0.5, height * 0.48, Math.max(width, height) * 0.78
  );
  glow.addColorStop(0, profile.glow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = weatherBoost;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const haze = ctx.createLinearGradient(0, 0, 0, height);
  haze.addColorStop(0, profile.haze);
  haze.addColorStop(0.58, "rgba(0,0,0,0)");
  haze.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = weather === "storm" ? 1.25 : 1;
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.15;
  for (let i = 0; i < count; i++) {
    const seed = i * 137.5;
    const shimmer = 0.38 + (Math.sin(time * 1.4 + i * 2.1) + 1) * 0.2;
    const horizontal = biomeId === "copper_dunes" ? 25 : biomeId === "carbon_basin" ? 4 : 10;
    const vertical = biomeId === "volcanic_rift" || biomeId === "carbon_basin" ? -9 : 5;
    const x = wrap(seed * 3.17 + time * horizontal * wind, width + 36) - 18;
    const y = wrap(seed * 5.73 + Math.sin(time * 0.35 + i) * 13 + time * vertical, height + 36) - 18;
    const size = 0.8 + (i % 3) * 0.45;
    ctx.globalAlpha = shimmer;
    if (biomeId === "rustlands") {
      // Jemný železitý prach.
      ctx.fillStyle = "#d99a62";
      ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
    } else if (biomeId === "copper_dunes") {
      // Piesok sa pohybuje výraznejšie vodorovne.
      ctx.strokeStyle = "#e7ad70";
      ctx.beginPath(); ctx.moveTo(x - 5 - size * 2, y + 2); ctx.quadraticCurveTo(x, y - 2, x + 7 + size * 2, y); ctx.stroke();
    } else if (biomeId === "silicon_highlands") {
      // Kryštálové odlesky pomaly pulzujú.
      const sparkle = 1 + (Math.sin(time * 2.1 + i) + 1) * 0.8;
      ctx.strokeStyle = "#b8f4ff";
      ctx.beginPath(); ctx.moveTo(x, y - sparkle * 2); ctx.lineTo(x + sparkle, y); ctx.lineTo(x, y + sparkle * 2); ctx.lineTo(x - sparkle, y); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = "#e0fbff"; ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    } else if (biomeId === "carbon_basin") {
      // Bioluminiscenčné spóry stúpajú z mokradí.
      ctx.fillStyle = "#b7d3a2";
      ctx.beginPath(); ctx.arc(x, y, size + 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = shimmer * 0.22;
      ctx.beginPath(); ctx.arc(x, y, size * 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (biomeId === "volcanic_rift") {
      // Žeravé úlomky stúpajú od lávových prieduchov.
      ctx.strokeStyle = "#ff956b";
      ctx.beginPath(); ctx.moveTo(x - size * 2, y + 2); ctx.quadraticCurveTo(x, y - 2.5, x + size * 2, y); ctx.stroke();
      ctx.fillStyle = "#ffd0a8"; ctx.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
    }
  }
  ctx.restore();
}

export function renderGame(ctx, state, vw, vh, graphicsSettings = {}) {
  const animationTime = performance.now() * 0.001;
  floatingActionButtons.length = 0;
  const tile = getTileSize(state, vw, vh);
  const ox = vw / 2 - (state.camera?.x || 0) * tile;
  const oy = vh / 2 - (state.camera?.y || 0) * tile;

  ctx.fillStyle = "#0b0f17";
  ctx.fillRect(0, 0, vw, vh);

  const mapSize = state?.mapSize || MAP_SIZE;
  const minTx = Math.max(0, Math.floor(-ox / tile) - 1);
  const maxTx = Math.min(mapSize - 1, Math.ceil((vw - ox) / tile) + 1);
  const minTy = Math.max(0, Math.floor(-oy / tile) - 1);
  const maxTy = Math.min(mapSize - 1, Math.ceil((vh - oy) / tile) + 1);

  // Predpočítané polia ložísk: bez opakovaného prechádzania všetkých ložísk pre každú dlaždicu.
  const depositInfluence = new Map();
  const trackedDepositItems = ["iron_ore", "copper_ore", "silicon_ore", "oil", "titanium", "crystal", "uranium", "nickel_ore", "malachite", "prism_shard", "sulfur_crystal", "geothermal_core"];
  for (const item of trackedDepositItems) depositInfluence.set(item, new Set());
  for (const dep of state.deposits || []) {
    const field = depositInfluence.get(dep.item);
    if (!field) continue;
    const radius = dep.item === "oil" ? 2 : 1;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= radius) field.add(`${dep.x + dx},${dep.y + dy}`);
      }
    }
  }
  const hasDepositInfluence = (item, x, y) => depositInfluence.get(item)?.has(`${x},${y}`) || false;
  // Výrazné dekorácie nechávajú okolo ložísk a ruín čistý priestor, aby sa nestrácali v teréne.
  const decorationClearance = getBiomeDecorationClearanceTiles(state.deposits, state.ruins);
  const isLandmarkClearance = (x, y) => decorationClearance.has(`${x},${y}`);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const unlocked = isTileUnlocked(state, tx, ty);
      const px = ox + tx * tile;
      const py = oy + ty * tile;
      const region = getBiomeRegionAt(state.planetId, tx, ty);
      const biome = region?.biome ? PLANETS[state.planetId]?.biomes?.[region.biome] : null;
      // Keep the construction grid invisible: use one continuous biome base tone.
      ctx.fillStyle = unlocked ? biome?.base || "#172030" : "#0e131d";
      ctx.fillRect(px, py, tile, tile);
      if (unlocked && biome) {
        drawBiomeTerrainAtlas(ctx, biome.motif, px, py, tile, tx, ty);
        drawBiomeTileSurface(ctx, biome, px, py, tile, tx, ty);
      }
      if (unlocked && biome && region?.biome) drawBiomeTransition(ctx, region.biome, biome, px, py, tile, tx, ty, state);
      if (unlocked && biome && ((tx * 3 + ty * 5) % 4 === 0)) {
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = biome.accent;
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        if (biome.motif === "dune") {
          ctx.moveTo(px + tile * 0.12, py + tile * 0.68);
          ctx.quadraticCurveTo(px + tile * 0.5, py + tile * 0.38, px + tile * 0.88, py + tile * 0.62);
          ctx.moveTo(px + tile * 0.18, py + tile * 0.82);
          ctx.quadraticCurveTo(px + tile * 0.52, py + tile * 0.58, px + tile * 0.82, py + tile * 0.76);
        } else if (biome.motif === "crystal") {
          ctx.moveTo(px + tile * 0.5, py + tile * 0.2);
          ctx.lineTo(px + tile * 0.66, py + tile * 0.58);
          ctx.lineTo(px + tile * 0.5, py + tile * 0.82);
          ctx.lineTo(px + tile * 0.34, py + tile * 0.58);
          ctx.closePath();
        } else if (biome.motif === "mire") {
          ctx.ellipse(px + tile * 0.5, py + tile * 0.55, tile * 0.24, tile * 0.12, -0.2, 0, Math.PI * 2);
        } else if (biome.motif === "lava") {
          ctx.moveTo(px + tile * 0.25, py + tile * 0.2);
          ctx.lineTo(px + tile * 0.44, py + tile * 0.48);
          ctx.lineTo(px + tile * 0.34, py + tile * 0.68);
          ctx.lineTo(px + tile * 0.72, py + tile * 0.88);
        } else {
          ctx.moveTo(px + tile * 0.2, py + tile * 0.36);
          ctx.lineTo(px + tile * 0.8, py + tile * 0.36);
          ctx.moveTo(px + tile * 0.3, py + tile * 0.68);
          ctx.lineTo(px + tile * 0.7, py + tile * 0.68);
        }
        ctx.stroke();
        ctx.restore();
      }

      const activeFieldEvent = BIOME_FIELD_EVENTS[state.biomeEvents?.activeBiome];
      if (unlocked && activeFieldEvent && region?.biome === state.biomeEvents.activeBiome) {
        ctx.save();
        const pulse = (Math.sin(animationTime * 2.8 + tx * 0.7 + ty * 0.45) + 1) * 0.5;
        ctx.globalAlpha = 0.12 + pulse * 0.16;
        ctx.fillStyle = biome?.accent || "#67e8f9";
        ctx.fillRect(px + tile * 0.08, py + tile * 0.08, tile * 0.84, tile * 0.84);
        ctx.globalAlpha = 0.35 + pulse * 0.3;
        ctx.strokeStyle = biome?.accent || "#67e8f9";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.arc(px + tile * 0.5, py + tile * 0.5, tile * (0.18 + pulse * 0.12), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Špeciálne povrchy biómov používajú rovnaké vzory ako pohybová simulácia.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "strata" && ((tx * 5 + ty * 3) % 13 === 0)) {
        ctx.save();
        const glint = (Math.sin(animationTime * 1.15 + tx * 0.48 + ty * 0.29) + 1) * 0.5;
        ctx.globalAlpha = 0.28 + glint * 0.28;
        ctx.strokeStyle = "#d6a56c";
        ctx.lineWidth = Math.max(1.5, tile * 0.055);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.18, py + tile * 0.42);
        ctx.lineTo(px + tile * 0.82, py + tile * 0.42);
        ctx.moveTo(px + tile * 0.24, py + tile * 0.62);
        ctx.lineTo(px + tile * 0.76, py + tile * 0.62);
        ctx.stroke();
        ctx.restore();
      }
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "dune" && ((tx * 3 + ty * 5) % 8 === 0)) {
        ctx.save();
        const windPhase = (animationTime * 0.42 + tx * 0.31 + ty * 0.17) % 1;
        const windShift = (windPhase - 0.5) * tile * 0.18;
        ctx.globalAlpha = 0.26 + (Math.sin(animationTime * 1.4 + tx * 0.6 + ty * 0.35) + 1) * 0.08;
        ctx.strokeStyle = "#f4b56b";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.08 + windShift, py + tile * 0.32);
        ctx.quadraticCurveTo(px + tile * 0.48 + windShift, py + tile * 0.18, px + tile * 0.92 + windShift, py + tile * 0.32);
        ctx.moveTo(px + tile * 0.02 - windShift, py + tile * 0.68);
        ctx.quadraticCurveTo(px + tile * 0.5 - windShift, py + tile * 0.54, px + tile * 0.84 - windShift, py + tile * 0.68);
        ctx.stroke();
        ctx.restore();
      }
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "crystal" && ((tx * 11 + ty * 7) % 10 === 0)) {
        ctx.save();
        // Pomalý pulz kryštálových žíl; jediný časový vzor na rámec, bez časticových objektov.
        ctx.globalAlpha = 0.22 + (Math.sin(animationTime * 1.8 + tx * 0.7 + ty * 0.45) + 1) * 0.07;
        ctx.strokeStyle = "#a5f3fc";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.arc(px + tile * 0.5, py + tile * 0.5, tile * 0.28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Mäkké rašeliniská v uhoľnej panve sú rovnakým deterministickým vzorom ako pohybový postih.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "mire" && ((tx * 7 + ty * 11) % 9 === 0)) {
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = "#182b29";
        ctx.strokeStyle = "#a0b7a0";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        ctx.ellipse(px + tile * 0.5, py + tile * 0.56, tile * 0.34, tile * 0.2, -0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome && ((tx * 19 + ty * 23) % 17 === 0) &&
        !hasDepositInfluence("iron_ore", tx, ty) &&
        !hasDepositInfluence("oil", tx, ty)) {
        drawBiomeVegetation(ctx, biome.motif, px, py, tile, tx, ty, animationTime);
      }

      // Charakteristické drobné objekty biómu: deterministické a lacné na vykreslenie.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome && ((tx * 17 + ty * 11) % 11 === 0)) {
        const seed = (tx * 7 + ty * 13) % 3;
        const cx = px + tile * (0.32 + seed * 0.16);
        const cy = py + tile * (0.38 + ((tx + ty) % 2) * 0.2);
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = biome.accent;
        ctx.strokeStyle = "rgba(8, 12, 20, 0.55)";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        if (biome.motif === "strata") {
          // Zvetralé železité výstupky a vrstvené ryhy planiny.
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.2, cy + tile * 0.13);
          ctx.lineTo(cx - tile * 0.12, cy - tile * 0.12);
          ctx.lineTo(cx + tile * 0.03, cy - tile * 0.2);
          ctx.lineTo(cx + tile * 0.2, cy + tile * 0.1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.12, cy + tile * 0.02);
          ctx.lineTo(cx + tile * 0.11, cy + tile * 0.02);
          ctx.stroke();
        } else if (biome.motif === "dune") {
          // Vetrom ohladené medené skalné hrebene.
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.25, cy + tile * 0.12);
          ctx.quadraticCurveTo(cx - tile * 0.08, cy - tile * 0.22, cx + tile * 0.02, cy - tile * 0.02);
          ctx.quadraticCurveTo(cx + tile * 0.14, cy - tile * 0.16, cx + tile * 0.25, cy + tile * 0.12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.14, cy + tile * 0.15);
          ctx.quadraticCurveTo(cx + tile * 0.02, cy + tile * 0.04, cx + tile * 0.18, cy + tile * 0.15);
          ctx.stroke();
        } else if (biome.motif === "crystal") {
          // Zhluky troch kryštálových ihiel vytvárajú siluetu kremíkových výšin.
          const drawSpire = (sx, sy, height, width) => {
            ctx.beginPath();
            ctx.moveTo(sx, sy - height);
            ctx.lineTo(sx + width * 0.5, sy - height * 0.24);
            ctx.lineTo(sx + width * 0.34, sy);
            ctx.lineTo(sx - width * 0.34, sy);
            ctx.lineTo(sx - width * 0.5, sy - height * 0.24);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          };
          drawSpire(cx, cy + tile * 0.16, tile * 0.43, tile * 0.2);
          drawSpire(cx - tile * 0.16, cy + tile * 0.19, tile * 0.25, tile * 0.13);
          drawSpire(cx + tile * 0.17, cy + tile * 0.19, tile * 0.3, tile * 0.14);
          ctx.fillStyle = "rgba(224, 251, 255, 0.72)";
          ctx.fillRect(cx - tile * 0.018, cy - tile * 0.2, tile * 0.035, tile * 0.25);
        } else if (biome.motif === "mire") {
          ctx.beginPath();
          ctx.ellipse(cx, cy + tile * 0.08, tile * 0.23, tile * 0.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.08, cy + tile * 0.02);
          ctx.lineTo(cx - tile * 0.13, cy - tile * 0.22);
          ctx.moveTo(cx + tile * 0.04, cy + tile * 0.02);
          ctx.lineTo(cx + tile * 0.12, cy - tile * 0.19);
          ctx.stroke();
        } else if (biome.motif === "lava") {
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.18, cy - tile * 0.2);
          ctx.lineTo(cx - tile * 0.03, cy - tile * 0.02);
          ctx.lineTo(cx - tile * 0.1, cy + tile * 0.11);
          ctx.lineTo(cx + tile * 0.17, cy + tile * 0.25);
          ctx.stroke();
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = tile * 0.12;
          ctx.stroke();
        } else {
          ctx.fillRect(cx - tile * 0.18, cy - tile * 0.12, tile * 0.3, tile * 0.22);
          ctx.strokeRect(cx - tile * 0.18, cy - tile * 0.12, tile * 0.3, tile * 0.22);
          ctx.fillStyle = "rgba(245, 158, 11, 0.65)";
          ctx.fillRect(cx - tile * 0.1, cy - tile * 0.18, tile * 0.08, tile * 0.08);
        }
        drawBiomePropLighting(ctx, biome.motif, cx, cy, tile);
        ctx.restore();
      }

      // Rare, low-profile geological formations give each biome a readable
      // large-scale silhouette. They are ground decoration only: no collision,
      // resource changes, or extra simulation objects.
      const formationSeed = (tx * 37 + ty * 61 + tx * ty * 7) % 67;
      const nearAnyDeposit = trackedDepositItems.some((item) => hasDepositInfluence(item, tx, ty));
      if (unlocked && biome && shouldDrawBiomeFormation(tile, formationSeed, nearAnyDeposit, isLandmarkClearance(tx, ty))) {
        const fx = px + tile * (0.5 + (((tx * 13 + ty * 5) % 5) - 2) * 0.035);
        const fy = py + tile * (0.56 + (((tx * 3 + ty * 17) % 5) - 2) * 0.025);
        const width = tile * (0.62 + ((tx + ty) % 3) * 0.07);
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = biome.accent;
        ctx.strokeStyle = "rgba(5, 10, 17, 0.62)";
        ctx.lineWidth = Math.max(1, tile * 0.022);
        if (biome.motif === "strata") {
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.5, fy + tile * 0.13);
          ctx.lineTo(fx - width * 0.38, fy - tile * 0.12);
          ctx.lineTo(fx - width * 0.08, fy - tile * 0.25);
          ctx.lineTo(fx + width * 0.42, fy - tile * 0.04);
          ctx.lineTo(fx + width * 0.5, fy + tile * 0.14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.globalAlpha = 0.34;
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.34, fy + tile * 0.015);
          ctx.lineTo(fx + width * 0.34, fy + tile * 0.015);
          ctx.stroke();
        } else if (biome.motif === "dune") {
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.52, fy + tile * 0.12);
          ctx.quadraticCurveTo(fx - width * 0.2, fy - tile * 0.3, fx + width * 0.08, fy - tile * 0.08);
          ctx.quadraticCurveTo(fx + width * 0.35, fy - tile * 0.24, fx + width * 0.52, fy + tile * 0.12);
          ctx.quadraticCurveTo(fx, fy + tile * 0.27, fx - width * 0.52, fy + tile * 0.12);
          ctx.fill();
          ctx.stroke();
        } else if (biome.motif === "crystal") {
          const spire = (x, height, halfWidth) => {
            ctx.beginPath();
            ctx.moveTo(x, fy - height);
            ctx.lineTo(x + halfWidth * 0.48, fy - height * 0.18);
            ctx.lineTo(x + halfWidth * 0.3, fy + tile * 0.12);
            ctx.lineTo(x - halfWidth * 0.3, fy + tile * 0.12);
            ctx.lineTo(x - halfWidth * 0.48, fy - height * 0.18);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          };
          spire(fx, tile * 0.42, tile * 0.22);
          spire(fx - tile * 0.2, tile * 0.27, tile * 0.15);
          spire(fx + tile * 0.2, tile * 0.31, tile * 0.16);
          ctx.globalAlpha = 0.46;
          ctx.strokeStyle = "#e0fbff";
          ctx.beginPath();
          ctx.moveTo(fx, fy - tile * 0.36);
          ctx.lineTo(fx, fy + tile * 0.02);
          ctx.stroke();
        } else if (biome.motif === "mire") {
          ctx.beginPath();
          ctx.ellipse(fx, fy + tile * 0.06, width * 0.5, tile * 0.2, -0.08, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.globalAlpha = 0.24;
          ctx.fillStyle = "#172d2a";
          ctx.beginPath();
          ctx.ellipse(fx + width * 0.12, fy + tile * 0.04, width * 0.2, tile * 0.075, 0.12, 0, Math.PI * 2);
          ctx.fill();
        } else if (biome.motif === "lava") {
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.5, fy + tile * 0.08);
          ctx.lineTo(fx - width * 0.32, fy - tile * 0.2);
          ctx.lineTo(fx + width * 0.08, fy - tile * 0.27);
          ctx.lineTo(fx + width * 0.48, fy - tile * 0.02);
          ctx.lineTo(fx + width * 0.34, fy + tile * 0.16);
          ctx.lineTo(fx - width * 0.22, fy + tile * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.globalAlpha = 0.4;
          ctx.strokeStyle = "#fb784a";
          ctx.lineWidth = Math.max(1, tile * 0.035);
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.12, fy - tile * 0.12);
          ctx.lineTo(fx + width * 0.02, fy + tile * 0.02);
          ctx.lineTo(fx - width * 0.04, fy + tile * 0.13);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "lava" && !state.research?.unlocked?.thermal_suit && ((tx * 5 + ty * 3) % 4 === 0)) {
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = "#fb784a";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.18, py + tile * 0.38);
        ctx.quadraticCurveTo(px + tile * 0.34, py + tile * 0.18, px + tile * 0.48, py + tile * 0.38);
        ctx.moveTo(px + tile * 0.52, py + tile * 0.58);
        ctx.quadraticCurveTo(px + tile * 0.68, py + tile * 0.38, px + tile * 0.84, py + tile * 0.58);
        ctx.stroke();
        ctx.restore();
      }

      // Železné, medené a kremíkové polia majú vlastné povrchové signály pri strategických ložiskách.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "strata" && hasDepositInfluence("iron_ore", tx, ty)) {
        ctx.save();
        ctx.globalAlpha = 0.48;
        ctx.strokeStyle = "#e0b27d";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.22, py + tile * 0.34);
        ctx.lineTo(px + tile * 0.42, py + tile * 0.24);
        ctx.lineTo(px + tile * 0.72, py + tile * 0.34);
        ctx.moveTo(px + tile * 0.28, py + tile * 0.72);
        ctx.lineTo(px + tile * 0.68, py + tile * 0.72);
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "dune" && hasDepositInfluence("copper_ore", tx, ty)) {
        ctx.save();
        ctx.globalAlpha = 0.46;
        ctx.fillStyle = "rgba(244, 181, 107, 0.16)";
        ctx.strokeStyle = "#f4b56b";
        ctx.lineWidth = Math.max(1, tile * 0.03);
        ctx.beginPath();
        ctx.ellipse(px + tile * 0.5, py + tile * 0.52, tile * 0.3, tile * 0.2, -0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.32, py + tile * 0.48);
        ctx.quadraticCurveTo(px + tile * 0.5, py + tile * 0.34, px + tile * 0.7, py + tile * 0.49);
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "crystal" && hasDepositInfluence("silicon_ore", tx, ty)) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = "#a5f3fc";
        ctx.fillStyle = "rgba(165, 243, 252, 0.12)";
        ctx.lineWidth = Math.max(1, tile * 0.03);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.5, py + tile * 0.16);
        ctx.lineTo(px + tile * 0.72, py + tile * 0.52);
        ctx.lineTo(px + tile * 0.5, py + tile * 0.82);
        ctx.lineTo(px + tile * 0.28, py + tile * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Ropné priesaky a termálne prieduchy zvýrazňujú strategické polia bez ďalších particle slučiek.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "mire" && hasDepositInfluence("oil", tx, ty)) {
        ctx.save();
        const seepPulse = (Math.sin(animationTime * 1.05 + tx * 0.37 + ty * 0.61) + 1) * 0.5;
        ctx.globalAlpha = 0.42 + seepPulse * 0.14;
        ctx.fillStyle = "#111c1b";
        ctx.strokeStyle = "#b5d7a8";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        ctx.ellipse(px + tile * 0.5, py + tile * 0.52, tile * 0.3, tile * 0.17, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 0.2 + seepPulse * 0.22;
        ctx.strokeStyle = "#d6e8bd";
        ctx.beginPath();
        ctx.arc(px + tile * 0.5, py + tile * 0.52, tile * (0.1 + seepPulse * 0.045), 0, Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "lava" && (
        hasDepositInfluence("titanium", tx, ty) ||
        hasDepositInfluence("crystal", tx, ty) ||
        hasDepositInfluence("uranium", tx, ty)
      )) {
        ctx.save();
        // Tepelný prieduch jemne pulzuje; fáza je viazaná na súradnice dlaždice.
        ctx.globalAlpha = 0.3 + (Math.sin(animationTime * 2.2 + tx * 0.55 + ty * 0.8) + 1) * 0.09;
        ctx.strokeStyle = "#ffb08a";
        ctx.fillStyle = "rgba(251, 120, 74, 0.12)";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.arc(px + tile * 0.5, py + tile * 0.5, tile * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.5, py + tile * 0.18);
        ctx.lineTo(px + tile * 0.5, py + tile * 0.34);
        ctx.moveTo(px + tile * 0.36, py + tile * 0.22);
        ctx.lineTo(px + tile * 0.43, py + tile * 0.36);
        ctx.moveTo(px + tile * 0.64, py + tile * 0.22);
        ctx.lineTo(px + tile * 0.57, py + tile * 0.36);
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = unlocked ? "rgba(148, 163, 184, 0.14)" : "rgba(71, 85, 105, 0.12)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, tile, tile);
    }
  }

  ctx.save();
  ctx.translate(ox, oy);

  // Päť veľkých orientačných útvarov dáva každému biómu vlastnú diaľkovú siluetu.
  // Sú statické, lacné na vykreslenie a zobrazia sa až po odomknutí príslušnej oblasti.
  const biomeLandmarks = [
    { biome: "rustlands", x: 7, y: 7 },
    { biome: "copper_dunes", x: 21, y: 7 },
    { biome: "silicon_highlands", x: 24, y: 3 },
    { biome: "carbon_basin", x: 2, y: 10 },
    { biome: "volcanic_rift", x: 28, y: 20 }
  ];
  for (const landmark of biomeLandmarks) {
    if (isTileUnlocked(state, landmark.x, landmark.y)) {
      drawBiomeLandmark(ctx, landmark.biome, landmark.x, landmark.y, tile, animationTime);
    }
  }

  for (const z of state.zones || []) {
    if (!z.unlocked && z.padX !== null && z.padY !== null) {
      const px = z.padX * tile;
      const py = z.padY * tile;
      ctx.fillStyle = "rgba(234, 179, 8, 0.22)";
      ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);

      ctx.fillStyle = "#fef08a";
      ctx.font = `700 ${Math.max(9, Math.floor(tile * 0.22))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(`ZÓNA`, px + tile / 2, py + tile * 0.42);
      ctx.fillText(`${z.cost} CR`, px + tile / 2, py + tile * 0.72);
    }
  }

  const radarRange = 2 * getResearchMultiplier(state, "radarRange");
  const radarUnlocked = radarRange > 2;
  for (const dep of state.deposits || []) {
    if (dep.x < minTx || dep.x > maxTx || dep.y < minTy || dep.y > maxTy) continue;
    const inUnlockedZone = isTileUnlocked(state, dep.x, dep.y);
    const radarDetected = radarUnlocked && Math.hypot(
      dep.x + 0.5 - (state.player?.x ?? 0),
      dep.y + 0.5 - (state.player?.y ?? 0)
    ) <= radarRange;
    if (!inUnlockedZone && !radarDetected) continue;
    const itemMeta = ITEMS[dep.item] || { color: "#94a3b8" };
    const cx = (dep.x + 0.5) * tile;
    const cy = (dep.y + 0.5) * tile;
    const depositVisual = getDepositVisualProfile(dep, animationTime);
    const r = getDepositVisualRadius(tile, depositVisual.richness);
    const biomeMiningBonus = getBiomeMiningMultiplier(state, dep);
    if (biomeMiningBonus > 1 && inUnlockedZone) {
      const region = getBiomeRegionAt(state.planetId, dep.x, dep.y);
      const zone = region && (state.zones || []).find((item) => item.id === region.zoneId && item.unlocked);
      ctx.save();
      const biomeRingColors = {
        rustlands: "#d7a36c",
        copper_dunes: "#f4b56b",
        silicon_highlands: "#8be9f5",
        carbon_basin: "#a3e6b5",
        volcanic_rift: "#fb8b62"
      };
      ctx.strokeStyle = biomeRingColors[zone?.biome] || "#fb8b62";
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(1.5, tile * 0.045);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (radarDetected && !inUnlockedZone) {
      ctx.save();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.9)";
      ctx.fillStyle = "rgba(34, 211, 238, 0.12)";
      ctx.setLineDash([Math.max(3, tile * 0.08), Math.max(2, tile * 0.05)]);
      ctx.lineWidth = Math.max(1.5, tile * 0.035);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.fillStyle = itemMeta.color;
    ctx.globalAlpha = (inUnlockedZone ? 0.2 : 0.1) + depositVisual.pulse * 0.06;
    ctx.beginPath(); ctx.arc(cx, cy, r * (1.55 + depositVisual.pulse * 0.12), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    drawOreDeposit(ctx, dep.item, cx, cy, r, tile, animationTime, inUnlockedZone ? 1 : .65);
    ctx.strokeStyle = radarDetected && !inUnlockedZone ? "#67e8f9" : "rgba(248,250,252,.72)";
    ctx.lineWidth = Math.max(1,tile*.025);
    for (let ring = 0; ring < depositVisual.ringCount; ring++) {
      const ringRadius = r * (1.38 + ring * 0.22);
      ctx.globalAlpha = (inUnlockedZone ? 0.72 : 0.38) * (1 - ring * 0.12);
      ctx.beginPath(); ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Päť archeologických lokalít má vlastné siluety a čitateľný stav objavu.
  for (const ruin of state.ruins || []) {
    if (!isTileUnlocked(state, ruin.x, ruin.y)) continue;
    const rx = (ruin.x + 0.5) * tile;
    const ry = (ruin.y + 0.5) * tile;
    drawRuinDiscoveryGroundSignal(ctx, ruin, tile, rx, ry, animationTime);
    drawRuinLandmark(ctx, ruin, tile, rx, ry, animationTime);
  }

  // HUB — perimeter guidance is drawn on the ground, behind the building sprite.
  drawHubPerimeter(ctx, tile, state.hub, animationTime);
  // HUB — centrálna základňa s dokovacím prstencom, jadrom a skladovým stavom.
  drawHubStructure(ctx, tile, state.hub, state.hub?.storage, animationTime, state);

  // Centrálna pec mení siluetu podľa skutočne dodaných materiálov.
  const f = state.furnaceSite;
  drawFurnaceSiteStructure(ctx,tile,f,animationTime);

  // Expedícia a obchod sú dve odlišné budovy s odlišnou funkciou.
  const expeditionMission = state.expeditionPad?.mission || {};
  drawExpeditionCenter(ctx,tile,state.expeditionPad,expeditionMission,animationTime);
  drawMarketPost(ctx,tile,state.marketPost,animationTime);

  // Štartovací modul rastie po jednej viditeľnej etape za každú kampaňovú fázu.
  const lp = state.launchPad;
  if (lp) {
    const { phase } = getActiveLaunchRequirement(state);
    const reqEntries = Object.entries(phase.requirements).slice(0, 2);
    const line1 = lp.completed ? "VŠETKY 4 FÁZY HOTOVÉ" : `FÁZA ${lp.phaseIndex + 1}/${LAUNCH_PHASES.length}`;
    const line2 = lp.completed
      ? "AETHEL-4 • PRIPRAVENÝ"
      : reqEntries.map(([k, r]) => `${k.split("_")[0].toUpperCase()}:${lp.delivered?.[k] || 0}/${r}`).join(" ");
    drawLaunchModuleStructure(ctx,tile,lp,lp.phaseIndex,lp.completed,line1,line2,animationTime);
  }

  // Postavené budovy a pásy
  for (const b of state.placedBuildings || []) {
    if (b.x < minTx || b.x > maxTx || b.y < minTy || b.y > maxTy) continue;
    const def = BUILDINGS[b.type] || { color: "#64748b", name: b.type };
    const px = b.x * tile;
    const py = b.y * tile;
    const cx = px + tile / 2;
    const cy = py + tile / 2;
    const isSelected = state.selectedBuildingId === b.id;
    const spriteIndex = getBuildingSpriteIndex(b.type);
    // Subtle ground identity follows each player's actual footprint; it never reserves tiles.
    drawBuildingGroundIdentity(ctx, tile, b, animationTime);

    const footprintW = Math.max(1, Number(b.w) || Number(def.footprintW) || 1);
    const footprintH = Math.max(1, Number(b.h) || Number(def.footprintH) || 1);
    const spriteBounds = getBuildingSpriteBounds(tile, { w: footprintW, h: footprintH });
    const spriteAngle = getBuildingRenderRotation(b.dir);
    const spriteDrawn = (() => {
      if (spriteIndex === null || spriteIndex < 6) return false;
      if (!spriteAngle) {
        return drawBuildingAtlasSprite(
          ctx, spriteIndex, px + spriteBounds.x, py + spriteBounds.y, spriteBounds.width, spriteBounds.height
        );
      }
      // Draw the authored, unrotated footprint around the centre of the actual
      // (already rotated) footprint. This preserves proportions for rectangular buildings.
      const transform = getBuildingAtlasSpriteTransform(tile,
        { w: footprintW, h: footprintH },
        { w: def.footprintW, h: def.footprintH }, b.dir
      );
      ctx.save();
      ctx.translate(px + transform.centerX, py + transform.centerY);
      ctx.rotate(transform.angle);
      const drawn = drawBuildingAtlasSprite(
        ctx, spriteIndex, -transform.width / 2, -transform.height / 2,
        transform.width, transform.height
      );
      ctx.restore();
      return drawn;
    })();
    if (spriteDrawn) {
      // Preserve live information on top of the authored sprite art.
      // The authored atlas sprite owns its lamps and emissive details.
      // Avoid adding a generic marker at the same position on every building.
      if (["storage", "splitter", "merger"].includes(b.type)) {
        // Keep logistics buildings free of technical status labels.
      }
      if (["storage", "splitter", "merger"].includes(b.type)) {
        // Port checks remain available in management when needed.
      }
      if (b.type === "storage") {
        const total = Object.values(b.storage || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);
        const ratio = Math.max(0, Math.min(1, total / Math.max(1, Number(def.bufferMax) || 100)));
        ctx.fillStyle = "rgba(4,18,27,.88)";
        ctx.fillRect(cx - tile * 0.28, py + tile * 0.78, tile * 0.56, Math.max(2, tile * 0.055));
        ctx.fillStyle = "#5eead4";
        ctx.fillRect(cx - tile * 0.28, py + tile * 0.78, tile * 0.56 * ratio, Math.max(2, tile * 0.055));
        ctx.fillStyle = "#f0fdfa";
        ctx.font = `800 ${Math.max(7, Math.floor(tile * 0.11))}px system-ui,sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(String(total), cx, py + tile * 0.94);
      }
      if (isSelected) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(2, tile * 0.035);
        ctx.strokeRect(px - tile * 0.1, py - tile * 0.1, tile * 1.2, tile * 1.2);
      }
      ctx.restore();
    } else if (b.type === "belt") {
      const dir = b.dir || { dx: 1, dy: 0 };
      const side = { dx: -dir.dy, dy: dir.dx };
      const beltVisual = getConveyorVisualProfile();
      const turnProfile = getBeltTurnProfile(b, state.placedBuildings || []);
      // The conveyor is drawn in its own local axis so rails and rollers stay
      // correctly aligned for every supported belt direction.
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(dir.dy, dir.dx));
      // A low shadow and inset metal frame seat the belt into the ground instead
      // of making it look like a bright rectangle floating over the terrain.
      ctx.fillStyle = "rgba(4, 10, 16, 0.34)";
      ctx.fillRect(-tile * 0.5, -tile * 0.355, tile, tile * 0.71);
      ctx.fillStyle = beltVisual.frame;
      ctx.fillRect(-tile * 0.5, -tile * 0.33, tile, tile * 0.66);
      // Muted side plates; their narrow top edge catches light without a neon outline.
      for (const railY of [-0.285, 0.285]) {
        ctx.fillStyle = "#172633";
        ctx.fillRect(-tile * 0.5, tile * (railY - 0.045), tile, tile * 0.09);
        ctx.fillStyle = beltVisual.rail;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(-tile * 0.47, tile * (railY - 0.026), tile * 0.94, Math.max(1, tile * 0.014));
        ctx.globalAlpha = 1;
      }
      // The moving lane is recessed and deliberately darker than the machine frames.
      ctx.fillStyle = beltVisual.lane;
      ctx.fillRect(-tile * 0.43, -tile * 0.225, tile * 0.86, tile * 0.45);
      ctx.fillStyle = "rgba(129, 153, 171, 0.14)";
      ctx.fillRect(-tile * 0.42, -tile * 0.225, tile * 0.84, Math.max(1, tile * 0.018));
      // Short mechanical sleeves visually join a belt to an actual machine port.
      const machineConnection = getBeltMachineConnectionProfile(b, state.placedBuildings || []);
      for (const end of [
        { x: -0.455, connected: machineConnection.input },
        { x: 0.455, connected: machineConnection.output }
      ]) {
        if (!end.connected) continue;
        ctx.fillStyle = "#101923";
        ctx.fillRect(tile * (end.x - 0.045), -tile * 0.19, tile * 0.09, tile * 0.38);
        ctx.fillStyle = "#64798a";
        ctx.globalAlpha = 0.82;
        ctx.fillRect(tile * (end.x - 0.026), -tile * 0.16, tile * 0.052, tile * 0.32);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#a9bacb";
        ctx.fillRect(tile * (end.x - 0.012), -tile * 0.145, tile * 0.024, tile * 0.29);
      }
      // Rounded transfer elbow for a perpendicular upstream conveyor.
      // Visual only: item routing remains simulation-owned.
      if (turnProfile) {
        const sideSign = -turnProfile.entrySide;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(0, tile * sideSign * 0.47);
        ctx.bezierCurveTo(tile * 0.02, tile * sideSign * 0.20, tile * 0.20, tile * sideSign * 0.02, tile * 0.47, 0);
        ctx.strokeStyle = "#07111b";
        ctx.lineWidth = tile * 0.54;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, tile * sideSign * 0.47);
        ctx.bezierCurveTo(tile * 0.02, tile * sideSign * 0.20, tile * 0.20, tile * sideSign * 0.02, tile * 0.47, 0);
        ctx.strokeStyle = beltVisual.bed;
        ctx.lineWidth = tile * 0.43;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tile * 0.01, tile * sideSign * 0.44);
        ctx.bezierCurveTo(tile * 0.04, tile * sideSign * 0.22, tile * 0.22, tile * sideSign * 0.04, tile * 0.44, tile * 0.01);
        ctx.strokeStyle = beltVisual.motion;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = Math.max(1, tile * 0.018);
        ctx.setLineDash([tile * 0.07, tile * 0.07]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      // Moving transverse rollers create visible motion even while the belt is empty.
      ctx.save();
      ctx.beginPath();
      ctx.rect(-tile * 0.42, -tile * 0.235, tile * 0.84, tile * 0.47);
      ctx.clip();
      for (let i = 0; i < 5; i++) {
        const along = ((((animationTime * 1.35 + i * 0.2) % 1) - 0.5) * tile * 1.08);
        ctx.fillStyle = beltVisual.roller;
        ctx.fillRect(along - tile * 0.018, -tile * 0.22, tile * 0.036, tile * 0.44);
        ctx.fillStyle = "rgba(226,232,240,.48)";
        ctx.fillRect(along - tile * 0.006, -tile * 0.21, tile * 0.012, tile * 0.42);
      }
      ctx.restore();
      // Direction chevrons travel with the belt and remain visible at small zoom.
      const flow = (animationTime * 1.1) % 1;
      for (let i = 0; i < 2; i++) {
        const along = (i - 0.5) * tile * 0.38 + (flow - 0.5) * tile * 0.18;
        ctx.strokeStyle = beltVisual.motion;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        ctx.moveTo(along - tile * 0.045, -tile * 0.075);
        ctx.lineTo(along + tile * 0.005, 0);
        ctx.lineTo(along - tile * 0.045, tile * 0.075);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // End rollers and fasteners anchor the moving assembly to its frame.
      ctx.fillStyle = "#a9bacb";
      for (const endX of [-0.47, 0.47]) {
        for (const sideY of [-0.27, 0.27]) {
          ctx.beginPath();
          ctx.arc(tile * endX, tile * sideY, Math.max(1, tile * 0.025), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.strokeStyle = isSelected ? "#ffffff" : beltVisual.accent;
      ctx.lineWidth = isSelected ? 2.5 : 1.3;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      const beltItems = b.items || (b.itemOnBelt ? [{ id: b.itemOnBelt, progress: b.beltProgress || 0 }] : []);
      for (const it of beltItems) {
        const meta = ITEMS[it.id] || { color: "#facc15" };
        const itemPosition = getBeltItemVisualPosition(b, it, tile, state.placedBuildings || []);
        if (!itemPosition) continue;
        const ix = itemPosition.x;
        const iy = itemPosition.y;
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath(); ctx.ellipse(ix + tile * 0.025, iy + tile * 0.045, tile * 0.16, tile * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = meta.color;
        ctx.beginPath(); ctx.roundRect(ix - tile * 0.105, iy - tile * 0.105, tile * 0.21, tile * 0.21, tile * 0.045); ctx.fill();
        ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = Math.max(1, tile * 0.018); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(ix - tile * 0.065, iy - tile * 0.075, tile * 0.13, tile * 0.025);
      }
    } else if (b.type === "splitter") {
      const dir = b.dir || { dx: 1, dy: 0 };
      const right = { dx: -dir.dy, dy: dir.dx };
      ctx.fillStyle = "rgba(12, 74, 110, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#38bdf8";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);

      drawDirArrow(ctx, cx + dir.dx * tile * 0.14, cy + dir.dy * tile * 0.14, dir, tile * 0.18, "#bae6fd");
      drawDirArrow(ctx, cx + right.dx * tile * 0.16, cy + right.dy * tile * 0.16, right, tile * 0.16, "#7dd3fc");
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.18))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("ROZ", cx, py + tile * 0.24);
      if (b.bufferItem) {
        const itemColor = ITEMS[b.bufferItem]?.color || "#facc15";
        const bob = Math.sin(animationTime * 6) * tile * 0.025;
        ctx.fillStyle = itemColor;
        ctx.beginPath(); ctx.roundRect(cx - tile * 0.11, cy - tile * 0.11 + bob, tile * 0.22, tile * 0.22, tile * 0.04); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1; ctx.stroke();
      }
      // Actual item movement remains visible on belts without extra diagnostic pulses.
      if (b.splitFilter) {
        ctx.fillStyle = "#fde68a";
        ctx.font = `800 ${Math.max(7, Math.floor(tile * 0.13))}px system-ui, sans-serif`;
        ctx.fillText("FIL", cx, py + tile * 0.78);
      }
    } else if (b.type === "merger") {
      const dir = b.dir || { dx: 1, dy: 0 };
      ctx.fillStyle = "rgba(59, 7, 100, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#c084fc";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);

      drawDirArrow(ctx, cx + dir.dx * tile * 0.14, cy + dir.dy * tile * 0.14, dir, tile * 0.2, "#f3e8ff");
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.18))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("ZLU", cx, py + tile * 0.24);
      if (b.bufferItem) {
        const itemColor = ITEMS[b.bufferItem]?.color || "#facc15";
        const bob = Math.sin(animationTime * 6 + 1) * tile * 0.025;
        ctx.fillStyle = itemColor;
        ctx.beginPath(); ctx.roundRect(cx - tile * 0.11, cy - tile * 0.11 + bob, tile * 0.22, tile * 0.22, tile * 0.04); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1; ctx.stroke();
      }
      // Keep splitter/merger sprites clean; belt cargo shows the real material flow.
    } else if (b.type === "logistics_office") {
      ctx.fillStyle = "rgba(120, 53, 15, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#fbbf24";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = Math.max(1, tile * 0.045);
      ctx.beginPath();
      ctx.moveTo(px + tile * 0.22, cy);
      ctx.lineTo(px + tile * 0.78, cy);
      ctx.moveTo(cx, py + tile * 0.22);
      ctx.lineTo(cx, py + tile * 0.78);
      ctx.stroke();
      const beaconPulse=.45+.55*Math.sin(animationTime*4.5);
      ctx.fillStyle="#fef3c7";ctx.globalAlpha=beaconPulse;
      ctx.beginPath();ctx.arc(cx,py+tile*.16,tile*.055,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      ctx.strokeStyle="rgba(253,230,138,.45)";ctx.lineWidth=Math.max(1,tile*.02);
      ctx.beginPath();ctx.arc(cx,py+tile*.16,tile*(.1+beaconPulse*.05),0,Math.PI*2);ctx.stroke();
      ctx.fillStyle = "#fef3c7";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.16))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("LOG", cx, py + tile * 0.88);
    } else if (b.type === "recreation_hub") {
      ctx.fillStyle = "rgba(76, 29, 149, 0.88)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#c4b5fd";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.save();ctx.translate(cx,cy-tile*.04);ctx.rotate(animationTime*.9);
      ctx.strokeStyle="#ede9fe";ctx.lineWidth=Math.max(1.5,tile*.045);
      ctx.beginPath();ctx.arc(0,0,tile*.19,-Math.PI*.78,Math.PI*.78);ctx.stroke();
      ctx.strokeStyle="rgba(221,214,254,.48)";ctx.lineWidth=Math.max(1,tile*.025);
      ctx.beginPath();ctx.arc(0,0,tile*.28,Math.PI*.15,Math.PI*1.35);ctx.stroke();
      ctx.fillStyle="#ede9fe";ctx.globalAlpha=.5+.5*Math.sin(animationTime*3);
      ctx.beginPath();ctx.arc(0,0,tile*.055,0,Math.PI*2);ctx.fill();ctx.restore();ctx.globalAlpha=1;
      ctx.fillStyle = "#ede9fe";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.15))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("RELAX", cx, py + tile * 0.9);
    } else if (b.type === "clinic") {
      ctx.fillStyle = "rgba(136, 19, 55, 0.88)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#fb7185";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      const medPulse=.72+.28*Math.sin(animationTime*3.6);
      ctx.fillStyle="#ffe4e6";ctx.globalAlpha=medPulse;
      ctx.fillRect(cx-tile*.09,cy-tile*.27,tile*.18,tile*.54);
      ctx.fillRect(cx-tile*.27,cy-tile*.09,tile*.54,tile*.18);ctx.globalAlpha=1;
      ctx.fillStyle="#fff1f2";ctx.beginPath();ctx.arc(cx,cy-tile*.32,tile*.045,0,Math.PI*2);ctx.fill();
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.16))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("MED", cx, py + tile * 0.9);
    } else if (b.type === "habitat_dome") {
      // Obytná kupola: vrstvený prstenec, sklenená strecha a obytné svetlá.
      ctx.fillStyle = "rgba(8,47,73,.96)";
      ctx.beginPath(); ctx.roundRect(px+3,py+3,tile-6,tile-6,tile*.14); ctx.fill();
      ctx.strokeStyle = isSelected ? "#fff" : "#67e8f9"; ctx.lineWidth = isSelected ? 2.8 : 1.8; ctx.stroke();
      ctx.fillStyle = "rgba(103,232,249,.22)";
      ctx.beginPath(); ctx.ellipse(cx,cy-tile*.03,tile*.34,tile*.27,0,Math.PI,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#cffafe"; ctx.lineWidth = Math.max(1.5,tile*.045);
      ctx.beginPath(); ctx.ellipse(cx,cy-tile*.03,tile*.34,tile*.27,0,Math.PI,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx-tile*.34,cy-tile*.03); ctx.lineTo(cx+tile*.34,cy-tile*.03); ctx.stroke();
      for(let i=0;i<3;i++){const light=.45+.55*Math.sin(animationTime*3+i*1.7);ctx.fillStyle="#a5f3fc";ctx.globalAlpha=light;ctx.beginPath();ctx.arc(px+tile*(.27+i*.23),py+tile*.73,tile*.035,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
      ctx.fillStyle = "#ecfeff"; ctx.font = `800 ${Math.max(7,Math.floor(tile*.12))}px system-ui,sans-serif`; ctx.textAlign="center"; ctx.fillText("HAB",cx,py+tile*.91);
    } else if (b.type === "greenhouse") {
      ctx.fillStyle = "rgba(54, 83, 20, 0.88)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#a3e635";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      const sway=Math.sin(animationTime*2.2+cx*.02)*tile*.035;
      ctx.strokeStyle="rgba(217,249,157,.9)";ctx.lineWidth=Math.max(1,tile*.035);
      ctx.beginPath();ctx.moveTo(px+tile*.2,py+tile*.72);ctx.quadraticCurveTo(cx-sway,py+tile*.34,cx-sway,py+tile*.2);
      ctx.moveTo(px+tile*.8,py+tile*.72);ctx.quadraticCurveTo(cx+sway,py+tile*.34,cx+sway,py+tile*.2);ctx.stroke();
      ctx.fillStyle="#bef264";ctx.beginPath();
      ctx.ellipse(cx-tile*.14-sway,cy+tile*.12,tile*.07,tile*.045,-.35,0,Math.PI*2);
      ctx.ellipse(cx+tile*.14+sway,cy+tile*.12,tile*.07,tile*.045,.35,0,Math.PI*2);ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.17))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("SKL", cx, py + tile * 0.88);
    } else if (b.type === "storage") {
      const total = Object.values(b.storage || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      ctx.fillStyle = "rgba(17, 94, 89, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#2dd4bf";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);

      drawDirArrow(ctx, cx, cy + tile * 0.18, b.dir, tile * 0.16, "#ccfbf1");
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.18))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("SKL", cx, py + tile * 0.24);
      ctx.font = `700 ${Math.max(8, Math.floor(tile * 0.19))}px system-ui, sans-serif`;
      ctx.fillText(`${total}`, cx, py + tile * 0.54);
      const fill=Math.max(0,Math.min(1,total/100));
      ctx.fillStyle="#0f2e35";ctx.fillRect(px+tile*.16,py+tile*.72,tile*.68,tile*.08);
      ctx.fillStyle="#5eead4";ctx.globalAlpha=.75+.25*Math.sin(animationTime*2.5);
      ctx.fillRect(px+tile*.16,py+tile*.72,tile*.68*fill,tile*.08);ctx.globalAlpha=1;
    } else {
      const productionMachine = ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"].includes(b.type);
      if (productionMachine) {
        const machineStatus = getMachineOperationalStatus(state, b);
        drawProductionMachine(ctx, b.type, px, py, tile, def.color, isSelected, animationTime, b.dir, { w: b.w || 2, h: b.h || 2 }, machineStatus);
        if (["smelter", "refinery", "assembler"].includes(b.type)) {
          // Detailed flow diagnostics remain available in management, not over the world view.
        }
        if (b.type === "miner") {
          const deposit = (state.deposits || []).find((item) => item.x === b.x && item.y === b.y);
          drawMinerExtractionOverlay(ctx, tile, b, deposit, animationTime, machineStatus);
          // Mining activity remains visible without extra connection labels.
        }
      } else {
        ctx.fillStyle = def.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = isSelected ? "#ffffff" : "#e2e8f0";
        ctx.lineWidth = isSelected ? 2.8 : 1.5;
        ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
        if (b.type !== "generator") drawDirArrow(ctx, cx, cy, b.dir, tile * 0.22, "#0f172a");
      }

      const tag =
        b.type === "miner" ? "VRT"
        : b.type === "generator" ? "GEN"
        : b.type === "smelter" ? "PEC"
        : b.type === "refinery" ? "RAF"
        : b.type === "assembler" ? "LIS"
        : b.type === "nuclear_reactor" ? "JAD"
        : b.type === "greenhouse" ? "SKL"
        : b.type === "logistics_office" ? "LOG"
        : b.type.toUpperCase();
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.2))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(tag, cx, py + tile * 0.24);
    }
  }

  // Náhľad stavby / presunu
  const previewTile = state.hoverTile;
  const previewType = state.movingBuildingId
    ? state.placedBuildings.find((b) => b.id === state.movingBuildingId)?.type
    : state.selectedTool && state.selectedTool !== "move" && state.selectedTool !== "demolish"
    ? state.selectedTool
    : null;

  if (previewTile && previewType) {
    const movingBuilding = state.movingBuildingId
      ? state.placedBuildings.find((b) => b.id === state.movingBuildingId)
      : null;
    const previewDir = movingBuilding?.dir || state.buildDir || state.beltDir || { dx: 1, dy: 0 };
    const footprint = movingBuilding
      ? { w: Math.max(1, Number(movingBuilding.w) || 1), h: Math.max(1, Number(movingBuilding.h) || 1) }
      : getBuildingFootprint(previewType, previewDir);
    const valid = canPlaceBuilding(state, previewType, previewTile.x, previewTile.y, state.movingBuildingId, previewDir);
    const px = previewTile.x * tile;
    const py = previewTile.y * tile;
    const previewWidth = footprint.w * tile;
    const previewHeight = footprint.h * tile;
    ctx.fillStyle = valid ? "rgba(34, 197, 94, 0.22)" : "rgba(239, 68, 68, 0.22)";
    ctx.fillRect(px + 2, py + 2, previewWidth - 4, previewHeight - 4);
    ctx.strokeStyle = valid ? "#4ade80" : "#f87171";
    ctx.lineWidth = Math.max(1.5, tile * 0.045);
    ctx.setLineDash([Math.max(3, tile * 0.12), Math.max(2, tile * 0.07)]);
    ctx.strokeRect(px + 2, py + 2, previewWidth - 4, previewHeight - 4);
    ctx.setLineDash([]);
    for (let ox = 1; ox < footprint.w; ox++) {
      ctx.beginPath();
      ctx.moveTo(px + ox * tile, py + 3);
      ctx.lineTo(px + ox * tile, py + previewHeight - 3);
      ctx.strokeStyle = valid ? "rgba(74, 222, 128, 0.5)" : "rgba(248, 113, 113, 0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (let oy = 1; oy < footprint.h; oy++) {
      ctx.beginPath();
      ctx.moveTo(px + 3, py + oy * tile);
      ctx.lineTo(px + previewWidth - 3, py + oy * tile);
      ctx.stroke();
    }
    const previewSpriteIndex = getBuildingSpriteIndex(previewType);
    if (previewSpriteIndex !== null && previewSpriteIndex > 0 && buildingAtlasImage?.complete && buildingAtlasImage.naturalWidth) {
      const previewAngle = getBuildingRenderRotation(previewDir);
      ctx.save();
      ctx.globalAlpha = 0.42;
      if (previewAngle) {
        ctx.translate(px + previewWidth / 2, py + previewHeight / 2);
        ctx.rotate(previewAngle);
        ctx.translate(-(px + previewWidth / 2), -(py + previewHeight / 2));
      }
      drawBuildingAtlasSprite(ctx, previewSpriteIndex, px - tile * 0.48, py - tile * 0.86, tile * 1.96, tile * 1.96);
      ctx.restore();
    }
    drawDirArrow(ctx, px + previewWidth / 2, py + previewHeight / 2, previewDir, tile * 0.25, "#ffffff");
    ctx.fillStyle = valid ? "#bbf7d0" : "#fecaca";
    ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.17))}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`${footprint.w}×${footprint.h}`, px + 5, py + Math.max(11, tile * 0.22));
  } else if (previewTile && state.selectedTool === "demolish") {
    const targetB = getBuildingAt(state, previewTile.x, previewTile.y);
    const px = previewTile.x * tile;
    const py = previewTile.y * tile;
    ctx.fillStyle = targetB && typeof targetB === "object" ? "rgba(239, 68, 68, 0.3)" : "rgba(148, 163, 184, 0.15)";
    ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
  }

  const nowSec = animationTime;
  const drawEngineerAvatar = (x, y, opts) => {
    const {
      fillColor,
      strokeColor,
      dirX = 1,
      dirY = 0,
      facingKey = null,
      animState = "idle",
      mineProgress = 0,
      label = "",
      statusLabel = "",
      isBot = false,
      robotProfile = null,
      workProfile = null
    } = opts;
    const phase = nowSec * 14;
    const isWalking = animState === "walk";
    const isWorking = animState === "mine" || animState === "work";
    const workPulse = isWorking ? Math.sin(nowSec * 18) : 0;
    const cx = x * tile;
    const unit = getCharacterVisualUnit(tile, isBot);
    const smoothedDirection = getSmoothedAvatarDirection(facingKey, dirX, dirY, nowSec);
    const facing = getAvatarFacingPose(smoothedDirection.x, smoothedDirection.y);
    const walkMotion = getAvatarWalkMotion(phase, facing, unit, isBot);
    const walkBob = isWalking ? Math.sin(phase * 2) * unit * 0.045 : 0;
    const cy = y * tile + walkBob;
    const faceX = facing.faceX * unit;
    const faceY = facing.faceY * unit;

    // Tieň zostáva ukotvený na teréne, zatiaľ čo končatiny sa animujú nad ním.
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(cx, y * tile + unit * 1.12, unit * 0.95, unit * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    if (facing.mirrorX) ctx.scale(-1, 1);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Batoh a nohy sú vykreslené za trupom.
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1, tile * 0.035);
    ctx.beginPath();
    ctx.roundRect(-unit * 0.72, -unit * 0.28, unit * 0.42, unit * 0.9, unit * 0.12);
    ctx.fill();
    ctx.stroke();

    const strideX = isWalking ? walkMotion.strideX : 0;
    const strideY = isWalking ? walkMotion.strideY : 0;
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = unit * 0.29;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.2, unit * 0.43);
    ctx.lineTo(-unit * 0.22 + strideX, unit * 1.02 + strideY);
    ctx.moveTo(unit * 0.2, unit * 0.43);
    ctx.lineTo(unit * 0.22 - strideX, unit * 1.02 - strideY);
    ctx.stroke();
    if (isBot) {
      // Kĺbové kryty a členkové servá robia robotické nohy čitateľné aj pri malom zoome.
      ctx.fillStyle = "#94a3b8"; ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = Math.max(1, tile * 0.018);
      ctx.beginPath();
      ctx.arc(-unit * 0.22 + strideX, unit * 0.73 + strideY * 0.55, unit * 0.105, 0, Math.PI * 2);
      ctx.arc(unit * 0.22 - strideX, unit * 0.73 - strideY * 0.55, unit * 0.105, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = unit * 0.11;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.22 + strideX, unit * 1.02 + strideY);
    ctx.lineTo(-unit * 0.42 + strideX, unit * 1.04 + strideY);
    ctx.moveTo(unit * 0.22 - strideX, unit * 1.02 - strideY);
    ctx.lineTo(unit * 0.02 - strideX, unit * 1.04 - strideY);
    ctx.stroke();
    if (isBot) {
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = Math.max(1, tile * 0.022);
      for (const kneeX of [-unit * 0.22 + strideX * 0.5, unit * 0.22 - strideX * 0.5]) {
        ctx.beginPath(); ctx.arc(kneeX, unit * 0.72, unit * 0.105, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(-unit * 0.49 + strideX, unit * 0.98 + strideY, unit * 0.24, unit * 0.13);
      ctx.fillRect(unit * 0.02 - strideX, unit * 0.98 - strideY, unit * 0.24, unit * 0.13);
    }

    // Hrudný pancier a farebný identifikačný panel.
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.2, tile * 0.045);
    ctx.beginPath();
    ctx.roundRect(-unit * 0.48, -unit * 0.48, unit * 0.96, unit * 1.02, unit * 0.2);
    ctx.fill();
    ctx.stroke();
    if (isBot && robotProfile) {
      // Robotický pracovník má vrstvený hrudný pancier a čitateľný profesijný panel.
      ctx.fillStyle = robotProfile.panel;
      ctx.strokeStyle = robotProfile.accent;
      ctx.lineWidth = Math.max(1, tile * 0.026);
      ctx.beginPath();
      ctx.roundRect(-unit * 0.34, -unit * 0.25, unit * 0.68, unit * 0.48, unit * 0.08);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = robotProfile.accent;
      ctx.fillRect(-unit * 0.23, -unit * 0.16, unit * 0.46, unit * 0.055);
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(nowSec * 4 + x * 0.7 + y * 0.4);
      ctx.fillRect(-unit * 0.2, unit * 0.08, unit * 0.4, unit * 0.045);
      ctx.globalAlpha = 1;
    }
    if (facing.backFacing) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-unit * 0.25, -unit * 0.2, unit * 0.5, unit * 0.42);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = Math.max(1, tile * 0.025);
      ctx.beginPath();
      ctx.moveTo(-unit * 0.16, -unit * 0.12);
      ctx.lineTo(unit * 0.16, -unit * 0.12);
      ctx.moveTo(-unit * 0.16, unit * 0.02);
      ctx.lineTo(unit * 0.16, unit * 0.02);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(-unit * 0.23, -unit * 0.12, unit * 0.46, unit * 0.28);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(-unit * 0.1, unit * 0.28, unit * 0.2, unit * 0.07);
    }

    // Ramená: pri práci sa predná ruka zdvihne ako pri obsluhe nástroja.
    const armSwingX = isWalking ? walkMotion.armSwingX : 0;
    const armSwingY = isWalking ? walkMotion.armSwingY : 0;
    const botArmSwingX = isWalking ? walkMotion.botArmSwingX : 0;
    const botArmSwingY = isWalking ? walkMotion.botArmSwingY : 0;
    const toolLift = isWorking ? unit * (0.25 + workPulse * 0.13) : 0;
    const leftHandX = -unit * 0.62 - armSwingX - botArmSwingX;
    const leftHandY = unit * 0.22 + armSwingY - botArmSwingY;
    const rightHandX = unit * 0.62 + armSwingX + botArmSwingX;
    const rightHandY = unit * 0.18 - armSwingY + botArmSwingY - toolLift;
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = unit * 0.25;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.4, -unit * 0.28);
    ctx.lineTo(leftHandX, leftHandY);
    ctx.moveTo(unit * 0.4, -unit * 0.28);
    ctx.lineTo(rightHandX, rightHandY);
    ctx.stroke();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1, tile * 0.035);
    ctx.beginPath();
    ctx.arc(leftHandX, leftHandY, unit * 0.11, 0, Math.PI * 2);
    ctx.arc(rightHandX, rightHandY, unit * 0.11, 0, Math.PI * 2);
    ctx.stroke();

    // Helma s priezorom orientovaným podľa smeru pohybu.
    ctx.fillStyle = "#dbeafe";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.2, tile * 0.045);
    ctx.beginPath();
    ctx.arc(0, -unit * 0.62, unit * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha *= facing.visorAlpha;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(unit * 0.08 + faceX, -unit * 0.62 + faceY, unit * (facing.horizontalWeight > 0.72 ? 0.19 : 0.24), unit * 0.2, 0, -Math.PI * 0.85, Math.PI * 0.85);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = Math.max(1, tile * 0.025);
    ctx.beginPath();
    ctx.moveTo(unit * 0.02 + faceX * 0.45, -unit * 0.76 + faceY);
    ctx.lineTo(unit * 0.2 + faceX, -unit * 0.69 + faceY);
    ctx.stroke();
    ctx.restore();
    if (isBot) {
      ctx.strokeStyle="#cbd5e1";ctx.lineWidth=Math.max(1,tile*.028);
      ctx.beginPath();ctx.moveTo(-unit*.08,-unit*.92);ctx.lineTo(-unit*.16,-unit*1.18);ctx.stroke();
      ctx.fillStyle=fillColor;ctx.beginPath();ctx.arc(-unit*.16,-unit*1.2,unit*.09,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#38bdf8";ctx.beginPath();ctx.arc(-unit*.16,-unit*.62,unit*.055,0,Math.PI*2);ctx.arc(unit*.24,-unit*.62,unit*.055,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#0f172a";ctx.fillRect(-unit*.12,unit*.02,unit*.24,unit*.09);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = Math.max(1, tile * 0.02);
      ctx.beginPath(); ctx.moveTo(unit * 0.34, -unit * 0.72); ctx.lineTo(unit * 0.55, -unit * 0.98); ctx.stroke();
      ctx.fillStyle = robotProfile?.accent || fillColor;
      ctx.globalAlpha = 0.55 + 0.4 * Math.sin(nowSec * 5 + x);
      ctx.beginPath(); ctx.arc(unit * 0.57, -unit * 1.0, unit * 0.075, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      // Servopohon na ramenách a pulzujúci hrudný indikátor podľa pracovného cyklu.
      ctx.fillStyle="#94a3b8";ctx.strokeStyle="#e2e8f0";ctx.lineWidth=Math.max(1,tile*.018);
      ctx.beginPath();ctx.arc(leftHandX,leftHandY,unit*.14,0,Math.PI*2);ctx.arc(rightHandX,rightHandY,unit*.14,0,Math.PI*2);ctx.fill();ctx.stroke();
      const workToolMotion = isBot && isWorking
        ? getRobotWorkAnimationProfile(workProfile || robotProfile, nowSec)
        : null;
      if (workToolMotion?.active && robotProfile) {
        // Nástroj sa animuje iba počas skutočnej pracovnej činnosti.
        const activeTool = workToolMotion.tool;
        const toolX = rightHandX;
        const toolY = rightHandY;
        ctx.save();
        ctx.translate(toolX, toolY);
        ctx.rotate(workToolMotion.rotation);
        ctx.strokeStyle = workProfile?.color || robotProfile.accent;
        ctx.fillStyle = robotProfile.panel;
        ctx.lineWidth = Math.max(1, tile * 0.035);
        if (activeTool === "drill") {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * workToolMotion.reach, 0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(unit * (workToolMotion.reach - 0.12), -unit * 0.12); ctx.lineTo(unit * workToolMotion.reach, 0); ctx.lineTo(unit * (workToolMotion.reach - 0.12), unit * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (activeTool === "wrench") {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * workToolMotion.reach * 0.72, 0); ctx.stroke();
          ctx.beginPath(); ctx.arc(unit * workToolMotion.reach * 0.82, 0, unit * 0.13, -Math.PI * 0.78, Math.PI * 0.78); ctx.stroke();
        } else if (activeTool === "welder") {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * 0.3, unit * 0.08); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(unit * 0.34, -unit * 0.12); ctx.lineTo(unit * 0.34, unit * 0.12); ctx.moveTo(unit * 0.24, 0); ctx.lineTo(unit * 0.44, 0); ctx.stroke();
        } else if (activeTool === "scanner" || activeTool === "survey_scanner") {
          ctx.beginPath(); ctx.arc(unit * 0.18, 0, unit * (activeTool === "survey_scanner" ? 0.22 : 0.16), -1.1, 1.1); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * 0.32, 0); ctx.stroke();
          if (activeTool === "survey_scanner") {
            ctx.globalAlpha = 0.45;
            ctx.beginPath(); ctx.arc(unit * 0.18, 0, unit * 0.3, -0.75, 0.75); ctx.stroke();
            ctx.globalAlpha = 1;
          }
        } else if (activeTool === "medical") {
          ctx.fillRect(unit * 0.08, -unit * 0.14, unit * 0.28, unit * 0.28);
          ctx.strokeRect(unit * 0.08, -unit * 0.14, unit * 0.28, unit * 0.28);
          ctx.strokeStyle = "#fff1f2"; ctx.lineWidth = Math.max(1.5, tile * 0.045);
          ctx.beginPath(); ctx.moveTo(unit * 0.22, -unit * 0.08); ctx.lineTo(unit * 0.22, unit * 0.08); ctx.moveTo(unit * 0.14, 0); ctx.lineTo(unit * 0.3, 0); ctx.stroke();
        } else if (activeTool === "cargo") {
          ctx.fillRect(unit * 0.08, -unit * 0.1, unit * 0.28, unit * 0.2);
          ctx.strokeRect(unit * 0.08, -unit * 0.1, unit * 0.28, unit * 0.2);
          ctx.beginPath(); ctx.moveTo(unit * 0.22, -unit * 0.1); ctx.lineTo(unit * 0.22, unit * 0.1); ctx.stroke();
        } else if (activeTool === "signal") {
          ctx.beginPath(); ctx.arc(unit * 0.08, 0, unit * 0.12, -1.2, 1.2); ctx.stroke();
          ctx.beginPath(); ctx.arc(unit * 0.08, 0, unit * 0.24, -1.2, 1.2); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * 0.32, -unit * 0.08); ctx.lineTo(unit * 0.32, unit * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      const botPulse = 0.5 + 0.5 * Math.sin(nowSec * (animState === "mine" ? 16 : 5) + (facingKey ? 1 : 0));
      ctx.fillStyle = animState === "mine" ? "#fbbf24" : fillColor;
      ctx.globalAlpha = 0.55 + botPulse * 0.45;
      ctx.beginPath();ctx.arc(0,unit*.16,unit*(.075+botPulse*.025),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      ctx.strokeStyle="#64748b";ctx.lineWidth=Math.max(1,tile*.02);
      ctx.beginPath();ctx.moveTo(-unit*.34,-unit*.08);ctx.lineTo(-unit*.2,-unit*.08);ctx.moveTo(unit*.2,-unit*.08);ctx.lineTo(unit*.34,-unit*.08);ctx.stroke();

    }

    if (mineProgress > 0) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = Math.max(2, tile * 0.07);
      ctx.beginPath();
      ctx.arc(0, -unit * 0.08, unit * 1.22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * mineProgress);
      ctx.stroke();
    }
    ctx.restore();

    if (label) {
      const fontSize = Math.max(9, Math.floor(tile * 0.22));
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
      const textW = ctx.measureText(label).width + 10;
      const boxH = fontSize + 6;
      const tagX = cx - textW / 2;
      const tagY = cy - unit * 1.15 - boxH - 5;
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fillRect(tagX, tagY, textW, boxH);
      ctx.strokeStyle = fillColor;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tagX, tagY, textW, boxH);
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx, tagY + boxH / 2 + 0.5);
      if (statusLabel) {
        const statusFont = Math.max(8, Math.floor(tile * 0.16));
        ctx.font = `800 ${statusFont}px system-ui, sans-serif`;
        const statusW = ctx.measureText(statusLabel).width + 10;
        const statusH = statusFont + 5;
        const statusX = cx - statusW / 2;
        const statusY = tagY + boxH + 2;
        ctx.fillStyle = statusLabel === "PRACUJE" ? "rgba(20,83,45,.94)" : "rgba(30,41,59,.94)";
        ctx.fillRect(statusX, statusY, statusW, statusH);
        ctx.strokeStyle = statusLabel === "PRACUJE" ? "#4ade80" : "#64748b";
        ctx.strokeRect(statusX, statusY, statusW, statusH);
        ctx.fillStyle = "#f8fafc";
        ctx.font = `700 ${statusFont}px system-ui, sans-serif`;
        ctx.fillText(statusLabel, cx, statusY + statusH / 2 + 0.5);
      }
      ctx.textBaseline = "alphabetic";
    }
  };

  // Drony majú vlastnú čitateľnú siluetu a pohybujú sa medzi skutočným zdrojom a cieľom.
  const hubPoint = {
    x: (state.hub?.x || 10) + (state.hub?.w || 2) / 2,
    y: (state.hub?.y || 8) + (state.hub?.h || 2) / 2
  };
  const drawDroneAvatar = (x, y, name, mode, phase, statusLabel = "", cargo = null, flight = null) => {
    const cx = x * tile;
    const bobScale = Number.isFinite(Number(flight?.bobScale)) ? Number(flight.bobScale) : 1;
    const cy = y * tile + Math.sin(animationTime * 5 + phase) * tile * 0.055 * bobScale;
    const droneSize = getDroneVisualDimensions(tile);
    const bodyW = droneSize.bodyWidth;
    const bodyH = droneSize.bodyHeight;
    const rotor = Math.sin(animationTime * 18 + phase) * tile * 0.12 * bobScale;
    const rotorSpeed = Number.isFinite(Number(flight?.rotorSpeed)) ? Number(flight.rotorSpeed) : 20;
    const visual = getDroneVisualProfile(mode);
    const droneColor = visual.color;
    const hoverPulse = 0.5 + 0.5 * Math.sin(animationTime * 6 + phase);
    const cargoSwing = Math.sin(animationTime * 7 + phase) * tile * 0.035;
    ctx.save();
    ctx.globalAlpha = Number.isFinite(Number(flight?.shadowOpacity)) ? Number(flight.shadowOpacity) : 0.28;
    ctx.fillStyle = "#020617";
    ctx.beginPath();
    const groundY = (y + (Number(flight?.altitude) || 0)) * tile + tile * 0.2;
    const shadowScale = Number.isFinite(Number(flight?.shadowScale)) ? Number(flight.shadowScale) : 1;
    ctx.ellipse(cx, groundY, bodyW * 1.1 * shadowScale, tile * 0.09 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = droneColor;
    ctx.lineWidth = Math.max(1.5, tile * 0.045);
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.8, cy - bodyH * 0.25);
    ctx.lineTo(cx - bodyW * 1.25, cy - bodyH * 0.95 - rotor);
    ctx.moveTo(cx + bodyW * 0.8, cy - bodyH * 0.25);
    ctx.lineTo(cx + bodyW * 1.25, cy - bodyH * 0.95 + rotor);
    ctx.stroke();
    // Rotor heads spin independently; this remains a cheap canvas animation.
    for (const side of [-1, 1]) {
      const rotorX = cx + side * bodyW * 1.25;
      const rotorY = cy - bodyH * .95 + side * rotor;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.arc(rotorX,rotorY,droneSize.rotorRadius,0,Math.PI*2); ctx.fill();
      ctx.save(); ctx.translate(rotorX,rotorY); ctx.rotate(animationTime*rotorSpeed+phase);
      ctx.strokeStyle = droneColor; ctx.lineWidth = Math.max(1,tile*.025);
      const bladeSpan = droneSize.rotorRadius * 1.7;
      ctx.beginPath(); ctx.moveTo(-bladeSpan,0); ctx.lineTo(bladeSpan,0); ctx.moveTo(0,-bladeSpan); ctx.lineTo(0,bladeSpan); ctx.stroke();
      ctx.globalAlpha = 0.18 + hoverPulse * 0.16;
      ctx.beginPath(); ctx.ellipse(0,0,droneSize.rotorRadius*2.3,droneSize.rotorRadius*0.8,animationTime*8+phase,0,Math.PI*2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = visual.shell;
    ctx.strokeStyle = droneColor;
    ctx.lineWidth = Math.max(1.2, tile * 0.04);
    ctx.beginPath();
    ctx.roundRect(cx - bodyW, cy - bodyH, bodyW * 2, bodyH * 1.8, bodyH * 0.55);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.ellipse(cx + bodyW * 0.24, cy + bodyH * 0.25, bodyW * 0.3, bodyH * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx + bodyW * 0.32, cy + bodyH * 0.25, Math.max(1, tile * 0.025), 0, Math.PI * 2);
    ctx.fill();
    if (visual.cargo) {
      const cargoY = cy + bodyH * 0.78 + cargoSwing;
      ctx.strokeStyle = "#dbeafe"; ctx.lineWidth = Math.max(1,tile*.025);
      ctx.beginPath(); ctx.moveTo(cx,cy+bodyH*.68); ctx.lineTo(cx,cargoY); ctx.stroke();
      ctx.fillStyle = cargo.color; ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = Math.max(1,tile*.025);
      ctx.beginPath(); ctx.roundRect(cx-bodyW*.48,cargoY,bodyW*.96,bodyH*.48,tile*.025); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(cx-bodyW*.34,cargoY+bodyH*.08,bodyW*.68,Math.max(1,bodyH*.07));
      ctx.strokeStyle = "#78350f"; ctx.beginPath(); ctx.moveTo(cx,cargoY+bodyH*.08); ctx.lineTo(cx,cargoY+bodyH*.4); ctx.stroke();
      ctx.fillStyle = "#fff7ed"; ctx.font = `800 ${Math.max(6, Math.floor(tile * 0.085))}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(cargo.itemId || "").slice(0, 5).toUpperCase(), cx, cargoY + bodyH * 0.24);
    } else {
      const toolY = cy + bodyH * 1.18;
      ctx.strokeStyle = "#f0f9ff"; ctx.lineWidth = Math.max(1,tile*.025);
      ctx.beginPath(); ctx.moveTo(cx,cy+bodyH*.78); ctx.lineTo(cx,toolY); ctx.stroke();
      ctx.fillStyle = "#67e8f9"; ctx.beginPath(); ctx.arc(cx,toolY,tile*(.04+hoverPulse*.018),0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#cffafe"; ctx.globalAlpha = hoverPulse; ctx.beginPath();
      for (let spark=0;spark<3;spark++){ const a=animationTime*9+phase+spark*Math.PI*2/3; const sx=cx+Math.cos(a)*tile*.11; const sy=toolY+Math.sin(a)*tile*.08; ctx.moveTo(sx-tile*.025,sy); ctx.lineTo(sx+tile*.025,sy); ctx.moveTo(sx,sy-tile*.025); ctx.lineTo(sx,sy+tile*.025); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = droneColor;
    ctx.lineWidth = Math.max(1, tile * 0.025);
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.45, cy - bodyH * 1.12 - rotor);
    ctx.lineTo(cx - bodyW * 1.55, cy - bodyH * 1.12 - rotor);
    ctx.moveTo(cx + bodyW * 0.45, cy - bodyH * 1.12 + rotor);
    ctx.lineTo(cx + bodyW * 1.55, cy - bodyH * 1.12 + rotor);
    ctx.stroke();
    const label = String(name || "Servisný dron");
    const fontSize = Math.max(8, Math.floor(tile * 0.17));
    ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
    const textW = ctx.measureText(label).width + 10;
    const boxH = fontSize + 6;
    const tagY = cy - tile * 0.62 - boxH;
    ctx.fillStyle = "rgba(5, 20, 32, 0.92)";
    ctx.fillRect(cx - textW / 2, tagY, textW, boxH);
    ctx.strokeStyle = droneColor;
    ctx.strokeRect(cx - textW / 2, tagY, textW, boxH);
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, tagY + boxH / 2);
    if (statusLabel) {
      const statusFont = Math.max(7, Math.floor(tile * 0.115));
      ctx.font = `800 ${statusFont}px system-ui, sans-serif`;
      const statusWidth = ctx.measureText(statusLabel).width + 8;
      ctx.fillStyle = "rgba(5, 20, 32, 0.84)";
      ctx.fillRect(cx - statusWidth / 2, tagY + boxH + 2, statusWidth, statusFont + 4);
      ctx.fillStyle = droneColor;
      ctx.fillText(statusLabel, cx, tagY + boxH + statusFont / 2 + 3);
    }
    ctx.textBaseline = "alphabetic";
    ctx.restore();
  };

  for (let index = 0; index < (state.drones?.units || []).length; index++) {
    const drone = state.drones.units[index];
    const route = getDroneRoutePoints(state, drone);
    const from = route.from;
    const to = route.to;
    const cycle = ((animationTime / 5.5 + index * 0.37) % 2);
    const returning = cycle > 1;
    const progress = returning ? 2 - cycle : cycle;
    const flight = getDroneFlightProfile(returning ? to : from, returning ? from : to, progress, returning ? "returning" : "outbound");
    const x = flight.x;
    const y = flight.y - flight.altitude;
    if (x < minTx - 2 || x > maxTx + 2 || y < minTy - 2 || y > maxTy + 2) continue;
    const battery = Math.max(0, Math.min(100, Number(drone.battery) || 0));
    const cargo = getDroneCargoVisualProfile(drone.mode, drone.itemId, flight.phase, battery);
    const statusLabel = battery < 5 ? "NABÍJA SA" : drone.mode === "repair" ? (flight.docked ? "SERVIS" : "LETÍ K STROJU") : (flight.docked ? "NAKLADÁ / VYKLADÁ" : cargo.loaded ? "PREVÁŽA NÁKLAD" : "VRACIA SA PRÁZDNY");
    drawDroneAvatar(x, y, drone.name, drone.mode, index * 1.7, statusLabel, cargo, flight);
  }

  // Kolonisti sú viditeľní priamo pri svojom pracovisku; nevyžadujú samostatné entity ani časovače.
  const colonists = state.colony?.colonists || [];
  const colonistLayoutSignature = [
    [state.hub,state.furnaceSite,state.expeditionPad,state.marketPost,state.launchPad].map((r) => r ? [r.x,r.y,r.w||1,r.h||1].join(":") : "-").join(","),
    (state.zones || []).map((z) => z.id + (z.unlocked ? "1" : "0")).join(","),
    (state.placedBuildings || []).map((b) => [b.id,b.x,b.y,b.w||1,b.h||1].join(":")).join("|")
  ].join("/");
  const professionColors = {
    botanist: "#86efac",
    miner: "#fbbf24",
    technician: "#67e8f9",
    engineer: "#c4b5fd",
    logistician: "#fbbf24",
    scout: "#fb7185",
    medic: "#fda4af",
    entertainer: "#c4b5fd"
  };
  const professionLabels = {
    botanist: "BOT",
    miner: "BAN",
    technician: "TECH",
    engineer: "INZ",
    logistician: "LOG",
    scout: "PR",
    medic: "MED",
    entertainer: "AN"
  };
  for (let index = 0; index < colonists.length; index++) {
    const colonist = colonists[index];
    const workplace = colonist.workBuildingId === "expedition_pad" ? state.expeditionPad : (state.placedBuildings || []).find((building) => building.id === colonist.workBuildingId);
    const home = state.hub || { x: 10, y: 8, w: 2, h: 2 };
    const homePoint = {
      x: home.x + home.w / 2 - 0.28 + (index % 2) * 0.56,
      y: home.y + home.h / 2 + 0.35 + (index % 3) * 0.12
    };
    const route = getColonistVisualRoute(state, colonist, home, workplace, colonistLayoutSignature);
    // Robotický pracovník používa trasu okolo prekážok, nie priamku cez stroje.
    const activity = getColonistActivityProfile(animationTime, index);
    const routeSample = sampleVisualRoute(route, activity.progress);
    const workerX = routeSample.x;
    const workerY = routeSample.y;
    if (workerX < minTx - 1 || workerX > maxTx + 1 || workerY < minTy - 1 || workerY > maxTy + 1) continue;
    const profession = colonist.profession || "botanist";
    const atWork = Boolean(workplace) && activity.atWork;
    const workAnimation = atWork ? "work" : workplace ? "walk" : "idle";
    const workProfile = atWork ? getBotWorkVisualProfile(profession, workplace.type) : null;
    const dx = routeSample.dx * activity.direction;
    const dy = routeSample.dy * activity.direction;
    drawEngineerAvatar(workerX, workerY, {
      fillColor: professionColors[profession] || "#cbd5e1",
      strokeColor: "#0f172a",
      dirX: dx,
      dirY: dy,
      facingKey: colonist,
      animState: workAnimation,
      label: `${colonist.name || "Kolonista " + (index + 1)} • ${professionLabels[profession] || "KOL"}`,
      statusLabel: workplace ? (atWork ? "PRACUJE" : "PRESUN") : "VOĽNÝ",
      robotProfile: getRobotVisualProfile(profession),
      isBot: true,
      workProfile
    });
  }

  // Trasa hráča je jemne vyznačená na zemi, aby bolo jasné, kam smeruje.
  if (Array.isArray(state.playerPath) && state.playerPath.length) {
    ctx.save();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.78)";
    ctx.fillStyle = "rgba(103, 232, 249, 0.88)";
    ctx.lineWidth = Math.max(2, tile * 0.045);
    ctx.setLineDash([tile * 0.16, tile * 0.12]);
    ctx.beginPath();
    ctx.moveTo(state.player.x * tile, state.player.y * tile);
    for (const point of state.playerPath) ctx.lineTo(point.x * tile, point.y * tile);
    ctx.stroke();
    ctx.setLineDash([]);
    const destination = state.playerPath[state.playerPath.length - 1];
    ctx.beginPath();
    ctx.arc(destination.x * tile, destination.y * tile, tile * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const rp = state.remotePlayer;
  if (rp && rp.active) {
    drawEngineerAvatar(rp.x, rp.y, {
      fillColor: "#f472b6",
      strokeColor: "#ffffff",
      dirX: rp.dirX ?? 1,
      dirY: rp.dirY ?? 0,
      facingKey: rp,
      animState: rp.animState || "idle",
      mineProgress: rp.mineProgress || 0,
      label: "SPOLUHRÁČ"
    });
  }

  const p = state.player;
  drawEngineerAvatar(p.x, p.y, {
    fillColor: "#38bdf8",
    strokeColor: "#f8fafc",
    dirX: p.dirX ?? 1,
    dirY: p.dirY ?? 0,
    facingKey: p,
    animState: p.animState || "idle",
    mineProgress: p.mineProgress || 0
  });

  // Fog of War is a final world-space occlusion layer: it conceals buildings,
  // deposits, workers and avatars in every unexplored or progression-locked tile, not just terrain.
  ctx.save();
  ctx.fillStyle = "rgba(5, 11, 20, 0.985)";
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (!isTileUnlocked(state, tx, ty) || !isTileExplored(state, tx, ty)) {
        ctx.fillRect(tx * tile, ty * tile, tile, tile);
      }
    }
  }

  // Boundary segments inherit the biome of the last explored ground.
  // This gives each frontier a recognizable signal while the opaque fog still
  // fully conceals every unexplored tile and every object behind it.
  const boundarySegments = new Map();
  const addBoundarySegment = (biomeId, x1, y1, x2, y2) => {
    if (!boundarySegments.has(biomeId)) boundarySegments.set(biomeId, []);
    boundarySegments.get(biomeId).push([x1, y1, x2, y2]);
  };
  const biomeAtExploredTile = (tx, ty) => {
    const centerX = tx + 0.5;
    const centerY = ty + 0.5;
    const region = getBiomeRegionAt(state.planetId, centerX, centerY);
    return region?.biome || "rustlands";
  };
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isTileUnlocked(state, tx, ty) && isTileExplored(state, tx, ty)) continue;
      const left = tx * tile;
      const top = ty * tile;
      const neighbors = [
        [tx - 1, ty, left, top, left, top + tile],
        [tx + 1, ty, left + tile, top, left + tile, top + tile],
        [tx, ty - 1, left, top, left + tile, top],
        [tx, ty + 1, left, top + tile, left + tile, top + tile]
      ];
      for (const [nx, ny, x1, y1, x2, y2] of neighbors) {
        if (isTileUnlocked(state, nx, ny) && isTileExplored(state, nx, ny)) {
          addBoundarySegment(biomeAtExploredTile(nx, ny), x1, y1, x2, y2);
        }
      }
    }
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [biomeId, segments] of boundarySegments) {
    const profile = getFogBoundaryProfile(biomeId);
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segments) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(5, 12, 23, 0.48)";
    ctx.lineWidth = Math.max(7, tile * 0.62);
    ctx.stroke();
    ctx.shadowColor = profile.glow;
    ctx.shadowBlur = Math.max(5, tile * 0.34);
    ctx.strokeStyle = profile.glow;
    ctx.lineWidth = Math.max(4, tile * 0.3);
    ctx.stroke();
    ctx.shadowBlur = Math.max(2, tile * 0.12);
    ctx.strokeStyle = profile.edge;
    ctx.lineWidth = Math.max(1.5, tile * 0.075);
    ctx.stroke();
  }
  ctx.restore();

  // Signál sektora zostáva viditeľný nad hmlou, ale samotný bióm,
  // ložiská a stavby ostávajú skryté až do skutočného odomknutia.
  for (const zone of state.zones || []) {
    if (zone.unlocked || zone.padX == null || zone.padY == null) continue;
    const px = zone.padX * tile;
    const py = zone.padY * tile;
    if (px < minTx * tile - tile || px > (maxTx + 1) * tile || py < minTy * tile - tile || py > (maxTy + 1) * tile) continue;
    const signal = getBiomeZoneSignalProfile(state, zone.id);
    const pulse = 0.5 + 0.5 * Math.sin(animationTime * (signal ? 1.65 + signal.strength * 1.6 : 2.4) + zone.padX * 0.4 + zone.padY * 0.3);
    const beaconSize = tile * 0.34;
    const color = signal?.color || "#facc15";
    const cx = px + tile * 0.5;
    const cy = py + tile * 0.5;
    ctx.save();
    // Rozširujúce sa vlny dávajú pocit vzdialeného vysielača.
    if (signal) {
      for (let ring = 0; ring < 2; ring++) {
        const phase = (animationTime * (0.22 + signal.strength * 0.1) + ring * 0.5) % 1;
        ctx.globalAlpha = (1 - phase) * (0.12 + signal.strength * 0.13);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        ctx.arc(cx, cy, tile * (0.48 + phase * (0.5 + signal.strength * 0.18)), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 0.72 + pulse * 0.25;
    ctx.shadowColor = color;
    ctx.shadowBlur = tile * (0.18 + pulse * 0.12);
    ctx.fillStyle = "rgba(13, 27, 39, 0.96)";
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, tile * 0.055);
    ctx.beginPath();
    ctx.roundRect(cx - beaconSize, cy - beaconSize, beaconSize * 2, beaconSize * 2, tile * 0.12);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.font = `900 ${Math.max(11, Math.floor(tile * 0.34))}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(signal ? "⌁" : "+", cx, cy - tile * 0.015);
    ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.15))}px system-ui, sans-serif`;
    ctx.fillText(signal ? `${signal.found}/${signal.total} STOPY` : `${Math.max(0, Number(zone.cost) || 0)} CR`, cx, cy + tile * 0.31);
    if (signal && tile >= 30) {
      ctx.font = `700 ${Math.max(7, Math.floor(tile * 0.12))}px system-ui, sans-serif`;
      ctx.fillStyle = color;
      ctx.fillText(signal.ready ? "ODHALENIE PRIPRAVENÉ" : "VYSIELA NEZNÁMY UZOL", cx, cy + tile * 0.66);
    }
    ctx.restore();
  }

  // A story discovery briefly sends a visible signal wave across the newly
  // opened sector. It is tied to saved planetary time, so it remains deterministic
  // across render rates and naturally fades without a timer or particle system.
  const discoveryReveal = state.biomeDiscoveryReveal;
  if (discoveryReveal?.zoneId) {
    const revealZone = (state.zones || []).find((zone) => zone.id === discoveryReveal.zoneId && zone.unlocked);
    const age = (Number(state.environment?.elapsed) || 0) - (Number(discoveryReveal.startedAt) || 0);
    if (revealZone && age >= 0 && age < 7.5) {
      const progress = Math.min(1, age / 7.5);
      const fade = Math.sin(Math.PI * progress) * (1 - progress * 0.18);
      const cx = ((revealZone.x1 + revealZone.x2) * 0.5) * tile;
      const cy = ((revealZone.y1 + revealZone.y2) * 0.5) * tile;
      const maxRadius = Math.hypot(revealZone.x2 - revealZone.x1, revealZone.y2 - revealZone.y1) * tile * 0.56;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = Math.max(2, tile * 0.075);
      for (let ring = 0; ring < 3; ring++) {
        const phase = (progress + ring / 3) % 1;
        const radius = maxRadius * phase;
        ctx.globalAlpha = fade * (1 - phase) * 0.62;
        ctx.strokeStyle = ring === 0 ? "#a5f3fc" : "#38bdf8";
        ctx.shadowColor = "#67e8f9";
        ctx.shadowBlur = tile * 0.45;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(tile * 0.2, radius), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = fade * 0.3;
      ctx.strokeStyle = "#cffafe";
      ctx.lineWidth = Math.max(1, tile * 0.035);
      ctx.shadowBlur = tile * 0.2;
      for (let ray = 0; ray < 8; ray++) {
        const angle = ray * Math.PI / 4 + progress * 0.22;
        const inner = tile * 0.55;
        const outer = maxRadius * (0.25 + progress * 0.72);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
        ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore();

  // Jemná atmosféra sa viaže na bióm, v ktorom sa práve nachádza hráč.
  // Efekty sú kreslené priamo bez particle objektov alebo zásahu do simulácie.
  const playerRegion = getBiomeRegionAt(state.planetId, p.x, p.y);
  if (playerRegion?.biome && graphicsSettings.atmosphere !== false) {
    drawBiomeAtmosphere(ctx, playerRegion.biome, vw, vh, animationTime, state.environment?.weather || "clear");
    if (state.biomeEvents?.activeBiome === playerRegion.biome && Number(state.biomeEvents.activeRemaining) > 0) {
      drawBiomeFieldEventAtmosphere(ctx, playerRegion.biome, vw, vh, animationTime, Number(state.biomeEvents.activeRemaining));
    }
  }

  // Denný cyklus a počasie sú iba ľahká obrazovková vrstva; nemenia geometriu sveta.
  const environment = state.environment || { elapsed: 0, weather: "clear" };
  const daylight = getDaylight(environment);
  const nightAlpha = (1 - daylight) * 0.34;
  if (nightAlpha > 0.015) {
    ctx.fillStyle = `rgba(8, 15, 38, ${nightAlpha})`;
    ctx.fillRect(0, 0, vw, vh);
  }
  if (environment.weather === "rain" || environment.weather === "storm") {
    const storm = environment.weather === "storm";
    ctx.save();
    ctx.strokeStyle = storm ? "rgba(176, 205, 230, 0.34)" : "rgba(190, 220, 245, 0.23)";
    ctx.lineWidth = storm ? 1.6 : 1.1;
    const rainTime = Number(environment.elapsed) || 0;
    const drops = Math.min(42, Math.max(16, Math.floor(vw * vh / 26000)));
    for (let i = 0; i < drops; i++) {
      const seed = i * 97.31;
      const x = ((seed * 13 + rainTime * (storm ? 190 : 125)) % (vw + 50)) - 25;
      const y = ((seed * 29 + rainTime * (storm ? 330 : 245)) % (vh + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (storm ? 8 : 4), y + (storm ? 18 : 12));
      ctx.stroke();
    }
    ctx.restore();
    if (storm) {
      const lightning = getStormLightningProfile(rainTime);
      ctx.fillStyle = "rgba(24, 39, 61, 0.09)";
      ctx.fillRect(0, 0, vw, vh);
      if (lightning.flash > 0) {
        ctx.save();
        ctx.globalAlpha = lightning.flash * 0.2;
        ctx.fillStyle = "#d9efff";
        ctx.fillRect(0, 0, vw, vh);
        ctx.globalAlpha = lightning.flash * 0.9;
        ctx.strokeStyle = "#d8f2ff";
        ctx.lineWidth = Math.max(1.5, Math.min(4, vw * 0.003));
        ctx.shadowColor = "#8bdcff";
        ctx.shadowBlur = Math.max(8, vw * 0.035);
        const strikeX = vw * lightning.strikeX;
        const bolt = [
          [0, 0.04], [-0.025, 0.19], [0.018, 0.2], [-0.04, 0.39],
          [0.008, 0.35], [-0.018, 0.58]
        ];
        ctx.beginPath();
        bolt.forEach(([offset, y], index) => {
          const x = strikeX + offset * vw;
          const py = y * vh;
          if (index === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        });
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (environment.weather === "wind") {
    ctx.save();
    ctx.strokeStyle = "rgba(238, 199, 143, 0.14)";
    ctx.lineWidth = 1.2;
    const windTime = Number(environment.elapsed) || 0;
    for (let i = 0; i < 12; i++) {
      const y = ((i * 83 + windTime * 34) % (vh + 30)) - 15;
      const x = ((i * 149 + windTime * 82) % (vw + 100)) - 50;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 24 + (i % 3) * 10, y - 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ukazovateľ smeru a vzdialenosti na okraji obrazovky, ak je spoluhráč mimo záber
  if (rp && rp.active) {
    const rScreenX = ox + rp.x * tile;
    const rScreenY = oy + rp.y * tile;
    if (rScreenX < 18 || rScreenX > vw - 18 || rScreenY < 56 || rScreenY > vh - 76) {
      const cx = vw / 2;
      const cy = vh / 2;
      const dx = rScreenX - cx;
      const dy = rScreenY - cy;
      const ang = Math.atan2(dy, dx);
      const maxX = Math.max(40, vw / 2 - 42);
      const maxY = Math.max(40, vh / 2 - 84);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const scale = Math.min(
        Math.abs(cos) > 1e-4 ? maxX / Math.abs(cos) : Infinity,
        Math.abs(sin) > 1e-4 ? maxY / Math.abs(sin) : Infinity
      );
      const ix = cx + cos * scale;
      const iy = cy + sin * scale;
      const distTiles = Math.max(1, Math.round(Math.hypot(rp.x - p.x, rp.y - p.y)));
      const badgeLabel = `${distTiles}m`;

      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.beginPath();
      ctx.arc(ix, iy, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(ix + cos * 10, iy + sin * 10);
      ctx.rotate(ang);
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#fdf2f8";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeLabel, ix - cos * 3, iy - sin * 3);
      ctx.restore();
    }
  }

  const safeTop = Math.max(58, Number(state._hudSafeTop) || 76);
  const safeBottom = Math.max(76, Number(state._hudSafeBottom) || 96);
  const activeId = state.movingBuildingId || state.selectedBuildingId;
  // Contextové tlačidlá patria výhradne do Build Mode. V režime hrania
  // nesmú byť ani vykreslené, ani vložené do hit-test zoznamu.
  if (state.buildMode && activeId) {
    const b = state.placedBuildings.find((item) => item.id === activeId);
    if (b) {
      const rawBx = ox + (b.x + 0.5) * tile;
      const rawBy = oy + b.y * tile - 24;
      const bx = Math.max(98, Math.min(vw - 98, rawBx));
      const minY = safeTop + 22;
      const maxY = Math.max(minY, vh - safeBottom - 22);
      const by = rawBy < minY
        ? Math.min(maxY, oy + (b.y + 1) * tile + 26)
        : Math.min(maxY, rawBy);
      const buttons = [
        { id: "rotate", label: "↻", x: bx - 72, y: by, r: 20, bg: "#0284c7" },
        { id: "move_b", label: "✥", x: bx - 24, y: by, r: 20, bg: "#0369a1" },
        { id: "sell_b", label: "🗑", x: bx + 24, y: by, r: 20, bg: "#b91c1c" },
        { id: "confirm", label: "✓", x: bx + 72, y: by, r: 20, bg: "#15803d" }
      ];
      for (const btn of buttons) {
        floatingActionButtons.push(btn);
        ctx.fillStyle = btn.bg;
        ctx.beginPath();
        ctx.arc(btn.x, btn.y, btn.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "700 14px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(btn.label, btn.x, btn.y + 0.5);
      }
      ctx.textBaseline = "alphabetic";
    }
  } else if (state.buildMode && previewTile && previewType) {
    const rawBx = ox + (previewTile.x + 0.5) * tile;
    const rawBy = oy + previewTile.y * tile - 24;
    const bx = Math.max(54, Math.min(vw - 54, rawBx));
    const minY = safeTop + 22;
    const maxY = Math.max(minY, vh - safeBottom - 22);
    const by = rawBy < minY
      ? Math.min(maxY, oy + (previewTile.y + 1) * tile + 26)
      : Math.min(maxY, rawBy);
    const buttons = [
      { id: "rotate", label: "↻", x: bx - 26, y: by, r: 20, bg: "#0284c7" },
      { id: "confirm", label: "✓", x: bx + 26, y: by, r: 20, bg: "#15803d" }
    ];
    for (const btn of buttons) {
      floatingActionButtons.push(btn);
      ctx.fillStyle = btn.bg;
      ctx.beginPath();
      ctx.arc(btn.x, btn.y, btn.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(btn.label, btn.x, btn.y + 0.5);
    }
    ctx.textBaseline = "alphabetic";
  }
  // Záver kampane AETHEL-4: trvalý, ale nenápadný stavový banner.
  // Je vykreslený až nad svetom a nemení ovládanie ani simuláciu.
  if (state.planetCompleted) {
    const pulse = 0.5 + 0.5 * Math.sin(animationTime * 2.1);
    const panelW = Math.min(390, vw - 28);
    const panelH = 54;
    const panelX = (vw - panelW) / 2;
    const panelY = Math.max(12, safeTop - 48);
    ctx.save();
    ctx.fillStyle = "rgba(5, 24, 35, 0.92)";
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 9);
    ctx.fill();
    ctx.strokeStyle = `rgba(103, 232, 249, ${0.55 + pulse * 0.4})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#a5f3fc";
    ctx.font = "900 10px system-ui, sans-serif";
    ctx.fillText("AETHEL-4  •  MISIA DOKONČENÁ", vw / 2, panelY + 17);
    ctx.fillStyle = "#f0fdff";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText("Planéta bola úspešne obnovená", vw / 2, panelY + 37);
    ctx.restore();
  }

}
