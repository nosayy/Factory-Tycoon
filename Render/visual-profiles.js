import { BUILDINGS } from "../Data/buildings.js";
import { ITEMS } from "../Data/items.js";
import { getBuildingOutputPort } from "../Core/logistics.js";
import { getBuildingRenderRotation } from "./machine-profiles.js";

const BUILDING_SPRITE_INDEX = Object.freeze({
  hub: 0, miner: 1, smelter: 2, generator: 3, refinery: 4, assembler: 5,
  habitat_dome: 6, greenhouse: 7, storage: 8,
  recreation_hub: 9, clinic: 10, logistics_office: 11,
  nuclear_reactor: 12, splitter: 13, merger: 14
});

export function getBuildingSpriteBounds(tile, footprint = { w: 1, h: 1 }) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  const w = Math.max(1, Number.isFinite(Number(footprint?.w)) ? Number(footprint.w) : 1);
  const h = Math.max(1, Number.isFinite(Number(footprint?.h)) ? Number(footprint.h) : 1);
  const width = size * w * 0.96;
  const height = size * h * 0.96;
  return {
    x: (size * w - width) / 2,
    y: (size * h - height) / 2,
    width,
    height
  };
}

export function getBuildingSpriteIndex(type) {
  return Object.prototype.hasOwnProperty.call(BUILDING_SPRITE_INDEX, type)
    ? BUILDING_SPRITE_INDEX[type]
    : null;
}

export function getMinerConveyorLinkProfile(miner, placedBuildings = []) {
  if (!miner || miner.type !== "miner") return null;
  const port = getBuildingOutputPort(miner);
  const dir = miner.dir || { dx: 1, dy: 0 };
  const belt = placedBuildings.find((candidate) =>
    candidate.type === "belt" &&
    candidate.x === port.targetX && candidate.y === port.targetY &&
    (candidate.dir?.dx ?? 1) === dir.dx && (candidate.dir?.dy ?? 0) === dir.dy
  ) || null;
  return {
    connected: Boolean(belt),
    sourceX: port.sourceX,
    sourceY: port.sourceY,
    targetX: port.targetX,
    targetY: port.targetY,
    beltId: belt?.id || null,
    direction: { dx: dir.dx, dy: dir.dy }
  };
}

export function getBeltItemVisualPosition(belt, item, tileSize, placedBuildings = []) {
  if (!belt || belt.type !== "belt" || !item || typeof item !== "object") return null;
  const tile = Number(tileSize);
  if (!Number.isFinite(tile) || tile <= 0) return null;
  const x = Number(belt.x);
  const y = Number(belt.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const rawDx = Number(belt.dir?.dx);
  const rawDy = Number(belt.dir?.dy);
  const dx = Number.isFinite(rawDx) ? rawDx : 1;
  const dy = Number.isFinite(rawDy) ? rawDy : 0;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;
  const rawProgress = Number(item.progress);
  const progress = Number.isFinite(rawProgress) ? Math.max(0, Math.min(1, rawProgress)) : 0.5;
  const turn = getBeltTurnProfile(belt, placedBuildings);
  let localX;
  let localY;
  let angle = Math.atan2(dy, dx);
  if (turn) {
    // Cargo follows the two perpendicular centerline legs meeting at (0, 0) and
    // rotates smoothly around the corner turntable between progress 0.38 and 0.62.
    const entryAngle = Math.atan2(-turn.entry.dy, -turn.entry.dx);
    const exitAngle = Math.atan2(dy, dx);
    if (progress < 0.5) {
      const along = progress * 2;
      localX = turn.entry.dx * (0.5 - along * 0.5);
      localY = turn.entry.dy * (0.5 - along * 0.5);
    } else {
      const along = (progress - 0.5) * 2;
      localX = dx * (along * 0.5);
      localY = dy * (along * 0.5);
    }
    if (progress <= 0.38) {
      angle = entryAngle;
    } else if (progress >= 0.62) {
      angle = exitAngle;
    } else {
      const t = (progress - 0.38) / 0.24;
      const smooth = t * t * (3 - 2 * t);
      const diff = Math.atan2(Math.sin(exitAngle - entryAngle), Math.cos(exitAngle - entryAngle));
      angle = entryAngle + diff * smooth;
    }
  } else {
    localX = (progress - 0.5) * dx;
    localY = (progress - 0.5) * dy;
  }
  return {
    x: (x + 0.5 + localX) * tile,
    y: (y + 0.5 + localY) * tile,
    angle,
    progress
  };
}

export function getBeltFlowVisualProfile(belt, placedBuildings = []) {
  if (!belt || belt.type !== "belt") return null;
  const dir = belt.dir || { dx: 1, dy: 0 };
  const items = Array.isArray(belt.items) && belt.items.length
    ? belt.items
    : (belt.itemOnBelt ? [{ id: belt.itemOnBelt, progress: belt.beltProgress || 0 }] : []);
  const validItems = items.filter((item) => item && typeof item.id === "string");
  const leadProgress = validItems.reduce((max, item) => Math.max(max, Math.max(0, Math.min(1, Number(item.progress) || 0))), 0);
  const nextX = Number(belt.x) + dir.dx;
  const nextY = Number(belt.y) + dir.dy;
  const next = placedBuildings.find((candidate) => candidate !== belt && candidate.x === nextX && candidate.y === nextY) || null;
  const nextIsBelt = next?.type === "belt";
  const connectedBelt = nextIsBelt; // Receiving belts may turn 90° when their input side meets this belt's output.
  const nextBeltFull = connectedBelt && Array.isArray(next.items) && next.items.length >= (BUILDINGS.belt.maxItems || 3);
  let status = "EMPTY";
  if (validItems.length) {
    if (nextBeltFull && leadProgress >= 0.82) status = "BLOCKED";
    else if (validItems.length >= 2) status = "QUEUE";
    else status = "MOVING";
  } else if (!next || (nextIsBelt && !connectedBelt)) {
    status = "NO_ROUTE";
  } else {
    status = "CONNECTED";
  }
  return {
    status,
    itemCount: validItems.length,
    leadProgress,
    nextType: next?.type || null,
    connected: Boolean(next) && (!nextIsBelt || connectedBelt),
    nextBeltFull: Boolean(nextBeltFull),
    color: status === "BLOCKED" ? "#fb7185" : status === "QUEUE" ? "#fbbf24" : status === "NO_ROUTE" ? "#f59e0b" : status === "MOVING" ? "#4ade80" : "#64748b"
  };
}

export function getBeltTurnProfile(belt, placedBuildings = []) {
  if (!belt || belt.type !== "belt") return null;
  const dir = belt.dir || { dx: 1, dy: 0 };
  const dx = Number(dir.dx) || 0;
  const dy = Number(dir.dy) || 0;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;
  const source = placedBuildings.find((candidate) => {
    if (candidate === belt || candidate.type !== "belt") return false;
    const sourceDir = candidate.dir || { dx: 1, dy: 0 };
    return candidate.x + sourceDir.dx === belt.x && candidate.y + sourceDir.dy === belt.y;
  });
  if (!source) return null;
  const entry = { dx: source.x - belt.x, dy: source.y - belt.y };
  const incoming = { dx: entry.dx === 0 ? 0 : -entry.dx, dy: entry.dy === 0 ? 0 : -entry.dy };
  const dot = incoming.dx * dx + incoming.dy * dy;
  if (dot !== 0) return null;
  return {
    entry,
    incoming,
    outgoing: { dx, dy }
  };
}

export function getDroneDockPoint(building, fallback = { x: 10, y: 8, w: 2, h: 2 }) {
  const target = building && typeof building === "object" ? building : fallback;
  const x = Number.isFinite(Number(target?.x)) ? Number(target.x) : Number(fallback?.x) || 0;
  const y = Number.isFinite(Number(target?.y)) ? Number(target.y) : Number(fallback?.y) || 0;
  const w = Math.max(1, Number.isFinite(Number(target?.w)) ? Number(target.w) : (target === fallback ? Number(fallback?.w) || 1 : 1));
  const h = Math.max(1, Number.isFinite(Number(target?.h)) ? Number(target.h) : (target === fallback ? Number(fallback?.h) || 1 : 1));
  return { x: x + w / 2, y: y + h / 2 };
}

export function getDroneRoutePoints(state, drone) {
  const hub = getDroneDockPoint(state?.hub);
  const buildings = Array.isArray(state?.placedBuildings) ? state.placedBuildings : [];
  const findBuilding = (id, type = null) => buildings.find((building) => building.id === id && (!type || building.type === type)) || null;
  if (drone?.mode === "repair") {
    const target = findBuilding(drone.targetBuildingId);
    return { from: hub, to: getDroneDockPoint(target, hub), source: null, target };
  }
  if (drone?.mode === "logistics") {
    const source = findBuilding(drone.targetBuildingId, "storage");
    return { from: getDroneDockPoint(source, hub), to: hub, source, target: null };
  }
  const source = findBuilding(drone?.sourceStorageId, "storage");
  if (drone?.mode === "supply") {
    const target = findBuilding(drone.targetBuildingId);
    return { from: getDroneDockPoint(source, hub), to: getDroneDockPoint(target, hub), source, target };
  }
  if (drone?.mode === "colony_supply") {
    return { from: getDroneDockPoint(source, hub), to: hub, source, target: null };
  }
  return { from: hub, to: hub, source: null, target: null };
}

export function getDroneFlightProfile(from, to, progress, direction = "outbound") {
  const safeFrom = { x: Number.isFinite(Number(from?.x)) ? Number(from.x) : 0, y: Number.isFinite(Number(from?.y)) ? Number(from.y) : 0 };
  const safeTo = { x: Number.isFinite(Number(to?.x)) ? Number(to.x) : safeFrom.x, y: Number.isFinite(Number(to?.y)) ? Number(to.y) : safeFrom.y };
  const raw = Number.isFinite(Number(progress)) ? Math.max(0, Math.min(1, Number(progress))) : 0;
  const eased = raw * raw * (3 - 2 * raw);
  const dx = safeTo.x - safeFrom.x;
  const dy = safeTo.y - safeFrom.y;
  const distance = Math.hypot(dx, dy);
  const lift = Math.sin(raw * Math.PI);
  const altitude = lift * Math.min(0.42, 0.12 + distance * 0.035);
  const stage = raw <= 0.16 ? "takeoff" : raw >= 0.84 ? "landing" : "cruise";
  return {
    x: safeFrom.x + dx * eased,
    y: safeFrom.y + dy * eased,
    altitude,
    shadowOpacity: Math.max(0.12, 0.32 - lift * 0.16),
    shadowScale: Math.max(0.55, 1 - lift * 0.35),
    rotorSpeed: stage === "cruise" ? 22 : 17,
    bobScale: stage === "cruise" ? 1 : 0.45,
    heading: Math.atan2(dy, dx),
    progress: raw,
    docked: raw <= 0.025 || raw >= 0.975,
    stage,
    phase: direction === "returning" ? "returning" : "outbound"
  };
}

export function getDroneVisualProfile(mode) {
  if (mode === "repair") return { color: "#67e8f9", shell: "#075985", task: "repair", cargo: false };
  if (mode === "supply" || mode === "colony_supply") return { color: "#86efac", shell: "#166534", task: "supply", cargo: true };
  return { color: "#fbbf24", shell: "#854d0e", task: "logistics", cargo: true };
}

export function getDroneCargoVisualProfile(mode, itemId, phase = "outbound", battery = 100) {
  const hasCargo = mode !== "repair" && ["logistics", "supply", "colony_supply"].includes(mode) &&
    phase === "outbound" && Number(battery) >= 5 && Boolean(ITEMS[itemId]);
  const item = hasCargo ? ITEMS[itemId] : null;
  const name = String(item?.name || itemId || "");
  return {
    loaded: hasCargo,
    itemId: hasCargo ? itemId : null,
    label: hasCargo ? (name.length > 13 ? name.slice(0, 12) + "…" : name) : "",
    color: mode === "repair" ? "#67e8f9" : (hasCargo ? "#fbbf24" : "#64748b")
  };
}

export function getColonistActivityProfile(timeSeconds, index = 0) {
  const safeTime = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const phase = ((safeTime / 14 + Math.max(0, Number(index) || 0) * 0.29) % 1 + 1) % 1;
  const travelOut = 0.28;
  const workEnd = 0.76;
  if (phase < travelOut) return { phase: "outbound", progress: phase / travelOut, direction: 1, atWork: false };
  if (phase < workEnd) return { phase: "working", progress: 1, direction: 0, atWork: true };
  return { phase: "returning", progress: 1 - (phase - workEnd) / (1 - workEnd), direction: -1, atWork: false };
}

export function getBotWorkVisualProfile(profession, buildingType) {
  if (buildingType === "miner" || profession === "miner") return { task: "extract", color: "#fbbf24", tool: "drill" };
  if (buildingType === "smelter" || buildingType === "refinery") return { task: "process", color: "#fb923c", tool: "wrench" };
  if (buildingType === "assembler" || buildingType === "logistics_office") return { task: "assemble", color: "#c4b5fd", tool: "wrench" };
  if (buildingType === "greenhouse" || profession === "botanist") return { task: "tend", color: "#86efac", tool: "scanner" };
  if (buildingType === "clinic" || profession === "medic") return { task: "medical", color: "#fda4af", tool: "scanner" };
  return { task: "service", color: "#67e8f9", tool: "scanner" };
}

export function getRobotWorkAnimationProfile(workProfile, timeSeconds = 0) {
  if (!workProfile || typeof workProfile !== "object" || !workProfile.tool) {
    return { active: false, tool: null, rotation: 0, reach: 0, pulse: 0 };
  }
  const time = Number.isFinite(Number(timeSeconds)) ? Number(timeSeconds) : 0;
  const pulse = 0.5 + 0.5 * Math.sin(time * 18);
  const tool = workProfile.tool;
  const rotation = tool === "drill" ? Math.sin(time * 24) * 0.22
    : tool === "wrench" ? Math.sin(time * 8) * 0.34
    : tool === "scanner" ? Math.sin(time * 3.2) * 0.48
    : Math.sin(time * 5) * 0.12;
  const reach = tool === "drill" ? 0.48 + pulse * 0.08
    : tool === "wrench" ? 0.34 + pulse * 0.035
    : tool === "scanner" ? 0.32 + pulse * 0.025
    : 0.3;
  return { active: true, tool, rotation, reach, pulse };
}

export function getCharacterVisualUnit(tile, isBot = false) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  // Hráč zostáva o trochu vyšší; servisní roboti sú kompaktnejší.
  return size * 0.34 * (isBot ? 0.88 : 1);
}

export function getDroneVisualDimensions(tile) {
  const size = Number.isFinite(Number(tile)) ? Math.max(1, Number(tile)) : 1;
  return {
    bodyWidth: size * 0.30,
    bodyHeight: size * 0.20,
    rotorRadius: size * 0.075
  };
}

export function getRobotVisualProfile(profession) {
  const profiles = {
    botanist: { accent: "#86efac", panel: "#14532d", tool: "scanner" },
    miner: { accent: "#fbbf24", panel: "#78350f", tool: "drill" },
    technician: { accent: "#67e8f9", panel: "#164e63", tool: "wrench" },
    engineer: { accent: "#c4b5fd", panel: "#4c1d95", tool: "welder" },
    logistician: { accent: "#f97316", panel: "#713f12", tool: "cargo" },
    scout: { accent: "#fb7185", panel: "#881337", tool: "survey_scanner" },
    medic: { accent: "#fda4af", panel: "#9f1239", tool: "medical" },
    entertainer: { accent: "#a78bfa", panel: "#5b21b6", tool: "signal" }
  };
  return profiles[profession] || { accent: "#cbd5e1", panel: "#334155", tool: "utility" };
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

export function pickHudSafeLabelBox(localX, defaultLocalY, altLocalY, width, height, hudLayout = null) {
  if (!hudLayout) {
    return { y: defaultLocalY, hidden: false };
  }
  const hudRects = Array.isArray(hudLayout.hudRects) ? hudLayout.hudRects : [];
  const occupied = Array.isArray(hudLayout.occupiedBoxes) ? hudLayout.occupiedBoxes : null;
  const ox = Number(hudLayout.ox) || 0;
  const oy = Number(hudLayout.oy) || 0;
  const vw = Number(hudLayout.vw) || Infinity;
  const vh = Number(hudLayout.vh) || Infinity;
  const margin = 4;

  const overlapsHud = (candidateY) => {
    const left = ox + localX;
    const top = oy + candidateY;
    const right = left + width;
    const bottom = top + height;
    if (top < 2 || bottom > vh - 2 || right < 2 || left > vw - 2) return true;
    return hudRects.some((r) =>
      left < r.right + margin &&
      right > r.left - margin &&
      top < r.bottom + margin &&
      bottom > r.top - margin
    );
  };

  const overlapsLabel = (candidateY) => {
    if (!occupied || occupied.length === 0) return false;
    const pad = 2;
    return occupied.some((b) =>
      localX < b.right + pad &&
      localX + width > b.left - pad &&
      candidateY < b.bottom + pad &&
      candidateY + height > b.top - pad
    );
  };

  const candidates = [defaultLocalY];
  if (Number.isFinite(altLocalY) && altLocalY !== defaultLocalY) candidates.push(altLocalY);
  const step = Math.max(14, Math.round(height + 4));
  for (let k = 1; k <= 9; k++) {
    candidates.push(defaultLocalY - step * k, defaultLocalY + step * k);
  }
  if (Number.isFinite(altLocalY)) {
    for (let k = 1; k <= 3; k++) {
      candidates.push(altLocalY + step * k, altLocalY - step * k);
    }
  }

  for (const candidateY of candidates) {
    if (!overlapsHud(candidateY) && !overlapsLabel(candidateY)) {
      if (occupied) {
        occupied.push({
          left: localX,
          top: candidateY,
          right: localX + width,
          bottom: candidateY + height
        });
      }
      return { y: candidateY, hidden: false };
    }
  }

  let bestCandidateY = null;
  let bestOverlapArea = Infinity;
  for (const candidateY of candidates) {
    if (overlapsHud(candidateY)) continue;
    let overlapArea = 0;
    if (occupied) {
      for (const b of occupied) {
        const oxSpan = Math.max(0, Math.min(localX + width, b.right + 2) - Math.max(localX, b.left - 2));
        const oySpan = Math.max(0, Math.min(candidateY + height, b.bottom + 2) - Math.max(candidateY, b.top - 2));
        overlapArea += oxSpan * oySpan;
      }
    }
    if (overlapArea < bestOverlapArea) {
      bestOverlapArea = overlapArea;
      bestCandidateY = candidateY;
    }
  }
  if (bestCandidateY !== null) {
    if (occupied) {
      occupied.push({
        left: localX,
        top: bestCandidateY,
        right: localX + width,
        bottom: bestCandidateY + height
      });
    }
    return { y: bestCandidateY, hidden: false };
  }
  return { y: defaultLocalY, hidden: true };
}
