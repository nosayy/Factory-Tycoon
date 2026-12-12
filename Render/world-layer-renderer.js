import { BUILDINGS } from "../Data/buildings.js";
import { ITEMS, LAUNCH_PHASES } from "../Data/items.js";
import { isTileUnlocked, getBiomeMiningMultiplier } from "../Core/simulation.js";
import { getBiomeRegionAt } from "../Data/planets.js";
import { getActiveLaunchRequirement, getResearchMultiplier } from "../Core/logistics.js";
import { getDepositVisualProfile, getDepositVisualRadius } from "./biome-profiles.js";
import { drawBiomeLandmark, drawOreDeposit } from "./biome-renderer.js";
import {
  drawRuinLandmark,
  drawRuinDiscoveryGroundSignal,
  drawHubPerimeter,
  drawHubStructure,
  drawFurnaceSiteStructure,
  drawExpeditionCenter,
  drawMarketPost,
  drawLaunchModuleStructure,
  drawBuildingGroundIdentity
} from "./structure-renderer.js?v=clean-building-ground-v2";
import {
  drawProductionMachine,
  drawMinerExtractionOverlay,
  drawDirArrow,
  drawSpriteMachineActivity,
  drawMachineStatusIndicator
} from "./machine-renderer.js";
import { drawBuildingAmbientAnimation } from "./building-animation-renderer.js";
import { drawBuildingAtlasSprite } from "./atlas-renderer.js";
import {
  getBuildingSpriteIndex,
  getBuildingSpriteBounds,
  getBuildingAtlasSpriteTransform,
  getBeltItemVisualPosition,
  getBeltTurnProfile,
  pickHudSafeLabelBox
} from "./visual-profiles.js";
import { getBuildingRenderRotation, getMachineOperationalStatus, getBeltMachineConnectionProfile, getConveyorVisualProfile } from "./machine-profiles.js";

const primedStates = new WeakSet();
const seenBuildings = new WeakSet();
const buildingScaleAnims = new WeakMap();

function getBuildingBounceScale(building, animationTime) {
  if (!building || typeof building !== "object" || building.type === "belt") return 1;
  const tier = Math.max(1, Number(building.tier) || Number(building.level) || 1);
  if (!seenBuildings.has(building)) {
    seenBuildings.add(building);
    buildingScaleAnims.set(building, { tier, start: animationTime });
  }
  const anim = buildingScaleAnims.get(building);
  if (!anim) return 1;
  if (tier > anim.tier) {
    anim.tier = tier;
    anim.start = animationTime;
  }
  const elapsed = animationTime - anim.start;
  if (elapsed < 0 || elapsed >= 0.36) return 1;
  const t = elapsed / 0.36;
  return 1 - Math.exp(-8.5 * t) * Math.cos(t * Math.PI * 2.3) * 0.24;
}

function drawSelectionBrackets(ctx, x, y, width, height, tile) {
  const len = Math.max(4, Math.min(width, height) * 0.22, tile * 0.16);
  ctx.save();
  ctx.strokeStyle = "#e0f2fe";
  ctx.lineWidth = Math.max(1.8, tile * 0.045);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
  ctx.moveTo(x + width - len, y); ctx.lineTo(x + width, y); ctx.lineTo(x + width, y + len);
  ctx.moveTo(x, y + height - len); ctx.lineTo(x, y + height); ctx.lineTo(x + len, y + height);
  ctx.moveTo(x + width - len, y + height); ctx.lineTo(x + width, y + height); ctx.lineTo(x + width, y + height - len);
  ctx.stroke();
  ctx.restore();
}

export function drawWorldLayer(ctx, state, tile, ox, oy, animationTime, minTx, maxTx, minTy, maxTy, hudLayout = null) {
  if (state && typeof state === "object" && !primedStates.has(state)) {
    primedStates.add(state);
    for (const b of state.placedBuildings || []) {
      if (b && typeof b === "object") {
        seenBuildings.add(b);
        buildingScaleAnims.set(b, { tier: Math.max(1, Number(b.tier) || Number(b.level) || 1), start: -999 });
      }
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

    // Grounded contact shadow & subtle mineral bed embedded directly into the tile.
    ctx.save();
    ctx.fillStyle = "rgba(6, 10, 15, 0.34)";
    ctx.beginPath();
    ctx.ellipse(cx + tile * 0.06, cy + tile * 0.16, r * 0.98, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    // Mineral bed: item-coloured vein glow that pulses with richness (no gradients, 2 fills).
    if (inUnlockedZone && tile >= 12) {
      ctx.globalAlpha = 0.1 + depositVisual.pulse * 0.08 * depositVisual.richness;
      ctx.fillStyle = itemMeta.color;
      ctx.beginPath();
      ctx.ellipse(cx, cy + tile * 0.1, r * 1.3, r * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.3 + depositVisual.pulse * 0.4;
      ctx.fillStyle = "#ffffff";
      const gx = cx - r * 0.45 + depositVisual.pulse * r * 0.5;
      const gy = cy - r * 0.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy - tile * 0.05);
      ctx.lineTo(gx + tile * 0.018, gy);
      ctx.lineTo(gx, gy + tile * 0.05);
      ctx.lineTo(gx - tile * 0.018, gy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawOreDeposit(ctx, dep.item, cx, cy, r, tile, animationTime, inUnlockedZone ? 1 : 0.65);

    // Express deposit richness via subtle bedrock nuggets instead of white bullseye circles.
    ctx.save();
    ctx.globalAlpha = inUnlockedZone ? 0.88 : 0.5;
    for (let i = 0; i < depositVisual.ringCount; i++) {
      const offset = (i - (depositVisual.ringCount - 1) * 0.5) * tile * 0.13;
      const nx = cx + offset;
      const ny = cy + r * 0.56 + (i % 2) * tile * 0.03;
      ctx.fillStyle = itemMeta.color;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.78)";
      ctx.lineWidth = Math.max(0.8, tile * 0.018);
      ctx.beginPath();
      ctx.moveTo(nx, ny - tile * 0.042);
      ctx.lineTo(nx + tile * 0.046, ny);
      ctx.lineTo(nx, ny + tile * 0.036);
      ctx.lineTo(nx - tile * 0.046, ny);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    if (biomeMiningBonus > 1 && inUnlockedZone) {
      const region = getBiomeRegionAt(state.planetId, dep.x, dep.y);
      const zone = region && (state.zones || []).find((item) => item.id === region.zoneId && item.unlocked);
      const biomePipColors = {
        rustlands: "#d7a36c",
        copper_dunes: "#f4b56b",
        silicon_highlands: "#8be9f5",
        carbon_basin: "#a3e6b5",
        volcanic_rift: "#fb8b62"
      };
      const pipX = (dep.x + 0.84) * tile;
      const pipY = (dep.y + 0.82) * tile;
      const pipS = Math.max(2.5, tile * 0.065);
      ctx.save();
      ctx.fillStyle = biomePipColors[zone?.biome] || "#fb8b62";
      ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
      ctx.lineWidth = Math.max(1, tile * 0.02);
      ctx.beginPath();
      ctx.moveTo(pipX, pipY - pipS);
      ctx.lineTo(pipX + pipS, pipY);
      ctx.lineTo(pipX, pipY + pipS);
      ctx.lineTo(pipX - pipS, pipY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (radarDetected && !inUnlockedZone) {
      const left = dep.x * tile + tile * 0.14;
      const top = dep.y * tile + tile * 0.14;
      const span = tile * 0.72;
      const tick = tile * 0.14;
      ctx.save();
      ctx.strokeStyle = "rgba(103, 232, 249, 0.78)";
      ctx.lineWidth = Math.max(1.2, tile * 0.028);
      ctx.beginPath();
      ctx.moveTo(left, top + tick); ctx.lineTo(left, top); ctx.lineTo(left + tick, top);
      ctx.moveTo(left + span - tick, top); ctx.lineTo(left + span, top); ctx.lineTo(left + span, top + tick);
      ctx.moveTo(left, top + span - tick); ctx.lineTo(left, top + span); ctx.lineTo(left + tick, top + span);
      ctx.moveTo(left + span - tick, top + span); ctx.lineTo(left + span, top + span); ctx.lineTo(left + span, top + span - tick);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Päť archeologických lokalít má vlastné siluety a čitateľný stav objavu.
  for (const ruin of state.ruins || []) {
    if (!isTileUnlocked(state, ruin.x, ruin.y)) continue;
    const rx = (ruin.x + 0.5) * tile;
    const ry = (ruin.y + 0.5) * tile;
    drawRuinDiscoveryGroundSignal(ctx, ruin, tile, rx, ry, animationTime);
    drawRuinLandmark(ctx, ruin, tile, rx, ry, animationTime, hudLayout);
  }

  // HUB — perimeter guidance is drawn on the ground, behind the building sprite.
  drawHubPerimeter(ctx, tile, state.hub, animationTime);
  // HUB — centrálna základňa s dokovacím prstencom, jadrom a skladovým stavom.
  drawHubStructure(ctx, tile, state.hub, state.hub?.storage, animationTime, state, hudLayout);

  // Centrálna pec mení siluetu podľa skutočne dodaných materiálov.
  const f = state.furnaceSite;
  drawFurnaceSiteStructure(ctx, tile, f, animationTime, hudLayout);

  // Expedícia a obchod sú dve odlišné budovy s odlišnou funkciou.
  const expeditionMission = state.expeditionPad?.mission || {};
  drawExpeditionCenter(ctx, tile, state.expeditionPad, expeditionMission, animationTime, hudLayout);
  drawMarketPost(ctx, tile, state.marketPost, animationTime, hudLayout);

  // Štartovací modul rastie po jednej viditeľnej etape za každú kampaňovú fázu.
  const lp = state.launchPad;
  if (lp) {
    const { phase } = getActiveLaunchRequirement(state);
    const reqEntries = Object.entries(phase.requirements).slice(0, 2);
    const line1 = lp.completed ? "VŠETKY 4 FÁZY HOTOVÉ" : `FÁZA ${lp.phaseIndex + 1}/${LAUNCH_PHASES.length}`;
    const line2 = lp.completed
      ? "AETHEL-4 • PRIPRAVENÝ"
      : reqEntries.map(([k, r]) => `${k.split("_")[0].toUpperCase()}:${lp.delivered?.[k] || 0}/${r}`).join(" ");
    drawLaunchModuleStructure(ctx, tile, lp, lp.phaseIndex, lp.completed, line1, line2, animationTime, hudLayout);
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
    const bounceScale = getBuildingBounceScale(b, animationTime);
    const centerFootprintX = px + footprintW * tile * 0.5;
    const centerFootprintY = py + footprintH * tile * 0.5;

    ctx.save();
    if (bounceScale !== 1) {
      ctx.translate(centerFootprintX, centerFootprintY);
      ctx.scale(bounceScale, bounceScale);
      ctx.translate(-centerFootprintX, -centerFootprintY);
    }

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
      drawBuildingAmbientAnimation(
        ctx,
        b.type,
        px + spriteBounds.x,
        py + spriteBounds.y,
        tile,
        spriteBounds.width,
        spriteBounds.height,
        animationTime,
        b.x * 7 + b.y * 13
      );
      if (b.type === "nuclear_reactor") {
        const machineStatus = getMachineOperationalStatus(state, b);
        if (!machineStatus || machineStatus.active) {
          drawSpriteMachineActivity(ctx, b.type, px, py, tile, animationTime, { w: footprintW, h: footprintH });
        }
        drawMachineStatusIndicator(ctx, machineStatus, px, py, tile, { w: footprintW, h: footprintH });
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
        drawSelectionBrackets(ctx, px + tile * 0.04, py + tile * 0.04, footprintW * tile - tile * 0.08, footprintH * tile - tile * 0.08, tile);
      }
    } else if (b.type === "belt") {
      const dir = b.dir || { dx: 1, dy: 0 };
      const beltVisual = getConveyorVisualProfile();
      const turnProfile = getBeltTurnProfile(b, state.placedBuildings || []);
      const theta = Math.atan2(dir.dy, dir.dx);
      // The conveyor is drawn in its own local axis so rails and rollers stay
      // correctly aligned for every supported belt direction.
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(theta);
      if (turnProfile) {
        const entryLocalY = -Math.sin(theta) * turnProfile.entry.dx + Math.cos(theta) * turnProfile.entry.dy;
        const sideSign = entryLocalY >= 0 ? 1 : -1;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-tile * 0.5, -tile * 0.5, tile, tile);
        ctx.clip();
        ctx.lineCap = "butt";
        ctx.lineJoin = "round";

        // Ground shadow along curved elbow
        ctx.beginPath();
        ctx.moveTo(0, tile * sideSign * 0.5);
        ctx.quadraticCurveTo(0, 0, tile * 0.5, 0);
        ctx.strokeStyle = "rgba(4, 10, 16, 0.34)";
        ctx.lineWidth = tile * 0.71;
        ctx.stroke();

        // Outer metal conveyor housing
        ctx.strokeStyle = beltVisual.frame;
        ctx.lineWidth = tile * 0.66;
        ctx.stroke();

        // Dark recessed side rails
        ctx.strokeStyle = "#172633";
        ctx.lineWidth = tile * 0.58;
        ctx.stroke();

        // Moving dark belt lane
        ctx.strokeStyle = beltVisual.lane;
        ctx.lineWidth = tile * 0.45;
        ctx.stroke();

        // Animated curved flow dashes
        ctx.strokeStyle = beltVisual.motion;
        ctx.globalAlpha = 0.56;
        ctx.lineWidth = Math.max(1, tile * 0.024);
        ctx.setLineDash([tile * 0.07, tile * 0.07]);
        ctx.lineDashOffset = -((animationTime * tile * 0.35) % (tile * 0.14));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.restore();
      } else {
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
      }
      ctx.restore();
      if (isSelected) {
        drawSelectionBrackets(ctx, px + 2, py + 2, tile - 4, tile - 4, tile);
      }
      const beltItems = b.items || (b.itemOnBelt ? [{ id: b.itemOnBelt, progress: b.beltProgress || 0 }] : []);
      for (const it of beltItems) {
        const meta = ITEMS[it.id] || { color: "#facc15" };
        const itemPosition = getBeltItemVisualPosition(b, it, tile, state.placedBuildings || []);
        if (!itemPosition) continue;
        const ix = itemPosition.x;
        const iy = itemPosition.y;
        ctx.save();
        ctx.fillStyle = "rgba(4, 9, 15, 0.36)";
        ctx.beginPath();
        ctx.ellipse(ix + tile * 0.02, iy + tile * 0.045, tile * 0.135, tile * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(ix, iy);
        ctx.rotate(itemPosition.angle || 0);
        ctx.fillStyle = meta.color;
        ctx.beginPath();
        ctx.roundRect(-tile * 0.1, -tile * 0.1, tile * 0.2, tile * 0.2, tile * 0.038);
        ctx.fill();
        ctx.strokeStyle = "rgba(15, 23, 42, 0.78)";
        ctx.lineWidth = Math.max(1, tile * 0.02);
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
        ctx.fillRect(-tile * 0.06, -tile * 0.07, tile * 0.12, tile * 0.028);
        ctx.restore();
      }
    } else if (b.type === "splitter") {
      const dir = b.dir || { dx: 1, dy: 0 };
      const right = { dx: -dir.dy, dy: dir.dx };
      ctx.fillStyle = "rgba(12, 74, 110, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = isSelected ? 2.4 : 1.2;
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
        ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1; ctx.stroke();
      }
      if (b.splitFilter) {
        ctx.fillStyle = "#fde68a";
        ctx.font = `800 ${Math.max(7, Math.floor(tile * 0.13))}px system-ui, sans-serif`;
        ctx.fillText("FIL", cx, py + tile * 0.78);
      }
    } else if (b.type === "merger") {
      const dir = b.dir || { dx: 1, dy: 0 };
      ctx.fillStyle = "rgba(59, 7, 100, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(192, 132, 252, 0.55)";
      ctx.lineWidth = isSelected ? 2.4 : 1.2;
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
        ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1; ctx.stroke();
      }
    } else if (b.type === "logistics_office") {
      ctx.fillStyle = "rgba(120, 53, 15, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = isSelected ? 2.4 : 1.2;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = Math.max(1, tile * 0.045);
      ctx.beginPath();
      ctx.moveTo(px + tile * 0.22, cy);
      ctx.lineTo(px + tile * 0.78, cy);
      ctx.moveTo(cx, py + tile * 0.22);
      ctx.lineTo(cx, py + tile * 0.78);
      ctx.stroke();
      const beaconPulse = 0.45 + 0.55 * Math.sin(animationTime * 4.5);
      ctx.fillStyle = "#fef3c7"; ctx.globalAlpha = beaconPulse;
      ctx.beginPath(); ctx.arc(cx, py + tile * 0.16, tile * 0.055, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(253,230,138,.45)"; ctx.lineWidth = Math.max(1, tile * 0.02);
      ctx.beginPath(); ctx.arc(cx, py + tile * 0.16, tile * (0.1 + beaconPulse * 0.05), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#fef3c7";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.16))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("LOG", cx, py + tile * 0.88);
    } else if (b.type === "recreation_hub") {
      ctx.fillStyle = "rgba(76, 29, 149, 0.88)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(196, 181, 253, 0.55)";
      ctx.lineWidth = isSelected ? 2.4 : 1.2;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.save(); ctx.translate(cx, cy - tile * 0.04); ctx.rotate(animationTime * 0.9);
      ctx.strokeStyle = "#ede9fe"; ctx.lineWidth = Math.max(1.5, tile * 0.045);
      ctx.beginPath(); ctx.arc(0, 0, tile * 0.19, -Math.PI * 0.78, Math.PI * 0.78); ctx.stroke();
      ctx.strokeStyle = "rgba(221,214,254,.48)"; ctx.lineWidth = Math.max(1, tile * 0.025);
      ctx.beginPath(); ctx.arc(0, 0, tile * 0.28, Math.PI * 0.15, Math.PI * 1.35); ctx.stroke();
      ctx.fillStyle = "#ede9fe"; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(animationTime * 3);
      ctx.beginPath(); ctx.arc(0, 0, tile * 0.055, 0, Math.PI * 2); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
      ctx.fillStyle = "#ede9fe";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.15))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("RELAX", cx, py + tile * 0.9);
    } else if (b.type === "clinic") {
      ctx.fillStyle = "rgba(136, 19, 55, 0.88)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(251, 113, 133, 0.55)";
      ctx.lineWidth = isSelected ? 2.4 : 1.2;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      const medPulse = 0.72 + 0.28 * Math.sin(animationTime * 3.6);
      ctx.fillStyle = "#ffe4e6"; ctx.globalAlpha = medPulse;
      ctx.fillRect(cx - tile * 0.09, cy - tile * 0.27, tile * 0.18, tile * 0.54);
      ctx.fillRect(cx - tile * 0.27, cy - tile * 0.09, tile * 0.54, tile * 0.18); ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff1f2"; ctx.beginPath(); ctx.arc(cx, cy - tile * 0.32, tile * 0.045, 0, Math.PI * 2); ctx.fill();
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.16))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("MED", cx, py + tile * 0.9);
    } else if (b.type === "habitat_dome") {
      // Obytná kupola: vrstvený prstenec, sklenená strecha a obytné svetlá.
      ctx.fillStyle = "rgba(8,47,73,.96)";
      ctx.beginPath(); ctx.roundRect(px + 3, py + 3, tile - 6, tile - 6, tile * 0.14); ctx.fill();
      ctx.strokeStyle = isSelected ? "#fff" : "rgba(103, 232, 249, 0.55)"; ctx.lineWidth = isSelected ? 2.4 : 1.4; ctx.stroke();
      ctx.fillStyle = "rgba(103,232,249,.22)";
      ctx.beginPath(); ctx.ellipse(cx, cy - tile * 0.03, tile * 0.34, tile * 0.27, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#cffafe"; ctx.lineWidth = Math.max(1.5, tile * 0.045);
      ctx.beginPath(); ctx.ellipse(cx, cy - tile * 0.03, tile * 0.34, tile * 0.27, 0, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - tile * 0.34, cy - tile * 0.03); ctx.lineTo(cx + tile * 0.34, cy - tile * 0.03); ctx.stroke();
      for (let i = 0; i < 3; i++) { const light = 0.45 + 0.55 * Math.sin(animationTime * 3 + i * 1.7); ctx.fillStyle = "#a5f3fc"; ctx.globalAlpha = light; ctx.beginPath(); ctx.arc(px + tile * (0.27 + i * 0.23), py + tile * 0.73, tile * 0.035, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1;
      ctx.fillStyle = "#ecfeff"; ctx.font = `800 ${Math.max(7, Math.floor(tile * 0.12))}px system-ui,sans-serif`; ctx.textAlign = "center"; ctx.fillText("HAB", cx, py + tile * 0.91);
    } else if (b.type === "greenhouse") {
      ctx.fillStyle = "rgba(54, 83, 20, 0.88)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(163, 230, 53, 0.55)";
      ctx.lineWidth = isSelected ? 2.4 : 1.2;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      const sway = Math.sin(animationTime * 2.2 + cx * 0.02) * tile * 0.035;
      ctx.strokeStyle = "rgba(217,249,157,.9)"; ctx.lineWidth = Math.max(1, tile * 0.035);
      ctx.beginPath(); ctx.moveTo(px + tile * 0.2, py + tile * 0.72); ctx.quadraticCurveTo(cx - sway, py + tile * 0.34, cx - sway, py + tile * 0.2);
      ctx.moveTo(px + tile * 0.8, py + tile * 0.72); ctx.quadraticCurveTo(cx + sway, py + tile * 0.34, cx + sway, py + tile * 0.2); ctx.stroke();
      ctx.fillStyle = "#bef264"; ctx.beginPath();
      ctx.ellipse(cx - tile * 0.14 - sway, cy + tile * 0.12, tile * 0.07, tile * 0.045, -0.35, 0, Math.PI * 2);
      ctx.ellipse(cx + tile * 0.14 + sway, cy + tile * 0.12, tile * 0.07, tile * 0.045, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.17))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("SKL", cx, py + tile * 0.88);
    } else if (b.type === "storage") {
      const total = Object.values(b.storage || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      ctx.fillStyle = "rgba(17, 94, 89, 0.9)";
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(45, 212, 191, 0.55)";
      ctx.lineWidth = isSelected ? 2.4 : 1.2;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);

      drawDirArrow(ctx, cx, cy + tile * 0.18, b.dir, tile * 0.16, "#ccfbf1");
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.18))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("SKL", cx, py + tile * 0.24);
      ctx.font = `700 ${Math.max(8, Math.floor(tile * 0.19))}px system-ui, sans-serif`;
      ctx.fillText(`${total}`, cx, py + tile * 0.54);
      const fill = Math.max(0, Math.min(1, total / 100));
      ctx.fillStyle = "#0f2e35"; ctx.fillRect(px + tile * 0.16, py + tile * 0.72, tile * 0.68, tile * 0.08);
      ctx.fillStyle = "#5eead4"; ctx.globalAlpha = 0.75 + 0.25 * Math.sin(animationTime * 2.5);
      ctx.fillRect(px + tile * 0.16, py + tile * 0.72, tile * 0.68 * fill, tile * 0.08); ctx.globalAlpha = 1;
    } else {
      const productionMachine = ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"].includes(b.type);
      if (productionMachine) {
        const machineStatus = getMachineOperationalStatus(state, b);
        drawProductionMachine(ctx, b.type, px, py, tile, def.color, isSelected, animationTime, b.dir, { w: b.w || 2, h: b.h || 2 }, machineStatus);
        if (b.type === "miner") {
          const deposit = (state.deposits || []).find((item) => item.x === b.x && item.y === b.y);
          drawMinerExtractionOverlay(ctx, tile, b, deposit, animationTime, machineStatus);
        }
      } else {
        ctx.fillStyle = def.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(148, 163, 184, 0.55)";
        ctx.lineWidth = isSelected ? 2.4 : 1.2;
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
      const tagBox = pickHudSafeLabelBox(
        centerFootprintX - tile * 0.45,
        py - tile * 0.14,
        py + footprintH * tile + tile * 0.08,
        tile * 0.9,
        tile * 0.24,
        hudLayout
      );
      if (!tagBox.hidden) {
        ctx.fillStyle = "#f8fafc";
        ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.19))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.strokeStyle = "rgba(4, 10, 16, 0.78)";
        ctx.lineWidth = Math.max(2, tile * 0.045);
        ctx.strokeText(tag, centerFootprintX, tagBox.y + tile * 0.12);
        ctx.fillText(tag, centerFootprintX, tagBox.y + tile * 0.12);
      }
    }

    ctx.restore();
  }
  ctx.restore();
}
