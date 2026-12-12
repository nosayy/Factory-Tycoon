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


const STRUCTURE_SVG_ASSETS = Object.freeze({
  hub: "../Assets/Structures/hub-main-colony-headquarters.svg",
  furnace_1: "../Assets/Structures/central-smelting-furnace-repair-phase-1.svg",
  furnace_2: "../Assets/Structures/central-smelting-furnace-operational-phase-2.svg",
  furnace_3: "../Assets/Structures/central-smelting-furnace-active-smelting.svg"
});
const structureSvgImages = new Map();

if (typeof Image !== "undefined") {
  for (const [structureId, path] of Object.entries(STRUCTURE_SVG_ASSETS)) {
    const image = new Image();
    image.decoding = "async";
    image.src = new URL(path, import.meta.url).href;
    structureSvgImages.set(structureId, image);
  }
}

export function getStructureSvgAssetPath(structureId) {
  return STRUCTURE_SVG_ASSETS[structureId] || null;
}

export function isSpecialStructureAtlasReady() {
  return [...structureSvgImages.values()].some((image) => image.complete && image.naturalWidth > 0);
}

export function drawStructureSvgSprite(ctx, structureId, x, y, width, height, alpha = 1) {
  const image = structureSvgImages.get(structureId);
  if (!image || !image.complete || !image.naturalWidth || !ctx?.drawImage) return false;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, Number(alpha) || 0));
  ctx.drawImage(image, x, y, width, height);
  ctx.restore();
  return true;
}

function drawProceduralSpecialStructureSprite(ctx, structureId, x, y, width, height, alpha = 1) {
  if (!ctx?.save || !ctx?.beginPath || !ctx?.moveTo || !ctx?.lineTo || !ctx?.fill || !ctx?.stroke) return false;
  const cx = x + width * 0.5;
  const baseY = y + height * 0.79;
  const baseRx = width * 0.46;
  const baseRy = height * 0.16;
  const stage = Number(String(structureId).match(/_(\\d+)$/)?.[1] || 0);
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, Number(alpha) || 0));
  ctx.fillStyle = "#182b38";
  ctx.strokeStyle = "#718493";
  ctx.lineWidth = Math.max(1.2, width * 0.012);
  ctx.beginPath();
  ctx.moveTo(cx, baseY - baseRy);
  ctx.lineTo(cx + baseRx, baseY);
  ctx.lineTo(cx, baseY + baseRy);
  ctx.lineTo(cx - baseRx, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (String(structureId).startsWith("launch_module_")) {
    const bodyW = width * (0.25 + Math.min(stage, 4) * 0.012);
    const bodyH = height * (0.34 + Math.min(stage, 4) * 0.035);
    const bodyY = baseY - baseRy - bodyH * 0.82;
    ctx.fillStyle = "#344b5c";
    ctx.fillRect(cx - bodyW * 0.5, bodyY, bodyW, bodyH);
    ctx.strokeStyle = "#9aabba";
    ctx.strokeRect(cx - bodyW * 0.5, bodyY, bodyW, bodyH);
    ctx.fillStyle = stage >= 2 ? "#67e8f9" : "#64748b";
    ctx.fillRect(cx - bodyW * 0.28, bodyY + bodyH * 0.24, bodyW * 0.56, bodyH * 0.12);
    ctx.fillStyle = "#1e3442";
    ctx.fillRect(cx - bodyW * 0.7, baseY - baseRy * 0.6, bodyW * 0.16, baseRy * 1.4);
    ctx.fillRect(cx + bodyW * 0.54, baseY - baseRy * 0.6, bodyW * 0.16, baseRy * 1.4);
    if (stage >= 3) {
      ctx.strokeStyle = "#67e8f9";
      ctx.beginPath(); ctx.moveTo(cx, bodyY); ctx.lineTo(cx, bodyY - height * 0.12); ctx.stroke();
    }
  } else if (structureId === "expedition_center") {
    const bw = width * 0.42, bh = height * 0.28, by = baseY - baseRy - height * 0.23;
    ctx.fillStyle = "#344b5c";
    ctx.fillRect(cx - bw / 2, by, bw, bh);
    ctx.strokeStyle = "#8da2b2"; ctx.strokeRect(cx - bw / 2, by, bw, bh);
    ctx.fillStyle = "#67e8f9"; ctx.fillRect(cx - bw * 0.31, by + bh * 0.2, bw * 0.62, bh * 0.12);
    ctx.strokeStyle = "#94a3b8"; ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx, by - height * 0.16); ctx.stroke();
    ctx.fillStyle = "#67e8f9"; ctx.beginPath(); ctx.arc(cx, by - height * 0.16, Math.max(2, width * 0.018), 0, Math.PI * 2); ctx.fill();
  } else if (structureId === "market_post") {
    const bw = width * 0.38, bh = height * 0.22, by = baseY - baseRy - height * 0.19;
    ctx.fillStyle = "#59452d"; ctx.fillRect(cx - bw / 2, by, bw, bh);
    ctx.strokeStyle = "#d6a85e"; ctx.strokeRect(cx - bw / 2, by, bw, bh);
    ctx.fillStyle = "#e7b85f";
    ctx.beginPath(); ctx.moveTo(cx - bw * 0.62, by); ctx.lineTo(cx, by - height * 0.11); ctx.lineTo(cx + bw * 0.62, by); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff1bd"; ctx.font = "bold 10px system-ui"; ctx.textAlign = "center"; ctx.fillText("CR", cx, by + bh * 0.66);
  } else if (structureId === "research_station") {
    const domeY = baseY - baseRy - height * 0.24;
    ctx.fillStyle = "#1d4054"; ctx.strokeStyle = "#67e8f9";
    ctx.beginPath(); ctx.ellipse(cx, domeY, width * 0.22, height * 0.15, 0, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, domeY - height * 0.15); ctx.lineTo(cx, domeY - height * 0.29); ctx.stroke();
    ctx.fillStyle = "#a5f3fc"; ctx.beginPath(); ctx.arc(cx, domeY - height * 0.29, Math.max(2, width * 0.02), 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.restore();
    return false;
  }
  ctx.restore();
  return true;
}

export function drawSpecialStructureSprite(ctx, structureId, x, y, width, height, alpha = 1) {
  if (getStructureSvgAssetPath(structureId)) {
    return drawStructureSvgSprite(ctx, structureId, x, y, width, height, alpha);
  }
  return drawProceduralSpecialStructureSprite(ctx, structureId, x, y, width, height, alpha);
}
