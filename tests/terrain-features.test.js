import test from "node:test";
import assert from "node:assert/strict";
import { getPlayerTerrainSpeedMultiplier } from "../Core/simulation.js";
import { PLANETS } from "../Data/planets.js";
import {
  TERRAIN_FEATURES,
  isPointInTerrainFeature,
  getTerrainFeatureAt,
  getTerrainFeatureSpeedMultiplier,
  advanceTerrainHazardExposure
} from "../Data/terrain-features.js";

function state(unlocked = true, thermalSuit = false) {
  return {
    planetId: "aethel-4",
    zones: [{ id: "deep_volcano_zone", unlocked }],
    research: { unlocked: { thermal_suit: thermalSuit } },
    player: { terrainExposure: { featureId: null, seconds: 0, warningLevel: 0 } }
  };
}

test("lava field is a continuous irregular polygon, not a collection of tile hazards", () => {
  const lava = TERRAIN_FEATURES.find((feature) => feature.type === "lava_flow");
  assert.ok(lava.points.length >= 8);
  const xs = lava.points.map(([x]) => x);
  const ys = lava.points.map(([, y]) => y);
  assert.ok(Math.max(...xs) - Math.min(...xs) <= 5.5, "lava should read as a narrow flow, not a broad circular field");
  assert.ok(Math.max(...ys) - Math.min(...ys) <= 8.5, "lava flow should stay within its authored corridor");
  assert.equal(isPointInTerrainFeature(lava, 62, 66), true);
  assert.equal(isPointInTerrainFeature(lava, 55, 66), false);
  assert.equal(isPointInTerrainFeature(lava, 80, 80), false);
  assert.equal(isPointInTerrainFeature(lava, Number.NaN, 1), false);
});

test("lava effects activate only inside its unlocked native biome and slow movement to 90 percent", () => {
  const unlocked = state(true);
  const locked = state(false);
  assert.equal(getTerrainFeatureAt(unlocked, 62, 66)?.id, "south_lava_flow");
  assert.equal(getTerrainFeatureAt(locked, 62, 66), null);
  assert.equal(getTerrainFeatureAt(unlocked, 55, 66), null);
  assert.equal(getTerrainFeatureSpeedMultiplier(getTerrainFeatureAt(unlocked, 62, 66)), 0.9);
  assert.equal(getTerrainFeatureSpeedMultiplier(null), 1);
});

test("lava exposure escalates warnings gradually and resets after leaving the field", () => {
  const current = state(true);
  const lava = getTerrainFeatureAt(current, 62, 66);
  assert.equal(advanceTerrainHazardExposure(current, lava, 2), null);
  assert.match(advanceTerrainHazardExposure(current, lava, 1), /VÝSTRAHA/);
  assert.match(advanceTerrainHazardExposure(current, lava, 4), /NEBEZPEČENSTVO/);
  assert.match(advanceTerrainHazardExposure(current, lava, 5), /KRITICKÉ PREHRIATIE/);
  assert.equal(current.player.terrainExposure.warningLevel, 3);
  advanceTerrainHazardExposure(current, null, 0.016);
  assert.deepEqual(current.player.terrainExposure, { featureId: null, seconds: 0, warningLevel: 0 });
});

test("thermal suit prevents lava exposure warnings", () => {
  const protectedState = state(true, true);
  const lava = getTerrainFeatureAt(protectedState, 62, 66);
  assert.equal(advanceTerrainHazardExposure(protectedState, lava, 0.5), null);
  assert.equal(protectedState.player.terrainExposure.seconds, 0);
});


test("simulation movement speed uses the continuous lava feature at the player's exact position", () => {
  const current = state(true);
  assert.equal(getPlayerTerrainSpeedMultiplier(current, 62, 66), 0.9);
  assert.equal(getPlayerTerrainSpeedMultiplier(current, 55, 66), 1);
  current.research.unlocked.thermal_suit = true;
  assert.equal(getPlayerTerrainSpeedMultiplier(current, 62, 66), 0.9, "protective equipment prevents heat exposure, not the physical lava detour");
});


test("authored lava fields stay inside their biome and leave deposits and ruins clear", () => {
  const planet = PLANETS["aethel-4"];
  const lava = TERRAIN_FEATURES.find((feature) => feature.type === "lava_flow");
  for (const [x, y] of lava.points) {
    assert.ok(x >= 0 && y >= 0 && x < planet.mapSize && y < planet.mapSize);
  }
  for (const deposit of planet.deposits) {
    assert.equal(isPointInTerrainFeature(lava, deposit.x + 0.5, deposit.y + 0.5), false, deposit.id);
  }
  for (const ruin of planet.ruins) {
    assert.equal(isPointInTerrainFeature(lava, ruin.x + 0.5, ruin.y + 0.5), false, ruin.id);
  }
});
