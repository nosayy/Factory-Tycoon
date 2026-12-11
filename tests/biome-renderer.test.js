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


test("all five biome surface detail patterns draw safely at normal zoom", () => {
  const motifs = ["strata", "dune", "crystal", "mire", "lava"];
  for (const motif of motifs) {
    const calls = [];
    const ctx = {
      save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {},
      quadraticCurveTo() {}, ellipse() {}, stroke() { calls.push("stroke"); },
      fill() {}, arc() {}
    };
    assert.doesNotThrow(() => drawBiomeSurfaceDetail(ctx, motif, 0, 0, 32, 11, 17));
    assert.ok(calls.length > 0, motif + " should draw a distinct surface mark");
  }
  const skipped = { save() { throw new Error("must skip small zoom"); } };
  assert.doesNotThrow(() => drawBiomeSurfaceDetail(skipped, "strata", 0, 0, 12, 1, 1));
});
