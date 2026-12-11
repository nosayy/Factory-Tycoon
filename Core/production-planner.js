import { BUILDINGS } from "../Data/buildings.js";
import { getBuildingOutputPort } from "./logistics.js";
import { SMELTER_RECIPES, REFINERY_RECIPES, ASSEMBLER_RECIPES } from "../Data/items.js";

const MACHINE_TYPES = new Set(["miner", "smelter", "refinery", "assembler"]);

function getFootprint(building) {
  const def = BUILDINGS[building?.type] || {};
  const vertical = building?.dir?.dx === 0 && building?.dir?.dy !== 0;
  return {
    x: Number(building?.x) || 0,
    y: Number(building?.y) || 0,
    w: Math.max(1, Number(building?.w) || (vertical ? Number(def.footprintH) : Number(def.footprintW)) || 1),
    h: Math.max(1, Number(building?.h) || (vertical ? Number(def.footprintW) : Number(def.footprintH)) || 1)
  };
}

function getIncomingFeed(state, building) {
  const footprint = getFootprint(building);
  const belts = (state?.placedBuildings || []).filter((candidate) => {
    if (candidate.type !== "belt") return false;
    const dir = candidate.dir || { dx: 1, dy: 0 };
    const tx = Number(candidate.x) + dir.dx;
    const ty = Number(candidate.y) + dir.dy;
    return tx >= footprint.x && tx < footprint.x + footprint.w &&
      ty >= footprint.y && ty < footprint.y + footprint.h;
  });
  const items = belts.flatMap((belt) => {
    const entries = Array.isArray(belt.items) ? belt.items :
      (belt.itemOnBelt ? [{ id: belt.itemOnBelt, progress: belt.beltProgress || 0 }] : []);
    return entries.map((entry) => ({ id: entry.id, beltId: belt.id, progress: Number(entry.progress) || 0 }));
  });
  return { beltCount: belts.length, items };
}

function traceMachineOutput(state, building) {
  const outputCount = Object.values(building.outputs || {}).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
  if (!outputCount) return { status: "idle", steps: 0, action: "" };
  const port = getBuildingOutputPort(building);
  const buildings = Array.isArray(state?.placedBuildings) ? state.placedBuildings : [];
  const findAt = (x, y, exclude) => buildings.find((candidate) => {
    if (candidate === exclude) return false;
    const fp = getFootprint(candidate);
    return x >= fp.x && x < fp.x + fp.w && y >= fp.y && y < fp.y + fp.h;
  });
  let x = port.targetX;
  let y = port.targetY;
  let previous = building;
  const visited = new Set();
  for (let step = 0; step < 32; step += 1) {
    const key = x + ":" + y;
    if (visited.has(key)) return { status: "loop", steps: step, action: "Odstráň slučku dopravníkového pásu." };
    visited.add(key);
    const target = findAt(x, y, previous);
    if (!target) return { status: "gap", steps: step, action: step === 0
      ? "Pripoj výstupný pás k portu stroja."
      : "Doplň chýbajúci pás v označenom úseku linky." };
    if (target.type === "belt") {
      const items = Array.isArray(target.items) ? target.items : [];
      const capacity = Math.max(1, Number(BUILDINGS.belt?.maxItems) || 3);
      if (items.length >= capacity) return { status: "blocked", steps: step + 1, action: "Uvoľni plný pás alebo nadväzujúci uzol." };
      const dir = target.dir || { dx: 1, dy: 0 };
      previous = target;
      x = Number(target.x) + dir.dx;
      y = Number(target.y) + dir.dy;
      continue;
    }
    if (target.type === "storage" || MACHINE_TYPES.has(target.type) || target.type === "splitter" || target.type === "merger") {
      return { status: "connected", steps: step + 1, targetId: target.id, targetType: target.type, action: "" };
    }
    return { status: "blocked", steps: step + 1, targetId: target.id, action: "Skontroluj cieľový uzol výrobnej linky." };
  }
  return { status: "limit", steps: 32, action: "Linka je príliš dlhá alebo obsahuje opakujúcu sa trasu; skontroluj jej pokračovanie." };
}

function getInputAction(state, building, missingItems) {
  const feed = getIncomingFeed(state, building);
  const missing = missingItems[0];
  if (!feed.beltCount) return "Pripoj vstupný dopravník; stroj nemá fyzicky napojený prívod.";
  if (missing && feed.items.some((entry) => entry.id === missing)) return "Surovina je na prívodnom páse; skontroluj jeho smer a odovzdanie do stroja.";
  if (feed.items.length) return "Prívodný pás nesie inú surovinu; skontroluj recept a smer napojenia.";
  return "Vstupný pás je prázdny; doplň surovinu alebo skontroluj predchádzajúci stroj.";
}

function classifyMachine(state, building) {
  const name = BUILDINGS[building.type]?.name || building.type;
  if (building.enabled === false) return { status: "disabled", label: "VYPNUTÝ", action: "Zapni stroj, ak ho výrobná linka potrebuje." };
  if (Number(building.durability) <= 0) return { status: "broken", label: "PORUCHA", action: "Oprav stroj; pri nulovej životnosti nevyrába." };
  const powerStarved = () =>
    (Number(state?.powerUsed) || 0) > 0 &&
    (Number(state?.powerEfficiency) || 0) < 1 &&
    (Number(BUILDINGS[building.type]?.powerUse) || 0) > 0;
  const powerBottleneck = () => ({
    status: "power",
    label: "NEDOSTATOK ENERGIE",
    action: "Pridaj zdroj energie alebo dočasne vypni menej dôležitý odber."
  });
  if (building.type === "miner") {
    const cap = BUILDINGS.miner.bufferMax || 12;
    if ((Number(building.bufferOut) || 0) >= cap) return { status: "output", label: "PLNÝ VÝSTUP", action: "Uvoľni výstup vrtáka alebo zrýchli odvoz pásom/dronom." };
    if (powerStarved()) return powerBottleneck();
    return { status: "running", label: "PRIECHODNÝ TOK", action: "Ťažba má voľnú kapacitu." };
  }
  const recipes = building.type === "smelter" ? SMELTER_RECIPES : building.type === "refinery" ? REFINERY_RECIPES : null;
  if (recipes) {
    const available = Object.entries(recipes).filter(([input]) => (Number(building.inputs?.[input]) || 0) > 0);
    if (!available.length) return { status: "input", label: "CHÝBA VSTUP", action: getInputAction(state, building, Object.keys(recipes)) };
    const canProcess = available.some(([, recipe]) => (Number(building.outputs?.[recipe.output]) || 0) < (BUILDINGS[building.type].bufferMax || 20));
    if (!canProcess) return { status: "output", label: "PLNÝ VÝSTUP", action: "Odober výstupný buffer stroja." };
    if (powerStarved()) return powerBottleneck();
    const route = traceMachineOutput(state, building);
    if (Object.values(building.outputs || {}).some((qty) => Number(qty) > 0) && route.status !== "connected") {
      return { status: "output", label: route.status === "blocked" ? "ZABLOKOVANÝ TOK" : "CHÝBA ODVOD", action: route.action };
    }
    return { status: "running", label: "PRIECHODNÝ TOK", action: "Vstup aj výstup majú voľnú kapacitu." };
  }
  const recipe = ASSEMBLER_RECIPES[building.recipeId || "wire_coil"];
  if (!recipe) return { status: "input", label: "NEPLATNÝ RECEPT", action: "Vyber platný recept lisu." };
  if ((Number(building.outputs?.[recipe.output]) || 0) >= (BUILDINGS.assembler.bufferMax || 24)) {
    return { status: "output", label: "PLNÝ VÝSTUP", action: "Odober hotový výrobok alebo uvoľni nadväzujúci pás/sklad." };
  }
  const missing = Object.entries(recipe.inputs).filter(([item, amount]) => (Number(building.inputs?.[item]) || 0) < amount);
  if (missing.length) {
    const item = missing[0][0];
    return { status: "input", label: "CHÝBA VSTUP", action: "Doplň " + item + " (" + missing[0][1] + " ks na cyklus)." };
  }
  if (powerStarved()) return powerBottleneck();
  const route = traceMachineOutput(state, building);
  if (Object.values(building.outputs || {}).some((qty) => Number(qty) > 0) && route.status !== "connected") {
    return { status: "output", label: route.status === "blocked" ? "ZABLOKOVANÝ TOK" : "CHÝBA ODVOD", action: route.action };
  }
  return { status: "running", label: "PRIECHODNÝ TOK", action: "Recept má potrebné vstupy aj voľný výstup." };
}



function findFootprintTarget(buildings, x, y, exclude) {
  return buildings.find((candidate) => {
    if (candidate === exclude) return false;
    const fp = getFootprint(candidate);
    return x >= fp.x && x < fp.x + fp.w && y >= fp.y && y < fp.y + fp.h;
  }) || null;
}

function getLogisticsNodeConnections(state, building) {
  const buildings = Array.isArray(state?.placedBuildings) ? state.placedBuildings : [];
  const fp = getFootprint(building);
  const dir = building.dir || { dx: 1, dy: 0 };
  const right = { dx: -dir.dy, dy: dir.dx };
  const incoming = [];
  const outputs = [];
  const addIncoming = (x, y, dx, dy) => {
    const belt = buildings.find((candidate) => candidate.type === "belt" &&
      Number(candidate.x) === x && Number(candidate.y) === y &&
      (candidate.dir?.dx ?? 1) === dx && (candidate.dir?.dy ?? 0) === dy);
    if (belt && !incoming.some((entry) => entry === belt)) incoming.push(belt);
  };
  const addOutput = (x, y, dx, dy) => {
    const target = findFootprintTarget(buildings, x, y, building);
    if (!target) { outputs.push({ target: null, x, y }); return; }
    const valid = target.type !== "belt" ||
      ((target.dir?.dx ?? 1) === dx && (target.dir?.dy ?? 0) === dy);
    outputs.push({ target: valid ? target : null, x, y });
  };
  if (building.type === "storage") {
    for (const belt of buildings) {
      if (belt.type !== "belt") continue;
      const beltDir = belt.dir || { dx: 1, dy: 0 };
      const tx = Number(belt.x) + beltDir.dx;
      const ty = Number(belt.y) + beltDir.dy;
      if (tx >= fp.x && tx < fp.x + fp.w && ty >= fp.y && ty < fp.y + fp.h) incoming.push(belt);
    }
    const port = getBuildingOutputPort(building);
    addOutput(port.targetX, port.targetY, dir.dx, dir.dy);
  } else if (building.type === "splitter") {
    addIncoming(fp.x - dir.dx, fp.y - dir.dy, dir.dx, dir.dy);
    addOutput(fp.x + (dir.dx > 0 ? fp.w : dir.dx < 0 ? -1 : 0), fp.y + (dir.dy > 0 ? fp.h : dir.dy < 0 ? -1 : 0), dir.dx, dir.dy);
    addOutput(fp.x + right.dx, fp.y + right.dy, right.dx, right.dy);
  } else if (building.type === "merger") {
    addIncoming(fp.x - dir.dx, fp.y - dir.dy, dir.dx, dir.dy);
    addIncoming(fp.x - right.dx, fp.y - right.dy, right.dx, right.dy);
    addIncoming(fp.x + right.dx, fp.y + right.dy, -right.dx, -right.dy);
    addOutput(fp.x + (dir.dx > 0 ? fp.w : dir.dx < 0 ? -1 : 0), fp.y + (dir.dy > 0 ? fp.h : dir.dy < 0 ? -1 : 0), dir.dx, dir.dy);
  }
  return { incoming, outputs };
}

function classifyLogisticsNode(state, building) {
  const name = BUILDINGS[building.type]?.name || building.type;
  const { incoming, outputs } = getLogisticsNodeConnections(state, building);
  const coords = { id: building.id, type: building.type, name, x: Number.isFinite(Number(building.x)) ? Number(building.x) : null, y: Number.isFinite(Number(building.y)) ? Number(building.y) : null };
  if (building.enabled === false) return { ...coords, status: "disabled", label: "VYPNUTÉ", action: "Zapni logistický uzol, ak ho linka potrebuje." };
  const item = typeof building.bufferItem === "string" ? building.bufferItem : null;
  if (building.type === "storage") {
    const total = Object.values(building.storage || {}).reduce((sum, qty) => sum + Math.max(0, Number(qty) || 0), 0);
    const capacity = Math.max(1, Number(BUILDINGS.storage?.bufferMax) || 100);
    if (total >= capacity) return { ...coords, status: "blocked", label: "SKLAD PLNÝ", action: "Uvoľni miesto v sklade alebo presmeruj prichádzajúce suroviny.", incoming: incoming.length };
    if (total > 0 && !outputs.some((entry) => entry.target)) return { ...coords, status: "output", label: "SKLAD BEZ ODVODU", action: "Pripoj výstupný pás na výstupný port skladu.", incoming: incoming.length };
    if (!total && !incoming.length) return { ...coords, status: "input", label: "SKLAD BEZ PRÍVODU", action: "Pripoj dopravník smerujúci do niektorej hrany skladu.", incoming: 0 };
    return { ...coords, status: "running", label: "SKLAD PRIECHODNÝ", action: "Sklad má pripojený prívod alebo dostupný odvod.", incoming: incoming.length };
  }
  const connectedOutputs = outputs.filter((entry) => entry.target);
  const fullOutput = connectedOutputs.find((entry) => {
    if (entry.target.type === "belt") {
      const capacity = Math.max(1, Number(BUILDINGS.belt?.maxItems) || 3);
      return (entry.target.items || []).length >= capacity;
    }
    if (entry.target.type === "storage") {
      const total = Object.values(entry.target.storage || {}).reduce((sum, qty) => sum + Math.max(0, Number(qty) || 0), 0);
      return total >= (BUILDINGS.storage?.bufferMax || 100);
    }
    return Boolean(entry.target.bufferItem);
  });
  if (!incoming.length) return { ...coords, status: "input", label: "CHÝBA VSTUP", action: building.type === "splitter" ? "Pripoj vstupný pás zozadu rozdeľovača." : "Pripoj aspoň jeden pás do vstupného portu zlučovača.", incoming: 0, outputs: connectedOutputs.length };
  if (!connectedOutputs.length) return { ...coords, status: "output", label: "CHÝBA VÝSTUP", action: building.type === "splitter" ? "Pripoj priamy alebo bočný výstup rozdeľovača." : "Pripoj výstupný pás pred zlučovačom.", incoming: incoming.length, outputs: 0 };
  if (item && fullOutput) return { ...coords, status: "blocked", label: "UZOL ZABLOKOVANÝ", action: "Uvoľni nadväzujúci pás alebo sklad; uzol drží surovinu vo svojom bufferi.", incoming: incoming.length, outputs: connectedOutputs.length, item };
  return { ...coords, status: "running", label: item ? "NÁKLAD PRIECHODNÝ" : "UZOL PRIPOJENÝ", action: item ? "Uzol drží náklad a má dostupný výstup." : "Vstupy a výstupy uzla sú fyzicky pripojené.", incoming: incoming.length, outputs: connectedOutputs.length, item };
}

export function analyzeLogisticsNodes(state) {
  const nodes = (Array.isArray(state?.placedBuildings) ? state.placedBuildings : [])
    .filter((building) => ["storage", "splitter", "merger"].includes(building?.type))
    .map((building) => classifyLogisticsNode(state, building));
  const counts = { running: 0, input: 0, output: 0, blocked: 0, disabled: 0 };
  for (const node of nodes) counts[node.status] = (counts[node.status] || 0) + 1;
  const priority = ["blocked", "output", "input", "disabled"];
  const bottlenecks = nodes.filter((node) => node.status !== "running")
    .sort((a, b) => priority.indexOf(a.status) - priority.indexOf(b.status));
  return { total: nodes.length, counts, nodes, bottlenecks };
}



function findNetworkBuildingAt(buildings, x, y) {
  return buildings.find((candidate) => {
    const fp = getFootprint(candidate);
    return x >= fp.x && x < fp.x + fp.w && y >= fp.y && y < fp.y + fp.h;
  }) || null;
}

function getNetworkNextTiles(building) {
  const fp = getFootprint(building);
  const dir = building.dir || { dx: 1, dy: 0 };
  const edge = (dx, dy) => ({
    x: fp.x + (dx > 0 ? fp.w : dx < 0 ? -1 : 0),
    y: fp.y + (dy > 0 ? fp.h : dy < 0 ? -1 : 0),
    dx, dy
  });
  if (building.type === "belt") return [edge(dir.dx, dir.dy)];
  if (building.type === "splitter") {
    const right = { dx: -dir.dy, dy: dir.dx };
    return [edge(dir.dx, dir.dy), edge(right.dx, right.dy)];
  }
  if (building.type === "merger") return [edge(dir.dx, dir.dy)];
  return [];
}

export function analyzeProductionNetwork(state) {
  const buildings = Array.isArray(state?.placedBuildings) ? state.placedBuildings : [];
  const sources = buildings.filter((building) => ["miner", "smelter", "refinery", "assembler"].includes(building?.type));
  const routes = sources.map((source) => {
    const port = getBuildingOutputPort(source);
    const dir = source.dir || { dx: 1, dy: 0 };
    const queue = [{ x: port.targetX, y: port.targetY, expectedDx: dir.dx, expectedDy: dir.dy, previous: source, pathTiles: new Set() }];
    const reached = new Map();
    let gaps = 0;
    let loops = 0;
    let branchCount = 0;
    let directionMismatches = 0;
    let truncated = false;
    let visitedStates = 0;
    while (queue.length) {
      if (visitedStates >= 512) { truncated = true; break; }
      const current = queue.shift();
      visitedStates += 1;
      const tileKey = String(current.x) + ":" + String(current.y);
      if (current.pathTiles.has(tileKey)) { loops += 1; continue; }
      const pathTiles = new Set(current.pathTiles);
      pathTiles.add(tileKey);
      const target = findNetworkBuildingAt(buildings, current.x, current.y);
      if (!target || target === current.previous) { gaps += 1; continue; }
      if (target.type === "belt") {
        const beltDir = target.dir || { dx: 1, dy: 0 };
        if (beltDir.dx !== current.expectedDx || beltDir.dy !== current.expectedDy) {
          directionMismatches += 1;
          gaps += 1;
          continue;
        }
        reached.set(target.id, target);
        queue.push({
          x: Number(target.x) + beltDir.dx,
          y: Number(target.y) + beltDir.dy,
          expectedDx: beltDir.dx,
          expectedDy: beltDir.dy,
          previous: target,
          pathTiles
        });
      } else if (target.type === "splitter" || target.type === "merger") {
        reached.set(target.id, target);
        const next = getNetworkNextTiles(target);
        if (target.type === "splitter") branchCount += Math.max(0, next.length - 1);
        for (const tile of next) queue.push({ ...tile, expectedDx: tile.dx, expectedDy: tile.dy, previous: target, pathTiles: new Set(pathTiles) });
      } else {
        reached.set(target.id, target);
      }
    }
    const terminals = [...reached.values()].filter((building) => building.type !== "belt" && building.type !== "splitter" && building.type !== "merger");
    return {
      sourceId: source.id, sourceType: source.type,
      x: Number(source.x) || 0, y: Number(source.y) || 0,
      reachedCount: reached.size, terminalCount: terminals.length,
      terminalIds: terminals.map((building) => building.id),
      branchCount, gaps, loops, directionMismatches, truncated,
      status: truncated || gaps || loops ? "attention" : reached.size ? "connected" : "isolated"
    };
  });
  const summary = {
    sources: routes.length,
    connected: routes.filter((route) => route.status === "connected").length,
    attention: routes.filter((route) => route.status === "attention").length,
    isolated: routes.filter((route) => route.status === "isolated").length,
    branches: routes.reduce((sum, route) => sum + route.branchCount, 0),
    reachableNodes: routes.reduce((sum, route) => sum + route.reachedCount, 0),
    directionMismatches: routes.reduce((sum, route) => sum + route.directionMismatches, 0),
    loops: routes.reduce((sum, route) => sum + route.loops, 0)
  };
  return { summary, routes };
}

export function analyzeProductionLines(state) {
  const machines = (Array.isArray(state?.placedBuildings) ? state.placedBuildings : [])
    .filter((building) => MACHINE_TYPES.has(building?.type))
    .map((building) => ({ id: building.id, type: building.type, name: BUILDINGS[building.type]?.name || building.type, x: Number.isFinite(Number(building.x)) ? Number(building.x) : null, y: Number.isFinite(Number(building.y)) ? Number(building.y) : null, ...classifyMachine(state, building) }));
  const counts = { running: 0, input: 0, output: 0, power: 0, broken: 0, disabled: 0 };
  for (const machine of machines) counts[machine.status] = (counts[machine.status] || 0) + 1;
  const machinePriority = ["broken", "power", "output", "input", "disabled"];
  const bottlenecks = machines.filter((machine) => machine.status !== "running")
    .sort((a, b) => machinePriority.indexOf(a.status) - machinePriority.indexOf(b.status));
  const logistics = analyzeLogisticsNodes(state);
  const priority = ["broken", "power", "blocked", "output", "input", "disabled"];
  const combined = [...bottlenecks, ...logistics.bottlenecks]
    .sort((a, b) => priority.indexOf(a.status) - priority.indexOf(b.status));
  const network = analyzeProductionNetwork(state);
  return { total: machines.length, counts, bottlenecks: combined, logistics, network };
}
