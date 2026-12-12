import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const motifs = ["strata", "dune", "crystal", "mire", "lava"];

async function readAtlas(path) {
  return readFile(new URL(path, import.meta.url), "utf8");
}

test("terrain SVG atlas contains five complete, separate biome material cells", async () => {
  const svg = await readAtlas("../Assets/biome-terrain-atlas.svg");
  assert.match(svg, /<svg[^>]*width="1280"[^>]*height="256"/);
  assert.equal((svg.match(/<g transform="translate\(/g) || []).length, 5);
  for (const [index, motif] of motifs.entries()) {
    const labels = ["Rustlands", "Copper Dunes", "Silicon Highlands", "Carbon Basin", "Volcanic Rift"];
    assert.match(svg, new RegExp(`<!--[^>]*${labels[index]}[^>]*-->`, "i"), `${motif} needs an authored atlas section`);
    assert.ok(svg.includes(`translate(${index * 256})`), `${motif} must occupy its own 256px cell`);
  }
  assert.ok((svg.match(/<path/g) || []).length >= 12, "terrain cells need authored vector surface detail");
});

test("vegetation SVG atlas contains five distinct biome-specific silhouettes", async () => {
  const svg = await readAtlas("../Assets/biome-decoration-atlas.svg");
  assert.match(svg, /<svg[^>]*width="1920"[^>]*height="128"/);
  assert.equal((svg.match(/<g transform="translate\(/g) || []).length, 15);
  for (let index = 0; index < motifs.length; index++) {
    assert.ok(svg.includes(`translate(${index * 384} 0)`), `${motifs[index]} needs three dedicated vegetation variants`);
  }
  assert.ok((svg.match(/<path/g) || []).length >= 10);
});


test("removed legacy sprite atlases are not referenced by runtime", async () => {
  const texture = await readAtlas("../Render/textureAtlases.js");
  const atlasRenderer = await readAtlas("../Render/atlas-renderer.js");
  const actorRenderer = await readAtlas("../Render/character-sprite-renderer.js");
  for (const legacy of [
    "industrial-decoration-atlas.svg", "character-sprite-atlas.svg",
    "drone-sprite-atlas.svg", "ruin-landmark-atlas.svg",
    "resource-deposit-atlas.svg", "item-sprite-atlas.svg", "building-atlas.svg"
  ]) {
    assert.ok(!texture.includes(legacy), legacy + " must not be in the atlas registry");
    assert.ok(!atlasRenderer.includes(legacy), legacy + " must not be requested by atlas rendering");
  }
  assert.match(actorRenderer, /export function drawSvgCharacter\(\) \{ return false; \}/);
  assert.match(actorRenderer, /export function drawSvgDrone\(\) \{ return false; \}/);
});
