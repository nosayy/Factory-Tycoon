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


test("character SVG atlas has all nine actor types in four isometric directions", async () => {
  const svg = await readAtlas("../Assets/character-sprite-atlas.svg");
  assert.match(svg, /<svg[^>]*width="512"[^>]*height="1440"/);
  const spriteCells = [...svg.matchAll(/<g transform="translate\((\d+) (\d+)\)">/g)].map(([, x, y]) => `${x},${y}`);
  assert.equal(new Set(spriteCells).size, 36);
  for (const token of ["#38bdf8", "#86efac", "#fbbf24", "#67e8f9", "#c4b5fd", "#f97316", "#fb7185", "#fda4af", "#a78bfa"]) {
    assert.ok(svg.includes(token), `character atlas is missing role palette ${token}`);
  }
  assert.ok(svg.includes('linearGradient id="armor"'));
  assert.ok(svg.includes('linearGradient id="light"'));
});

test("drone SVG atlas contains repair, supply and logistics variants at three tiers and four directions", async () => {
  const svg = await readAtlas("../Assets/drone-sprite-atlas.svg");
  assert.match(svg, /<svg[^>]*width="512"[^>]*height="1440"/);
  const spriteCells = [...svg.matchAll(/<g transform="translate\((\d+) (\d+)\)">/g)].map(([, x, y]) => `${x},${y}`);
  assert.equal(new Set(spriteCells).size, 36);
  for (const token of ["#67e8f9", "#86efac", "#fbbf24"]) assert.ok(svg.includes(token));
  assert.ok(svg.includes('linearGradient id="armor"'));
  assert.ok(svg.includes('linearGradient id="light"'));
});
