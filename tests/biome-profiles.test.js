import test from "node:test";
import assert from "node:assert/strict";
import {
  shouldDrawBiomeFormation,
  getBiomeDecorationClearanceTiles,
  getDepositVisualRadius,
  getRuinLandmarkScale,
  getDepositVisualProfile,
  getBiomeSurfaceProfile,
  getBiomeVegetationProfile,
  getBiomeTransitionEdges,
  getBiomeSurfaceDetailProfile,
  shouldDrawBiomeSurfaceDetail,
  getBiomePropHighlight,
  getBiomeLandmarkProfile,
  getFogBoundaryProfile,
  getBiomeAtmosphereProfile
} from "../Render/biome-profiles.js";

test("biome formation and decoration clearance use safe deterministic bounds", () => {
  assert.equal(shouldDrawBiomeFormation(32, 0), true);
  assert.equal(shouldDrawBiomeFormation(32, 37), true);
  assert.equal(shouldDrawBiomeFormation(32, -37), true);
  assert.equal(shouldDrawBiomeFormation(32, 4), false);
  assert.equal(shouldDrawBiomeFormation(32, 37.5), false);
  assert.equal(shouldDrawBiomeFormation(8, 0), false);
  assert.equal(shouldDrawBiomeFormation(32, 0, true), false);
  const clearance = getBiomeDecorationClearanceTiles([{ x: 2, y: 3, item: "iron_ore" }], [{ x: 8, y: 9 }]);
  assert.ok(clearance.has("2,3"));
  assert.ok(clearance.has("8,9"));
  assert.ok(clearance.has("8,7"));
});

test("deposit and ruin visual profiles normalize input", () => {
  assert.ok(Math.abs(getDepositVisualRadius(20, 1) - 3.948) < 1e-9);
  assert.ok(Math.abs(getDepositVisualRadius(20, 3) - 5.452) < 1e-9);
  assert.equal(getRuinLandmarkScale(20), 21.6);
  assert.equal(getDepositVisualProfile(null), null);
  const profile = getDepositVisualProfile({ item: "iron_ore", x: 2, y: 3, richness: 9 }, 1);
  assert.equal(profile.richness, 3);
  assert.equal(profile.label, "RICH");
  assert.equal(profile.ringCount, 3);
});

test("biome profile helpers provide stable supported motifs and safe fallbacks", () => {
  assert.equal(getBiomeSurfaceProfile("unknown"), getBiomeSurfaceProfile("strata"));
  assert.equal(getBiomeSurfaceDetailProfile("unknown"), getBiomeSurfaceDetailProfile("strata"));
  assert.equal(getBiomePropHighlight("unknown"), getBiomePropHighlight("strata"));
  assert.equal(getBiomeLandmarkProfile("unknown"), getBiomeLandmarkProfile("rustlands"));
  assert.equal(getFogBoundaryProfile("unknown"), getFogBoundaryProfile("rustlands"));
  assert.equal(getBiomeAtmosphereProfile("unknown"), getBiomeAtmosphereProfile("rustlands"));
  assert.equal(shouldDrawBiomeSurfaceDetail(16), true);
  assert.equal(shouldDrawBiomeSurfaceDetail(12), false);
  assert.equal(getBiomeVegetationProfile("unknown"), null);
  assert.deepEqual(getBiomeTransitionEdges("strata", { north: "dune", east: "strata", south: null, west: "lava" }), ["north", "west"]);
  assert.deepEqual(getBiomeTransitionEdges(null, { north: "dune" }), []);
  assert.deepEqual(getBiomeVegetationProfile("mire", 2, 4), getBiomeVegetationProfile("mire", 2, 4));
});
