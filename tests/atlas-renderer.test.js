import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  getBiomeTerrainAtlasIndex,
  getResourceAtlasIndex,
  getRuinAtlasIndex,
  getBiomeDecorationAtlasIndex,
  drawBiomeTerrainAtlas,
  drawResourceAtlasSprite,
  drawRuinAtlasSprite,
  drawBiomeDecorationAtlas,
  drawIndustrialDecorationAtlas,
  drawBuildingAtlasSprite,
  getSpecialStructureAtlasIndex,
  drawSpecialStructureSprite
} from "../Render/atlas-renderer.js";

test("atlas index helpers resolve known entries and safe fallbacks", () => {
  assert.equal(getBiomeTerrainAtlasIndex("dune"), 1);
  assert.equal(getBiomeTerrainAtlasIndex("unknown"), 0);
  assert.equal(getResourceAtlasIndex("iron_ore"), 0);
  assert.equal(getResourceAtlasIndex("crystal_core"), 13);
  assert.equal(getResourceAtlasIndex("unknown"), 14);
  assert.equal(getRuinAtlasIndex("volcanic_rift"), 4);
  assert.equal(getRuinAtlasIndex("unknown"), 0);
  assert.equal(getBiomeDecorationAtlasIndex("mire"), 9);
  assert.equal(getBiomeDecorationAtlasIndex("mire", 1), 10);
  assert.equal(getBiomeDecorationAtlasIndex("mire", 2), 11);
  assert.equal(getBiomeDecorationAtlasIndex("unknown"), 0);
});

test("atlas draw helpers safely report unavailable image sources in non-browser tests", () => {
  const ctx = {};
  assert.equal(drawBiomeTerrainAtlas(ctx, "strata", 0, 0, 16, 1, 1), false);
  assert.equal(drawResourceAtlasSprite(ctx, "iron_ore", 0, 0, 4), false);
  assert.equal(drawRuinAtlasSprite(ctx, { biome: "rustlands" }, 0, 0, 8), false);
  assert.equal(drawBiomeDecorationAtlas(ctx, "strata", 0, 0, 8), false);
  assert.equal(drawIndustrialDecorationAtlas(ctx, "lamp", 0, 0, 8), false);
  assert.equal(drawBuildingAtlasSprite(ctx, 0, 0, 0, 16, 16), false);
});


test("core facilities have dedicated SVG atlas cells, including all construction phases", () => {
  assert.deepEqual(
    ["furnace_0", "furnace_1", "furnace_2", "furnace_3", "launch_module_0", "launch_module_1", "launch_module_2", "launch_module_3", "launch_module_4", "expedition_center", "market_post", "research_station"].map(getSpecialStructureAtlasIndex),
    Array.from({ length: 12 }, (_, index) => index)
  );
  assert.equal(getSpecialStructureAtlasIndex("unknown"), null);
  assert.equal(drawSpecialStructureSprite({}, "furnace_0", 0, 0, 32, 32), false);
});

test("special facility platforms match the shared industrial building footprint", async () => {
  const svg = await readFile(new URL("../Assets/special-structure-atlas.svg", import.meta.url), "utf8");
  assert.match(svg, /ellipse cx="160" cy="268" rx="126" ry="24"/);
  assert.match(svg, /stroke-dasharray="11 8"/);
  assert.match(svg, /M27 216 160 283v19L27 235z/);
});
