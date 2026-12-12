import { isTileUnlocked } from "../Core/simulation.js?v=continuous-terrain-hazards-v1";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";
import { getBiomeDecorationClearanceTiles } from "./biome-profiles.js";
import { drawTerrainFeatureSurfaces } from "./terrain-feature-renderer.js?v=world-surface-layers-v1";
import { drawContinuousBiomeBackground } from "./world-surface-renderer.js?v=organic-world-surface-v5";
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

  // Aethel-4 construction grid: crisp, low-contrast tile seams make footprints
  // and free buildable cells readable without adding selection rings or blur.
  if (tile >= 16) {
    ctx.save();
    ctx.lineWidth = Math.max(0.55, Math.min(1, tile * 0.012));
    ctx.strokeStyle = "rgba(8, 18, 24, 0.24)";
    ctx.beginPath();
    for (let tx = minTx; tx <= maxTx + 1; tx++) {
      const x = ox + tx * tile;
      ctx.moveTo(Math.round(x) + 0.5, oy + minTy * tile);
      ctx.lineTo(Math.round(x) + 0.5, oy + (maxTy + 1) * tile);
    }
    for (let ty = minTy; ty <= maxTy + 1; ty++) {
      const y = oy + ty * tile;
      ctx.moveTo(ox + minTx * tile, Math.round(y) + 0.5);
      ctx.lineTo(ox + (maxTx + 1) * tile, Math.round(y) + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const unlocked = isTileUnlocked(state, tx, ty);
      const px = ox + tx * tile;
      const py = oy + ty * tile;
      const region = getBiomeRegionAt(state.planetId, tx, ty);
      const biome = region?.biome ? PLANETS[state.planetId]?.biomes?.[region.biome] : null;
      // Continuous biome ground is rendered once behind all gameplay objects.
      // This loop now contributes only tile-addressed gameplay decorations.
      // Železné, medené a kremíkové polia majú vlastné povrchové signály pri strategických ložiskách.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "strata" && hasDepositInfluence("iron_ore", tx, ty)) {
        ctx.save();
        ctx.globalAlpha = 0.48;
        ctx.strokeStyle = "#e0b27d";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.22, py + tile * 0.34);
        ctx.lineTo(px + tile * 0.42, py + tile * 0.24);
        ctx.lineTo(px + tile * 0.72, py + tile * 0.34);
        ctx.moveTo(px + tile * 0.28, py + tile * 0.72);
        ctx.lineTo(px + tile * 0.68, py + tile * 0.72);
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "dune" && hasDepositInfluence("copper_ore", tx, ty)) {
        ctx.save();
        ctx.globalAlpha = 0.46;
        ctx.fillStyle = "rgba(244, 181, 107, 0.16)";
        ctx.strokeStyle = "#f4b56b";
        ctx.lineWidth = Math.max(1, tile * 0.03);
        ctx.beginPath();
        ctx.ellipse(px + tile * 0.5, py + tile * 0.52, tile * 0.3, tile * 0.2, -0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.32, py + tile * 0.48);
        ctx.quadraticCurveTo(px + tile * 0.5, py + tile * 0.34, px + tile * 0.7, py + tile * 0.49);
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "crystal" && hasDepositInfluence("silicon_ore", tx, ty)) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = "#a5f3fc";
        ctx.fillStyle = "rgba(165, 243, 252, 0.12)";
        ctx.lineWidth = Math.max(1, tile * 0.03);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.5, py + tile * 0.16);
        ctx.lineTo(px + tile * 0.72, py + tile * 0.52);
        ctx.lineTo(px + tile * 0.5, py + tile * 0.82);
        ctx.lineTo(px + tile * 0.28, py + tile * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Ropné priesaky a termálne prieduchy zvýrazňujú strategické polia bez ďalších particle slučiek.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "mire" && hasDepositInfluence("oil", tx, ty)) {
        ctx.save();
        const seepPulse = (Math.sin(animationTime * 1.05 + tx * 0.37 + ty * 0.61) + 1) * 0.5;
        ctx.globalAlpha = 0.42 + seepPulse * 0.14;
        ctx.fillStyle = "#111c1b";
        ctx.strokeStyle = "#b5d7a8";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        ctx.ellipse(px + tile * 0.5, py + tile * 0.52, tile * 0.3, tile * 0.17, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 0.2 + seepPulse * 0.22;
        ctx.strokeStyle = "#d6e8bd";
        ctx.beginPath();
        ctx.arc(px + tile * 0.5, py + tile * 0.52, tile * (0.1 + seepPulse * 0.045), 0, Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "lava" && (
        hasDepositInfluence("titanium", tx, ty) ||
        hasDepositInfluence("crystal", tx, ty) ||
        hasDepositInfluence("uranium", tx, ty)
      )) {
        ctx.save();
        // Tepelný prieduch jemne pulzuje; fáza je viazaná na súradnice dlaždice.
        ctx.globalAlpha = 0.3 + (Math.sin(animationTime * 2.2 + tx * 0.55 + ty * 0.8) + 1) * 0.09;
        ctx.strokeStyle = "#ffb08a";
        ctx.fillStyle = "rgba(251, 120, 74, 0.12)";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.arc(px + tile * 0.5, py + tile * 0.5, tile * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.5, py + tile * 0.18);
        ctx.lineTo(px + tile * 0.5, py + tile * 0.34);
        ctx.moveTo(px + tile * 0.36, py + tile * 0.22);
        ctx.lineTo(px + tile * 0.43, py + tile * 0.36);
        ctx.moveTo(px + tile * 0.64, py + tile * 0.22);
        ctx.lineTo(px + tile * 0.57, py + tile * 0.36);
        ctx.stroke();
        ctx.restore();
      }

      // Exploration fog is drawn as a separate final layer; no tile outlines belong to the ground.
    }
  }
  // Continuous environmental surfaces are rendered once in world space after
  // the base terrain pass; their silhouettes are not constrained to tile edges.
  drawTerrainFeatureSurfaces({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime });
}
