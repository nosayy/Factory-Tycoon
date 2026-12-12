import { TEXTURE_ATLASES, getAtlasCellRect } from "./textureAtlases.js";

const ITEM_INDEX = Object.freeze({
  "iron_ore": 0,
  "copper_ore": 1,
  "silicon_ore": 2,
  "nickel_ore": 3,
  "malachite": 4,
  "prism_shard": 5,
  "sulfur_crystal": 6,
  "geothermal_core": 7,
  "nickel_ingot": 8,
  "malachite_ingot": 9,
  "prism_lens": 10,
  "sulfur_compound": 11,
  "geothermal_cell": 12,
  "aethel_alloy": 13,
  "prism_array": 14,
  "thermal_composite": 15,
  "iron_ingot": 16,
  "copper_ingot": 17,
  "silicon_wafer": 18,
  "wire_coil": 19,
  "iron_plate": 20,
  "power_coil": 21,
  "coal": 22,
  "oil": 23,
  "titanium": 24,
  "crystal": 25,
  "uranium": 26,
  "titanium_ingot": 27,
  "crystal_core": 28,
  "uranium_pellet": 29,
  "titanium_frame": 30,
  "crystal_capacitor": 31,
  "ration_pack": 32,
  "fuel": 33,
  "polymer": 34,
  "composite_panel": 35,
  "uranium_cell": 36
});
const atlas = Object.freeze({ src: "../Assets/item-sprite-atlas.svg?v=item-iso-v1", columns: 5, rows: 8, cellWidth: 160, cellHeight: 160, count: 37 });
const image = typeof Image !== "undefined" ? new Image() : null;
let bitmap = null;
if (image) {
  image.decoding = "async";
  image.onload = () => {
    if (typeof createImageBitmap !== "function") return;
    createImageBitmap(image).then((next) => { bitmap?.close?.(); bitmap = next; }).catch(() => {});
  };
  image.src = new URL(atlas.src, import.meta.url).href;
}

export function getItemSpriteIndex(itemId) {
  return Object.prototype.hasOwnProperty.call(ITEM_INDEX, itemId) ? ITEM_INDEX[itemId] : -1;
}

export function drawItemSprite(ctx, itemId, cx, cy, size, alpha = 1) {
  const source = bitmap || (image?.complete && image.naturalWidth ? image : null);
  const cell = getAtlasCellRect(atlas, getItemSpriteIndex(itemId));
  if (!source || !cell) return false;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(source, cell.x, cell.y, cell.width, cell.height, cx - size / 2, cy - size / 2, size, size);
  ctx.restore();
  return true;
}

export function areItemSpritesReady() {
  return Boolean(bitmap || (image?.complete && image.naturalWidth));
}
