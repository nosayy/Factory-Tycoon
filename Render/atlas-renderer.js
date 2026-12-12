import { TEXTURE_ATLASES, getAtlasCellRect } from "./textureAtlases.js";

function atlasTileNoise(x, y, salt = 0) {
  let value = (Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263) + Math.imul(salt + 1, 1442695041)) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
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

export function drawBiomeTerrainAtlas(ctx, motif, px, py, tile, tx, ty) {
  const source = terrainAtlasBitmap || (terrainAtlasImage?.complete && terrainAtlasImage.naturalWidth ? terrainAtlasImage : null);
  const cell = getAtlasCellRect(terrainAtlasLayout, getBiomeTerrainAtlasIndex(motif));
  if (!source || !cell) return false;
  ctx.save();
  if (atlasTileNoise(tx, ty, 151) > 0.5) {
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

export function drawResourceAtlasSprite(ctx, itemId, cx, cy, radius, alpha = 1) {
  const source = resourceAtlasBitmap || (resourceAtlasImage?.complete && resourceAtlasImage.naturalWidth ? resourceAtlasImage : null);
  const cell = getAtlasCellRect(resourceAtlasLayout, getResourceAtlasIndex(itemId));
  if (!source || !cell) return false;
  const size = radius * 2.12;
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

export function drawRuinAtlasSprite(ctx, ruin, cx, cy, size) {
  const source = ruinAtlasBitmap || (ruinAtlasImage?.complete && ruinAtlasImage.naturalWidth ? ruinAtlasImage : null);
  const cell = getAtlasCellRect(ruinAtlasLayout, getRuinAtlasIndex(ruin?.biome));
  if (!source || !cell) return false;
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, cx - size / 2, cy - size / 2, size, size);
  return true;
}

const BIOME_DECORATION_INDEX = Object.freeze({ strata: 0, dune: 3, crystal: 6, mire: 9, lava: 12 });
export function getBiomeDecorationAtlasIndex(motif, variant = 0) {
  const base = Object.prototype.hasOwnProperty.call(BIOME_DECORATION_INDEX, motif) ? BIOME_DECORATION_INDEX[motif] : 0;
  const variation = Number.isFinite(Number(variant)) ? Math.abs(Math.floor(Number(variant))) % 3 : 0;
  return base + variation;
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
export function drawBiomeDecorationAtlas(ctx, motif, cx, cy, size, sway = 0, alpha = 1, variant = 0) {
  const source = decorationAtlasBitmap || (decorationAtlasImage?.complete && decorationAtlasImage.naturalWidth ? decorationAtlasImage : null);
  const cell = getAtlasCellRect(decorationAtlasLayout, getBiomeDecorationAtlasIndex(motif, variant));
  if (!source || !cell) return false;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sway);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, -size / 2, -size, size, size);
  ctx.restore();
  return true;
}

const industrialDecorationAtlasLayout = TEXTURE_ATLASES.industrialDecorations;
const industrialDecorationAtlasImage = typeof Image !== "undefined" ? new Image() : null;
let industrialDecorationAtlasBitmap = null;
if (industrialDecorationAtlasImage) {
  industrialDecorationAtlasImage.decoding = "async";
  industrialDecorationAtlasImage.onload = () => {
    if (typeof createImageBitmap !== "function") return;
    createImageBitmap(industrialDecorationAtlasImage).then((bitmap) => {
      industrialDecorationAtlasBitmap?.close?.();
      industrialDecorationAtlasBitmap = bitmap;
    }).catch(() => {});
  };
  industrialDecorationAtlasImage.src = new URL(industrialDecorationAtlasLayout.src, import.meta.url).href;
}

export function drawIndustrialDecorationAtlas(ctx, type, cx, cy, size, alpha = 1) {
  const index = ({ lamp: 0, fence: 1, pipe: 2, crates: 3, sign: 4 })[type];
  const source = industrialDecorationAtlasBitmap || (industrialDecorationAtlasImage?.complete && industrialDecorationAtlasImage.naturalWidth ? industrialDecorationAtlasImage : null);
  const cell = getAtlasCellRect(industrialDecorationAtlasLayout, index);
  if (!source || !cell) return false;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, Number(alpha) || 0));
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, cx - size / 2, cy - size, size, size);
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

export function isBuildingAtlasReady() {
  return Boolean(buildingAtlasBitmap || (buildingAtlasImage?.complete && buildingAtlasImage.naturalWidth));
}

export function drawBuildingAtlasSprite(ctx, index, x, y, width, height) {
  const source = buildingAtlasBitmap ||
    (buildingAtlasImage?.complete && buildingAtlasImage.naturalWidth ? buildingAtlasImage : null);
  const cell = getAtlasCellRect(buildingAtlasLayout, index);
  if (!source || !cell) return false;
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, x, y, width, height);
  return true;
}


const SPECIAL_STRUCTURE_ATLAS_INDEX = Object.freeze({
  furnace_0: 0, furnace_1: 1, furnace_2: 2, furnace_3: 3,
  launch_module_0: 4, launch_module_1: 5, launch_module_2: 6,
  launch_module_3: 7, launch_module_4: 8,
  expedition_center: 9, market_post: 10, research_station: 11
});

export function getSpecialStructureAtlasIndex(structureId) {
  return Object.prototype.hasOwnProperty.call(SPECIAL_STRUCTURE_ATLAS_INDEX, structureId)
    ? SPECIAL_STRUCTURE_ATLAS_INDEX[structureId]
    : null;
}

const specialStructureAtlasLayout = TEXTURE_ATLASES.specialStructures;
const specialStructureAtlasImage = typeof Image !== "undefined" ? new Image() : null;
let specialStructureAtlasBitmap = null;
if (specialStructureAtlasImage) {
  specialStructureAtlasImage.decoding = "async";
  specialStructureAtlasImage.onload = () => {
    if (typeof createImageBitmap !== "function") return;
    createImageBitmap(specialStructureAtlasImage).then((bitmap) => {
      specialStructureAtlasBitmap?.close?.();
      specialStructureAtlasBitmap = bitmap;
    }).catch(() => {
      // Keep the decoded SVG Image as a fallback on mobile browsers.
    });
  };
  specialStructureAtlasImage.src = new URL(specialStructureAtlasLayout.src, import.meta.url).href;
}

export function isSpecialStructureAtlasReady() {
  return Boolean(specialStructureAtlasBitmap ||
    (specialStructureAtlasImage?.complete && specialStructureAtlasImage.naturalWidth));
}

export function drawSpecialStructureSprite(ctx, structureId, x, y, width, height, alpha = 1) {
  const index = getSpecialStructureAtlasIndex(structureId);
  const source = specialStructureAtlasBitmap ||
    (specialStructureAtlasImage?.complete && specialStructureAtlasImage.naturalWidth ? specialStructureAtlasImage : null);
  const cell = getAtlasCellRect(specialStructureAtlasLayout, index);
  if (!source || !cell || !ctx?.drawImage) return false;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, Number(alpha) || 0));
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, x, y, width, height);
  ctx.restore();
  return true;
}
