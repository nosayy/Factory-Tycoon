import { ITEMS } from "../Data/items.js";
import { getSpecialStructureTileBounds } from "../Data/specialStructureGeometry.js?v=special-geometry-v1";
import { drawBuildingAtlasSprite, drawRuinAtlasSprite, drawSpecialStructureSprite, drawStructureSvgSprite } from "./atlas-renderer.js?v=atlas-debug-fix-20261212";
import { drawSpecialStructureAmbientAnimation } from "./building-animation-renderer.js";
import { getRuinLandmarkScale } from "./biome-profiles.js";
import { getDroneDockPoint, getDroneRoutePoints, getDroneFlightProfile, pickHudSafeLabelBox } from "./visual-profiles.js";

const HUB_STORAGE_SHORT_LABELS = {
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

const RUIN_BIOME_COLORS = {
  rustlands: ["rgba(155, 104, 64, 0.18)", "#d7a36c"],
  copper_dunes: ["rgba(226, 138, 69, 0.18)", "#f4b56b"],
  silicon_highlands: ["rgba(120, 216, 239, 0.18)", "#8be9f5"],
  carbon_basin: ["rgba(141, 161, 139, 0.18)", "#a3e6b5"],
  volcanic_rift: ["rgba(251, 120, 74, 0.18)", "#fb8b62"]
};

import {
  drawDirArrow,
  drawMachineInputTransferOverlay,
  drawMachineOutputTransferOverlay,
  drawMachineFlowOverlay,
  drawLogisticsPortOverlay,
  drawLogisticsTransferPulse,
  drawLogisticsNodeOverlay,
  drawMinerConveyorLink,
  drawMinerExtractionOverlay,
  drawMachineStatusIndicator,
  drawSpriteMachineActivity,
  drawProductionMachineUnrotated
} from "./machine-renderer.js?v=atlas-debug-fix-20261212";

export function drawWorldStructure(ctx, tile, rect, fillColor, borderColor, title, subtitleLines = [], options = {}) {
  const px = rect.x * tile;
  const py = rect.y * tile;
  const pw = rect.w * tile;
  const ph = rect.h * tile;
  const cx = px + pw / 2;
  const safeTile = Math.max(1, Number(tile) || 1);
  const labelWidth = Math.min(pw * 0.86, Math.max(safeTile * 1.15, String(title || "").length * safeTile * 0.105));
  const labelHeight = Math.max(7, safeTile * 0.22);

  ctx.save();
  // Ground contact only: special atlas sprites extend below their logical
  // footprint, so their shadow anchor follows the visible sprite baseline.
  const shadow = options.shadowProfile || {};
  const shadowX = px + pw * (Number.isFinite(shadow.x) ? shadow.x : 0.5);
  const shadowY = py + safeTile * (Number.isFinite(shadow.y) ? shadow.y : rect.h * 0.78);
  const shadowWidth = pw * (Number.isFinite(shadow.rx) ? shadow.rx : 0.39);
  const shadowHeight = Math.max(2, safeTile * (Number.isFinite(shadow.ry) ? shadow.ry : rect.h * 0.105));
  ctx.fillStyle = "rgba(3, 8, 14, .30)";
  ctx.beginPath();
  ctx.ellipse(shadowX, shadowY, shadowWidth, shadowHeight, 0, 0, Math.PI * 2);
  ctx.fill();

  // A compact floating nameplate identifies the facility without colliding with HUD panels.
  const labelX = cx - labelWidth / 2;
  const defaultLabelY = py + safeTile * 0.035;
  const belowLabelY = py + ph + safeTile * 0.18;
  const labelBox = options.hudLayout?.pinLabelsToStructures
    ? { y: defaultLabelY, hidden: false }
    : pickHudSafeLabelBox(
      labelX,
      defaultLabelY,
      belowLabelY,
      labelWidth,
      labelHeight + (subtitleLines.length ? safeTile * 0.2 : 0),
      options.hudLayout
    );
  if (!labelBox.hidden) {
    const labelY = labelBox.y;
    ctx.fillStyle = "rgba(7, 15, 25, .88)";
    ctx.beginPath();
    ctx.roundRect(labelX, labelY, labelWidth, labelHeight, Math.max(2, safeTile * .055));
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = Math.max(1, safeTile * .018);
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = `800 ${Math.max(6, Math.floor(safeTile * .115))}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, cx, labelY + labelHeight * .52, labelWidth - safeTile * .12);

    if (subtitleLines.length && ph > safeTile * .95) {
      ctx.fillStyle = borderColor;
      ctx.globalAlpha = .9;
      ctx.font = `700 ${Math.max(6, Math.floor(safeTile * .105))}px system-ui, sans-serif`;
      const detail = subtitleLines[0];
      ctx.fillText(detail, cx, labelY + labelHeight + safeTile * .12, pw * .9);
    }
  }
  ctx.restore();
}

export function getSpecialStructureRenderBounds(type, tile, rect) {
  const size = Math.max(1, Number(tile) || 1);
  const bounds = getSpecialStructureTileBounds(type, rect);
  if (!bounds) return null;
  return {
    x: bounds.x * size,
    y: bounds.y * size,
    width: bounds.width * size,
    height: bounds.height * size,
    baselineY: bounds.baselineY * size
  };
}

export function drawStructureStatusLight(ctx, x, y, tile, color, timeSeconds = 0, phase = 0) {
  const tileSize = Math.max(1, Number(tile) || 1);
  const time = Number.isFinite(Number(timeSeconds)) ? Number(timeSeconds) : 0;
  const pulse = 0.62 + 0.38 * Math.sin(time * 2.7 + phase);
  const radius = Math.max(1.8, tileSize * 0.045);
  ctx.save();
  ctx.globalAlpha = 0.55 + pulse * 0.35;
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.86;
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function getFurnaceConstructionStage(furnace) {
  const total = Math.max(1, (Number(furnace?.requiredIron) || 4) + (Number(furnace?.requiredCoal) || 2));
  const delivered = Math.max(0, Number(furnace?.deliveredIron) || 0) + Math.max(0, Number(furnace?.deliveredCoal) || 0);
  return furnace?.completed ? 3 : delivered <= 0 ? 0 : delivered >= Math.ceil(total * .5) ? 2 : 1;
}

export function getLaunchModuleVisualStage(module) {
  return module?.completed ? 4 : Math.max(0, Math.min(3, Math.floor(Number(module?.phaseIndex) || 0)));
}

function drawFurnaceFoundation(ctx, tile, bounds) {
  const cx = bounds.x + bounds.width / 2;
  const top = bounds.y + bounds.height * 0.53;
  const rx = bounds.width * 0.46;
  const ry = Math.max(tile * 0.2, bounds.height * 0.2);
  ctx.save();
  ctx.fillStyle = "rgba(12, 24, 34, .94)";
  ctx.strokeStyle = "#8293a0";
  ctx.lineWidth = Math.max(1.5, tile * 0.055);
  ctx.beginPath();
  ctx.moveTo(cx, top - ry);
  ctx.lineTo(cx + rx, top);
  ctx.lineTo(cx, top + ry);
  ctx.lineTo(cx - rx, top);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#d6a36a";
  ctx.lineWidth = Math.max(1, tile * 0.025);
  ctx.setLineDash([tile * 0.14, tile * 0.09]);
  ctx.beginPath();
  ctx.moveTo(cx, top - ry * 0.72);
  ctx.lineTo(cx + rx * 0.78, top);
  ctx.lineTo(cx, top + ry * 0.72);
  ctx.lineTo(cx - rx * 0.78, top);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [dx, dy] of [[0, -ry * .68], [rx * .78, 0], [0, ry * .68], [-rx * .78, 0]]) {
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(cx + dx, top + dy, Math.max(1.5, tile * .035), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFurnaceSiteStructure(ctx, tile, furnace, time, hudLayout = null) {
  if (!furnace) return;
  const stage = getFurnaceConstructionStage(furnace);
  const labels = ["STAVENISKO", "OPRAVA A VÝSTAVBA", "PLNÁ PREVÁDZKA", "AKTÍVNE TAVENIE"];
  const colors = ["#d6a36a", "#94a3b8", "#fdba74", "#fb923c"];
  drawWorldStructure(ctx, tile, furnace, "rgba(12, 24, 34, .18)", colors[stage], labels[stage], [
    `Fe ${furnace.deliveredIron || 0}/${furnace.requiredIron || 4} • C ${furnace.deliveredCoal || 0}/${furnace.requiredCoal || 2}`
  ], { shadowProfile: { y: 1.96, rx: 0.40, ry: 0.12 }, hudLayout });
  const bounds = getSpecialStructureRenderBounds("furnaceSite", tile, furnace);
  if (bounds) {
    const rendered = drawSpecialStructureSprite(ctx, `furnace_${stage}`, bounds.x, bounds.y, bounds.width, bounds.height);
    if (!rendered && stage === 0) drawFurnaceFoundation(ctx, tile, bounds);
  }
  drawSpecialStructureAmbientAnimation(ctx, "furnace", furnace, tile, time, { stage });
  drawStructureStatusLight(ctx, furnace.x * tile + tile * 1.48, furnace.y * tile + tile * .98, tile,
    stage === 3 ? "#fb923c" : stage === 2 ? "#fdba74" : "#cbd5e1", time, 0.2);
}

export function drawLaunchModuleStructure(ctx, tile, module, phaseIndex, completed, phaseText, detailText, time, hudLayout = null) {
  if (!module) return;
  const stage = getLaunchModuleVisualStage({ completed, phaseIndex });
  const titles = ["ZÁKLADNÝ TRUP", "KONŠTRUKCIA MODULU", "ENERGETICKÉ JADRO", "ŠTARTOVACIE ZOSTAVY", "MODUL PRIPRAVENÝ"];
  drawWorldStructure(ctx, tile, module, "rgba(20, 24, 48, .18)", completed ? "#86efac" : "#c4b5fd", titles[stage], [phaseText],
    { shadowProfile: { y: 1.96, rx: 0.40, ry: 0.12 }, hudLayout });
  const bounds = getSpecialStructureRenderBounds("launchPad", tile, module);
  if (bounds) drawSpecialStructureSprite(ctx, `launch_module_${stage}`, bounds.x, bounds.y, bounds.width, bounds.height);
  drawSpecialStructureAmbientAnimation(ctx, "launch", module, tile, time, { completed, stage });
  drawStructureStatusLight(ctx, module.x * tile + tile * 2.28, module.y * tile + tile * .98, tile,
    completed ? "#86efac" : stage >= 2 ? "#67e8f9" : "#c4b5fd", time, 1.1);
}

export function drawExpeditionCenter(ctx, tile, rect, mission, time, hudLayout = null) {
  if (!rect) return;
  const active = mission.status === "active";
  const ready = mission.status === "ready";
  const title = ready ? "NÁVRAT TÍMU" : active ? "V TERÉNE" : "EXPEDÍCIE";
  const subtitle = active ? `NÁVRAT ${Math.ceil(mission.remaining || 0)} s` : ready ? "VYZDVIHNI ZÁSIELKU" : "VÝPRAVY A PRIESKUM";
  const color = active ? "#fbbf24" : ready ? "#86efac" : "#67e8f9";
  drawWorldStructure(ctx, tile, rect, "rgba(8, 24, 34, .18)", color, title, [subtitle],
    { shadowProfile: { y: 1.96, rx: 0.40, ry: 0.12 }, hudLayout });
  const bounds = getSpecialStructureRenderBounds("expeditionPad", tile, rect);
  if (bounds) drawSpecialStructureSprite(ctx, "expedition_center", bounds.x, bounds.y, bounds.width, bounds.height);
  drawSpecialStructureAmbientAnimation(ctx, "expedition", rect, tile, time, { mission });
  drawStructureStatusLight(ctx, rect.x * tile + tile * 1.48, rect.y * tile + tile * .98, tile, color, time, 2.1);
}

export function drawMarketPost(ctx, tile, rect, time, hudLayout = null) {
  if (!rect) return;
  drawWorldStructure(ctx, tile, rect, "rgba(42, 23, 8, .16)", "#fbbf24", "VÝKUPŇA", ["SUROVINY • CR", "PREDAJ MATERIÁLU"],
    { shadowProfile: { y: 1.96, rx: 0.40, ry: 0.12 }, hudLayout });
  const bounds = getSpecialStructureRenderBounds("marketPost", tile, rect);
  if (bounds) drawSpecialStructureSprite(ctx, "market_post", bounds.x, bounds.y, bounds.width, bounds.height);
  drawSpecialStructureAmbientAnimation(ctx, "market", rect, tile, time);
  drawStructureStatusLight(ctx, rect.x * tile + tile * 1.48, rect.y * tile + tile * .98, tile, "#fbbf24", time, 3.1);
}

export function getRuinDiscoverySignalProfile(ruin, timeSeconds = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  if (!ruin || typeof ruin !== "object") return null;
  const discovered = Boolean(ruin.discovered);
  const x = Number.isFinite(Number(ruin.x)) ? Number(ruin.x) : 0;
  const y = Number.isFinite(Number(ruin.y)) ? Number(ruin.y) : 0;
  const phase = time * (discovered ? 0.55 : 1.35) + x * 0.7 + y * 0.4;
  return {
    discovered,
    pulse: 0.5 + 0.5 * Math.sin(phase),
    sweep: ((time * (discovered ? 0.08 : 0.22) + x * 0.13 + y * 0.07) % 1 + 1) % 1,
    color: discovered ? "#67e8f9" : "#fbbf24"
  };
}

export function drawRuinDiscoveryGroundSignal(ctx, ruin, tile, cx, cy, time) {
  const profile = getRuinDiscoverySignalProfile(ruin, time);
  if (!profile || tile < 14) return;
  const rx = tile * (profile.discovered ? 0.42 : 0.48);
  const ry = rx * 0.5;
  const groundY = cy + tile * 0.16;
  ctx.save();
  ctx.globalAlpha = profile.discovered ? 0.18 : 0.26 + profile.pulse * 0.16;
  ctx.strokeStyle = profile.color;
  ctx.lineWidth = Math.max(1, tile * 0.02);
  // Subtle isometric diamond corner ticks embedded in ground (no bullseye halo rings).
  const corners = [
    [cx, groundY - ry, tile * 0.08, tile * 0.04],
    [cx + rx, groundY, -tile * 0.08, -tile * 0.04],
    [cx, groundY + ry, -tile * 0.08, -tile * 0.04],
    [cx - rx, groundY, tile * 0.08, tile * 0.04]
  ];
  ctx.beginPath();
  for (const [x0, y0, dx, dy] of corners) {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + dx, y0 + dy);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawRuinLandmark(ctx, ruin, tile, cx, cy, time, hudLayout = null) {
  const palette = RUIN_BIOME_COLORS[ruin.biome] || ["rgba(45, 212, 191, 0.12)", "#99f6e4"];
  const surveyed = ruin.discovered && ruin.choice === "survey";
  const restored = ruin.discovered && !surveyed;
  const accent = surveyed ? "#67e8f9" : restored ? "#cbd5e1" : palette[1];
  const metal = surveyed ? "#164e63" : restored ? "#475569" : "#334155";
  const stone = ruin.biome === "volcanic_rift" ? "#29232a" : ruin.biome === "silicon_highlands" ? "#263746" : "#3b332d";
  const pulse = (Math.sin(time * 2.2 + ruin.x * 0.7 + ruin.y * 0.4) + 1) * 0.5;
  const s = getRuinLandmarkScale(tile);

  // The atlas supplies the authored silhouette; discovery state and label
  // are rendered separately so atlas loading never hides gameplay information.
  const hasAtlasSprite = drawRuinAtlasSprite(ctx, ruin, cx, cy, s * 1.42);
  ctx.save();
  ctx.translate(cx, cy);
  if (!hasAtlasSprite) {
    ctx.globalAlpha = surveyed ? 0.94 : restored ? 0.82 : 0.9;

  // Spoločná kamenná základňa a tieň.
  ctx.fillStyle = "rgba(2, 6, 12, 0.42)";
  ctx.beginPath();
  ctx.ellipse(0, s * 0.12, s * 0.48, s * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = stone;
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1.2, s * 0.035);
  ctx.beginPath();
  ctx.roundRect(-s * 0.43, -s * 0.12, s * 0.86, s * 0.42, s * 0.06);
  ctx.fill();
  ctx.stroke();

  if (ruin.biome === "rustlands") {
    // Zrútený železitý archív s nosnými piliermi a vrstvenou strechou.
    ctx.fillStyle = metal;
    ctx.fillRect(-s * 0.34, -s * 0.54, s * 0.13, s * 0.63);
    ctx.fillRect(s * 0.21, -s * 0.43, s * 0.13, s * 0.52);
    ctx.fillRect(-s * 0.34, -s * 0.55, s * 0.68, s * 0.12);
    ctx.fillStyle = accent;
    ctx.fillRect(-s * 0.25, -s * 0.29, s * 0.49, s * 0.035);
    ctx.fillRect(-s * 0.22, -s * 0.17, s * 0.38, s * 0.025);
  } else if (ruin.biome === "copper_dunes") {
    // Komunikačný relé so stožiarom, parabolou a panelom.
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(2, s * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.08); ctx.lineTo(0, -s * 0.62);
    ctx.moveTo(-s * 0.18, -s * 0.08); ctx.lineTo(0, -s * 0.53); ctx.lineTo(s * 0.18, -s * 0.08);
    ctx.stroke();
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.ellipse(s * 0.16, -s * 0.5, s * 0.2, s * 0.1, -0.5, Math.PI, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f4b56b";
    ctx.fillRect(-s * 0.33, -s * 0.04, s * 0.19, s * 0.13);
  } else if (ruin.biome === "silicon_highlands") {
    // Laboratórium obklopené tromi prizmatickými ihlami.
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(-s * 0.25, -s * 0.1); ctx.lineTo(-s * 0.18, -s * 0.4);
    ctx.lineTo(0, -s * 0.5); ctx.lineTo(s * 0.18, -s * 0.4);
    ctx.lineTo(s * 0.25, -s * 0.1); ctx.closePath();
    ctx.fill(); ctx.stroke();
    for (const [x, h] of [[-0.31, 0.36], [0, 0.62], [0.3, 0.43]]) {
      ctx.fillStyle = "#67c8df";
      ctx.beginPath();
      ctx.moveTo(s * x, -s * 0.08 - s * h);
      ctx.lineTo(s * (x + 0.075), -s * 0.08 - s * h * 0.36);
      ctx.lineTo(s * x, -s * 0.08);
      ctx.lineTo(s * (x - 0.075), -s * 0.08 - s * h * 0.36);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = "#d9faff";
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, -s * 0.02); ctx.lineTo(-s * 0.16, s * 0.19);
    ctx.lineTo(s * 0.16, s * 0.19); ctx.lineTo(s * 0.16, -s * 0.02);
    ctx.stroke();
  } else if (ruin.biome === "carbon_basin") {
    // Opustená čerpacia stanica s tlakovými nádržami a ramenom pumpy.
    ctx.fillStyle = metal; ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.2, s * 0.03);
    ctx.beginPath();
    ctx.roundRect(-s * 0.32, -s * 0.43, s * 0.2, s * 0.48, s * 0.07);
    ctx.roundRect(s * 0.12, -s * 0.33, s * 0.2, s * 0.38, s * 0.07);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.46); ctx.lineTo(s * 0.24, -s * 0.57);
    ctx.lineTo(s * 0.34, -s * 0.48); ctx.moveTo(s * 0.24, -s * 0.57);
    ctx.lineTo(s * 0.18, -s * 0.18); ctx.stroke();
    ctx.fillStyle = "#a3e6b5";
    ctx.fillRect(-s * 0.25, -s * 0.3, s * 0.06, s * 0.08);
  } else if (ruin.biome === "volcanic_rift") {
    // Vulkanický dátový trezor s masívnym kruhovým pancierovým uzáverom.
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, -s * 0.08); ctx.lineTo(-s * 0.34, -s * 0.49);
    ctx.lineTo(-s * 0.18, -s * 0.62); ctx.lineTo(s * 0.2, -s * 0.62);
    ctx.lineTo(s * 0.38, -s * 0.42); ctx.lineTo(s * 0.43, -s * 0.08);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#171b24";
    ctx.beginPath(); ctx.arc(0, -s * 0.29, s * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = Math.max(2, s * 0.045);
    ctx.beginPath(); ctx.arc(0, -s * 0.29, s * 0.16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.14); ctx.lineTo(-s * 0.2, s * 0.04); ctx.lineTo(-s * 0.08, s * 0.17);
    ctx.moveTo(s * 0.18, s * 0.16); ctx.lineTo(s * 0.3, s * 0.03); ctx.lineTo(s * 0.42, s * 0.12);
    ctx.stroke();
  }

  }

  // Amber značí neobjavenú lokalitu, S vedecký sken a R obnovenú ruinu.
  if (!ruin.discovered) {
    ctx.globalAlpha = 0.6 + pulse * 0.3;
    ctx.fillStyle = "#fef3c7";
    ctx.font = `700 ${Math.max(8, Math.floor(s * 0.22))}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("✧", 0, -s * 0.44);
  } else {
    ctx.globalAlpha = surveyed ? 0.65 + pulse * 0.25 : 0.88;
    ctx.fillStyle = accent;
    ctx.font = `700 ${Math.max(8, Math.floor(s * 0.17))}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(surveyed ? "S" : "R", 0, -s * 0.42);
  }

  // Názov lokality zostáva pri jej siluete; ak zasahuje do HUD panelu, schová sa alebo posunie.
  const label = String(ruin.name || "STARÁ LOKALITA");
  ctx.font = `700 ${Math.max(7, Math.min(10, Math.floor(s * 0.17)))}px system-ui, sans-serif`;
  const labelWidth = Math.min(s * 2.8, ctx.measureText(label).width + s * 0.24);
  const labelHeight = s * 0.25;
  const labelBox = pickHudSafeLabelBox(cx - labelWidth / 2, cy + s * 0.34, cy - s * 0.72, labelWidth, labelHeight, hudLayout);
  if (!labelBox.hidden) {
    const localLabelY = labelBox.y - cy;
    ctx.fillStyle = "rgba(8, 13, 22, 0.88)";
    ctx.beginPath();
    ctx.roundRect(-labelWidth / 2, localLabelY, labelWidth, labelHeight, s * 0.045);
    ctx.fill();
    ctx.fillStyle = surveyed ? "#a5f3fc" : restored ? "#e2e8f0" : "#fde68a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, localLabelY + labelHeight * 0.5, labelWidth - s * 0.12);
  }
  ctx.restore();
}

export function formatHubStorageLines(storage) {
  const st = storage || {};
  const entries = Object.entries(st)
    .filter(([, qty]) => (Number(qty) || 0) > 0)
    .map(([id, qty]) => `${HUB_STORAGE_SHORT_LABELS[id] || ITEMS[id]?.name || id}:${qty}`);

  if (entries.length === 0) {
    return ["Prázdny sklad"];
  }

  const lines = [];
  for (let i = 0; i < entries.length; i += 2) {
    lines.push(entries.slice(i, i + 2).join("  "));
  }
  return lines.slice(0, 5);
}


export function getHubVisualProfile() {
  return {
    shell: "#102b3c",
    deck: "#1e5268",
    edge: "#38bdf8",
    glass: "#7dd3fc",
    core: "#bae6fd",
    accent: "#fef08a"
  };
}

export function getHubOperationalVisualProfile(storage, timeSeconds = 0) {
  const values = Object.values(storage || {}).map((value) => Math.max(0, Number(value) || 0));
  const totalItems = values.reduce((sum, value) => sum + value, 0);
  const activeSlots = values.filter((value) => value > 0).length;
  const time = Number.isFinite(Number(timeSeconds)) ? Number(timeSeconds) : 0;
  return {
    totalItems,
    activeSlots,
    pulse: 0.5 + 0.5 * Math.sin(time * 2.4),
    scanAngle: ((time * 0.72) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2),
    status: totalItems > 0 ? "STORAGE_ACTIVE" : "STANDBY"
  };
}

export function getHubDroneTrafficProfile(state, timeSeconds = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const units = Array.isArray(state?.drones?.units) ? state.drones.units : [];
  const hub = getDroneDockPoint(state?.hub);
  let docked = 0;
  let approaching = 0;
  let active = 0;
  for (let index = 0; index < units.length; index++) {
    const drone = units[index];
    const route = getDroneRoutePoints(state, drone);
    const cycle = ((time / 5.5 + index * 0.37) % 2 + 2) % 2;
    const returning = cycle > 1;
    const progress = returning ? 2 - cycle : cycle;
    const flight = getDroneFlightProfile(returning ? route.to : route.from, returning ? route.from : route.to, progress, returning ? "returning" : "outbound");
    const distance = Math.hypot(flight.x - hub.x, flight.y - hub.y);
    if (distance <= 0.16) docked++;
    else if (distance <= 0.8) approaching++;
    if (distance > 0.16) active++;
  }
  return { docked, approaching, active, total: units.length, status: docked > 0 ? "DOCKED" : approaching > 0 ? "APPROACHING" : active > 0 ? "IN_FLIGHT" : "IDLE" };
}

export function getHubDockingVisualProfile(timeSeconds = 0, dockedDroneCount = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const count = Math.max(0, Math.floor(Number(dockedDroneCount) || 0));
  return {
    pulse: 0.5 + 0.5 * Math.sin(time * 1.8),
    beaconPhase: ((time * 0.45) % 1 + 1) % 1,
    occupiedBays: Math.min(4, count),
    availableBays: Math.max(0, 4 - Math.min(4, count))
  };
}

export function drawHubAtlasDockingOverlay(ctx, tile, hub, state, time) {
  const x = hub.x * tile, y = hub.y * tile, w = hub.w * tile, h = hub.h * tile;
  const cx = x + w / 2, front = y + h + tile * 0.13;
  const profile = getHubDockingVisualProfile(time, getHubDroneTrafficProfile(state, time).docked);
  ctx.save();
  // A compact four-bay landing apron remains visible with either atlas or procedural art.
  ctx.globalAlpha = 0.34 + profile.pulse * 0.22;
  ctx.fillStyle = "#0b2535";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = Math.max(1, tile * 0.025);
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.34, front - tile * 0.075, w * 0.68, tile * 0.15, tile * 0.06);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 0.72;
  const beaconIndex = Math.floor(profile.beaconPhase * 4);
  for (let i = 0; i < 4; i++) {
    const bx = cx + (i - 1.5) * w * 0.16;
    ctx.fillStyle = i < profile.occupiedBays ? "#86efac" : i === beaconIndex ? "#e0f2fe" : (i < 2 ? "#67e8f9" : "#0e7490");
    ctx.fillRect(bx - tile * 0.035, front - tile * 0.012, tile * 0.07, tile * 0.024);
  }
  ctx.globalAlpha = 0.5 + profile.pulse * 0.4;
  ctx.strokeStyle = "#bae6fd";
  ctx.beginPath();
  ctx.moveTo(cx, y + h * 0.88);
  ctx.lineTo(cx, front + tile * 0.11);
  ctx.stroke();
  ctx.restore();
}

export function drawHubAtlasAccessRamp(ctx, tile, hub, material = getHubVisualProfile()) {
  if (!hub || !Number.isFinite(Number(tile)) || Number(tile) <= 0) return;
  const x = hub.x * tile, y = hub.y * tile;
  const w = hub.w * tile, h = hub.h * tile;
  const cx = x + w / 2;
  const front = y + h;
  ctx.save();
  // Keep the atlas HUB entrance consistent with the procedural version:
  // a compact, tapered service ramp extending from the front edge.
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(cx - tile * 0.28, front - tile * 0.02);
  ctx.lineTo(cx + tile * 0.28, front - tile * 0.02);
  ctx.lineTo(cx + tile * 0.42, front + tile * 0.22);
  ctx.lineTo(cx - tile * 0.42, front + tile * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = material.glass;
  ctx.lineWidth = Math.max(1.2, tile * 0.025);
  ctx.beginPath();
  ctx.moveTo(cx - tile * 0.3, front + tile * 0.02);
  ctx.lineTo(cx + tile * 0.3, front + tile * 0.02);
  ctx.stroke();
  ctx.fillStyle = "#67e8f9";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * tile * 0.33, front + tile * 0.1, tile * 0.025, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHubAtlasOperationalOverlay(ctx, tile, hub, storage, time) {
  const x = hub.x * tile, y = hub.y * tile, w = hub.w * tile, h = hub.h * tile;
  const cx = x + w / 2, cy = y + h * 0.43;
  const profile = getHubOperationalVisualProfile(storage, time);
  ctx.save();
  ctx.globalAlpha = 0.45 + profile.pulse * 0.45;
  ctx.fillStyle = profile.totalItems > 0 ? "#86efac" : "#7dd3fc";
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2, tile * 0.05), 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = i < profile.activeSlots ? 0.95 : 0.28;
    ctx.fillStyle = i < profile.activeSlots ? "#86efac" : "#64748b";
    ctx.beginPath();
    ctx.arc(cx + (i - 1) * tile * 0.13, y + h * 0.79, Math.max(1.5, tile * 0.025), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function getBuildingGroundIdentity(type) {
  const groups = {
    storage: { group: "storage", color: "#38bdf8", pattern: "slots" },
    miner: { group: "production", color: "#fb923c", pattern: "workzone" },
    smelter: { group: "production", color: "#fb923c", pattern: "workzone" },
    refinery: { group: "production", color: "#fb923c", pattern: "workzone" },
    assembler: { group: "production", color: "#fb923c", pattern: "workzone" },
    generator: { group: "power", color: "#facc15", pattern: "warning" },
    nuclear_reactor: { group: "power", color: "#facc15", pattern: "warning" },
    habitat_dome: { group: "colony", color: "#86efac", pattern: "habitat" },
    greenhouse: { group: "colony", color: "#86efac", pattern: "habitat" },
    clinic: { group: "colony", color: "#86efac", pattern: "habitat" },
    recreation_hub: { group: "colony", color: "#86efac", pattern: "habitat" }
  };
  return groups[type] || null;
}

export function getBuildingGroundApron(building, tileSize) {
  const identity = getBuildingGroundIdentity(building?.type);
  const tile = Number.isFinite(Number(tileSize)) ? Math.max(0, Number(tileSize)) : 0;
  if (!identity || tile <= 0) return null;
  const x = Number.isFinite(Number(building?.x)) ? Number(building.x) : 0;
  const y = Number.isFinite(Number(building?.y)) ? Number(building.y) : 0;
  const w = Math.max(1, Number.isFinite(Number(building?.w)) ? Number(building.w) : 1);
  const h = Math.max(1, Number.isFinite(Number(building?.h)) ? Number(building.h) : 1);
  const margin = tile * 0.14;
  return {
    group: identity.group,
    color: identity.color,
    x: x * tile - margin,
    y: y * tile - margin,
    width: Math.round((w * tile + margin * 2) * 100) / 100,
    height: Math.round((h * tile + margin * 2) * 100) / 100,
    margin: Math.round(margin * 100) / 100
  };
}

export function drawBuildingGroundIdentity(ctx, tile, building) {
  const profile = getBuildingGroundIdentity(building?.type);
  if (!profile || !building) return;
  const px = (Number(building.x) || 0) * tile;
  const py = (Number(building.y) || 0) * tile;
  const width = Math.max(1, Number(building.w) || 1) * tile;
  const height = Math.max(1, Number(building.h) || 1) * tile;
  const cx = px + width / 2;
  const cy = py + height * .78;

  ctx.save();
  // No rectangular apron: the terrain remains visible right up to the sprite.
  ctx.fillStyle = "rgba(3, 8, 14, .24)";
  ctx.beginPath();
  ctx.ellipse(cx, cy, width * .39, Math.max(2, height * .105), 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny colour-coded service marker, kept outside the building silhouette.
  ctx.globalAlpha = .72;
  ctx.fillStyle = profile.color;
  ctx.beginPath();
  ctx.roundRect(cx - Math.max(2, tile * .09), py + height + tile * .035,
    Math.max(4, tile * .18), Math.max(1.5, tile * .025), Math.max(1, tile * .012));
  ctx.fill();
  ctx.restore();
}

export function getHubPerimeterVisualProfile(timeSeconds = 0) {
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  return {
    pulse: 0.5 + 0.5 * Math.sin(time * 1.35),
    sweep: ((time * 0.22) % 1 + 1) % 1,
    intensity: 0.22 + 0.18 * (0.5 + 0.5 * Math.sin(time * 1.35))
  };
}

export function drawHubPerimeter(ctx, tile, hub, time) {
  if (!hub) return;
  const x = Number(hub.x) || 0, y = Number(hub.y) || 0;
  const w = Math.max(1, Number(hub.w) || 2), h = Math.max(1, Number(hub.h) || 2);
  const cx = (x + w / 2) * tile, cy = (y + h / 2) * tile;
  const halfW = (w / 2 + 0.38) * tile, halfH = (h / 2 + 0.24) * tile;
  const profile = getHubPerimeterVisualProfile(time);
  ctx.save();
  // Grounded 2.5D isometric tarmac border matching HUB's base angle (no glowing halo or circle ring).
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "rgba(8, 16, 24, 0.55)";
  ctx.beginPath();
  ctx.moveTo(cx, cy - halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx, cy + halfH);
  ctx.lineTo(cx - halfW, cy);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = profile.intensity * 0.7;
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = Math.max(1, tile * 0.02);
  ctx.stroke();
  ctx.restore();
}

export function drawHubStructure(ctx, tile, hub, storage, time, state = null, hudLayout = null) {
  if (!hub) return;
  const x = hub.x * tile, y = hub.y * tile, w = hub.w * tile, h = hub.h * tile;
  const cx = x + w / 2, cy = y + h / 2;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  const material = getHubVisualProfile();
  if (drawStructureSvgSprite(ctx, "hub", x - tile * 0.34, y - tile * 0.34, w + tile * 0.68, h + tile * 0.68) ||
      drawBuildingAtlasSprite(ctx, 0, x - tile * 0.34, y - tile * 0.34, w + tile * 0.68, h + tile * 0.68)) {
    drawHubAtlasDockingOverlay(ctx, tile, hub, state, time);
    drawHubAtlasAccessRamp(ctx, tile, hub, material);
    drawHubAtlasOperationalOverlay(ctx, tile, hub, storage, time);
    drawSpecialStructureAmbientAnimation(ctx, "hub", hub, tile, time, { storage });
    const lines = formatHubStorageLines(storage).slice(0, 3);
    const titleFont = Math.max(10, Math.floor(tile * 0.19));
    const lineFont = Math.max(8, Math.floor(tile * 0.11));
    const lineStep = Math.max(11, Math.floor(lineFont * 1.32));
    const headerH = titleFont + 6;
    const totalLabelH = headerH + lines.length * lineStep + 6;
    ctx.save();
    ctx.font = `700 ${lineFont}px ui-monospace,monospace`;
    const maxLineW = lines.reduce((acc, line) => Math.max(acc, ctx.measureText(line).width), 0);
    const placardW = Math.min(w * 1.45, Math.max(w * 0.96, maxLineW + 14));
    const labelBox = pickHudSafeLabelBox(cx - placardW / 2, y + h - tile * 0.22, y - totalLabelH - tile * 0.12, placardW, totalLabelH, hudLayout);
    if (!labelBox.hidden) {
      const boxX = cx - placardW / 2;
      const boxY = labelBox.y;
      ctx.fillStyle = "rgba(4, 14, 24, 0.84)";
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, placardW, totalLabelH, Math.max(3, tile * 0.06));
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = Math.max(1, tile * 0.02);
      ctx.stroke();

      ctx.fillStyle = "#e0f2fe";
      ctx.font = `900 ${titleFont}px system-ui,sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("HUB", cx, boxY + 3 + titleFont * 0.5);

      ctx.fillStyle = "#bae6fd";
      ctx.font = `700 ${lineFont}px ui-monospace,monospace`;
      lines.forEach((line, index) => {
        ctx.fillText(line, cx, boxY + headerH + index * lineStep + lineStep * 0.5, placardW - 8);
      });
    }
    ctx.restore();
    return;
  }
  ctx.save();
  // Broad docking halo, segmented service ring and four illuminated clamps.
  ctx.strokeStyle = "rgba(56,189,248,.24)";
  ctx.lineWidth = Math.max(2, tile * .09);
  ctx.beginPath(); ctx.ellipse(cx, y + h * .7, w * .68, h * .3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = material.edge;
  ctx.globalAlpha = .28 + pulse * .18;
  ctx.lineWidth = Math.max(1.2, tile * .025);
  ctx.setLineDash([tile * .18, tile * .11]);
  ctx.beginPath(); ctx.ellipse(cx, y + h * .7, w * .68, h * .3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  for (const [dx,dy] of [[-.5,.7],[.5,.7],[0,.42],[0,.98]]) {
    ctx.fillStyle = "#0b1725";
    ctx.fillRect(cx + dx*w - tile*.09, y + dy*h - tile*.045, tile*.18, tile*.09);
    ctx.fillStyle = pulse > .5 ? "#67e8f9" : "#0e7490";
    ctx.fillRect(cx + dx*w - tile*.045, y + dy*h - tile*.018, tile*.09, tile*.036);
  }
  ctx.fillStyle = "rgba(0,0,0,.38)";
  ctx.beginPath(); ctx.ellipse(cx, y + h * .78, w * .56, h * .2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = material.shell;
  ctx.beginPath(); ctx.roundRect(x + tile*.05, y + tile*.17, w - tile*.1, h - tile*.23, tile*.16); ctx.fill();
  ctx.strokeStyle = material.edge; ctx.lineWidth = Math.max(2, tile*.055); ctx.stroke();
  ctx.fillStyle = material.deck;
  ctx.beginPath(); ctx.roundRect(x + tile*.2, y + tile*.28, w - tile*.4, h - tile*.43, tile*.13); ctx.fill();
  ctx.strokeStyle = "rgba(125,211,252,.8)"; ctx.lineWidth = Math.max(1, tile*.025); ctx.stroke();
  // Four docking bays and their status lights.
  for (const [dx,dy] of [[-.34,-.25],[.34,-.25],[-.34,.25],[.34,.25]]) {
    const bx = cx + dx*w, by = cy + dy*h;
    ctx.fillStyle = "#0b1725"; ctx.beginPath(); ctx.roundRect(bx-tile*.14,by-tile*.1,tile*.28,tile*.2,tile*.04); ctx.fill();
    ctx.fillStyle = pulse > .5 ? "#67e8f9" : "#0e7490";
    ctx.fillRect(bx-tile*.08,by-tile*.025,tile*.16,tile*.05);
  }
  // Central command core and glass roof.
  ctx.fillStyle = "#0c2434";
  ctx.beginPath(); ctx.ellipse(cx,cy-tile*.02,tile*.42,tile*.34,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "rgba(56,189,248,.24)";
  ctx.beginPath(); ctx.ellipse(cx,cy-tile*.08,tile*.32,tile*.23,0,Math.PI,Math.PI*2); ctx.fill();
  ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = Math.max(1.5,tile*.04);
  ctx.beginPath(); ctx.ellipse(cx,cy-tile*.02,tile*.42,tile*.34,0,0,Math.PI*2); ctx.stroke();
  ctx.fillStyle = material.core; ctx.beginPath(); ctx.arc(cx,cy-tile*.06,tile*.09,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = Math.max(1,tile*.025);
  ctx.beginPath(); ctx.moveTo(cx, y+tile*.22); ctx.lineTo(cx, y+tile*.02); ctx.stroke();
  ctx.fillStyle = pulse > .5 ? material.accent : material.edge;
  ctx.beginPath(); ctx.arc(cx,y+tile*.02,tile*.045,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#e0f2fe";
  ctx.font = `900 ${Math.max(10,Math.floor(tile*.24))}px system-ui,sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("HUB",cx,y+h-tile*.13);
  // Docking bay lights mirror drones physically present at the HUB.
  const traffic = getHubDroneTrafficProfile(state, time);
  for (let i = 0; i < 4; i++) {
    const bx = cx + (i - 1.5) * w * 0.16;
    ctx.fillStyle = i < traffic.docked ? "#86efac" : traffic.approaching > 0 && i === traffic.docked ? "#e0f2fe" : "#0e7490";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = i < traffic.docked ? tile * 0.1 : 0;
    ctx.fillRect(bx - tile * 0.035, y + h * 0.86, tile * 0.07, tile * 0.035);
  }
  ctx.shadowBlur = 0;
  // Front service ramp and raised access lights make the entrance readable at a glance.
  ctx.fillStyle = "#334155";
  ctx.beginPath(); ctx.moveTo(cx-tile*.28,y+h-tile*.02); ctx.lineTo(cx+tile*.28,y+h-tile*.02);
  ctx.lineTo(cx+tile*.42,y+h+tile*.22); ctx.lineTo(cx-tile*.42,y+h+tile*.22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = material.glass; ctx.lineWidth = Math.max(1.2,tile*.025);
  ctx.beginPath(); ctx.moveTo(cx-tile*.3,y+h+tile*.02); ctx.lineTo(cx+tile*.3,y+h+tile*.02); ctx.stroke();
  ctx.fillStyle = "#67e8f9";
  for (const side of [-1,1]) {
    ctx.beginPath(); ctx.arc(cx+side*tile*.33,y+h+tile*.1,tile*.025,0,Math.PI*2); ctx.fill();
  }
  const lines = formatHubStorageLines(storage).slice(0, 3);
  const lineFont = Math.max(8, Math.floor(tile * 0.11));
  const lineStep = Math.max(11, Math.floor(lineFont * 1.32));
  ctx.font = `700 ${lineFont}px ui-monospace,monospace`;
  ctx.fillStyle = "#bae6fd";
  lines.forEach((line, index) => ctx.fillText(line, cx, y + h + tile * 0.18 + index * lineStep, w * 1.35));
  ctx.restore();
}

