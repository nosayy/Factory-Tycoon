import test from "node:test";
import assert from "node:assert/strict";
import { PLANETS } from "../Data/planets.js";
import { getWorldDetailInstances } from "../Render/world-detail-renderer.js";
import { getGroundTextureSamples } from "../Render/world-surface-renderer.js";

test("world-space biome details are deterministic and cover all five biome motifs", () => {
  const planet = PLANETS["aethel-4"];
  const state = {
    planetId: planet.id,
    deposits: planet.deposits,
    ruins: planet.ruins,
    placedBuildings: []
  };
  const first = getWorldDetailInstances(state);
  const second = getWorldDetailInstances(state);
  assert.deepEqual(first, second);
  assert.ok(first.length >= 35, "the world should have visible natural formations beyond isolated resource nodes");
  assert.ok(first.some((item) => item.motif === "strata"));
  assert.ok(first.some((item) => item.motif === "dune"));
  assert.ok(first.some((item) => item.motif === "crystal"));
  assert.ok(first.some((item) => item.motif === "mire"));
  assert.ok(first.some((item) => item.motif === "lava"));
  assert.ok(first.some((item) => Math.abs(item.x - Math.round(item.x)) > 0.05),
    "formations must use continuous world coordinates, not tile centers");
});

test("world-space biome details keep resource and ruin clearances", () => {
  const planet = PLANETS["aethel-4"];
  const state = {
    planetId: planet.id,
    deposits: planet.deposits,
    ruins: planet.ruins,
    placedBuildings: [{ x: 25, y: 25, type: "factory" }]
  };
  const details = getWorldDetailInstances(state);
  for (const detail of details) {
    for (const deposit of planet.deposits) {
      assert.ok(Math.hypot(detail.x - (deposit.x + 0.5), detail.y - (deposit.y + 0.5)) >= 2.8,
        `detail ${detail.id} overlaps deposit ${deposit.id}`);
    }
    for (const ruin of planet.ruins) {
      assert.ok(Math.hypot(detail.x - (ruin.x + 0.5), detail.y - (ruin.y + 0.5)) >= 2.8,
        `detail ${detail.id} overlaps ruin ${ruin.id}`);
    }
    assert.ok(Math.hypot(detail.x - 25.5, detail.y - 25.5) >= 2.2,
      `detail ${detail.id} overlaps a placed building`);
  }
});


test("each biome receives deterministic fine-grain ground texture samples", () => {
  const motifs = ["strata", "dune", "crystal", "mire", "lava"];
  const signatures = new Set();
  for (const motif of motifs) {
    const first = getGroundTextureSamples(motif, 0, 18, 0, 18);
    const second = getGroundTextureSamples(motif, 0, 18, 0, 18);
    assert.deepEqual(first, second, `${motif} ground texture must be stable across frames`);
    assert.ok(first.length >= 100, `${motif} should have enough fine surface detail`);
    assert.ok(first.some((sample) => Math.abs(sample.x - Math.round(sample.x)) > 0.05),
      `${motif} samples must not align to square tile centers`);
    assert.ok(first.every((sample) => Number.isFinite(sample.angle) && sample.angle >= 0 && sample.angle < Math.PI * 2),
      `${motif} samples need deterministic natural rotation`);
    assert.ok(first.every((sample) => sample.size >= 0.045 && sample.size <= 0.165),
      `${motif} samples need varied natural scale`);
    signatures.add(first.slice(0, 30).map((sample) => sample.variant).join(","));
  }
  assert.ok(signatures.size >= 3, "biomes should not reuse one identical ground pattern");
  assert.deepEqual(getGroundTextureSamples("unknown", 0, 10, 0, 10), []);
});
