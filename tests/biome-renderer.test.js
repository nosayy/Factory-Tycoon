import test from "node:test";
import assert from "node:assert/strict";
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
  const cases = [
    { x: 33, y: 10, expected: "east" },
    { x: 34, y: 10, expected: "west" },
    { x: 10, y: 33, expected: "south" },
    { x: 10, y: 34, expected: "north" }
  ];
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
    const region = sample.x === 34 || sample.y === 34
      ? (sample.x === 34 ? "copper_dunes" : "silicon_highlands")
      : "rustlands";
    const biome = {
      accent: region === "rustlands" ? "#9b6840" : region === "copper_dunes" ? "#e28a45" : "#78d8ef"
    };
    drawBiomeTransition(ctx, region, biome, 0, 0, 32, sample.x, sample.y, { planetId: "aethel-4" });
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
