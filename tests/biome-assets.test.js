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


test("industrial decoration SVG atlas contains five shared-style isometric props", async () => {
  const svg = await readAtlas("../Assets/industrial-decoration-atlas.svg");
  assert.match(svg, /<svg[^>]*width="640"[^>]*height="128"/);
  assert.equal((svg.match(/<g transform="translate\(/g) || []).length, 5);
  for (const token of ["steel-lit", "amber-lit", "iso-light", "ground-blur"]) {
    assert.ok(svg.includes(token), `industrial props need shared ${token} styling`);
  }
});
