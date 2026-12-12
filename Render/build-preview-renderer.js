import { getBuildingFootprint, canPlaceBuilding, getBuildingAt, isPlayerWithinBuildRange } from "../Core/simulation.js";
import { getBuildingSpriteIndex } from "./visual-profiles.js";
import { getBuildingRenderRotation } from "./machine-profiles.js";
import { drawBuildingAtlasSprite, isBuildingAtlasReady } from "./atlas-renderer.js?v=atlas-debug-fix-20261212";
import { drawDirArrow } from "./machine-renderer.js";

export function drawBuildPreview(ctx, state, tile) {
  // Náhľad stavby / presunu
  const previewTile = state.hoverTile;
  const previewType = state.movingBuildingId
    ? state.placedBuildings.find((b) => b.id === state.movingBuildingId)?.type
    : state.selectedTool && state.selectedTool !== "move" && state.selectedTool !== "demolish"
    ? state.selectedTool
    : null;

  if (state.buildMode && state.player) {
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.82)";
    ctx.fillStyle = "rgba(56, 189, 248, 0.035)";
    ctx.lineWidth = Math.max(1.2, tile * 0.025);
    ctx.setLineDash([tile * 0.16, tile * 0.11]);
    ctx.beginPath();
    ctx.arc(state.player.x * tile, state.player.y * tile, tile * 5.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  }
  if (previewTile && previewType) {
    const movingBuilding = state.movingBuildingId
      ? state.placedBuildings.find((b) => b.id === state.movingBuildingId)
      : null;
    const previewDir = movingBuilding?.dir || state.buildDir || state.beltDir || { dx: 1, dy: 0 };
    const footprint = movingBuilding
      ? { w: Math.max(1, Number(movingBuilding.w) || 1), h: Math.max(1, Number(movingBuilding.h) || 1) }
      : getBuildingFootprint(previewType, previewDir);
    const withinRange = isPlayerWithinBuildRange(state, previewTile.x, previewTile.y);
    const valid = withinRange && canPlaceBuilding(state, previewType, previewTile.x, previewTile.y, state.movingBuildingId, previewDir);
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
    if (previewSpriteIndex !== null && previewSpriteIndex > 0 && isBuildingAtlasReady()) {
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
    ctx.fillText(withinRange ? `${footprint.w}×${footprint.h}` : "MIMO DOSAHU", px + 5, py + Math.max(11, tile * 0.22));
  } else if (previewTile && state.selectedTool === "demolish") {
    const targetB = getBuildingAt(state, previewTile.x, previewTile.y);
    const px = previewTile.x * tile;
    const py = previewTile.y * tile;
    const withinRange = isPlayerWithinBuildRange(state, previewTile.x, previewTile.y);
    ctx.fillStyle = withinRange && targetB && typeof targetB === "object" ? "rgba(239, 68, 68, 0.3)" : "rgba(148, 163, 184, 0.15)";
    ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
  }

}
