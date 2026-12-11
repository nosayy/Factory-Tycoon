import test from "node:test";
import assert from "node:assert/strict";
import {
  drawBiomeVegetation,
  drawBiomeTransition,
  drawBiomeSurfaceDetail,
  drawBiomeFieldEventAtmosphere
} from "../Render/biome-renderer.js";

test("biome drawing helpers skip invalid motifs and inactive visual layers safely", () => {
  const ctx = {};
  assert.doesNotThrow(() => drawBiomeVegetation(ctx, "unknown", 0, 0, 16, 1, 1, 0));
  assert.doesNotThrow(() => drawBiomeTransition(ctx, null, null, 0, 0, 16, 1, 1, {}));
  assert.doesNotThrow(() => drawBiomeSurfaceDetail(ctx, "strata", 0, 0, 8, 1, 1));
  assert.doesNotThrow(() => drawBiomeFieldEventAtmosphere(ctx, "unknown", 100, 100, 1, 0));
});
