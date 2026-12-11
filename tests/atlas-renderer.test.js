import test from "node:test";
import assert from "node:assert/strict";
import {
  getBiomeTerrainAtlasIndex,
  getResourceAtlasIndex,
  getRuinAtlasIndex,
  getBiomeDecorationAtlasIndex,
  drawBiomeTerrainAtlas,
  drawResourceAtlasSprite,
  drawRuinAtlasSprite,
  drawBiomeDecorationAtlas,
  drawBuildingAtlasSprite
} from "../Render/atlas-renderer.js";

test("atlas index helpers resolve known entries and safe fallbacks", () => {
  assert.equal(getBiomeTerrainAtlasIndex("dune"), 1);
  assert.equal(getBiomeTerrainAtlasIndex("unknown"), 0);
  assert.equal(getResourceAtlasIndex("iron_ore"), 0);
  assert.equal(getResourceAtlasIndex("crystal_core"), 13);
  assert.equal(getResourceAtlasIndex("unknown"), 14);
  assert.equal(getRuinAtlasIndex("volcanic_rift"), 4);
  assert.equal(getRuinAtlasIndex("unknown"), 0);
  assert.equal(getBiomeDecorationAtlasIndex("mire"), 3);
  assert.equal(getBiomeDecorationAtlasIndex("unknown"), 0);
});

test("atlas draw helpers safely report unavailable image sources in non-browser tests", () => {
  const ctx = {};
  assert.equal(drawBiomeTerrainAtlas(ctx, "strata", 0, 0, 16, 1, 1), false);
  assert.equal(drawResourceAtlasSprite(ctx, "iron_ore", 0, 0, 4), false);
  assert.equal(drawRuinAtlasSprite(ctx, { biome: "rustlands" }, 0, 0, 8), false);
  assert.equal(drawBiomeDecorationAtlas(ctx, "strata", 0, 0, 8), false);
  assert.equal(drawBuildingAtlasSprite(ctx, 0, 0, 0, 16, 16), false);
});
