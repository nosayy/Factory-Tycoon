import { BUILDINGS } from "../Data/buildings.js";
import { ITEMS } from "../Data/items.js";
import { drawBuildingAtlasSprite } from "./atlas-renderer.js?v=atlas-debug-fix-20261212";
import { getBuildingSpriteBounds, getBuildingSpriteIndex, getMinerConveyorLinkProfile } from "./visual-profiles.js";
import { getBuildingRenderRotation } from "./machine-profiles.js";
import {
  getProductionMachineAccent,
  getMachineDetailProfile,
  getMachineAnimationProfile,
  getMachineInputTransferVisualProfiles,
  getMachineOutputTransferVisualProfile,
  getLogisticsConnectionVisuals,
  getLogisticsTransferVisualProfile,
  getMinerExtractionVisualProfile
} from "./machine-profiles.js";

export const SHORT_LABELS = {
  iron_ore: "FeRuda",
  copper_ore: "CuRuda",
  coal: "Uhlie",
  silicon_ore: "SiRuda",
  iron_ingot: "FeIng",
  copper_ingot: "CuIng",
  silicon_wafer: "SiBlok",
  wire_coil: "Drôt",
  iron_plate: "Plát",
  power_coil: "Cievka"
};

export function drawDirArrow(ctx, cx, cy, dir, size, color = "#ffffff") {
  const d = dir || { dx: 1, dy: 0 };
  const angle = Math.atan2(d.dy, d.dx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.65, -size * 0.55);
  ctx.lineTo(-size * 0.65, size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawMachineInputTransferOverlay(ctx, tile, building, state) {
  const profiles = getMachineInputTransferVisualProfiles(state, building);
  if (!profiles.length) return;
  const def = BUILDINGS[building.type] || {};
  const vertical = building.dir?.dx === 0 && building.dir?.dy !== 0;
  const w = Math.max(1, Number(building.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
  const h = Math.max(1, Number(building.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
  const x = Number(building.x) || 0;
  const y = Number(building.y) || 0;
  ctx.save();
  for (const profile of profiles) {
    const sx = (profile.beltX + 0.5) * tile;
    const sy = (profile.beltY + 0.5) * tile;
    const tx = (profile.targetX + 0.5) * tile;
    const ty = (profile.targetY + 0.5) * tile;
    const edgeX = Math.max(x + 0.08, Math.min(x + w - 0.08, profile.targetX + 0.5));
    const edgeY = Math.max(y + 0.08, Math.min(y + h - 0.08, profile.targetY + 0.5));
    const ex = edgeX * tile;
    const ey = edgeY * tile;
    ctx.strokeStyle = profile.color;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = Math.max(2, tile * 0.05);
    ctx.setLineDash([tile * 0.07, tile * 0.05]);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.setLineDash([]);
    const t = Math.max(0.04, Math.min(0.96, profile.progress));
    const px = sx + (tx - sx) * t;
    const py = sy + (ty - sy) * t;
    ctx.globalAlpha = 1;
    ctx.fillStyle = profile.color;
    ctx.shadowColor = profile.color;
    ctx.shadowBlur = tile * 0.13;
    ctx.beginPath(); ctx.arc(px, py, Math.max(2.5, tile * 0.065), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = Math.max(1, tile * 0.016);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawMachineOutputTransferOverlay(ctx, tile, building, state, time) {
  const profile = getMachineOutputTransferVisualProfile(state, building, time);
  if (!profile || profile.status === "EMPTY") return;
  const sourceX = ((profile.sourceX ?? building.x) + 0.5) * tile;
  const sourceY = ((profile.sourceY ?? building.y) + 0.5) * tile;
  const targetX = ((profile.targetX ?? building.x) + 0.5) * tile;
  const targetY = ((profile.targetY ?? building.y) + 0.5) * tile;
  const color = profile.ready ? (ITEMS[profile.itemId]?.color || "#4ade80") : profile.blocked ? "#fb7185" : "#fbbf24";
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = profile.ready ? 0.82 : 0.48;
  ctx.lineWidth = Math.max(2, tile * 0.055);
  ctx.setLineDash(profile.ready ? [tile * 0.08, tile * 0.055] : [tile * 0.035, tile * 0.06]);
  ctx.beginPath(); ctx.moveTo(sourceX, sourceY); ctx.lineTo(targetX, targetY); ctx.stroke();
  ctx.setLineDash([]);
  if (profile.ready) {
    const t = 0.12 + profile.progress * 0.76;
    const x = sourceX + (targetX - sourceX) * t;
    const y = sourceY + (targetY - sourceY) * t;
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = tile * 0.14;
    ctx.beginPath(); ctx.arc(x, y, Math.max(2.5, tile * 0.07), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = Math.max(1, tile * 0.018);
    ctx.stroke();
  } else {
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(targetX, targetY, Math.max(2.5, tile * 0.075), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawMachineFlowOverlay(ctx, tile, building, profile) {
  if (!profile) return;
  const x = building.x * tile;
  const y = building.y * tile;
  const width = Math.max(1, Number(building.w) || 2) * tile;
  const height = Math.max(1, Number(building.h) || 2) * tile;
  const barW = Math.min(width * 0.62, tile * 1.35);
  const barH = Math.max(2, tile * 0.045);
  const left = x + (width - barW) / 2;
  const baseY = y + height - tile * 0.12;
  const outputColor = profile.outputState === "FULL" ? "#fb7185" : profile.outputState === "READY" ? "#4ade80" : "#64748b";
  ctx.save();
  ctx.fillStyle = "rgba(2,8,18,.9)";
  ctx.beginPath();
  ctx.roundRect(left - tile * 0.045, baseY - tile * 0.18, barW + tile * 0.09, tile * 0.31, tile * 0.045);
  ctx.fill();
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(left, baseY - tile * 0.105, barW * Math.min(1, profile.inputCount / 12), barH);
  ctx.fillStyle = outputColor;
  ctx.fillRect(left, baseY - tile * 0.025, barW * profile.outputRatio, barH);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `700 ${Math.max(5, Math.floor(tile * 0.07))}px ui-monospace,monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = profile.outputState === "FULL" ? "VYSTUP PLNÝ" : profile.outputCount > 0 ? "VÝSTUP PRIPRAVENÝ" : profile.inputCount > 0 ? "VSTUP NALOŽENÝ" : "ČAKÁ NA SUROVINY";
  ctx.fillText(label, x + width / 2, baseY + tile * 0.105, width * 0.92);
  ctx.restore();
}

export function drawLogisticsPortOverlay(ctx, tile, building, state) {
  const ports = getLogisticsConnectionVisuals(state, building);
  if (!ports.length) return;
  const centerX = (building.x + Math.max(1, Number(building.w) || Number(BUILDINGS[building.type]?.footprintW) || 1) / 2) * tile;
  const centerY = (building.y + Math.max(1, Number(building.h) || Number(BUILDINGS[building.type]?.footprintH) || 1) / 2) * tile;
  ctx.save();
  for (const port of ports) {
    const targetX = (port.x + 0.5) * tile;
    const targetY = (port.y + 0.5) * tile;
    const dx = targetX - centerX;
    const dy = targetY - centerY;
    const length = Math.hypot(dx, dy) || 1;
    const startX = centerX + dx / length * tile * 0.27;
    const startY = centerY + dy / length * tile * 0.27;
    ctx.strokeStyle = port.color;
    ctx.globalAlpha = port.connected ? 0.9 : 0.45;
    ctx.lineWidth = Math.max(1.5, tile * 0.035);
    ctx.setLineDash(port.connected ? [] : [tile * 0.045, tile * 0.04]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(targetX, targetY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = port.color;
    ctx.beginPath();
    ctx.arc(targetX, targetY, Math.max(2, tile * 0.055), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawLogisticsTransferPulse(ctx, tile, building, state, time, cx, cy) {
  const profile = getLogisticsTransferVisualProfile(state, building, time);
  if (!profile || !profile.ready) return;
  const endX = (profile.targetX + 0.5) * tile;
  const endY = (profile.targetY + 0.5) * tile;
  const t = 0.2 + profile.progress * 0.58;
  const x = cx + (endX - cx) * t;
  const y = cy + (endY - cy) * t;
  const color = ITEMS[profile.itemId]?.color || "#facc15";
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, tile * 0.07);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(endX, endY); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = tile * 0.16;
  ctx.beginPath(); ctx.arc(x, y, Math.max(2.5, tile * 0.075), 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1, tile * 0.018); ctx.stroke();
  ctx.restore();
}

export function drawLogisticsNodeOverlay(ctx, tile, building, profile, cx, cy) {
  if (!profile) return;
  const width = Math.max(1, Number(building.w) || 1) * tile;
  const left = building.x * tile + width / 2 - tile * 0.3;
  const top = building.y * tile + Math.max(0.72, (Number(building.h) || 1) - 0.18) * tile;
  ctx.save();
  ctx.fillStyle = "rgba(2,8,18,.9)";
  ctx.beginPath();
  ctx.roundRect(left, top, tile * 0.6, tile * 0.19, tile * 0.035);
  ctx.fill();
  ctx.fillStyle = profile.color;
  ctx.fillRect(left + tile * 0.035, top + tile * 0.035, tile * 0.53 * profile.fill, tile * 0.035);
  ctx.fillStyle = "#f8fafc";
  ctx.font = `800 ${Math.max(5, Math.floor(tile * 0.065))}px system-ui,sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(profile.label, left + tile * 0.3, top + tile * 0.13);
  ctx.restore();
}

export function drawMinerConveyorLink(ctx, tile, miner, placedBuildings, time) {
  const profile = getMinerConveyorLinkProfile(miner, placedBuildings);
  if (!profile) return;
  const color = profile.connected ? "#4ade80" : "#fbbf24";
  const sx = (profile.sourceX + 0.5) * tile;
  const sy = (profile.sourceY + 0.5) * tile;
  const tx = (profile.targetX + 0.5) * tile;
  const ty = (profile.targetY + 0.5) * tile;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(2,8,18,.9)";
  ctx.lineWidth = Math.max(3, tile * 0.105);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, tile * 0.045);
  ctx.setLineDash(profile.connected ? [tile * 0.09, tile * 0.055] : [tile * 0.035, tile * 0.09]);
  ctx.lineDashOffset = profile.connected ? -((time * tile * 0.3) % (tile * 0.145)) : 0;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(tx, ty, Math.max(2, tile * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = Math.max(1, tile * 0.018);
  ctx.stroke();
  ctx.restore();
}

export function drawMinerExtractionOverlay(ctx, tile, building, deposit, time, status) {
  const profile = getMinerExtractionVisualProfile(building, deposit, time);
  if (!profile) return;
  const cx = profile.centerX * tile;
  const cy = profile.centerY * tile;
  const active = profile.active && Boolean(status?.active);
  ctx.save();
  ctx.globalAlpha = active ? 0.88 : 0.42;
  const contactX = cx + tile * 0.2;
  const contactY = cy + tile * 0.31;
  ctx.strokeStyle = active ? "#7dd3fc" : "#64748b";
  ctx.fillStyle = active ? "#bae6fd" : "#475569";
  ctx.lineWidth = Math.max(1.2, tile * 0.025);
  ctx.beginPath();
  ctx.moveTo(contactX, cy - tile * 0.03);
  ctx.lineTo(contactX, contactY);
  ctx.stroke();
  ctx.translate(contactX, contactY);
  ctx.rotate(profile.rotation);
  for (let blade = 0; blade < 3; blade++) {
    ctx.rotate(Math.PI * 2 / 3);
    ctx.beginPath();
    ctx.moveTo(0, -tile * 0.105);
    ctx.lineTo(tile * 0.035, -tile * 0.025);
    ctx.lineTo(0, tile * 0.025);
    ctx.lineTo(-tile * 0.035, -tile * 0.025);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = active ? 0.22 + profile.contactPulse * 0.5 : 0.16;
  ctx.strokeStyle = active ? "#67e8f9" : "#64748b";
  ctx.lineWidth = Math.max(1, tile * 0.018);
  ctx.beginPath();
  ctx.ellipse(contactX, contactY + tile * 0.045, tile * (0.08 + profile.contactPulse * 0.045), tile * 0.035, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (active) {
    for (let spark = 0; spark < 3; spark++) {
      const angle = time * 4 + spark * Math.PI * 2 / 3;
      const distance = tile * (0.045 + profile.contactPulse * 0.04);
      ctx.beginPath();
      ctx.arc(contactX + Math.cos(angle) * distance, contactY + Math.sin(angle) * distance, Math.max(1, tile * 0.012), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  const barX = cx - tile * 0.23;
  const barY = cy + tile * 0.39;
  const barW = tile * 0.46;
  ctx.fillStyle = "rgba(8,15,24,.88)";
  ctx.fillRect(barX, barY, barW, Math.max(2, tile * 0.045));
  ctx.fillStyle = active ? "#38bdf8" : "#64748b";
  ctx.fillRect(barX, barY, barW * profile.progress, Math.max(2, tile * 0.045));
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `700 ${Math.max(6, Math.floor(tile * 0.075))}px ui-monospace,monospace`;
  ctx.textAlign = "center";
  ctx.fillText(`OUT ${Math.round(profile.bufferRatio * 100)}%`, cx, barY + tile * 0.105);
  ctx.restore();
}

export function drawMachineStatusIndicator(ctx, status, px, py, tile, footprint = { w: 1, h: 1 }) {
  if (!status || status.id === "idle") return;
  const radius = Math.max(3, tile * 0.055);
  const footprintWidth = Math.max(1, Number(footprint?.w) || 1) * tile;
  const x = px + footprintWidth - tile * 0.22;
  const y = py + tile * 0.16;
  ctx.save();
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = "rgba(8, 15, 24, 0.88)";
  ctx.beginPath(); ctx.arc(x, y, radius * 1.65, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = status.color;
  ctx.lineWidth = Math.max(1.3, tile * 0.022);
  ctx.beginPath(); ctx.arc(x, y, radius * 1.25, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = status.color;
  ctx.beginPath(); ctx.arc(x, y, radius * (status.active ? 0.72 : 0.48), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawSpriteMachineActivity(ctx, type, px, py, tile, time, footprint = { w: 1, h: 1 }) {
  const profile = getMachineAnimationProfile(type);
  const footprintWidth = Math.max(1, Number(footprint?.w) || 1) * tile;
  const footprintHeight = Math.max(1, Number(footprint?.h) || 1) * tile;
  const cx = px + footprintWidth * 0.5;
  const cy = py + footprintHeight * 0.48;
  const phase = time * profile.speed + px * 0.013 + py * 0.009;
  const pulse = 0.5 + 0.5 * Math.sin(phase);
  ctx.save();
  ctx.globalAlpha = 0.62 + pulse * 0.32;
  ctx.strokeStyle = profile.color;
  ctx.fillStyle = profile.color;
  ctx.lineWidth = Math.max(1.2, tile * 0.018);
  if (profile.motion === "drill") {
    // Heavy sci-fi mining head: animated hydraulic feed, rotating cutter and impact sparks.
    const headX = cx + tile * 0.34;
    const headY = cy + tile * 0.13;
    const feed = 0.5 + 0.5 * Math.sin(phase * 1.35);
    const vibration = Math.sin(phase * 5.2) * tile * 0.012;
    ctx.save();
    ctx.strokeStyle = "#d7f5ff";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2.5, tile * 0.055);
    ctx.beginPath();
    ctx.moveTo(cx - tile * 0.06, cy - tile * 0.02);
    ctx.lineTo(headX - tile * 0.05, headY + vibration);
    ctx.stroke();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = Math.max(3, tile * 0.075);
    ctx.beginPath();
    ctx.moveTo(headX - tile * 0.08, headY - tile * 0.08);
    ctx.lineTo(headX - tile * 0.08, headY + tile * (0.18 + feed * 0.035) + vibration);
    ctx.stroke();
    ctx.translate(headX, headY + vibration);
    ctx.rotate(phase * 2.4);
    const radius = tile * 0.155;
    ctx.fillStyle = "#c8e7f2";
    ctx.strokeStyle = "#173247";
    ctx.lineWidth = Math.max(1.5, tile * 0.025);
    for (let blade = 0; blade < 6; blade++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.22, -radius * 0.18);
      ctx.lineTo(radius * 0.2, -radius * 1.12);
      ctx.lineTo(radius * 0.52, -radius * 1.02);
      ctx.lineTo(radius * 0.22, radius * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath(); ctx.arc(0, 0, tile * 0.065, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#102536";
    ctx.beginPath(); ctx.arc(0, 0, tile * 0.027, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    for (let ring = 0; ring < 3; ring++) {
      const progress = (time * 0.9 + ring / 3) % 1;
      const radius = tile * (0.12 + progress * 0.24);
      ctx.globalAlpha = (1 - progress) * 0.5;
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = Math.max(1.2, tile * 0.018);
      ctx.beginPath(); ctx.ellipse(headX, headY + tile * 0.22, radius * 1.15, radius * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (let spark = 0; spark < 5; spark++) {
      const angle = time * 5.5 + spark * Math.PI * 2 / 5;
      const distance = tile * (0.18 + (0.5 + 0.5 * Math.sin(phase * 3 + spark)) * 0.13);
      ctx.globalAlpha = 0.35 + pulse * 0.6;
      ctx.fillStyle = spark % 2 ? "#fbbf24" : "#a5f3fc";
      ctx.beginPath();
      ctx.arc(headX + Math.cos(angle) * distance, headY + tile * 0.22 + Math.sin(angle) * distance * 0.42, Math.max(1.8, tile * 0.026), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (profile.motion === "rotor") {
    // Generátor: rotor a pulzujúce elektrické kontakty.
    ctx.save();
    ctx.translate(cx + tile * 0.19, cy + tile * 0.11);
    ctx.rotate(phase * 1.8);
    const radius = tile * 0.075;
    for (let blade = 0; blade < 4; blade++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.ellipse(0, -radius * 0.62, radius * 0.22, radius * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, tile * 0.025, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 0.25 + pulse * 0.55;
    ctx.beginPath(); ctx.arc(cx + tile * 0.19, cy + tile * 0.11, tile * 0.13, phase, phase + Math.PI * 0.8); ctx.stroke();
    // Subtle turbine exhaust shimmer when power demand is active.
    for (let puff = 0; puff < 2; puff++) {
      const drift = (time * 0.45 + puff * 0.5) % 1;
      ctx.globalAlpha = (1 - drift) * 0.24;
      ctx.fillStyle = "#dcfce7";
      ctx.beginPath();
      ctx.arc(cx - tile * 0.22 + Math.sin(phase + puff) * tile * 0.025, cy - tile * 0.16 - drift * tile * 0.24, tile * (0.03 + drift * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (profile.motion === "heat") {
    // Tavná pec: živý plameň, dym z komína a stúpajúce iskry.
    const flicker = 0.5 + 0.5 * Math.sin(phase * 1.7);
    ctx.globalAlpha = 0.22 + flicker * 0.22;
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.ellipse(cx + tile * 0.18, cy + tile * 0.14, tile * (0.14 + flicker * 0.02), tile * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.72 + pulse * 0.24;
    ctx.lineWidth = Math.max(1.4, tile * 0.028);
    ctx.beginPath();
    ctx.moveTo(cx + tile * 0.12, cy + tile * 0.18);
    ctx.quadraticCurveTo(cx + tile * (0.06 + flicker * 0.04), cy + tile * 0.02, cx + tile * 0.2, cy - tile * (0.025 + flicker * 0.035));
    ctx.quadraticCurveTo(cx + tile * 0.31, cy + tile * 0.08, cx + tile * 0.25, cy + tile * 0.18);
    ctx.stroke();
    for (let smoke = 0; smoke < 3; smoke++) {
      const drift = (time * 0.28 + smoke / 3) % 1;
      const sx = cx - tile * 0.14 + Math.sin(time * 1.5 + smoke * 2) * tile * 0.03;
      const sy = py + tile * (0.28 - drift * 0.34);
      ctx.globalAlpha = (1 - drift) * 0.28;
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(sx, sy, tile * (0.038 + drift * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let spark = 0; spark < 3; spark++) {
      const drift = (time * (0.34 + spark * 0.07) + spark * 0.31) % 1;
      const sx = cx + tile * (0.13 + spark * 0.07) + Math.sin(phase + spark) * tile * 0.025;
      const sy = cy + tile * 0.03 - drift * tile * 0.19;
      ctx.globalAlpha = (1 - drift) * 0.75;
      ctx.fillStyle = spark === 1 ? "#fef08a" : "#fb923c";
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(1, tile * 0.018), 0, Math.PI * 2); ctx.fill();
    }
  } else if (profile.motion === "flow") {
    // Rafinéria: kvapky alebo tlakové impulzy prechádzajú potrubím.
    const flow = (time * 0.42) % 1;
    for (let bead = 0; bead < 4; bead++) {
      const progress = (flow + bead / 4) % 1;
      const x = cx - tile * 0.2 + progress * tile * 0.4;
      ctx.globalAlpha = 0.25 + (1 - progress) * 0.65;
      ctx.beginPath(); ctx.arc(x, cy + tile * 0.13 + Math.sin(progress * Math.PI * 2) * tile * 0.018, tile * 0.022, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.35 + pulse * 0.45;
    ctx.beginPath(); ctx.arc(cx + tile * 0.2, cy + tile * 0.1, tile * (0.075 + pulse * 0.012), -Math.PI * 0.7, Math.PI * 0.7); ctx.stroke();
  } else if (profile.motion === "arm") {
    // Lis: rameno vykoná opakovaný lisovací zdvih a krátky návrat.
    const cycle = (time * 0.52) % 1;
    const press = cycle < 0.58 ? cycle / 0.58 : 1 - (cycle - 0.58) / 0.42;
    const angle = -0.5 + press * 0.78;
    ctx.save(); ctx.translate(cx + tile * 0.18, cy + tile * 0.05); ctx.rotate(angle);
    ctx.lineWidth = Math.max(2, tile * 0.04);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, tile * 0.16); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, tile * 0.17, tile * 0.03, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 0.25 + (1 - press) * 0.6;
    ctx.beginPath(); ctx.ellipse(cx + tile * 0.18, cy + tile * 0.24, tile * 0.12, tile * 0.035, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (profile.motion === "containment") {
    // Reaktor: stabilizačný prstenec, chladná para a obiehajúca energetická kapsula.
    ctx.globalAlpha = 0.18 + pulse * 0.2;
    ctx.fillStyle = "#4ade80";
    ctx.beginPath(); ctx.ellipse(cx + tile * 0.18, cy + tile * 0.1, tile * 0.16, tile * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.65 + pulse * 0.25;
    ctx.beginPath(); ctx.arc(cx + tile * 0.18, cy + tile * 0.1, tile * (0.07 + pulse * 0.018), 0, Math.PI * 2); ctx.stroke();
    const angle = phase * 0.7;
    ctx.beginPath(); ctx.arc(cx + tile * 0.18 + Math.cos(angle) * tile * 0.075, cy + tile * 0.1 + Math.sin(angle) * tile * 0.075, tile * 0.022, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.2 + pulse * 0.35;
    ctx.beginPath(); ctx.arc(cx + tile * 0.18, cy + tile * 0.1, tile * 0.14, angle - 0.8, angle + 0.8); ctx.stroke();
    for (let steam = 0; steam < 2; steam++) {
      const drift = (time * 0.32 + steam * 0.5) % 1;
      ctx.globalAlpha = (1 - drift) * 0.24;
      ctx.fillStyle = "#dcfce7";
      ctx.beginPath();
      ctx.arc(cx - tile * 0.28 + steam * tile * 0.56, py + tile * (0.24 - drift * 0.28), tile * (0.035 + drift * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
export function drawProductionMachineUnrotated(ctx, type, px, py, tile, color, selected, time, footprint, status) {
  const spriteIndex = getBuildingSpriteIndex(type);
  const spriteBounds = getBuildingSpriteBounds(tile, footprint);
  if (spriteIndex !== null && spriteIndex > 0 && drawBuildingAtlasSprite(
    ctx, spriteIndex, px + spriteBounds.x, py + spriteBounds.y, spriteBounds.width, spriteBounds.height
  )) {
    // Atlas sprites already contain their own lamps and material highlights.
    // Keep only one operational marker so the machines do not look over-decorated.
    if (!status || status.active) drawSpriteMachineActivity(ctx, type, px, py, tile, time, footprint);
    drawMachineStatusIndicator(ctx, status, px, py, tile, footprint);
    ctx.save();
    if (selected) {
      const fw = Math.max(1, (Number(footprint?.w) || 1) * tile - 4);
      const fh = Math.max(1, (Number(footprint?.h) || 1) * tile - 4);
      const bx = px + 2;
      const by = py + 2;
      const tick = Math.max(5, tile * 0.18);
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = Math.max(1.8, tile * 0.042);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx, by + tick); ctx.lineTo(bx, by); ctx.lineTo(bx + tick, by);
      ctx.moveTo(bx + fw - tick, by); ctx.lineTo(bx + fw, by); ctx.lineTo(bx + fw, by + tick);
      ctx.moveTo(bx, by + fh - tick); ctx.lineTo(bx, by + fh); ctx.lineTo(bx + tick, by + fh);
      ctx.moveTo(bx + fw - tick, by + fh); ctx.lineTo(bx + fw, by + fh); ctx.lineTo(bx + fw, by + fh - tick);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const footprintWidth = Math.max(1, Number(footprint?.w) || 1) * tile;
  const footprintHeight = Math.max(1, Number(footprint?.h) || 1) * tile;
  const x = px + tile * 0.12;
  const y = py + tile * 0.12;
  const w = Math.max(tile * 0.76, footprintWidth - tile * 0.24);
  const h = Math.max(tile * 0.76, footprintHeight - tile * 0.24);
  const pulse = 0.5 + 0.5 * Math.sin(time * 4 + px * 0.03 + py * 0.02);
  const accent = getProductionMachineAccent(type);
  if (!status || status.active) drawSpriteMachineActivity(ctx, type, px, py, tile, time, footprint);
  drawMachineStatusIndicator(ctx, status, px, py, tile, footprint);
  const detail = getMachineDetailProfile(type);
  ctx.save();
  // Základňa a spodný tieň dávajú strojom hĺbku bez samostatných sprite assetov.
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(x + tile * 0.04, y + h - tile * 0.02, w, tile * 0.09);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
  ctx.fillStyle = color;
  ctx.fillRect(x + tile * 0.035, y + h * 0.12, w - tile * 0.07, h * 0.62);
  ctx.strokeStyle = selected ? "#ffffff" : "rgba(148, 163, 184, 0.55)";
  ctx.lineWidth = selected ? 2.4 : Math.max(1, tile * 0.03);
  ctx.strokeRect(x + tile * 0.035, y + h * 0.12, w - tile * 0.07, h * 0.62);

  // Horná hrana a bočný panel vytvárajú konzistentný priemyselný jazyk.
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.moveTo(x + tile * 0.035, y + h * 0.12);
  ctx.lineTo(x + tile * 0.16, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - tile * 0.12, y + h * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = Math.max(1, tile * 0.025);
  ctx.stroke();

  const vent = (vx, vy, vw, vh, count = 3) => {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(vx, vy, vw, vh);
    ctx.strokeStyle = "rgba(226,232,240,0.55)";
    ctx.lineWidth = Math.max(1, tile * 0.018);
    for (let i = 1; i < count; i++) {
      const sx = vx + (vw / count) * i;
      ctx.beginPath(); ctx.moveTo(sx, vy + 2); ctx.lineTo(sx, vy + vh - 2); ctx.stroke();
    }
  };

  if (type === "miner") {
    // Vŕtacia hlava a teleskopický hrot.
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + w * 0.3, y + h * 0.23, w * 0.4, h * 0.38);
    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.53);
    ctx.rotate(time * 2.8);
    ctx.fillStyle = accent;
    ctx.beginPath();
    for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2===0?w*.29:w*.12;const px=Math.cos(a)*rr,py=Math.sin(a)*rr;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
    ctx.closePath();ctx.fill();
    ctx.strokeStyle="#e0f2fe";ctx.lineWidth=Math.max(1,tile*.025);ctx.stroke();
    ctx.fillStyle="#0f172a";ctx.beginPath();ctx.arc(0,0,tile*.07,0,Math.PI*2);ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + w * 0.2, y + h * 0.2, w * 0.6, h * 0.1);
  } else if (type === "generator") {
    vent(x + w * 0.13, y + h * 0.28, w * 0.42, h * 0.28, 4);
    const fanX=x+w*.72,fanY=y+h*.43,fanR=tile*.105;
    ctx.fillStyle="#0f172a";ctx.beginPath();ctx.arc(fanX,fanY,fanR*1.35,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.translate(fanX,fanY);ctx.rotate(time*5);ctx.fillStyle=accent;
    for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.ellipse(0,-fanR*.55,fanR*.23,fanR*.55,0,0,Math.PI*2);ctx.fill();}
    ctx.restore();
    ctx.strokeStyle="#ecfccb";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(fanX,fanY,fanR*1.35,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle="#0f172a";ctx.fillRect(x+w*.64,y+h*.62,w*.17,h*.07);
  } else if (type === "smelter") {
    ctx.fillStyle = "#431407";
    ctx.fillRect(x + w * 0.26, y + h * 0.2, w * 0.48, h * 0.48);
    ctx.fillStyle="#7c2d12";ctx.fillRect(x+w*.34,y+h*.08,w*.32,h*.16);
    ctx.fillStyle="#fdba74";ctx.globalAlpha=.55+pulse*.4;
    ctx.beginPath();ctx.moveTo(x+w*.35,y+h*.62);ctx.quadraticCurveTo(x+w*(.28+pulse*.05),y+h*.36,x+w*.5,y+h*.27);ctx.quadraticCurveTo(x+w*(.72-pulse*.04),y+h*.39,x+w*.65,y+h*.62);ctx.closePath();ctx.fill();
    ctx.fillStyle="#fff7ed";ctx.globalAlpha=.8;ctx.beginPath();ctx.ellipse(x+w*.5,y+h*.51,w*.075,h*.11,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  } else if (type === "refinery") {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(x + w * 0.16, y + h * 0.2, w * 0.2, h * 0.5);
    ctx.fillRect(x + w * 0.64, y + h * 0.2, w * 0.2, h * 0.5);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(x + w * 0.22, y + h * 0.13, w * 0.08, h * 0.12);
    ctx.fillRect(x + w * 0.7, y + h * 0.13, w * 0.08, h * 0.12);
    ctx.strokeStyle=accent;ctx.lineWidth=Math.max(2,tile*.045);
    ctx.beginPath();ctx.moveTo(x+w*.25,y+h*.3);ctx.lineTo(x+w*.75,y+h*.3);ctx.lineTo(x+w*.75,y+h*.55);ctx.stroke();
    const flow=(time*1.4)%1;ctx.fillStyle="#fef3c7";ctx.beginPath();ctx.arc(x+w*(.25+.5*flow),y+h*.3,tile*.045,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#fbbf24";ctx.fillRect(x+w*.43,y+h*.66,w*.14,h*.05);
  } else if (type === "assembler") {
    vent(x + w * 0.13, y + h * 0.24, w * 0.74, h * 0.12, 5);
    ctx.fillStyle = "#312e81";
    ctx.fillRect(x + w * 0.28, y + h * 0.4, w * 0.44, h * 0.25);
    ctx.fillStyle=accent;const armAngle=Math.sin(time*2.7)*.28;
    ctx.save();ctx.translate(x+w*.5,y+h*.42);ctx.rotate(armAngle);ctx.fillRect(-w*.07,0,w*.14,h*.25);
    ctx.fillStyle="#f5d0fe";ctx.beginPath();ctx.arc(0,h*.27,tile*.065,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.fillStyle="#0f172a";ctx.fillRect(x+w*.25,y+h*.68,w*.5,h*.045);
  } else if (type === "nuclear_reactor") {
    ctx.fillStyle = "#14532d";
    ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.43, w * 0.29, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = Math.max(2, tile * 0.055);
    ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.43, w * (0.2 + pulse * 0.018), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#dcfce7";
    ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.43, tile * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + w * 0.18, y + h * 0.08, w * 0.16, h * 0.2);
    ctx.fillRect(x + w * 0.66, y + h * 0.08, w * 0.16, h * 0.2);
    ctx.strokeStyle = "rgba(134,239,172,.75)";
    ctx.lineWidth = Math.max(1.2,tile*.025);
    ctx.beginPath();
    ctx.arc(x+w*.5,y+h*.43,w*.38,-pulse*1.1,Math.PI+pulse*1.1); ctx.stroke();
  }
  // Kontrolky a pásy na podstavci.
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.55 + pulse * 0.4;
  ctx.fillRect(x + w * 0.12, y + h * 0.79, w * 0.12, h * 0.06);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(x + w * 0.36, y + h * 0.79, w * 0.52, h * 0.06);

  // Recessed service bay, corner fasteners and a three-state diagnostic strip.
  // These details stay deliberately broad so they remain legible on a tablet.
  ctx.fillStyle = detail.panel;
  ctx.fillRect(x + w * .69, y + h * .53, w * .19, h * .17);
  ctx.strokeStyle = detail.trim;
  ctx.lineWidth = Math.max(1, tile * .018);
  ctx.strokeRect(x + w * .69, y + h * .53, w * .19, h * .17);
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(x + w * .715, y + h * .565, w * .14, h * .035);
  for (let i = 0; i < 3; i++) {
    const lit = Math.sin(time * 3 + i * 1.7 + px * .01) > -.35;
    ctx.fillStyle = lit ? (i === 0 ? detail.trim : detail.warning) : "#334155";
    ctx.beginPath();
    ctx.arc(x + w * (.735 + i * .045), y + h * .65, Math.max(1.2, tile * .018), 0, Math.PI * 2);
    ctx.fill();
  }
  // Four visible casing fasteners anchor the machine to its foundation.
  ctx.fillStyle = "#cbd5e1";
  for (const [bx, by] of [[.09,.18],[.91,.18],[.09,.72],[.91,.72]]) {
    const radius = Math.max(1, tile * .018);
    ctx.beginPath(); ctx.arc(x + w * bx, y + h * by, radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#475569"; ctx.lineWidth = Math.max(.7, tile * .012);
    ctx.beginPath(); ctx.moveTo(x + w * bx - radius*.55, y + h * by); ctx.lineTo(x + w * bx + radius*.55, y + h * by); ctx.stroke();
  }
  // Short hazard-marked service lip is type-tinted, not a generic yellow stripe.
  ctx.fillStyle = detail.warning;
  ctx.globalAlpha = .72;
  ctx.fillRect(x + w * .39, y + h * .735, w * .23, Math.max(1.2, tile * .022));
  ctx.globalAlpha = 1;

  // Fine industrial edge lighting unifies the silhouettes without hiding their
  // distinct working parts. Keep the brightest accents on the upper-left edge.
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = "rgba(226, 240, 252, 0.78)";
  ctx.lineWidth = Math.max(0.8, tile * 0.018);
  ctx.beginPath();
  ctx.moveTo(x + tile * 0.055, y + h * 0.16);
  ctx.lineTo(x + tile * 0.16, y + tile * 0.025);
  ctx.lineTo(x + w - tile * 0.14, y + tile * 0.025);
  ctx.stroke();

  // A short, material-tinted service strip makes machine type accents readable
  // at normal mobile zoom without relying on tiny labels.
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = accent;
  ctx.fillRect(x + w * 0.08, y + h * 0.9, w * 0.2, Math.max(1.5, tile * 0.025));
  ctx.globalAlpha = 0.42 + pulse * 0.18;
  ctx.fillRect(x + w * 0.34, y + h * 0.9, w * 0.58, Math.max(1.5, tile * 0.025));
  ctx.restore();
}


export function drawProductionMachine(ctx, type, px, py, tile, color, selected, time, dir, footprint, status) {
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

