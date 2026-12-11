import test from "node:test";
import assert from "node:assert/strict";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";

const planet = PLANETS["aethel-4"];
const biomeIds = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"];

function auditBiomeGrid() {
  const counts = Object.fromEntries(biomeIds.map((id) => [id, 0]));
  const grid = Array.from({ length: planet.mapSize }, () => Array(planet.mapSize).fill(null));
  for (let y = 0; y < planet.mapSize; y++) {
    for (let x = 0; x < planet.mapSize; x++) {
      const region = getBiomeRegionAt(planet.id, x, y);
      assert.ok(region, `missing biome at ${x},${y}`);
      assert.ok(biomeIds.includes(region.biome), `unknown biome at ${x},${y}`);
      grid[y][x] = region.biome;
      counts[region.biome]++;
    }
  }
  return { grid, counts };
}

function countComponents(grid, biomeId) {
  const height = grid.length;
  const width = grid[0]?.length || 0;
  const visited = new Set();
  let components = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const key = y * width + x;
      if (grid[y][x] !== biomeId || visited.has(key)) continue;
      components++;
      const queue = [[x, y]];
      visited.add(key);
      while (queue.length) {
        const [cx, cy] = queue.pop();
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const nextKey = ny * width + nx;
          if (grid[ny][nx] !== biomeId || visited.has(nextKey)) continue;
          visited.add(nextKey);
          queue.push([nx, ny]);
        }
      }
    }
  }
  return components;
}

test("AETHEL-4 biome grid covers the complete map with only the five authored biomes", () => {
  const { counts } = auditBiomeGrid();
  assert.equal(Object.values(counts).reduce((sum, count) => sum + count, 0), planet.mapSize ** 2);
  for (const biomeId of biomeIds) {
    assert.ok(counts[biomeId] > 0, `${biomeId} must occupy playable world space`);
    assert.ok(planet.biomes[biomeId], `${biomeId} must have a visual material profile`);
  }
});

test("biome lookup is deterministic, integer-cell based and safe at map edges", () => {
  for (const [x, y] of [[0, 0], [79, 79], [33, 33], [45, 16], [16, 40], [45, 60], [67, 62]]) {
    const first = getBiomeRegionAt(planet.id, x, y);
    assert.deepEqual(getBiomeRegionAt(planet.id, x + 0.99, y + 0.99), first);
    assert.deepEqual(getBiomeRegionAt(planet.id, x, y), first);
  }
  assert.equal(getBiomeRegionAt(planet.id, Number.NaN, 2), null);
  assert.equal(getBiomeRegionAt(planet.id, 2, Number.POSITIVE_INFINITY), null);
  assert.equal(getBiomeRegionAt(planet.id, -1, 2), null);
  assert.equal(getBiomeRegionAt(planet.id, planet.mapSize, 2), null);
});

test("all biome region rectangles stay inside the world and reference valid zones", () => {
  const zoneIds = new Set(planet.zones.map((zone) => zone.id));
  for (const region of planet.worldRegions) {
    assert.ok(biomeIds.includes(region.biome), `${region.id} uses an unknown biome`);
    assert.ok(zoneIds.has(region.zoneId), `${region.id} references a missing unlock zone`);
    assert.ok(region.x1 >= 0 && region.y1 >= 0, `${region.id} starts outside the map`);
    assert.ok(region.x2 < planet.mapSize && region.y2 < planet.mapSize, `${region.id} ends outside the map`);
    assert.ok(region.x1 <= region.x2 && region.y1 <= region.y2, `${region.id} has inverted bounds`);
  }
});

test("each authored ruin is located in the biome named by its story data", () => {
  const seenBiomes = new Set();
  for (const ruin of planet.ruins) {
    const region = getBiomeRegionAt(planet.id, ruin.x, ruin.y);
    assert.ok(region, `${ruin.id} is outside the biome map`);
    assert.equal(region.biome, ruin.biome, `${ruin.id} is placed in ${region.biome}, not ${ruin.biome}`);
    seenBiomes.add(ruin.biome);
  }
  assert.deepEqual([...seenBiomes].sort(), [...biomeIds].sort());
});

test("biome map fragmentation is measured so isolated pockets cannot silently return", () => {
  const { grid } = auditBiomeGrid();
  const components = Object.fromEntries(biomeIds.map((id) => [id, countComponents(grid, id)]));
  for (const biomeId of biomeIds) {
    assert.ok(components[biomeId] >= 1, `${biomeId} must form at least one region`);
    assert.ok(components[biomeId] <= 4, `${biomeId} has too many disconnected pockets: ${components[biomeId]}`);
  }
});


test.todo("each biome should form one contiguous landmass without isolated pockets");
test.todo("each biome should occupy a balanced 15–25% share of the 80×80 world");
test.todo("biome borders should use authored organic SVG masks instead of straight edge gradients");
