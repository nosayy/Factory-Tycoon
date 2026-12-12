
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
export function getItemSpriteIndex(itemId) {
  return Object.prototype.hasOwnProperty.call(ITEM_INDEX, itemId) ? ITEM_INDEX[itemId] : -1;
}

export function drawItemSprite() { return false; }

export function areItemSpritesReady() { return false; }
