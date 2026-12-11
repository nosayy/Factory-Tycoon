import { isTileUnlocked, isTileExplored } from "../Core/simulation.js";
import { getBiomeRegionAt } from "../Data/planets.js";
import { getBiomeZoneSignalProfile } from "../Data/biome-discovery.js";
import { getFogBoundaryProfile } from "./biome-profiles.js";

/** Draws fog-of-war, biome frontier edges and sector/discovery beacons. */
export function drawFogAndDiscovery(ctx, state, tile, animationTime, minTx, maxTx, minTy, maxTy) {
// Fog of War is a final world-space occlusion layer: it conceals buildings,
// deposits, workers and avatars in every unexplored or progression-locked tile, not just terrain.
ctx.save();
ctx.fillStyle = "rgba(5, 11, 20, 0.985)";
ctx.shadowColor = "transparent";
ctx.shadowBlur = 0;
for (let ty = minTy; ty <= maxTy; ty++) {
  for (let tx = minTx; tx <= maxTx; tx++) {
    if (!isTileUnlocked(state, tx, ty) || !isTileExplored(state, tx, ty)) {
      ctx.fillRect(tx * tile, ty * tile, tile, tile);
    }
  }
}

// Boundary segments inherit the biome of the last explored ground.
// This gives each frontier a recognizable signal while the opaque fog still
// fully conceals every unexplored tile and every object behind it.
const boundarySegments = new Map();
const addBoundarySegment = (biomeId, x1, y1, x2, y2) => {
  if (!boundarySegments.has(biomeId)) boundarySegments.set(biomeId, []);
  boundarySegments.get(biomeId).push([x1, y1, x2, y2]);
};
const biomeAtExploredTile = (tx, ty) => {
  const centerX = tx + 0.5;
  const centerY = ty + 0.5;
  const region = getBiomeRegionAt(state.planetId, centerX, centerY);
  return region?.biome || "rustlands";
};
for (let ty = minTy; ty <= maxTy; ty++) {
  for (let tx = minTx; tx <= maxTx; tx++) {
    if (isTileUnlocked(state, tx, ty) && isTileExplored(state, tx, ty)) continue;
    const left = tx * tile;
    const top = ty * tile;
    const neighbors = [
      [tx - 1, ty, left, top, left, top + tile],
      [tx + 1, ty, left + tile, top, left + tile, top + tile],
      [tx, ty - 1, left, top, left + tile, top],
      [tx, ty + 1, left, top + tile, left + tile, top + tile]
    ];
    for (const [nx, ny, x1, y1, x2, y2] of neighbors) {
      if (isTileUnlocked(state, nx, ny) && isTileExplored(state, nx, ny)) {
        addBoundarySegment(biomeAtExploredTile(nx, ny), x1, y1, x2, y2);
      }
    }
  }
}
ctx.lineCap = "round";
ctx.lineJoin = "round";
for (const [biomeId, segments] of boundarySegments) {
  const profile = getFogBoundaryProfile(biomeId);
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of segments) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(5, 12, 23, 0.48)";
  ctx.lineWidth = Math.max(7, tile * 0.62);
  ctx.stroke();
  ctx.shadowColor = profile.glow;
  ctx.shadowBlur = Math.max(5, tile * 0.34);
  ctx.strokeStyle = profile.glow;
  ctx.lineWidth = Math.max(4, tile * 0.3);
  ctx.stroke();
  ctx.shadowBlur = Math.max(2, tile * 0.12);
  ctx.strokeStyle = profile.edge;
  ctx.lineWidth = Math.max(1.5, tile * 0.075);
  ctx.stroke();
}
ctx.restore();

// Signál sektora zostáva viditeľný nad hmlou, ale samotný bióm,
// ložiská a stavby ostávajú skryté až do skutočného odomknutia.
for (const zone of state.zones || []) {
  if (zone.unlocked || zone.padX == null || zone.padY == null) continue;
  const px = zone.padX * tile;
  const py = zone.padY * tile;
  if (px < minTx * tile - tile || px > (maxTx + 1) * tile || py < minTy * tile - tile || py > (maxTy + 1) * tile) continue;
  const signal = getBiomeZoneSignalProfile(state, zone.id);
  const pulse = 0.5 + 0.5 * Math.sin(animationTime * (signal ? 1.65 + signal.strength * 1.6 : 2.4) + zone.padX * 0.4 + zone.padY * 0.3);
  const beaconSize = tile * 0.34;
  const color = signal?.color || "#facc15";
  const cx = px + tile * 0.5;
  const cy = py + tile * 0.5;
  ctx.save();
  // Rozširujúce sa vlny dávajú pocit vzdialeného vysielača.
  if (signal) {
    for (let ring = 0; ring < 2; ring++) {
      const phase = (animationTime * (0.22 + signal.strength * 0.1) + ring * 0.5) % 1;
      ctx.globalAlpha = (1 - phase) * (0.12 + signal.strength * 0.13);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, tile * 0.025);
      ctx.beginPath();
      ctx.arc(cx, cy, tile * (0.48 + phase * (0.5 + signal.strength * 0.18)), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 0.72 + pulse * 0.25;
  ctx.shadowColor = color;
  ctx.shadowBlur = tile * (0.18 + pulse * 0.12);
  ctx.fillStyle = "rgba(13, 27, 39, 0.96)";
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, tile * 0.055);
  ctx.beginPath();
  ctx.roundRect(cx - beaconSize, cy - beaconSize, beaconSize * 2, beaconSize * 2, tile * 0.12);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = `900 ${Math.max(11, Math.floor(tile * 0.34))}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(signal ? "⌁" : "+", cx, cy - tile * 0.015);
  ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.15))}px system-ui, sans-serif`;
  ctx.fillText(signal ? `${signal.found}/${signal.total} STOPY` : `${Math.max(0, Number(zone.cost) || 0)} CR`, cx, cy + tile * 0.31);
  if (signal && tile >= 30) {
    ctx.font = `700 ${Math.max(7, Math.floor(tile * 0.12))}px system-ui, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(signal.ready ? "ODHALENIE PRIPRAVENÉ" : "VYSIELA NEZNÁMY UZOL", cx, cy + tile * 0.66);
  }
  ctx.restore();
}

// A story discovery briefly sends a visible signal wave across the newly
// opened sector. It is tied to saved planetary time, so it remains deterministic
// across render rates and naturally fades without a timer or particle system.
const discoveryReveal = state.biomeDiscoveryReveal;
if (discoveryReveal?.zoneId) {
  const revealZone = (state.zones || []).find((zone) => zone.id === discoveryReveal.zoneId && zone.unlocked);
  const age = (Number(state.environment?.elapsed) || 0) - (Number(discoveryReveal.startedAt) || 0);
  if (revealZone && age >= 0 && age < 7.5) {
    const progress = Math.min(1, age / 7.5);
    const fade = Math.sin(Math.PI * progress) * (1 - progress * 0.18);
    const cx = ((revealZone.x1 + revealZone.x2) * 0.5) * tile;
    const cy = ((revealZone.y1 + revealZone.y2) * 0.5) * tile;
    const maxRadius = Math.hypot(revealZone.x2 - revealZone.x1, revealZone.y2 - revealZone.y1) * tile * 0.56;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = Math.max(2, tile * 0.075);
    for (let ring = 0; ring < 3; ring++) {
      const phase = (progress + ring / 3) % 1;
      const radius = maxRadius * phase;
      ctx.globalAlpha = fade * (1 - phase) * 0.62;
      ctx.strokeStyle = ring === 0 ? "#a5f3fc" : "#38bdf8";
      ctx.shadowColor = "#67e8f9";
      ctx.shadowBlur = tile * 0.45;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(tile * 0.2, radius), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = fade * 0.3;
    ctx.strokeStyle = "#cffafe";
    ctx.lineWidth = Math.max(1, tile * 0.035);
    ctx.shadowBlur = tile * 0.2;
    for (let ray = 0; ray < 8; ray++) {
      const angle = ray * Math.PI / 4 + progress * 0.22;
      const inner = tile * 0.55;
      const outer = maxRadius * (0.25 + progress * 0.72);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
      ctx.stroke();
    }
    ctx.restore();
  }
}

ctx.restore();

}
