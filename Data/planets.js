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
    // Deväť susediacich regiónov tvorí čistú mriežku 3 × 3 bez dier a prekrytia.
    zones: [
      { id: "start_zone", name: "Centrálna plošina", biome: "rustlands", x1: 24, y1: 24, x2: 55, y2: 55, unlocked: true, cost: 0, padX: null, padY: null },
      { id: "east_copper_zone", name: "Východné medené duny", biome: "copper_dunes", x1: 56, y1: 0, x2: 79, y2: 55, unlocked: false, cost: 220, padX: 55, padY: 40 },
      { id: "north_silicon_zone", name: "Severné kremíkové výšiny", biome: "silicon_highlands", x1: 0, y1: 0, x2: 55, y2: 23, unlocked: false, cost: 360, padX: 40, padY: 23 },
      { id: "south_industrial_zone", name: "Južný priemyselný sektor", biome: "rustlands", x1: 24, y1: 56, x2: 55, y2: 79, unlocked: false, cost: 520, padX: 40, padY: 56 },
      { id: "west_coal_zone", name: "Západná uhoľná panva", biome: "carbon_basin", x1: 0, y1: 24, x2: 23, y2: 79, unlocked: false, cost: 450, padX: 23, padY: 40 },
      { id: "deep_volcano_zone", name: "Juhovýchodná vulkanická roklina", biome: "volcanic_rift", x1: 56, y1: 56, x2: 79, y2: 79, unlocked: false, cost: 900, padX: 56, padY: 56 }
    ],
    worldRegions: [
      { id: "silicon_northwest", zoneId: "north_silicon_zone", biome: "silicon_highlands", x1: 0, y1: 0, x2: 23, y2: 23 },
      { id: "silicon_north", zoneId: "north_silicon_zone", biome: "silicon_highlands", x1: 24, y1: 0, x2: 55, y2: 23 },
      { id: "copper_northeast", zoneId: "east_copper_zone", biome: "copper_dunes", x1: 56, y1: 0, x2: 79, y2: 23 },
      { id: "carbon_west", zoneId: "west_coal_zone", biome: "carbon_basin", x1: 0, y1: 24, x2: 23, y2: 55 },
      { id: "rustlands_core", zoneId: "start_zone", biome: "rustlands", x1: 24, y1: 24, x2: 55, y2: 55 },
      { id: "copper_east", zoneId: "east_copper_zone", biome: "copper_dunes", x1: 56, y1: 24, x2: 79, y2: 55 },
      { id: "carbon_southwest", zoneId: "west_coal_zone", biome: "carbon_basin", x1: 0, y1: 56, x2: 23, y2: 79 },
      { id: "rustlands_south", zoneId: "south_industrial_zone", biome: "rustlands", x1: 24, y1: 56, x2: 55, y2: 79 },
      { id: "volcanic_southeast", zoneId: "deep_volcano_zone", biome: "volcanic_rift", x1: 56, y1: 56, x2: 79, y2: 79 }
    ],
    ruins: [
      { id: "ruin_rust_archive", name: "Archív prvej kolónie", biome: "rustlands", x: 49, y: 49, rewardCredits: 60, salvageItem: "iron_plate", salvageQuantity: 2, lore: "Záznamy dokazujú, že prvá posádka skúšala stabilizovať energetickú sieť." },
      { id: "ruin_copper_relay", name: "Medený komunikačný uzol", biome: "copper_dunes", x: 69, y: 41, rewardCredits: 80, salvageItem: "wire_coil", salvageQuantity: 2, lore: "Starý vysielač obsahuje mapu podzemných medených žíl." },
      { id: "ruin_silicon_lab", name: "Kryštálové laboratórium", biome: "silicon_highlands", x: 41, y: 9, rewardCredits: 100, salvageItem: "silicon_wafer", salvageQuantity: 2, lore: "Laboratórium skúmalo svetelné vlastnosti miestnych kremíkových kryštálov." },
      { id: "ruin_carbon_pump", name: "Opustená čerpacia stanica", biome: "carbon_basin", x: 10, y: 43, rewardCredits: 100, salvageItem: "fuel", salvageQuantity: 2, lore: "Záznamy odhaľujú starú ropnú trasu cez západnú panvu." },
      { id: "ruin_volcanic_vault", name: "Vulkanický dátový trezor", biome: "volcanic_rift", x: 69, y: 69, rewardCredits: 160, salvageItem: "crystal_core", salvageQuantity: 1, lore: "Trezor obsahuje posledné súradnice výskumu energetického kryštálu." }
    ],
    deposits: [
      // Štartovacie suroviny sú blízko centrálnej základne, mimo pôdorysov budov.
      { id: "dep_fe_1", item: "iron_ore", x: 29, y: 32, richness: 1 },
      { id: "dep_fe_2", item: "iron_ore", x: 30, y: 32, richness: 1 },
      { id: "dep_fe_3", item: "iron_ore", x: 29, y: 33, richness: 1 },
      { id: "dep_rust_nickel_1", item: "nickel_ore", x: 48, y: 47, richness: 3 },
      { id: "dep_rust_nickel_2", item: "nickel_ore", x: 49, y: 47, richness: 3 },
      { id: "dep_cu_early", item: "copper_ore", x: 50, y: 43, richness: 1 },
      { id: "dep_coal_early", item: "coal", x: 29, y: 46, richness: 1 },
      { id: "dep_cu_1", item: "copper_ore", x: 62, y: 35, richness: 2 },
      { id: "dep_cu_2", item: "copper_ore", x: 63, y: 35, richness: 2 },
      { id: "dep_cu_3", item: "copper_ore", x: 62, y: 36, richness: 2 },
      { id: "dep_copper_malachite_1", item: "malachite", x: 72, y: 44, richness: 3 },
      { id: "dep_copper_malachite_2", item: "malachite", x: 73, y: 44, richness: 3 },
      { id: "dep_fe_4", item: "iron_ore", x: 67, y: 50, richness: 2 },
      { id: "dep_si_1", item: "silicon_ore", x: 31, y: 10, richness: 2 },
      { id: "dep_si_2", item: "silicon_ore", x: 32, y: 10, richness: 2 },
      { id: "dep_si_3", item: "silicon_ore", x: 36, y: 15, richness: 2 },
      { id: "dep_si_rare_1", item: "prism_shard", x: 46, y: 17, richness: 3 },
      { id: "dep_si_rare_2", item: "prism_shard", x: 47, y: 17, richness: 3 },
      { id: "dep_si_4", item: "silicon_ore", x: 15, y: 12, richness: 2 },
      { id: "dep_fe_5", item: "iron_ore", x: 31, y: 66, richness: 2 },
      { id: "dep_cu_4", item: "copper_ore", x: 48, y: 70, richness: 2 },
      { id: "dep_coal_1", item: "coal", x: 7, y: 34, richness: 2 },
      { id: "dep_coal_2", item: "coal", x: 8, y: 36, richness: 2 },
      { id: "dep_oil_1", item: "oil", x: 14, y: 49, richness: 2 },
      { id: "dep_carbon_sulfur_1", item: "sulfur_crystal", x: 6, y: 58, richness: 3 },
      { id: "dep_carbon_sulfur_2", item: "sulfur_crystal", x: 7, y: 59, richness: 3 },
      { id: "dep_ti_1", item: "titanium", x: 62, y: 62, richness: 3 },
      { id: "dep_cr_1", item: "crystal", x: 71, y: 65, richness: 3 },
      { id: "dep_ur_1", item: "uranium", x: 64, y: 72, richness: 3 },
      { id: "dep_volcanic_core_1", item: "geothermal_core", x: 73, y: 73, richness: 3 },
      { id: "dep_volcanic_core_2", item: "geothermal_core", x: 74, y: 73, richness: 3 }
    ]
  }
};

export function getBiomeRegionAt(planetId, x, y) {
  const regions = PLANETS[planetId || "aethel-4"]?.worldRegions || [];
  const tx = Math.floor(Number(x));
  const ty = Math.floor(Number(y));
  if (!Number.isFinite(tx) || !Number.isFinite(ty)) return null;
  return regions.find((region) =>
    tx >= region.x1 && tx <= region.x2 && ty >= region.y1 && ty <= region.y2
  ) || null;
}
