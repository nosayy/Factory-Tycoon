import { TEXTURE_ATLASES, getAtlasCellRect } from "./textureAtlases.js";


const playerMotion = new WeakMap();
const PLAYER_DIRECTIONS = Object.freeze(["S","SV","V","JV","J","JZ","Z","SZ"]);
export function getPlayerDirectionName(dx, dy) {
  const x = Number(dx) || 0, y = Number(dy) || 0;
  if (Math.hypot(x, y) < 0.001) return "V";
  const sector = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
  return ["V","JV","J","JZ","Z","SZ","S","SV"][sector];
}

/** Draw the human-controlled astronaut as an articulated 8-way character. */
export function drawPlayerCharacter(ctx, x, y, tile, time, options = {}) {
  const key = options.facingKey && typeof options.facingKey === "object" ? options.facingKey : null;
  const previous = key ? playerMotion.get(key) : null;
  const dt = previous ? Math.max(0.001, Math.min(0.1, time - previous.time)) : 1 / 60;
  const dx = previous ? x - previous.x : Number(options.dirX) || 0;
  const dy = previous ? y - previous.y : Number(options.dirY) || 0;
  const velocityX = dx / dt, velocityY = dy / dt;
  const distance = Math.hypot(dx, dy);
  const speed = Math.hypot(velocityX, velocityY);
  const moving = options.forceWalk === true || speed > 0.05;
  let angle = previous?.angle ?? Math.atan2(Number(options.dirY) || 0, Number(options.dirX) || 0);
  if (moving && speed > 0.05) angle = Math.atan2(velocityY, velocityX);
  else if (!previous && Math.hypot(Number(options.dirX) || 0, Number(options.dirY) || 0) > 0.001) {
    angle = Math.atan2(Number(options.dirY), Number(options.dirX));
  }
  const phase = (previous?.phase || 0) + (moving ? (options.forceWalk ? dt * 8 : distance * Math.PI * 2 / 0.78) : 0);
  if (key) playerMotion.set(key, { x, y, time, angle, phase });
  const sector = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
  const facingAngle = sector * Math.PI / 4;
  const fx = Math.cos(facingAngle), fy = Math.sin(facingAngle);
  const front = fy > 0.35;
  const back = fy < -0.35;
  const side = Math.abs(fx) > 0.72;
  const scale = Math.max(18, tile * (Number(options.sizeMultiplier) || 0.92));
  const cx = x * tile, groundY = y * tile + tile * 0.16;
  const gait = moving ? Math.sin(phase) : 0;
  const counter = moving ? Math.cos(phase) : 0;
  // A full stride is driven by travelled world distance, not frame rate.
  // Lift each boot during its forward swing and let the torso absorb the impact.
  const bob = moving ? (1 + Math.cos(phase * 2)) * tile * 0.026 : Math.sin(time * 2.2) * tile * 0.006;
  const step = scale * 0.25 * gait;
  const strideDepth = scale * 0.075 * gait * fy;
  const armSwing = scale * 0.23 * gait;
  const work = options.animState === "work" || options.animState === "mine";
  const workPulse = 0.5 + 0.5 * Math.sin(time * 13);
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(cx, groundY + scale * 0.08, scale * 0.31, scale * 0.085, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(cx, groundY - bob);
  const facingRight = fx >= 0;
  const backpackSide = side ? (facingRight ? -1 : 1) : 0;
  // Jetpack is behind the suit: always visible from rear and in profile.
  if (back || side || Math.abs(fy) < 0.35) {
    ctx.fillStyle = "#263b49";
    ctx.strokeStyle = "#142633";
    ctx.lineWidth = Math.max(1, tile * 0.025);
    ctx.beginPath();
    if (side) {
      ctx.roundRect(backpackSide * scale * 0.22 - scale * 0.13, -scale * 0.76, scale * 0.26, scale * 0.62, scale * 0.055);
    } else {
      ctx.roundRect(-scale * 0.34, -scale * 0.91, scale * 0.68, scale * 0.78, scale * 0.07);
    }
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#78909d";
    ctx.fillRect(side ? backpackSide * scale * 0.22 - scale * 0.085 : -scale * 0.24, -scale * 0.79, side ? scale * 0.17 : scale * 0.48, scale * 0.09);
    ctx.fillStyle = "#0e7490";
    if (back) {
      ctx.fillRect(-scale * 0.23, -scale * 0.62, scale * 0.12, scale * 0.34);
      ctx.fillRect(scale * 0.11, -scale * 0.62, scale * 0.12, scale * 0.34);
    } else {
      ctx.fillRect(side ? backpackSide * scale * 0.22 - scale * 0.075 : -scale * 0.045, -scale * 0.62, side ? scale * 0.15 : scale * 0.09, scale * 0.2);
    }
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(side ? backpackSide * scale * 0.22 - scale * 0.055 : -scale * 0.045, -scale * 0.46, scale * 0.09, scale * 0.12);
  }
  // Separate thigh, shin and boot shapes give each step a visible knee bend.
  // The rear leg is drawn first so the two legs retain clear depth ordering.
  const leg = (sign, rear) => {
    const strideX = side ? sign * step * 0.42 : sign * step * 0.68;
    const strideY = side ? sign * step * 0.34 : sign * strideDepth;
    const lift = moving ? scale * 0.10 * Math.max(0, sign * Math.sin(phase)) : 0;
    const hipX = sign * scale * 0.105;
    const hipY = scale * 0.245;
    const kneeX = hipX + strideX * 0.48 + (side ? sign * scale * 0.012 : 0);
    const kneeY = scale * 0.49 + strideY * 0.48 - lift * 0.42;
    const ankleX = hipX + strideX;
    const ankleY = scale * 0.68 + strideY - lift;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#142633";
    ctx.lineWidth = scale * 0.145;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();
    ctx.strokeStyle = rear ? "#263d4b" : "#405969";
    ctx.lineWidth = scale * 0.105;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();
    ctx.strokeStyle = "#142633";
    ctx.lineWidth = scale * 0.135;
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY);
    ctx.lineTo(ankleX, ankleY);
    ctx.stroke();
    ctx.strokeStyle = rear ? "#334b5b" : "#526b79";
    ctx.lineWidth = scale * 0.095;
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY);
    ctx.lineTo(ankleX, ankleY);
    ctx.stroke();
    ctx.fillStyle = rear ? "#263b49" : "#718795";
    ctx.beginPath();
    ctx.arc(kneeX, kneeY, scale * 0.064, 0, Math.PI * 2);
    ctx.fill();
    // Boot points along the travel direction and rises with the swinging foot.
    const toeX = ankleX + (side ? fx * scale * 0.105 : fx * scale * 0.055);
    const toeY = ankleY + scale * 0.055 + (moving ? -lift * 0.12 : 0);
    ctx.fillStyle = "#172a36";
    ctx.strokeStyle = "#142633";
    ctx.lineWidth = Math.max(1, tile * 0.018);
    ctx.beginPath();
    ctx.moveTo(ankleX - scale * 0.075, ankleY - scale * 0.045);
    ctx.lineTo(toeX + scale * 0.075, toeY - scale * 0.045);
    ctx.quadraticCurveTo(toeX + scale * 0.12, toeY + scale * 0.035, toeX + scale * 0.055, toeY + scale * 0.065);
    ctx.lineTo(ankleX - scale * 0.085, ankleY + scale * 0.055);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  leg(1, true); leg(-1, false);
  // Torso, shoulder armor and chest controls.
  ctx.fillStyle = "#b9c9d2";
  ctx.strokeStyle = "#344b59";
  ctx.lineWidth = Math.max(1.2, tile * 0.028);
  ctx.beginPath();
  ctx.roundRect(-scale * 0.245, -scale * 0.48, scale * 0.49, scale * 0.69, scale * 0.105);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#718795";
  ctx.fillRect(-scale * 0.205, -scale * 0.42, scale * 0.41, scale * 0.11);
  if (front || (!back && !side)) {
    ctx.fillStyle = "#123447";
    ctx.fillRect(-scale * 0.115, -scale * 0.12, scale * 0.23, scale * 0.16);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-scale * 0.065, -scale * 0.075, scale * 0.13, scale * 0.035);
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath(); ctx.arc(0, scale * 0.095, scale * 0.025, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = "#263b49";
    ctx.fillRect(-scale * 0.12, -scale * 0.24, scale * 0.24, scale * 0.28);
    ctx.strokeStyle = "#78909d";
    ctx.beginPath(); ctx.moveTo(-scale * 0.09, -scale * 0.16); ctx.lineTo(scale * 0.09, -scale * 0.16); ctx.stroke();
  }
  // Arms counter-swing against the legs; the working hand reaches forward.
  const arm = (sign) => {
    const isToolArm = sign === (facingRight ? 1 : -1);
    const reach = work && isToolArm ? scale * (0.25 + workPulse * 0.09) : 0;
    const swing = moving ? -armSwing * sign : 0;
    const shoulderX = sign * scale * 0.19;
    const shoulderY = -scale * 0.37;
    const elbowX = sign * scale * 0.29 + swing * 0.52;
    const elbowY = -scale * 0.20 + (moving ? armSwing * sign * 0.16 : 0);
    const handX = sign * scale * 0.36 + swing + (side && isToolArm ? fx * reach : 0);
    const handY = -scale * 0.18 + (moving ? armSwing * sign * 0.34 : 0) - (work && isToolArm ? reach * 0.55 : 0);
    ctx.strokeStyle = "#d4e0e6";
    ctx.lineWidth = scale * 0.105;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.fillStyle = "#263b49";
    ctx.beginPath(); ctx.arc(handX, handY, scale * 0.067, 0, Math.PI * 2); ctx.fill();
    return { x: handX, y: handY, active: isToolArm };
  };
  const leftHand = arm(-1), rightHand = arm(1);
  // Helmet silhouette and directional visor: no white outer stroke or glow.
  ctx.fillStyle = "#dce6eb";
  ctx.strokeStyle = "#344b59";
  ctx.lineWidth = Math.max(1.2, tile * 0.027);
  ctx.beginPath(); ctx.arc(0, -scale * 0.67, scale * 0.235, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (front) {
    ctx.fillStyle = "#0c293a";
    ctx.beginPath(); ctx.ellipse(0, -scale * 0.61, scale * 0.17, scale * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#54c9e8";
    ctx.beginPath(); ctx.ellipse(-scale * 0.035, -scale * 0.64, scale * 0.07, scale * 0.025, -0.2, 0, Math.PI * 2); ctx.fill();
  } else if (side) {
    const sign = facingRight ? 1 : -1;
    ctx.fillStyle = "#0c293a";
    ctx.beginPath(); ctx.ellipse(sign * scale * 0.14, -scale * 0.66, scale * 0.075, scale * 0.145, sign * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#54c9e8";
    ctx.beginPath(); ctx.ellipse(sign * scale * 0.17, -scale * 0.69, scale * 0.026, scale * 0.055, 0, 0, Math.PI * 2); ctx.fill();
  } else if (!back) {
    ctx.fillStyle = "#0c293a";
    ctx.beginPath(); ctx.ellipse(fx * scale * 0.105, -scale * 0.62 + fy * scale * 0.045, scale * 0.14, scale * 0.075, fx * 0.3, 0, Math.PI * 2); ctx.fill();
  }
  // Rear helmet cap has no visor; a seam and radio fitting identify the back.
  if (back) {
    ctx.strokeStyle = "#718795";
    ctx.lineWidth = Math.max(1, tile * 0.02);
    ctx.beginPath(); ctx.arc(0, -scale * 0.67, scale * 0.15, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(-scale * 0.035, -scale * 0.69, scale * 0.07, scale * 0.06);
  }
  if (work) {
    const hand = facingRight ? rightHand : leftHand;
    ctx.strokeStyle = options.workProfile?.color || "#fbbf24";
    ctx.lineWidth = Math.max(1.5, tile * 0.035);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hand.x, hand.y);
    ctx.lineTo(hand.x + fx * scale * (0.22 + workPulse * 0.12), hand.y + fy * scale * (0.22 + workPulse * 0.12));
    ctx.stroke();
    ctx.fillStyle = "#fff1b8";
    ctx.beginPath(); ctx.arc(hand.x + fx * scale * 0.28, hand.y + fy * scale * 0.28, scale * (0.025 + workPulse * 0.018), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (options.label) {
    ctx.save();
    ctx.font = `700 ${Math.max(8, Math.floor(tile * 0.17))}px system-ui,sans-serif`;
    ctx.textAlign = "center"; ctx.fillStyle = "#e6f1f5";
    ctx.fillText(options.label, cx, groundY - scale * 1.08);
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
