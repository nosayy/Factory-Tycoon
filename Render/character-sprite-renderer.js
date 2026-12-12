import { TEXTURE_ATLASES, getAtlasCellRect } from "./textureAtlases.js";


const playerMotion = new WeakMap();
const PLAYER_DIRECTIONS = Object.freeze(["S","SW","W","NW","N","NE","E","SE"]);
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
  const frameCount = animation === "walk" ? 12 : animation === "run" ? 8 : 1;
  const phase = previous ? previous.phase + (moving ? dt * PLAYER_FPS : 0) : 0;
  if (key) playerMotion.set(key, { x, y, time, angle, phase });
  const image = playerSheets[animation];
  if (!isPlayerSheetReady(image)) return true;

  const frame = getPlayerSpriteFrame(direction, animation, phase);
  const cx = x * tile;
  const groundY = y * tile + tile * 0.16;
  const size = tile * 1.6;
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(cx, groundY + tile * 0.015, tile * 0.27, tile * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(
    image,
    frame.x, frame.y, frame.width, frame.height,
    cx - size * 0.5, groundY - size * PLAYER_PIVOT_Y,
    size, size
  );

  // Keep the existing work feedback, but do not animate procedural arms over the authored sprite.
  if (options.animState === "work" || options.animState === "mine") {
    const pulse = 0.5 + 0.5 * Math.sin(time * 13);
    const reach = tile * (0.32 + pulse * 0.12);
    ctx.strokeStyle = options.workProfile?.color || "#fbbf24";
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = Math.max(1.2, tile * 0.025);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * tile * 0.22, groundY - size * 0.48);
    ctx.lineTo(cx + Math.cos(angle) * reach, groundY - size * 0.48 + Math.sin(angle) * reach * 0.35);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  if (options.label) {
    ctx.save();
    ctx.font = `700 ${Math.max(8, Math.floor(tile * 0.17))}px system-ui,sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#e6f1f5";
    ctx.fillText(options.label, cx, groundY - size * 0.95);
    ctx.restore();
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
  const row = options.isBot ? (characterRows[options.profession] ?? 3) : (options.remote ? 0 : 0);
  const col = directionColumn(options.dirX, options.dirY);
  const cell = getAtlasCellRect(characterLayout, row * 4 + col);
  if (!cell) return false;
  const size = Math.max(12, tile * (options.isBot ? 0.94 : 1.02));
  const walking = options.animState === "walk";
  const working = options.animState === "work" || options.animState === "mine";
  const bob = walking ? Math.sin(time * 14) * tile * 0.035 : Math.sin(time * 3 + x) * tile * 0.008;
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
  const gait = walking ? Math.sin(time * 9.5) : 0;
  // Draw the authored upper-body SVG once, then swing its two separate trouser
  // and boot shapes from the hip pivots. No extra stick legs are painted over it.
  ctx.drawImage(
    characterImage, cell.x, cell.y, cell.width, legTop,
    -size * 0.5, -size * 1.22, size, legTop * sourceScale
  );
  const drawLeg = (sx, sw, pivotX, direction) => {
    ctx.save();
    ctx.translate((pivotX - 64) * sourceScale, (legTop - cell.height) * sourceScale);
    ctx.rotate(gait * direction * 0.22);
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
    const font = Math.max(8, Math.floor(tile * 0.18));
    ctx.font = `700 ${font}px system-ui,sans-serif`;
    const width = ctx.measureText(label).width + 10;
    ctx.fillStyle = "rgba(5,20,32,.9)"; ctx.fillRect(cx - width / 2, groundY - size * 1.36, width, font + 5);
    ctx.strokeStyle = options.fillColor || "#38bdf8"; ctx.strokeRect(cx - width / 2, groundY - size * 1.36, width, font + 5);
    ctx.fillStyle = "#f8fafc"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, cx, groundY - size * 1.36 + (font + 5) / 2);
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
  const hover = Math.sin(time * 5 + phase) * tile * 0.045;
  const size = tile * (0.98 + tier * 0.055);
  const heading = Number.isFinite(Number(flight.heading)) ? Number(flight.heading) : Math.atan2(Number(flight.dirY) || 0, Number(flight.dirX) || 0);
  const tilt = Math.max(-0.13, Math.min(0.13, Math.sin(heading) * 0.13));
  ctx.save();
  ctx.fillStyle = "rgba(2,8,15,.3)";
  ctx.beginPath(); ctx.ellipse(cx, groundY, size * 0.37 * (1 - Math.min(.35, altitude * .025)), tile * .09, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(cx, y * tile + hover - tile * 0.35);
  ctx.rotate(tilt);
  ctx.drawImage(droneImage, cell.x, cell.y, cell.width, cell.height, -size * .5, -size * .5, size, size);
  const rotorAngle = time * (Number(flight.rotorSpeed) || (22 + tier * 4)) + phase;
  ctx.strokeStyle = "#dce8ee"; ctx.lineWidth = Math.max(1.2, tile * .025);
  for (const side of [-1, 1]) {
    const rx = side * size * .39, ry = -size * .23;
    ctx.save(); ctx.translate(rx, ry); ctx.rotate(rotorAngle * side);
    ctx.beginPath(); ctx.moveTo(-tile * .14, 0); ctx.lineTo(tile * .14, 0); ctx.moveTo(0, -tile * .14); ctx.lineTo(0, tile * .14); ctx.stroke(); ctx.restore();
  }
  if (cargo?.loaded || cargo?.itemId) {
    const slingY = size * .45 + Math.sin(time * 7 + phase) * tile * .025;
    ctx.strokeStyle = "rgba(219,234,254,.78)"; ctx.lineWidth = Math.max(1, tile * .022);
    ctx.beginPath(); ctx.moveTo(0, size * .27); ctx.lineTo(0, slingY); ctx.stroke();
    ctx.fillStyle = cargo.color || "#d6a64b"; ctx.strokeStyle = "#fff1c2";
    ctx.beginPath(); ctx.moveTo(-tile * .15, slingY + tile * .08); ctx.lineTo(0, slingY - tile * .03); ctx.lineTo(tile * .15, slingY + tile * .08); ctx.lineTo(0, slingY + tile * .19); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const blink = 0.45 + 0.55 * Math.sin(time * 6 + phase);
  ctx.fillStyle = mode === "repair" ? "#67e8f9" : mode === "supply" ? "#86efac" : "#fbbf24";
  ctx.globalAlpha = blink; ctx.beginPath(); ctx.arc(0, -size * .08, tile * .035, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
  if (name) {
    ctx.save();
    const label = `${name} MK-${tier}`, font = Math.max(8, Math.floor(tile * .16));
    ctx.font = `700 ${font}px system-ui,sans-serif`;
    const width = ctx.measureText(label).width + 10, tagY = y * tile - size * .9;
    ctx.fillStyle = "rgba(5,20,32,.9)"; ctx.fillRect(cx - width / 2, tagY, width, font + 5);
    ctx.strokeStyle = mode === "repair" ? "#67e8f9" : mode === "supply" ? "#86efac" : "#fbbf24";
    ctx.strokeRect(cx - width / 2, tagY, width, font + 5);
    ctx.fillStyle = "#f8fafc"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, cx, tagY + (font + 5) / 2);
    if (statusLabel) { ctx.font = `700 ${Math.max(7, font - 2)}px system-ui,sans-serif`; ctx.fillStyle = "rgba(5,20,32,.82)"; ctx.fillRect(cx - width / 2, tagY + font + 7, width, font + 2); ctx.fillStyle = "#dbeafe"; ctx.fillText(statusLabel, cx, tagY + font + 8 + (font + 2) / 2); }
    ctx.restore();
  }
  return true;
}
