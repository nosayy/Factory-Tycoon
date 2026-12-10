import { ITEMS, SMELTER_RECIPES, REFINERY_RECIPES, ASSEMBLER_RECIPES, LAUNCH_PHASES } from "../Data/items.js";
import { BUILDINGS } from "../Data/buildings.js";
import { RESEARCH_NODES } from "../Data/research.js";
import { getTotalCarried } from "./state.js";

export function getResearchMultiplier(state, effectKey) {
  const unlocked = state?.research?.unlocked || {};
  let mult = 1;
  for (const nodeId of Object.keys(unlocked)) {
    const node = RESEARCH_NODES[nodeId];
    if (node && node.effect && typeof node.effect[effectKey] === "number") {
      mult *= node.effect[effectKey];
    }
  }
  return mult;
}

export function setSplitterFilter(state, buildingId, itemId) {
  const splitter = state?.placedBuildings?.find((b) => b.id === buildingId && b.type === "splitter");
  if (!splitter || !state?.research?.unlocked?.smart_routing) return false;
  const nextFilter = itemId === "" || itemId == null ? null : itemId;
  if (nextFilter !== null && !ITEMS[nextFilter]) return false;
  if ((splitter.splitFilter || null) === nextFilter) return false;
  splitter.splitFilter = nextFilter;
  state.statusMessage = nextFilter
    ? `Inteligentné triedenie: ${ITEMS[nextFilter].name} sa odkloní do bočného výstupu.`
    : "Rozdeľovač obnovil striedavé rozdeľovanie toku.";
  return true;
}

export function syncLegacyCarry(player) {
  if (!player || !player.inventory) return;
  const total = getTotalCarried(player);
  player.carryCount = total;

  if (player.activeItem && (player.inventory[player.activeItem] || 0) > 0) {
    player.carryItem = player.activeItem;
    return;
  }

  const firstKey = Object.keys(player.inventory).find((k) => (player.inventory[k] || 0) > 0);
  if (firstKey) {
    player.activeItem = firstKey;
    player.carryItem = firstKey;
  } else {
    player.carryItem = null;
  }
}

export function addToInventory(player, itemId, amount) {
  if (!player || !ITEMS[itemId] || amount <= 0) return 0;
  const currentTotal = getTotalCarried(player);
  const space = Math.max(0, (player.carryMax || 24) - currentTotal);
  const added = Math.min(space, amount);
  if (added <= 0) return 0;

  player.inventory[itemId] = (player.inventory[itemId] || 0) + added;
  player.activeItem = itemId;
  syncLegacyCarry(player);
  return added;
}

export function removeFromInventory(player, itemId, amount) {
  if (!player || !player.inventory || !itemId || amount <= 0) return 0;
  const cur = player.inventory[itemId] || 0;
  const taken = Math.min(cur, amount);
  if (taken <= 0) return 0;

  player.inventory[itemId] = cur - taken;
  syncLegacyCarry(player);
  return taken;
}

export function getActiveLaunchRequirement(state) {
  const lp = state.launchPad;
  const phase = LAUNCH_PHASES[lp.phaseIndex] || LAUNCH_PHASES[LAUNCH_PHASES.length - 1];
  lp.delivered = lp.delivered || {};
  const missing = {};
  for (const [itemId, reqQty] of Object.entries(phase.requirements)) {
    const have = lp.delivered[itemId] || 0;
    if (have < reqQty) {
      missing[itemId] = reqQty - have;
    }
  }
  return { phase, missing };
}

export function deliverToLaunchPad(state, itemId, qty) {
  const lp = state.launchPad;
  if (!lp || lp.completed || qty <= 0) return 0;

  const { phase } = getActiveLaunchRequirement(state);
  const reqQty = phase.requirements[itemId];
  if (!reqQty) return 0;

  lp.delivered[itemId] = lp.delivered[itemId] || 0;
  const need = Math.max(0, reqQty - lp.delivered[itemId]);
  if (need <= 0) return 0;

  const accepted = Math.min(need, qty);
  lp.delivered[itemId] += accepted;
  lp.totalDelivered = lp.totalDelivered || {};
  lp.totalDelivered[itemId] = (lp.totalDelivered[itemId] || 0) + accepted;

  // Udržiavame aj súhrnné polia pre spätú kompatibilitu
  if (itemId === "iron_ingot") lp.ironIngot = (lp.ironIngot || 0) + accepted;
  if (itemId === "copper_ingot") lp.copperIngot = (lp.copperIngot || 0) + accepted;
  if (itemId === "wire_coil") lp.wireCoil = (lp.wireCoil || 0) + accepted;

  const allDone = Object.entries(phase.requirements).every(
    ([k, r]) => (lp.delivered[k] || 0) >= r
  );

  if (allDone) {
    state.credits += phase.rewardCredits || 200;
    if (lp.phaseIndex + 1 < LAUNCH_PHASES.length) {
      lp.phaseIndex += 1;
      const nextPhase = LAUNCH_PHASES[lp.phaseIndex];
      lp.delivered = Object.fromEntries(
        Object.keys(nextPhase.requirements).map((k) => [k, 0])
      );
      state.statusMessage = `Splnená ${phase.title} (+${phase.rewardCredits} CR)! Nasleduje ${nextPhase.title}.`;
    } else {
      lp.completed = true;
      // Štartovací modul uzatvára úvodnú fázu, nie celú kampaň AETHEL-4.
      // Planéta sa označí ako dokončená až po aktivácii reaktora v kapitole 7.
      state.statusMessage = `ŠTARTOVACÍ MODUL DOKONČENÝ! Kolónia môže pokračovať v expanzii (+${phase.rewardCredits} CR).`;
    }
  }

  return accepted;
}

// Stored w/h already include rotation. Older saves without dimensions derive
// the rotated footprint from the authored definition and the saved direction.
function getLogisticsFootprint(building) {
  const def = BUILDINGS[building?.type] || {};
  const storedW = Number(building?.w);
  const storedH = Number(building?.h);
  if (Number.isFinite(storedW) && storedW > 0 && Number.isFinite(storedH) && storedH > 0) {
    return { w: Math.max(1, Math.floor(storedW)), h: Math.max(1, Math.floor(storedH)) };
  }
  const width = Math.max(1, Number(def.footprintW) || 1);
  const height = Math.max(1, Number(def.footprintH) || 1);
  const vertical = Number(building?.dir?.dx) === 0 && Number(building?.dir?.dy) !== 0;
  return vertical ? { w: height, h: width } : { w: width, h: height };
}

// Resolve the occupied footprint, not only the building's anchor tile.
function findBuildingAtTile(state, type, tx, ty) {
  return state.placedBuildings.find((building) => {
    if (building.type !== type) return false;
    const { w, h } = getLogisticsFootprint(building);
    return tx >= building.x && tx < building.x + w &&
      ty >= building.y && ty < building.y + h;
  });
}

// Output ports sit just outside the full rotated building footprint.
// sourceX/sourceY describe the last occupied tile, so belt input direction checks
// work for both one-tile and multi-tile buildings.
export function getBuildingOutputPort(building) {
  const x = Number(building?.x) || 0;
  const y = Number(building?.y) || 0;
  const { w, h } = getLogisticsFootprint(building);
  const dir = building?.dir || { dx: 1, dy: 0 };
  if (dir.dx < 0) {
    const sourceY = y + Math.floor(h / 2);
    return { sourceX: x, sourceY, targetX: x - 1, targetY: sourceY };
  }
  if (dir.dx > 0) {
    const sourceY = y + Math.floor(h / 2);
    return { sourceX: x + w - 1, sourceY, targetX: x + w, targetY: sourceY };
  }
  if (dir.dy < 0) {
    const sourceX = x + Math.floor(w / 2);
    return { sourceX, sourceY: y, targetX: sourceX, targetY: y - 1 };
  }
  const sourceX = x + Math.floor(w / 2);
  return { sourceX, sourceY: y + h - 1, targetX: sourceX, targetY: y + h };
}

function acceptsBeltInput(belt, sourceX, sourceY) {
  if (!Number.isFinite(sourceX) || !Number.isFinite(sourceY)) return true;
  const dir = belt.dir || { dx: 1, dy: 0 };
  return sourceX === belt.x - dir.dx && sourceY === belt.y - dir.dy;
}

// A belt accepts material from the belt physically feeding its tile, even when
// the receiving belt points in a different direction. This allows real 90° turns.
function acceptsConnectedBeltInput(state, belt, sourceX, sourceY) {
  if (!Number.isFinite(sourceX) || !Number.isFinite(sourceY)) return true;
  const source = state.placedBuildings.find((b) =>
    b.type === "belt" && b.x === sourceX && b.y === sourceY
  );
  if (!source) return acceptsBeltInput(belt, sourceX, sourceY);
  const sourceDir = source.dir || { dx: 1, dy: 0 };
  return source.x + sourceDir.dx === belt.x && source.y + sourceDir.dy === belt.y;
}

function acceptsMergerInput(merger, sourceX, sourceY) {
  if (!Number.isFinite(sourceX) || !Number.isFinite(sourceY)) return true;
  const dir = merger.dir || { dx: 1, dy: 0 };
  const inputOffsets = [
    { dx: -dir.dx, dy: -dir.dy },
    { dx: dir.dy, dy: -dir.dx },
    { dx: -dir.dy, dy: dir.dx }
  ];
  return inputOffsets.some((offset) =>
    sourceX === merger.x + offset.dx && sourceY === merger.y + offset.dy
  );
}

export function acceptsItemAtTile(state, itemId, tx, ty, sourceX, sourceY) {
  const f = state.furnaceSite;
  const lp = state.launchPad;

  const belt = state.placedBuildings.find((b) => b.type === "belt" && b.x === tx && b.y === ty);
  if (belt) {
    if (!acceptsConnectedBeltInput(state, belt, sourceX, sourceY)) return false;
    belt.items = belt.items || [];
    const maxItems = BUILDINGS.belt.maxItems || 3;
    const last = belt.items[belt.items.length - 1];
    return belt.items.length < maxItems && (!last || last.progress > 0.34);
  }

  const splitter = state.placedBuildings.find((b) => b.type === "splitter" && b.x === tx && b.y === ty);
  if (splitter) {
    return acceptsBeltInput(splitter, sourceX, sourceY) &&
      splitter.enabled !== false && !splitter.bufferItem;
  }

  const merger = state.placedBuildings.find((b) => b.type === "merger" && b.x === tx && b.y === ty);
  if (merger) {
    return acceptsMergerInput(merger, sourceX, sourceY) &&
      merger.enabled !== false && !merger.bufferItem;
  }

  const storage = findBuildingAtTile(state, "storage", tx, ty);
  if (storage) {
    const total = Object.values(storage.storage || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
    return total < (BUILDINGS.storage.bufferMax || 100);
  }

  const smelter = findBuildingAtTile(state, "smelter", tx, ty);
  if (smelter) {
    smelter.inputs = smelter.inputs || {};
    const curIn = Object.values(smelter.inputs).reduce((a, b) => a + b, 0);
    return (
      curIn < 12 && Boolean(SMELTER_RECIPES[itemId])
    );
  }

  const refinery = findBuildingAtTile(state, "refinery", tx, ty);
  if (refinery) {
    refinery.inputs = refinery.inputs || {};
    const total = Object.values(refinery.inputs).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
    return total < 12 && Boolean(REFINERY_RECIPES[itemId]);
  }

  const reactor = findBuildingAtTile(state, "nuclear_reactor", tx, ty);
  if (reactor) {
    reactor.inputs = reactor.inputs || {};
    const total = Object.values(reactor.inputs).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
    return total < 12 && ["uranium_cell", "crystal_capacitor"].includes(itemId);
  }

  const assembler = findBuildingAtTile(state, "assembler", tx, ty);
  if (assembler) {
    const recipe = ASSEMBLER_RECIPES[assembler.recipeId || "wire_coil"];
    if (!recipe || !recipe.inputs[itemId]) return false;
    assembler.inputs = assembler.inputs || {};
    return (assembler.inputs[itemId] || 0) < (recipe.inputs[itemId] * 4);
  }

  if (f.completed && tx >= f.x && tx < f.x + f.w && ty >= f.y && ty < f.y + f.h) {
    return itemId === "iron_ore" || itemId === "copper_ore" || itemId === "silicon_ore";
  }

  if (lp && !lp.completed && tx >= lp.x && tx < lp.x + lp.w && ty >= lp.y && ty < lp.y + lp.h) {
    const { missing } = getActiveLaunchRequirement(state);
    return Boolean(missing[itemId]);
  }

  if (
    tx >= state.hub.x &&
    tx < state.hub.x + state.hub.w &&
    ty >= state.hub.y &&
    ty < state.hub.y + state.hub.h
  ) {
    return true;
  }

  return false;
}

export function deliverItemToTarget(state, itemId, tx, ty, sourceX, sourceY) {
  const f = state.furnaceSite;
  const lp = state.launchPad;

  const belt = state.placedBuildings.find((b) => b.type === "belt" && b.x === tx && b.y === ty);
  if (belt) {
    if (!acceptsConnectedBeltInput(state, belt, sourceX, sourceY)) return false;
    belt.items = belt.items || [];
    const maxItems = BUILDINGS.belt.maxItems || 3;
    const last = belt.items[belt.items.length - 1];
    if (belt.items.length < maxItems && (!last || last.progress > 0.34)) {
      belt.items.push({ id: itemId, progress: 0 });
      belt.itemOnBelt = itemId;
      return true;
    }
    return false;
  }

  const splitter = state.placedBuildings.find((b) => b.type === "splitter" && b.x === tx && b.y === ty);
  if (splitter) {
    if (acceptsBeltInput(splitter, sourceX, sourceY) &&
        splitter.enabled !== false && !splitter.bufferItem) {
      splitter.bufferItem = itemId;
      return true;
    }
    return false;
  }

  const merger = state.placedBuildings.find((b) => b.type === "merger" && b.x === tx && b.y === ty);
  if (merger) {
    if (acceptsMergerInput(merger, sourceX, sourceY) &&
        merger.enabled !== false && !merger.bufferItem) {
      merger.bufferItem = itemId;
      return true;
    }
    return false;
  }

  const storage = findBuildingAtTile(state, "storage", tx, ty);
  if (storage) {
    storage.storage = storage.storage || {};
    const total = Object.values(storage.storage).reduce((sum, n) => sum + (Number(n) || 0), 0);
    if (total < (BUILDINGS.storage.bufferMax || 100)) {
      storage.storage[itemId] = (storage.storage[itemId] || 0) + 1;
      return true;
    }
    return false;
  }

  const smelter = findBuildingAtTile(state, "smelter", tx, ty);
  if (smelter && SMELTER_RECIPES[itemId]) {
    smelter.inputs = smelter.inputs || {};
    const curIn = Object.values(smelter.inputs).reduce((a, b) => a + b, 0);
    if (curIn < 12) {
      smelter.inputs[itemId] = (smelter.inputs[itemId] || 0) + 1;
      return true;
    }
    return false;
  }

  const refinery = findBuildingAtTile(state, "refinery", tx, ty);
  if (refinery && REFINERY_RECIPES[itemId]) {
    refinery.inputs = refinery.inputs || {};
    const total = Object.values(refinery.inputs).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
    if (total < 12) {
      refinery.inputs[itemId] = (refinery.inputs[itemId] || 0) + 1;
      return true;
    }
    return false;
  }

  const reactor = findBuildingAtTile(state, "nuclear_reactor", tx, ty);
  if (reactor && ["uranium_cell", "crystal_capacitor"].includes(itemId)) {
    reactor.inputs = reactor.inputs || {};
    const total = Object.values(reactor.inputs).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
    if (total < 12) {
      reactor.inputs[itemId] = (Number(reactor.inputs[itemId]) || 0) + 1;
      return true;
    }
    return false;
  }

  const assembler = findBuildingAtTile(state, "assembler", tx, ty);
  if (assembler) {
    const recipe = ASSEMBLER_RECIPES[assembler.recipeId || "wire_coil"];
    if (recipe && recipe.inputs[itemId]) {
      assembler.inputs = assembler.inputs || {};
      const maxForItem = recipe.inputs[itemId] * 4;
      if ((assembler.inputs[itemId] || 0) < maxForItem) {
        assembler.inputs[itemId] = (assembler.inputs[itemId] || 0) + 1;
        return true;
      }
    }
    return false;
  }

  if (f.completed && tx >= f.x && tx < f.x + f.w && ty >= f.y && ty < f.y + f.h) {
    if (itemId === "iron_ore") {
      f.inputOre = (f.inputOre || 0) + 1;
      return true;
    }
    if (itemId === "copper_ore") {
      f.inputCopperOre = (f.inputCopperOre || 0) + 1;
      return true;
    }
    if (itemId === "silicon_ore") {
      f.inputSiliconOre = (f.inputSiliconOre || 0) + 1;
      return true;
    }
  }

  if (lp && !lp.completed && tx >= lp.x && tx < lp.x + lp.w && ty >= lp.y && ty < lp.y + lp.h) {
    return deliverToLaunchPad(state, itemId, 1) > 0;
  }

  if (
    tx >= state.hub.x &&
    tx < state.hub.x + state.hub.w &&
    ty >= state.hub.y &&
    ty < state.hub.y + state.hub.h
  ) {
    state.hub.storage[itemId] = (state.hub.storage[itemId] || 0) + 1;
    return true;
  }

  return false;
}

function pullIntoMergers(state) {
  for (const m of state.placedBuildings) {
    if (m.type !== "merger" || m.enabled === false || m.bufferItem) continue;
    const dir = m.dir || { dx: 1, dy: 0 };
    const inputOffsets = [
      { dx: -dir.dx, dy: -dir.dy },
      { dx: dir.dy, dy: -dir.dx },
      { dx: -dir.dy, dy: dir.dx }
    ];
    const cursor = Number(m.mergeCursor) || 0;

    for (let step = 0; step < 3; step++) {
      const idx = (cursor + step) % 3;
      const sx = m.x + inputOffsets[idx].dx;
      const sy = m.y + inputOffsets[idx].dy;
      const srcBelt = state.placedBuildings.find(
        (b) => b.type === "belt" && b.x === sx && b.y === sy
      );
      if (!srcBelt || !srcBelt.items?.length) continue;
      const sDir = srcBelt.dir || { dx: 1, dy: 0 };
      if (srcBelt.x + sDir.dx !== m.x || srcBelt.y + sDir.dy !== m.y) continue;
      if ((srcBelt.items[0]?.progress || 0) < 1) continue;

      const taken = srcBelt.items.shift();
      srcBelt.itemOnBelt = srcBelt.items[0]?.id || null;
      srcBelt.beltProgress = srcBelt.items[0]?.progress || 0;
      m.bufferItem = taken.id;
      m.mergeCursor = (idx + 1) % 3;
      break;
    }
  }
}

function pushLogisticsBuildings(state) {
  for (const b of state.placedBuildings) {
    if (b.enabled === false) continue;
    const dir = b.dir || { dx: 1, dy: 0 };

    if (b.type === "splitter" && b.bufferItem) {
      const right = { dx: -dir.dy, dy: dir.dx };
      if (b.splitFilter) {
        const target = b.bufferItem === b.splitFilter ? right : dir;
        if (deliverItemToTarget(state, b.bufferItem, b.x + target.dx, b.y + target.dy, b.x, b.y)) {
          b.bufferItem = null;
        }
      } else {
        const toggle = b.splitToggle ? 1 : 0;
        const targets = toggle === 0 ? [dir, right] : [right, dir];
        for (const t of targets) {
          if (deliverItemToTarget(state, b.bufferItem, b.x + t.dx, b.y + t.dy, b.x, b.y)) {
            b.bufferItem = null;
            b.splitToggle = toggle === 0 ? 1 : 0;
            break;
          }
        }
      }
    } else if (b.type === "merger" && b.bufferItem) {
      if (deliverItemToTarget(state, b.bufferItem, b.x + dir.dx, b.y + dir.dy, b.x, b.y)) {
        b.bufferItem = null;
      }
    } else if (b.type === "storage") {
      b.storage = b.storage || {};
      const port = getBuildingOutputPort(b);
      for (const outKey of Object.keys(b.storage)) {
        if ((b.storage[outKey] || 0) > 0 &&
            deliverItemToTarget(state, outKey, port.targetX, port.targetY, port.sourceX, port.sourceY)) {
          b.storage[outKey] -= 1;
          break;
        }
      }
    }
  }
}

export function updateBelts(state, dt) {
  const tierBonus = 1 + ((state.upgrades?.logisticsTier || 1) - 1) * 0.25;
  const researchBeltMult = getResearchMultiplier(state, "beltSpeedMult");
  const speed = (BUILDINGS.belt.speedTilesPerSec || 2.4) * tierBonus * researchBeltMult;

  pullIntoMergers(state);

  // Phase 1: advance only items that were already on belts at tick start.
  // Newly transferred items are deliberately not advanced until the next tick.
  const belts = state.placedBuildings.filter((b) => b.type === "belt");
  for (const b of belts) {
    b.items = b.items || [];
    if (b.itemOnBelt && b.items.length === 0) {
      b.items.push({ id: b.itemOnBelt, progress: b.beltProgress || 0 });
    }
    for (let i = 0; i < b.items.length; i++) {
      const itemObj = b.items[i];
      const nextItem = i > 0 ? b.items[i - 1] : null;
      const limit = nextItem ? Math.min(1, nextItem.progress - 0.34) : 1;
      itemObj.progress = Math.max(0, Math.min(limit, itemObj.progress + dt * speed));
    }
  }

  // Phase 2: transfer at most the leading item from each belt.
  // This makes movement independent of placedBuildings insertion order.
  for (const b of belts) {
    const itemObj = b.items[0];
    if (!itemObj || itemObj.progress < 1) continue;
    const dir = b.dir || { dx: 1, dy: 0 };
    if (deliverItemToTarget(state, itemObj.id, b.x + dir.dx, b.y + dir.dy, b.x, b.y)) {
      b.items.shift();
    }
  }

  for (const b of belts) {
    b.itemOnBelt = b.items[0]?.id || null;
    b.beltProgress = b.items[0]?.progress || 0;
  }
  pushLogisticsBuildings(state);
}
