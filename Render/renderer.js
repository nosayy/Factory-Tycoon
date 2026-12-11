import { MAP_SIZE, getTileSize } from "../Core/state.js";
import { BUILDINGS } from "../Data/buildings.js";
import { SMELTER_RECIPES as SMELTER_RECIPES_FOR_RENDER, REFINERY_RECIPES as REFINERY_RECIPES_FOR_RENDER, ASSEMBLER_RECIPES as ASSEMBLER_RECIPES_FOR_RENDER, ITEMS, LAUNCH_PHASES } from "../Data/items.js";
import { isTileUnlocked, isTileExplored, isPlayerPositionBlocked, getBuildingAt, canPlaceBuilding, getBuildingFootprint, getBiomeMiningMultiplier, isBuildingUnderLoad, getBuildingDurabilityMultiplier, EXPEDITION_MISSIONS } from "../Core/simulation.js";
import { getActiveLaunchRequirement, getResearchMultiplier, getBuildingOutputPort } from "../Core/logistics.js";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";
import { getDaylight } from "../Core/environment.js";
import { BIOME_FIELD_EVENTS, getBiomeFieldEventVisualProfile } from "../Core/biome-events.js";
import { getBiomeZoneSignalProfile } from "../Data/biome-discovery.js";
import { TEXTURE_ATLASES, getAtlasCellRect } from "./textureAtlases.js";

import {
  getBuildingSpriteBounds,
  getBuildingSpriteIndex,
  getMinerConveyorLinkProfile,
  getBeltItemVisualPosition,
  getBeltFlowVisualProfile,
  getBeltTurnProfile,
  getDroneDockPoint,
  getDroneRoutePoints,
  getDroneFlightProfile,
  getDroneVisualProfile,
  getDroneCargoVisualProfile,
  getColonistActivityProfile,
  getBotWorkVisualProfile,
  getRobotWorkAnimationProfile,
  getCharacterVisualUnit,
  getDroneVisualDimensions,
  getRobotVisualProfile
} from "./visual-profiles.js";
export {
  getBuildingSpriteBounds,
  getBuildingSpriteIndex,
  getMinerConveyorLinkProfile,
  getBeltItemVisualPosition,
  getBeltFlowVisualProfile,
  getBeltTurnProfile,
  getDroneDockPoint,
  getDroneRoutePoints,
  getDroneFlightProfile,
  getDroneVisualProfile,
  getDroneCargoVisualProfile,
  getColonistActivityProfile,
  getBotWorkVisualProfile,
  getRobotWorkAnimationProfile,
  getCharacterVisualUnit,
  getDroneVisualDimensions,
  getRobotVisualProfile
} from "./visual-profiles.js";

import {
  shouldDrawBiomeFormation,
  getBiomeDecorationClearanceTiles,
  getDepositVisualRadius,
  getRuinLandmarkScale,
  getDepositVisualProfile,
  getBiomeSurfaceProfile,
  getBiomeVegetationProfile,
  getBiomeTransitionEdges,
  getBiomeSurfaceDetailProfile,
  shouldDrawBiomeSurfaceDetail,
  getBiomePropHighlight,
  getBiomeLandmarkProfile,
  getFogBoundaryProfile,
  getBiomeAtmosphereProfile
} from "./biome-profiles.js";
export {
  shouldDrawBiomeFormation,
  getBiomeDecorationClearanceTiles,
  getDepositVisualRadius,
  getRuinLandmarkScale,
  getDepositVisualProfile,
  getBiomeSurfaceProfile,
  getBiomeVegetationProfile,
  getBiomeTransitionEdges,
  getBiomeSurfaceDetailProfile,
  shouldDrawBiomeSurfaceDetail,
  getBiomePropHighlight,
  getBiomeLandmarkProfile,
  getFogBoundaryProfile,
  getBiomeAtmosphereProfile
} from "./biome-profiles.js";

import {
  getBiomeTerrainAtlasIndex,
  getResourceAtlasIndex,
  getRuinAtlasIndex,
  getBiomeDecorationAtlasIndex,
  drawBiomeTerrainAtlas,
  drawResourceAtlasSprite,
  drawRuinAtlasSprite,
  drawBiomeDecorationAtlas,
  drawBuildingAtlasSprite
} from "./atlas-renderer.js";
export {
  getBiomeTerrainAtlasIndex,
  getResourceAtlasIndex,
  getRuinAtlasIndex,
  getBiomeDecorationAtlasIndex
} from "./atlas-renderer.js";

export function getBuildingRenderRotation(dir = { dx: 1, dy: 0 }) {
  const dx = Number(dir?.dx) || 0;
  const dy = Number(dir?.dy) || 0;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? Math.PI : 0;
  if (Math.abs(dy) > 0) return dy > 0 ? Math.PI / 2 : -Math.PI / 2;
  return 0;
}

export function getBuildingAtlasSpriteTransform(tile, footprint, baseFootprint, dir) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  const width = Math.max(1, Number(footprint?.w) || 1);
  const height = Math.max(1, Number(footprint?.h) || 1);
  return {
    angle: getBuildingRenderRotation(dir),
    centerX: width * size / 2,
    centerY: height * size / 2,
    width: Math.max(1, Number(baseFootprint?.w) || width) * size * 0.96,
    height: Math.max(1, Number(baseFootprint?.h) || height) * size * 0.96
  };
}

function drawProductionMachine(ctx, type, px, py, tile, color, selected, time, dir, footprint, status) {
  const angle = getBuildingRenderRotation(dir);
  if (!angle) {
    drawProductionMachineUnrotated(ctx, type, px, py, tile, color, selected, time, footprint, status);
    return;
  }
  const width = Math.max(1, Number(footprint?.w) || 1) * tile;
  const height = Math.max(1, Number(footprint?.h) || 1) * tile;
  ctx.save();
  ctx.translate(px + width / 2, py + height / 2);
  ctx.rotate(angle);
  ctx.translate(-(px + width / 2), -(py + height / 2));
  drawProductionMachineUnrotated(ctx, type, px, py, tile, color, selected, time, footprint, status);
  ctx.restore();
}

export const floatingActionButtons = [];

import {
  smoothAvatarFacingAngle,
  getSmoothedAvatarDirection,
  getAvatarWalkMotion,
  getAvatarFacingPose,
  getColonistVisualRoute,
  sampleVisualRoute
} from "./character-profiles.js";
export {
  smoothAvatarFacingAngle,
  getSmoothedAvatarDirection,
  getAvatarWalkMotion,
  getAvatarFacingPose,
  getColonistVisualRoute,
  sampleVisualRoute
} from "./character-profiles.js";

import {
  getProductionMachineAccent,
  getConveyorVisualProfile,
  getBeltMachineConnectionProfile,
  getMachineDetailProfile,
  getStormLightningProfile,
  getLogisticsConnectionVisuals,
  getLogisticsTransferVisualProfile,
  getLogisticsNodeVisualProfile,
  getMachineFlowVisualProfile,
  getMachineInputTransferVisualProfiles,
  getMachineOutputTransferVisualProfile,
  getMachineOperationalStatus,
  getMachineAnimationProfile,
  getMinerExtractionVisualProfile
} from "./machine-profiles.js";
export {
  getProductionMachineAccent,
  getConveyorVisualProfile,
  getBeltMachineConnectionProfile,
  getMachineDetailProfile,
  getStormLightningProfile,
  getLogisticsConnectionVisuals,
  getLogisticsTransferVisualProfile,
  getLogisticsNodeVisualProfile,
  getMachineFlowVisualProfile,
  getMachineInputTransferVisualProfiles,
  getMachineOutputTransferVisualProfile,
  getMachineOperationalStatus,
  getMachineAnimationProfile,
  getMinerExtractionVisualProfile
} from "./machine-profiles.js";

import {
  drawWorldStructure,
  getFurnaceConstructionStage,
  getLaunchModuleVisualStage,
  drawFurnaceSiteStructure,
  drawLaunchModuleStructure,
  drawExpeditionCenter,
  drawMarketPost,
  getRuinDiscoverySignalProfile,
  drawRuinDiscoveryGroundSignal,
  drawRuinLandmark,
  formatHubStorageLines,
  getHubVisualProfile,
  getHubOperationalVisualProfile,
  getHubDroneTrafficProfile,
  getHubDockingVisualProfile,
  drawHubAtlasDockingOverlay,
  drawHubAtlasOperationalOverlay,
  getBuildingGroundIdentity,
  getBuildingGroundApron,
  drawBuildingGroundIdentity,
  getHubPerimeterVisualProfile,
  drawHubPerimeter,
  drawHubStructure
} from "./structure-renderer.js";
export {
  getFurnaceConstructionStage,
  getLaunchModuleVisualStage,
  getRuinDiscoverySignalProfile,
  getHubVisualProfile,
  getHubOperationalVisualProfile,
  getHubDroneTrafficProfile,
  getHubDockingVisualProfile,
  getBuildingGroundIdentity,
  getBuildingGroundApron,
  getHubPerimeterVisualProfile
} from "./structure-renderer.js";

export function renderGame(ctx, state, vw, vh, graphicsSettings = {}) {
  const animationTime = performance.now() * 0.001;
  floatingActionButtons.length = 0;
  const tile = getTileSize(state, vw, vh);
  const ox = vw / 2 - (state.camera?.x || 0) * tile;
  const oy = vh / 2 - (state.camera?.y || 0) * tile;

  ctx.fillStyle = "#0b0f17";
  ctx.fillRect(0, 0, vw, vh);

  const mapSize = state?.mapSize || MAP_SIZE;
  const minTx = Math.max(0, Math.floor(-ox / tile) - 1);
  const maxTx = Math.min(mapSize - 1, Math.ceil((vw - ox) / tile) + 1);
  const minTy = Math.max(0, Math.floor(-oy / tile) - 1);
  const maxTy = Math.min(mapSize - 1, Math.ceil((vh - oy) / tile) + 1);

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
        const width = tile * (0.62 + ((tx + ty) % 3) * 0.07);
        ctx.save();
        ctx.globalAlpha = 0.28;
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

      ctx.strokeStyle = unlocked ? "rgba(148, 163, 184, 0.14)" : "rgba(71, 85, 105, 0.12)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, tile, tile);
    }
  }

  ctx.save();
  ctx.translate(ox, oy);

  // Päť veľkých orientačných útvarov dáva každému biómu vlastnú diaľkovú siluetu.
  // Sú statické, lacné na vykreslenie a zobrazia sa až po odomknutí príslušnej oblasti.
  const biomeLandmarks = [
    { biome: "rustlands", x: 7, y: 7 },
    { biome: "copper_dunes", x: 21, y: 7 },
    { biome: "silicon_highlands", x: 24, y: 3 },
    { biome: "carbon_basin", x: 2, y: 10 },
    { biome: "volcanic_rift", x: 28, y: 20 }
  ];
  for (const landmark of biomeLandmarks) {
    if (isTileUnlocked(state, landmark.x, landmark.y)) {
      drawBiomeLandmark(ctx, landmark.biome, landmark.x, landmark.y, tile, animationTime);
    }
  }

  for (const z of state.zones || []) {
    if (!z.unlocked && z.padX !== null && z.padY !== null) {
      const px = z.padX * tile;
      const py = z.padY * tile;
      ctx.fillStyle = "rgba(234, 179, 8, 0.22)";
      ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);

      ctx.fillStyle = "#fef08a";
      ctx.font = `700 ${Math.max(9, Math.floor(tile * 0.22))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(`ZÓNA`, px + tile / 2, py + tile * 0.42);
      ctx.fillText(`${z.cost} CR`, px + tile / 2, py + tile * 0.72);
    }
  }

  const radarRange = 2 * getResearchMultiplier(state, "radarRange");
  const radarUnlocked = radarRange > 2;
  for (const dep of state.deposits || []) {
    if (dep.x < minTx || dep.x > maxTx || dep.y < minTy || dep.y > maxTy) continue;
    const inUnlockedZone = isTileUnlocked(state, dep.x, dep.y);
    const radarDetected = radarUnlocked && Math.hypot(
      dep.x + 0.5 - (state.player?.x ?? 0),
      dep.y + 0.5 - (state.player?.y ?? 0)
    ) <= radarRange;
    if (!inUnlockedZone && !radarDetected) continue;
    const itemMeta = ITEMS[dep.item] || { color: "#94a3b8" };
    const cx = (dep.x + 0.5) * tile;
    const cy = (dep.y + 0.5) * tile;
    const depositVisual = getDepositVisualProfile(dep, animationTime);
    const r = getDepositVisualRadius(tile, depositVisual.richness);
    const biomeMiningBonus = getBiomeMiningMultiplier(state, dep);
    if (biomeMiningBonus > 1 && inUnlockedZone) {
      const region = getBiomeRegionAt(state.planetId, dep.x, dep.y);
      const zone = region && (state.zones || []).find((item) => item.id === region.zoneId && item.unlocked);
      ctx.save();
      const biomeRingColors = {
        rustlands: "#d7a36c",
        copper_dunes: "#f4b56b",
        silicon_highlands: "#8be9f5",
        carbon_basin: "#a3e6b5",
        volcanic_rift: "#fb8b62"
      };
      ctx.strokeStyle = biomeRingColors[zone?.biome] || "#fb8b62";
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(1.5, tile * 0.045);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (radarDetected && !inUnlockedZone) {
      ctx.save();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.9)";
      ctx.fillStyle = "rgba(34, 211, 238, 0.12)";
      ctx.setLineDash([Math.max(3, tile * 0.08), Math.max(2, tile * 0.05)]);
      ctx.lineWidth = Math.max(1.5, tile * 0.035);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.fillStyle = itemMeta.color;
    ctx.globalAlpha = (inUnlockedZone ? 0.2 : 0.1) + depositVisual.pulse * 0.06;
    ctx.beginPath(); ctx.arc(cx, cy, r * (1.55 + depositVisual.pulse * 0.12), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    drawOreDeposit(ctx, dep.item, cx, cy, r, tile, animationTime, inUnlockedZone ? 1 : .65);
    ctx.strokeStyle = radarDetected && !inUnlockedZone ? "#67e8f9" : "rgba(248,250,252,.72)";
    ctx.lineWidth = Math.max(1,tile*.025);
    for (let ring = 0; ring < depositVisual.ringCount; ring++) {
      const ringRadius = r * (1.38 + ring * 0.22);
      ctx.globalAlpha = (inUnlockedZone ? 0.72 : 0.38) * (1 - ring * 0.12);
      ctx.beginPath(); ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Päť archeologických lokalít má vlastné siluety a čitateľný stav objavu.
  for (const ruin of state.ruins || []) {
    if (!isTileUnlocked(state, ruin.x, ruin.y)) continue;
    const rx = (ruin.x + 0.5) * tile;
    const ry = (ruin.y + 0.5) * tile;
    drawRuinDiscoveryGroundSignal(ctx, ruin, tile, rx, ry, animationTime);
    drawRuinLandmark(ctx, ruin, tile, rx, ry, animationTime);
  }

  // HUB — perimeter guidance is drawn on the ground, behind the building sprite.
  drawHubPerimeter(ctx, tile, state.hub, animationTime);
  // HUB — centrálna základňa s dokovacím prstencom, jadrom a skladovým stavom.
  drawHubStructure(ctx, tile, state.hub, state.hub?.storage, animationTime, state);

  // Centrálna pec mení siluetu podľa skutočne dodaných materiálov.
  const f = state.furnaceSite;
  drawFurnaceSiteStructure(ctx,tile,f,animationTime);

  // Expedícia a obchod sú dve odlišné budovy s odlišnou funkciou.
  const expeditionMission = state.expeditionPad?.mission || {};
  drawExpeditionCenter(ctx,tile,state.expeditionPad,expeditionMission,animationTime);
  drawMarketPost(ctx,tile,state.marketPost,animationTime);

  // Štartovací modul rastie po jednej viditeľnej etape za každú kampaňovú fázu.
  const lp = state.launchPad;
  if (lp) {
    const { phase } = getActiveLaunchRequirement(state);
    const reqEntries = Object.entries(phase.requirements).slice(0, 2);
    const line1 = lp.completed ? "VŠETKY 4 FÁZY HOTOVÉ" : `FÁZA ${lp.phaseIndex + 1}/${LAUNCH_PHASES.length}`;
    const line2 = lp.completed
      ? "AETHEL-4 • PRIPRAVENÝ"
      : reqEntries.map(([k, r]) => `${k.split("_")[0].toUpperCase()}:${lp.delivered?.[k] || 0}/${r}`).join(" ");
    drawLaunchModuleStructure(ctx,tile,lp,lp.phaseIndex,lp.completed,line1,line2,animationTime);
  }

  // Postavené budovy a pásy
  for (const b of state.placedBuildings || []) {
    if (b.x < minTx || b.x > maxTx || b.y < minTy || b.y > maxTy) continue;
    const def = BUILDINGS[b.type] || { color: "#64748b", name: b.type };
    const px = b.x * tile;
    const py = b.y * tile;
    const cx = px + tile / 2;
    const cy = py + tile / 2;
    const isSelected = state.selectedBuildingId === b.id;
    const spriteIndex = getBuildingSpriteIndex(b.type);
    // Subtle ground identity follows each player's actual footprint; it never reserves tiles.
    drawBuildingGroundIdentity(ctx, tile, b, animationTime);

    const footprintW = Math.max(1, Number(b.w) || Number(def.footprintW) || 1);
    const footprintH = Math.max(1, Number(b.h) || Number(def.footprintH) || 1);
    const spriteBounds = getBuildingSpriteBounds(tile, { w: footprintW, h: footprintH });
    const spriteAngle = getBuildingRenderRotation(b.dir);
    const spriteDrawn = (() => {
      if (spriteIndex === null || spriteIndex < 6) return false;
      if (!spriteAngle) {
        return drawBuildingAtlasSprite(
          ctx, spriteIndex, px + spriteBounds.x, py + spriteBounds.y, spriteBounds.width, spriteBounds.height
        );
      }
      // Draw the authored, unrotated footprint around the centre of the actual
      // (already rotated) footprint. This preserves proportions for rectangular buildings.
      const transform = getBuildingAtlasSpriteTransform(tile,
        { w: footprintW, h: footprintH },
        { w: def.footprintW, h: def.footprintH }, b.dir
      );
      ctx.save();
      ctx.translate(px + transform.centerX, py + transform.centerY);
      ctx.rotate(transform.angle);
      const drawn = drawBuildingAtlasSprite(
        ctx, spriteIndex, -transform.width / 2, -transform.height / 2,
        transform.width, transform.height
      );
      ctx.restore();
      return drawn;
    })();
    if (spriteDrawn) {
      // Preserve live information on top of the authored sprite art.
      // The authored atlas sprite owns its lamps and emissive details.
      // Avoid adding a generic marker at the same position on every building.
      if (["storage", "splitter", "merger"].includes(b.type)) {
        // Keep logistics buildings free of technical status labels.
      }
      if (["storage", "splitter", "merger"].includes(b.type)) {
        // Port checks remain available in management when needed.
      }
      if (b.type === "storage") {
        const total = Object.values(b.storage || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);
        const ratio = Math.max(0, Math.min(1, total / Math.max(1, Number(def.bufferMax) || 100)));
        ctx.fillStyle = "rgba(4,18,27,.88)";
        ctx.fillRect(cx - tile * 0.28, py + tile * 0.78, tile * 0.56, Math.max(2, tile * 0.055));
        ctx.fillStyle = "#5eead4";
        ctx.fillRect(cx - tile * 0.28, py + tile * 0.78, tile * 0.56 * ratio, Math.max(2, tile * 0.055));
        ctx.fillStyle = "#f0fdfa";
        ctx.font = `800 ${Math.max(7, Math.floor(tile * 0.11))}px system-ui,sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(String(total), cx, py + tile * 0.94);
      }
      if (isSelected) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(2, tile * 0.035);
        ctx.strokeRect(px - tile * 0.1, py - tile * 0.1, tile * 1.2, tile * 1.2);
      }
      ctx.restore();
    } else if (b.type === "belt") {
      const dir = b.dir || { dx: 1, dy: 0 };
      const side = { dx: -dir.dy, dy: dir.dx };
      const beltVisual = getConveyorVisualProfile();
      const turnProfile = getBeltTurnProfile(b, state.placedBuildings || []);
      // The conveyor is drawn in its own local axis so rails and rollers stay
      // correctly aligned for every supported belt direction.
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(dir.dy, dir.dx));
      // A low shadow and inset metal frame seat the belt into the ground instead
      // of making it look like a bright rectangle floating over the terrain.
      ctx.fillStyle = "rgba(4, 10, 16, 0.34)";
      ctx.fillRect(-tile * 0.5, -tile * 0.355, tile, tile * 0.71);
      ctx.fillStyle = beltVisual.frame;
      ctx.fillRect(-tile * 0.5, -tile * 0.33, tile, tile * 0.66);
      // Muted side plates; their narrow top edge catches light without a neon outline.
      for (const railY of [-0.285, 0.285]) {
        ctx.fillStyle = "#172633";
        ctx.fillRect(-tile * 0.5, tile * (railY - 0.045), tile, tile * 0.09);
        ctx.fillStyle = beltVisual.rail;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(-tile * 0.47, tile * (railY - 0.026), tile * 0.94, Math.max(1, tile * 0.014));
        ctx.globalAlpha = 1;
      }
      // The moving lane is recessed and deliberately darker than the machine frames.
      ctx.fillStyle = beltVisual.lane;
      ctx.fillRect(-tile * 0.43, -tile * 0.225, tile * 0.86, tile * 0.45);
      ctx.fillStyle = "rgba(129, 153, 171, 0.14)";
      ctx.fillRect(-tile * 0.42, -tile * 0.225, tile * 0.84, Math.max(1, tile * 0.018));
      // Short mechanical sleeves visually join a belt to an actual machine port.
      const machineConnection = getBeltMachineConnectionProfile(b, state.placedBuildings || []);
      for (const end of [
        { x: -0.455, connected: machineConnection.input },
        { x: 0.455, connected: machineConnection.output }
      ]) {
        if (!end.connected) continue;
        ctx.fillStyle = "#101923";
        ctx.fillRect(tile * (end.x - 0.045), -tile * 0.19, tile * 0.09, tile * 0.38);
        ctx.fillStyle = "#64798a";
        ctx.globalAlpha = 0.82;
        ctx.fillRect(tile * (end.x - 0.026), -tile * 0.16, tile * 0.052, tile * 0.32);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#a9bacb";
        ctx.fillRect(tile * (end.x - 0.012), -tile * 0.145, tile * 0.024, tile * 0.29);
      }
      // Rounded transfer elbow for a perpendicular upstream conveyor.
      // Visual only: item routing remains simulation-owned.
      if (turnProfile) {
        const sideSign = -turnProfile.entrySide;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(0, tile * sideSign * 0.47);
        ctx.bezierCurveTo(tile * 0.02, tile * sideSign * 0.20, tile * 0.20, tile * sideSign * 0.02, tile * 0.47, 0);
        ctx.strokeStyle = "#07111b";
        ctx.lineWidth = tile * 0.54;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, tile * sideSign * 0.47);
        ctx.bezierCurveTo(tile * 0.02, tile * sideSign * 0.20, tile * 0.20, tile * sideSign * 0.02, tile * 0.47, 0);
        ctx.strokeStyle = beltVisual.bed;
        ctx.lineWidth = tile * 0.43;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tile * 0.01, tile * sideSign * 0.44);
        ctx.bezierCurveTo(tile * 0.04, tile * sideSign * 0.22, tile * 0.22, tile * sideSign * 0.04, tile * 0.44, tile * 0.01);
        ctx.strokeStyle = beltVisual.motion;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = Math.max(1, tile * 0.018);
        ctx.setLineDash([tile * 0.07, tile * 0.07]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      // Moving transverse rollers create visible motion even while the belt is empty.
      ctx.save();
      ctx.beginPath();
      ctx.rect(-tile * 0.42, -tile * 0.235, tile * 0.84, tile * 0.47);
      ctx.clip();
      for (let i = 0; i < 5; i++) {
        const along = ((((animationTime * 1.35 + i * 0.2) % 1) - 0.5) * tile * 1.08);
        ctx.fillStyle = beltVisual.roller;
        ctx.fillRect(along - tile * 0.018, -tile * 0.22, tile * 0.036, tile * 0.44);
        ctx.fillStyle = "rgba(226,232,240,.48)";
        ctx.fillRect(along - tile * 0.006, -tile * 0.21, tile * 0.012, tile * 0.42);
      }
      ctx.restore();
      // Direction chevrons travel with the belt and remain visible at small zoom.
      const flow = (animationTime * 1.1) % 1;
      for (let i = 0; i < 2; i++) {
        const along = (i - 0.5) * tile * 0.38 + (flow - 0.5) * tile * 0.18;
        ctx.strokeStyle = beltVisual.motion;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = Math.max(1, tile * 0.025);
        ctx.beginPath();
        ctx.moveTo(along - tile * 0.045, -tile * 0.075);
        ctx.lineTo(along + tile * 0.005, 0);
        ctx.lineTo(along - tile * 0.045, tile * 0.075);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // End rollers and fasteners anchor the moving assembly to its frame.
      ctx.fillStyle = "#a9bacb";
      for (const endX of [-0.47, 0.47]) {
        for (const sideY of [-0.27, 0.27]) {
          ctx.beginPath();
          ctx.arc(tile * endX, tile * sideY, Math.max(1, tile * 0.025), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.strokeStyle = isSelected ? "#ffffff" : beltVisual.accent;
      ctx.lineWidth = isSelected ? 2.5 : 1.3;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      const beltItems = b.items || (b.itemOnBelt ? [{ id: b.itemOnBelt, progress: b.beltProgress || 0 }] : []);
      for (const it of beltItems) {
        const meta = ITEMS[it.id] || { color: "#facc15" };
        const itemPosition = getBeltItemVisualPosition(b, it, tile, state.placedBuildings || []);
        if (!itemPosition) continue;
        const ix = itemPosition.x;
        const iy = itemPosition.y;
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath(); ctx.ellipse(ix + tile * 0.025, iy + tile * 0.045, tile * 0.16, tile * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = meta.color;
        ctx.beginPath(); ctx.roundRect(ix - tile * 0.105, iy - tile * 0.105, tile * 0.21, tile * 0.21, tile * 0.045); ctx.fill();
        ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = Math.max(1, tile * 0.018); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(ix - tile * 0.065, iy - tile * 0.075, tile * 0.13, tile * 0.025);
      }
    } else if (b.type === "splitter") {
      const dir = b.dir || { dx: 1, dy: 0 };
      const right = { dx: -dir.dy, dy: dir.dx };
      ctx.fillStyle = "rgba(12, 74, 110, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#38bdf8";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);

      drawDirArrow(ctx, cx + dir.dx * tile * 0.14, cy + dir.dy * tile * 0.14, dir, tile * 0.18, "#bae6fd");
      drawDirArrow(ctx, cx + right.dx * tile * 0.16, cy + right.dy * tile * 0.16, right, tile * 0.16, "#7dd3fc");
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.18))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("ROZ", cx, py + tile * 0.24);
      if (b.bufferItem) {
        const itemColor = ITEMS[b.bufferItem]?.color || "#facc15";
        const bob = Math.sin(animationTime * 6) * tile * 0.025;
        ctx.fillStyle = itemColor;
        ctx.beginPath(); ctx.roundRect(cx - tile * 0.11, cy - tile * 0.11 + bob, tile * 0.22, tile * 0.22, tile * 0.04); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1; ctx.stroke();
      }
      // Actual item movement remains visible on belts without extra diagnostic pulses.
      if (b.splitFilter) {
        ctx.fillStyle = "#fde68a";
        ctx.font = `800 ${Math.max(7, Math.floor(tile * 0.13))}px system-ui, sans-serif`;
        ctx.fillText("FIL", cx, py + tile * 0.78);
      }
    } else if (b.type === "merger") {
      const dir = b.dir || { dx: 1, dy: 0 };
      ctx.fillStyle = "rgba(59, 7, 100, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#c084fc";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);

      drawDirArrow(ctx, cx + dir.dx * tile * 0.14, cy + dir.dy * tile * 0.14, dir, tile * 0.2, "#f3e8ff");
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.18))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("ZLU", cx, py + tile * 0.24);
      if (b.bufferItem) {
        const itemColor = ITEMS[b.bufferItem]?.color || "#facc15";
        const bob = Math.sin(animationTime * 6 + 1) * tile * 0.025;
        ctx.fillStyle = itemColor;
        ctx.beginPath(); ctx.roundRect(cx - tile * 0.11, cy - tile * 0.11 + bob, tile * 0.22, tile * 0.22, tile * 0.04); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1; ctx.stroke();
      }
      // Keep splitter/merger sprites clean; belt cargo shows the real material flow.
    } else if (b.type === "logistics_office") {
      ctx.fillStyle = "rgba(120, 53, 15, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#fbbf24";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = Math.max(1, tile * 0.045);
      ctx.beginPath();
      ctx.moveTo(px + tile * 0.22, cy);
      ctx.lineTo(px + tile * 0.78, cy);
      ctx.moveTo(cx, py + tile * 0.22);
      ctx.lineTo(cx, py + tile * 0.78);
      ctx.stroke();
      const beaconPulse=.45+.55*Math.sin(animationTime*4.5);
      ctx.fillStyle="#fef3c7";ctx.globalAlpha=beaconPulse;
      ctx.beginPath();ctx.arc(cx,py+tile*.16,tile*.055,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      ctx.strokeStyle="rgba(253,230,138,.45)";ctx.lineWidth=Math.max(1,tile*.02);
      ctx.beginPath();ctx.arc(cx,py+tile*.16,tile*(.1+beaconPulse*.05),0,Math.PI*2);ctx.stroke();
      ctx.fillStyle = "#fef3c7";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.16))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("LOG", cx, py + tile * 0.88);
    } else if (b.type === "recreation_hub") {
      ctx.fillStyle = "rgba(76, 29, 149, 0.88)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#c4b5fd";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.save();ctx.translate(cx,cy-tile*.04);ctx.rotate(animationTime*.9);
      ctx.strokeStyle="#ede9fe";ctx.lineWidth=Math.max(1.5,tile*.045);
      ctx.beginPath();ctx.arc(0,0,tile*.19,-Math.PI*.78,Math.PI*.78);ctx.stroke();
      ctx.strokeStyle="rgba(221,214,254,.48)";ctx.lineWidth=Math.max(1,tile*.025);
      ctx.beginPath();ctx.arc(0,0,tile*.28,Math.PI*.15,Math.PI*1.35);ctx.stroke();
      ctx.fillStyle="#ede9fe";ctx.globalAlpha=.5+.5*Math.sin(animationTime*3);
      ctx.beginPath();ctx.arc(0,0,tile*.055,0,Math.PI*2);ctx.fill();ctx.restore();ctx.globalAlpha=1;
      ctx.fillStyle = "#ede9fe";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.15))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("RELAX", cx, py + tile * 0.9);
    } else if (b.type === "clinic") {
      ctx.fillStyle = "rgba(136, 19, 55, 0.88)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#fb7185";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      const medPulse=.72+.28*Math.sin(animationTime*3.6);
      ctx.fillStyle="#ffe4e6";ctx.globalAlpha=medPulse;
      ctx.fillRect(cx-tile*.09,cy-tile*.27,tile*.18,tile*.54);
      ctx.fillRect(cx-tile*.27,cy-tile*.09,tile*.54,tile*.18);ctx.globalAlpha=1;
      ctx.fillStyle="#fff1f2";ctx.beginPath();ctx.arc(cx,cy-tile*.32,tile*.045,0,Math.PI*2);ctx.fill();
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.16))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("MED", cx, py + tile * 0.9);
    } else if (b.type === "habitat_dome") {
      // Obytná kupola: vrstvený prstenec, sklenená strecha a obytné svetlá.
      ctx.fillStyle = "rgba(8,47,73,.96)";
      ctx.beginPath(); ctx.roundRect(px+3,py+3,tile-6,tile-6,tile*.14); ctx.fill();
      ctx.strokeStyle = isSelected ? "#fff" : "#67e8f9"; ctx.lineWidth = isSelected ? 2.8 : 1.8; ctx.stroke();
      ctx.fillStyle = "rgba(103,232,249,.22)";
      ctx.beginPath(); ctx.ellipse(cx,cy-tile*.03,tile*.34,tile*.27,0,Math.PI,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#cffafe"; ctx.lineWidth = Math.max(1.5,tile*.045);
      ctx.beginPath(); ctx.ellipse(cx,cy-tile*.03,tile*.34,tile*.27,0,Math.PI,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx-tile*.34,cy-tile*.03); ctx.lineTo(cx+tile*.34,cy-tile*.03); ctx.stroke();
      for(let i=0;i<3;i++){const light=.45+.55*Math.sin(animationTime*3+i*1.7);ctx.fillStyle="#a5f3fc";ctx.globalAlpha=light;ctx.beginPath();ctx.arc(px+tile*(.27+i*.23),py+tile*.73,tile*.035,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
      ctx.fillStyle = "#ecfeff"; ctx.font = `800 ${Math.max(7,Math.floor(tile*.12))}px system-ui,sans-serif`; ctx.textAlign="center"; ctx.fillText("HAB",cx,py+tile*.91);
    } else if (b.type === "greenhouse") {
      ctx.fillStyle = "rgba(54, 83, 20, 0.88)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#a3e635";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      const sway=Math.sin(animationTime*2.2+cx*.02)*tile*.035;
      ctx.strokeStyle="rgba(217,249,157,.9)";ctx.lineWidth=Math.max(1,tile*.035);
      ctx.beginPath();ctx.moveTo(px+tile*.2,py+tile*.72);ctx.quadraticCurveTo(cx-sway,py+tile*.34,cx-sway,py+tile*.2);
      ctx.moveTo(px+tile*.8,py+tile*.72);ctx.quadraticCurveTo(cx+sway,py+tile*.34,cx+sway,py+tile*.2);ctx.stroke();
      ctx.fillStyle="#bef264";ctx.beginPath();
      ctx.ellipse(cx-tile*.14-sway,cy+tile*.12,tile*.07,tile*.045,-.35,0,Math.PI*2);
      ctx.ellipse(cx+tile*.14+sway,cy+tile*.12,tile*.07,tile*.045,.35,0,Math.PI*2);ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.17))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("SKL", cx, py + tile * 0.88);
    } else if (b.type === "storage") {
      const total = Object.values(b.storage || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      ctx.fillStyle = "rgba(17, 94, 89, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "#2dd4bf";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);

      drawDirArrow(ctx, cx, cy + tile * 0.18, b.dir, tile * 0.16, "#ccfbf1");
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.18))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("SKL", cx, py + tile * 0.24);
      ctx.font = `700 ${Math.max(8, Math.floor(tile * 0.19))}px system-ui, sans-serif`;
      ctx.fillText(`${total}`, cx, py + tile * 0.54);
      const fill=Math.max(0,Math.min(1,total/100));
      ctx.fillStyle="#0f2e35";ctx.fillRect(px+tile*.16,py+tile*.72,tile*.68,tile*.08);
      ctx.fillStyle="#5eead4";ctx.globalAlpha=.75+.25*Math.sin(animationTime*2.5);
      ctx.fillRect(px+tile*.16,py+tile*.72,tile*.68*fill,tile*.08);ctx.globalAlpha=1;
    } else {
      const productionMachine = ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"].includes(b.type);
      if (productionMachine) {
        const machineStatus = getMachineOperationalStatus(state, b);
        drawProductionMachine(ctx, b.type, px, py, tile, def.color, isSelected, animationTime, b.dir, { w: b.w || 2, h: b.h || 2 }, machineStatus);
        if (["smelter", "refinery", "assembler"].includes(b.type)) {
          // Detailed flow diagnostics remain available in management, not over the world view.
        }
        if (b.type === "miner") {
          const deposit = (state.deposits || []).find((item) => item.x === b.x && item.y === b.y);
          drawMinerExtractionOverlay(ctx, tile, b, deposit, animationTime, machineStatus);
          // Mining activity remains visible without extra connection labels.
        }
      } else {
        ctx.fillStyle = def.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = isSelected ? "#ffffff" : "#e2e8f0";
        ctx.lineWidth = isSelected ? 2.8 : 1.5;
        ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
        if (b.type !== "generator") drawDirArrow(ctx, cx, cy, b.dir, tile * 0.22, "#0f172a");
      }

      const tag =
        b.type === "miner" ? "VRT"
        : b.type === "generator" ? "GEN"
        : b.type === "smelter" ? "PEC"
        : b.type === "refinery" ? "RAF"
        : b.type === "assembler" ? "LIS"
        : b.type === "nuclear_reactor" ? "JAD"
        : b.type === "greenhouse" ? "SKL"
        : b.type === "logistics_office" ? "LOG"
        : b.type.toUpperCase();
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.2))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(tag, cx, py + tile * 0.24);
    }
  }

  // Náhľad stavby / presunu
  const previewTile = state.hoverTile;
  const previewType = state.movingBuildingId
    ? state.placedBuildings.find((b) => b.id === state.movingBuildingId)?.type
    : state.selectedTool && state.selectedTool !== "move" && state.selectedTool !== "demolish"
    ? state.selectedTool
    : null;

  if (previewTile && previewType) {
    const movingBuilding = state.movingBuildingId
      ? state.placedBuildings.find((b) => b.id === state.movingBuildingId)
      : null;
    const previewDir = movingBuilding?.dir || state.buildDir || state.beltDir || { dx: 1, dy: 0 };
    const footprint = movingBuilding
      ? { w: Math.max(1, Number(movingBuilding.w) || 1), h: Math.max(1, Number(movingBuilding.h) || 1) }
      : getBuildingFootprint(previewType, previewDir);
    const valid = canPlaceBuilding(state, previewType, previewTile.x, previewTile.y, state.movingBuildingId, previewDir);
    const px = previewTile.x * tile;
    const py = previewTile.y * tile;
    const previewWidth = footprint.w * tile;
    const previewHeight = footprint.h * tile;
    ctx.fillStyle = valid ? "rgba(34, 197, 94, 0.22)" : "rgba(239, 68, 68, 0.22)";
    ctx.fillRect(px + 2, py + 2, previewWidth - 4, previewHeight - 4);
    ctx.strokeStyle = valid ? "#4ade80" : "#f87171";
    ctx.lineWidth = Math.max(1.5, tile * 0.045);
    ctx.setLineDash([Math.max(3, tile * 0.12), Math.max(2, tile * 0.07)]);
    ctx.strokeRect(px + 2, py + 2, previewWidth - 4, previewHeight - 4);
    ctx.setLineDash([]);
    for (let ox = 1; ox < footprint.w; ox++) {
      ctx.beginPath();
      ctx.moveTo(px + ox * tile, py + 3);
      ctx.lineTo(px + ox * tile, py + previewHeight - 3);
      ctx.strokeStyle = valid ? "rgba(74, 222, 128, 0.5)" : "rgba(248, 113, 113, 0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (let oy = 1; oy < footprint.h; oy++) {
      ctx.beginPath();
      ctx.moveTo(px + 3, py + oy * tile);
      ctx.lineTo(px + previewWidth - 3, py + oy * tile);
      ctx.stroke();
    }
    const previewSpriteIndex = getBuildingSpriteIndex(previewType);
    if (previewSpriteIndex !== null && previewSpriteIndex > 0 && buildingAtlasImage?.complete && buildingAtlasImage.naturalWidth) {
      const previewAngle = getBuildingRenderRotation(previewDir);
      ctx.save();
      ctx.globalAlpha = 0.42;
      if (previewAngle) {
        ctx.translate(px + previewWidth / 2, py + previewHeight / 2);
        ctx.rotate(previewAngle);
        ctx.translate(-(px + previewWidth / 2), -(py + previewHeight / 2));
      }
      drawBuildingAtlasSprite(ctx, previewSpriteIndex, px - tile * 0.48, py - tile * 0.86, tile * 1.96, tile * 1.96);
      ctx.restore();
    }
    drawDirArrow(ctx, px + previewWidth / 2, py + previewHeight / 2, previewDir, tile * 0.25, "#ffffff");
    ctx.fillStyle = valid ? "#bbf7d0" : "#fecaca";
    ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.17))}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`${footprint.w}×${footprint.h}`, px + 5, py + Math.max(11, tile * 0.22));
  } else if (previewTile && state.selectedTool === "demolish") {
    const targetB = getBuildingAt(state, previewTile.x, previewTile.y);
    const px = previewTile.x * tile;
    const py = previewTile.y * tile;
    ctx.fillStyle = targetB && typeof targetB === "object" ? "rgba(239, 68, 68, 0.3)" : "rgba(148, 163, 184, 0.15)";
    ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
  }

  const nowSec = animationTime;
  const drawEngineerAvatar = (x, y, opts) => {
    const {
      fillColor,
      strokeColor,
      dirX = 1,
      dirY = 0,
      facingKey = null,
      animState = "idle",
      mineProgress = 0,
      label = "",
      statusLabel = "",
      isBot = false,
      robotProfile = null,
      workProfile = null
    } = opts;
    const phase = nowSec * 14;
    const isWalking = animState === "walk";
    const isWorking = animState === "mine" || animState === "work";
    const workPulse = isWorking ? Math.sin(nowSec * 18) : 0;
    const cx = x * tile;
    const unit = getCharacterVisualUnit(tile, isBot);
    const smoothedDirection = getSmoothedAvatarDirection(facingKey, dirX, dirY, nowSec);
    const facing = getAvatarFacingPose(smoothedDirection.x, smoothedDirection.y);
    const walkMotion = getAvatarWalkMotion(phase, facing, unit, isBot);
    const walkBob = isWalking ? Math.sin(phase * 2) * unit * 0.045 : 0;
    const cy = y * tile + walkBob;
    const faceX = facing.faceX * unit;
    const faceY = facing.faceY * unit;

    // Tieň zostáva ukotvený na teréne, zatiaľ čo končatiny sa animujú nad ním.
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(cx, y * tile + unit * 1.12, unit * 0.95, unit * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    if (facing.mirrorX) ctx.scale(-1, 1);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Batoh a nohy sú vykreslené za trupom.
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1, tile * 0.035);
    ctx.beginPath();
    ctx.roundRect(-unit * 0.72, -unit * 0.28, unit * 0.42, unit * 0.9, unit * 0.12);
    ctx.fill();
    ctx.stroke();

    const strideX = isWalking ? walkMotion.strideX : 0;
    const strideY = isWalking ? walkMotion.strideY : 0;
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = unit * 0.29;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.2, unit * 0.43);
    ctx.lineTo(-unit * 0.22 + strideX, unit * 1.02 + strideY);
    ctx.moveTo(unit * 0.2, unit * 0.43);
    ctx.lineTo(unit * 0.22 - strideX, unit * 1.02 - strideY);
    ctx.stroke();
    if (isBot) {
      // Kĺbové kryty a členkové servá robia robotické nohy čitateľné aj pri malom zoome.
      ctx.fillStyle = "#94a3b8"; ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = Math.max(1, tile * 0.018);
      ctx.beginPath();
      ctx.arc(-unit * 0.22 + strideX, unit * 0.73 + strideY * 0.55, unit * 0.105, 0, Math.PI * 2);
      ctx.arc(unit * 0.22 - strideX, unit * 0.73 - strideY * 0.55, unit * 0.105, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = unit * 0.11;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.22 + strideX, unit * 1.02 + strideY);
    ctx.lineTo(-unit * 0.42 + strideX, unit * 1.04 + strideY);
    ctx.moveTo(unit * 0.22 - strideX, unit * 1.02 - strideY);
    ctx.lineTo(unit * 0.02 - strideX, unit * 1.04 - strideY);
    ctx.stroke();
    if (isBot) {
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = Math.max(1, tile * 0.022);
      for (const kneeX of [-unit * 0.22 + strideX * 0.5, unit * 0.22 - strideX * 0.5]) {
        ctx.beginPath(); ctx.arc(kneeX, unit * 0.72, unit * 0.105, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(-unit * 0.49 + strideX, unit * 0.98 + strideY, unit * 0.24, unit * 0.13);
      ctx.fillRect(unit * 0.02 - strideX, unit * 0.98 - strideY, unit * 0.24, unit * 0.13);
    }

    // Hrudný pancier a farebný identifikačný panel.
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.2, tile * 0.045);
    ctx.beginPath();
    ctx.roundRect(-unit * 0.48, -unit * 0.48, unit * 0.96, unit * 1.02, unit * 0.2);
    ctx.fill();
    ctx.stroke();
    if (isBot && robotProfile) {
      // Robotický pracovník má vrstvený hrudný pancier a čitateľný profesijný panel.
      ctx.fillStyle = robotProfile.panel;
      ctx.strokeStyle = robotProfile.accent;
      ctx.lineWidth = Math.max(1, tile * 0.026);
      ctx.beginPath();
      ctx.roundRect(-unit * 0.34, -unit * 0.25, unit * 0.68, unit * 0.48, unit * 0.08);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = robotProfile.accent;
      ctx.fillRect(-unit * 0.23, -unit * 0.16, unit * 0.46, unit * 0.055);
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(nowSec * 4 + x * 0.7 + y * 0.4);
      ctx.fillRect(-unit * 0.2, unit * 0.08, unit * 0.4, unit * 0.045);
      ctx.globalAlpha = 1;
    }
    if (facing.backFacing) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-unit * 0.25, -unit * 0.2, unit * 0.5, unit * 0.42);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = Math.max(1, tile * 0.025);
      ctx.beginPath();
      ctx.moveTo(-unit * 0.16, -unit * 0.12);
      ctx.lineTo(unit * 0.16, -unit * 0.12);
      ctx.moveTo(-unit * 0.16, unit * 0.02);
      ctx.lineTo(unit * 0.16, unit * 0.02);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(-unit * 0.23, -unit * 0.12, unit * 0.46, unit * 0.28);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(-unit * 0.1, unit * 0.28, unit * 0.2, unit * 0.07);
    }

    // Ramená: pri práci sa predná ruka zdvihne ako pri obsluhe nástroja.
    const armSwingX = isWalking ? walkMotion.armSwingX : 0;
    const armSwingY = isWalking ? walkMotion.armSwingY : 0;
    const botArmSwingX = isWalking ? walkMotion.botArmSwingX : 0;
    const botArmSwingY = isWalking ? walkMotion.botArmSwingY : 0;
    const toolLift = isWorking ? unit * (0.25 + workPulse * 0.13) : 0;
    const leftHandX = -unit * 0.62 - armSwingX - botArmSwingX;
    const leftHandY = unit * 0.22 + armSwingY - botArmSwingY;
    const rightHandX = unit * 0.62 + armSwingX + botArmSwingX;
    const rightHandY = unit * 0.18 - armSwingY + botArmSwingY - toolLift;
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = unit * 0.25;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.4, -unit * 0.28);
    ctx.lineTo(leftHandX, leftHandY);
    ctx.moveTo(unit * 0.4, -unit * 0.28);
    ctx.lineTo(rightHandX, rightHandY);
    ctx.stroke();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1, tile * 0.035);
    ctx.beginPath();
    ctx.arc(leftHandX, leftHandY, unit * 0.11, 0, Math.PI * 2);
    ctx.arc(rightHandX, rightHandY, unit * 0.11, 0, Math.PI * 2);
    ctx.stroke();

    // Helma s priezorom orientovaným podľa smeru pohybu.
    ctx.fillStyle = "#dbeafe";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.2, tile * 0.045);
    ctx.beginPath();
    ctx.arc(0, -unit * 0.62, unit * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha *= facing.visorAlpha;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(unit * 0.08 + faceX, -unit * 0.62 + faceY, unit * (facing.horizontalWeight > 0.72 ? 0.19 : 0.24), unit * 0.2, 0, -Math.PI * 0.85, Math.PI * 0.85);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = Math.max(1, tile * 0.025);
    ctx.beginPath();
    ctx.moveTo(unit * 0.02 + faceX * 0.45, -unit * 0.76 + faceY);
    ctx.lineTo(unit * 0.2 + faceX, -unit * 0.69 + faceY);
    ctx.stroke();
    ctx.restore();
    if (isBot) {
      ctx.strokeStyle="#cbd5e1";ctx.lineWidth=Math.max(1,tile*.028);
      ctx.beginPath();ctx.moveTo(-unit*.08,-unit*.92);ctx.lineTo(-unit*.16,-unit*1.18);ctx.stroke();
      ctx.fillStyle=fillColor;ctx.beginPath();ctx.arc(-unit*.16,-unit*1.2,unit*.09,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#38bdf8";ctx.beginPath();ctx.arc(-unit*.16,-unit*.62,unit*.055,0,Math.PI*2);ctx.arc(unit*.24,-unit*.62,unit*.055,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#0f172a";ctx.fillRect(-unit*.12,unit*.02,unit*.24,unit*.09);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = Math.max(1, tile * 0.02);
      ctx.beginPath(); ctx.moveTo(unit * 0.34, -unit * 0.72); ctx.lineTo(unit * 0.55, -unit * 0.98); ctx.stroke();
      ctx.fillStyle = robotProfile?.accent || fillColor;
      ctx.globalAlpha = 0.55 + 0.4 * Math.sin(nowSec * 5 + x);
      ctx.beginPath(); ctx.arc(unit * 0.57, -unit * 1.0, unit * 0.075, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      // Servopohon na ramenách a pulzujúci hrudný indikátor podľa pracovného cyklu.
      ctx.fillStyle="#94a3b8";ctx.strokeStyle="#e2e8f0";ctx.lineWidth=Math.max(1,tile*.018);
      ctx.beginPath();ctx.arc(leftHandX,leftHandY,unit*.14,0,Math.PI*2);ctx.arc(rightHandX,rightHandY,unit*.14,0,Math.PI*2);ctx.fill();ctx.stroke();
      const workToolMotion = isBot && isWorking
        ? getRobotWorkAnimationProfile(workProfile || robotProfile, nowSec)
        : null;
      if (workToolMotion?.active && robotProfile) {
        // Nástroj sa animuje iba počas skutočnej pracovnej činnosti.
        const activeTool = workToolMotion.tool;
        const toolX = rightHandX;
        const toolY = rightHandY;
        ctx.save();
        ctx.translate(toolX, toolY);
        ctx.rotate(workToolMotion.rotation);
        ctx.strokeStyle = workProfile?.color || robotProfile.accent;
        ctx.fillStyle = robotProfile.panel;
        ctx.lineWidth = Math.max(1, tile * 0.035);
        if (activeTool === "drill") {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * workToolMotion.reach, 0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(unit * (workToolMotion.reach - 0.12), -unit * 0.12); ctx.lineTo(unit * workToolMotion.reach, 0); ctx.lineTo(unit * (workToolMotion.reach - 0.12), unit * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (activeTool === "wrench") {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * workToolMotion.reach * 0.72, 0); ctx.stroke();
          ctx.beginPath(); ctx.arc(unit * workToolMotion.reach * 0.82, 0, unit * 0.13, -Math.PI * 0.78, Math.PI * 0.78); ctx.stroke();
        } else if (activeTool === "welder") {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * 0.3, unit * 0.08); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(unit * 0.34, -unit * 0.12); ctx.lineTo(unit * 0.34, unit * 0.12); ctx.moveTo(unit * 0.24, 0); ctx.lineTo(unit * 0.44, 0); ctx.stroke();
        } else if (activeTool === "scanner" || activeTool === "survey_scanner") {
          ctx.beginPath(); ctx.arc(unit * 0.18, 0, unit * (activeTool === "survey_scanner" ? 0.22 : 0.16), -1.1, 1.1); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * 0.32, 0); ctx.stroke();
          if (activeTool === "survey_scanner") {
            ctx.globalAlpha = 0.45;
            ctx.beginPath(); ctx.arc(unit * 0.18, 0, unit * 0.3, -0.75, 0.75); ctx.stroke();
            ctx.globalAlpha = 1;
          }
        } else if (activeTool === "medical") {
          ctx.fillRect(unit * 0.08, -unit * 0.14, unit * 0.28, unit * 0.28);
          ctx.strokeRect(unit * 0.08, -unit * 0.14, unit * 0.28, unit * 0.28);
          ctx.strokeStyle = "#fff1f2"; ctx.lineWidth = Math.max(1.5, tile * 0.045);
          ctx.beginPath(); ctx.moveTo(unit * 0.22, -unit * 0.08); ctx.lineTo(unit * 0.22, unit * 0.08); ctx.moveTo(unit * 0.14, 0); ctx.lineTo(unit * 0.3, 0); ctx.stroke();
        } else if (activeTool === "cargo") {
          ctx.fillRect(unit * 0.08, -unit * 0.1, unit * 0.28, unit * 0.2);
          ctx.strokeRect(unit * 0.08, -unit * 0.1, unit * 0.28, unit * 0.2);
          ctx.beginPath(); ctx.moveTo(unit * 0.22, -unit * 0.1); ctx.lineTo(unit * 0.22, unit * 0.1); ctx.stroke();
        } else if (activeTool === "signal") {
          ctx.beginPath(); ctx.arc(unit * 0.08, 0, unit * 0.12, -1.2, 1.2); ctx.stroke();
          ctx.beginPath(); ctx.arc(unit * 0.08, 0, unit * 0.24, -1.2, 1.2); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * 0.32, -unit * 0.08); ctx.lineTo(unit * 0.32, unit * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      const botPulse = 0.5 + 0.5 * Math.sin(nowSec * (animState === "mine" ? 16 : 5) + (facingKey ? 1 : 0));
      ctx.fillStyle = animState === "mine" ? "#fbbf24" : fillColor;
      ctx.globalAlpha = 0.55 + botPulse * 0.45;
      ctx.beginPath();ctx.arc(0,unit*.16,unit*(.075+botPulse*.025),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      ctx.strokeStyle="#64748b";ctx.lineWidth=Math.max(1,tile*.02);
      ctx.beginPath();ctx.moveTo(-unit*.34,-unit*.08);ctx.lineTo(-unit*.2,-unit*.08);ctx.moveTo(unit*.2,-unit*.08);ctx.lineTo(unit*.34,-unit*.08);ctx.stroke();

    }

    if (mineProgress > 0) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = Math.max(2, tile * 0.07);
      ctx.beginPath();
      ctx.arc(0, -unit * 0.08, unit * 1.22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * mineProgress);
      ctx.stroke();
    }
    ctx.restore();

    if (label) {
      const fontSize = Math.max(9, Math.floor(tile * 0.22));
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
      const textW = ctx.measureText(label).width + 10;
      const boxH = fontSize + 6;
      const tagX = cx - textW / 2;
      const tagY = cy - unit * 1.15 - boxH - 5;
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fillRect(tagX, tagY, textW, boxH);
      ctx.strokeStyle = fillColor;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tagX, tagY, textW, boxH);
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx, tagY + boxH / 2 + 0.5);
      if (statusLabel) {
        const statusFont = Math.max(8, Math.floor(tile * 0.16));
        ctx.font = `800 ${statusFont}px system-ui, sans-serif`;
        const statusW = ctx.measureText(statusLabel).width + 10;
        const statusH = statusFont + 5;
        const statusX = cx - statusW / 2;
        const statusY = tagY + boxH + 2;
        ctx.fillStyle = statusLabel === "PRACUJE" ? "rgba(20,83,45,.94)" : "rgba(30,41,59,.94)";
        ctx.fillRect(statusX, statusY, statusW, statusH);
        ctx.strokeStyle = statusLabel === "PRACUJE" ? "#4ade80" : "#64748b";
        ctx.strokeRect(statusX, statusY, statusW, statusH);
        ctx.fillStyle = "#f8fafc";
        ctx.font = `700 ${statusFont}px system-ui, sans-serif`;
        ctx.fillText(statusLabel, cx, statusY + statusH / 2 + 0.5);
      }
      ctx.textBaseline = "alphabetic";
    }
  };

  // Drony majú vlastnú čitateľnú siluetu a pohybujú sa medzi skutočným zdrojom a cieľom.
  const hubPoint = {
    x: (state.hub?.x || 10) + (state.hub?.w || 2) / 2,
    y: (state.hub?.y || 8) + (state.hub?.h || 2) / 2
  };
  const drawDroneAvatar = (x, y, name, mode, phase, statusLabel = "", cargo = null, flight = null) => {
    const cx = x * tile;
    const bobScale = Number.isFinite(Number(flight?.bobScale)) ? Number(flight.bobScale) : 1;
    const cy = y * tile + Math.sin(animationTime * 5 + phase) * tile * 0.055 * bobScale;
    const droneSize = getDroneVisualDimensions(tile);
    const bodyW = droneSize.bodyWidth;
    const bodyH = droneSize.bodyHeight;
    const rotor = Math.sin(animationTime * 18 + phase) * tile * 0.12 * bobScale;
    const rotorSpeed = Number.isFinite(Number(flight?.rotorSpeed)) ? Number(flight.rotorSpeed) : 20;
    const visual = getDroneVisualProfile(mode);
    const droneColor = visual.color;
    const hoverPulse = 0.5 + 0.5 * Math.sin(animationTime * 6 + phase);
    const cargoSwing = Math.sin(animationTime * 7 + phase) * tile * 0.035;
    ctx.save();
    ctx.globalAlpha = Number.isFinite(Number(flight?.shadowOpacity)) ? Number(flight.shadowOpacity) : 0.28;
    ctx.fillStyle = "#020617";
    ctx.beginPath();
    const groundY = (y + (Number(flight?.altitude) || 0)) * tile + tile * 0.2;
    const shadowScale = Number.isFinite(Number(flight?.shadowScale)) ? Number(flight.shadowScale) : 1;
    ctx.ellipse(cx, groundY, bodyW * 1.1 * shadowScale, tile * 0.09 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = droneColor;
    ctx.lineWidth = Math.max(1.5, tile * 0.045);
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.8, cy - bodyH * 0.25);
    ctx.lineTo(cx - bodyW * 1.25, cy - bodyH * 0.95 - rotor);
    ctx.moveTo(cx + bodyW * 0.8, cy - bodyH * 0.25);
    ctx.lineTo(cx + bodyW * 1.25, cy - bodyH * 0.95 + rotor);
    ctx.stroke();
    // Rotor heads spin independently; this remains a cheap canvas animation.
    for (const side of [-1, 1]) {
      const rotorX = cx + side * bodyW * 1.25;
      const rotorY = cy - bodyH * .95 + side * rotor;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.arc(rotorX,rotorY,droneSize.rotorRadius,0,Math.PI*2); ctx.fill();
      ctx.save(); ctx.translate(rotorX,rotorY); ctx.rotate(animationTime*rotorSpeed+phase);
      ctx.strokeStyle = droneColor; ctx.lineWidth = Math.max(1,tile*.025);
      const bladeSpan = droneSize.rotorRadius * 1.7;
      ctx.beginPath(); ctx.moveTo(-bladeSpan,0); ctx.lineTo(bladeSpan,0); ctx.moveTo(0,-bladeSpan); ctx.lineTo(0,bladeSpan); ctx.stroke();
      ctx.globalAlpha = 0.18 + hoverPulse * 0.16;
      ctx.beginPath(); ctx.ellipse(0,0,droneSize.rotorRadius*2.3,droneSize.rotorRadius*0.8,animationTime*8+phase,0,Math.PI*2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = visual.shell;
    ctx.strokeStyle = droneColor;
    ctx.lineWidth = Math.max(1.2, tile * 0.04);
    ctx.beginPath();
    ctx.roundRect(cx - bodyW, cy - bodyH, bodyW * 2, bodyH * 1.8, bodyH * 0.55);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.ellipse(cx + bodyW * 0.24, cy + bodyH * 0.25, bodyW * 0.3, bodyH * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx + bodyW * 0.32, cy + bodyH * 0.25, Math.max(1, tile * 0.025), 0, Math.PI * 2);
    ctx.fill();
    if (visual.cargo) {
      const cargoY = cy + bodyH * 0.78 + cargoSwing;
      ctx.strokeStyle = "#dbeafe"; ctx.lineWidth = Math.max(1,tile*.025);
      ctx.beginPath(); ctx.moveTo(cx,cy+bodyH*.68); ctx.lineTo(cx,cargoY); ctx.stroke();
      ctx.fillStyle = cargo.color; ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = Math.max(1,tile*.025);
      ctx.beginPath(); ctx.roundRect(cx-bodyW*.48,cargoY,bodyW*.96,bodyH*.48,tile*.025); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(cx-bodyW*.34,cargoY+bodyH*.08,bodyW*.68,Math.max(1,bodyH*.07));
      ctx.strokeStyle = "#78350f"; ctx.beginPath(); ctx.moveTo(cx,cargoY+bodyH*.08); ctx.lineTo(cx,cargoY+bodyH*.4); ctx.stroke();
      ctx.fillStyle = "#fff7ed"; ctx.font = `800 ${Math.max(6, Math.floor(tile * 0.085))}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(cargo.itemId || "").slice(0, 5).toUpperCase(), cx, cargoY + bodyH * 0.24);
    } else {
      const toolY = cy + bodyH * 1.18;
      ctx.strokeStyle = "#f0f9ff"; ctx.lineWidth = Math.max(1,tile*.025);
      ctx.beginPath(); ctx.moveTo(cx,cy+bodyH*.78); ctx.lineTo(cx,toolY); ctx.stroke();
      ctx.fillStyle = "#67e8f9"; ctx.beginPath(); ctx.arc(cx,toolY,tile*(.04+hoverPulse*.018),0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#cffafe"; ctx.globalAlpha = hoverPulse; ctx.beginPath();
      for (let spark=0;spark<3;spark++){ const a=animationTime*9+phase+spark*Math.PI*2/3; const sx=cx+Math.cos(a)*tile*.11; const sy=toolY+Math.sin(a)*tile*.08; ctx.moveTo(sx-tile*.025,sy); ctx.lineTo(sx+tile*.025,sy); ctx.moveTo(sx,sy-tile*.025); ctx.lineTo(sx,sy+tile*.025); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = droneColor;
    ctx.lineWidth = Math.max(1, tile * 0.025);
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.45, cy - bodyH * 1.12 - rotor);
    ctx.lineTo(cx - bodyW * 1.55, cy - bodyH * 1.12 - rotor);
    ctx.moveTo(cx + bodyW * 0.45, cy - bodyH * 1.12 + rotor);
    ctx.lineTo(cx + bodyW * 1.55, cy - bodyH * 1.12 + rotor);
    ctx.stroke();
    const label = String(name || "Servisný dron");
    const fontSize = Math.max(8, Math.floor(tile * 0.17));
    ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
    const textW = ctx.measureText(label).width + 10;
    const boxH = fontSize + 6;
    const tagY = cy - tile * 0.62 - boxH;
    ctx.fillStyle = "rgba(5, 20, 32, 0.92)";
    ctx.fillRect(cx - textW / 2, tagY, textW, boxH);
    ctx.strokeStyle = droneColor;
    ctx.strokeRect(cx - textW / 2, tagY, textW, boxH);
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, tagY + boxH / 2);
    if (statusLabel) {
      const statusFont = Math.max(7, Math.floor(tile * 0.115));
      ctx.font = `800 ${statusFont}px system-ui, sans-serif`;
      const statusWidth = ctx.measureText(statusLabel).width + 8;
      ctx.fillStyle = "rgba(5, 20, 32, 0.84)";
      ctx.fillRect(cx - statusWidth / 2, tagY + boxH + 2, statusWidth, statusFont + 4);
      ctx.fillStyle = droneColor;
      ctx.fillText(statusLabel, cx, tagY + boxH + statusFont / 2 + 3);
    }
    ctx.textBaseline = "alphabetic";
    ctx.restore();
  };

  for (let index = 0; index < (state.drones?.units || []).length; index++) {
    const drone = state.drones.units[index];
    const route = getDroneRoutePoints(state, drone);
    const from = route.from;
    const to = route.to;
    const cycle = ((animationTime / 5.5 + index * 0.37) % 2);
    const returning = cycle > 1;
    const progress = returning ? 2 - cycle : cycle;
    const flight = getDroneFlightProfile(returning ? to : from, returning ? from : to, progress, returning ? "returning" : "outbound");
    const x = flight.x;
    const y = flight.y - flight.altitude;
    if (x < minTx - 2 || x > maxTx + 2 || y < minTy - 2 || y > maxTy + 2) continue;
    const battery = Math.max(0, Math.min(100, Number(drone.battery) || 0));
    const cargo = getDroneCargoVisualProfile(drone.mode, drone.itemId, flight.phase, battery);
    const statusLabel = battery < 5 ? "NABÍJA SA" : drone.mode === "repair" ? (flight.docked ? "SERVIS" : "LETÍ K STROJU") : (flight.docked ? "NAKLADÁ / VYKLADÁ" : cargo.loaded ? "PREVÁŽA NÁKLAD" : "VRACIA SA PRÁZDNY");
    drawDroneAvatar(x, y, drone.name, drone.mode, index * 1.7, statusLabel, cargo, flight);
  }

  // Kolonisti sú viditeľní priamo pri svojom pracovisku; nevyžadujú samostatné entity ani časovače.
  const colonists = state.colony?.colonists || [];
  const colonistLayoutSignature = [
    [state.hub,state.furnaceSite,state.expeditionPad,state.marketPost,state.launchPad].map((r) => r ? [r.x,r.y,r.w||1,r.h||1].join(":") : "-").join(","),
    (state.zones || []).map((z) => z.id + (z.unlocked ? "1" : "0")).join(","),
    (state.placedBuildings || []).map((b) => [b.id,b.x,b.y,b.w||1,b.h||1].join(":")).join("|")
  ].join("/");
  const professionColors = {
    botanist: "#86efac",
    miner: "#fbbf24",
    technician: "#67e8f9",
    engineer: "#c4b5fd",
    logistician: "#fbbf24",
    scout: "#fb7185",
    medic: "#fda4af",
    entertainer: "#c4b5fd"
  };
  const professionLabels = {
    botanist: "BOT",
    miner: "BAN",
    technician: "TECH",
    engineer: "INZ",
    logistician: "LOG",
    scout: "PR",
    medic: "MED",
    entertainer: "AN"
  };
  for (let index = 0; index < colonists.length; index++) {
    const colonist = colonists[index];
    const workplace = colonist.workBuildingId === "expedition_pad" ? state.expeditionPad : (state.placedBuildings || []).find((building) => building.id === colonist.workBuildingId);
    const home = state.hub || { x: 10, y: 8, w: 2, h: 2 };
    const homePoint = {
      x: home.x + home.w / 2 - 0.28 + (index % 2) * 0.56,
      y: home.y + home.h / 2 + 0.35 + (index % 3) * 0.12
    };
    const route = getColonistVisualRoute(state, colonist, home, workplace, colonistLayoutSignature);
    // Robotický pracovník používa trasu okolo prekážok, nie priamku cez stroje.
    const activity = getColonistActivityProfile(animationTime, index);
    const routeSample = sampleVisualRoute(route, activity.progress);
    const workerX = routeSample.x;
    const workerY = routeSample.y;
    if (workerX < minTx - 1 || workerX > maxTx + 1 || workerY < minTy - 1 || workerY > maxTy + 1) continue;
    const profession = colonist.profession || "botanist";
    const atWork = Boolean(workplace) && activity.atWork;
    const workAnimation = atWork ? "work" : workplace ? "walk" : "idle";
    const workProfile = atWork ? getBotWorkVisualProfile(profession, workplace.type) : null;
    const dx = routeSample.dx * activity.direction;
    const dy = routeSample.dy * activity.direction;
    drawEngineerAvatar(workerX, workerY, {
      fillColor: professionColors[profession] || "#cbd5e1",
      strokeColor: "#0f172a",
      dirX: dx,
      dirY: dy,
      facingKey: colonist,
      animState: workAnimation,
      label: `${colonist.name || "Kolonista " + (index + 1)} • ${professionLabels[profession] || "KOL"}`,
      statusLabel: workplace ? (atWork ? "PRACUJE" : "PRESUN") : "VOĽNÝ",
      robotProfile: getRobotVisualProfile(profession),
      isBot: true,
      workProfile
    });
  }

  // Trasa hráča je jemne vyznačená na zemi, aby bolo jasné, kam smeruje.
  if (Array.isArray(state.playerPath) && state.playerPath.length) {
    ctx.save();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.78)";
    ctx.fillStyle = "rgba(103, 232, 249, 0.88)";
    ctx.lineWidth = Math.max(2, tile * 0.045);
    ctx.setLineDash([tile * 0.16, tile * 0.12]);
    ctx.beginPath();
    ctx.moveTo(state.player.x * tile, state.player.y * tile);
    for (const point of state.playerPath) ctx.lineTo(point.x * tile, point.y * tile);
    ctx.stroke();
    ctx.setLineDash([]);
    const destination = state.playerPath[state.playerPath.length - 1];
    ctx.beginPath();
    ctx.arc(destination.x * tile, destination.y * tile, tile * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const rp = state.remotePlayer;
  if (rp && rp.active) {
    drawEngineerAvatar(rp.x, rp.y, {
      fillColor: "#f472b6",
      strokeColor: "#ffffff",
      dirX: rp.dirX ?? 1,
      dirY: rp.dirY ?? 0,
      facingKey: rp,
      animState: rp.animState || "idle",
      mineProgress: rp.mineProgress || 0,
      label: "SPOLUHRÁČ"
    });
  }

  const p = state.player;
  drawEngineerAvatar(p.x, p.y, {
    fillColor: "#38bdf8",
    strokeColor: "#f8fafc",
    dirX: p.dirX ?? 1,
    dirY: p.dirY ?? 0,
    facingKey: p,
    animState: p.animState || "idle",
    mineProgress: p.mineProgress || 0
  });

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

  // Jemná atmosféra sa viaže na bióm, v ktorom sa práve nachádza hráč.
  // Efekty sú kreslené priamo bez particle objektov alebo zásahu do simulácie.
  const playerRegion = getBiomeRegionAt(state.planetId, p.x, p.y);
  if (playerRegion?.biome && graphicsSettings.atmosphere !== false) {
    drawBiomeAtmosphere(ctx, playerRegion.biome, vw, vh, animationTime, state.environment?.weather || "clear");
    if (state.biomeEvents?.activeBiome === playerRegion.biome && Number(state.biomeEvents.activeRemaining) > 0) {
      drawBiomeFieldEventAtmosphere(ctx, playerRegion.biome, vw, vh, animationTime, Number(state.biomeEvents.activeRemaining));
    }
  }

  // Denný cyklus a počasie sú iba ľahká obrazovková vrstva; nemenia geometriu sveta.
  const environment = state.environment || { elapsed: 0, weather: "clear" };
  const daylight = getDaylight(environment);
  const nightAlpha = (1 - daylight) * 0.34;
  if (nightAlpha > 0.015) {
    ctx.fillStyle = `rgba(8, 15, 38, ${nightAlpha})`;
    ctx.fillRect(0, 0, vw, vh);
  }
  if (environment.weather === "rain" || environment.weather === "storm") {
    const storm = environment.weather === "storm";
    ctx.save();
    ctx.strokeStyle = storm ? "rgba(176, 205, 230, 0.34)" : "rgba(190, 220, 245, 0.23)";
    ctx.lineWidth = storm ? 1.6 : 1.1;
    const rainTime = Number(environment.elapsed) || 0;
    const drops = Math.min(42, Math.max(16, Math.floor(vw * vh / 26000)));
    for (let i = 0; i < drops; i++) {
      const seed = i * 97.31;
      const x = ((seed * 13 + rainTime * (storm ? 190 : 125)) % (vw + 50)) - 25;
      const y = ((seed * 29 + rainTime * (storm ? 330 : 245)) % (vh + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (storm ? 8 : 4), y + (storm ? 18 : 12));
      ctx.stroke();
    }
    ctx.restore();
    if (storm) {
      const lightning = getStormLightningProfile(rainTime);
      ctx.fillStyle = "rgba(24, 39, 61, 0.09)";
      ctx.fillRect(0, 0, vw, vh);
      if (lightning.flash > 0) {
        ctx.save();
        ctx.globalAlpha = lightning.flash * 0.2;
        ctx.fillStyle = "#d9efff";
        ctx.fillRect(0, 0, vw, vh);
        ctx.globalAlpha = lightning.flash * 0.9;
        ctx.strokeStyle = "#d8f2ff";
        ctx.lineWidth = Math.max(1.5, Math.min(4, vw * 0.003));
        ctx.shadowColor = "#8bdcff";
        ctx.shadowBlur = Math.max(8, vw * 0.035);
        const strikeX = vw * lightning.strikeX;
        const bolt = [
          [0, 0.04], [-0.025, 0.19], [0.018, 0.2], [-0.04, 0.39],
          [0.008, 0.35], [-0.018, 0.58]
        ];
        ctx.beginPath();
        bolt.forEach(([offset, y], index) => {
          const x = strikeX + offset * vw;
          const py = y * vh;
          if (index === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        });
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (environment.weather === "wind") {
    ctx.save();
    ctx.strokeStyle = "rgba(238, 199, 143, 0.14)";
    ctx.lineWidth = 1.2;
    const windTime = Number(environment.elapsed) || 0;
    for (let i = 0; i < 12; i++) {
      const y = ((i * 83 + windTime * 34) % (vh + 30)) - 15;
      const x = ((i * 149 + windTime * 82) % (vw + 100)) - 50;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 24 + (i % 3) * 10, y - 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ukazovateľ smeru a vzdialenosti na okraji obrazovky, ak je spoluhráč mimo záber
  if (rp && rp.active) {
    const rScreenX = ox + rp.x * tile;
    const rScreenY = oy + rp.y * tile;
    if (rScreenX < 18 || rScreenX > vw - 18 || rScreenY < 56 || rScreenY > vh - 76) {
      const cx = vw / 2;
      const cy = vh / 2;
      const dx = rScreenX - cx;
      const dy = rScreenY - cy;
      const ang = Math.atan2(dy, dx);
      const maxX = Math.max(40, vw / 2 - 42);
      const maxY = Math.max(40, vh / 2 - 84);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const scale = Math.min(
        Math.abs(cos) > 1e-4 ? maxX / Math.abs(cos) : Infinity,
        Math.abs(sin) > 1e-4 ? maxY / Math.abs(sin) : Infinity
      );
      const ix = cx + cos * scale;
      const iy = cy + sin * scale;
      const distTiles = Math.max(1, Math.round(Math.hypot(rp.x - p.x, rp.y - p.y)));
      const badgeLabel = `${distTiles}m`;

      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.beginPath();
      ctx.arc(ix, iy, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(ix + cos * 10, iy + sin * 10);
      ctx.rotate(ang);
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#fdf2f8";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeLabel, ix - cos * 3, iy - sin * 3);
      ctx.restore();
    }
  }

  const safeTop = Math.max(58, Number(state._hudSafeTop) || 76);
  const safeBottom = Math.max(76, Number(state._hudSafeBottom) || 96);
  const activeId = state.movingBuildingId || state.selectedBuildingId;
  // Contextové tlačidlá patria výhradne do Build Mode. V režime hrania
  // nesmú byť ani vykreslené, ani vložené do hit-test zoznamu.
  if (state.buildMode && activeId) {
    const b = state.placedBuildings.find((item) => item.id === activeId);
    if (b) {
      const rawBx = ox + (b.x + 0.5) * tile;
      const rawBy = oy + b.y * tile - 24;
      const bx = Math.max(98, Math.min(vw - 98, rawBx));
      const minY = safeTop + 22;
      const maxY = Math.max(minY, vh - safeBottom - 22);
      const by = rawBy < minY
        ? Math.min(maxY, oy + (b.y + 1) * tile + 26)
        : Math.min(maxY, rawBy);
      const buttons = [
        { id: "rotate", label: "↻", x: bx - 72, y: by, r: 20, bg: "#0284c7" },
        { id: "move_b", label: "✥", x: bx - 24, y: by, r: 20, bg: "#0369a1" },
        { id: "sell_b", label: "🗑", x: bx + 24, y: by, r: 20, bg: "#b91c1c" },
        { id: "confirm", label: "✓", x: bx + 72, y: by, r: 20, bg: "#15803d" }
      ];
      for (const btn of buttons) {
        floatingActionButtons.push(btn);
        ctx.fillStyle = btn.bg;
        ctx.beginPath();
        ctx.arc(btn.x, btn.y, btn.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "700 14px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(btn.label, btn.x, btn.y + 0.5);
      }
      ctx.textBaseline = "alphabetic";
    }
  } else if (state.buildMode && previewTile && previewType) {
    const rawBx = ox + (previewTile.x + 0.5) * tile;
    const rawBy = oy + previewTile.y * tile - 24;
    const bx = Math.max(54, Math.min(vw - 54, rawBx));
    const minY = safeTop + 22;
    const maxY = Math.max(minY, vh - safeBottom - 22);
    const by = rawBy < minY
      ? Math.min(maxY, oy + (previewTile.y + 1) * tile + 26)
      : Math.min(maxY, rawBy);
    const buttons = [
      { id: "rotate", label: "↻", x: bx - 26, y: by, r: 20, bg: "#0284c7" },
      { id: "confirm", label: "✓", x: bx + 26, y: by, r: 20, bg: "#15803d" }
    ];
    for (const btn of buttons) {
      floatingActionButtons.push(btn);
      ctx.fillStyle = btn.bg;
      ctx.beginPath();
      ctx.arc(btn.x, btn.y, btn.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(btn.label, btn.x, btn.y + 0.5);
    }
    ctx.textBaseline = "alphabetic";
  }
  // Záver kampane AETHEL-4: trvalý, ale nenápadný stavový banner.
  // Je vykreslený až nad svetom a nemení ovládanie ani simuláciu.
  if (state.planetCompleted) {
    const pulse = 0.5 + 0.5 * Math.sin(animationTime * 2.1);
    const panelW = Math.min(390, vw - 28);
    const panelH = 54;
    const panelX = (vw - panelW) / 2;
    const panelY = Math.max(12, safeTop - 48);
    ctx.save();
    ctx.fillStyle = "rgba(5, 24, 35, 0.92)";
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 9);
    ctx.fill();
    ctx.strokeStyle = `rgba(103, 232, 249, ${0.55 + pulse * 0.4})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#a5f3fc";
    ctx.font = "900 10px system-ui, sans-serif";
    ctx.fillText("AETHEL-4  •  MISIA DOKONČENÁ", vw / 2, panelY + 17);
    ctx.fillStyle = "#f0fdff";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText("Planéta bola úspešne obnovená", vw / 2, panelY + 37);
    ctx.restore();
  }

}
