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
    // Starý štartovací sektor zostáva v pôvodnej polohe; nové územia sa rozvíjajú na východ a juh.
    zones: [
      { id: "start_zone", name: "Centrálna plošina", biome: "rustlands", x1: 0, y1: 0, x2: 33, y2: 33, unlocked: true, cost: 0, padX: null, padY: null },
      { id: "east_copper_zone", name: "Východné medené duny", biome: "copper_dunes", x1: 18, y1: 0, x2: 79, y2: 33, unlocked: false, cost: 220, padX: 17, padY: 11 },
      { id: "north_silicon_zone", name: "Kremíkový hrebeň", biome: "silicon_highlands", x1: 0, y1: 2, x2: 33, y2: 45, unlocked: false, cost: 360, padX: 12, padY: 6 },
      { id: "south_industrial_zone", name: "Južný priemyselný sektor", biome: "rustlands", x1: 6, y1: 19, x2: 79, y2: 79, unlocked: false, cost: 520, padX: 12, padY: 18 },
      { id: "west_coal_zone", name: "Uhoľná panva", biome: "carbon_basin", x1: 0, y1: 10, x2: 55, y2: 79, unlocked: false, cost: 450, padX: 6, padY: 14 },
      { id: "deep_volcano_zone", name: "Juhovýchodná vulkanická roklina", biome: "volcanic_rift", x1: 27, y1: 19, x2: 79, y2: 79, unlocked: false, cost: 900, padX: 26, padY: 22 }
    ],
    // Legacy lokality sú zachované ako menšie výskumné kapsy; zvyšok sveta tvorí súvislé rozšírenie.
    worldRegions: [
      { id: "legacy_silicon", zoneId: "north_silicon_zone", biome: "silicon_highlands", x1: 6, y1: 2, x2: 26, y2: 5 },
      { id: "legacy_copper", zoneId: "east_copper_zone", biome: "copper_dunes", x1: 18, y1: 6, x2: 26, y2: 18 },
      { id: "legacy_carbon", zoneId: "west_coal_zone", biome: "carbon_basin", x1: 0, y1: 10, x2: 5, y2: 20 },
      { id: "legacy_volcanic", zoneId: "deep_volcano_zone", biome: "volcanic_rift", x1: 27, y1: 19, x2: 32, y2: 30 },
      { id: "legacy_south_rust", zoneId: "south_industrial_zone", biome: "rustlands", x1: 6, y1: 19, x2: 28, y2: 29 },
      { id: "legacy_start", zoneId: "start_zone", biome: "rustlands", x1: 6, y1: 6, x2: 17, y2: 18 },
      { id: "legacy_start_fill", zoneId: "start_zone", biome: "rustlands", x1: 0, y1: 0, x2: 33, y2: 33 },
      { id: "copper_east_extension", zoneId: "east_copper_zone", biome: "copper_dunes", x1: 34, y1: 0, x2: 79, y2: 33 },
      { id: "silicon_south_extension", zoneId: "north_silicon_zone", biome: "silicon_highlands", x1: 0, y1: 34, x2: 33, y2: 45 },
      { id: "rustlands_industrial_extension", zoneId: "south_industrial_zone", biome: "rustlands", x1: 34, y1: 34, x2: 79, y2: 45 },
      { id: "rustlands_south_extension", zoneId: "south_industrial_zone", biome: "rustlands", x1: 0, y1: 46, x2: 33, y2: 79 },
      { id: "carbon_south_extension", zoneId: "west_coal_zone", biome: "carbon_basin", x1: 34, y1: 46, x2: 55, y2: 79 },
      { id: "volcanic_southeast_extension", zoneId: "deep_volcano_zone", biome: "volcanic_rift", x1: 56, y1: 46, x2: 79, y2: 79 }
    ],
    ruins: [
      { id: "ruin_rust_archive", name: "Archív prvej kolónie", biome: "rustlands", x: 16, y: 16, rewardCredits: 60, salvageItem: "iron_plate", salvageQuantity: 2, lore: "Záznamy dokazujú, že prvá posádka skúšala stabilizovať energetickú sieť." },
      { id: "ruin_copper_relay", name: "Medený komunikačný uzol", biome: "copper_dunes", x: 24, y: 12, rewardCredits: 80, salvageItem: "wire_coil", salvageQuantity: 2, lore: "Starý vysielač obsahuje mapu podzemných medených žíl." },
      { id: "ruin_silicon_lab", name: "Kryštálové laboratórium", biome: "silicon_highlands", x: 20, y: 3, rewardCredits: 100, salvageItem: "silicon_wafer", salvageQuantity: 2, lore: "Laboratórium skúmalo svetelné vlastnosti miestnych kremíkových kryštálov." },
      { id: "ruin_carbon_pump", name: "Opustená čerpacia stanica", biome: "carbon_basin", x: 3, y: 18, rewardCredits: 100, salvageItem: "fuel", salvageQuantity: 2, lore: "Záznamy odhaľujú starú ropnú trasu cez západnú panvu." },
      { id: "ruin_volcanic_vault", name: "Vulkanický dátový trezor", biome: "volcanic_rift", x: 31, y: 27, rewardCredits: 160, salvageItem: "crystal_core", salvageQuantity: 1, lore: "Trezor obsahuje posledné súradnice výskumu energetického kryštálu." }
    ],
    // Pevný štartovací areál: voľné servisné koridory oddeľujú výrobu, expedície a obchod.
    industrialLayout: {
      // Vyhradené pracovné ostrovy: generátor a spracovanie. Sú odporúčanými
      // kotvami, nie povinnou stavebnou mriežkou; hráč si továreň stále plánuje sám.
      workAreas: [
        { id: "storage", label: "SKLADOVANIE", x: 6, y: 12, w: 2, h: 2, accent: "#2dd4bf" },
        { id: "expansion", label: "REZERVA", x: 6, y: 16, w: 2, h: 2, accent: "#94a3b8" },
        { id: "power", label: "ENERGETIKA", x: 9, y: 12, w: 2, h: 2, accent: "#4ade80" },
        { id: "processing", label: "SPRACOVANIE", x: 13, y: 13, w: 2, h: 2, accent: "#fb923c" }
      ],
      // Odporúčané logistické trasy; jediný cestný priesečník je nadjazd.
      logisticsRoutes: [
        { id: "iron_to_processing", label: "ŽELEZO → SPRACOVANIE", item: "iron_ore", accent: "#f59e0b",
          points: [[9,11],[10,11],[11,11],[11,12],[11,13],[12,13]], bridgeTiles: [[12,13]] },
        { id: "coal_to_storage", label: "UHLIE → SKLAD", item: "coal", accent: "#94a3b8",
          points: [[7,14],[8,14],[8,13],[8,12]] }
      ],
      // Cesty zostávajú voľné pre hráča a logistickú obsluhu.
      roadSegments: [
        { x1: 12, y1: 6, x2: 12, y2: 17 },
        { x1: 12, y1: 10, x2: 17, y2: 10 },
        { x1: 17, y1: 11, x2: 17, y2: 17 },
        { x1: 12, y1: 17, x2: 17, y2: 17 }
      ]
    },
    deposits: [
      // Pôvodné štartovacie žily ostávajú pri základni, aby sa nemenil úvod kampane.
      { id: "dep_fe_1", item: "iron_ore", x: 8, y: 10, richness: 1 },
      { id: "dep_fe_2", item: "iron_ore", x: 9, y: 10, richness: 1 },
      { id: "dep_fe_3", item: "iron_ore", x: 8, y: 11, richness: 1 },
      { id: "dep_rust_nickel_1", item: "nickel_ore", x: 13, y: 15, richness: 3 },
      { id: "dep_rust_nickel_2", item: "nickel_ore", x: 14, y: 15, richness: 3 },
      { id: "dep_cu_early", item: "copper_ore", x: 15, y: 13, richness: 1, collisionRadius: 0.24 },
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
      { id: "dep_volcanic_core_2", item: "geothermal_core", x: 31, y: 29, richness: 3 },
      // Nové polia v rozšírenom svete: hlbšie ložiská a prirodzené pokračovanie žíl.
      { id: "dep_cu_east_1", item: "copper_ore", x: 45, y: 14, richness: 3 },
      { id: "dep_cu_east_2", item: "malachite", x: 63, y: 23, richness: 3 },
      { id: "dep_si_south_1", item: "silicon_ore", x: 12, y: 40, richness: 3 },
      { id: "dep_si_south_2", item: "prism_shard", x: 25, y: 42, richness: 3 },
      { id: "dep_rust_south_1", item: "iron_ore", x: 18, y: 62, richness: 3 },
      { id: "dep_rust_south_2", item: "copper_ore", x: 28, y: 70, richness: 3 },
      // Doplnková železná žila v priemyselnom prepojení severnej a južnej plošiny.
      { id: "dep_rust_industrial_1", item: "iron_ore", x: 52, y: 40, richness: 2 },
      { id: "dep_rust_industrial_2", item: "iron_ore", x: 53, y: 40, richness: 2 },
      { id: "dep_rust_industrial_3", item: "iron_ore", x: 52, y: 41, richness: 2 },
      { id: "dep_carbon_south_1", item: "coal", x: 43, y: 59, richness: 3 },
      { id: "dep_carbon_south_2", item: "sulfur_crystal", x: 50, y: 71, richness: 3 },
      { id: "dep_volcanic_south_1", item: "titanium", x: 65, y: 58, richness: 3 },
      { id: "dep_volcanic_south_2", item: "geothermal_core", x: 72, y: 74, richness: 3 }
    ]
  }
};

const SCATTERED_BIOME_RESOURCES = Object.freeze({
  rustlands: ["iron_ore", "copper_ore", "coal", "nickel_ore"],
  copper_dunes: ["copper_ore", "malachite"],
  silicon_highlands: ["silicon_ore", "prism_shard"],
  carbon_basin: ["coal", "oil", "sulfur_crystal"],
  volcanic_rift: ["titanium", "crystal", "geothermal_core"]
});

function resourceScatterHash(x, y, seed) {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
}

// Adds deterministic, individually mineable deposits across open biome ground.
// Existing authored veins and the tutorial loop remain untouched.
export function getPlanetDeposits(planetId = "aethel-4") {
  const planet = PLANETS[planetId] || PLANETS["aethel-4"];
  const deposits = (planet.deposits || []).map((deposit) => ({ ...deposit }));
  const ruins = planet.ruins || [];
  const generated = [];
  // Keep generated resource fields far apart so players must scout the map.
  const spacing = 10.5;

  for (let gy = 5; gy < planet.mapSize - 4; gy += 7) {
    for (let gx = 5; gx < planet.mapSize - 4; gx += 7) {
      const jitterX = (resourceScatterHash(gx, gy, 1) - 0.5) * 2.4;
      const jitterY = (resourceScatterHash(gx, gy, 2) - 0.5) * 2.4;
      const x = Math.round((gx + jitterX) * 10) / 10;
      const y = Math.round((gy + jitterY) * 10) / 10;
      const region = getBiomeRegionAt(planet.id, x, y);
      if (!region || !SCATTERED_BIOME_RESOURCES[region.biome]) continue;
      if (x < 22 && y < 25) continue;

      const near = (point, radius) => Math.hypot(x - point.x, y - point.y) < radius;
      if (deposits.some((deposit) => near(deposit, 4.8))) continue;
      if (ruins.some((ruin) => near(ruin, 5.2))) continue;
      if (generated.some((deposit) => near(deposit, spacing))) continue;

      const pool = SCATTERED_BIOME_RESOURCES[region.biome];
      const hash = resourceScatterHash(gx, gy, 3);
      const item = pool[Math.floor(hash * pool.length) % pool.length];
      const deposit = {
        id: "dep_scatter_" + region.biome + "_" + gx + "_" + gy,
        item,
        x,
        y,
        richness: hash > 0.78 ? 2 : 1
      };
      generated.push(deposit);
    }
  }

  return deposits.concat(generated);
}


export function getBiomeRegionAt(planetId, x, y) {
  const regions = PLANETS[planetId || "aethel-4"]?.worldRegions || [];
  const tx = Math.floor(Number(x));
  const ty = Math.floor(Number(y));
  if (!Number.isFinite(tx) || !Number.isFinite(ty)) return null;
  return regions.find((region) =>
    tx >= region.x1 && tx <= region.x2 && ty >= region.y1 && ty <= region.y2
  ) || null;
}


export function getBiomeFieldRegionAt(planetId, x, y) {
  return getBiomeRegionAt(planetId, x, y);
}


export function getIndustrialWorkAreaAt(planetId, x, y) {
  const tx = Math.floor(Number(x));
  const ty = Math.floor(Number(y));
  if (!Number.isFinite(tx) || !Number.isFinite(ty)) return null;
  const areas = PLANETS[planetId || "aethel-4"]?.industrialLayout?.workAreas || [];
  return areas.find((area) =>
    tx >= area.x && tx < area.x + area.w &&
    ty >= area.y && ty < area.y + area.h
  ) || null;
}

export function getIndustrialLogisticsRouteAt(planetId, x, y) {
  const tx = Math.floor(Number(x));
  const ty = Math.floor(Number(y));
  if (!Number.isFinite(tx) || !Number.isFinite(ty)) return null;
  const routes = PLANETS[planetId || "aethel-4"]?.industrialLayout?.logisticsRoutes || [];
  return routes.find((route) => route.points?.some(([px, py]) => px === tx && py === ty)) || null;
}

export function getIndustrialRoadAt(planetId, x, y) {
  const tx = Math.floor(Number(x));
  const ty = Math.floor(Number(y));
  if (!Number.isFinite(tx) || !Number.isFinite(ty)) return false;
  const segments = PLANETS[planetId || "aethel-4"]?.industrialLayout?.roadSegments || [];
  return segments.some((segment) =>
    tx >= Math.min(segment.x1, segment.x2) &&
    tx <= Math.max(segment.x1, segment.x2) &&
    ty >= Math.min(segment.y1, segment.y2) &&
    ty <= Math.max(segment.y1, segment.y2) &&
    (segment.x1 === segment.x2 || segment.y1 === segment.y2)
  );
}
