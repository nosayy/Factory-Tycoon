import { BUILDINGS } from "../Data/buildings.js";
import {
  ITEMS,
  SMELTER_RECIPES as SMELTER_RECIPES_FOR_RENDER,
  REFINERY_RECIPES as REFINERY_RECIPES_FOR_RENDER,
  ASSEMBLER_RECIPES as ASSEMBLER_RECIPES_FOR_RENDER
} from "../Data/items.js";
import { getBuildingOutputPort } from "../Core/logistics.js";
import { getBuildingDurabilityMultiplier, isBuildingUnderLoad } from "../Core/simulation.js";

export function getProductionMachineAccent(type) {
  const accents = {
    miner: "#7dd3fc",
    generator: "#86efac",
    smelter: "#fb923c",
    refinery: "#fbbf24",
    assembler: "#d8b4fe",
    nuclear_reactor: "#4ade80"
  };
  return accents[type] || "#94a3b8";
}

export function getConveyorVisualProfile() {
  return {
    bed: "#182635",
    frame: "#263746",
    lane: "#101c27",
    rail: "#718596",
    roller: "#425565",
    motion: "#9fb4c4",
    accent: "#d6a64b"
  };
}

export function getBeltMachineConnectionProfile(belt, placedBuildings = []) {
  if (!belt || belt.type !== "belt") return { input: false, output: false };
  const dir = belt.dir || { dx: 1, dy: 0 };
  if (Math.abs(Number(dir.dx) || 0) + Math.abs(Number(dir.dy) || 0) !== 1) {
    return { input: false, output: false };
  }
  const outputTypes = new Set(["miner", "smelter", "refinery", "assembler"]);
  const inputTypes = new Set(["smelter", "refinery", "assembler"]);
  const input = placedBuildings.some((candidate) => {
    if (!outputTypes.has(candidate?.type)) return false;
    const port = getBuildingOutputPort(candidate);
    return port.targetX === belt.x && port.targetY === belt.y;
  });
  const targetX = belt.x + dir.dx;
  const targetY = belt.y + dir.dy;
  const output = placedBuildings.some((candidate) => {
    if (!inputTypes.has(candidate?.type)) return false;
    const def = BUILDINGS[candidate.type] || {};
    const vertical = candidate.dir?.dx === 0 && candidate.dir?.dy !== 0;
    const width = Math.max(1, Number(candidate.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
    const height = Math.max(1, Number(candidate.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
    return targetX >= candidate.x && targetX < candidate.x + width &&
      targetY >= candidate.y && targetY < candidate.y + height;
  });
  return { input, output };
}

export function getMachineDetailProfile(type) {
  const profiles = {
    miner: { panel: "#263746", trim: "#7dd3fc", warning: "#fbbf24" },
    generator: { panel: "#243b31", trim: "#86efac", warning: "#facc15" },
    smelter: { panel: "#472b22", trim: "#fb923c", warning: "#f97316" },
    refinery: { panel: "#49391f", trim: "#fbbf24", warning: "#f59e0b" },
    assembler: { panel: "#352d50", trim: "#d8b4fe", warning: "#c084fc" },
    nuclear_reactor: { panel: "#1d3b32", trim: "#4ade80", warning: "#bef264" }
  };
  return profiles[type] || { panel: "#263445", trim: "#94a3b8", warning: "#fbbf24" };
}


export function getStormLightningProfile(elapsed = 0) {
  const safeElapsed = Number.isFinite(Number(elapsed)) ? Math.max(0, Number(elapsed)) : 0;
  const period = 11.7;
  const cycleIndex = Math.floor(safeElapsed / period);
  const phase = safeElapsed - cycleIndex * period;
  let flash = 0;
  if (phase >= 2.2 && phase <= 2.42) {
    flash = 1 - Math.abs(phase - 2.31) / 0.11;
  } else if (phase >= 2.58 && phase <= 2.66) {
    flash = 0.32 * (1 - Math.abs(phase - 2.62) / 0.04);
  }
  const seed = Math.sin((cycleIndex + 1) * 127.1) * 43758.5453;
  const strikeX = 0.24 + (seed - Math.floor(seed)) * 0.52;
  return { flash: Math.max(0, Math.min(1, flash)), strikeX, cycleIndex };
}

export function getLogisticsConnectionVisuals(state, building) {
  if (!building || !["storage", "splitter", "merger"].includes(building.type)) return [];
  const placed = state?.placedBuildings || [];
  const dir = building.dir || { dx: 1, dy: 0 };
  const right = { dx: -dir.dy, dy: dir.dx };
  const buildingDef = BUILDINGS[building.type] || {};
  const verticalBuilding = dir.dx === 0 && dir.dy !== 0;
  const footprintW = Math.max(1, Number(building.w) || (verticalBuilding ? Number(buildingDef.footprintH) : Number(buildingDef.footprintW)) || 1);
  const footprintH = Math.max(1, Number(building.h) || (verticalBuilding ? Number(buildingDef.footprintW) : Number(buildingDef.footprintH)) || 1);
  const footprintContains = (candidate, x, y) => {
    const def = BUILDINGS[candidate.type] || {};
    const vertical = candidate.dir?.dx === 0 && candidate.dir?.dy !== 0;
    const w = Math.max(1, Number(candidate.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
    const h = Math.max(1, Number(candidate.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
    return x >= candidate.x && x < candidate.x + w && y >= candidate.y && y < candidate.y + h;
  };
  const hasInputBelt = (x, y) => placed.some((candidate) => {
    if (candidate.type !== "belt" || candidate.x !== x || candidate.y !== y) return false;
    const beltDir = candidate.dir || { dx: 1, dy: 0 };
    const targetX = candidate.x + beltDir.dx;
    const targetY = candidate.y + beltDir.dy;
    return targetX >= building.x && targetX < building.x + footprintW &&
      targetY >= building.y && targetY < building.y + footprintH;
  });
  const hasOutputTarget = (x, y, outputDir) => placed.some((candidate) => {
    if (candidate === building || !footprintContains(candidate, x, y)) return false;
    if (candidate.type !== "belt") return true;
    const beltDir = candidate.dir || { dx: 1, dy: 0 };
    return beltDir.dx === outputDir.dx && beltDir.dy === outputDir.dy;
  });
  const ports = [];
  if (building.type === "splitter") {
    const input = { x: building.x - dir.dx, y: building.y - dir.dy };
    ports.push({ role: "INPUT", x: input.x, y: input.y, connected: hasInputBelt(input.x, input.y), direction: { dx: dir.dx, dy: dir.dy } });
    for (const [label, offset] of [["OUT", dir], ["SIDE", right]]) {
      const x = building.x + offset.dx;
      const y = building.y + offset.dy;
      ports.push({ role: label, x, y, connected: hasOutputTarget(x, y, offset), direction: offset });
    }
  } else if (building.type === "merger") {
    const inputOffsets = [
      { dx: -dir.dx, dy: -dir.dy },
      { dx: dir.dy, dy: -dir.dx },
      { dx: -dir.dy, dy: dir.dx }
    ];
    for (const offset of inputOffsets) {
      const x = building.x + offset.dx;
      const y = building.y + offset.dy;
      ports.push({ role: "INPUT", x, y, connected: hasInputBelt(x, y), direction: { dx: -offset.dx, dy: -offset.dy } });
    }
    const x = building.x + dir.dx;
    const y = building.y + dir.dy;
    ports.push({ role: "OUT", x, y, connected: hasOutputTarget(x, y, dir), direction: { dx: dir.dx, dy: dir.dy } });
  } else {
    const port = getBuildingOutputPort(building);
    ports.push({ role: "OUT", x: port.targetX, y: port.targetY, connected: hasOutputTarget(port.targetX, port.targetY, dir), direction: { dx: dir.dx, dy: dir.dy } });
    for (let x = building.x; x < building.x + footprintW; x++) {
      for (const y of [building.y - 1, building.y + footprintH]) {
        if (hasInputBelt(x, y)) ports.push({ role: "INPUT", x, y, connected: true, direction: { dx: 0, dy: y < building.y ? 1 : -1 } });
      }
    }
    for (let y = building.y; y < building.y + footprintH; y++) {
      for (const x of [building.x - 1, building.x + footprintW]) {
        if (hasInputBelt(x, y)) ports.push({ role: "INPUT", x, y, connected: true, direction: { dx: x < building.x ? 1 : -1, dy: 0 } });
      }
    }
  }
  return ports.map((port) => ({ ...port, color: port.connected ? "#4ade80" : port.role === "INPUT" ? "#64748b" : "#fbbf24" }));
}

export function getLogisticsTransferVisualProfile(state, building, timeSeconds = 0) {
  if (!building || !["splitter", "merger"].includes(building.type) || typeof building.bufferItem !== "string") return null;
  const ports = getLogisticsConnectionVisuals(state, building);
  const buildings = state?.placedBuildings || [];
  const getTarget = (port) => buildings.find((candidate) => {
    const def = BUILDINGS[candidate.type] || {};
    const vertical = candidate.dir?.dx === 0 && candidate.dir?.dy !== 0;
    const w = Math.max(1, Number(candidate.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
    const h = Math.max(1, Number(candidate.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
    return candidate !== building && port.x >= candidate.x && port.x < candidate.x + w && port.y >= candidate.y && port.y < candidate.y + h;
  });
  const canAccept = (target) => {
    if (!target || target.enabled === false) return false;
    if (target.type === "belt") {
      const items = target.items || [];
      const last = items[items.length - 1];
      return items.length < (BUILDINGS.belt?.maxItems || 3) && (!last || Number(last.progress) > 0.34);
    }
    if (target.type === "storage") {
      const total = Object.values(target.storage || {}).reduce((sum, qty) => sum + Math.max(0, Number(qty) || 0), 0);
      return total < (BUILDINGS.storage?.bufferMax || 100);
    }
    if (target.type === "splitter" || target.type === "merger") return !target.bufferItem;
    return Boolean(target);
  };
  let candidates = [];
  if (building.type === "merger") {
    candidates = [ports.find((port) => port.role === "OUT")].filter(Boolean);
  } else {
    const preferred = building.splitFilter
      ? (building.bufferItem === building.splitFilter ? "SIDE" : "OUT")
      : (building.splitToggle ? "SIDE" : "OUT");
    const first = ports.find((port) => port.role === preferred);
    const second = ports.find((port) => port.role === (preferred === "OUT" ? "SIDE" : "OUT"));
    candidates = building.splitFilter ? [first].filter(Boolean) : [first, second].filter(Boolean);
  }
  let selected = null;
  for (const port of candidates) {
    if (!port.connected) continue;
    if (canAccept(getTarget(port))) {
      selected = port;
      break;
    }
  }
  if (!selected) {
    const preferred = candidates[0];
    return { itemId: building.bufferItem, ready: false, blocked: true, targetX: preferred?.x ?? null, targetY: preferred?.y ?? null, progress: 0 };
  }
  const phase = Number.isFinite(timeSeconds) ? ((timeSeconds % 0.72) + 0.72) % 0.72 / 0.72 : 0;
  return { itemId: building.bufferItem, ready: true, blocked: false, targetX: selected.x, targetY: selected.y, progress: phase };
}

export function getLogisticsNodeVisualProfile(state, building) {
  if (!building || !["storage", "splitter", "merger"].includes(building.type)) return null;
  const buildings = state?.placedBuildings || [];
  const findOutputTarget = (x, y, dir) => buildings.find((candidate) =>
    candidate.x === x && candidate.y === y &&
    (candidate.type !== "belt" ||
      ((candidate.dir?.dx ?? 1) === dir.dx && (candidate.dir?.dy ?? 0) === dir.dy))
  ) || null;
  if (building.enabled === false) {
    return { type: building.type, status: "DISABLED", label: "VYPNUTÉ", color: "#94a3b8", item: null, connected: false, fill: 0 };
  }
  if (building.type === "storage") {
    const total = Object.values(building.storage || {}).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
    const capacity = Math.max(1, Number(BUILDINGS.storage?.bufferMax) || 100);
    const port = getBuildingOutputPort(building);
    const dir = building.dir || { dx: 1, dy: 0 };
    const connected = Boolean(findOutputTarget(port.targetX, port.targetY, dir));
    const status = total >= capacity ? "FULL" : total > 0 ? (connected ? "READY" : "NO_ROUTE") : "EMPTY";
    return { type: building.type, status, label: status === "FULL" ? "PLNÝ" : status === "READY" ? "ZÁSOBY" : status === "NO_ROUTE" ? "BEZ ODBERU" : "PRÁZDNY", color: status === "FULL" ? "#fbbf24" : status === "READY" ? "#4ade80" : status === "NO_ROUTE" ? "#fb923c" : "#94a3b8", item: null, connected, fill: Math.min(1, total / capacity), total, capacity };
  }
  const item = typeof building.bufferItem === "string" ? building.bufferItem : null;
  const dir = building.dir || { dx: 1, dy: 0 };
  const outputs = building.type === "splitter"
    ? [{ dx: dir.dx, dy: dir.dy }, { dx: -dir.dy, dy: dir.dx }]
    : [{ dx: dir.dx, dy: dir.dy }];
  const connectedCount = outputs.filter((offset) => findOutputTarget(building.x + offset.dx, building.y + offset.dy, offset)).length;
  const status = item ? (connectedCount ? "LOADED" : "BLOCKED") : "EMPTY";
  return {
    type: building.type,
    status,
    label: status === "LOADED" ? "PRENOSÍ" : status === "BLOCKED" ? "BLOK" : "ČAKÁ",
    color: status === "LOADED" ? "#4ade80" : status === "BLOCKED" ? "#fb7185" : "#94a3b8",
    item,
    connected: connectedCount > 0,
    connectedCount,
    fill: item ? 1 : 0
  };
}

export function getMachineFlowVisualProfile(state, building) {
  if (!building || !["smelter", "refinery", "assembler"].includes(building.type)) return null;
  const sum = (record) => Object.values(record || {}).reduce((total, value) => total + Math.max(0, Number(value) || 0), 0);
  const inputCount = sum(building.inputs);
  const outputCount = sum(building.outputs);
  const outputCapacity = Math.max(1, Number(BUILDINGS[building.type]?.bufferMax) || 20);
  const port = getBuildingOutputPort(building);
  const direction = building.dir || { dx: 1, dy: 0 };
  const outputBelt = (state?.placedBuildings || []).find((candidate) =>
    candidate.type === "belt" &&
    candidate.x === port.targetX && candidate.y === port.targetY &&
    (candidate.dir?.dx ?? 1) === direction.dx &&
    (candidate.dir?.dy ?? 0) === direction.dy
  ) || null;
  const outputRatio = Math.max(0, Math.min(1, outputCount / outputCapacity));
  return {
    inputCount,
    outputCount,
    outputCapacity,
    outputRatio,
    outputConnected: Boolean(outputBelt),
    outputBeltId: outputBelt?.id || null,
    outputPort: { x: port.targetX, y: port.targetY },
    inputState: inputCount > 0 ? "LOADED" : "EMPTY",
    outputState: outputCount >= outputCapacity ? "FULL" : outputCount > 0 ? "READY" : "EMPTY"
  };
}

export function getMachineInputTransferVisualProfiles(state, building) {
  if (!building || !["smelter", "refinery", "assembler"].includes(building.type)) return [];
  let accepted = [];
  if (building.type === "smelter") accepted = Object.keys(SMELTER_RECIPES_FOR_RENDER);
  else if (building.type === "refinery") accepted = Object.keys(REFINERY_RECIPES_FOR_RENDER);
  else {
    const recipe = ASSEMBLER_RECIPES_FOR_RENDER[building.recipeId || "wire_coil"];
    accepted = Object.keys(recipe?.inputs || {});
  }
  if (!accepted.length) return [];
  const def = BUILDINGS[building.type] || {};
  const vertical = building.dir?.dx === 0 && building.dir?.dy !== 0;
  const w = Math.max(1, Number(building.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1);
  const h = Math.max(1, Number(building.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1);
  const x = Number(building.x) || 0;
  const y = Number(building.y) || 0;
  return (state?.placedBuildings || []).filter((belt) => belt.type === "belt").flatMap((belt) => {
    const dir = belt.dir || { dx: 1, dy: 0 };
    const targetX = belt.x + dir.dx;
    const targetY = belt.y + dir.dy;
    if (targetX < x || targetX >= x + w || targetY < y || targetY >= y + h) return [];
    const items = Array.isArray(belt.items) ? belt.items : (belt.itemOnBelt ? [{ id: belt.itemOnBelt, progress: belt.beltProgress || 0 }] : []);
    const item = items.filter((entry) => accepted.includes(entry.id)).sort((a, b) => (Number(b.progress) || 0) - (Number(a.progress) || 0))[0];
    if (!item) return [];
    return [{
      beltId: belt.id || null, itemId: item.id, targetX, targetY,
      beltX: belt.x, beltY: belt.y,
      progress: Math.max(0, Math.min(1, Number(item.progress) || 0)),
      color: ITEMS[item.id]?.color || "#facc15"
    }];
  });
}

export function getMachineOutputTransferVisualProfile(state, building, timeSeconds = 0) {
  if (!building || !["smelter", "refinery", "assembler"].includes(building.type)) return null;
  const outputEntry = Object.entries(building.outputs || {})
    .find(([, quantity]) => Number.isFinite(Number(quantity)) && Number(quantity) > 0);
  if (!outputEntry) return { status: "EMPTY", itemId: null, ready: false, blocked: false, connected: false };
  const [itemId] = outputEntry;
  const port = getBuildingOutputPort(building);
  const direction = building.dir || { dx: 1, dy: 0 };
  const belt = (state?.placedBuildings || []).find((candidate) =>
    candidate.type === "belt" && candidate.x === port.targetX && candidate.y === port.targetY &&
    (candidate.dir?.dx ?? 1) === direction.dx && (candidate.dir?.dy ?? 0) === direction.dy
  );
  if (!belt) {
    return { status: "NO_ROUTE", itemId, ready: false, blocked: false, connected: false, ...port };
  }
  const items = Array.isArray(belt.items) ? belt.items : [];
  const last = items[items.length - 1];
  const capacity = Math.max(1, Number(BUILDINGS.belt?.maxItems) || 3);
  const ready = items.length < capacity && (!last || Number(last.progress) > 0.34);
  const phase = Number.isFinite(timeSeconds) ? ((timeSeconds % 0.64) + 0.64) % 0.64 / 0.64 : 0;
  return {
    status: ready ? "READY" : "BLOCKED", itemId, ready, blocked: !ready, connected: true,
    progress: ready ? phase : 0, ...port, beltId: belt.id || null
  };
}

export function getMachineOperationalStatus(state, building) {
  if (!building || !["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"].includes(building.type)) {
    return { id: "idle", label: "POHOTOVOSŤ", color: "#94a3b8", active: false };
  }
  if (building.enabled === false) return { id: "disabled", label: "VYPNUTÉ", color: "#94a3b8", active: false };
  if (getBuildingDurabilityMultiplier(building) <= 0) return { id: "damaged", label: "PORUCHA", color: "#fb7185", active: false };
  const efficiency = Number.isFinite(Number(state?.powerEfficiency))
    ? Math.max(0, Math.min(1, Number(state.powerEfficiency)))
    : 1;
  if (isBuildingUnderLoad(building, state) && efficiency < 0.999) {
    return { id: "low_power", label: "MÁLO ENERGIE", color: "#fbbf24", active: false };
  }
  if (building.type === "miner") {
    if ((Number(building.bufferOut) || 0) >= (BUILDINGS.miner.bufferMax || 12)) {
      return { id: "blocked", label: "VÝSTUP PLNÝ", color: "#fbbf24", active: false };
    }
    const deposit = (state?.deposits || []).find((item) => item.x === building.x && item.y === building.y);
    return deposit
      ? { id: "working", label: "ŤAŽÍ", color: "#4ade80", active: true }
      : { id: "waiting_input", label: "CHÝBA LOŽISKO", color: "#fbbf24", active: false };
  }
  if (building.type === "generator") {
    const hasDemand = (state?.placedBuildings || []).some((other) =>
      other !== building && other.enabled !== false && isBuildingUnderLoad(other, state)
    );
    return hasDemand
      ? { id: "working", label: "VYRÁBA ENERGIU", color: "#4ade80", active: true }
      : { id: "standby", label: "POHOTOVOSŤ", color: "#94a3b8", active: false };
  }
  if (building.type === "nuclear_reactor") {
    const fueled = (Number(building.inputs?.uranium_cell) || 0) > 0 &&
      (Number(building.inputs?.crystal_capacitor) || 0) > 0;
    return fueled
      ? { id: "working", label: "REAKCIA AKTÍVNA", color: "#4ade80", active: true }
      : { id: "waiting_input", label: "CHÝBA PALIVO", color: "#fbbf24", active: false };
  }
  const outputs = building.outputs || {};
  const outputLimit = BUILDINGS[building.type]?.bufferMax || 20;
  let hasInputs = false;
  let outputBlocked = false;
  if (building.type === "smelter") {
    const availableRecipes = Object.entries(SMELTER_RECIPES_FOR_RENDER)
      .filter(([item]) => Number(building.inputs?.[item]) > 0);
    hasInputs = availableRecipes.length > 0;
    outputBlocked = hasInputs && availableRecipes.every(([, recipe]) => Number(outputs[recipe.output]) >= outputLimit);
  } else if (building.type === "refinery") {
    const availableRecipes = Object.entries(REFINERY_RECIPES_FOR_RENDER)
      .filter(([item]) => Number(building.inputs?.[item]) > 0);
    hasInputs = availableRecipes.length > 0;
    outputBlocked = hasInputs && availableRecipes.every(([, recipe]) => Number(outputs[recipe.output]) >= outputLimit);
  } else if (building.type === "assembler") {
    const recipe = ASSEMBLER_RECIPES_FOR_RENDER[building.recipeId || "wire_coil"];
    hasInputs = Boolean(recipe) && Object.entries(recipe.inputs).every(([item, amount]) => Number(building.inputs?.[item]) >= amount);
    outputBlocked = Boolean(recipe) && Number(outputs[recipe.output]) >= outputLimit;
  }
  if (outputBlocked) return { id: "blocked", label: "VÝSTUP PLNÝ", color: "#fbbf24", active: false };
  if (!hasInputs) return { id: "waiting_input", label: "ČAKÁ NA SUROVINY", color: "#fbbf24", active: false };
  return { id: "working", label: "VYRÁBA", color: "#4ade80", active: true };
}

export function getMachineAnimationProfile(type) {
  const profiles = {
    miner: { motion: "drill", color: "#7dd3fc", speed: 5.2 },
    generator: { motion: "rotor", color: "#86efac", speed: 7.4 },
    smelter: { motion: "heat", color: "#fb923c", speed: 3.8 },
    refinery: { motion: "flow", color: "#fbbf24", speed: 2.2 },
    assembler: { motion: "arm", color: "#d8b4fe", speed: 3.1 },
    nuclear_reactor: { motion: "containment", color: "#4ade80", speed: 1.8 }
  };
  return profiles[type] || { motion: "idle", color: "#94a3b8", speed: 1 };
}

export function getMinerExtractionVisualProfile(building, deposit, timeSeconds = 0) {
  if (!building || building.type !== "miner") return null;
  const cycleSec = Math.max(0.1, Number(BUILDINGS.miner?.cycleSec) || 1);
  const rawTimer = Number(building.timer);
  const progress = Number.isFinite(rawTimer) ? Math.max(0, Math.min(1, rawTimer / cycleSec)) : 0;
  const bufferMax = Math.max(1, Number(BUILDINGS.miner?.bufferMax) || 12);
  const rawBuffer = Number(building.bufferOut);
  const buffer = Number.isFinite(rawBuffer) ? Math.max(0, Math.min(bufferMax, rawBuffer)) : 0;
  const time = Number.isFinite(Number(timeSeconds)) ? Math.max(0, Number(timeSeconds)) : 0;
  const active = building.enabled !== false && Number(building.durability ?? 100) > 0 && buffer < bufferMax;
  const richness = Number.isFinite(Number(deposit?.richness)) ? Math.max(1, Math.min(3, Math.round(Number(deposit.richness)))) : 1;
  const footprintW = Math.max(1, Number.isFinite(Number(building.w)) ? Number(building.w) : Number(BUILDINGS.miner?.footprintW) || 2);
  const footprintH = Math.max(1, Number.isFinite(Number(building.h)) ? Number(building.h) : Number(BUILDINGS.miner?.footprintH) || 2);
  const x = Number.isFinite(Number(building.x)) ? Number(building.x) : 0;
  const y = Number.isFinite(Number(building.y)) ? Number(building.y) : 0;
  return {
    active,
    progress,
    bufferRatio: buffer / bufferMax,
    richness,
    footprintW,
    footprintH,
    centerX: x + footprintW / 2,
    centerY: y + footprintH / 2,
    rotation: active ? time * 8.5 : 0,
    contactPulse: active ? 0.5 + 0.5 * Math.sin(time * 9.5) : 0,
    item: typeof deposit?.item === "string" ? deposit.item : "iron_ore"
  };
}


export function getBuildingRenderRotation(dir = { dx: 1, dy: 0 }) {
  const dx = Number(dir?.dx) || 0;
  const dy = Number(dir?.dy) || 0;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? Math.PI : 0;
  if (Math.abs(dy) > 0) return dy > 0 ? Math.PI / 2 : -Math.PI / 2;
  return 0;
}
