import { isTileUnlocked } from "../Core/simulation.js?v=continuous-terrain-hazards-v1";
import { getBiomeRegionAt } from "../Data/planets.js";
import { TERRAIN_FEATURES } from "../Data/terrain-features.js";

/*
 * Frontier decoration layer.
 *
 * Purely visual: nothing here touches state, collision, pathing or build masks.
 * Light comes from the top-left: lit faces/rims face up-left, shaded faces face
 * down-right and every prop casts a short shadow toward the bottom-right.
 * Props are placed deterministically (stable across reloads and in co-op) and
 * are kept away from deposits, ruins, fixed structures, buildings, the hub
 * start zone and lava surfaces, so interactive entities stay the sharpest
 * elements on screen.
 */

const CELL = 4;
const MIN_PROP_TILE = 9;
const MIN_DECAL_TILE = 7;

const PALETTES = {
  rustlands: { lit: "#c4936b", mid: "#8a5d42", dark: "#573826", glow: "#ffb26b", dust: "#d7a87c" },
  copper_dunes: { lit: "#e2b27a", mid: "#aa7646", dark: "#6a4527", glow: "#ffcf8a", dust: "#f0c48e" },
  silicon_highlands: { lit: "#a4dcec", mid: "#5b97b0", dark: "#2f5870", glow: "#7ff0ff", dust: "#c7f2fb" },
  carbon_basin: { lit: "#98b586", mid: "#5d7b61", dark: "#33473a", glow: "#9dffb5", dust: "#b9d3a6" },
  volcanic_rift: { lit: "#85585f", mid: "#51303a", dark: "#2a171c", glow: "#ff7a45", dust: "#a8655a" }
};

const PROP_WEIGHTS = {
  rustlands: { spire: 3, crater: 3, debris: 3, vent: 1, crystal: 0 },
  copper_dunes: { spire: 3, crater: 3, debris: 2, vent: 1, crystal: 1 },
  silicon_highlands: { spire: 2, crater: 2, debris: 2, vent: 0, crystal: 4 },
  carbon_basin: { spire: 1, crater: 2, debris: 1, vent: 3, crystal: 4 },
  volcanic_rift: { spire: 3, crater: 2, debris: 1, vent: 4, crystal: 1 }
};

const decorCache = new Map();
const blockCache = new WeakMap();

function hash(a, b, c) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function pickKind(weights, roll) {
  const entries = Object.entries(weights).filter(([, weight]) => weight > 0);
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let cursor = roll * total;
  for (const [kind, weight] of entries) {
    cursor -= weight;
    if (cursor <= 0) return kind;
  }
  return entries[entries.length - 1][0];
}

function buildDecor(planetId, mapSize) {
  const props = [];
  const decals = [];
  for (let cy = 0; cy * CELL < mapSize; cy++) {
    for (let cx = 0; cx * CELL < mapSize; cx++) {
      const jitterX = hash(cx, cy, 11);
      const jitterY = hash(cx, cy, 23);
      const x = Math.min(mapSize - 1, Math.floor(cx * CELL + jitterX * CELL));
      const y = Math.min(mapSize - 1, Math.floor(cy * CELL + jitterY * CELL));
      const region = getBiomeRegionAt(planetId, x, y);
      if (!region?.biome || !PALETTES[region.biome]) continue;
      const entry = {
        x, y,
        ox: 0.28 + hash(cx, cy, 31) * 0.44,
        oy: 0.3 + hash(cx, cy, 37) * 0.4,
        biome: region.biome,
        variant: Math.floor(hash(cx, cy, 41) * 4),
        scale: 0.8 + hash(cx, cy, 47) * 0.5,
        seed: hash(cx, cy, 53)
      };
      if (hash(cx, cy, 5) < 0.46) {
        props.push({ ...entry, kind: pickKind(PROP_WEIGHTS[region.biome], hash(cx, cy, 7)) });
      }
      // Flat ground decals live in the neighbouring tile so they never stack under a prop.
      const dx = Math.min(mapSize - 1, x + 1 + Math.floor(hash(cx, cy, 61) * 2));
      const dy = Math.min(mapSize - 1, y + 1);
      if (hash(cx, cy, 67) < 0.7) {
        const roll = hash(cx, cy, 71);
        decals.push({
          ...entry,
          x: dx, y: dy,
          kind: roll < 0.4 ? "crack" : roll < 0.75 ? "patch" : "pebbles",
          seed: hash(cx, cy, 73)
        });
      }
    }
  }
  props.sort((a, b) => (a.y + a.oy) - (b.y + b.oy));
  return { props, decals };
}

function getDecor(planetId, mapSize) {
  const key = `${planetId}:${mapSize}`;
  let decor = decorCache.get(key);
  if (!decor) {
    decor = buildDecor(planetId, mapSize);
    decorCache.set(key, decor);
  }
  return decor;
}

function markArea(blocked, x, y, w, h, margin) {
  for (let ty = Math.floor(y) - margin; ty <= Math.floor(y) + Math.max(1, Math.ceil(h)) - 1 + margin; ty++) {
    for (let tx = Math.floor(x) - margin; tx <= Math.floor(x) + Math.max(1, Math.ceil(w)) - 1 + margin; tx++) {
      blocked.add(ty * 1000 + tx);
    }
  }
}

function getBlockedTiles(state) {
  const buildings = Array.isArray(state.placedBuildings) ? state.placedBuildings : [];
  let signature = buildings.length * 7919 + (state.deposits?.length || 0) + (state.ruins?.length || 0);
  for (const b of buildings) signature += (Number(b.x) || 0) * 31 + (Number(b.y) || 0) * 17 + (Number(b.w) || 1);
  const cached = blockCache.get(state);
  if (cached && cached.signature === signature) return cached.blocked;

  const blocked = new Set();
  for (const dep of state.deposits || []) markArea(blocked, dep.x, dep.y, 1, 1, 3);
  for (const ruin of state.ruins || []) markArea(blocked, ruin.x, ruin.y, ruin.w || 1, ruin.h || 1, 3);
  for (const b of buildings) markArea(blocked, b.x, b.y, b.w || 3, b.h || 3, 2);
  for (const value of Object.values(state)) {
    if (value && typeof value === "object" && !Array.isArray(value) &&
        Number.isFinite(value.x) && Number.isFinite(value.y) && Number.isFinite(value.w) && Number.isFinite(value.h)) {
      markArea(blocked, value.x, value.y, value.w, value.h, 3);
    }
  }
  if (state.hub && Number.isFinite(state.hub.x)) {
    // Landing / start zone stays completely open.
    markArea(blocked, state.hub.x - 6, state.hub.y - 4, 16, 14, 0);
  }
  for (const feature of TERRAIN_FEATURES) {
    const xs = feature.points.map((p) => p[0]);
    const ys = feature.points.map((p) => p[1]);
    markArea(blocked, Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1, 2);
  }
  blockCache.set(state, { signature, blocked });
  return blocked;
}

/* ---------------------------------- props --------------------------------- */

function castShadow(ctx, px, py, s, width, height) {
  ctx.fillStyle = "rgba(6, 8, 14, 0.3)";
  ctx.beginPath();
  ctx.moveTo(px - width * 0.5, py);
  ctx.lineTo(px + width * 0.5, py);
  ctx.lineTo(px + width * 0.5 + height * 0.55, py + height * 0.22);
  ctx.lineTo(px - width * 0.1 + height * 0.55, py + height * 0.24);
  ctx.closePath();
  ctx.fill();
}

function drawPrism(ctx, px, py, w, h, topScale, pal) {
  const tw = w * topScale;
  const th = h;
  // Left (lit) face, right (shaded) face, lit top cap.
  ctx.fillStyle = pal.mid;
  ctx.beginPath();
  ctx.moveTo(px - w * 0.5, py);
  ctx.lineTo(px - tw * 0.5, py - th);
  ctx.lineTo(px, py - th + tw * 0.18);
  ctx.lineTo(px, py + w * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.dark;
  ctx.beginPath();
  ctx.moveTo(px + w * 0.5, py);
  ctx.lineTo(px + tw * 0.5, py - th);
  ctx.lineTo(px, py - th + tw * 0.18);
  ctx.lineTo(px, py + w * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.lit;
  ctx.beginPath();
  ctx.moveTo(px - tw * 0.5, py - th);
  ctx.lineTo(px, py - th - tw * 0.18);
  ctx.lineTo(px + tw * 0.5, py - th);
  ctx.lineTo(px, py - th + tw * 0.18);
  ctx.closePath();
  ctx.fill();
}

function drawSpire(ctx, px, py, s, prop, pal) {
  const w = s * 0.46 * prop.scale;
  const h = s * (0.8 + prop.variant * 0.18) * prop.scale;
  castShadow(ctx, px, py, s, w, h);
  drawPrism(ctx, px, py, w, h, 0.5, pal);
  if (prop.variant % 2 === 0) {
    drawPrism(ctx, px + w * 0.62, py + s * 0.07, w * 0.55, h * 0.55, 0.45, pal);
  }
  ctx.strokeStyle = "rgba(255, 244, 224, 0.4)";
  ctx.lineWidth = Math.max(0.8, s * 0.02);
  ctx.beginPath();
  ctx.moveTo(px - w * 0.5, py);
  ctx.lineTo(px - w * 0.25, py - h);
  ctx.stroke();
}

function drawCrater(ctx, px, py, s, prop, pal) {
  const rx = s * 0.5 * prop.scale;
  const ry = rx * 0.52;
  ctx.fillStyle = "rgba(8, 10, 16, 0.34)";
  ctx.beginPath();
  ctx.ellipse(px + s * 0.03, py + s * 0.03, rx * 1.04, ry * 1.04, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.dark;
  ctx.beginPath();
  ctx.ellipse(px, py, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  // Lit upper-left rim, shaded lower-right rim.
  ctx.lineWidth = Math.max(1.2, s * 0.05);
  ctx.strokeStyle = pal.lit;
  ctx.beginPath();
  ctx.ellipse(px, py, rx, ry, 0, Math.PI * 0.95, Math.PI * 1.7);
  ctx.stroke();
  ctx.strokeStyle = pal.mid;
  ctx.beginPath();
  ctx.ellipse(px, py, rx, ry, 0, -Math.PI * 0.3, Math.PI * 0.8);
  ctx.stroke();
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.beginPath();
  ctx.ellipse(px + rx * 0.12, py + ry * 0.2, rx * 0.5, ry * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawVent(ctx, px, py, s, prop, pal, time) {
  const w = s * 0.4 * prop.scale;
  const h = s * 0.3 * prop.scale;
  castShadow(ctx, px, py, s, w, h);
  drawPrism(ctx, px, py, w, h, 0.5, pal);
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.2 + prop.seed * 12);
  ctx.fillStyle = pal.glow;
  ctx.globalAlpha = 0.55 + pulse * 0.35;
  ctx.beginPath();
  ctx.ellipse(px, py - h, w * 0.2, w * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  // Three rising steam puffs, drifting down-wind (to the right).
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.35 + prop.seed + i / 3) % 1;
    ctx.globalAlpha = (1 - t) * 0.32;
    ctx.fillStyle = prop.biome === "volcanic_rift" ? "#ffb08a" : "#e8f1f5";
    ctx.beginPath();
    ctx.arc(px + t * s * 0.22 + Math.sin(t * 6 + i) * s * 0.03, py - h - t * s * 0.9, s * (0.05 + t * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCrystalCluster(ctx, px, py, s, prop, pal, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.6 + prop.seed * 9);
  ctx.fillStyle = pal.glow;
  ctx.globalAlpha = 0.1 + pulse * 0.1;
  ctx.beginPath();
  ctx.ellipse(px, py, s * 0.5, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  castShadow(ctx, px, py, s, s * 0.4, s * 0.5);
  const shards = [
    [-0.18, 0.02, 0.14, 0.52],
    [0.0, 0.05, 0.17, 0.78],
    [0.18, 0.03, 0.12, 0.42]
  ];
  for (const [dx, dy, hw, hh] of shards) {
    const bx = px + dx * s * prop.scale;
    const by = py + dy * s;
    const hgt = hh * s * prop.scale;
    const half = hw * s * prop.scale;
    ctx.fillStyle = pal.mid;
    ctx.beginPath();
    ctx.moveTo(bx - half, by);
    ctx.lineTo(bx, by - hgt);
    ctx.lineTo(bx, by + half * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.moveTo(bx + half, by);
    ctx.lineTo(bx, by - hgt);
    ctx.lineTo(bx, by + half * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.glow;
    ctx.globalAlpha = 0.45 + pulse * 0.4;
    ctx.beginPath();
    ctx.moveTo(bx - half * 0.45, by - hgt * 0.35);
    ctx.lineTo(bx, by - hgt);
    ctx.lineTo(bx, by - hgt * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawDebris(ctx, px, py, s, prop, pal) {
  castShadow(ctx, px, py, s, s * 0.5, s * 0.22);
  // Fallen hull plate (lit top, dark edge).
  const w = s * 0.5 * prop.scale;
  const h = s * 0.16 * prop.scale;
  ctx.fillStyle = "#3a4552";
  ctx.beginPath();
  ctx.moveTo(px - w * 0.5, py);
  ctx.lineTo(px + w * 0.5, py - h * 0.4);
  ctx.lineTo(px + w * 0.5, py - h * 0.4 + h * 0.55);
  ctx.lineTo(px - w * 0.5, py + h * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#7d8b99";
  ctx.beginPath();
  ctx.moveTo(px - w * 0.5, py);
  ctx.lineTo(px + w * 0.5, py - h * 0.4);
  ctx.lineTo(px + w * 0.3, py - h * 0.9);
  ctx.lineTo(px - w * 0.7, py - h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.glow;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1, s * 0.02);
  ctx.beginPath();
  ctx.moveTo(px - w * 0.3, py - h * 0.4);
  ctx.lineTo(px + w * 0.1, py - h * 0.55);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Bent support strut.
  ctx.strokeStyle = "#566270";
  ctx.lineWidth = Math.max(1.2, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(px + w * 0.3, py - h * 0.5);
  ctx.lineTo(px + w * 0.38, py - s * 0.42);
  ctx.lineTo(px + w * 0.52, py - s * 0.5);
  ctx.stroke();
}

/* --------------------------------- decals --------------------------------- */

function drawDecal(ctx, px, py, s, decal, pal) {
  ctx.save();
  if (decal.kind === "crack") {
    ctx.strokeStyle = "rgba(10, 12, 18, 0.5)";
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const a = decal.seed * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(px - Math.cos(a) * s * 0.32, py - Math.sin(a) * s * 0.18);
    ctx.lineTo(px - Math.cos(a) * s * 0.06 + s * 0.04, py + s * 0.05);
    ctx.lineTo(px + Math.cos(a) * s * 0.18, py + Math.sin(a) * s * 0.1 - s * 0.04);
    ctx.lineTo(px + Math.cos(a) * s * 0.34, py + Math.sin(a) * s * 0.2);
    ctx.moveTo(px - s * 0.06, py + s * 0.05);
    ctx.lineTo(px + s * 0.03, py + s * 0.2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 240, 220, 0.12)";
    ctx.translate(-s * 0.02, -s * 0.02);
    ctx.stroke();
  } else if (decal.kind === "patch") {
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = pal.dust;
    ctx.beginPath();
    ctx.ellipse(px, py, s * 0.4 * decal.scale, s * 0.2 * decal.scale, decal.seed * 0.6 - 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.ellipse(px - s * 0.06, py - s * 0.03, s * 0.16, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 4; i++) {
      const ang = decal.seed * 6 + i * 1.7;
      const rx = px + Math.cos(ang) * s * 0.22;
      const ry = py + Math.sin(ang) * s * 0.12;
      const r = s * (0.025 + ((i + decal.variant) % 3) * 0.012);
      ctx.fillStyle = "rgba(8, 10, 16, 0.32)";
      ctx.beginPath();
      ctx.ellipse(rx + r * 0.5, ry + r * 0.4, r * 1.1, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.lit;
      ctx.beginPath();
      ctx.ellipse(rx, ry, r, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/* ------------------------------ landing pad ------------------------------- */

export function drawLandingPad(ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime = 0) {
  const hub = state?.hub;
  if (!hub || !Number.isFinite(hub.x) || !Number.isFinite(hub.y) || tile < 10) return;
  // Flat painted pad south-west of the hub; ground markings only, never an obstacle.
  const padX = hub.x - 4;
  const padY = hub.y + 4;
  const size = 5;
  if (padX + size < minTx || padX > maxTx + 1 || padY + size < minTy || padY > maxTy + 1) return;
  const x = ox + padX * tile;
  const y = oy + padY * tile;
  const full = size * tile;
  const cx = x + full / 2;
  const cy = y + full / 2;
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = "#1c2430";
  ctx.beginPath();
  ctx.roundRect(x, y, full, full, tile * 0.28);
  ctx.fill();
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = Math.max(1.5, tile * 0.07);
  ctx.strokeStyle = "#f0b64a";
  ctx.setLineDash([tile * 0.32, tile * 0.22]);
  ctx.beginPath();
  ctx.roundRect(x + tile * 0.18, y + tile * 0.18, full - tile * 0.36, full - tile * 0.36, tile * 0.2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = "#d6e4f2";
  ctx.lineWidth = Math.max(1.5, tile * 0.08);
  ctx.beginPath();
  ctx.arc(cx, cy, full * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  // Landing "H" mark.
  const hw = full * 0.13;
  const hh = full * 0.17;
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy - hh);
  ctx.lineTo(cx - hw, cy + hh);
  ctx.moveTo(cx + hw, cy - hh);
  ctx.lineTo(cx + hw, cy + hh);
  ctx.moveTo(cx - hw, cy);
  ctx.lineTo(cx + hw, cy);
  ctx.stroke();
  // Pulsing corner beacons.
  const pulse = 0.5 + 0.5 * Math.sin(animationTime * 2.4);
  ctx.globalAlpha = 0.45 + pulse * 0.5;
  ctx.fillStyle = "#ff9e4a";
  for (const [bx, by] of [[x + tile * 0.4, y + tile * 0.4], [x + full - tile * 0.4, y + tile * 0.4], [x + tile * 0.4, y + full - tile * 0.4], [x + full - tile * 0.4, y + full - tile * 0.4]]) {
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(1.6, tile * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------- public API ------------------------------- */

export function getFrontierDecorTiles(state) {
  const mapSize = state?.mapSize || 80;
  const blocked = getBlockedTiles(state || {});
  return getDecor(state?.planetId, mapSize).props.filter((prop) => !blocked.has(prop.y * 1000 + prop.x));
}

export function drawFrontierGround({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime = 0 }) {
  if (!state || !state.planetId) return;
  drawLandingPad(ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime);
  if (tile < MIN_DECAL_TILE) return;
  const blocked = getBlockedTiles(state);
  const { decals } = getDecor(state.planetId, state.mapSize || 80);
  for (const decal of decals) {
    if (decal.x < minTx - 1 || decal.x > maxTx + 1 || decal.y < minTy - 1 || decal.y > maxTy + 1) continue;
    if (blocked.has(decal.y * 1000 + decal.x) || !isTileUnlocked(state, decal.x, decal.y)) continue;
    drawDecal(ctx, ox + (decal.x + decal.ox) * tile, oy + (decal.y + decal.oy) * tile, tile, decal, PALETTES[decal.biome]);
  }
}

export function drawFrontierProps({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime = 0 }) {
  if (!state || !state.planetId || tile < MIN_PROP_TILE) return;
  const blocked = getBlockedTiles(state);
  const { props } = getDecor(state.planetId, state.mapSize || 80);
  // Props are pre-sorted by ground Y, so list order already draws back-to-front.
  for (const prop of props) {
    if (prop.y < minTy - 2 || prop.y > maxTy + 2 || prop.x < minTx - 2 || prop.x > maxTx + 2) continue;
    if (blocked.has(prop.y * 1000 + prop.x) || !isTileUnlocked(state, prop.x, prop.y)) continue;
    const pal = PALETTES[prop.biome];
    const px = ox + (prop.x + prop.ox) * tile;
    const py = oy + (prop.y + prop.oy) * tile;
    ctx.save();
    ctx.lineJoin = "round";
    if (prop.kind === "spire") drawSpire(ctx, px, py, tile, prop, pal);
    else if (prop.kind === "crater") drawCrater(ctx, px, py, tile, prop, pal);
    else if (prop.kind === "vent") drawVent(ctx, px, py, tile, prop, pal, animationTime);
    else if (prop.kind === "crystal") drawCrystalCluster(ctx, px, py, tile, prop, pal, animationTime);
    else drawDebris(ctx, px, py, tile, prop, pal);
    ctx.restore();
  }
}
