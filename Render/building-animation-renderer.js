// Lightweight, canvas-only ambient animation accents for authored building sprites.
// Effects are visual-only: no simulation state, timers, particles or per-building objects.
export function getBuildingAnimationProfile(type) {
  switch (type) {
    case "habitat_dome": return "habitat";
    case "greenhouse": return "greenhouse";
    case "storage": return "storage";
    case "recreation_hub": return "recreation";
    case "clinic": return "clinic";
    case "logistics_office": return "beacon";
    case "splitter":
    case "merger": return "routing";
    default: return null;
  }
}

export function drawBuildingAmbientAnimation(ctx, type, px, py, tile, width, height, time, seed = 0) {
  const profile = getBuildingAnimationProfile(type);
  if (!profile || !(tile > 0)) return false;
  const phase = time + seed * 0.73;
  const pulse = 0.5 + 0.5 * Math.sin(phase * 2.2);
  const cx = px + width * 0.5;
  const top = py + height * 0.2;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (profile === "habitat") {
    // Slow breathing rim and a moving glint make the glass dome feel inhabited.
    ctx.globalAlpha = 0.22 + pulse * 0.2;
    ctx.strokeStyle = "#8be9ff";
    ctx.lineWidth = Math.max(1, tile * 0.018);
    ctx.beginPath();
    ctx.ellipse(cx, top + height * 0.2, width * (0.2 + pulse * 0.012), height * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();
    const angle = phase * 0.72;
    ctx.globalAlpha = 0.65 + pulse * 0.25;
    ctx.fillStyle = "#d8fbff";
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * width * 0.19, top + height * 0.2 + Math.sin(angle) * height * 0.07, Math.max(1.4, tile * 0.025), 0, Math.PI * 2);
    ctx.fill();
  } else if (profile === "greenhouse") {
    // Grow-light bars gently brighten in sequence; foliage tips sway subtly.
    for (let i = 0; i < 3; i++) {
      const x = px + width * (0.34 + i * 0.16);
      const glow = 0.22 + 0.3 * (0.5 + 0.5 * Math.sin(phase * 1.8 + i * 1.4));
      ctx.globalAlpha = glow;
      ctx.fillStyle = "#8cf5b1";
      ctx.fillRect(x, py + height * 0.3, Math.max(1.5, tile * 0.025), height * 0.22);
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = "#b8ffc8";
      ctx.lineWidth = Math.max(1, tile * 0.012);
      ctx.beginPath();
      ctx.moveTo(x, py + height * 0.62);
      ctx.quadraticCurveTo(x + Math.sin(phase + i) * tile * 0.035, py + height * 0.52, x + Math.sin(phase + i) * tile * 0.06, py + height * 0.47);
      ctx.stroke();
    }
  } else if (profile === "storage") {
    // A compact scan line travels across the storage bay.
    const travel = (time * 0.22 + seed * 0.11) % 1;
    const x = px + width * (0.24 + travel * 0.52);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#65f0d2";
    ctx.fillRect(x, py + height * 0.48, Math.max(1.5, tile * 0.025), height * 0.17);
    ctx.globalAlpha = 0.2;
    ctx.fillRect(x - tile * 0.035, py + height * 0.46, tile * 0.07, height * 0.2);
  } else if (profile === "recreation") {
    // A small holographic beacon orbits above the recreation hub.
    const angle = phase * 1.1;
    const hx = cx + Math.cos(angle) * width * 0.12;
    const hy = top - tile * 0.04 + Math.sin(angle) * tile * 0.035;
    ctx.globalAlpha = 0.28 + pulse * 0.28;
    ctx.strokeStyle = "#c4a7ff";
    ctx.lineWidth = Math.max(1, tile * 0.018);
    ctx.beginPath();
    ctx.ellipse(cx, top, width * 0.16, tile * 0.055, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = "#e9ddff";
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(1.5, tile * 0.028), 0, Math.PI * 2);
    ctx.fill();
  } else if (profile === "clinic") {
    // Medical cross breathes softly rather than flashing aggressively.
    const size = tile * 0.075;
    ctx.globalAlpha = 0.48 + pulse * 0.42;
    ctx.fillStyle = "#a8f4ff";
    ctx.fillRect(cx - size * 0.28, top - size, size * 0.56, size * 2);
    ctx.fillRect(cx - size, top - size * 0.28, size * 2, size * 0.56);
    ctx.globalAlpha = 0.18 + pulse * 0.12;
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = Math.max(1, tile * 0.014);
    ctx.beginPath();
    ctx.arc(cx, top, size * (1.7 + pulse * 0.2), 0, Math.PI * 2);
    ctx.stroke();
  } else if (profile === "beacon") {
    // Logistics office antenna rotates a narrow, low-alpha sweep.
    const angle = phase * 0.9;
    const ax = cx + width * 0.18;
    const ay = top - tile * 0.08;
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = "#72e7ff";
    ctx.lineWidth = Math.max(1, tile * 0.016);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + Math.cos(angle) * tile * 0.2, ay + Math.sin(angle) * tile * 0.11);
    ctx.stroke();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = "#a5f3fc";
    ctx.beginPath();
    ctx.arc(ax, ay, Math.max(1.3, tile * 0.022), 0, Math.PI * 2);
    ctx.fill();
  } else if (profile === "routing") {
    // Splitter/merger status pulses travel toward their active transfer ports.
    const travel = (time * 0.36 + seed * 0.17) % 1;
    const direction = type === "splitter" ? 1 : -1;
    const x = cx + (travel - 0.5) * width * 0.38 * direction;
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = "#7debdc";
    ctx.beginPath();
    ctx.moveTo(x, py + height * 0.61);
    ctx.lineTo(x + direction * tile * 0.045, py + height * 0.65);
    ctx.lineTo(x, py + height * 0.69);
    ctx.lineTo(x - direction * tile * 0.045, py + height * 0.65);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
  return true;
}


// Motion accents for the four unique Map 1 facilities. They are deliberately
// drawn after the authored special-structure sprites so every effect remains visible.
export function drawSpecialStructureAmbientAnimation(ctx, kind, rect, tile, time, state = null) {
  if (!rect || !(tile > 0)) return false;
  const x = rect.x * tile;
  const y = rect.y * tile;
  const w = Math.max(1, Number(rect.w) || 1) * tile;
  const h = Math.max(1, Number(rect.h) || 1) * tile;
  const cx = x + w * 0.5;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (kind === "hub") {
    // Subtle rotating command core beacons around the HUB upper deck.
    const angle = time * 0.55;
    for (let i = 0; i < 3; i++) {
      const a = angle + i * Math.PI * 2 / 3;
      const px = cx + Math.cos(a) * w * 0.34;
      const py = y + h * 0.46 + Math.sin(a) * h * 0.14;
      ctx.globalAlpha = 0.38 + pulse * 0.42;
      ctx.fillStyle = "#a5f3fc";
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.4, tile * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.24 + pulse * 0.28;
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.ellipse(cx, y + h * 0.42, tile * (0.14 + pulse * 0.02), tile * (0.065 + pulse * 0.01), 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "furnace") {
    // Stage 1-2: construction welding sparks; Stage 2-3: pulsing magma core glow + rising smoke & embers.
    const stage = Math.max(0, Math.min(3, Number(state?.stage) || 0));
    if (stage >= 1 && stage < 3) {
      const sparkPulse = 0.5 + 0.5 * Math.sin(time * 14);
      const sx = cx - tile * 0.14;
      const sy = y + tile * 1.15;
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = Math.max(1, tile * 0.018);
      for (let s = 0; s < 4; s++) {
        const a = time * 11 + s * Math.PI * 0.5;
        ctx.globalAlpha = sparkPulse * 0.72;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * tile * 0.03, sy + Math.sin(a) * tile * 0.02);
        ctx.lineTo(sx + Math.cos(a) * tile * 0.13, sy + Math.sin(a) * tile * 0.08);
        ctx.stroke();
      }
    }
    if (stage >= 2) {
      // Rising smoke puffs from the isometric flue stack (left-center top).
      for (let i = 0; i < 4; i++) {
        const smokePhase = (time * 0.26 + i * 0.25) % 1;
        const sx = cx - tile * 0.14 + Math.sin(time * 1.4 + i * 1.9) * tile * 0.045;
        const sy = y + tile * (0.48 - smokePhase * 0.48);
        const rad = tile * (0.045 + smokePhase * 0.085);
        ctx.globalAlpha = (1 - smokePhase) * (stage >= 3 ? 0.34 : 0.2);
        ctx.fillStyle = stage >= 3 ? "#cbd5e1" : "#94a3b8";
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      // Rising hot embers and furnace hearth glow.
      for (let i = 0; i < 3; i++) {
        const travel = (time * (0.28 + i * 0.06) + i * 0.33) % 1;
        const sx = cx - tile * 0.14 + Math.sin(time * 2.1 + i * 2.3) * tile * 0.04;
        const sy = y + tile * (0.5 - travel * 0.38);
        ctx.globalAlpha = (1 - travel) * (0.35 + pulse * 0.4);
        ctx.fillStyle = i === 1 ? "#fef08a" : "#fb923c";
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.2, tile * (0.022 * (1 - travel * 0.5))), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.28 + pulse * 0.22;
      ctx.fillStyle = "#fb923c";
      ctx.beginPath();
      ctx.ellipse(cx, y + tile * 1.38, tile * (0.2 + pulse * 0.03), tile * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "expedition") {
    // Active expeditions pulse from the isometric radar mast without a huge ring halo.
    const mission = state?.mission || {};
    const active = mission.status === "active";
    const ready = mission.status === "ready";
    const color = ready ? "#86efac" : active ? "#fbbf24" : "#67e8f9";
    const phase = (time * (active ? 0.85 : 0.42)) % 1;
    const beaconX = x + w * 0.62;
    const beaconY = y + tile * 0.64;
    ctx.globalAlpha = 0.48 * (1 - phase);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.1, tile * 0.02);
    ctx.beginPath();
    ctx.ellipse(beaconX, beaconY, tile * (0.08 + phase * 0.22), tile * (0.04 + phase * 0.1), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.8 + pulse * 0.2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(beaconX, beaconY, Math.max(1.6, tile * 0.03), 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "market") {
    // Isometric trade beam pulse and flowing credit indicator along loading apron.
    const pulseX = x + w * (0.35 + ((time * 0.24) % 1) * 0.34);
    const pulseY = y + tile * 1.48 - ((time * 0.24) % 1) * tile * 0.16;
    ctx.globalAlpha = 0.55 + pulse * 0.35;
    ctx.fillStyle = "#fcd34d";
    ctx.beginPath();
    ctx.arc(pulseX, pulseY, Math.max(1.5, tile * 0.024), 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "launch") {
    // The five construction states have distinct, low-cost motion cues.
    const completed = Boolean(state?.completed);
    const stage = Math.max(0, Math.min(4, Number(state?.stage) || 0));
    const color = completed ? "#86efac" : stage >= 2 ? "#67e8f9" : "#c4b5fd";
    const coreY = y + tile * (stage >= 3 ? 0.78 : 1.02);
    ctx.globalAlpha = 0.2 + pulse * (stage >= 2 ? 0.34 : 0.18);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, y + h * 0.78, tile * (0.22 + pulse * 0.035), tile * 0.095, 0, 0, Math.PI * 2);
    ctx.fill();

    if (stage === 0) {
      // Foundation survey: a scanning beam sweeps across the empty launch cradle.
      const sweep = (time * 0.32) % 1;
      const beamX = x + w * (0.27 + sweep * 0.46);
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = "#fcd34d";
      ctx.lineWidth = Math.max(1.2, tile * 0.018);
      ctx.beginPath();
      ctx.moveTo(beamX, y + tile * 0.72);
      ctx.lineTo(beamX, y + tile * 1.42);
      ctx.stroke();
    } else if (stage === 1) {
      // Construction: a service lift climbs and lowers between gantry rails.
      const lift = (0.5 + 0.5 * Math.sin(time * 0.9)) * 0.42;
      const liftY = y + tile * (1.12 - lift);
      ctx.globalAlpha = 0.86;
      ctx.strokeStyle = "#f5c46b";
      ctx.lineWidth = Math.max(1.5, tile * 0.035);
      ctx.strokeRect(cx - tile * 0.12, liftY, tile * 0.24, tile * 0.12);
      ctx.beginPath();
      ctx.moveTo(cx, liftY - tile * 0.18);
      ctx.lineTo(cx, liftY);
      ctx.stroke();
    } else if (stage === 2) {
      // Power core: concentric rings pulse around the newly installed reactor.
      for (let i = 0; i < 2; i++) {
        ctx.globalAlpha = 0.2 + pulse * 0.5;
        ctx.strokeStyle = i ? "#d9fbff" : "#38bdf8";
        ctx.lineWidth = Math.max(1.2, tile * 0.018);
        ctx.beginPath();
        ctx.ellipse(cx, coreY, tile * (0.11 + pulse * 0.035 + i * 0.07), tile * (0.055 + pulse * 0.015 + i * 0.025), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (stage === 3) {
      // Final assemblies: sequential gantry status lamps travel upward.
      for (let i = 0; i < 4; i++) {
        const travel = (time * 0.42 + i * 0.25) % 1;
        ctx.globalAlpha = 0.35 + (1 - travel) * 0.6;
        ctx.fillStyle = i % 2 ? "#fef08a" : "#67e8f9";
        ctx.beginPath();
        ctx.arc(cx + (i % 2 ? 1 : -1) * tile * 0.27, y + tile * (1.22 - travel * 0.72), Math.max(1.3, tile * 0.025), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Ready module: stable beacon with a slow orbiting guidance light.
      const angle = time * 0.8;
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = "#bbf7d0";
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * tile * 0.22, y + tile * 0.45 + Math.sin(angle) * tile * 0.06, Math.max(1.6, tile * 0.03), 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const a = angle + i * Math.PI * 2 / 3;
        ctx.globalAlpha = 0.32 + pulse * 0.3;
        ctx.strokeStyle = "#86efac";
        ctx.beginPath();
        ctx.arc(cx, y + tile * 0.78, tile * (0.18 + i * 0.045), a, a + 0.48);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
  return true;
}
