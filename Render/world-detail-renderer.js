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
      if (noise(gx, gy, seed) < 0.29) continue;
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
        scale: 1.05 + noise(gx, gy, seed + 3) * 0.72,
        variant: Math.floor(noise(gx, gy, seed + 4) * 3)
      });
    }
  }
  return instances;
}

function drawRockCluster(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = "rgba(4, 8, 12, 0.34)";
  ctx.beginPath();
  ctx.ellipse(x + size * 0.04, y + size * 0.14, size * 0.56, size * 0.24, -0.06, 0, Math.PI * 2);
  ctx.fill();
  const stones = [
    { ox: -0.22, oy: 0.04, rx: 0.26, ry: 0.16, h: 0.24 + (variant % 2) * 0.06 },
    { ox: 0.18, oy: 0.06, rx: 0.22, ry: 0.14, h: 0.18 + ((variant + 1) % 2) * 0.05 },
    { ox: 0.0, oy: -0.04, rx: 0.3, ry: 0.18, h: 0.32 + (variant % 3) * 0.05 }
  ];
  for (const st of stones) {
    const sx = x + st.ox * size;
    const sy = y + st.oy * size;
    const w = st.rx * size;
    const d = st.ry * size;
    const h = st.h * size;
    // Lower shaded flank
    ctx.fillStyle = palette.base;
    ctx.beginPath();
    ctx.moveTo(sx - w, sy);
    ctx.lineTo(sx - w * 0.55, sy - h * 0.72);
    ctx.lineTo(sx + w * 0.65, sy - h * 0.62);
    ctx.lineTo(sx + w, sy + d * 0.45);
    ctx.lineTo(sx, sy + d);
    ctx.closePath();
    ctx.fill();
    // Sunlit upper-left 2.5D top facet
    ctx.fillStyle = palette.mid;
    ctx.beginPath();
    ctx.moveTo(sx - w * 0.88, sy - h * 0.2);
    ctx.lineTo(sx - w * 0.45, sy - h * 0.88);
    ctx.lineTo(sx + w * 0.52, sy - h * 0.76);
    ctx.lineTo(sx + w * 0.15, sy - h * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(12, 16, 22, 0.45)";
    ctx.lineWidth = Math.max(0.8, size * 0.022);
    ctx.stroke();
  }
}

function drawDuneFormation(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = "rgba(28, 16, 8, 0.24)";
  ctx.beginPath();
  ctx.ellipse(x + size * 0.05, y + size * 0.1, size * 0.78, size * 0.26, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.base;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.72, size * 0.23, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.mid;
  ctx.lineWidth = Math.max(1.2, size * 0.055);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - size * 0.66, y + size * 0.04);
  ctx.quadraticCurveTo(x - size * 0.1, y - size * (0.16 + variant * 0.03), x + size * 0.66, y - size * 0.02);
  ctx.stroke();
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = Math.max(0.8, size * 0.025);
  ctx.stroke();
}

function drawCrystalCluster(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = "rgba(3, 14, 22, 0.38)";
  ctx.beginPath();
  ctx.ellipse(x + size * 0.03, y + size * 0.14, size * 0.48, size * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Embedded basalt collar around crystal base
  ctx.fillStyle = "#1f3748";
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.05, size * 0.38, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  const shards = [
    { ox: -0.18, oy: 0.04, w: 0.14, h: 0.34, tilt: -0.16 },
    { ox: 0.19, oy: 0.06, w: 0.13, h: 0.28, tilt: 0.18 },
    { ox: 0.0, oy: 0.01, w: 0.18, h: 0.46 + (variant % 2) * 0.08, tilt: 0.04 }
  ];
  for (const s of shards) {
    const sx = x + s.ox * size;
    const sy = y + s.oy * size;
    const tipX = sx + s.tilt * size;
    const tipY = sy - s.h * size;
    // Shaded right facet
    ctx.fillStyle = palette.base;
    ctx.beginPath();
    ctx.moveTo(sx, sy + s.w * size * 0.45);
    ctx.lineTo(sx + s.w * size, sy);
    ctx.lineTo(tipX, tipY);
    ctx.closePath();
    ctx.fill();
    // Lit left facet
    ctx.fillStyle = palette.mid;
    ctx.beginPath();
    ctx.moveTo(sx - s.w * size, sy);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(sx, sy + s.w * size * 0.45);
    ctx.closePath();
    ctx.fill();
    // Top specular ridge
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = Math.max(0.8, size * 0.02);
    ctx.beginPath();
    ctx.moveTo(sx, sy + s.w * size * 0.38);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }
}

function drawMirePatch(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = "rgba(4, 16, 11, 0.36)";
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.06, size * 0.58, size * 0.22, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.base;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.02, size * 0.48, size * 0.18, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.mid;
  ctx.lineWidth = Math.max(1, size * 0.032);
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const stemX = x + (i - 1.5) * size * 0.2;
    const height = size * (0.24 + ((i + variant) % 3) * 0.08);
    ctx.beginPath();
    ctx.moveTo(stemX, y + size * 0.06);
    ctx.quadraticCurveTo(stemX - size * 0.08, y - height * 0.45, stemX + size * 0.05, y - height);
    ctx.stroke();
  }
}

function drawLavaCrust(ctx, x, y, size, variant, palette) {
  ctx.fillStyle = "rgba(12, 4, 6, 0.42)";
  ctx.beginPath();
  ctx.ellipse(x + size * 0.03, y + size * 0.12, size * 0.56, size * 0.22, -0.08, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 2; i++) {
    const ox = (i - 0.5) * size * 0.34;
    const h = size * (0.3 + ((i + variant) % 2) * 0.09);
    ctx.fillStyle = palette.base;
    ctx.beginPath();
    ctx.moveTo(x + ox - size * 0.24, y + size * 0.08);
    ctx.lineTo(x + ox - size * 0.12, y - h);
    ctx.lineTo(x + ox + size * 0.18, y - h * 0.68);
    ctx.lineTo(x + ox + size * 0.26, y + size * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = palette.mid;
    ctx.beginPath();
    ctx.moveTo(x + ox - size * 0.22, y + size * 0.02);
    ctx.lineTo(x + ox - size * 0.12, y - h);
    ctx.lineTo(x + ox + size * 0.12, y - h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = Math.max(0.8, size * 0.022);
    ctx.stroke();
  }
}

const PALETTES = {
  strata: { base: "#4d3629", mid: "#79563f", edge: "#a97754", highlight: "#d4a67d", shadow: "rgba(20,12,9,.3)" },
  dune: { base: "#875330", mid: "#ba7944", edge: "#dda063", highlight: "#f4c88c", shadow: "rgba(48,26,12,.24)" },
  crystal: { base: "#214f64", mid: "#4ca0b8", edge: "#9ee8f7", highlight: "#d7f8ff", shadow: "rgba(4,22,32,.3)" },
  mire: { base: "#254536", mid: "#4e7655", edge: "#98ba85", highlight: "#d4e8bd", shadow: "rgba(5,20,13,.3)" },
  lava: { base: "#2f2025", mid: "#5c3335", edge: "#d46548", highlight: "#ffa984", shadow: "rgba(24,7,10,.34)" }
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
    ctx.globalAlpha = 0.88;
    if (detail.motif === "dune") drawDuneFormation(ctx, x, y, size, detail.variant, palette);
    else if (detail.motif === "crystal") drawCrystalCluster(ctx, x, y, size, detail.variant, palette);
    else if (detail.motif === "mire") drawMirePatch(ctx, x, y, size, detail.variant, palette);
    else if (detail.motif === "lava") drawLavaCrust(ctx, x, y, size, detail.variant, palette);
    else drawRockCluster(ctx, x, y, size, detail.variant, palette);
    ctx.restore();
  }
}
