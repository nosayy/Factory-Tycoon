import test from "node:test";
import assert from "node:assert/strict";
import { getBiomeSurfaceProfile } from "../Render/renderer.js";

test("each AETHEL-4 biome motif has a distinct terrain material palette", () => {
  const motifs = ["strata", "dune", "crystal", "mire", "lava"];
  const profiles = motifs.map((motif) => getBiomeSurfaceProfile(motif));
  assert.equal(new Set(profiles.map((profile) => profile.highlight)).size, motifs.length);
  assert.equal(new Set(profiles.map((profile) => profile.grain)).size, motifs.length);
  assert.ok(profiles.every((profile) => profile.shadow.startsWith("rgba(")));
});

test("unknown terrain motifs safely fall back to the rustlands material profile", () => {
  assert.deepEqual(getBiomeSurfaceProfile("unknown"), getBiomeSurfaceProfile("strata"));
  assert.deepEqual(getBiomeSurfaceProfile(undefined), getBiomeSurfaceProfile("strata"));
});
