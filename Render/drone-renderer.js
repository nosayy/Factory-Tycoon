import { getDroneVisualDimensions, getDroneVisualProfile, pickHudSafeLabelBox } from "./visual-profiles.js";
import { drawSvgDrone } from "./character-sprite-renderer.js";

/** Deterministic task motion keeps each drone role readable without simulation timers. */
export function getDroneTaskAnimationProfile(mode, time, phase = 0) {
  const t = Number.isFinite(Number(time)) ? Number(time) : 0;
  const p = Number.isFinite(Number(phase)) ? Number(phase) : 0;
  const pulse = 0.5 + 0.5 * Math.sin(t * 6 + p);
  if (mode === "repair") return { task: "repair", pulse, toolReach: 0.28 + pulse * 0.18, toolAngle: Math.sin(t * 3.2 + p) * 0.32 };
  if (mode === "supply" || mode === "colony_supply") return { task: "supply", pulse, cargoSwing: Math.sin(t * 7 + p) * 0.045, beacon: pulse };
  return { task: "logistics", pulse, cargoSwing: Math.sin(t * 5.2 + p) * 0.025, beacon: 0.35 + pulse * 0.65 };
}

export function drawDroneAvatarSprite(ctx, x, y, tile, animationTime, name, mode, phase, statusLabel = "", cargo = null, flight = null) {
    if (drawSvgDrone(ctx, x, y, tile, animationTime, name, mode, phase, statusLabel, cargo, flight || {})) return;
    const cx = x * tile;
    const bobScale = Number.isFinite(Number(flight?.bobScale)) ? Number(flight.bobScale) : 1;
    const cy = y * tile + Math.sin(animationTime * 5 + phase) * tile * 0.055 * bobScale;
    const droneSize = getDroneVisualDimensions(tile);
    const bodyW = droneSize.bodyWidth;
    const bodyH = droneSize.bodyHeight;
    const rotor = Math.sin(animationTime * 18 + phase) * tile * 0.12 * bobScale;
    const rotorSpeed = Number.isFinite(Number(flight?.rotorSpeed)) ? Number(flight.rotorSpeed) : 20;
    const visual = getDroneVisualProfile(mode);
    const droneColor = visual.color;
    const taskMotion = getDroneTaskAnimationProfile(mode, animationTime, phase);
    const hoverPulse = taskMotion.pulse;
    const cargoSwing = (taskMotion.cargoSwing ?? Math.sin(animationTime * 7 + phase) * 0.035) * tile;
    ctx.save();
    ctx.globalAlpha = Number.isFinite(Number(flight?.shadowOpacity)) ? Number(flight.shadowOpacity) : 0.28;
    ctx.fillStyle = "#020617";
    ctx.beginPath();
    const groundY = (y + (Number(flight?.altitude) || 0)) * tile + tile * 0.2;
    const shadowScale = Number.isFinite(Number(flight?.shadowScale)) ? Number(flight.shadowScale) : 1;
    ctx.ellipse(cx, groundY, bodyW * 1.1 * shadowScale, tile * 0.09 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = droneColor;
    ctx.lineWidth = Math.max(1.5, tile * 0.045);
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.8, cy - bodyH * 0.25);
    ctx.lineTo(cx - bodyW * 1.25, cy - bodyH * 0.95 - rotor);
    ctx.moveTo(cx + bodyW * 0.8, cy - bodyH * 0.25);
    ctx.lineTo(cx + bodyW * 1.25, cy - bodyH * 0.95 + rotor);
    ctx.stroke();
    // Rotor heads spin independently; this remains a cheap canvas animation.
    for (const side of [-1, 1]) {
      const rotorX = cx + side * bodyW * 1.25;
      const rotorY = cy - bodyH * .95 + side * rotor;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.arc(rotorX,rotorY,droneSize.rotorRadius,0,Math.PI*2); ctx.fill();
      ctx.save(); ctx.translate(rotorX,rotorY); ctx.rotate(animationTime*rotorSpeed+phase);
      ctx.strokeStyle = droneColor; ctx.lineWidth = Math.max(1,tile*.025);
      const bladeSpan = droneSize.rotorRadius * 1.7;
      ctx.beginPath(); ctx.moveTo(-bladeSpan,0); ctx.lineTo(bladeSpan,0); ctx.moveTo(0,-bladeSpan); ctx.lineTo(0,bladeSpan); ctx.stroke();
      ctx.globalAlpha = 0.18 + hoverPulse * 0.16;
      ctx.beginPath(); ctx.ellipse(0,0,droneSize.rotorRadius*2.3,droneSize.rotorRadius*0.8,animationTime*8+phase,0,Math.PI*2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = visual.shell;
    ctx.strokeStyle = droneColor;
    ctx.lineWidth = Math.max(1.2, tile * 0.04);
    ctx.beginPath();
    ctx.roundRect(cx - bodyW, cy - bodyH, bodyW * 2, bodyH * 1.8, bodyH * 0.55);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.ellipse(cx + bodyW * 0.24, cy + bodyH * 0.25, bodyW * 0.3, bodyH * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx + bodyW * 0.32, cy + bodyH * 0.25, Math.max(1, tile * 0.025), 0, Math.PI * 2);
    ctx.fill();
    // The top shell carries a simple task mark so drone roles remain readable
    // even when the cargo/tool is hidden by the camera angle.
    ctx.save();
    ctx.strokeStyle = droneColor;
    ctx.fillStyle = droneColor;
    ctx.lineWidth = Math.max(1, tile * 0.022);
    if (visual.task === "repair") {
      ctx.beginPath();
      ctx.moveTo(cx - bodyW * 0.35, cy - bodyH * 0.05);
      ctx.lineTo(cx + bodyW * 0.18, cy + bodyH * 0.42);
      ctx.arc(cx + bodyW * 0.27, cy + bodyH * 0.48, bodyW * 0.16, Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();
    } else if (visual.task === "supply") {
      ctx.fillRect(cx - bodyW * 0.08, cy - bodyH * 0.55, bodyW * 0.16, bodyH * 0.75);
      ctx.fillRect(cx - bodyW * 0.32, cy - bodyH * 0.22, bodyW * 0.64, bodyH * 0.16);
    } else {
      ctx.strokeRect(cx - bodyW * 0.28, cy - bodyH * 0.42, bodyW * 0.56, bodyH * 0.68);
      ctx.beginPath();
      ctx.moveTo(cx, cy - bodyH * 0.42);
      ctx.lineTo(cx, cy + bodyH * 0.26);
      ctx.stroke();
    }
    ctx.restore();
    // Role-specific moving hardware: repair arm, supply winch, or logistics beacon.
    if (taskMotion.task === "repair") {
      const armX = cx + bodyW * 0.78;
      const armY = cy + bodyH * 0.52;
      const reach = tile * taskMotion.toolReach;
      ctx.save();
      ctx.translate(armX, armY);
      ctx.rotate(taskMotion.toolAngle);
      ctx.strokeStyle = "#cffafe";
      ctx.lineWidth = Math.max(1.5, tile * 0.035);
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(reach, reach * 0.42); ctx.stroke();
      ctx.strokeStyle = droneColor;
      ctx.beginPath(); ctx.moveTo(reach, reach * 0.42); ctx.lineTo(reach * 1.24, reach * 0.18); ctx.lineTo(reach * 1.42, reach * 0.5); ctx.stroke();
      ctx.globalAlpha = 0.35 + taskMotion.pulse * 0.55;
      ctx.fillStyle = "#a5f3fc";
      ctx.beginPath(); ctx.arc(reach * 1.42, reach * 0.5, Math.max(1.5, tile * 0.035), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (taskMotion.task === "logistics") {
      const beaconY = cy - bodyH * 1.22;
      ctx.save();
      ctx.globalAlpha = 0.35 + taskMotion.beacon * 0.65;
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath(); ctx.arc(cx, beaconY, Math.max(2, tile * 0.045), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fde68a"; ctx.lineWidth = Math.max(1, tile * 0.018);
      ctx.beginPath(); ctx.arc(cx, beaconY, tile * (0.07 + taskMotion.beacon * 0.035), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (visual.cargo) {
      const cargoY = cy + bodyH * 0.78 + cargoSwing;
      ctx.strokeStyle = "#dbeafe"; ctx.lineWidth = Math.max(1,tile*.025);
      ctx.beginPath(); ctx.moveTo(cx,cy+bodyH*.68); ctx.lineTo(cx,cargoY); ctx.stroke();
      ctx.fillStyle = cargo.color; ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = Math.max(1,tile*.025);
      ctx.beginPath(); ctx.roundRect(cx-bodyW*.48,cargoY,bodyW*.96,bodyH*.48,tile*.025); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(cx-bodyW*.34,cargoY+bodyH*.08,bodyW*.68,Math.max(1,bodyH*.07));
      ctx.strokeStyle = "#78350f"; ctx.beginPath(); ctx.moveTo(cx,cargoY+bodyH*.08); ctx.lineTo(cx,cargoY+bodyH*.4); ctx.stroke();
      ctx.fillStyle = "#fff7ed"; ctx.font = `800 ${Math.max(6, Math.floor(tile * 0.085))}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(cargo.itemId || "").slice(0, 5).toUpperCase(), cx, cargoY + bodyH * 0.24);
    } else {
      const toolY = cy + bodyH * 1.18;
      ctx.strokeStyle = "#f0f9ff"; ctx.lineWidth = Math.max(1,tile*.025);
      ctx.beginPath(); ctx.moveTo(cx,cy+bodyH*.78); ctx.lineTo(cx,toolY); ctx.stroke();
      ctx.fillStyle = "#67e8f9"; ctx.beginPath(); ctx.arc(cx,toolY,tile*(.04+hoverPulse*.018),0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#cffafe"; ctx.globalAlpha = hoverPulse; ctx.beginPath();
      for (let spark=0;spark<3;spark++){ const a=animationTime*9+phase+spark*Math.PI*2/3; const sx=cx+Math.cos(a)*tile*.11; const sy=toolY+Math.sin(a)*tile*.08; ctx.moveTo(sx-tile*.025,sy); ctx.lineTo(sx+tile*.025,sy); ctx.moveTo(sx,sy-tile*.025); ctx.lineTo(sx,sy+tile*.025); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = droneColor;
    ctx.lineWidth = Math.max(1, tile * 0.025);
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.45, cy - bodyH * 1.12 - rotor);
    ctx.lineTo(cx - bodyW * 1.55, cy - bodyH * 1.12 - rotor);
    ctx.moveTo(cx + bodyW * 0.45, cy - bodyH * 1.12 + rotor);
    ctx.lineTo(cx + bodyW * 1.55, cy - bodyH * 1.12 + rotor);
    ctx.stroke();
    const label = String(name || "Servisný dron");
    const fontSize = Math.max(8, Math.floor(tile * 0.17));
    const statusFont = Math.max(7, Math.floor(tile * 0.115));
    ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
    const textW = ctx.measureText(label).width + 10;
    ctx.font = `800 ${statusFont}px system-ui, sans-serif`;
    const statusWidth = statusLabel ? ctx.measureText(statusLabel).width + 8 : 0;
    const boxH = fontSize + 6;
    const totalBoxH = statusLabel ? boxH + statusFont + 6 : boxH;
    const maxW = Math.max(textW, statusWidth);
    const safe = pickHudSafeLabelBox(cx - maxW / 2, cy - tile * 0.62 - totalBoxH, groundY + tile * 0.18, maxW, totalBoxH, flight?.hudLayout || null);
    if (!safe.hidden) {
      const tagY = safe.y;
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
      ctx.fillStyle = "rgba(5, 20, 32, 0.92)";
      ctx.fillRect(cx - textW / 2, tagY, textW, boxH);
      ctx.strokeStyle = droneColor;
      ctx.strokeRect(cx - textW / 2, tagY, textW, boxH);
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx, tagY + boxH / 2);
      if (statusLabel) {
        ctx.font = `800 ${statusFont}px system-ui, sans-serif`;
        ctx.fillStyle = "rgba(5, 20, 32, 0.84)";
        ctx.fillRect(cx - statusWidth / 2, tagY + boxH + 2, statusWidth, statusFont + 4);
        ctx.fillStyle = droneColor;
        ctx.fillText(statusLabel, cx, tagY + boxH + statusFont / 2 + 3);
      }
      ctx.textBaseline = "alphabetic";
    }
    ctx.restore();
  
}
