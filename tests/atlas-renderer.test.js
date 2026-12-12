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
  getStructureSvgAssetPath,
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


test("new HUB and furnace SVG assets replace the deleted special-structure atlas", async () => {
  const assets = {
    hub: "../Assets/Structures/hub-main-colony-headquarters.svg",
    furnace_0: "../Assets/Structures/central-smelting-furnace-foundation-site.svg",
    furnace_1: "../Assets/Structures/central-smelting-furnace-repair-phase-1.svg",
    furnace_2: "../Assets/Structures/central-smelting-furnace-operational-phase-2.svg",
    furnace_3: "../Assets/Structures/central-smelting-furnace-active-smelting.svg"
  };
  for (const [id, relativePath] of Object.entries(assets)) {
    assert.equal(getStructureSvgAssetPath(id), relativePath);
    const svg = await readFile(new URL(relativePath, import.meta.url), "utf8");
    assert.match(svg, /^<svg\s/);
    assert.match(svg, /viewBox=/);
    if (id === "furnace_0") {
      assert.match(svg, /stavenisko a základová platforma/i);
      assert.match(svg, /starter pylons/);
    }
    if (id === "hub") {
      assert.match(svg, /<title>HUB/);
      assert.match(svg, /url\(#solar\)/);
      assert.match(svg, /domeClip/);
      assert.doesNotMatch(svg, /<rect width="1280" height="960" fill="#0b131d"/);
    }
  }
  for (let stage = 0; stage <= 4; stage += 1) {
    const relativePath = `../Assets/Structures/launch-module-phase-${stage}.svg`;
    assert.equal(getStructureSvgAssetPath(`launch_module_${stage}`), relativePath);
    const svg = await readFile(new URL(relativePath, import.meta.url), "utf8");
    assert.match(svg, /<title>Štartovací modul kolónie/);
    assert.match(svg, /viewBox=/);
  }
  for (const [id, relativePath] of Object.entries({
    expedition_center: "../Assets/Structures/expedition-center-2p5d.svg",
    market_post: "../Assets/Structures/market-post-2p5d.svg"
  })) {
    assert.equal(getStructureSvgAssetPath(id), relativePath);
    const svg = await readFile(new URL(relativePath, import.meta.url), "utf8");
    assert.match(svg, /^<svg\\s/);
    assert.match(svg, /viewBox=/);
    assert.match(svg, /<title>/);
  }


  assert.equal(getStructureSvgAssetPath("unknown"), null);
  assert.equal(drawSpecialStructureSprite({}, "furnace_1", 0, 0, 32, 32), false);
});

test("deleted special-structure atlas is no longer referenced by runtime renderers", async () => {
  const atlasRenderer = await readFile(new URL("../Render/atlas-renderer.js", import.meta.url), "utf8");
  const textureAtlases = await readFile(new URL("../Render/textureAtlases.js", import.meta.url), "utf8");
  assert.doesNotMatch(atlasRenderer, /special-structure-atlas\.svg/);
  assert.doesNotMatch(textureAtlases, /specialStructures/);
});
