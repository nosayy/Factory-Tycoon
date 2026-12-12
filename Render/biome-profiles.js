const BIOME_SURFACE_PROFILES = {
  strata: { highlight: "#d6a56c", shadow: "rgba(13, 9, 7, 0.22)", grain: "#c18a57" },
  dune: { highlight: "#f4b56b", shadow: "rgba(28, 15, 7, 0.2)", grain: "#e7ad70" },
  crystal: { highlight: "#c7f5ff", shadow: "rgba(5, 18, 30, 0.24)", grain: "#78d8ef" },
  mire: { highlight: "#b7d3a2", shadow: "rgba(4, 17, 15, 0.28)", grain: "#8da18b" },
  lava: { highlight: "#ffb08a", shadow: "rgba(22, 7, 9, 0.3)", grain: "#fb784a" }
};

const BIOME_SURFACE_DETAIL_PROFILES = {
  strata: { pattern: "bands", accent: "#f0c18a", density: 0.34 },
  dune: { pattern: "ripple", accent: "#ffd29a", density: 0.42 },
  crystal: { pattern: "facets", accent: "#e5fcff", density: 0.38 },
  mire: { pattern: "reeds", accent: "#c5e0ad", density: 0.3 },
  lava: { pattern: "fissures", accent: "#ffd0a8", density: 0.36 }
};

const BIOME_PROP_HIGHLIGHTS = {
  strata: "#f0c18a",
  dune: "#ffd29a",
  crystal: "#e5fcff",
  mire: "#c5e0ad",
  lava: "#ffd0a8"
};

const BIOME_LANDMARK_PROFILES = {
  rustlands: { base: "#4b3024", edge: "#d5a06b", glow: "rgba(214, 143, 83, .16)" },
  copper_dunes: { base: "#62351f", edge: "#ffd08a", glow: "rgba(255, 176, 91, .2)" },
  silicon_highlands: { base: "#173d4d", edge: "#b9f4ff", glow: "rgba(99, 220, 255, .2)" },
  carbon_basin: { base: "#1d332b", edge: "#c5e5a9", glow: "rgba(158, 212, 139, .16)" },
  volcanic_rift: { base: "#3d2020", edge: "#ff9b69", glow: "rgba(255, 91, 52, .22)" }
};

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

export function shouldDrawBiomeFormation(tileSize, seed, nearDeposit = false, nearLandmark = false) {
  const tile = Number(tileSize);
  const normalizedSeed = Number(seed);
  return Number.isFinite(tile) && tile >= 16 &&
    Number.isFinite(normalizedSeed) && Number.isInteger(normalizedSeed) &&
    Math.abs(normalizedSeed) % 37 === 0 &&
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
  return size * 0.235 * scale;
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

export function getBiomeSurfaceProfile(motif) {
  return BIOME_SURFACE_PROFILES[motif] || BIOME_SURFACE_PROFILES.strata;
}

export function getBiomeVegetationProfile(motif, timeSeconds = 0, seed = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const safeSeed = Number.isFinite(Number(seed)) ? Number(seed) : 0;
  if (!["strata", "dune", "crystal", "mire", "lava"].includes(motif)) return null;
  const phase = time * (motif === "mire" ? 1.15 : 0.78) + safeSeed * 0.37;
  return {
    motif,
    sway: Math.sin(phase) * (motif === "mire" ? 0.12 : 0.075),
    pulse: 0.5 + 0.5 * Math.sin(phase * 1.7)
  };
}

export function getBiomeTransitionEdges(currentBiome, neighbors = {}) {
  if (!currentBiome) return [];
  return ["north", "east", "south", "west"].filter((side) => {
    const neighbor = neighbors?.[side];
    return Boolean(neighbor && neighbor !== currentBiome);
  });
}

export function getBiomeSurfaceDetailProfile(motif) {
  return BIOME_SURFACE_DETAIL_PROFILES[motif] || BIOME_SURFACE_DETAIL_PROFILES.strata;
}

export function shouldDrawBiomeSurfaceDetail(tileSize) {
  const tile = Number(tileSize);
  return Number.isFinite(tile) && tile >= 16;
}

export function getBiomePropHighlight(motif) {
  return BIOME_PROP_HIGHLIGHTS[motif] || BIOME_PROP_HIGHLIGHTS.strata;
}

export function getBiomeLandmarkProfile(biomeId) {
  return BIOME_LANDMARK_PROFILES[biomeId] || BIOME_LANDMARK_PROFILES.rustlands;
}

export function getFogBoundaryProfile(biomeId) {
  return FOG_BOUNDARY_PROFILES[biomeId] || FOG_BOUNDARY_PROFILES.rustlands;
}

export function getBiomeAtmosphereProfile(biomeId) {
  return BIOME_ATMOSPHERE_PROFILES[biomeId] || BIOME_ATMOSPHERE_PROFILES.rustlands;
}
