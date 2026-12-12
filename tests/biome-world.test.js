import test from "node:test";
import assert from "node:assert/strict";
import { PLANETS, getBiomeRegionAt, getBiomeFieldRegionAt } from "../Data/planets.js";
import { MAP_SIZE, createInitialState } from "../Core/state.js";

const planet = PLANETS["aethel-4"];
const biomeIds = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"];
const TARGET_CELLS = 1280;

function auditBiomeGrid() {
  const counts = Object.fromEntries(biomeIds.map((id) => [id, 0]));
  const grid = Array.from({ length: planet.mapSize }, () => Array(planet.mapSize).fill(null));
  const bounds = Object.fromEntries(biomeIds.map((id) => [id, { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }]));
  for (let y = 0; y < planet.mapSize; y++) {
    for (let x = 0; x < planet.mapSize; x++) {
      const region = getBiomeRegionAt(planet.id, x, y);
      assert.ok(region, `missing biome at ${x},${y}`);
      assert.ok(biomeIds.includes(region.biome), `unknown biome at ${x},${y}`);
      grid[y][x] = region.biome;
      counts[region.biome]++;
      const box = bounds[region.biome];
      box.x1 = Math.min(box.x1, x); box.y1 = Math.min(box.y1, y);
      box.x2 = Math.max(box.x2, x); box.y2 = Math.max(box.y2, y);
    }
  }
  return { grid, counts, bounds };
}

function countComponents(grid, biomeId) {
  const height = grid.length, width = grid[0]?.length || 0, visited = new Set();
  let components = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const key = y * width + x;
    if (grid[y][x] !== biomeId || visited.has(key)) continue;
    components++;
    const queue = [[x, y]]; visited.add(key);
    while (queue.length) {
      const [cx, cy] = queue.pop();
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const nextKey = ny * width + nx;
        if (grid[ny][nx] !== biomeId || visited.has(nextKey)) continue;
        visited.add(nextKey); queue.push([nx, ny]);
      }
    }
  }
  return components;
}

test("AETHEL-4 and a new game use a complete 80x80 world", () => {
  assert.equal(MAP_SIZE, 80);
  assert.equal(planet.mapSize, 80);
  assert.equal(createInitialState().mapSize, 80);
  assert.equal(planet.mapSize ** 2, 6400);
});

test("all five organic biome fields occupy exactly 20% of the 80x80 map", () => {
  const { counts } = auditBiomeGrid();
  assert.deepEqual(counts, Object.fromEntries(biomeIds.map((id) => [id, TARGET_CELLS])));
  assert.equal(planet.worldRegions.length, 5);
  for (const biomeId of biomeIds) assert.ok(planet.biomes[biomeId], `${biomeId} needs a visual material profile`);
});

test("each biome forms one continuous landmass with bounds matching its generated field", () => {
  const { grid, bounds } = auditBiomeGrid();
  const components = Object.fromEntries(biomeIds.map((id) => [id, countComponents(grid, id)]));
  for (const biomeId of biomeIds) {
    assert.equal(components[biomeId], 1, `${biomeId} must remain one connected landmass`);
    const region = planet.worldRegions.find((entry) => entry.biome === biomeId);
    assert.ok(region, `missing authored field for ${biomeId}`);
    assert.deepEqual(
      { x1: region.x1, y1: region.y1, x2: region.x2, y2: region.y2 },
      bounds[biomeId],
      `${biomeId} field bounds must match its actual generated cells`
    );
  }
});

test("five biome fields have valid anchors, deterministic seeds and unlock-zone ownership", () => {
  const zoneIds = new Set(planet.zones.map((zone) => zone.id));
  assert.equal(planet.worldRegions.length, 5);
  for (const region of planet.worldRegions) {
    assert.ok(biomeIds.includes(region.biome));
    assert.ok(zoneIds.has(region.zoneId));
    assert.ok(Number.isFinite(region.anchorX) && Number.isFinite(region.anchorY));
    assert.ok(Number.isInteger(region.fieldSeed));
    assert.ok(region.x1 >= 0 && region.y1 >= 0 && region.x2 < planet.mapSize && region.y2 < planet.mapSize);
  }
});

test("biome lookup is stable for fractional coordinates and safe at map edges", () => {
  for (const [x, y] of [[0, 0], [79, 79], [33, 33], [45, 16], [16, 40], [45, 60], [67, 62]]) {
    const first = getBiomeRegionAt(planet.id, x, y);
    assert.deepEqual(getBiomeRegionAt(planet.id, x + 0.99, y + 0.99), first);
    assert.deepEqual(getBiomeFieldRegionAt(planet.id, x + 0.5, y + 0.5), first);
  }
  assert.equal(getBiomeRegionAt(planet.id, Number.NaN, 2), null);
  assert.equal(getBiomeRegionAt(planet.id, 2, Number.POSITIVE_INFINITY), null);
  assert.equal(getBiomeRegionAt(planet.id, -1, 2), null);
  assert.equal(getBiomeRegionAt(planet.id, planet.mapSize, 2), null);
});

test("the starter facilities remain on the Rustlands plateau", () => {
  const state = createInitialState();
  for (const structure of [state.hub, state.furnaceSite, state.marketPost, state.expeditionPad, state.launchPad]) {
    assert.equal(getBiomeRegionAt(state.planetId, structure.x, structure.y)?.biome, "rustlands");
    assert.equal(getBiomeRegionAt(state.planetId, structure.x, structure.y)?.zoneId, "start_zone");
  }
});

test("each authored ruin remains in the biome named by its story data", () => {
  for (const ruin of planet.ruins) {
    assert.equal(getBiomeRegionAt(planet.id, ruin.x, ruin.y)?.biome, ruin.biome, ruin.id);
  }
});
