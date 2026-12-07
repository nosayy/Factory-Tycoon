import { MAP_SIZE } from "./state.js";
import { BUILDINGS } from "../Data/buildings.js";
import { ITEMS } from "../Data/items.js";

const DIRS = [
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: -1 }
];

function nextDir(dir) {
  const cur = dir || { dx: 1, dy: 0 };
  const idx = DIRS.findIndex((d) => d.dx === cur.dx && d.dy === cur.dy);
  return { ...DIRS[(idx + 1) % DIRS.length] };
}

export function rotateBuildDirection(state) {
  const next = nextDir(state.buildDir || state.beltDir);
  state.beltDir = { ...next };
  state.buildDir = { ...next };

  if (state.selectedBuildingId) {
    const b = state.placedBuildings.find((item) => item.id === state.selectedBuildingId);
    if (b) {
      b.dir = { ...next };
      state.statusMessage = "Otočená postavená stavba";
      return;
    }
  }

  const label = next.dx === 1 ? "VPRAVO" : next.dx === -1 ? "VĽAVO" : next.dy === 1 ? "DOLE" : "HORE";
  state.statusMessage = `Smer stavby: ${label}`;
}

export function startMoveSelectedBuilding(state) {
  if (!state.selectedBuildingId) return;
  const b = state.placedBuildings.find((item) => item.id === state.selectedBuildingId);
  if (!b) return;
  state.movingBuildingId = b.id;
  state.hoverTile = { x: b.x, y: b.y };
  state.statusMessage = "Ťukni na nové miesto pre presun stavby";
}

export function sellSelectedBuilding(state) {
  if (!state.selectedBuildingId) return;
  const idx = state.placedBuildings.findIndex((item) => item.id === state.selectedBuildingId);
  if (idx === -1) return;
  const removed = state.placedBuildings[idx];
  state.placedBuildings.splice(idx, 1);
  if (state.movingBuildingId === removed.id) state.movingBuildingId = null;
  state.selectedBuildingId = null;

  const refund = Math.max(5, Math.floor((BUILDINGS[removed.type]?.cost || 10) * 0.7));
  state.credits += refund;
  state.statusMessage = `Predané za +${refund} CR`;
}

export function isTileUnlocked(state, tx, ty) {
  for (const z of state.zones) {
    if (z.unlocked && tx >= z.x1 && tx <= z.x2 && ty >= z.y1 && ty <= z.y2) {
      return true;
    }
  }
  return false;
}

function distToRect(px, py, rx, ry, rw, rh) {
  const cx = Math.max(rx, Math.min(px, rx + rw));
  const cy = Math.max(ry, Math.min(py, ry + rh));
  return Math.hypot(px - cx, py - cy);
}

export function getBuildingAt(state, tx, ty, ignoreId = null) {
  if (
    tx >= state.hub.x &&
    tx < state.hub.x + state.hub.w &&
    ty >= state.hub.y &&
    ty < state.hub.y + state.hub.h
  ) {
    return "hub";
  }
  const f = state.furnaceSite;
  if (tx >= f.x && tx < f.x + f.w && ty >= f.y && ty < f.y + f.h) {
    return "furnace";
  }
  const e = state.expeditionPad;
  if (tx >= e.x && tx < e.x + e.w && ty >= e.y && ty < e.y + e.h) {
    return "expedition";
  }
  const lp = state.launchPad;
  if (lp && tx >= lp.x && tx < lp.x + lp.w && ty >= lp.y && ty < lp.y + lp.h) {
    return "launchPad";
  }
  for (const b of state.placedBuildings) {
    if (b.id !== ignoreId && b.x === tx && b.y === ty) return b;
  }
  return null;
}

export function canPlaceBuilding(state, type, tx, ty, ignoreId = null) {
  if (tx < 0 || ty < 0 || tx >= MAP_SIZE || ty >= MAP_SIZE) return false;
  if (!isTileUnlocked(state, tx, ty)) return false;
  if (getBuildingAt(state, tx, ty, ignoreId)) return false;

  if (!state.furnaceSite.completed && (type === "miner" || type === "belt" || type === "generator" || type === "assembler")) {
    return false;
  }

  if (type === "miner") {
    const onDeposit = state.deposits.some((d) => d.x === tx && d.y === ty);
    if (!onDeposit) return false;
  }
  return true;
}

export function placeBuildingAt(state, type, tx, ty) {
  if (state.movingBuildingId) {
    const b = state.placedBuildings.find((item) => item.id === state.movingBuildingId);
    if (!b) {
      state.movingBuildingId = null;
      return false;
    }
    if (!canPlaceBuilding(state, b.type, tx, ty, b.id)) {
      state.statusMessage = b.type === "miner" ? "Vrták musí stáť na ložisku rudy!" : "Na toto miesto sa nedá presunúť";
      return false;
    }
    b.x = tx;
    b.y = ty;
    state.movingBuildingId = null;
    state.selectedBuildingId = b.id;
    state.statusMessage = "Stavba posunutá";
    return true;
  }

  if (type === "demolish") {
    const idx = state.placedBuildings.findIndex((b) => b.x === tx && b.y === ty);
    if (idx === -1) {
      state.statusMessage = "Tu nie je žiadna rozoberateľná stavba";
      return false;
    }
    const removed = state.placedBuildings[idx];
    state.placedBuildings.splice(idx, 1);
    if (state.selectedBuildingId === removed.id) state.selectedBuildingId = null;
    const refund = Math.max(5, Math.floor((BUILDINGS[removed.type]?.cost || 10) * 0.7));
    state.credits += refund;
    state.statusMessage = `Predané za +${refund} CR`;
    return true;
  }

  const def = BUILDINGS[type];
  if (!def) return false;

  if (!state.furnaceSite.completed) {
    state.statusMessage = "Najprv ručne dostavaj Pec!";
    return false;
  }

  if (state.credits < def.cost) {
    state.statusMessage = `Nedostatok kreditov (${def.cost} CR)`;
    return false;
  }
  if (!canPlaceBuilding(state, type, tx, ty)) {
    state.statusMessage =
      type === "miner" ? "Vrták musí stáť na ložisku rudy!" : "Na toto pole sa nedá postaviť";
    return false;
  }

  const dir = state.buildDir || state.beltDir || { dx: 1, dy: 0 };
  state.credits -= def.cost;
  const created = {
    id: `${type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    x: tx,
    y: ty,
    dir: { ...dir },
    timer: 0,
    itemOnBelt: null,
    beltProgress: 0,
    inputCount: 0,
    outputCount: 0
  };
  state.placedBuildings.push(created);
  state.selectedBuildingId = created.id;
  state.statusMessage = `Postavené: ${def.name}`;
  return true;
}

function checkLaunchPadCompletion(state) {
  const lp = state.launchPad;
  if (!lp || lp.completed) return;
  if (
    lp.ironIngot >= lp.reqIronIngot &&
    lp.copperIngot >= lp.reqCopperIngot &&
    lp.wireCoil >= lp.reqWireCoil
  ) {
    lp.completed = true;
    state.planetCompleted = true;
    state.credits += 300;
    state.statusMessage = "AETHEL-4 DOKONČENÁ! Štartovací modul je pripravený (+300 CR bonus).";
  }
}

export function triggerPlayerAction(state, dt = 0.016) {
  const p = state.player;

  // 1. Odomykanie zóny
  for (const z of state.zones) {
    if (!z.unlocked && z.padX !== null && z.padY !== null) {
      const d = Math.hypot(p.x - (z.padX + 0.5), p.y - (z.padY + 0.5));
      if (d < 1.35) {
        if (state.credits >= z.cost) {
          state.credits -= z.cost;
          z.unlocked = true;
          state.statusMessage = `Odomknutá zóna: ${z.name}`;
          return;
        } else {
          state.statusMessage = `Zóna stojí ${z.cost} CR`;
          return;
        }
      }
    }
  }

  // 2. Štartovací modul (cieľ Aethel-4)
  const lp = state.launchPad;
  if (lp && !lp.completed && distToRect(p.x, p.y, lp.x, lp.y, lp.w, lp.h) < 1.7) {
    if (p.carryCount > 0) {
      if (p.carryItem === "iron_ingot" && lp.ironIngot < lp.reqIronIngot) {
        const take = Math.min(p.carryCount, lp.reqIronIngot - lp.ironIngot);
        lp.ironIngot += take;
        p.carryCount -= take;
        if (p.carryCount === 0) p.carryItem = null;
        state.statusMessage = `Dodané do modulu: ${take}× Železný ingot`;
        checkLaunchPadCompletion(state);
        return;
      }
      if (p.carryItem === "copper_ingot" && lp.copperIngot < lp.reqCopperIngot) {
        const take = Math.min(p.carryCount, lp.reqCopperIngot - lp.copperIngot);
        lp.copperIngot += take;
        p.carryCount -= take;
        if (p.carryCount === 0) p.carryItem = null;
        state.statusMessage = `Dodané do modulu: ${take}× Medený ingot`;
        checkLaunchPadCompletion(state);
        return;
      }
      if (p.carryItem === "wire_coil" && lp.wireCoil < lp.reqWireCoil) {
        const take = Math.min(p.carryCount, lp.reqWireCoil - lp.wireCoil);
        lp.wireCoil += take;
        p.carryCount -= take;
        if (p.carryCount === 0) p.carryItem = null;
        state.statusMessage = `Dodané do modulu: ${take}× Medený drôt`;
        checkLaunchPadCompletion(state);
        return;
      }
      state.statusMessage = "Modul potrebuje Železný ingot, Medený ingot alebo Medený drôt";
      return;
    }
  }

  // 3. Lis / Montáž na spracovanie medeného ingotu -> medený drôt
  const nearAssembler = state.placedBuildings.find(
    (b) => b.type === "assembler" && Math.hypot(p.x - (b.x + 0.5), p.y - (b.y + 0.5)) < 1.45
  );
  if (nearAssembler) {
    if ((nearAssembler.outputCount || 0) > 0 && p.carryCount < p.carryMax && (!p.carryItem || p.carryItem === "wire_coil")) {
      const space = p.carryMax - p.carryCount;
      const take = Math.min(space, nearAssembler.outputCount);
      nearAssembler.outputCount -= take;
      p.carryItem = "wire_coil";
      p.carryCount += take;
      state.statusMessage = `Zobrané: ${take}× Medený drôt`;
      return;
    }
    if (p.carryItem === "copper_ingot" && p.carryCount > 0) {
      const moveCount = Math.min(p.carryCount, 5);
      nearAssembler.inputCount = (nearAssembler.inputCount || 0) + moveCount;
      p.carryCount -= moveCount;
      if (p.carryCount === 0) p.carryItem = null;
      state.statusMessage = `Vložené do Lisu: ${moveCount}× Medený ingot`;
      return;
    }
  }

  // 4. Rozostavaná alebo hotová Pec (železo aj meď)
  const f = state.furnaceSite;
  const distFurnace = distToRect(p.x, p.y, f.x, f.y, f.w, f.h);
  if (!f.completed && distFurnace < 1.6 && (p.carryItem === "iron_ore" || p.carryItem === "copper_ore") && p.carryCount > 0) {
    const need = f.requiredOre - f.deliveredOre;
    const take = Math.min(need, p.carryCount);
    f.deliveredOre += take;
    p.carryCount -= take;
    if (p.carryCount === 0) p.carryItem = null;
    if (f.deliveredOre >= f.requiredOre) {
      f.completed = true;
      state.statusMessage = "Pec je postavená! Odomkli sa stroje.";
    } else {
      state.statusMessage = `Stavba pece: ${f.deliveredOre} / ${f.requiredOre}`;
    }
    return;
  }

  if (f.completed && distFurnace < 1.6) {
    if (f.outputIngot > 0 && p.carryCount < p.carryMax && (!p.carryItem || p.carryItem === "iron_ingot")) {
      const space = p.carryMax - p.carryCount;
      const take = Math.min(space, f.outputIngot);
      f.outputIngot -= take;
      p.carryItem = "iron_ingot";
      p.carryCount += take;
      state.statusMessage = `Zobrané: ${take}× Železný ingot`;
      return;
    }
    if ((f.outputCopperIngot || 0) > 0 && p.carryCount < p.carryMax && (!p.carryItem || p.carryItem === "copper_ingot")) {
      const space = p.carryMax - p.carryCount;
      const take = Math.min(space, f.outputCopperIngot);
      f.outputCopperIngot -= take;
      p.carryItem = "copper_ingot";
      p.carryCount += take;
      state.statusMessage = `Zobrané: ${take}× Medený ingot`;
      return;
    }
    if (p.carryItem === "iron_ore" && p.carryCount > 0) {
      const moveCount = Math.min(p.carryCount, 5);
      f.inputOre += moveCount;
      p.carryCount -= moveCount;
      if (p.carryCount === 0) p.carryItem = null;
      state.statusMessage = `Vložené do pece: ${moveCount}× Železná ruda`;
      return;
    }
    if (p.carryItem === "copper_ore" && p.carryCount > 0) {
      const moveCount = Math.min(p.carryCount, 5);
      f.inputCopperOre = (f.inputCopperOre || 0) + moveCount;
      p.carryCount -= moveCount;
      if (p.carryCount === 0) p.carryItem = null;
      state.statusMessage = `Vložené do pece: ${moveCount}× Medená ruda`;
      return;
    }
  }

  // 5. HUB (vloženie aj vybratie uložených položiek pri prázdnom batohu)
  const distHub = distToRect(p.x, p.y, state.hub.x, state.hub.y, state.hub.w, state.hub.h);
  if (distHub < 1.6) {
    if (p.carryItem && p.carryCount > 0) {
      state.hub.storage[p.carryItem] = (state.hub.storage[p.carryItem] || 0) + p.carryCount;
      state.statusMessage = `Uložené do HUB-u: ${p.carryCount}× ${ITEMS[p.carryItem]?.name || p.carryItem}`;
      p.carryCount = 0;
      p.carryItem = null;
      return;
    }
    if (!p.carryItem || p.carryCount === 0) {
      const priority = ["wire_coil", "copper_ingot", "iron_ingot", "copper_ore", "iron_ore"];
      for (const key of priority) {
        if ((state.hub.storage[key] || 0) > 0) {
          const take = Math.min(p.carryMax, state.hub.storage[key]);
          state.hub.storage[key] -= take;
          p.carryItem = key;
          p.carryCount = take;
          state.statusMessage = `Zobrané z HUB-u: ${take}× ${ITEMS[key]?.name || key}`;
          return;
        }
      }
    }
  }

  // 6. Expedičná plocha (predaj)
  const exp = state.expeditionPad;
  const distExp = distToRect(p.x, p.y, exp.x, exp.y, exp.w, exp.h);
  if (distExp < 1.6 && p.carryItem && p.carryCount > 0) {
    const unitPrice = ITEMS[p.carryItem]?.sellPrice || 10;
    const earned = p.carryCount * unitPrice;
    state.credits += earned;
    state.statusMessage = `Predané: ${p.carryCount}× ${ITEMS[p.carryItem]?.name} za +${earned} CR`;
    p.carryCount = 0;
    p.carryItem = null;
    return;
  }

  // 7. Ručná ťažba
  const nearDeposit = state.deposits.find(
    (d) => isTileUnlocked(state, d.x, d.y) && Math.hypot(p.x - (d.x + 0.5), p.y - (d.y + 0.5)) < 1.45
  );
  if (nearDeposit) {
    if (p.carryItem && p.carryItem !== nearDeposit.item && p.carryCount > 0) {
      state.statusMessage = "Najprv vylož aktuálny náklad!";
      return;
    }
    if (p.carryCount >= p.carryMax) {
      state.statusMessage = "Batoh je plný!";
      return;
    }
    p.mineProgress += dt * 1.9;
    if (p.mineProgress >= 1) {
      p.mineProgress = 0;
      p.carryItem = nearDeposit.item;
      p.carryCount += 1;
    }
  }
}

function deliverItemToTarget(state, itemId, tx, ty) {
  const f = state.furnaceSite;
  const belt = state.placedBuildings.find((b) => b.type === "belt" && b.x === tx && b.y === ty);
  if (belt && !belt.itemOnBelt) {
    belt.itemOnBelt = itemId;
    belt.beltProgress = 0;
    return true;
  }

  const assembler = state.placedBuildings.find((b) => b.type === "assembler" && b.x === tx && b.y === ty);
  if (assembler && itemId === "copper_ingot") {
    assembler.inputCount = (assembler.inputCount || 0) + 1;
    return true;
  }

  if (f.completed && tx >= f.x && tx < f.x + f.w && ty >= f.y && ty < f.y + f.h) {
    if (itemId === "iron_ore") {
      f.inputOre += 1;
      return true;
    }
    if (itemId === "copper_ore") {
      f.inputCopperOre = (f.inputCopperOre || 0) + 1;
      return true;
    }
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

export function updateSimulation(state, dt) {
  const p = state.player;
  let mx = state.input.joyX;
  let my = state.input.joyY;

  if (state.input.keys.has("w") || state.input.keys.has("arrowup")) my -= 1;
  if (state.input.keys.has("s") || state.input.keys.has("arrowdown")) my += 1;
  if (state.input.keys.has("a") || state.input.keys.has("arrowleft")) mx -= 1;
  if (state.input.keys.has("d") || state.input.keys.has("arrowright")) mx += 1;

  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }

  const nextX = Math.max(1, Math.min(MAP_SIZE - 1, p.x + mx * p.speed * dt));
  const nextY = Math.max(1, Math.min(MAP_SIZE - 1, p.y + my * p.speed * dt));
  if (isTileUnlocked(state, Math.floor(nextX), Math.floor(nextY))) {
    p.x = nextX;
    p.y = nextY;
  }

  if (state.input.actionHeld) {
    triggerPlayerAction(state, dt);
  }

  // Energia
  let gen = 0;
  let used = 0;
  for (const b of state.placedBuildings) {
    const def = BUILDINGS[b.type];
    if (!def) continue;
    gen += def.powerGen || 0;
    used += def.powerUse || 0;
  }
  state.powerGenerated = gen;
  state.powerUsed = used;
  const hasPower = used <= gen;

  // Tavenie železa a medi v peci
  const f = state.furnaceSite;
  if (f.completed && (f.inputOre > 0 || (f.inputCopperOre || 0) > 0)) {
    f.smeltTimer += dt;
    if (f.smeltTimer >= f.smeltDuration) {
      f.smeltTimer = 0;
      if (f.inputOre > 0) {
        f.inputOre -= 1;
        f.outputIngot += 1;
      } else if ((f.inputCopperOre || 0) > 0) {
        f.inputCopperOre -= 1;
        f.outputCopperIngot = (f.outputCopperIngot || 0) + 1;
      }
    }
  } else {
    f.smeltTimer = 0;
  }

  // Vrtáky, pásy a lis
  for (const b of state.placedBuildings) {
    const dir = b.dir || { dx: 1, dy: 0 };

    if (b.type === "miner" && hasPower) {
      const deposit = state.deposits.find((d) => d.x === b.x && d.y === b.y);
      const itemType = deposit?.item || "iron_ore";
      b.timer += dt;
      if (b.timer >= BUILDINGS.miner.cycleSec) {
        const outX = b.x + dir.dx;
        const outY = b.y + dir.dy;
        if (deliverItemToTarget(state, itemType, outX, outY)) {
          b.timer = 0;
        } else {
          b.timer = BUILDINGS.miner.cycleSec;
        }
      }
    }

    if (b.type === "assembler" && hasPower) {
      if ((b.inputCount || 0) > 0) {
        b.timer += dt;
        if (b.timer >= BUILDINGS.assembler.cycleSec) {
          b.timer = 0;
          b.inputCount -= 1;
          b.outputCount = (b.outputCount || 0) + 1;
        }
      } else {
        b.timer = 0;
      }
    }

    if (b.type === "belt" && b.itemOnBelt) {
      b.beltProgress += dt * BUILDINGS.belt.speedTilesPerSec;
      if (b.beltProgress >= 1) {
        const nx = b.x + dir.dx;
        const ny = b.y + dir.dy;
        if (deliverItemToTarget(state, b.itemOnBelt, nx, ny)) {
          b.itemOnBelt = null;
          b.beltProgress = 0;
        } else {
          b.beltProgress = 1;
        }
      }
    }
  }

  // Kamera
  state.camera.x += (p.x - state.camera.x) * Math.min(1, dt * 8);
  state.camera.y += (p.y - state.camera.y) * Math.min(1, dt * 8);
}

export function getTutorialPrompt(state) {
  const f = state.furnaceSite;
  const p = state.player;
  const lp = state.launchPad;

  if (!f.completed) {
    if ((p.carryCount || 0) === 0 && f.deliveredOre === 0) {
      return {
        step: "KROK 1 / 5 — RUČNÁ ŤAŽBA",
        text: "Choď k ložisku rudy a podrž AKCIA (E) na vyťaženie."
      };
    }
    if ((p.carryCount || 0) > 0) {
      return {
        step: "KROK 2 / 5 — STAVBA PECE",
        text: `Odnes rudu na Pec a stlač AKCIA (E). Stavba: ${f.deliveredOre}/${f.requiredOre}.`
      };
    }
    return {
      step: "KROK 2 / 5 — POKRAČUJ V STAVBE PECE",
      text: `Nazbieraj ďalšiu rudu a dones ju na Pec (${f.deliveredOre}/${f.requiredOre}).`
    };
  }

  if (lp && !lp.completed) {
    return {
      step: "CIEĽ AETHEL-4 — ŠTARTOVACÍ MODUL",
      text: `Fe:${lp.ironIngot}/${lp.reqIronIngot} | Cu:${lp.copperIngot}/${lp.reqCopperIngot} | Drôt:${lp.wireCoil}/${lp.reqWireCoil}. Odomkni Východnú pláň (300 CR) a dodaj suroviny.`
    };
  }

  return {
    step: "AETHEL-4 DOKONČENÁ",
    text: "Štartovací modul na Aethel-4 je pripravený! Môžeš pokračovať v rozvoji továrne."
  };
}
