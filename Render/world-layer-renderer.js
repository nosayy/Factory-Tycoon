import { BUILDINGS } from "../Data/buildings.js";
import { drawItemSprite } from "./item-sprite-renderer.js";
import { ITEMS, LAUNCH_PHASES } from "../Data/items.js";
import { isTileUnlocked, getBiomeMiningMultiplier } from "../Core/simulation.js?v=continuous-terrain-hazards-v1";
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
  drawBuildingGroundIdentity,
  getFurnaceConstructionStage
} from "./structure-renderer.js?v=special-geometry-v2";
import {
  drawProductionMachine,
  drawMinerExtractionOverlay,
  drawDirArrow
} from "./machine-renderer.js?v=special-geometry-v2";
import { drawBuildingAtlasSprite, drawIndustrialDecorationAtlas } from "./atlas-renderer.js";
import { drawBuildingAmbientAnimation, drawSpecialStructureAmbientAnimation } from "./building-animation-renderer.js?v=building-ambient-v2";
import {
  getBuildingSpriteIndex,
  getBuildingSpriteBounds,
  getBuildingAtlasSpriteTransform,
  getBeltItemVisualPosition,
  getBeltTurnProfile
} from "./visual-profiles.js?v=belt-square-elbow-v10";
import { getBuildingRenderRotation, getMachineOperationalStatus, getBeltMachineConnectionProfile, getConveyorVisualProfile } from "./machine-profiles.js";

export function drawWorldLayer(ctx, state, tile, ox, oy, animationTime, minTx, maxTx, minTy, maxTy) {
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

  // Small service props make the starter industrial yard feel inhabited without
  // competing with building silhouettes. Their positions are relative to the HUB.
  const hub = state.hub;
  if (hub && Number.isFinite(hub.x) && Number.isFinite(hub.y)) {
    const props = [
      { type: "lamp", x: hub.x - 1.2, y: hub.y + 2.9, size: 0.92 },
      { type: "fence", x: hub.x + (hub.w || 2) + 1.0, y: hub.y + 2.9, size: 1.12 },
      { type: "pipe", x: hub.x + 1.25, y: hub.y + 3.4, size: 1.12 },
      { type: "crates", x: hub.x - 0.55, y: hub.y + 3.4, size: 0.96 },
      { type: "sign", x: hub.x + (hub.w || 2) + 0.55, y: hub.y + 3.4, size: 0.9 }
    ];
    // The HUB's starter area is the industrial yard; keep its props visible
    // even if an individual neighboring tile has not yet been surveyed.
    if (isTileUnlocked(state, Math.floor(hub.x), Math.floor(hub.y))) {
      for (const prop of props.sort((a, b) => a.y - b.y)) {
        drawIndustrialDecorationAtlas(ctx, prop.type, (prop.x + 0.5) * tile,
          (prop.y + 0.72) * tile, tile * prop.size, 0.94);
      }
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
  drawSpecialStructureAmbientAnimation(ctx, "hub", state.hub, tile, animationTime, state);

  // Centrálna pec mení siluetu podľa skutočne dodaných materiálov.
  const f = state.furnaceSite;
  drawFurnaceSiteStructure(ctx,tile,f,animationTime);
  drawSpecialStructureAmbientAnimation(ctx, "furnace", f, tile, animationTime, { stage: getFurnaceConstructionStage(f) });

  // Expedícia a obchod sú dve odlišné budovy s odlišnou funkciou.
  const expeditionMission = state.expeditionPad?.mission || {};
  drawExpeditionCenter(ctx,tile,state.expeditionPad,expeditionMission,animationTime);
  drawSpecialStructureAmbientAnimation(ctx, "expedition", state.expeditionPad, tile, animationTime, { mission: expeditionMission });
  drawMarketPost(ctx,tile,state.marketPost,animationTime);
  drawSpecialStructureAmbientAnimation(ctx, "market", state.marketPost, tile, animationTime);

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
    drawSpecialStructureAmbientAnimation(ctx, "launch", lp, tile, animationTime, lp);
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
    // In the dedicated building gallery, identify each production object at
    // its actual world position. Labels stay out of normal gameplay.
    if (typeof window !== "undefined" && window.__factoryBuildingPreviewMode === true) {
      const label = String(def.name || b.type).toUpperCase();
      const fontSize = Math.max(8, Math.min(13, tile * 0.19));
      ctx.save();
      ctx.font = `800 ${fontSize}px system-ui,sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const labelWidth = Math.min(tile * 2.8, ctx.measureText(label).width + 12);
      const labelY = py + tile * 2.02;
      ctx.fillStyle = "rgba(7, 17, 25, .88)";
      ctx.strokeStyle = "rgba(116, 190, 211, .72)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx - labelWidth / 2, labelY - fontSize * 0.78, labelWidth, fontSize * 1.56, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e7f6fb";
      ctx.fillText(label, cx, labelY, labelWidth - 8);
      ctx.restore();
    }
    if (spriteDrawn) {
      // Architectural sprites stay crisp; only small emissive/mechanical details move.
      // Production machines already receive their dedicated motion layer in machine-renderer.
      drawBuildingAmbientAnimation(ctx, b.type, px, py, tile, footprintW * tile, footprintH * tile, animationTime, b.x * 17 + b.y * 31);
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
      if (!turnProfile) ctx.rotate(Math.atan2(dir.dy, dir.dx));
      // Straight segments use a rectangular frame. Elbows are drawn directly
      // between their detected entry and exit edges, without rotating a straight
      // tile underneath the curve (which made the elbow look like a crossed T).
      if (!turnProfile) {
        ctx.fillStyle = "rgba(4, 10, 16, 0.34)";
        ctx.fillRect(-tile * 0.5, -tile * 0.355, tile, tile * 0.71);
        ctx.fillStyle = beltVisual.frame;
        ctx.fillRect(-tile * 0.5, -tile * 0.33, tile, tile * 0.66);
      }
      // The elbow is a sharp 90-degree L made from two straight runs.
      // Its centerline and offset rails share one continuous square path.
      const turnPath = turnProfile ? {
        p0: { x: turnProfile.entry.dx * 0.5, y: turnProfile.entry.dy * 0.5 },
        corner: { x: 0, y: 0 },
        p3: { x: turnProfile.outgoing.dx * 0.5, y: turnProfile.outgoing.dy * 0.5 }
      } : null;
      // Deliberate square 90-degree elbow: two straight legs meeting at the tile corner.
      const turnPoint = (t) => {
        if (t <= 0.5) {
          const u = t * 2;
          return { x: turnPath.p0.x * (1 - u), y: turnPath.p0.y * (1 - u) };
        }
        const u = (t - 0.5) * 2;
        return { x: turnPath.p3.x * u, y: turnPath.p3.y * u };
      };
      const turnTangent = (t) => t < 0.5
        ? { x: -turnPath.p0.x, y: -turnPath.p0.y }
        : { x: turnPath.p3.x, y: turnPath.p3.y };
      const drawTurnTrack = (stroke, width) => {
        if (!turnPath) return;
        ctx.beginPath();
        ctx.moveTo(turnPath.p0.x * tile, turnPath.p0.y * tile);
        ctx.lineTo(0, 0);
        ctx.lineTo(turnPath.p3.x * tile, turnPath.p3.y * tile);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.lineCap = "butt";
        ctx.lineJoin = "miter";
        ctx.stroke();
      };
      if (turnProfile) {
        drawTurnTrack("#101923", tile * 0.68);
        drawTurnTrack(beltVisual.frame, tile * 0.66);
        drawTurnTrack(beltVisual.lane, tile * 0.45);
        drawTurnTrack("rgba(10,18,27,.42)", tile * 0.34);
        drawTurnTrack("rgba(178,205,220,.16)", Math.max(1, tile * 0.012));
        // Rails follow the two perpendicular legs and meet at a square mitred corner.
        for (const offset of [-0.285, 0.285]) {
          const points = [
            { x: turnPath.p0.x - turnProfile.incoming.dy * offset, y: turnPath.p0.y + turnProfile.incoming.dx * offset },
            { x: -(turnProfile.incoming.dy + turnProfile.outgoing.dy) * offset, y: (turnProfile.incoming.dx + turnProfile.outgoing.dx) * offset },
            { x: turnPath.p3.x - turnProfile.outgoing.dy * offset, y: turnPath.p3.y + turnProfile.outgoing.dx * offset }
          ];
          ctx.beginPath();
          ctx.moveTo(points[0].x * tile, points[0].y * tile);
          ctx.lineTo(points[1].x * tile, points[1].y * tile);
          ctx.lineTo(points[2].x * tile, points[2].y * tile);
          ctx.strokeStyle = "#172633";
          ctx.lineWidth = tile * 0.09;
          ctx.lineJoin = "miter";
          ctx.stroke();
          ctx.strokeStyle = beltVisual.rail;
          ctx.lineWidth = Math.max(1, tile * 0.035);
          ctx.stroke();
        }
        drawTurnTrack("rgba(159,180,196,.48)", Math.max(1, tile * 0.018));
      } else {
        // Rails and belt surface reach the tile edges so adjacent segments
        // meet without a bright outline or a visible gap between rectangles.
        for (const railY of [-0.285, 0.285]) {
          ctx.fillStyle = "#172633";
          ctx.fillRect(-tile * 0.5, tile * (railY - 0.045), tile, tile * 0.09);
          ctx.fillStyle = beltVisual.rail;
          ctx.globalAlpha = 0.72;
          ctx.fillRect(-tile * 0.5, tile * (railY - 0.026), tile, Math.max(1, tile * 0.014));
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = beltVisual.lane;
        ctx.fillRect(-tile * 0.5, -tile * 0.225, tile, tile * 0.45);
        ctx.fillStyle = "rgba(129, 153, 171, 0.14)";
        ctx.fillRect(-tile * 0.5, -tile * 0.225, tile, Math.max(1, tile * 0.018));
      }
      // Straight machine couplers are only drawn on straight segments.
      // An elbow already reaches both tile edges along its square centerline;
      // drawing horizontal couplers on it creates a false crossbar.
      if (!turnProfile) {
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
      }
      // Animated tread plates travel along the same two-leg L path as cargo.
      // Their orientation follows the tangent, so the turn reads as a real moving belt.
      if (turnProfile) {
        const treadPhase = (animationTime * 0.78) % 1;
        for (let i = 0; i < 9; i++) {
          const t = (i / 9 + treadPhase) % 1;
          if (t < 0.035 || t > 0.965) continue;
          const point = turnPoint(t);
          const tangent = turnTangent(t);
          const angle = Math.atan2(tangent.y, tangent.x);
          ctx.save();
          ctx.translate(point.x * tile, point.y * tile);
          ctx.rotate(angle);
          ctx.lineCap = "butt";
          ctx.strokeStyle = "rgba(5,12,20,.72)";
          ctx.lineWidth = Math.max(2, tile * 0.055);
          ctx.beginPath(); ctx.moveTo(0, -tile * 0.19); ctx.lineTo(0, tile * 0.19); ctx.stroke();
          ctx.strokeStyle = beltVisual.roller;
          ctx.lineWidth = Math.max(1.5, tile * 0.026);
          ctx.beginPath(); ctx.moveTo(-tile * 0.004, -tile * 0.185); ctx.lineTo(-tile * 0.004, tile * 0.185); ctx.stroke();
          ctx.strokeStyle = "rgba(235,245,250,.48)";
          ctx.lineWidth = Math.max(1, tile * 0.009);
          ctx.beginPath(); ctx.moveTo(-tile * 0.008, -tile * 0.17); ctx.lineTo(-tile * 0.008, tile * 0.17); ctx.stroke();
          ctx.restore();
        }
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-tile * 0.5, -tile * 0.235, tile, tile * 0.47);
        ctx.clip();
        for (let i = 0; i < 5; i++) {
          const along = ((((animationTime * 1.35 + i * 0.2) % 1) - 0.5) * tile * 1.08);
          ctx.fillStyle = beltVisual.roller;
          ctx.fillRect(along - tile * 0.018, -tile * 0.22, tile * 0.036, tile * 0.44);
          ctx.fillStyle = "rgba(226,232,240,.48)";
          ctx.fillRect(along - tile * 0.006, -tile * 0.21, tile * 0.012, tile * 0.42);
        }
        ctx.restore();
      }
      // Small moving chevrons indicate flow along the two straight legs of the conveyor.
      const flow = (animationTime * 1.1) % 1;
      if (turnProfile) {
        for (const t of [0.24 + flow * 0.18, 0.58 + flow * 0.18]) {
          const point = turnPoint(t);
          const tangent = turnTangent(t);
          const angle = Math.atan2(tangent.y, tangent.x);
          ctx.save();
          ctx.translate(point.x * tile, point.y * tile);
          ctx.rotate(angle);
          ctx.strokeStyle = beltVisual.motion;
          ctx.globalAlpha = 0.68;
          ctx.lineWidth = Math.max(1.2, tile * 0.022);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-tile * 0.045, -tile * 0.055);
          ctx.lineTo(tile * 0.012, 0);
          ctx.lineTo(-tile * 0.045, tile * 0.055);
          ctx.stroke();
          ctx.restore();
        }
      } else {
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
      }
      ctx.globalAlpha = 1;
      // End fasteners belong to the rectangular straight frame, not the elbow.
      if (!turnProfile) {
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
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
      }
    } else if (b.type === "splitter" || b.type === "merger") {
      const splitter = b.type === "splitter";
      const dir = b.dir || { dx: 1, dy: 0 };
      const side = { dx: -dir.dy, dy: dir.dx };
      const accent = splitter ? "#38bdf8" : "#c084fc";
      const top = (x, y, w, h) => {
        ctx.beginPath();
        ctx.moveTo(x, y - h * 0.5);
        ctx.lineTo(x + w * 0.5, y);
        ctx.lineTo(x, y + h * 0.5);
        ctx.lineTo(x - w * 0.5, y);
        ctx.closePath();
      };
      // Low-profile 2.5D steel plinth, chamfered housing and visible port collars.
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.32)";
      top(cx, cy + tile * .17, tile * .9, tile * .52); ctx.fill();
      ctx.fillStyle = "#263746";
      top(cx, cy + tile * .09, tile * .88, tile * .5); ctx.fill();
      ctx.fillStyle = "#64798a";
      top(cx, cy + tile * .025, tile * .78, tile * .44); ctx.fill();
      ctx.fillStyle = splitter ? "#164e63" : "#4c1d95";
      top(cx, cy - tile * .035, tile * .62, tile * .36); ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.5, tile * .025);
      top(cx, cy - tile * .035, tile * .62, tile * .36); ctx.stroke();
      // Port collars sit on the actual incoming/outgoing tile axes.
      const ports = splitter
        ? [{ dx: -dir.dx, dy: -dir.dy, output: false }, { dx: dir.dx, dy: dir.dy, output: true }, { dx: side.dx, dy: side.dy, output: true }]
        : [{ dx: -dir.dx, dy: -dir.dy, output: false }, { dx: -side.dx, dy: -side.dy, output: false }, { dx: side.dx, dy: side.dy, output: false }, { dx: dir.dx, dy: dir.dy, output: true }];
      for (const port of ports) {
        const pxPort = cx + port.dx * tile * .31;
        const pyPort = cy + port.dy * tile * .31;
        ctx.fillStyle = "#101923";
        ctx.beginPath(); ctx.ellipse(pxPort, pyPort, tile * .105, tile * .075, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = port.output ? "#a5f3fc" : "#94a3b8";
        ctx.lineWidth = Math.max(1.5, tile * .022);
        ctx.stroke();
        ctx.fillStyle = port.output ? "#38bdf8" : "#64748b";
        ctx.beginPath(); ctx.ellipse(pxPort, pyPort, tile * .045, tile * .032, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.max(7, Math.floor(tile * .12))}px system-ui,sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(splitter ? "SPLIT" : "MERGE", cx, cy + tile * .015);
      const buffered = b.bufferItem;
      if (buffered) {
        const bob = Math.sin(animationTime * 6 + (splitter ? 0 : 1)) * tile * .025;
        drawItemSprite(ctx, buffered, cx, cy - tile * .22 + bob, tile * .29);
      }
      if (splitter && b.splitFilter) {
        ctx.fillStyle = "#fde68a";
        ctx.font = `800 ${Math.max(6, Math.floor(tile * .09))}px system-ui,sans-serif`;
        ctx.fillText("FILTER", cx, cy + tile * .28);
      }
      ctx.restore();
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

  // Draw all transported items after every belt frame has been painted.
  // Otherwise a later belt tile can cover an item sitting at the shared edge,
  // making it blink while it transfers from one segment to the next.
  for (const belt of state.placedBuildings || []) {
    if (belt.type !== "belt") continue;
    const beltItems = Array.isArray(belt.items) && belt.items.length
      ? belt.items
      : (belt.itemOnBelt ? [{ id: belt.itemOnBelt, progress: belt.beltProgress || 0 }] : []);
    for (const it of beltItems) {
      const meta = ITEMS[it.id] || { color: "#facc15" };
      const itemPosition = getBeltItemVisualPosition(belt, it, tile, state.placedBuildings || []);
      if (!itemPosition) continue;
      const ix = itemPosition.x;
      const iy = itemPosition.y;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(itemPosition.angle || 0);
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.beginPath();
      ctx.ellipse(tile * 0.025, tile * 0.045, tile * 0.16, tile * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!drawItemSprite(ctx, it.id, 0, -tile * 0.035, tile * 0.42)) {
        ctx.fillStyle = meta.color;
        ctx.beginPath();
        ctx.roundRect(-tile * 0.105, -tile * 0.105, tile * 0.21, tile * 0.21, tile * 0.045);
        ctx.fill();
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = Math.max(1, tile * 0.018);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
