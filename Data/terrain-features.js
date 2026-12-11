import { getBiomeRegionAt } from "./planets.js";

// Environmental surfaces are continuous world-space shapes. Their geometry is
// independent of the construction grid; tiles are used only for ownership and navigation.
export const TERRAIN_FEATURES = Object.freeze([
  {
    id: "south_lava_flow",
    type: "lava_flow",
    biome: "volcanic_rift",
    zoneId: "deep_volcano_zone",
    points: [[57.2, 64.1], [59.1, 61.9], [62.8, 61.3], [65.1, 63.2], [66.1, 66.1], [64.3, 69.1], [61.1, 71.2], [58.2, 69.4], [56.8, 66.8]],
    flowPath: [[58.2, 66.4], [60.2, 64.7], [61.2, 67.7], [63.8, 65.8], [65.2, 64.9], [64.2, 68.2], [62.2, 69.3]],
    speedMultiplier: 0.9,
    exposureSecondsPerSecond: 1,
    warnings: [
      { seconds: 3, level: 1, message: "VÝSTRAHA: Silné sálanie lávy. Skráť pobyt v tepelnej zóne." },
      { seconds: 7, level: 2, message: "NEBEZPEČENSTVO: Ochranný oblek sa prehrieva. Hrozí kolaps." },
      { seconds: 12, level: 3, message: "KRITICKÉ PREHRIATIE: Okamžite opusti lávové pole alebo aktivuj tepelný oblek." }
    ]
  }
]);

export function isPointInTerrainFeature(feature, x, y) {
  if (!feature || !Array.isArray(feature.points) || feature.points.length < 3 ||
      !Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return false;
  let inside = false;
  const points = feature.points;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    const crosses = ((yi > y) !== (yj > y)) &&
      (x < ((xj - xi) * (y - yi)) / ((yj - yi) || Number.EPSILON) + xi);
    if (crosses) inside = !inside;
  }
  return inside;
}

export function getTerrainFeatureAt(state, x, y) {
  if (!state || !Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return null;
  for (const feature of TERRAIN_FEATURES) {
    const region = getBiomeRegionAt(state.planetId, x, y);
    const zone = (state.zones || []).find((entry) => entry.id === feature.zoneId && entry.unlocked);
    if (!zone || region?.biome !== feature.biome || !isPointInTerrainFeature(feature, x, y)) continue;
    return feature;
  }
  return null;
}

export function getTerrainFeatureSpeedMultiplier(feature) {
  if (!feature) return 1;
  const value = Number(feature.speedMultiplier);
  return Number.isFinite(value) ? Math.max(0.1, Math.min(1.5, value)) : 1;
}

export function advanceTerrainHazardExposure(state, feature, dt) {
  const player = state?.player;
  if (!player) return null;
  const delta = Number.isFinite(Number(dt)) ? Math.max(0, Math.min(1, Number(dt))) : 0;
  if (!feature || state.research?.unlocked?.thermal_suit) {
    player.terrainExposure = { featureId: null, seconds: 0, warningLevel: 0 };
    return null;
  }
  const previous = player.terrainExposure?.featureId === feature.id
    ? player.terrainExposure
    : { featureId: feature.id, seconds: 0, warningLevel: 0 };
  const seconds = Math.max(0, Number(previous.seconds) || 0) + delta * (Number(feature.exposureSecondsPerSecond) || 1);
  const warning = (feature.warnings || []).filter((entry) => seconds >= entry.seconds && entry.level > (Number(previous.warningLevel) || 0)).at(-1);
  player.terrainExposure = {
    featureId: feature.id,
    seconds,
    warningLevel: Math.max(Number(previous.warningLevel) || 0, warning?.level || 0)
  };
  return warning?.message || null;
}
