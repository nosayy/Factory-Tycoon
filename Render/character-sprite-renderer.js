import { TEXTURE_ATLASES, getAtlasCellRect } from "./textureAtlases.js";
import { pickHudSafeLabelBox } from "./visual-profiles.js";

const playerMotion = new WeakMap();
const botMotion = new WeakMap();
const PLAYER_DIRECTION_ROWS = Object.freeze({ S:0, SW:1, W:2, NW:3, N:4, NE:5, E:6, SE:7 });
const PLAYER_FRAME_SIZE = 256;
const PLAYER_PIVOT_Y = 0.8125;
const PLAYER_FPS = 12;

function loadPlayerSheet(name) {
  if (typeof Image === "undefined") return null;
  const image = new Image();
  image.decoding = "async";
  image.src = new URL(`../Assets/Characters/Astronaut/astronaut_iso_${name}.png`, import.meta.url).href;
  return image;
}
const playerSheets = Object.freeze({
  idle: loadPlayerSheet("idle"),
  walk: loadPlayerSheet("walk"),
  run: loadPlayerSheet("run")
});

export function getPlayerDirectionName(dx, dy) {
  const x = Number(dx) || 0, y = Number(dy) || 0;
  if (Math.hypot(x, y) < 0.001) return "V";
  const sector = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
  return ["V","JV","J","JZ","Z","SZ","S","SV"][sector];
}

export function getPlayerSpriteDirection(angle) {
  const sector = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
  return ["E","SE","S","SW","W","NW","N","NE"][sector];
}

export function getPlayerSpriteFrame(direction, animation, frame = 0) {
  const row = PLAYER_DIRECTION_ROWS[direction] ?? PLAYER_DIRECTION_ROWS.S;
  const count = animation === "walk" ? 12 : animation === "run" ? 8 : 1;
  const column = ((Math.floor(Number(frame) || 0) % count) + count) % count;
  return { x: column * PLAYER_FRAME_SIZE, y: row * PLAYER_FRAME_SIZE, width: PLAYER_FRAME_SIZE, height: PLAYER_FRAME_SIZE };
}

function isPlayerSheetReady(image) {
  return Boolean(image?.complete && image.naturalWidth >= PLAYER_FRAME_SIZE && image.naturalHeight >= PLAYER_FRAME_SIZE * 8);
}

export function arePlayerSpritesReady() {
  return Object.values(playerSheets).every(isPlayerSheetReady);
}

/** Draw the player from authored 8-way isometric astronaut sprite sheets. */
export function drawPlayerCharacter(ctx, x, y, tile, time, options = {}) {
  const key = options.facingKey && typeof options.facingKey === "object" ? options.facingKey : null;
  const previous = key ? playerMotion.get(key) : null;
  const dt = previous ? Math.max(0.001, Math.min(0.1, time - previous.time)) : 1 / 60;
  const dx = previous ? x - previous.x : Number(options.dirX) || 0;
  const dy = previous ? y - previous.y : Number(options.dirY) || 0;
  const distance = Math.hypot(dx, dy);
  const speed = distance / dt;
  const moving = options.forceWalk === true || speed > 0.05;
  let angle = previous?.angle ?? Math.atan2(Number(options.dirY) || 0, Number(options.dirX) || 0);
  if (moving && speed > 0.05) angle = Math.atan2(dy, dx);
  else if (!previous && Math.hypot(Number(options.dirX) || 0, Number(options.dirY) || 0) > 0.001) {
    angle = Math.atan2(Number(options.dirY), Number(options.dirX));
  }
  const direction = getPlayerSpriteDirection(angle);
  const explicitRun = options.animState === "run" || options.animState === "sprint";
  const animation = moving ? (explicitRun ? "run" : "walk") : "idle";
  const speedWalkRate = distance > 0.0005 ? Math.min(20, Math.max(7.5, speed * 4.8)) : PLAYER_FPS;
  const phase = previous ? previous.phase + (moving ? dt * speedWalkRate : 0) : 0;
  if (key) playerMotion.set(key, { x, y, time, angle, phase });
  const image = playerSheets[animation];
  if (!isPlayerSheetReady(image)) return true;

  const frame = getPlayerSpriteFrame(direction, animation, phase);
  const cx = x * tile;
  const groundY = y * tile + tile * 0.16;
  const size = tile * 1.6;
  const strideBob = moving ? Math.sin((phase / 6) * Math.PI) * tile * 0.018 : 0;
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(cx + tile * 0.04, groundY + tile * 0.02, tile * 0.28, tile * 0.078, 0, 0, Math.PI * 2);
  ctx.fill();
  // Life-support backpack thruster puff trails behind the movement direction.
  if (moving) {
    const flicker = 0.65 + 0.35 * Math.sin(time * 38);
    const backX = cx - Math.cos(angle) * tile * 0.2;
    const backY = groundY - size * 0.34 - Math.sin(angle) * tile * 0.05;
    ctx.fillStyle = `rgba(125, 211, 252, ${0.2 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(backX, backY, tile * 0.1, tile * 0.06 * flicker + tile * 0.02, angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(240, 249, 255, ${0.5 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(backX, backY, tile * 0.04, tile * 0.025, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(
    image,
    frame.x, frame.y, frame.width, frame.height,
    cx - size * 0.5, groundY - size * PLAYER_PIVOT_Y - Math.abs(strideBob),
    size, size
  );

  // Focused mining/work laser beam and sparks using lines only (preserves 0 arc/roundRect contract).
  if (options.animState === "work" || options.animState === "mine") {
    const pulse = 0.5 + 0.5 * Math.sin(time * 16);
    const reach = tile * (0.42 + pulse * 0.1);
    const startX = cx + Math.cos(angle) * tile * 0.2;
    const startY = groundY - size * 0.46;
    const endX = cx + Math.cos(angle) * reach;
    const endY = groundY - size * 0.42 + Math.sin(angle) * reach * 0.36;
    ctx.strokeStyle = options.workProfile?.color || "#fbbf24";
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = Math.max(1.6, tile * 0.032);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = Math.max(1, tile * 0.018);
    ctx.globalAlpha = 0.45 + pulse * 0.5;
    for (let s = 0; s < 3; s++) {
      const sa = time * 15 + s * (Math.PI * 2 / 3);
      const len = tile * (0.05 + pulse * 0.045);
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX + Math.cos(sa) * len, endY + Math.sin(sa) * len);
      ctx.stroke();
    }
    // Glowing impact point at the beam tip.
    ctx.fillStyle = options.workProfile?.color || "#fbbf24";
    ctx.globalAlpha = 0.25 + pulse * 0.3;
    ctx.beginPath();
    ctx.ellipse(endX, endY, tile * 0.09, tile * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  if (options.label) {
    const font = Math.max(8, Math.floor(tile * 0.17));
    const safe = pickHudSafeLabelBox(
      cx - tile * 1.1,
      groundY - size * 0.95 - font,
      groundY + tile * 0.18,
      tile * 2.2,
      font + 4,
      options.hudLayout
    );
    if (!safe.hidden) {
      ctx.save();
      ctx.font = `700 ${font}px system-ui,sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
      ctx.fillText(options.label, cx + 1, safe.y + font + 1);
      ctx.fillStyle = "#e6f1f5";
      ctx.fillText(options.label, cx, safe.y + font);
      ctx.restore();
    }
  }
  return true;
}

function loadAtlas(layout) {
  if (typeof Image === "undefined") return null;
  const image = new Image();
  image.decoding = "async";
  image.src = new URL(layout.src, import.meta.url).href;
  return image;
}
const characterLayout = TEXTURE_ATLASES.characters;
const droneLayout = TEXTURE_ATLASES.drones;
const characterImage = loadAtlas(characterLayout);
const droneImage = loadAtlas(droneLayout);
const characterRows = Object.freeze({ player: 0, botanist: 1, miner: 2, technician: 3, engineer: 4, logistician: 5, scout: 6, medic: 7, entertainer: 8 });
const droneRows = Object.freeze({ repair: 0, supply: 1, colony_supply: 1, logistics: 2, delivery: 2 });

function directionColumn(dx, dy) {
  const x = Number(dx) || 0;
  const y = Number(dy) || 0;
  if (Math.abs(x) > Math.abs(y)) return x >= 0 ? 1 : 3;
  return y >= 0 ? 0 : 2;
}
function ready(image) { return Boolean(image?.complete && image.naturalWidth > 0); }
export function areCharacterSpritesReady() { return ready(characterImage) && ready(droneImage); }

export function drawSvgCharacter(ctx, x, y, tile, time, options = {}) {
  if (!ready(characterImage)) return false;
  const row = options.isBot ? (characterRows[options.profession] ?? 3) : 0;
  const col = directionColumn(options.dirX, options.dirY);
  const cell = getAtlasCellRect(characterLayout, row * 4 + col);
  if (!cell) return false;

  const key = options.facingKey && typeof options.facingKey === "object" ? options.facingKey : null;
  const prev = key ? botMotion.get(key) : null;
  const dt = prev ? Math.max(0.001, Math.min(0.1, time - prev.time)) : 1 / 60;
  const movedDist = prev ? Math.hypot(x - prev.x, y - prev.y) : 0;
  const speed = movedDist / dt;
  const walking = options.animState === "walk" || speed > 0.08;
  const walkStep = walking ? (movedDist > 0.0005 ? Math.min(18, Math.max(7.5, speed * 4.6)) * dt : dt * 9.5) : 0;
  const walkPhase = prev ? prev.phase + walkStep : time * 9.5;
  if (key) botMotion.set(key, { x, y, time, phase: walkPhase });

  const size = Math.max(12, tile * (options.isBot ? 0.94 : 1.02));
  const working = options.animState === "work" || options.animState === "mine";
  const bob = walking ? Math.abs(Math.sin(walkPhase)) * -tile * 0.032 : Math.sin(time * 2.8 + x) * tile * 0.007;
  const cx = x * tile;
  const groundY = y * tile + tile * 0.18;
  ctx.save();
  ctx.fillStyle = "rgba(2, 8, 15, 0.34)";
  ctx.beginPath();
  ctx.ellipse(cx, groundY, size * 0.36, tile * 0.105, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(cx, groundY + bob);
  const sourceScale = size / cell.width;
  const legTop = 106;
  const legHeight = cell.height - legTop;
  const gait = walking ? Math.sin(walkPhase) : 0;
  ctx.drawImage(
    characterImage, cell.x, cell.y, cell.width, legTop,
    -size * 0.5, -size * 1.22, size, legTop * sourceScale
  );
  const drawLeg = (sx, sw, pivotX, direction) => {
    ctx.save();
    ctx.translate((pivotX - 64) * sourceScale, (legTop - cell.height) * sourceScale);
    ctx.rotate(gait * direction * 0.24);
    ctx.drawImage(
      characterImage,
      cell.x + sx, cell.y + legTop, sw, legHeight,
      (sx - pivotX) * sourceScale, 0,
      sw * sourceScale, legHeight * sourceScale
    );
    ctx.restore();
  };
  drawLeg(40, 24, 52, 1);
  drawLeg(64, 28, 76, -1);
  if (working) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 18);
    ctx.strokeStyle = options.workProfile?.color || options.robotProfile?.accent || "#fbbf24";
    ctx.lineWidth = Math.max(1.5, tile * 0.045);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(size * 0.24, -size * 0.47);
    ctx.lineTo(size * (0.42 + pulse * 0.06), -size * (0.32 + pulse * 0.06));
    ctx.stroke();
    ctx.globalAlpha = 0.35 + pulse * 0.65;
    ctx.fillStyle = "#fff1b8";
    ctx.beginPath();
    ctx.arc(size * 0.43, -size * 0.31, tile * (0.035 + pulse * 0.025), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (options.cargo) {
    const cargoY = -size * 1.28 + Math.sin(time * 7) * tile * 0.025;
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = Math.max(1, tile * 0.025);
    ctx.beginPath(); ctx.moveTo(0, -size * 0.88); ctx.lineTo(0, cargoY + tile * 0.08); ctx.stroke();
    ctx.fillStyle = options.cargo.color || "#d6a64b"; ctx.strokeStyle = "#fff1c2";
    ctx.beginPath(); ctx.moveTo(-tile * 0.17, cargoY + tile * 0.08); ctx.lineTo(0, cargoY - tile * 0.04); ctx.lineTo(tile * 0.17, cargoY + tile * 0.08); ctx.lineTo(0, cargoY + tile * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  const label = options.label || "";
  if (label) {
    ctx.save();
    const font = Math.max(8, Math.floor(tile * 0.17));
    ctx.font = `700 ${font}px system-ui,sans-serif`;
    const width = ctx.measureText(label).width + 10;
    const boxH = font + 5;
    const safe = pickHudSafeLabelBox(cx - width / 2, groundY - size * 1.36, groundY + tile * 0.18, width, boxH, options.hudLayout);
    if (!safe.hidden) {
      ctx.fillStyle = "rgba(5, 16, 26, 0.78)";
      ctx.beginPath();
      ctx.roundRect(cx - width / 2, safe.y, width, boxH, 3);
      ctx.fill();
      ctx.fillStyle = "#f1f5f9";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx, safe.y + boxH / 2);
    }
    ctx.restore();
  }
  return true;
}

export function drawSvgDrone(ctx, x, y, tile, time, name, mode, phase, statusLabel, cargo, flight = {}) {
  if (!ready(droneImage)) return false;
  const rowBase = (droneRows[mode] ?? 2) * 3;
  const tier = Math.max(1, Math.min(3, Math.floor(Number(flight.tier) || 1)));
  const row = rowBase + tier - 1;
  const col = directionColumn(flight.dirX, flight.dirY);
  const cell = getAtlasCellRect(droneLayout, row * 4 + col);
  if (!cell) return false;
  const cx = x * tile;
  const altitude = Math.max(0, Number(flight.altitude) || 0);
  const groundY = (y + altitude) * tile + tile * 0.18;
  const bobScale = Number.isFinite(Number(flight.bobScale)) ? Number(flight.bobScale) : 1;
  const hover = Math.sin(time * 4.8 + phase) * tile * 0.048 * bobScale;
  const size = tile * (0.98 + tier * 0.055);
  const heading = Number.isFinite(Number(flight.heading)) ? Number(flight.heading) : Math.atan2(Number(flight.dirY) || 0, Number(flight.dirX) || 0);
  const tilt = flight.docked ? 0 : Math.max(-0.14, Math.min(0.14, Math.cos(heading) * 0.14));
  const altScale = Number.isFinite(Number(flight.shadowScale)) ? Number(flight.shadowScale) : Math.max(0.55, 1 - altitude * 0.85);
  const altAlpha = Number.isFinite(Number(flight.shadowOpacity)) ? Number(flight.shadowOpacity) : Math.max(0.12, 0.34 - altitude * 0.4);
  ctx.save();
  ctx.fillStyle = `rgba(2, 8, 15, ${altAlpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, groundY, size * 0.36 * altScale, tile * 0.095 * altScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(cx, y * tile + hover - tile * 0.35);
  ctx.rotate(tilt);
  // Thruster glow + short motion trail behind the heading (cheap: 3 fills, no gradients).
  {
    const glowColor = mode === "repair" ? "103, 232, 249" : mode === "supply" ? "134, 239, 172" : "251, 191, 36";
    const flicker = 0.7 + 0.3 * Math.sin(time * 31 + phase);
    const moving = !flight.docked;
    ctx.save();
    for (const side of [-1, 1]) {
      ctx.fillStyle = `rgba(${glowColor}, ${0.22 * flicker})`;
      ctx.beginPath();
      ctx.ellipse(side * size * 0.2, size * 0.3, tile * 0.07, tile * (moving ? 0.15 : 0.09) * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${0.5 * flicker})`;
      ctx.beginPath();
      ctx.arc(side * size * 0.2, size * 0.27, tile * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
    if (moving) {
      const tx = -(Number(flight.dirX) || Math.cos(heading)) * tile * 0.42;
      const ty = -(Number(flight.dirY) || Math.sin(heading)) * tile * 0.3;
      ctx.strokeStyle = `rgba(${glowColor}, 0.3)`;
      ctx.lineWidth = Math.max(1.4, tile * 0.05);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, size * 0.1);
      ctx.lineTo(tx, size * 0.1 + ty);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.drawImage(droneImage, cell.x, cell.y, cell.width, cell.height, -size * 0.5, -size * 0.5, size, size);
  const rotorAngle = time * (Number(flight.rotorSpeed) || (24 + tier * 4)) + phase;
  for (const side of [-1, 1]) {
    const rx = side * size * 0.39;
    const ry = -size * 0.23;
    ctx.save();
    ctx.translate(rx, ry);
    // Motion-blurred circular rotor wash disc + crisp rotating blades.
    ctx.fillStyle = "rgba(186, 230, 253, 0.18)";
    ctx.strokeStyle = "rgba(186, 230, 253, 0.34)";
    ctx.lineWidth = Math.max(0.8, tile * 0.015);
    ctx.beginPath();
    ctx.ellipse(0, 0, tile * 0.165, tile * 0.072, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.rotate(rotorAngle * side);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = Math.max(1.2, tile * 0.022);
    ctx.beginPath();
    ctx.moveTo(-tile * 0.145, 0); ctx.lineTo(tile * 0.145, 0);
    ctx.moveTo(0, -tile * 0.145); ctx.lineTo(0, tile * 0.145);
    ctx.stroke();
    ctx.restore();
  }
  if (cargo?.loaded || cargo?.itemId) {
    const slingY = size * 0.45 + Math.sin(time * 7 + phase) * tile * 0.025;
    ctx.strokeStyle = "rgba(219,234,254,.78)"; ctx.lineWidth = Math.max(1, tile * 0.022);
    ctx.beginPath(); ctx.moveTo(0, size * 0.27); ctx.lineTo(0, slingY); ctx.stroke();
    ctx.fillStyle = cargo.color || "#d6a64b"; ctx.strokeStyle = "#0f172a";
    ctx.beginPath(); ctx.moveTo(-tile * 0.15, slingY + tile * 0.08); ctx.lineTo(0, slingY - tile * 0.03); ctx.lineTo(tile * 0.15, slingY + tile * 0.08); ctx.lineTo(0, slingY + tile * 0.19); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const blink = 0.45 + 0.55 * Math.sin(time * 6 + phase);
  ctx.fillStyle = mode === "repair" ? "#67e8f9" : mode === "supply" ? "#86efac" : "#fbbf24";
  ctx.globalAlpha = blink; ctx.beginPath(); ctx.arc(0, -size * 0.08, tile * 0.035, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
  if (name) {
    ctx.save();
    const label = `${name} MK-${tier}`;
    const font = Math.max(8, Math.floor(tile * 0.15));
    const statusFont = Math.max(7, font - 2);
    ctx.font = `700 ${font}px system-ui,sans-serif`;
    const labelW = ctx.measureText(label).width + 10;
    ctx.font = `700 ${statusFont}px system-ui,sans-serif`;
    const statusW = statusLabel ? ctx.measureText(statusLabel).width + 10 : 0;
    const width = Math.max(labelW, statusW);
    const boxH = font + 5;
    const statusH = statusFont + 4;
    const totalH = statusLabel ? boxH + statusH + 2 : boxH;
    const safe = pickHudSafeLabelBox(cx - width / 2, y * tile - size * 0.9, groundY + tile * 0.18, width, totalH, flight.hudLayout);
    if (!safe.hidden) {
      ctx.fillStyle = "rgba(5, 16, 26, 0.84)";
      ctx.beginPath(); ctx.roundRect(cx - labelW / 2, safe.y, labelW, boxH, 3); ctx.fill();
      ctx.font = `700 ${font}px system-ui,sans-serif`;
      ctx.fillStyle = "#f8fafc"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, cx, safe.y + boxH / 2);
      if (statusLabel) {
        ctx.font = `700 ${statusFont}px system-ui,sans-serif`;
        ctx.fillStyle = "rgba(5, 16, 26, 0.78)";
        ctx.beginPath(); ctx.roundRect(cx - statusW / 2, safe.y + boxH + 2, statusW, statusH, 3); ctx.fill();
        ctx.fillStyle = mode === "repair" ? "#67e8f9" : mode === "supply" ? "#86efac" : "#fbbf24";
        ctx.fillText(statusLabel, cx, safe.y + boxH + 2 + statusH / 2);
      }
    }
    ctx.restore();
  }
  return true;
}
