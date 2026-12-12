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
    // Docking guidance rotates slowly around the central command core.
    const angle = time * 0.34;
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = Math.max(1.2, tile * 0.018);
    ctx.setLineDash([tile * 0.11, tile * 0.075]);
    ctx.beginPath();
    ctx.ellipse(cx, y + h * 0.69, w * 0.64, h * 0.27, angle * 0.08, angle, angle + Math.PI * 1.45);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const a = angle + i * Math.PI * 2 / 3;
      const px = cx + Math.cos(a) * w * 0.62;
      const py = y + h * 0.69 + Math.sin(a) * h * 0.25;
      ctx.globalAlpha = 0.35 + pulse * 0.55;
      ctx.fillStyle = "#a5f3fc";
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.5, tile * 0.025), 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === "furnace") {
    // Heat shimmer and two drifting embers rise from the working chimney.
    const stage = Math.max(0, Math.min(3, Number(state?.stage) || 0));
    if (stage >= 2) {
      for (let i = 0; i < 3; i++) {
        const travel = (time * (0.17 + i * 0.035) + i * 0.34) % 1;
        const sx = x + tile * (0.64 + i * 0.075) + Math.sin(time * 1.7 + i) * tile * 0.025;
        const sy = y + tile * (0.5 - travel * 0.32);
        ctx.globalAlpha = (1 - travel) * (0.22 + pulse * 0.18);
        ctx.fillStyle = i === 1 ? "#fde68a" : "#fb923c";
        ctx.beginPath(); ctx.arc(sx, sy, tile * (0.025 + (1 - travel) * 0.012), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.18 + pulse * 0.12;
      ctx.strokeStyle = "#fdba74";
      ctx.lineWidth = Math.max(1, tile * 0.012);
      ctx.beginPath();
      ctx.ellipse(x + tile * 0.49, y + tile * 1.27, tile * (0.23 + pulse * 0.025), tile * 0.1, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (kind === "expedition") {
    // Active expeditions send a visible beacon pulse; idle radar keeps a soft sweep.
    const mission = state?.mission || {};
    const active = mission.status === "active";
    const ready = mission.status === "ready";
    const color = ready ? "#86efac" : active ? "#fbbf24" : "#67e8f9";
    const phase = (time * (active ? 0.8 : 0.42)) % 1;
    ctx.globalAlpha = 0.42 * (1 - phase);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, tile * 0.025);
    ctx.beginPath();
    ctx.ellipse(x + tile * 1.08, y + tile * 0.38, tile * (0.2 + phase * 0.36), tile * (0.09 + phase * 0.16), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.75 + pulse * 0.2;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + tile * 1.08, y + tile * 0.38, tile * 0.035, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "market") {
    // The trade counter animates its weighing needle and passing credit tokens.
    const needle = Math.sin(time * 1.7) * 0.34;
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = Math.max(1.5, tile * 0.025);
    ctx.beginPath();
    ctx.moveTo(x + tile * 0.52, y + tile * 1.53);
    ctx.lineTo(x + tile * (0.52 + needle * 0.22), y + tile * 1.43);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const travel = (time * 0.2 + i / 3) % 1;
      const tx = x + tile * (0.34 + travel * 0.62);
      const ty = y + tile * 1.72 - Math.sin(travel * Math.PI) * tile * 0.035;
      ctx.globalAlpha = 0.24 + (1 - travel) * 0.55;
      ctx.fillStyle = "#fcd34d";
      ctx.beginPath(); ctx.arc(tx, ty, tile * 0.022, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === "launch") {
    // Charging coils emit travelling arcs; the finished module gets a wider halo.
    const completed = Boolean(state?.completed);
    const radius = tile * (completed ? 0.62 : 0.38);
    ctx.globalAlpha = 0.2 + pulse * 0.22;
    ctx.strokeStyle = completed ? "#86efac" : "#67e8f9";
    ctx.lineWidth = Math.max(1.2, tile * 0.02);
    ctx.setLineDash([tile * 0.08, tile * 0.065]);
    ctx.beginPath();
    ctx.ellipse(cx, y + tile * 1.02, radius, radius * 0.3, 0, time * 0.5, time * 0.5 + Math.PI * 1.5);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 2; i++) {
      const a = time * 1.2 + i * Math.PI;
      ctx.globalAlpha = 0.55 + pulse * 0.35;
      ctx.fillStyle = completed ? "#bbf7d0" : "#a5f3fc";
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * radius, y + tile * 1.02 + Math.sin(a) * radius * 0.3, tile * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  return true;
}
