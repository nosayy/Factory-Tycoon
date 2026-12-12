import test from "node:test";
import assert from "node:assert/strict";
import { PLANETS, getBiomeRegionAt, getBiomeFieldRegionAt } from "../Data/planets.js";

const planet = PLANETS["aethel-4"];
const biomeIds = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"];

function auditMap() {
  const biomeCounts = Object.fromEntries(biomeIds.map((id) => [id, 0]));
  const regionCounts = new Map();
  for (let y = 0; y < planet.mapSize; y++) {
    for (let x = 0; x < planet.mapSize; x++) {
      const region = getBiomeRegionAt(planet.id, x, y);
      assert.ok(region, `missing map region at ${x},${y}`);
      assert.ok(planet.worldRegions.includes(region), `unknown map region at ${x},${y}`);
      assert.ok(biomeIds.includes(region.biome), `unknown biome at ${x},${y}`);
      biomeCounts[region.biome]++;
      regionCounts.set(region.id, (regionCounts.get(region.id) || 0) + 1);
    }
  }
  return { biomeCounts, regionCounts };
}

test("AETHEL-4 is the original 80x80 map with 6,400 cells and 13 authored regions", () => {
  assert.equal(planet.mapSize, 80);
  assert.equal(planet.worldRegions.length, 13);
  const { biomeCounts, regionCounts } = auditMap();
  assert.equal([...regionCounts.values()].reduce((sum, count) => sum + count, 0), 6400);
  assert.equal(regionCounts.size, 13);
  for (const biomeId of biomeIds) {
    assert.ok(biomeCounts[biomeId] > 0, `${biomeId} must occupy playable world space`);
    assert.ok(planet.biomes[biomeId], `${biomeId} must have a visual material profile`);
  }
});

test("the 13 rectangular region definitions stay inside the 80x80 map", () => {
  const zoneIds = new Set(planet.zones.map((zone) => zone.id));
  const ids = new Set();
  for (const region of planet.worldRegions) {
    assert.ok(!ids.has(region.id), `duplicate region id ${region.id}`);
    ids.add(region.id);
    assert.ok(biomeIds.includes(region.biome), `${region.id} uses an unknown biome`);
    assert.ok(zoneIds.has(region.zoneId), `${region.id} references a missing unlock zone`);
    assert.ok(Number.isInteger(region.x1) && Number.isInteger(region.y1));
    assert.ok(Number.isInteger(region.x2) && Number.isInteger(region.y2));
    assert.ok(region.x1 >= 0 && region.y1 >= 0);
    assert.ok(region.x2 < planet.mapSize && region.y2 < planet.mapSize);
    assert.ok(region.x1 <= region.x2 && region.y1 <= region.y2);
  }
});

test("biome lookup is deterministic, tile-based and safe at map edges", () => {
  for (const [x, y] of [[0, 0], [79, 79], [33, 33], [45, 16], [16, 40], [45, 60], [67, 62]]) {
    const first = getBiomeRegionAt(planet.id, x, y);
    assert.ok(first);
    assert.deepEqual(getBiomeRegionAt(planet.id, x + 0.99, y + 0.99), first);
    assert.deepEqual(getBiomeFieldRegionAt(planet.id, x + 0.5, y + 0.5), first);
  }
  assert.equal(getBiomeRegionAt(planet.id, Number.NaN, 2), null);
  assert.equal(getBiomeRegionAt(planet.id, 2, Number.POSITIVE_INFINITY), null);
  assert.equal(getBiomeRegionAt(planet.id, -1, 2), null);
  assert.equal(getBiomeRegionAt(planet.id, planet.mapSize, 2), null);
});

test("each authored ruin remains in the biome named by its story data", () => {
  for (const ruin of planet.ruins) {
    const region = getBiomeRegionAt(planet.id, ruin.x, ruin.y);
    assert.ok(region, `${ruin.id} is outside the 80x80 map`);
    assert.equal(region.biome, ruin.biome, `${ruin.id} is placed in ${region.biome}, not ${ruin.biome}`);
  }
});
