import { isTileUnlocked } from "../Core/simulation.js?v=continuous-terrain-hazards-v1";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";
import { BIOME_FIELD_EVENTS } from "../Core/biome-events.js";
import { getBiomeDecorationClearanceTiles, shouldDrawBiomeFormation } from "./biome-profiles.js";
import { drawBiomeTerrainAtlas } from "./atlas-renderer.js";
import {
  drawBiomeTileSurface,
  drawBiomeSurfaceDetail,
  drawBiomeTransition,
  drawBiomeVegetation,
  drawBiomePropLighting
} from "./biome-renderer.js";
import { drawTerrainFeatureSurfaces } from "./terrain-feature-renderer.js?v=world-surface-layers-v1";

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

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const unlocked = isTileUnlocked(state, tx, ty);
      const px = ox + tx * tile;
      const py = oy + ty * tile;
      const region = getBiomeRegionAt(state.planetId, tx, ty);
      const biome = region?.biome ? PLANETS[state.planetId]?.biomes?.[region.biome] : null;
      // Keep the construction grid invisible: use one continuous biome base tone.
      ctx.fillStyle = unlocked ? biome?.base || "#172030" : "#0e131d";
      ctx.fillRect(px, py, tile, tile);
      if (unlocked && biome) {
        drawBiomeTerrainAtlas(ctx, biome.motif, px, py, tile, tx, ty);
        drawBiomeTileSurface(ctx, biome, px, py, tile, tx, ty);
        drawBiomeSurfaceDetail(ctx, biome.motif, px, py, tile, tx, ty);
      }
      if (unlocked && biome && region?.biome) drawBiomeTransition(ctx, region.biome, biome, px, py, tile, tx, ty, state);
      if (unlocked && biome && ((tx * 3 + ty * 5) % 4 === 0)) {
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = biome.accent;
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        if (biome.motif === "dune") {
          ctx.moveTo(px + tile * 0.12, py + tile * 0.68);
          ctx.quadraticCurveTo(px + tile * 0.5, py + tile * 0.38, px + tile * 0.88, py + tile * 0.62);
          ctx.moveTo(px + tile * 0.18, py + tile * 0.82);
          ctx.quadraticCurveTo(px + tile * 0.52, py + tile * 0.58, px + tile * 0.82, py + tile * 0.76);
        } else if (biome.motif === "crystal") {
          ctx.moveTo(px + tile * 0.5, py + tile * 0.2);
          ctx.lineTo(px + tile * 0.66, py + tile * 0.58);
          ctx.lineTo(px + tile * 0.5, py + tile * 0.82);
          ctx.lineTo(px + tile * 0.34, py + tile * 0.58);
          ctx.closePath();
        } else if (biome.motif === "mire") {
          ctx.ellipse(px + tile * 0.5, py + tile * 0.55, tile * 0.24, tile * 0.12, -0.2, 0, Math.PI * 2);
        } else if (biome.motif === "lava") {
          ctx.moveTo(px + tile * 0.25, py + tile * 0.2);
          ctx.lineTo(px + tile * 0.44, py + tile * 0.48);
          ctx.lineTo(px + tile * 0.34, py + tile * 0.68);
          ctx.lineTo(px + tile * 0.72, py + tile * 0.88);
        } else {
          ctx.moveTo(px + tile * 0.2, py + tile * 0.36);
          ctx.lineTo(px + tile * 0.8, py + tile * 0.36);
          ctx.moveTo(px + tile * 0.3, py + tile * 0.68);
          ctx.lineTo(px + tile * 0.7, py + tile * 0.68);
        }
        ctx.stroke();
        ctx.restore();
      }

      const activeFieldEvent = BIOME_FIELD_EVENTS[state.biomeEvents?.activeBiome];
      if (unlocked && activeFieldEvent && region?.biome === state.biomeEvents.activeBiome) {
        ctx.save();
        const pulse = (Math.sin(animationTime * 2.8 + tx * 0.7 + ty * 0.45) + 1) * 0.5;
        ctx.globalAlpha = 0.12 + pulse * 0.16;
        ctx.fillStyle = biome?.accent || "#67e8f9";
        ctx.fillRect(px + tile * 0.08, py + tile * 0.08, tile * 0.84, tile * 0.84);
        ctx.globalAlpha = 0.35 + pulse * 0.3;
        ctx.strokeStyle = biome?.accent || "#67e8f9";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.arc(px + tile * 0.5, py + tile * 0.5, tile * (0.18 + pulse * 0.12), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Špeciálne povrchy biómov používajú rovnaké vzory ako pohybová simulácia.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "strata" && ((tx * 5 + ty * 3) % 13 === 0)) {
        ctx.save();
        const glint = (Math.sin(animationTime * 1.15 + tx * 0.48 + ty * 0.29) + 1) * 0.5;
        ctx.globalAlpha = 0.28 + glint * 0.28;
        ctx.strokeStyle = "#d6a56c";
        ctx.lineWidth = Math.max(1.5, tile * 0.055);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.18, py + tile * 0.42);
        ctx.lineTo(px + tile * 0.82, py + tile * 0.42);
        ctx.moveTo(px + tile * 0.24, py + tile * 0.62);
        ctx.lineTo(px + tile * 0.76, py + tile * 0.62);
        ctx.stroke();
        ctx.restore();
      }
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "dune" && ((tx * 3 + ty * 5) % 8 === 0)) {
        ctx.save();
        const windPhase = (animationTime * 0.42 + tx * 0.31 + ty * 0.17) % 1;
        const windShift = (windPhase - 0.5) * tile * 0.18;
        ctx.globalAlpha = 0.26 + (Math.sin(animationTime * 1.4 + tx * 0.6 + ty * 0.35) + 1) * 0.08;
        ctx.strokeStyle = "#f4b56b";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.08 + windShift, py + tile * 0.32);
        ctx.quadraticCurveTo(px + tile * 0.48 + windShift, py + tile * 0.18, px + tile * 0.92 + windShift, py + tile * 0.32);
        ctx.moveTo(px + tile * 0.02 - windShift, py + tile * 0.68);
        ctx.quadraticCurveTo(px + tile * 0.5 - windShift, py + tile * 0.54, px + tile * 0.84 - windShift, py + tile * 0.68);
        ctx.stroke();
        ctx.restore();
      }
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "crystal" && ((tx * 11 + ty * 7) % 10 === 0)) {
        ctx.save();
        // Pomalý pulz kryštálových žíl; jediný časový vzor na rámec, bez časticových objektov.
        ctx.globalAlpha = 0.22 + (Math.sin(animationTime * 1.8 + tx * 0.7 + ty * 0.45) + 1) * 0.07;
        ctx.strokeStyle = "#a5f3fc";
        ctx.lineWidth = Math.max(1, tile * 0.035);
        ctx.beginPath();
        ctx.arc(px + tile * 0.5, py + tile * 0.5, tile * 0.28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Mäkké rašeliniská v uhoľnej panve sú rovnakým deterministickým vzorom ako pohybový postih.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "mire" && ((tx * 7 + ty * 11) % 9 === 0)) {
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = "#182b29";
        ctx.strokeStyle = "#a0b7a0";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        ctx.ellipse(px + tile * 0.5, py + tile * 0.56, tile * 0.34, tile * 0.2, -0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome && ((tx * 19 + ty * 23) % 17 === 0) &&
        !hasDepositInfluence("iron_ore", tx, ty) &&
        !hasDepositInfluence("oil", tx, ty)) {
        drawBiomeVegetation(ctx, biome.motif, px, py, tile, tx, ty, animationTime);
      }

      // Charakteristické drobné objekty biómu: deterministické a lacné na vykreslenie.
      if (unlocked && !isLandmarkClearance(tx, ty) && biome && ((tx * 17 + ty * 11) % 11 === 0)) {
        const seed = (tx * 7 + ty * 13) % 3;
        const cx = px + tile * (0.32 + seed * 0.16);
        const cy = py + tile * (0.38 + ((tx + ty) % 2) * 0.2);
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = biome.accent;
        ctx.strokeStyle = "rgba(8, 12, 20, 0.55)";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        if (biome.motif === "strata") {
          // Zvetralé železité výstupky a vrstvené ryhy planiny.
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.2, cy + tile * 0.13);
          ctx.lineTo(cx - tile * 0.12, cy - tile * 0.12);
          ctx.lineTo(cx + tile * 0.03, cy - tile * 0.2);
          ctx.lineTo(cx + tile * 0.2, cy + tile * 0.1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.12, cy + tile * 0.02);
          ctx.lineTo(cx + tile * 0.11, cy + tile * 0.02);
          ctx.stroke();
        } else if (biome.motif === "dune") {
          // Vetrom ohladené medené skalné hrebene.
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.25, cy + tile * 0.12);
          ctx.quadraticCurveTo(cx - tile * 0.08, cy - tile * 0.22, cx + tile * 0.02, cy - tile * 0.02);
          ctx.quadraticCurveTo(cx + tile * 0.14, cy - tile * 0.16, cx + tile * 0.25, cy + tile * 0.12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.14, cy + tile * 0.15);
          ctx.quadraticCurveTo(cx + tile * 0.02, cy + tile * 0.04, cx + tile * 0.18, cy + tile * 0.15);
          ctx.stroke();
        } else if (biome.motif === "crystal") {
          // Zhluky troch kryštálových ihiel vytvárajú siluetu kremíkových výšin.
          const drawSpire = (sx, sy, height, width) => {
            ctx.beginPath();
            ctx.moveTo(sx, sy - height);
            ctx.lineTo(sx + width * 0.5, sy - height * 0.24);
            ctx.lineTo(sx + width * 0.34, sy);
            ctx.lineTo(sx - width * 0.34, sy);
            ctx.lineTo(sx - width * 0.5, sy - height * 0.24);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          };
          drawSpire(cx, cy + tile * 0.16, tile * 0.43, tile * 0.2);
          drawSpire(cx - tile * 0.16, cy + tile * 0.19, tile * 0.25, tile * 0.13);
          drawSpire(cx + tile * 0.17, cy + tile * 0.19, tile * 0.3, tile * 0.14);
          ctx.fillStyle = "rgba(224, 251, 255, 0.72)";
          ctx.fillRect(cx - tile * 0.018, cy - tile * 0.2, tile * 0.035, tile * 0.25);
        } else if (biome.motif === "mire") {
          ctx.beginPath();
          ctx.ellipse(cx, cy + tile * 0.08, tile * 0.23, tile * 0.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.08, cy + tile * 0.02);
          ctx.lineTo(cx - tile * 0.13, cy - tile * 0.22);
          ctx.moveTo(cx + tile * 0.04, cy + tile * 0.02);
          ctx.lineTo(cx + tile * 0.12, cy - tile * 0.19);
          ctx.stroke();
        } else if (biome.motif === "lava") {
          ctx.beginPath();
          ctx.moveTo(cx - tile * 0.18, cy - tile * 0.2);
          ctx.lineTo(cx - tile * 0.03, cy - tile * 0.02);
          ctx.lineTo(cx - tile * 0.1, cy + tile * 0.11);
          ctx.lineTo(cx + tile * 0.17, cy + tile * 0.25);
          ctx.stroke();
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = tile * 0.12;
          ctx.stroke();
        } else {
          ctx.fillRect(cx - tile * 0.18, cy - tile * 0.12, tile * 0.3, tile * 0.22);
          ctx.strokeRect(cx - tile * 0.18, cy - tile * 0.12, tile * 0.3, tile * 0.22);
          ctx.fillStyle = "rgba(245, 158, 11, 0.65)";
          ctx.fillRect(cx - tile * 0.1, cy - tile * 0.18, tile * 0.08, tile * 0.08);
        }
        drawBiomePropLighting(ctx, biome.motif, cx, cy, tile);
        ctx.restore();
      }

      // Rare, low-profile geological formations give each biome a readable
      // large-scale silhouette. They are ground decoration only: no collision,
      // resource changes, or extra simulation objects.
      const formationSeed = (tx * 37 + ty * 61 + tx * ty * 7) % 67;
      const nearAnyDeposit = trackedDepositItems.some((item) => hasDepositInfluence(item, tx, ty));
      if (unlocked && biome && shouldDrawBiomeFormation(tile, formationSeed, nearAnyDeposit, isLandmarkClearance(tx, ty))) {
        const fx = px + tile * (0.5 + (((tx * 13 + ty * 5) % 5) - 2) * 0.035);
        const fy = py + tile * (0.56 + (((tx * 3 + ty * 17) % 5) - 2) * 0.025);
        const width = tile * (0.74 + (Math.abs(tx + ty) % 3) * 0.07);
        ctx.save();
        // Slightly enlarge the whole silhouette so it remains legible on tablet zoom.
        ctx.translate(fx, fy);
        ctx.scale(1.16, 1.16);
        ctx.translate(-fx, -fy);
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = biome.accent;
        ctx.strokeStyle = "rgba(5, 10, 17, 0.62)";
        ctx.lineWidth = Math.max(1, tile * 0.022);
        if (biome.motif === "strata") {
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.5, fy + tile * 0.13);
          ctx.lineTo(fx - width * 0.38, fy - tile * 0.12);
          ctx.lineTo(fx - width * 0.08, fy - tile * 0.25);
          ctx.lineTo(fx + width * 0.42, fy - tile * 0.04);
          ctx.lineTo(fx + width * 0.5, fy + tile * 0.14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.globalAlpha = 0.34;
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.34, fy + tile * 0.015);
          ctx.lineTo(fx + width * 0.34, fy + tile * 0.015);
          ctx.stroke();
        } else if (biome.motif === "dune") {
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.52, fy + tile * 0.12);
          ctx.quadraticCurveTo(fx - width * 0.2, fy - tile * 0.3, fx + width * 0.08, fy - tile * 0.08);
          ctx.quadraticCurveTo(fx + width * 0.35, fy - tile * 0.24, fx + width * 0.52, fy + tile * 0.12);
          ctx.quadraticCurveTo(fx, fy + tile * 0.27, fx - width * 0.52, fy + tile * 0.12);
          ctx.fill();
          ctx.stroke();
        } else if (biome.motif === "crystal") {
          const spire = (x, height, halfWidth) => {
            ctx.beginPath();
            ctx.moveTo(x, fy - height);
            ctx.lineTo(x + halfWidth * 0.48, fy - height * 0.18);
            ctx.lineTo(x + halfWidth * 0.3, fy + tile * 0.12);
            ctx.lineTo(x - halfWidth * 0.3, fy + tile * 0.12);
            ctx.lineTo(x - halfWidth * 0.48, fy - height * 0.18);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          };
          spire(fx, tile * 0.42, tile * 0.22);
          spire(fx - tile * 0.2, tile * 0.27, tile * 0.15);
          spire(fx + tile * 0.2, tile * 0.31, tile * 0.16);
          ctx.globalAlpha = 0.46;
          ctx.strokeStyle = "#e0fbff";
          ctx.beginPath();
          ctx.moveTo(fx, fy - tile * 0.36);
          ctx.lineTo(fx, fy + tile * 0.02);
          ctx.stroke();
        } else if (biome.motif === "mire") {
          ctx.beginPath();
          ctx.ellipse(fx, fy + tile * 0.06, width * 0.5, tile * 0.2, -0.08, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.globalAlpha = 0.24;
          ctx.fillStyle = "#172d2a";
          ctx.beginPath();
          ctx.ellipse(fx + width * 0.12, fy + tile * 0.04, width * 0.2, tile * 0.075, 0.12, 0, Math.PI * 2);
          ctx.fill();
        } else if (biome.motif === "lava") {
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.5, fy + tile * 0.08);
          ctx.lineTo(fx - width * 0.32, fy - tile * 0.2);
          ctx.lineTo(fx + width * 0.08, fy - tile * 0.27);
          ctx.lineTo(fx + width * 0.48, fy - tile * 0.02);
          ctx.lineTo(fx + width * 0.34, fy + tile * 0.16);
          ctx.lineTo(fx - width * 0.22, fy + tile * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.globalAlpha = 0.4;
          ctx.strokeStyle = "#fb784a";
          ctx.lineWidth = Math.max(1, tile * 0.035);
          ctx.beginPath();
          ctx.moveTo(fx - width * 0.12, fy - tile * 0.12);
          ctx.lineTo(fx + width * 0.02, fy + tile * 0.02);
          ctx.lineTo(fx - width * 0.04, fy + tile * 0.13);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (unlocked && !isLandmarkClearance(tx, ty) && biome?.motif === "lava" && !state.research?.unlocked?.thermal_suit && ((tx * 5 + ty * 3) % 4 === 0)) {
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = "#fb784a";
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.18, py + tile * 0.38);
        ctx.quadraticCurveTo(px + tile * 0.34, py + tile * 0.18, px + tile * 0.48, py + tile * 0.38);
        ctx.moveTo(px + tile * 0.52, py + tile * 0.58);
        ctx.quadraticCurveTo(px + tile * 0.68, py + tile * 0.38, px + tile * 0.84, py + tile * 0.58);
        ctx.stroke();
        ctx.restore();
      }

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

      // Unlocked terrain is a continuous natural surface, not a visible construction grid.
      // Keep tile outlines only on locked fog cells so the exploration boundary stays readable.
      if (!unlocked) {
        ctx.strokeStyle = "rgba(71, 85, 105, 0.12)";
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, tile, tile);
      }
    }
  }
  // Continuous environmental surfaces are rendered once in world space after
  // the base terrain pass; their silhouettes are not constrained to tile edges.
  drawTerrainFeatureSurfaces({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime });
}
