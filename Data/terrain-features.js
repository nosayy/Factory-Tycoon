import { getBiomeRegionAt } from "./planets.js";

// Environmental surfaces are continuous world-space shapes. Their geometry is
// independent of the construction grid; tiles are used only for ownership and navigation.
export const TERRAIN_FEATURES = Object.freeze([
  {
    id: "south_lava_flow",
    type: "lava_flow",
    biome: "volcanic_rift",
    zoneId: "deep_volcano_zone",
    points: [[59.4, 62.2], [61.0, 61.8], [62.2, 62.8], [62.0, 64.1], [63.2, 65.1], [63.0, 66.5], [64.1, 67.6], [63.2, 69.0], [61.7, 69.8], [60.8, 68.4], [61.4, 66.9], [60.2, 65.8], [60.5, 64.5], [59.2, 63.6]],
    flowPath: [[60.0, 63.0], [61.2, 63.8], [60.9, 65.2], [62.2, 66.0], [62.0, 67.4], [62.8, 68.2], [62.3, 69.0]],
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
  const delta = Number.isFinite(Number(dt)) ? Math.max(0, Math.min(5, Number(dt))) : 0;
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
