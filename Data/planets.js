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
      { id: "start_zone", name: "Centrálna plošina", biome: "rustlands", x1: 0, y1: 0, x2: 42, y2: 37, unlocked: true, cost: 0, padX: null, padY: null },
      { id: "east_copper_zone", name: "Východné medené duny", biome: "copper_dunes", x1: 42, y1: 0, x2: 79, y2: 48, unlocked: false, cost: 220, padX: 60, padY: 20 },
      { id: "north_silicon_zone", name: "Kremíkový hrebeň", biome: "silicon_highlands", x1: 6, y1: 0, x2: 55, y2: 44, unlocked: false, cost: 360, padX: 30, padY: 6 },
      { id: "south_industrial_zone", name: "Južný priemyselný sektor", biome: "rustlands", x1: 0, y1: 38, x2: 42, y2: 79, unlocked: false, cost: 520, padX: 29, padY: 42 },
      { id: "west_coal_zone", name: "Uhoľná panva", biome: "carbon_basin", x1: 0, y1: 43, x2: 43, y2: 79, unlocked: false, cost: 450, padX: 14, padY: 64 },
      { id: "deep_volcano_zone", name: "Juhovýchodná vulkanická roklina", biome: "volcanic_rift", x1: 38, y1: 39, x2: 79, y2: 79, unlocked: false, cost: 900, padX: 66, padY: 64 }
    ],
    // Päť nízkofrekvenčných polí vytvára súvislé, organické hranice biomov bez izolovaných kapsí.
    worldRegions: [
      { id: "rustlands_field", zoneId: "start_zone", biome: "rustlands", anchorX: 15, anchorY: 24, fieldSeed: 0, fieldBias: 10.35880164, x1: 0, y1: 0, x2: 40, y2: 51 },
      { id: "copper_dunes_field", zoneId: "east_copper_zone", biome: "copper_dunes", anchorX: 62, anchorY: 20, fieldSeed: 1, fieldBias: 2.69163613, x1: 47, y1: 0, x2: 79, y2: 47 },
      { id: "silicon_highlands_field", zoneId: "north_silicon_zone", biome: "silicon_highlands", anchorX: 30, anchorY: 12, fieldSeed: 2, fieldBias: 11.45170683, x1: 4, y1: 0, x2: 57, y2: 50 },
      { id: "carbon_basin_field", zoneId: "west_coal_zone", biome: "carbon_basin", anchorX: 15, anchorY: 64, fieldSeed: 3, fieldBias: 3.20527755, x1: 0, y1: 49, x2: 43, y2: 79 },
      { id: "volcanic_rift_field", zoneId: "deep_volcano_zone", biome: "volcanic_rift", anchorX: 65, anchorY: 64, fieldSeed: 4, fieldBias: 0, x1: 41, y1: 41, x2: 79, y2: 79 }
    ],
        // Jediná hraničná bunka vyrovnáva presný podiel bez rozpojenia biomov.
    biomeCellOverrides: [{ x: 46, y: 46, biome: "volcanic_rift" }],
    ruins: [
      { id: "ruin_rust_archive", name: "Archív prvej kolónie", biome: "rustlands", x: 16, y: 16, rewardCredits: 60, salvageItem: "iron_plate", salvageQuantity: 2, lore: "Záznamy dokazujú, že prvá posádka skúšala stabilizovať energetickú sieť." },
      { id: "ruin_copper_relay", name: "Medený komunikačný uzol", biome: "copper_dunes", x: 60, y: 20, rewardCredits: 80, salvageItem: "wire_coil", salvageQuantity: 2, lore: "Starý vysielač obsahuje mapu podzemných medených žíl." },
      { id: "ruin_silicon_lab", name: "Kryštálové laboratórium", biome: "silicon_highlands", x: 40, y: 7, rewardCredits: 100, salvageItem: "silicon_wafer", salvageQuantity: 2, lore: "Laboratórium skúmalo svetelné vlastnosti miestnych kremíkových kryštálov." },
      { id: "ruin_carbon_pump", name: "Opustená čerpacia stanica", biome: "carbon_basin", x: 8, y: 71, rewardCredits: 100, salvageItem: "fuel", salvageQuantity: 2, lore: "Záznamy odhaľujú starú ropnú trasu cez západnú panvu." },
      { id: "ruin_volcanic_vault", name: "Vulkanický dátový trezor", biome: "volcanic_rift", x: 73, y: 68, rewardCredits: 160, salvageItem: "crystal_core", salvageQuantity: 1, lore: "Trezor obsahuje posledné súradnice výskumu energetického kryštálu." }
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
      { id: "dep_cu_1", item: "copper_ore", x: 57, y: 17, richness: 2 },
      { id: "dep_cu_2", item: "copper_ore", x: 58, y: 17, richness: 2 },
      { id: "dep_cu_3", item: "copper_ore", x: 57, y: 18, richness: 2 },
      { id: "dep_copper_malachite_1", item: "malachite", x: 60, y: 25, richness: 3 },
      { id: "dep_copper_malachite_2", item: "malachite", x: 61, y: 25, richness: 3 },
      { id: "dep_fe_4", item: "iron_ore", x: 22, y: 30, richness: 2 },
      { id: "dep_si_1", item: "silicon_ore", x: 28, y: 8, richness: 2 },
      { id: "dep_si_2", item: "silicon_ore", x: 29, y: 8, richness: 2 },
      { id: "dep_si_3", item: "silicon_ore", x: 30, y: 8, richness: 2 },
      { id: "dep_si_rare_1", item: "prism_shard", x: 33, y: 9, richness: 3 },
      { id: "dep_si_rare_2", item: "prism_shard", x: 34, y: 9, richness: 3 },
      { id: "dep_fe_5", item: "iron_ore", x: 9, y: 22, richness: 2 },
      { id: "dep_cu_4", item: "copper_ore", x: 16, y: 22, richness: 2 },
      { id: "dep_si_4", item: "silicon_ore", x: 35, y: 15, richness: 2 },
      { id: "dep_coal_1", item: "coal", x: 11, y: 61, richness: 2 },
      { id: "dep_coal_2", item: "coal", x: 12, y: 61, richness: 2 },
      { id: "dep_oil_1", item: "oil", x: 14, y: 62, richness: 2 },
      { id: "dep_carbon_sulfur_1", item: "sulfur_crystal", x: 15, y: 64, richness: 3 },
      { id: "dep_carbon_sulfur_2", item: "sulfur_crystal", x: 16, y: 64, richness: 3 },
      { id: "dep_ti_1", item: "titanium", x: 65, y: 58, richness: 3 },
      { id: "dep_cr_1", item: "crystal", x: 67, y: 60, richness: 3 },
      { id: "dep_ur_1", item: "uranium", x: 68, y: 62, richness: 3 },
      { id: "dep_volcanic_core_1", item: "geothermal_core", x: 69, y: 64, richness: 3 },
      { id: "dep_volcanic_core_2", item: "geothermal_core", x: 70, y: 64, richness: 3 },
      // Nové polia v rozšírenom svete: hlbšie ložiská a prirodzené pokračovanie žíl.
      { id: "dep_cu_east_1", item: "copper_ore", x: 54, y: 20, richness: 3 },
      { id: "dep_cu_east_2", item: "malachite", x: 63, y: 23, richness: 3 },
      { id: "dep_si_south_1", item: "silicon_ore", x: 38, y: 12, richness: 3 },
      { id: "dep_si_south_2", item: "prism_shard", x: 39, y: 14, richness: 3 },
      { id: "dep_rust_south_1", item: "iron_ore", x: 24, y: 40, richness: 3 },
      { id: "dep_rust_south_2", item: "copper_ore", x: 27, y: 42, richness: 3 },
      // Doplnková železná žila v priemyselnom prepojení severnej a južnej plošiny.
      { id: "dep_rust_industrial_1", item: "iron_ore", x: 29, y: 43, richness: 2 },
      { id: "dep_rust_industrial_2", item: "iron_ore", x: 30, y: 43, richness: 2 },
      { id: "dep_rust_industrial_3", item: "iron_ore", x: 29, y: 44, richness: 2 },
      { id: "dep_carbon_south_1", item: "coal", x: 18, y: 69, richness: 3 },
      { id: "dep_carbon_south_2", item: "sulfur_crystal", x: 19, y: 71, richness: 3 },
      { id: "dep_volcanic_south_1", item: "titanium", x: 72, y: 59, richness: 3 },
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


function biomeFieldNoise(x, y, seed) {
  const phase = seed * 1.713;
  return (
    Math.sin(x * 0.115 + phase) * Math.cos(y * 0.105 - phase * 0.7) +
    0.48 * Math.sin((x + y) * 0.067 + phase * 1.9) +
    0.25 * Math.cos((x - y) * 0.052 - phase)
  ) * 3;
}

export function getBiomeFieldRegionAt(planetId, x, y) {
  const planet = PLANETS[planetId || "aethel-4"];
  if (!planet) return null;
  const regions = planet.worldRegions || [];
  const worldX = Number(x);
  const worldY = Number(y);
  const mapSize = Number(planet?.mapSize) || 80;
  if (!Number.isFinite(worldX) || !Number.isFinite(worldY) ||
      worldX < 0 || worldY < 0 || worldX >= mapSize || worldY >= mapSize) return null;

  let winner = null;
  let bestScore = Infinity;
  for (const region of regions) {
    const score = Math.hypot(worldX - region.anchorX, worldY - region.anchorY) +
      biomeFieldNoise(worldX, worldY, region.fieldSeed) -
      (Number(region.fieldBias) || 0);
    if (score < bestScore) {
      bestScore = score;
      winner = region;
    }
  }

  // Keep the entire starter facility cluster and first mining loop on one Rustlands plateau.
  const starterCore = ((worldX - 13.5) / 9) ** 2 + ((worldY - 12) / 8) ** 2;
  const starterEdge = 1 + biomeFieldNoise(worldX, worldY, 11) * 0.02;
  if (starterCore <= starterEdge) {
    winner = regions.find((region) => region.biome === "rustlands") || winner;
  }

  // Exact 20% quota: one shared boundary tile is assigned to the volcanic field.
  const override = (planet.biomeCellOverrides || []).find((cell) =>
    Math.floor(worldX) === cell.x && Math.floor(worldY) === cell.y
  );
  if (override) winner = regions.find((region) => region.biome === override.biome) || winner;

  if (!winner) return null;
  if (winner.biome === "rustlands") {
    return { ...winner, zoneId: worldY >= 38 ? "south_industrial_zone" : "start_zone" };
  }
  return winner;
}

export function getBiomeRegionAt(planetId, x, y) {
  const tx = Math.floor(Number(x));
  const ty = Math.floor(Number(y));
  if (!Number.isFinite(tx) || !Number.isFinite(ty)) return null;
  return getBiomeFieldRegionAt(planetId, tx + 0.5, ty + 0.5);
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
