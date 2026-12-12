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
