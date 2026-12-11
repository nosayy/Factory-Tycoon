import test from "node:test";
import assert from "node:assert/strict";
import { getBiomeRegionAt } from "../Data/planets.js";
import {
  drawBiomeVegetation,
  drawBiomeTransition,
  drawBiomeSurfaceDetail,
  drawBiomeFieldEventAtmosphere
} from "../Render/biome-renderer.js";

test("biome drawing helpers skip invalid motifs and inactive visual layers safely", () => {
  const ctx = {};
  assert.doesNotThrow(() => drawBiomeVegetation(ctx, "unknown", 0, 0, 16, 1, 1, 0));
  assert.doesNotThrow(() => drawBiomeTransition(ctx, null, null, 0, 0, 16, 1, 1, {}));
  assert.doesNotThrow(() => drawBiomeSurfaceDetail(ctx, "strata", 0, 0, 8, 1, 1));
  assert.doesNotThrow(() => drawBiomeFieldEventAtmosphere(ctx, "unknown", 100, 100, 1, 0));
});


test("all five biome surface detail patterns draw safely at normal zoom", () => {
  const motifs = ["strata", "dune", "crystal", "mire", "lava"];
  for (const motif of motifs) {
    const calls = [];
    const ctx = {
      save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {},
      quadraticCurveTo() {}, ellipse() {}, stroke() { calls.push("stroke"); },
      fill() {}, arc() {}
    };
    assert.doesNotThrow(() => drawBiomeSurfaceDetail(ctx, motif, 0, 0, 32, 3, 3));
    assert.ok(calls.length > 0, motif + " should draw a distinct surface mark");
  }
  const skipped = { save() { throw new Error("must skip small zoom"); } };
  assert.doesNotThrow(() => drawBiomeSurfaceDetail(skipped, "strata", 0, 0, 12, 1, 1));
});


test("biome boundary renderer blends only at actual neighboring biome edges in all directions", () => {
  const directions = [
    ["east", 1, 0],
    ["west", -1, 0],
    ["south", 0, 1],
    ["north", 0, -1]
  ];
  // The field-based biome boundaries are organic, not fixed at old sector
  // coordinates. Find a real neighboring pair for each edge direction.
  const cases = directions.map(([expected, dx, dy]) => {
    for (let y = 1; y < 79; y++) {
      for (let x = 1; x < 79; x++) {
        const current = getBiomeRegionAt("aethel-4", x, y);
        const neighbor = getBiomeRegionAt("aethel-4", x + dx, y + dy);
        if (current?.biome && neighbor?.biome && current.biome !== neighbor.biome) {
          return { x, y, expected, biomeId: current.biome };
        }
      }
    }
    assert.fail("Expected to find an organic biome boundary on the " + expected + " edge");
  });
  for (const sample of cases) {
    const gradients = [];
    const fills = [];
    const ctx = {
      save() {}, restore() {},
      createLinearGradient(...args) {
        const gradient = { args, stops: [], addColorStop(...stop) { this.stops.push(stop); } };
        gradients.push(gradient);
        return gradient;
      },
      fillRect(...args) { fills.push(args); }
    };
    const region = sample.biomeId;
    const accent = {
      rustlands: "#9b6840",
      copper_dunes: "#e28a45",
      silicon_highlands: "#78d8ef",
      carbon_basin: "#8da18b",
      volcanic_rift: "#fb784a"
    }[region];
    drawBiomeTransition(ctx, region, { accent }, 0, 0, 32, sample.x, sample.y, { planetId: "aethel-4" });
    assert.ok(gradients.length > 0, `${sample.expected} edge should create a transition gradient`);
    assert.equal(gradients.length, fills.length, "each transition gradient must be applied to a surface strip");
    assert.ok(gradients.every((gradient) => gradient.stops.length === 2));
  }
});

test("biome boundary renderer does not add transition overlays inside a uniform biome", () => {
  const calls = [];
  const ctx = {
    save() {}, restore() {},
    createLinearGradient() { calls.push("gradient"); return { addColorStop() {} }; },
    fillRect() { calls.push("fill"); }
  };
  drawBiomeTransition(ctx, "rustlands", { accent: "#9b6840" }, 0, 0, 32, 12, 12, { planetId: "aethel-4" });
  assert.deepEqual(calls, []);
});


test("all five biome surface details are deterministic for the same world coordinates", () => {
  const motifs = ["strata", "dune", "crystal", "mire", "lava"];
  const signatures = [];
  for (const motif of motifs) {
    const record = () => {
      const calls = [];
      const ctx = new Proxy({}, {
        get(target, key) {
          if (key in target) return target[key];
          return (...args) => calls.push([String(key), ...args]);
        },
        set(target, key, value) {
          target[key] = value;
          return true;
        }
      });
      drawBiomeSurfaceDetail(ctx, motif, 100, 200, 32, 3, 3);
      return calls;
    };
    const first = record();
    const second = record();
    assert.deepEqual(first, second, `${motif} must not shimmer or change with camera movement`);
    assert.ok(first.length > 0, `${motif} must draw a ground signature`);
    signatures.push(JSON.stringify(first));
  }
  assert.equal(new Set(signatures).size, motifs.length, "each biome must have its own visible surface pattern");
});
