import { isTileUnlocked } from "../Core/simulation.js?v=continuous-terrain-hazards-v1";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";
import { getBiomeDecorationClearanceTiles } from "./biome-profiles.js";
import { drawTerrainFeatureSurfaces } from "./terrain-feature-renderer.js?v=world-surface-layers-v1";
import { drawContinuousBiomeBackground } from "./world-surface-renderer.js?v=organic-world-surface-v5";
import { drawFrontierGround, drawFrontierProps } from "./frontier-decor-renderer.js?v=frontier-decor-v1";
import { drawWorldSpaceBiomeDetails } from "./world-detail-renderer.js?v=organic-biome-details-v1";

export function drawTerrainTiles({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime = 0 }) {
  // Predpočítané polia ložísk: bez opakovaného prechádzania všetkých ložísk pre každú dlaždicu.
  const depositInfluence = new Map();
  const trackedDepositItems = ["iron_ore", "copper_ore", "silicon_ore", "oil", "titanium", "crystal", "uranium", "nickel_ore", "malachite", "prism_shard", "sulfur_crystal", "geothermal_core"];
  for (const item of trackedDepositItems) depositInfluence.set(item, new Set());
  for (const dep of state.deposits || []) {
    const field = depositInfluence.get(dep.item);
    if (!field) continue;
    const radius = dep.item === "oil" ? 2 : 1;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= radius) field.add(`${dep.x + dx},${dep.y + dy}`);
      }
    }
  }
  const hasDepositInfluence = (item, x, y) => depositInfluence.get(item)?.has(`${x},${y}`) || false;
  // Výrazné dekorácie nechávajú okolo ložísk a ruín čistý priestor, aby sa nestrácali v teréne.
  const decorationClearance = getBiomeDecorationClearanceTiles(state.deposits, state.ruins);
  const isLandmarkClearance = (x, y) => decorationClearance.has(`${x},${y}`);

  drawContinuousBiomeBackground({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy });
  drawWorldSpaceBiomeDetails({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy });

  // Aethel-4 construction grid: crisp tile seams and faint corner bevels make
  // building footprints and open buildable tiles immediately readable.
  if (tile >= 14) {
    ctx.save();
    ctx.lineWidth = Math.max(0.7, Math.min(1.2, tile * 0.018));
    ctx.strokeStyle = "rgba(8, 14, 20, 0.34)";
    ctx.beginPath();
    for (let tx = minTx; tx <= maxTx + 1; tx++) {
      const x = Math.round(ox + tx * tile) + 0.5;
      ctx.moveTo(x, oy + minTy * tile);
      ctx.lineTo(x, oy + (maxTy + 1) * tile);
    }
    for (let ty = minTy; ty <= maxTy + 1; ty++) {
      const y = Math.round(oy + ty * tile) + 0.5;
      ctx.moveTo(ox + minTx * tile, y);
      ctx.lineTo(ox + (maxTx + 1) * tile, y);
    }
    ctx.stroke();
    if (tile >= 24) {
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = "rgba(235, 245, 255, 0.055)";
      ctx.beginPath();
      for (let tx = minTx; tx <= maxTx; tx++) {
        const x = Math.round(ox + tx * tile) + 1.5;
        ctx.moveTo(x, oy + minTy * tile);
        ctx.lineTo(x, oy + (maxTy + 1) * tile);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const unlocked = isTileUnlocked(state, tx, ty);
      const px = ox + tx * tile;
      const py = oy + ty * tile;
      const region = getBiomeRegionAt(state.planetId, tx, ty);
      const biome = region?.biome ? PLANETS[state.planetId]?.biomes?.[region.biome] : null;

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "strata" && hasDepositInfluence("iron_ore", tx, ty)) {
        ctx.save();
        ctx.globalAlpha = 0.36;
        ctx.strokeStyle = "#c98b5a";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.2, py + tile * 0.38);
        ctx.lineTo(px + tile * 0.44, py + tile * 0.28);
        ctx.lineTo(px + tile * 0.72, py + tile * 0.37);
        ctx.moveTo(px + tile * 0.28, py + tile * 0.72);
        ctx.lineTo(px + tile * 0.66, py + tile * 0.68);
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "dune" && hasDepositInfluence("copper_ore", tx, ty)) {
        ctx.save();
        ctx.globalAlpha = 0.38;
        ctx.strokeStyle = "#d98d4e";
        ctx.lineWidth = Math.max(1, tile * 0.024);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.24, py + tile * 0.56);
        ctx.quadraticCurveTo(px + tile * 0.48, py + tile * 0.42, px + tile * 0.76, py + tile * 0.54);
        ctx.moveTo(px + tile * 0.34, py + tile * 0.72);
        ctx.quadraticCurveTo(px + tile * 0.54, py + tile * 0.64, px + tile * 0.68, py + tile * 0.71);
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "crystal" && hasDepositInfluence("silicon_ore", tx, ty)) {
        ctx.save();
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = "rgba(130, 224, 240, 0.22)";
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.48, py + tile * 0.34);
        ctx.lineTo(px + tile * 0.62, py + tile * 0.52);
        ctx.lineTo(px + tile * 0.48, py + tile * 0.68);
        ctx.lineTo(px + tile * 0.34, py + tile * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "mire" && hasDepositInfluence("oil", tx, ty)) {
        ctx.save();
        const seepPulse = (Math.sin(animationTime * 1.05 + tx * 0.37 + ty * 0.61) + 1) * 0.5;
        ctx.globalAlpha = 0.42 + seepPulse * 0.1;
        ctx.fillStyle = "#101b1a";
        ctx.beginPath();
        ctx.ellipse(px + tile * 0.5, py + tile * 0.54, tile * 0.26, tile * 0.14, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "lava" && (
        hasDepositInfluence("titanium", tx, ty) ||
        hasDepositInfluence("crystal", tx, ty) ||
        hasDepositInfluence("uranium", tx, ty)
      )) {
        ctx.save();
        ctx.globalAlpha = 0.28 + (Math.sin(animationTime * 2.2 + tx * 0.55 + ty * 0.8) + 1) * 0.08;
        ctx.strokeStyle = "#f2855c";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.32, py + tile * 0.64);
        ctx.lineTo(px + tile * 0.49, py + tile * 0.49);
        ctx.lineTo(px + tile * 0.68, py + tile * 0.56);
        ctx.moveTo(px + tile * 0.49, py + tile * 0.49);
        ctx.lineTo(px + tile * 0.54, py + tile * 0.28);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  // Continuous environmental surfaces are rendered once in world space after
  // the base terrain pass; their silhouettes are not constrained to tile edges.
  drawTerrainFeatureSurfaces({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime });
  // Landing pad markings + ground decals, then cast-shadowed props. Visual only.
  drawFrontierGround({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime });
  drawFrontierProps({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime });
}
