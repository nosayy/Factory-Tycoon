import { PLANETS } from "../Data/planets.js";

function stableNoise(value, seed) {
  const n = Math.sin(value * 127.1 + seed * 311.7) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
}

function traceOrganicRegion(ctx, region, tile, ox, oy, mapSize, seed) {
  const left = region.x1;
  const top = region.y1;
  const right = region.x2 + 1;
  const bottom = region.y2 + 1;
  const edges = [
    { a: [left, top], b: [right, top], normal: [0, -1], id: 0, fixed: top === 0 },
    { a: [right, top], b: [right, bottom], normal: [1, 0], id: 1, fixed: right === mapSize },
    { a: [right, bottom], b: [left, bottom], normal: [0, 1], id: 2, fixed: bottom === mapSize },
    { a: [left, bottom], b: [left, top], normal: [-1, 0], id: 3, fixed: left === 0 }
  ];
  const points = [];
  for (const edge of edges) {
    const length = Math.hypot(edge.b[0] - edge.a[0], edge.b[1] - edge.a[1]);
    const segments = Math.max(4, Math.ceil(length / 3.5));
    for (let i = 0; i < segments; i++) {
      const t = i / segments;
      const envelope = Math.sin(Math.PI * t);
      const wave = edge.fixed ? 0 : (
        Math.sin(t * Math.PI * 4 + seed * 0.73 + edge.id * 1.7) * 0.58 +
        stableNoise(Math.round(t * 19) + edge.id * 23, seed) * 0.22
      ) * envelope;
      const x = edge.a[0] + (edge.b[0] - edge.a[0]) * t + edge.normal[0] * wave;
      const y = edge.a[1] + (edge.b[1] - edge.a[1]) * t + edge.normal[1] * wave;
      points.push([ox + x * tile, oy + y * tile]);
    }
  }
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    ctx.quadraticCurveTo(current[0], current[1],
      (current[0] + next[0]) * 0.5, (current[1] + next[1]) * 0.5);
  }
  ctx.closePath();
}

function drawBiomeContours(ctx, region, biome, tile, ox, oy, mapSize, seed) {
  const left = ox + region.x1 * tile;
  const top = oy + region.y1 * tile;
  const right = ox + (region.x2 + 1) * tile;
  const bottom = oy + (region.y2 + 1) * tile;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();
  ctx.globalAlpha = 0.13;
  ctx.strokeStyle = biome.accent || "#d1d5db";
  ctx.lineWidth = Math.max(0.7, tile * 0.018);
  ctx.lineCap = "round";
  const step = Math.max(tile * 2.4, 38);
  if (biome.motif === "crystal") {
    for (let x = left - tile; x < right + tile; x += step * 1.7) {
      const offset = stableNoise(Math.round(x / step), seed) * tile * 0.8;
      ctx.beginPath();
      ctx.moveTo(x + offset, top);
      ctx.lineTo(x + step * 0.28 + offset, (top + bottom) * 0.5);
      ctx.lineTo(x - step * 0.12 + offset, bottom);
      ctx.stroke();
    }
  } else {
    for (let y = top - step; y < bottom + step; y += step) {
      const phase = stableNoise(Math.round(y / step), seed) * step * 0.22;
      ctx.beginPath();
      ctx.moveTo(left - tile, y + phase);
      const span = right - left + tile * 2;
      ctx.bezierCurveTo(left + span * 0.28, y - step * 0.2 + phase,
        left + span * 0.62, y + step * 0.2 + phase,
        right + tile, y + phase);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawContinuousBiomeBackground({ ctx, state, tile, ox, oy, minTx = 0, maxTx = 79, minTy = 0, maxTy = 79 }) {
  const planet = PLANETS[state?.planetId || "aethel-4"];
  if (!planet || !Array.isArray(planet.worldRegions)) {
    ctx.save();
    ctx.fillStyle = "#172030";
    ctx.fillRect(ox + minTx * tile, oy + minTy * tile, (maxTx - minTx + 1) * tile, (maxTy - minTy + 1) * tile);
    ctx.restore();
    return;
  }
  const mapSize = Math.max(1, Number(planet.mapSize) || 80);
  const left = ox + Math.max(0, minTx) * tile;
  const top = oy + Math.max(0, minTy) * tile;
  const right = ox + Math.min(mapSize, maxTx + 1) * tile;
  const bottom = oy + Math.min(mapSize, maxTy + 1) * tile;
  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.clip();
  ctx.fillStyle = planet.groundPrimary || "#24272b";
  ctx.fillRect(left, top, width, height);

  // The world surface is drawn as a handful of continuous organic landmasses.
  // Reverse order preserves the first-match ownership used by gameplay lookup.
  for (let i = planet.worldRegions.length - 1; i >= 0; i--) {
    const region = planet.worldRegions[i];
    const biome = planet.biomes?.[region.biome];
    if (!biome) continue;
    const seed = i * 17 + region.x1 * 7 + region.y1 * 13;
    traceOrganicRegion(ctx, region, tile, ox, oy, mapSize, seed);
    const gradient = ctx.createLinearGradient(
      ox + region.x1 * tile, oy + region.y1 * tile,
      ox + (region.x2 + 1) * tile, oy + (region.y2 + 1) * tile
    );
    gradient.addColorStop(0, biome.alternate || biome.base);
    gradient.addColorStop(0.52, biome.base);
    gradient.addColorStop(1, biome.alternate || biome.base);
    ctx.save();
    ctx.shadowColor = biome.accent || biome.base;
    ctx.shadowBlur = Math.max(2, tile * 0.42);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fill();
    ctx.restore();

    ctx.save();
    traceOrganicRegion(ctx, region, tile, ox, oy, mapSize, seed);
    ctx.clip();
    drawBiomeContours(ctx, region, biome, tile, ox, oy, mapSize, seed);
    const glow = ctx.createRadialGradient(
      ox + (region.x1 + region.x2 + 1) * tile * 0.5,
      oy + (region.y1 + region.y2 + 1) * tile * 0.5,
      tile * 0.5,
      ox + (region.x1 + region.x2 + 1) * tile * 0.5,
      oy + (region.y1 + region.y2 + 1) * tile * 0.5,
      Math.max(tile * 3, Math.hypot(region.x2 - region.x1, region.y2 - region.y1) * tile * 0.72)
    );
    glow.addColorStop(0, (biome.accent || "#ffffff") + "12");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(left, top, width, height);
    ctx.restore();
  }
  ctx.restore();
}
