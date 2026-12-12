import { drawTerrainTiles } from "./terrain-renderer.js?v=organic-world-surface-v5";
import { drawBiomeAtmosphere, drawBiomeFieldEventAtmosphere } from "./biome-renderer.js?v=atmosphere-import-1";
import { getBuildingRenderRotation } from "./machine-profiles.js";
import { getBuildingAtlasSpriteTransform } from "./visual-profiles.js?v=belt-square-elbow-v10";
export { getBuildingRenderRotation } from "./machine-profiles.js";
export { getBuildingAtlasSpriteTransform } from "./visual-profiles.js?v=belt-square-elbow-v10";


import { drawEngineerAvatarSprite } from "./character-renderer.js?v=robot-equipment-v1";
import { drawDroneAvatarSprite } from "./drone-renderer.js?v=robot-equipment-v2";
import { drawColonists, drawPlayerPath, drawPlayerAvatars } from "./actor-renderer.js";
import { drawWorldLayer } from "./world-layer-renderer.js?v=world-surface-layers-v1";
import { drawBuildPreview } from "./build-preview-renderer.js";
import { drawFogAndDiscovery } from "./fog-renderer.js";
import { drawWeatherOverlay } from "./weather-renderer.js";
import { MAP_SIZE, getTileSize } from "../Core/state.js";
import { BUILDINGS } from "../Data/buildings.js";
import { SMELTER_RECIPES as SMELTER_RECIPES_FOR_RENDER, REFINERY_RECIPES as REFINERY_RECIPES_FOR_RENDER, ASSEMBLER_RECIPES as ASSEMBLER_RECIPES_FOR_RENDER, ITEMS, LAUNCH_PHASES } from "../Data/items.js";
import { isPlayerPositionBlocked, getBuildingAt, canPlaceBuilding, getBuildingFootprint, getBiomeMiningMultiplier, isBuildingUnderLoad, getBuildingDurabilityMultiplier, EXPEDITION_MISSIONS } from "../Core/simulation.js?v=continuous-terrain-hazards-v1";
import { getActiveLaunchRequirement, getResearchMultiplier, getBuildingOutputPort } from "../Core/logistics.js";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";
import { getBiomeFieldEventVisualProfile } from "../Core/biome-events.js";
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
} from "./visual-profiles.js?v=belt-square-elbow-v10";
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
} from "./visual-profiles.js?v=belt-square-elbow-v10";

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
} from "./structure-renderer.js?v=special-geometry-v2";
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
} from "./structure-renderer.js?v=special-geometry-v2";

export function renderGame(ctx, state, vw, vh, graphicsSettings = {}) {
  const animationTime = Number.isFinite(state?._animationTime) ? state._animationTime : performance.now() * 0.001;
  const p = state.player;
  const rp = state.remotePlayer;
  const previewTile = state.hoverTile;
  const previewType = state.movingBuildingId
    ? state.placedBuildings?.find((building) => building.id === state.movingBuildingId)?.type
    : state.selectedTool && state.selectedTool !== "move" && state.selectedTool !== "demolish"
    ? state.selectedTool
    : null;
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

  drawTerrainTiles({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime });

  // One shared world-depth seam: actors behind the nearest structure are
  // painted first; foreground actors are painted after the building layer.
  const depthStructures = [
    ...(state.placedBuildings || []),
    ...[state.hub, state.furnaceSite, state.expeditionPad, state.marketPost, state.launchPad].filter(Boolean)
  ].map((building) => ({
    x: Number(building.x), y: Number(building.y),
    w: Math.max(1, Number(building.w) || 1), h: Math.max(1, Number(building.h) || 1)
  })).filter((building) => Number.isFinite(building.x) && Number.isFinite(building.y));
  const isForegroundActor = (worldY, worldX) => {
    let nearest = null, nearestDistance = Infinity;
    for (const building of depthStructures) {
      const dx = Math.max(building.x - worldX, 0, worldX - (building.x + building.w));
      const dy = Math.max(building.y - worldY, 0, worldY - (building.y + building.h));
      const distance = Math.hypot(dx, dy);
      if (distance < nearestDistance) { nearestDistance = distance; nearest = building; }
    }
    if (!nearest || nearestDistance > 2.4) return true;
    return worldY > nearest.y + nearest.h * 0.62;
  };
  drawColonists(ctx, state, tile, animationTime, minTx, maxTx, minTy, maxTy, (y, x) => !isForegroundActor(y, x));
  drawPlayerAvatars(ctx, state, tile, animationTime, (y, x) => !isForegroundActor(y, x));
  const drawDroneAvatar = (x, y, name, mode, phase, statusLabel = "", cargo = null, flight = null) =>
    drawDroneAvatarSprite(ctx, x, y, tile, animationTime, name, mode, phase, statusLabel, cargo, flight);
  const drawDrones = (foreground) => {
    for (let index = 0; index < (state.drones?.units || []).length; index++) {
    const drone = state.drones.units[index];
    const route = drone.qaRoute || getDroneRoutePoints(state, drone);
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
    if (isForegroundActor(flight.y, flight.x) === foreground) {
      drawDroneAvatar(x, y, drone.name, drone.mode, index * 1.7, statusLabel, cargo, { ...flight, tier: drone.visualTier || drone.level || drone.tier || drone.upgradeLevel || 1, dirX: to.x - from.x, dirY: to.y - from.y });
    }
    }
  };

  drawDrones(false);
  drawWorldLayer(ctx, state, tile, ox, oy, animationTime, minTx, maxTx, minTy, maxTy);
  drawBuildPreview(ctx, state, tile);
  drawColonists(ctx, state, tile, animationTime, minTx, maxTx, minTy, maxTy, isForegroundActor);
  drawPlayerPath(ctx, state, tile);
  drawPlayerAvatars(ctx, state, tile, animationTime, (y, x) => isForegroundActor(y, x));
  drawDrones(true);

  drawFogAndDiscovery(ctx, state, tile, animationTime, minTx, maxTx, minTy, maxTy);

  // Jemná atmosféra sa viaže na bióm, v ktorom sa práve nachádza hráč.
  // Efekty sú kreslené priamo bez particle objektov alebo zásahu do simulácie.
  const playerRegion = getBiomeRegionAt(state.planetId, p.x, p.y);
  if (playerRegion?.biome && graphicsSettings.atmosphere !== false) {
    drawBiomeAtmosphere(ctx, playerRegion.biome, vw, vh, animationTime, state.environment?.weather || "clear");
    if (state.biomeEvents?.activeBiome === playerRegion.biome && Number(state.biomeEvents.activeRemaining) > 0) {
      drawBiomeFieldEventAtmosphere(ctx, playerRegion.biome, vw, vh, animationTime, Number(state.biomeEvents.activeRemaining));
    }
  }

  drawWeatherOverlay(ctx, state.environment, vw, vh);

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
