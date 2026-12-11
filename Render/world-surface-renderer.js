import { PLANETS, getBiomeFieldRegionAt } from "../Data/planets.js";

const biomeBoundaryCache = new Map();

function pointKey(x, y) {
  return `${x},${y}`;
}

function buildBiomeBoundaryLoops(grid, biomeId) {
  const height = grid.length;
  const width = grid[0]?.length || 0;
  const outgoing = new Map();
  const edges = [];
  const addEdge = (sx, sy, ex, ey) => {
    const edge = { sx, sy, ex, ey, used: false };
    const key = pointKey(sx, sy);
    if (!outgoing.has(key)) outgoing.set(key, []);
    outgoing.get(key).push(edge);
    edges.push(edge);
  };
  const same = (x, y) => x >= 0 && y >= 0 && x < width && y < height && grid[y][x] === biomeId;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!same(x, y)) continue;
      if (!same(x, y - 1)) addEdge(x, y, x + 1, y);
      if (!same(x + 1, y)) addEdge(x + 1, y, x + 1, y + 1);
      if (!same(x, y + 1)) addEdge(x + 1, y + 1, x, y + 1);
      if (!same(x - 1, y)) addEdge(x, y + 1, x, y);
    }
  }

  const loops = [];
  for (const first of edges) {
    if (first.used) continue;
    const startKey = pointKey(first.sx, first.sy);
    const loop = [[first.sx, first.sy]];
    let current = first;
    let guard = 0;
    while (current && !current.used && guard++ <= edges.length + 1) {
      current.used = true;
      loop.push([current.ex, current.ey]);
      const endKey = pointKey(current.ex, current.ey);
      if (endKey === startKey) break;
      const candidates = (outgoing.get(endKey) || []).filter((edge) => !edge.used);
      if (!candidates.length) {
        current = null;
        break;
      }
      const incomingAngle = Math.atan2(current.ey - current.sy, current.ex - current.sx);
      current = candidates.reduce((best, candidate) => {
        const angle = Math.atan2(candidate.ey - candidate.sy, candidate.ex - candidate.sx);
        const turn = (angle - incomingAngle + Math.PI * 2) % (Math.PI * 2);
        if (!best || turn < best.turn) return { edge: candidate, turn };
        return best;
      }, null)?.edge || null;
    }
    if (loop.length >= 5 && pointKey(...loop[0]) === pointKey(...loop[loop.length - 1])) {
      loop.pop();
      loops.push(loop);
    }
  }
  return loops;
}

function getBiomeBoundaryCache(planet) {
  const key = `${planet.id}:${planet.mapSize}`;
  if (biomeBoundaryCache.has(key)) return biomeBoundaryCache.get(key);
  const size = Math.max(1, Number(planet.mapSize) || 80);
  const grid = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) =>
      getBiomeFieldRegionAt(planet.id, x + 0.5, y + 0.5)?.biome || "rustlands"
    )
  );
  const boundaries = new Map();
  for (const region of planet.worldRegions || []) {
    if (!boundaries.has(region.biome)) {
      boundaries.set(region.biome, buildBiomeBoundaryLoops(grid, region.biome));
    }
  }
  biomeBoundaryCache.set(key, boundaries);
  return boundaries;
}

function traceSmoothBiomeLoops(ctx, loops, tile, ox, oy) {
  for (const loop of loops || []) {
    if (loop.length < 3) continue;
    const points = loop.map(([x, y]) => [ox + x * tile, oy + y * tile]);
    const first = points[0];
    const last = points[points.length - 1];
    ctx.moveTo((first[0] + last[0]) * 0.5, (first[1] + last[1]) * 0.5);
    for (let i = 0; i < points.length; i++) {
      const current = points[i];
      const next = points[(i + 1) % points.length];
      ctx.quadraticCurveTo(current[0], current[1],
        (current[0] + next[0]) * 0.5, (current[1] + next[1]) * 0.5);
    }
    ctx.closePath();
  }
}

function drawBiomeContours(ctx, region, biome, tile, ox, oy) {
  const left = ox + region.x1 * tile;
  const top = oy + region.y1 * tile;
  const right = ox + (region.x2 + 1) * tile;
  const bottom = oy + (region.y2 + 1) * tile;
  ctx.save();
  // Sparse, low-contrast strata give each biome a material identity without
  // creating a tile-aligned grid. Their spacing is deliberately world-scale.
  ctx.globalAlpha = 0.065;
  ctx.strokeStyle = biome.accent || "#d1d5db";
  ctx.lineWidth = Math.max(0.7, tile * 0.012);
  ctx.lineCap = "round";
  const step = Math.max(tile * 4.8, 88);
  if (biome.motif === "crystal") {
    for (let x = left - tile; x < right + tile; x += step * 1.85) {
      const offset = Math.sin(x * 0.017 + region.fieldSeed) * tile * 0.8;
      const driftA = Math.cos(x * 0.013 + region.fieldSeed * 2) * tile * 0.55;
      const driftB = Math.sin(x * 0.009 + region.fieldSeed * 3) * tile * 0.72;
      ctx.beginPath();
      ctx.moveTo(x + offset, top);
      ctx.bezierCurveTo(
        x + offset + driftA, top + (bottom - top) * 0.32,
        x + offset + driftB, top + (bottom - top) * 0.68,
        x + offset + driftB * 0.35, bottom
      );
      ctx.stroke();
    }
  } else {
    for (let y = top - step; y < bottom + step; y += step) {
      const phase = Math.sin(y * 0.013 + region.fieldSeed * 2) * step * 0.18;
      const span = right - left + tile * 2;
      const bendA = Math.sin((y + left) * 0.004 + region.fieldSeed) * step * 0.12;
      const bendB = Math.cos((y + right) * 0.003 + region.fieldSeed * 2) * step * 0.14;
      const endDrift = Math.sin(y * 0.007 + region.fieldSeed * 1.4) * step * 0.08;
      ctx.beginPath();
      ctx.moveTo(left - tile, y + phase);
      ctx.bezierCurveTo(
        left + span * 0.28, y - step * 0.2 + phase + bendA,
        left + span * 0.62, y + step * 0.2 + phase + bendB,
        right + tile, y + phase + endDrift
      );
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
    ctx.fillRect(ox + minTx * tile, oy + minTy * tile,
      (maxTx - minTx + 1) * tile, (maxTy - minTy + 1) * tile);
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
  const boundaries = getBiomeBoundaryCache(planet);

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.clip();
  ctx.fillStyle = planet.groundPrimary || "#24272b";
  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.fill();

  for (const region of planet.worldRegions) {
    const biome = planet.biomes?.[region.biome];
    const loops = boundaries.get(region.biome) || [];
    if (!biome || !loops.length) continue;
    ctx.beginPath();
    traceSmoothBiomeLoops(ctx, loops, tile, ox, oy);
    const gradient = ctx.createLinearGradient(
      ox + region.x1 * tile, oy + region.y1 * tile,
      ox + (region.x2 + 1) * tile, oy + (region.y2 + 1) * tile
    );
    gradient.addColorStop(0, biome.alternate || biome.base);
    gradient.addColorStop(0.52, biome.base);
    gradient.addColorStop(1, biome.alternate || biome.base);
    ctx.save();
    ctx.shadowColor = biome.accent || biome.base;
    ctx.shadowBlur = Math.max(2, tile * 0.36);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    traceSmoothBiomeLoops(ctx, loops, tile, ox, oy);
    ctx.clip();
    drawBiomeContours(ctx, region, biome, tile, ox, oy);
    const centerX = ox + (region.x1 + region.x2 + 1) * tile * 0.5;
    const centerY = oy + (region.y1 + region.y2 + 1) * tile * 0.5;
    const glow = ctx.createRadialGradient(
      centerX, centerY, tile * 0.5, centerX, centerY,
      Math.max(tile * 3, Math.hypot(region.x2 - region.x1, region.y2 - region.y1) * tile * 0.72)
    );
    glow.addColorStop(0, (biome.accent || "#ffffff") + "12");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centerX, centerY,
      Math.max(tile * 3, Math.hypot(region.x2 - region.x1, region.y2 - region.y1) * tile * 0.72),
      0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
