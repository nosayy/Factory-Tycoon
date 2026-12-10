const AETHEL_LEGACY_SIZE = 34;
const AETHEL_WORLD_SIZE = 80;
const AETHEL_SCALE = AETHEL_WORLD_SIZE / AETHEL_LEGACY_SIZE;
const scaleTileCenter = (value) => Math.max(0, Math.min(AETHEL_WORLD_SIZE - 1,
  Math.round((Number(value) + 0.5) * AETHEL_SCALE - 0.5)
));
const scaleZoneBounds = (zone) => ({
  ...zone,
  x1: Math.floor(zone.x1 * AETHEL_SCALE),
  y1: Math.floor(zone.y1 * AETHEL_SCALE),
  x2: Math.min(AETHEL_WORLD_SIZE - 1, Math.ceil((zone.x2 + 1) * AETHEL_SCALE) - 1),
  y2: Math.min(AETHEL_WORLD_SIZE - 1, Math.ceil((zone.y2 + 1) * AETHEL_SCALE) - 1),
  padX: Number.isFinite(zone.padX) ? scaleTileCenter(zone.padX) : zone.padX,
  padY: Number.isFinite(zone.padY) ? scaleTileCenter(zone.padY) : zone.padY
});
const scaleWorldPoint = (point) => ({ ...point, x: scaleTileCenter(point.x), y: scaleTileCenter(point.y) });

export const PLANETS = {
  "aethel-4": {
    id: "aethel-4",
    name: "AETHEL-4",
    difficulty: 1,
    targetPlayMinutes: 300, // ~5 hodín rozsiahla oddychová mapa
    mapSize: 80,
    groundPrimary: "#33251e",
    biomes: {
      rustlands: { name: "Planina železnej hrdze", base: "#332820", alternate: "#3d3026", accent: "#9b6840", motif: "strata", surveyBonus: { item: "nickel_ore", multiplier: 1.05, label: "+5 % výťažnosť niklu" } },
      copper_dunes: { name: "Medené duny", base: "#473021", alternate: "#563a27", accent: "#e28a45", motif: "dune", surveyBonus: { item: "malachite", multiplier: 1.05, label: "+5 % výťažnosť malachitu" } },
      silicon_highlands: { name: "Kremíkové výšiny", base: "#263848", alternate: "#304657", accent: "#78d8ef", motif: "crystal", surveyBonus: { item: "prism_shard", multiplier: 1.05, label: "+5 % výťažnosť prizmatických úlomkov" } },
      carbon_basin: { name: "Uhoľná panva", base: "#27322f", alternate: "#344039", accent: "#8da18b", motif: "mire", surveyBonus: { item: "sulfur_crystal", multiplier: 1.05, label: "+5 % výťažnosť sírnych kryštálov" } },
      volcanic_rift: { name: "Vulkanická roklina", base: "#3e2528", alternate: "#4b2b2d", accent: "#fb784a", motif: "lava", surveyBonus: { item: "geothermal_core", multiplier: 1.05, label: "+5 % výťažnosť geotermálnych jadier" } }
    },
    groundSecondary: "#2d201a",
    lockedGround: "#161b23",
    zones: [
      { id: "start_zone", name: "Centrálna plošina", biome: "rustlands", x1: 6, y1: 6, x2: 17, y2: 18, unlocked: true, cost: 0, padX: null, padY: null },
      { id: "east_copper_zone", name: "Východná medená pláň", biome: "copper_dunes", x1: 18, y1: 6, x2: 26, y2: 18, unlocked: false, cost: 220, padX: 17, padY: 11 },
      { id: "north_silicon_zone", name: "Severný kremíkový hrebeň", biome: "silicon_highlands", x1: 6, y1: 2, x2: 26, y2: 5, unlocked: false, cost: 360, padX: 12, padY: 6 },
      { id: "south_industrial_zone", name: "Južný priemyselný sektor", biome: "rustlands", x1: 6, y1: 19, x2: 28, y2: 29, unlocked: false, cost: 520, padX: 12, padY: 18 },
      { id: "west_coal_zone", name: "Západná uhoľná panva", biome: "carbon_basin", x1: 2, y1: 10, x2: 5, y2: 20, unlocked: false, cost: 450, padX: 6, padY: 14 },
      { id: "deep_volcano_zone", name: "Vulkanická roklina (Titán a Urán)", biome: "volcanic_rift", x1: 27, y1: 19, x2: 32, y2: 30, unlocked: false, cost: 900, padX: 26, padY: 22 }
    ].map(scaleZoneBounds),
    ruins: [
      { id: "ruin_rust_archive", name: "Archív prvej kolónie", biome: "rustlands", x: 16, y: 16, rewardCredits: 60, salvageItem: "iron_plate", salvageQuantity: 2, lore: "Záznamy dokazujú, že prvá posádka skúšala stabilizovať energetickú sieť." },
      { id: "ruin_copper_relay", name: "Medený komunikačný uzol", biome: "copper_dunes", x: 24, y: 12, rewardCredits: 80, salvageItem: "wire_coil", salvageQuantity: 2, lore: "Starý vysielač obsahuje mapu podzemných medených žíl." },
      { id: "ruin_silicon_lab", name: "Kryštálové laboratórium", biome: "silicon_highlands", x: 20, y: 3, rewardCredits: 100, salvageItem: "silicon_wafer", salvageQuantity: 2, lore: "Laboratórium skúmalo svetelné vlastnosti miestnych kremíkových kryštálov." },
      { id: "ruin_carbon_pump", name: "Opustená čerpacia stanica", biome: "carbon_basin", x: 3, y: 18, rewardCredits: 100, salvageItem: "fuel", salvageQuantity: 2, lore: "Záznamy odhaľujú starú ropnú trasu cez západnú panvu." },
      { id: "ruin_volcanic_vault", name: "Vulkanický dátový trezor", biome: "volcanic_rift", x: 31, y: 27, rewardCredits: 160, salvageItem: "crystal_core", salvageQuantity: 1, lore: "Trezor obsahuje posledné súradnice výskumu energetického kryštálu." }
    ].map(scaleWorldPoint),
    deposits: [
      { id: "dep_fe_1", item: "iron_ore", x: 8, y: 10, richness: 1 },
      { id: "dep_fe_2", item: "iron_ore", x: 9, y: 10, richness: 1 },
      { id: "dep_fe_3", item: "iron_ore", x: 8, y: 11, richness: 1 },
      { id: "dep_rust_nickel_1", item: "nickel_ore", x: 13, y: 15, richness: 3 },
      { id: "dep_rust_nickel_2", item: "nickel_ore", x: 14, y: 15, richness: 3 },
      { id: "dep_cu_early", item: "copper_ore", x: 15, y: 13, richness: 1 },
      { id: "dep_coal_early", item: "coal", x: 7, y: 15, richness: 1 },
      { id: "dep_cu_1", item: "copper_ore", x: 20, y: 9, richness: 2 },
      { id: "dep_cu_2", item: "copper_ore", x: 21, y: 9, richness: 2 },
      { id: "dep_cu_3", item: "copper_ore", x: 20, y: 10, richness: 2 },
      { id: "dep_copper_malachite_1", item: "malachite", x: 24, y: 15, richness: 3 },
      { id: "dep_copper_malachite_2", item: "malachite", x: 25, y: 15, richness: 3 },
      { id: "dep_fe_4", item: "iron_ore", x: 23, y: 14, richness: 2 },
      { id: "dep_si_1", item: "silicon_ore", x: 10, y: 3, richness: 2 },
      { id: "dep_si_2", item: "silicon_ore", x: 11, y: 3, richness: 2 },
      { id: "dep_si_3", item: "silicon_ore", x: 14, y: 4, richness: 2 },
      { id: "dep_si_rare_1", item: "prism_shard", x: 17, y: 4, richness: 3 },
      { id: "dep_si_rare_2", item: "prism_shard", x: 18, y: 4, richness: 3 },
      { id: "dep_fe_5", item: "iron_ore", x: 9, y: 22, richness: 2 },
      { id: "dep_cu_4", item: "copper_ore", x: 16, y: 22, richness: 2 },
      { id: "dep_si_4", item: "silicon_ore", x: 22, y: 23, richness: 2 },
      { id: "dep_coal_1", item: "coal", x: 3, y: 12, richness: 2 },
      { id: "dep_coal_2", item: "coal", x: 3, y: 14, richness: 2 },
      { id: "dep_oil_1", item: "oil", x: 4, y: 17, richness: 2 },
      { id: "dep_carbon_sulfur_1", item: "sulfur_crystal", x: 4, y: 19, richness: 3 },
      { id: "dep_carbon_sulfur_2", item: "sulfur_crystal", x: 3, y: 19, richness: 3 },
      { id: "dep_ti_1", item: "titanium", x: 29, y: 22, richness: 3 },
      { id: "dep_cr_1", item: "crystal", x: 30, y: 25, richness: 3 },
      { id: "dep_ur_1", item: "uranium", x: 28, y: 28, richness: 3 },
      { id: "dep_volcanic_core_1", item: "geothermal_core", x: 30, y: 29, richness: 3 },
      { id: "dep_volcanic_core_2", item: "geothermal_core", x: 31, y: 29, richness: 3 }
    ].map(scaleWorldPoint)
  }
};
