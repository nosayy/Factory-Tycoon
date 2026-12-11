import { PLANETS, getBiomeFieldRegionAt } from "../Data/planets.js";

function hash(x, y, seed = 0) {
  let value = (Math.imul(Math.floor(x * 100) + 1, 374761393) ^
    Math.imul(Math.floor(y * 100) + 1, 668265263) ^
    Math.imul(seed + 1, 1442695041)) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return (value ^ (value >>> 16)) >>> 0;
}

function noise(x, y, seed = 0) {
  return hash(x, y, seed) / 4294967295;
}

function getOccupiedPoints(state) {
  const points = [];
  for (const item of [...(state?.deposits || []), ...(state?.ruins || []), ...(state?.placedBuildings || [])]) {
    if (Number.isFinite(Number(item?.x)) && Number.isFinite(Number(item?.y))) {
      points.push({ x: Number(item.x) + 0.5, y: Number(item.y) + 0.5, radius: item?.type ? 2.2 : 2.8 });
    }
  }
  for (const item of [state?.hub, state?.furnaceSite, state?.expeditionPad, state?.marketPost, state?.launchPad]) {
    if (Number.isFinite(Number(item?.x)) && Number.isFinite(Number(item?.y))) {
      points.push({ x: Number(item.x) + 0.5, y: Number(item.y) + 0.5, radius: 3.2 });
    }
  }
  return points;
}

export function getWorldDetailInstances(state, spacing = 6.4) {
  const planet = PLANETS[state?.planetId || "aethel-4"];
  if (!planet || !Number.isFinite(Number(spacing)) || spacing < 4) return [];
  const occupied = getOccupiedPoints(state);
  const step = Number(spacing);
  const instances = [];
  const size = Number(planet.mapSize) || 80;

  for (let gy = 0; gy < Math.ceil(size / step); gy++) {
    for (let gx = 0; gx < Math.ceil(size / step); gx++) {
      const seed = gy * 131 + gx * 197 + 41;
      if (noise(gx, gy, seed) < 0.43) continue;
      const x = Math.min(size - 0.6, Math.max(0.6, gx * step + step * (0.28 + noise(gx, gy, seed + 1) * 0.44)));
      const y = Math.min(size - 0.6, Math.max(0.6, gy * step + step * (0.28 + noise(gx, gy, seed + 2) * 0.44)));
      const field = getBiomeFieldRegionAt(planet.id, x, y);
      if (!field) continue;
      if (occupied.some((point) => Math.hypot(point.x - x, point.y - y) < point.radius)) continue;
      instances.push({
        id: `${field.biome}-${gx}-${gy}`,
        biome: field.biome,
        motif: planet.biomes?.[field.biome]?.motif || "strata",
        x, y,
        scale: 0.72 + noise(gx, gy, seed + 3) * 0.62,
        variant: Math.floor(noise(gx, gy, seed + 4) * 3)
      });
    }
  }
  return instances;
}

function drawRockCluster(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = palette.shadow;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.2, size * 0.72, size * 0.26, -0.08, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const offset = (i - 1) * size * 0.34;
    const height = size * (0.42 + ((variant + i) % 3) * 0.13);
    ctx.fillStyle = i === 1 ? palette.mid : palette.base;
    ctx.beginPath();
    ctx.moveTo(x + offset - size * 0.25, y + size * 0.12);
    ctx.lineTo(x + offset - size * 0.1, y - height * 0.45);
    ctx.lineTo(x + offset + size * 0.08, y - height);
    ctx.lineTo(x + offset + size * 0.28, y - height * 0.28);
    ctx.lineTo(x + offset + size * 0.3, y + size * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = Math.max(0.7, size * 0.025);
    ctx.stroke();
  }
}

function drawDuneFormation(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = palette.shadow;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.12, size * 0.9, size * 0.34, -0.12, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const offset = (i - 1) * size * 0.17;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.92, y + offset);
    ctx.bezierCurveTo(x - size * 0.3, y - size * (0.5 + variant * 0.05) + offset,
      x + size * 0.35, y - size * (0.36 + i * 0.05) + offset,
      x + size * 0.92, y + offset * 0.4);
    ctx.strokeStyle = i === 1 ? palette.edge : palette.mid;
    ctx.globalAlpha = i === 1 ? 0.72 : 0.42;
    ctx.lineWidth = Math.max(1, size * (i === 1 ? 0.12 : 0.075));
    ctx.stroke();
  }
}

function drawCrystalCluster(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = palette.shadow;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.18, size * 0.72, size * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const offset = (i - 1) * size * 0.34;
    const height = size * (0.56 + ((variant + i) % 3) * 0.2);
    ctx.beginPath();
    ctx.moveTo(x + offset - size * 0.18, y + size * 0.12);
    ctx.lineTo(x + offset - size * 0.11, y - height * 0.68);
    ctx.lineTo(x + offset, y - height);
    ctx.lineTo(x + offset + size * 0.16, y - height * 0.56);
    ctx.lineTo(x + offset + size * 0.2, y + size * 0.12);
    ctx.closePath();
    ctx.fillStyle = i === 1 ? palette.edge : palette.mid;
    ctx.fill();
    ctx.strokeStyle = palette.highlight;
    ctx.lineWidth = Math.max(0.8, size * 0.025);
    ctx.stroke();
  }
}

function drawMirePatch(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = palette.shadow;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.1, size * 0.9, size * 0.28, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = Math.max(0.8, size * 0.035);
  for (let i = 0; i < 5; i++) {
    const stemX = x + (i - 2) * size * 0.26;
    const height = size * (0.35 + ((i + variant) % 3) * 0.16);
    ctx.beginPath();
    ctx.moveTo(stemX, y + size * 0.12);
    ctx.quadraticCurveTo(stemX - size * 0.12, y - height * 0.45, stemX + size * 0.05, y - height);
    ctx.stroke();
  }
}

function drawLavaCrust(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = palette.shadow;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.12, size * 0.82, size * 0.3, -0.1, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const offset = (i - 1) * size * 0.42;
    ctx.beginPath();
    ctx.moveTo(x + offset - size * 0.25, y + size * 0.1);
    ctx.lineTo(x + offset - size * 0.16, y - size * 0.34);
    ctx.lineTo(x + offset + size * 0.02, y - size * (0.5 + ((i + variant) % 2) * 0.18));
    ctx.lineTo(x + offset + size * 0.28, y - size * 0.12);
    ctx.lineTo(x + offset + size * 0.2, y + size * 0.12);
    ctx.closePath();
    ctx.fillStyle = palette.base;
    ctx.fill();
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = Math.max(0.8, size * 0.025);
    ctx.stroke();
  }
}

const PALETTES = {
  strata: { base: "#684936", mid: "#987052", edge: "#c18a61", highlight: "#e0b48a", shadow: "rgba(20,12,9,.2)" },
  dune: { base: "#a66a3e", mid: "#d99b5d", edge: "#f0c18a", highlight: "#ffe0ad", shadow: "rgba(48,26,12,.18)" },
  crystal: { base: "#286078", mid: "#4c9bb2", edge: "#9ce5f5", highlight: "#d7f8ff", shadow: "rgba(4,22,32,.24)" },
  mire: { base: "#294b3b", mid: "#537b58", edge: "#a4c18c", highlight: "#d4e8bd", shadow: "rgba(5,20,13,.24)" },
  lava: { base: "#402c31", mid: "#7c4140", edge: "#e06b4d", highlight: "#ffb08a", shadow: "rgba(24,7,10,.28)" }
};

export function drawWorldSpaceBiomeDetails({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy }) {
  if (!ctx || !Number.isFinite(Number(tile)) || tile < 18) return;
  const details = getWorldDetailInstances(state);
  for (const detail of details) {
    if (detail.x < minTx - 2 || detail.x > maxTx + 2 || detail.y < minTy - 2 || detail.y > maxTy + 2) continue;
    const palette = PALETTES[detail.motif] || PALETTES.strata;
    const x = ox + detail.x * tile;
    const y = oy + detail.y * tile;
    const size = tile * detail.scale;
    ctx.save();
    ctx.globalAlpha = 0.24;
    if (detail.motif === "dune") drawDuneFormation(ctx, x, y, size, detail.variant, palette);
    else if (detail.motif === "crystal") drawCrystalCluster(ctx, x, y, size, detail.variant, palette);
    else if (detail.motif === "mire") drawMirePatch(ctx, x, y, size, detail.variant, palette);
    else if (detail.motif === "lava") drawLavaCrust(ctx, x, y, size, detail.variant, palette);
    else drawRockCluster(ctx, x, y, size, detail.variant, palette);
    ctx.restore();
  }
}
