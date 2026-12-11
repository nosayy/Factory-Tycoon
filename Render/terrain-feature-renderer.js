import { TERRAIN_FEATURES } from "../Data/terrain-features.js";

function traceOrganicPolygon(ctx, points, tile, ox, oy) {
  const screen = points.map(([x, y]) => [ox + x * tile, oy + y * tile]);
  const midpoints = screen.map((point, index) => {
    const next = screen[(index + 1) % screen.length];
    return [(point[0] + next[0]) * 0.5, (point[1] + next[1]) * 0.5];
  });
  ctx.beginPath();
  ctx.moveTo(midpoints[midpoints.length - 1][0], midpoints[midpoints.length - 1][1]);
  for (let i = 0; i < screen.length; i++) {
    ctx.quadraticCurveTo(screen[i][0], screen[i][1], midpoints[i][0], midpoints[i][1]);
  }
  ctx.closePath();
}

export function drawTerrainFeatureSurfaces({ ctx, state, tile, ox, oy, minTx, maxTx, minTy, maxTy, animationTime = 0 }) {
  for (const feature of TERRAIN_FEATURES) {
    const zone = (state?.zones || []).find((entry) => entry.id === feature.zoneId && entry.unlocked);
    if (!zone) continue;
    const xs = feature.points.map((point) => point[0]);
    const ys = feature.points.map((point) => point[1]);
    if (Math.max(...xs) < minTx || Math.min(...xs) > maxTx + 1 ||
        Math.max(...ys) < minTy || Math.min(...ys) > maxTy + 1) continue;

    const cx = ox + (Math.min(...xs) + Math.max(...xs)) * 0.5 * tile;
    const cy = oy + (Math.min(...ys) + Math.max(...ys)) * 0.5 * tile;
    const pulse = 0.5 + 0.5 * Math.sin(animationTime * 1.7 + 0.8);
    ctx.save();
    traceOrganicPolygon(ctx, feature.points, tile, ox, oy);
    ctx.shadowColor = "rgba(255, 75, 35, 0.72)";
    ctx.shadowBlur = tile * (0.28 + pulse * 0.12);
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, tile * 0.12);
    ctx.strokeStyle = "rgba(255, 102, 52, 0.72)";
    ctx.stroke();
    const lava = ctx.createRadialGradient(cx, cy, tile * 0.15, cx, cy, tile * 5.2);
    lava.addColorStop(0, "rgba(255, 190, 92, 0.96)");
    lava.addColorStop(0.42, "rgba(245, 91, 48, 0.92)");
    lava.addColorStop(0.82, "rgba(132, 38, 35, 0.94)");
    lava.addColorStop(1, "rgba(54, 25, 32, 0.96)");
    ctx.fillStyle = lava;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.5, tile * 0.035);
    ctx.strokeStyle = "rgba(255, 198, 112, 0.82)";
    ctx.stroke();

    // Flowing molten seams follow the same organic shape, never tile borders.
    ctx.globalAlpha = 0.5 + pulse * 0.18;
    ctx.strokeStyle = "#ffd08a";
    ctx.lineWidth = Math.max(1.5, tile * 0.045);
    ctx.beginPath();
    ctx.moveTo(ox + 58.2 * tile, oy + 66.4 * tile);
    ctx.bezierCurveTo(ox + 60.2 * tile, oy + 64.7 * tile, ox + 61.2 * tile, oy + 67.7 * tile, ox + 63.8 * tile, oy + 65.8 * tile);
    ctx.bezierCurveTo(ox + 65.2 * tile, oy + 64.9 * tile, ox + 64.2 * tile, oy + 68.2 * tile, ox + 62.2 * tile, oy + 69.3 * tile);
    ctx.stroke();

    ctx.globalAlpha = 0.22 + pulse * 0.12;
    ctx.fillStyle = "#fff0b0";
    for (const [x, y, radius] of [[59.3, 64.4, 0.12], [62.4, 66.2, 0.17], [64.1, 68.1, 0.1]]) {
      ctx.beginPath();
      ctx.arc(ox + x * tile, oy + y * tile, tile * radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
