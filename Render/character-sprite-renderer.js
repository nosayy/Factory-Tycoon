import { pickHudSafeLabelBox } from "./visual-profiles.js";

const playerMotion = new WeakMap();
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
  ctx.ellipse(cx, groundY + tile * 0.015, tile * 0.27, tile * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(
    image,
    frame.x, frame.y, frame.width, frame.height,
    cx - size * 0.5, groundY - size * PLAYER_PIVOT_Y - Math.abs(strideBob),
    size, size
  );

  // Subtle suit feedback: a moving visor reflection and breathing life-support indicator.
  // Both are time-based overlays, so they add no simulation entities or timers.
  const visorSweep = (Math.sin(time * 1.35) + 1) * 0.5;
  const suitPulse = 0.5 + 0.5 * Math.sin(time * 2.8);
  const visorY = groundY - size * 0.755;
  ctx.save();
  ctx.globalAlpha = 0.16 + visorSweep * 0.22;
  ctx.strokeStyle = "#d9f7ff";
  ctx.lineWidth = Math.max(1, tile * 0.018);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - tile * (0.13 - visorSweep * 0.035), visorY - tile * 0.018);
  ctx.lineTo(cx - tile * (0.035 - visorSweep * 0.035), visorY + tile * 0.012);
  ctx.stroke();
  ctx.globalAlpha = 0.2 + suitPulse * 0.3;
  ctx.fillStyle = "#67e8f9";
  ctx.beginPath();
  ctx.arc(cx + tile * 0.205, groundY - size * 0.535, tile * (0.018 + suitPulse * 0.009), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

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

export function areCharacterSpritesReady() { return false; }
export function drawSvgCharacter() { return false; }
export function drawSvgDrone() { return false; }
