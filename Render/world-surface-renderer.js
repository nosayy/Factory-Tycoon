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


// Fine-grain ground materials are sampled in continuous world coordinates.
// This keeps the surface organic (never tile-stamped) and stable while the camera moves.
function groundHash(x, y, seed = 0) {
  let value = (Math.imul(Math.floor(x * 1000) + 1, 374761393) ^
    Math.imul(Math.floor(y * 1000) + 1, 668265263) ^
    Math.imul(seed + 1, 1442695041)) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return (value ^ (value >>> 16)) >>> 0;
}

const GROUND_MATERIALS = {
  strata: { density: 0.66, colors: ["#a97850", "#76513a", "#c08b60"], shape: "gravel" },
  dune: { density: 0.68, colors: ["#e2ad70", "#b87943", "#f0c58e"], shape: "sand" },
  crystal: { density: 0.62, colors: ["#8bc9d9", "#4e879d", "#d2f3f8"], shape: "mineral" },
  mire: { density: 0.58, colors: ["#73836b", "#1c2825", "#a0a98a"], shape: "carbon" },
  lava: { density: 0.72, colors: ["#251f22", "#554044", "#8c4c42"], shape: "basalt" }
};

export function getGroundTextureSamples(motif, minX, maxX, minY, maxY, spacing = 0.82) {
  const material = GROUND_MATERIALS[motif];
  if (!material || ![minX, maxX, minY, maxY, spacing].every(Number.isFinite) || spacing <= 0) return [];
  const samples = [];
  const startX = Math.floor(minX / spacing);
  const endX = Math.ceil(maxX / spacing);
  const startY = Math.floor(minY / spacing);
  const endY = Math.ceil(maxY / spacing);
  for (let gy = startY; gy <= endY; gy++) {
    for (let gx = startX; gx <= endX; gx++) {
      const seed = gy * 193 + gx * 389 + motif.length * 977;
      const chance = groundHash(gx, gy, seed) / 4294967295;
      if (chance > material.density) continue;
      const jitterX = groundHash(gx, gy, seed + 1) / 4294967295;
      const jitterY = groundHash(gx, gy, seed + 2) / 4294967295;
      samples.push({
        x: (gx + 0.03 + jitterX * 0.94) * spacing,
        y: (gy + 0.03 + jitterY * 0.94) * spacing,
        size: 0.045 + (groundHash(gx, gy, seed + 3) / 4294967295) * 0.12,
        angle: (groundHash(gx, gy, seed + 5) / 4294967295) * Math.PI * 2,
        stretch: 0.72 + (groundHash(gx, gy, seed + 6) / 4294967295) * 0.72,
        variant: Math.floor((groundHash(gx, gy, seed + 4) / 4294967295) * 3)
      });
    }
  }
  return samples;
}

function drawGroundMaterial(ctx, region, motif, tile, ox, oy, minTx, maxTx, minTy, maxTy) {
  const material = GROUND_MATERIALS[motif];
  if (!material || tile < 8) return;
  const left = Math.max(region.x1, minTx - 1);
  const right = Math.min(region.x2 + 1, maxTx + 1);
  const top = Math.max(region.y1, minTy - 1);
  const bottom = Math.min(region.y2 + 1, maxTy + 1);
  if (right <= left || bottom <= top) return;
  const samples = getGroundTextureSamples(motif, left, right, top, bottom);
  ctx.save();
  ctx.globalAlpha = motif === "strata" ? 0.48 : 0.38;
  for (const sample of samples) {
    const x = ox + sample.x * tile;
    const y = oy + sample.y * tile;
    const radius = Math.max(0.8, tile * sample.size);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sample.angle || 0);
    ctx.scale(sample.stretch || 1, 1 / Math.sqrt(sample.stretch || 1));
    ctx.fillStyle = material.colors[sample.variant];
    ctx.strokeStyle = material.colors[(sample.variant + 1) % material.colors.length];
    if (material.shape === "gravel" || material.shape === "basalt") {
      // Irregular, rotated chips with varied proportions read as loose stone,
      // not as repeated tiny diamonds stamped on a hidden grid.
      const cut = sample.variant === 1 ? 0.42 : 0.68;
      ctx.beginPath();
      ctx.moveTo(-radius * 1.35, radius * 0.18);
      ctx.lineTo(-radius * 0.42, -radius * (0.95 + cut * 0.2));
      ctx.lineTo(radius * 0.72, -radius * 0.72);
      ctx.lineTo(radius * 1.28, radius * 0.12);
      ctx.lineTo(radius * 0.42, radius * 0.88);
      ctx.lineTo(-radius * 0.78, radius * 0.72);
      ctx.closePath();
      ctx.fill();
      if (material.shape === "basalt" && sample.variant === 2) {
        ctx.globalAlpha = 0.22;
        ctx.strokeStyle = "#e06b4d";
        ctx.lineWidth = Math.max(0.5, tile * 0.009);
        ctx.stroke();
        ctx.globalAlpha = 0.38;
      }
    } else if (material.shape === "sand") {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.8, radius * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (material.shape === "mineral") {
      // Silicon ground is fractured mineral grit, not identical triangles.
      // Uneven shard silhouettes give the surface several distinct facets.
      ctx.beginPath();
      if (sample.variant === 0) {
        ctx.moveTo(-radius * 1.08, -radius * 0.18);
        ctx.lineTo(-radius * 0.42, -radius * 1.12);
        ctx.lineTo(radius * 0.22, -radius * 0.72);
        ctx.lineTo(radius * 1.14, radius * 0.34);
        ctx.lineTo(radius * 0.18, radius * 0.92);
        ctx.lineTo(-radius * 0.76, radius * 0.58);
      } else if (sample.variant === 1) {
        ctx.moveTo(-radius * 0.92, -radius * 0.48);
        ctx.lineTo(radius * 0.06, -radius * 0.94);
        ctx.lineTo(radius * 0.86, -radius * 0.22);
        ctx.lineTo(radius * 0.62, radius * 0.76);
        ctx.lineTo(-radius * 0.32, radius * 0.98);
        ctx.lineTo(-radius * 1.12, radius * 0.24);
      } else {
        ctx.moveTo(-radius * 0.72, -radius * 0.84);
        ctx.lineTo(radius * 0.54, -radius * 0.72);
        ctx.lineTo(radius * 1.02, radius * 0.12);
        ctx.lineTo(radius * 0.34, radius * 0.98);
        ctx.lineTo(-radius * 0.86, radius * 0.62);
      }
      ctx.closePath();
      ctx.fill();
      if (sample.variant === 2) {
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = "#d2f3f8";
        ctx.lineWidth = Math.max(0.45, tile * 0.007);
        ctx.beginPath();
        ctx.moveTo(-radius * 0.48, radius * 0.12);
        ctx.lineTo(radius * 0.62, -radius * 0.18);
        ctx.stroke();
        ctx.globalAlpha = 0.38;
      }
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.45, radius * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (sample.variant === 2) {
        ctx.strokeStyle = "#9aa58a";
        ctx.lineWidth = Math.max(0.45, tile * 0.008);
        ctx.beginPath();
        ctx.moveTo(-radius, 0);
        ctx.lineTo(radius * 1.3, -radius * 0.25);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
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
    drawGroundMaterial(ctx, region, biome.motif, tile, ox, oy, minTx, maxTx, minTy, maxTy);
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
