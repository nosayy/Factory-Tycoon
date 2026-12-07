import { MAP_SIZE, BASE_TILE } from "../Core/state.js";
import { isTileUnlocked, canPlaceBuilding } from "../Core/simulation.js";
import { ITEMS } from "../Data/items.js";

const spriteCache = new Map();
export const floatingActionButtons = [];

export function registerSprite(key, img) {
  spriteCache.set(key, img);
}

function drawSpriteOrFallback(ctx, key, x, y, w, h, fallbackDraw) {
  const img = spriteCache.get(key);
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    fallbackDraw();
  }
}

function drawDirectionArrow(ctx, cx, cy, size, dir, color = "#38bdf8") {
  const d = dir || { dx: 1, dy: 0 };
  const angle = Math.atan2(d.dy, d.dx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.08);

  ctx.beginPath();
  ctx.moveTo(-size * 0.24, 0);
  ctx.lineTo(size * 0.22, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(size * 0.3, 0);
  ctx.lineTo(size * 0.08, -size * 0.16);
  ctx.lineTo(size * 0.08, size * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawFloatingIconsAbove(ctx, centerX, topY, actions) {
  const r = 16;
  const gap = 8;
  const totalW = actions.length * (r * 2) + (actions.length - 1) * gap;
  let startX = centerX - totalW / 2 + r;
  const y = topY - r - 10;

  actions.forEach((act) => {
    const x = startX;
    startX += r * 2 + gap;

    ctx.fillStyle = act.bg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(act.label, x, y + 0.5);

    floatingActionButtons.push({
      id: act.id,
      x,
      y,
      r: r + 4
    });
  });

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

export function renderGame(ctx, state, vw, vh) {
  floatingActionButtons.length = 0;

  const tile = BASE_TILE * state.zoom;
  ctx.fillStyle = "#0e1218";
  ctx.fillRect(0, 0, vw, vh);

  const ox = vw / 2 - state.camera.x * tile;
  const oy = vh / 2 - state.camera.y * tile;

  const c0 = Math.max(0, Math.floor(-ox / tile));
  const c1 = Math.min(MAP_SIZE - 1, Math.ceil((vw - ox) / tile));
  const r0 = Math.max(0, Math.floor(-oy / tile));
  const r1 = Math.min(MAP_SIZE - 1, Math.ceil((vh - oy) / tile));

  // 1. Terén a mriežka
  for (let y = r0; y <= r1; y++) {
    for (let x = c0; x <= c1; x++) {
      const unlocked = isTileUnlocked(state, x, y);
      const sx = ox + x * tile;
      const sy = oy + y * tile;
      ctx.fillStyle = unlocked ? ((x + y) % 2 === 0 ? "#33251e" : "#2d201a") : "#161b23";
      ctx.fillRect(sx, sy, tile + 0.5, tile + 0.5);
      ctx.strokeStyle = unlocked ? "rgba(255,220,180,0.07)" : "rgba(148,163,184,0.05)";
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, sy + 0.5, tile, tile);
    }
  }

  // 2. Odomykacie kruhy zón
  for (const z of state.zones) {
    if (!z.unlocked && z.padX !== null && z.padY !== null) {
      const px = ox + (z.padX + 0.5) * tile;
      const py = oy + (z.padY + 0.5) * tile;
      ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
      ctx.beginPath();
      ctx.arc(px, py, tile * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#fde047";
      ctx.font = `bold ${Math.max(10, Math.floor(tile * 0.25))}px system-ui`;
      ctx.textAlign = "center";
      ctx.fillText(`${z.name} (${z.cost} CR)`, px, py - tile * 0.65);
      ctx.textAlign = "left";
    }
  }

  // 3. Ložiská rudy
  for (const d of state.deposits) {
    if (!isTileUnlocked(state, d.x, d.y)) continue;
    const cx = ox + (d.x + 0.5) * tile;
    const cy = oy + (d.y + 0.5) * tile;
    const itemDef = ITEMS[d.item];
    drawSpriteOrFallback(ctx, `deposit_${d.item}`, ox + d.x * tile, oy + d.y * tile, tile, tile, () => {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + tile * 0.14, tile * 0.34, tile * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = itemDef?.color || "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(cx, cy - tile * 0.34);
      ctx.lineTo(cx + tile * 0.32, cy + tile * 0.1);
      ctx.lineTo(cx - tile * 0.32, cy + tile * 0.1);
      ctx.closePath();
      ctx.fill();
    });
  }

  // 4. HUB
  const hx = ox + state.hub.x * tile;
  const hy = oy + state.hub.y * tile;
  const hw = state.hub.w * tile;
  const hh = state.hub.h * tile;
  drawSpriteOrFallback(ctx, "b_hub", hx, hy, hw, hh, () => {
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(hx + 4, hy + 8, hw - 4, hh - 4);
    ctx.fillStyle = "#334155";
    ctx.fillRect(hx + 2, hy + 2, hw - 4, hh - 8);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.strokeRect(hx + 2, hy + 2, hw - 4, hh - 8);
    ctx.fillStyle = "#f8fafc";
    ctx.font = `bold ${Math.max(11, Math.floor(tile * 0.32))}px system-ui`;
    ctx.textAlign = "center";
    ctx.fillText("HUB", hx + hw / 2, hy + hh / 2 + 4);
    ctx.textAlign = "left";
  });

  // 5. Expedičná plocha
  const ex = ox + state.expeditionPad.x * tile;
  const ey = oy + state.expeditionPad.y * tile;
  const ew = state.expeditionPad.w * tile;
  const eh = state.expeditionPad.h * tile;
  ctx.fillStyle = "#1e3a2f";
  ctx.fillRect(ex + 2, ey + 2, ew - 4, eh - 4);
  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 2;
  ctx.strokeRect(ex + 2, ey + 2, ew - 4, eh - 4);
  ctx.fillStyle = "#a7f3d0";
  ctx.font = `bold ${Math.max(10, Math.floor(tile * 0.24))}px system-ui`;
  ctx.textAlign = "center";
  ctx.fillText("PREDAJ", ex + ew / 2, ey + eh / 2 + 4);
  ctx.textAlign = "left";

  // 6. Štartovací modul (cieľ Aethel-4)
  const lp = state.launchPad;
  if (lp) {
    const lx = ox + lp.x * tile;
    const ly = oy + lp.y * tile;
    const lw = lp.w * tile;
    const lh = lp.h * tile;

    ctx.fillStyle = lp.completed ? "#14532d" : "#1e293b";
    ctx.fillRect(lx + 2, ly + 2, lw - 4, lh - 4);
    ctx.strokeStyle = lp.completed ? "#4ade80" : "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(lx + 2, ly + 2, lw - 4, lh - 4);

    ctx.fillStyle = "#f8fafc";
    ctx.font = `bold ${Math.max(9.5, Math.floor(tile * 0.2))}px system-ui`;
    ctx.textAlign = "center";
    ctx.fillText(lp.completed ? "MODUL HOTOVÝ" : "ŠTART MODUL", lx + lw / 2, ly - 5);
    ctx.font = `${Math.max(9, Math.floor(tile * 0.17))}px system-ui`;
    ctx.fillText(
      `Fe:${lp.ironIngot}/${lp.reqIronIngot} Cu:${lp.copperIngot}/${lp.reqCopperIngot} W:${lp.wireCoil}/${lp.reqWireCoil}`,
      lx + lw / 2,
      ly + lh / 2 + 3
    );
    ctx.textAlign = "left";
  }

  // 7. Predpripravená Pec
  const f = state.furnaceSite;
  const fx = ox + f.x * tile;
  const fy = oy + f.y * tile;
  const fw = f.w * tile;
  const fh = f.h * tile;
  const progress = Math.min(1, f.deliveredOre / f.requiredOre);

  if (!f.completed) {
    ctx.strokeStyle = "#fbbf24";
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.strokeRect(fx + 3, fy + 3, fw - 6, fh - 6);
    ctx.setLineDash([]);

    const builtH = Math.max(6, (fh - 10) * progress);
    ctx.fillStyle = "rgba(180, 83, 9, 0.55)";
    ctx.fillRect(fx + 5, fy + fh - 5 - builtH, fw - 10, builtH);
  } else {
    ctx.fillStyle = "#451a03";
    ctx.fillRect(fx + 2, fy + 2, fw - 4, fh - 4);
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(fx + 2, fy + 2, fw - 4, fh - 4);

    const totalIng = (f.outputIngot || 0) + (f.outputCopperIngot || 0);
    ctx.fillStyle = totalIng > 0 ? "#fbbf24" : f.inputOre > 0 ? "#fb923c" : "#9a3412";
    ctx.beginPath();
    ctx.arc(fx + fw / 2, fy + fh / 2, tile * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${Math.max(10, Math.floor(tile * 0.22))}px system-ui`;
  ctx.textAlign = "center";
  ctx.fillText(
    f.completed
      ? `PEC (Fe:${f.outputIngot || 0} | Cu:${f.outputCopperIngot || 0})`
      : `PEC ${f.deliveredOre}/${f.requiredOre}`,
    fx + fw / 2,
    fy - 4
  );
  ctx.textAlign = "left";

  // 8. Postavené stroje a pásy
  let selectedBuildingObj = null;
  for (const b of state.placedBuildings) {
    if (b.id === state.selectedBuildingId) selectedBuildingObj = b;
    const bx = ox + b.x * tile;
    const by = oy + b.y * tile;
    const cx = bx + tile / 2;
    const cy = by + tile / 2;

    if (b.type === "belt") {
      ctx.fillStyle = "#334155";
      ctx.fillRect(bx + 4, by + 4, tile - 8, tile - 8);
      drawDirectionArrow(ctx, cx, cy, tile * 0.72, b.dir, "#38bdf8");

      if (b.itemOnBelt) {
        const dir = b.dir || { dx: 1, dy: 0 };
        const ix = bx + tile * 0.5 + dir.dx * tile * (b.beltProgress - 0.5);
        const iy = by + tile * 0.5 + dir.dy * tile * (b.beltProgress - 0.5);
        ctx.fillStyle = ITEMS[b.itemOnBelt]?.color || "#38bdf8";
        ctx.beginPath();
        ctx.arc(ix, iy, tile * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (b.type === "miner") {
      ctx.fillStyle = "#475569";
      ctx.fillRect(bx + 5, by + 5, tile - 10, tile - 10);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(cx, cy, tile * 0.2, 0, Math.PI * 2);
      ctx.fill();
      drawDirectionArrow(ctx, cx, cy, tile * 0.78, b.dir, "#fde047");
    } else if (b.type === "generator") {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(bx + 4, by + 4, tile - 8, tile - 8);
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 4, by + 4, tile - 8, tile - 8);
      ctx.fillStyle = "#86efac";
      ctx.font = `bold ${Math.max(9, Math.floor(tile * 0.22))}px system-ui`;
      ctx.textAlign = "center";
      ctx.fillText("PWR", cx, cy + 3);
      ctx.textAlign = "left";
    } else if (b.type === "assembler") {
      ctx.fillStyle = "#3b2f63";
      ctx.fillRect(bx + 4, by + 4, tile - 8, tile - 8);
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 4, by + 4, tile - 8, tile - 8);
      ctx.fillStyle = "#f3e8ff";
      ctx.font = `bold ${Math.max(9, Math.floor(tile * 0.2))}px system-ui`;
      ctx.textAlign = "center";
      ctx.fillText(`LIS:${b.outputCount || 0}`, cx, cy + 3);
      ctx.textAlign = "left";
    }

    if (b.id === state.selectedBuildingId) {
      ctx.strokeStyle = state.movingBuildingId === b.id ? "#facc15" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bx + 1, by + 1, tile - 2, tile - 2);
    }
  }

  // 9. Predbežný náhľad stavby / presunu + plávajúce ikonky
  const hover = state.hoverTile;
  if (hover && (state.selectedTool !== "move" || state.movingBuildingId)) {
    const sx = ox + hover.x * tile;
    const sy = oy + hover.y * tile;
    const cx = sx + tile / 2;
    const cy = sy + tile / 2;

    let valid = false;
    if (state.movingBuildingId) {
      const movingObj = state.placedBuildings.find((b) => b.id === state.movingBuildingId);
      valid = movingObj ? canPlaceBuilding(state, movingObj.type, hover.x, hover.y, movingObj.id) : false;
    } else if (state.selectedTool === "demolish") {
      valid = state.placedBuildings.some((b) => b.x === hover.x && b.y === hover.y);
    } else {
      valid = canPlaceBuilding(state, state.selectedTool, hover.x, hover.y);
    }

    ctx.fillStyle = valid ? "rgba(34, 197, 94, 0.24)" : "rgba(239, 68, 68, 0.24)";
    ctx.fillRect(sx + 2, sy + 2, tile - 4, tile - 4);

    ctx.strokeStyle = valid ? "#4ade80" : "#f87171";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(sx + 2, sy + 2, tile - 4, tile - 4);

    if (state.selectedTool === "belt" || state.selectedTool === "miner" || state.movingBuildingId) {
      drawDirectionArrow(ctx, cx, cy, tile * 0.85, state.buildDir || state.beltDir, valid ? "#bbf7d0" : "#fecaca");
    }

    drawFloatingIconsAbove(ctx, cx, sy, [
      { id: "rotate", label: "↻", bg: "#0284c7" },
      { id: "confirm", label: "✓", bg: "#16a34a" }
    ]);
  } else if (selectedBuildingObj && !state.movingBuildingId) {
    const bx = ox + selectedBuildingObj.x * tile;
    const by = oy + selectedBuildingObj.y * tile;
    drawFloatingIconsAbove(ctx, bx + tile / 2, by, [
      { id: "rotate", label: "↻", bg: "#0284c7" },
      { id: "move_b", label: "✥", bg: "#d97706" },
      { id: "sell_b", label: "$", bg: "#dc2626" }
    ]);
  }

  // 10. Druhý hráč v co-ope
  const rp = state.remotePlayer;
  if (rp && rp.active) {
    const rpx = ox + rp.x * tile;
    const rpy = oy + rp.y * tile;

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(rpx, rpy + rp.radius * tile * 0.8, rp.radius * tile * 0.9, rp.radius * tile * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(rpx, rpy, rp.radius * tile, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fef3c7";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 11. Aktívny hráč
  const p = state.player;
  const px = ox + p.x * tile;
  const py = oy + p.y * tile;

  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(px, py + p.radius * tile * 0.8, p.radius * tile * 0.9, p.radius * tile * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(px, py, p.radius * tile, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 2;
  ctx.stroke();

  if (p.carryItem && p.carryCount > 0) {
    ctx.fillStyle = ITEMS[p.carryItem]?.color || "#38bdf8";
    ctx.beginPath();
    ctx.arc(px, py - p.radius * tile - 6, tile * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}
