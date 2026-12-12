import { getCharacterVisualUnit, getRobotWorkAnimationProfile, pickHudSafeLabelBox } from "./visual-profiles.js";
import { drawSvgCharacter, drawPlayerCharacter } from "./character-sprite-renderer.js";
import { getSmoothedAvatarDirection, getAvatarFacingPose, getAvatarWalkMotion } from "./character-profiles.js";

function drawRobotEquipmentModule(ctx, unit, tile, profile) {
  if (!profile) return;
  const size = unit * 0.58;
  const x = -unit * 0.72;
  const y = -unit * 0.22;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = profile.panel || "#1e293b";
  ctx.strokeStyle = profile.accent || "#cbd5e1";
  ctx.lineWidth = Math.max(1, tile * 0.018);
  ctx.beginPath();
  ctx.roundRect(-size * 0.5, -size * 0.5, size, size, size * 0.16);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = profile.accent || "#cbd5e1";
  ctx.fillStyle = profile.accent || "#cbd5e1";
  ctx.lineWidth = Math.max(1, tile * 0.022);
  const s = size;
  switch (profile.tool) {
    case "drill":
      ctx.beginPath(); ctx.moveTo(0, -s * 0.28); ctx.lineTo(0, s * 0.18);
      ctx.moveTo(-s * 0.12, s * 0.04); ctx.lineTo(0, s * 0.28); ctx.lineTo(s * 0.12, s * 0.04); ctx.stroke();
      break;
    case "wrench":
      ctx.beginPath(); ctx.moveTo(-s * 0.18, s * 0.2); ctx.lineTo(s * 0.12, -s * 0.1);
      ctx.arc(s * 0.18, -s * 0.18, s * 0.12, Math.PI * 0.1, Math.PI * 1.2); ctx.stroke();
      break;
    case "welder":
      ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.12); ctx.lineTo(s * 0.12, -s * 0.08);
      ctx.moveTo(s * 0.16, -s * 0.2); ctx.lineTo(s * 0.16, -s * 0.04);
      ctx.moveTo(s * 0.08, -s * 0.12); ctx.lineTo(s * 0.24, -s * 0.12); ctx.stroke();
      break;
    case "scanner":
      ctx.beginPath(); ctx.arc(-s * 0.08, s * 0.08, s * 0.1, -1.2, 1.2);
      ctx.arc(-s * 0.08, s * 0.08, s * 0.22, -1.05, 1.05); ctx.stroke();
      break;
    case "survey_scanner":
      ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.18); ctx.lineTo(s * 0.12, -s * 0.12);
      ctx.arc(s * 0.08, -s * 0.1, s * 0.24, -1.25, 0.2); ctx.stroke();
      break;
    case "medical":
      ctx.fillRect(-s * 0.07, -s * 0.25, s * 0.14, s * 0.5);
      ctx.fillRect(-s * 0.25, -s * 0.07, s * 0.5, s * 0.14);
      break;
    case "cargo":
      ctx.strokeRect(-s * 0.22, -s * 0.18, s * 0.44, s * 0.36);
      ctx.beginPath(); ctx.moveTo(0, -s * 0.18); ctx.lineTo(0, s * 0.18); ctx.stroke();
      break;
    case "signal":
      ctx.beginPath(); ctx.arc(-s * 0.16, s * 0.16, s * 0.2, -1.35, -0.15);
      ctx.arc(-s * 0.16, s * 0.16, s * 0.34, -1.35, -0.15); ctx.stroke();
      break;
    default:
      ctx.beginPath(); ctx.moveTo(-s * 0.2, 0); ctx.lineTo(s * 0.2, 0);
      ctx.moveTo(0, -s * 0.2); ctx.lineTo(0, s * 0.2); ctx.stroke();
  }
  ctx.restore();
}

export function drawHumanColonist(ctx, x, y, tile, time, options = {}) {
  const { fillColor = "#477b91", strokeColor = "#dbeafe", dirX = 1, dirY = 0, animState = "idle", label = "", statusLabel = "", workProfile = null, mineProgress = 0, hudLayout = null } = options;
  const unit = getCharacterVisualUnit(tile, false);
  const facing = getAvatarFacingPose(dirX, dirY);
  const walking = animState === "walk" || animState === "run";
  const working = animState === "mine" || animState === "work";
  const gait = walking ? Math.sin(time * 10) : 0;
  const cx = x * tile, cy = y * tile - (walking ? Math.abs(gait) * unit * .025 : 0);
  const stride = gait * unit * .22, skin = options.skinColor || "#d9a27d", hair = options.hairColor || "#49352d";
  const accent = workProfile?.color || options.accentColor || "#67e8f9";
  ctx.save(); ctx.fillStyle = "rgba(0,0,0,.32)"; ctx.beginPath(); ctx.ellipse(cx,y*tile+unit*1.08,unit*.72,unit*.23,0,0,Math.PI*2); ctx.fill();
  ctx.save(); ctx.translate(cx,cy); if(facing.mirrorX)ctx.scale(-1,1); ctx.lineCap="round";ctx.lineJoin="round";
  ctx.strokeStyle="#263746";ctx.lineWidth=unit*.22;ctx.beginPath();ctx.moveTo(-unit*.17,unit*.38);ctx.lineTo(-unit*.2+stride,unit*.92);ctx.moveTo(unit*.17,unit*.38);ctx.lineTo(unit*.2-stride,unit*.92);ctx.stroke();
  ctx.strokeStyle="#c5d0d5";ctx.lineWidth=unit*.12;ctx.beginPath();ctx.moveTo(-unit*.2+stride,unit*.92);ctx.lineTo(-unit*.39+stride,unit*.98);ctx.moveTo(unit*.2-stride,unit*.92);ctx.lineTo(unit*.01-stride,unit*.98);ctx.stroke();
  ctx.fillStyle=fillColor;ctx.strokeStyle=strokeColor;ctx.lineWidth=Math.max(1.2,tile*.035);ctx.beginPath();ctx.roundRect(-unit*.43,-unit*.42,unit*.86,unit*.91,unit*.19);ctx.fill();ctx.stroke();
  ctx.fillStyle="#d7e3e7";ctx.beginPath();ctx.moveTo(-unit*.14,-unit*.39);ctx.lineTo(0,-unit*.19);ctx.lineTo(unit*.14,-unit*.39);ctx.closePath();ctx.fill();
  ctx.fillStyle="#1e3442";ctx.fillRect(-unit*.31,-unit*.12,unit*.62,unit*.18);ctx.fillStyle=accent;ctx.fillRect(-unit*.23,-unit*.065,unit*.46,unit*.045);
  const lift=working?unit*(.22+.06*Math.sin(time*13)):0,leftX=-unit*.55-stride*.45,rightX=unit*.55+stride*.45,leftY=unit*.12+stride*.25,rightY=unit*.1-stride*.25-lift;
  ctx.strokeStyle=fillColor;ctx.lineWidth=unit*.2;ctx.beginPath();ctx.moveTo(-unit*.34,-unit*.24);ctx.lineTo(leftX,leftY);ctx.moveTo(unit*.34,-unit*.24);ctx.lineTo(rightX,rightY);ctx.stroke();
  ctx.fillStyle=skin;ctx.beginPath();ctx.arc(leftX,leftY,unit*.105,0,Math.PI*2);ctx.arc(rightX,rightY,unit*.105,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=skin;ctx.strokeStyle="#5b463b";ctx.lineWidth=Math.max(1,tile*.022);ctx.beginPath();ctx.arc(0,-unit*.62,unit*.29,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle=hair;ctx.beginPath();ctx.arc(0,-unit*.72,unit*.29,Math.PI,Math.PI*2);ctx.fill();
  ctx.fillStyle="#d6e0e5";ctx.strokeStyle="#738792";ctx.beginPath();ctx.arc(0,-unit*.7,unit*.34,Math.PI,Math.PI*2);ctx.lineTo(unit*.34,-unit*.62);ctx.lineTo(-unit*.34,-unit*.62);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle="#263746";ctx.fillRect(-unit*.12,-unit*.59,unit*.045,unit*.035);ctx.fillRect(unit*.075,-unit*.59,unit*.045,unit*.035);
  ctx.strokeStyle="#7b5140";ctx.lineWidth=Math.max(1,tile*.018);ctx.beginPath();ctx.moveTo(-unit*.055,-unit*.48);ctx.quadraticCurveTo(0,-unit*.44,unit*.055,-unit*.48);ctx.stroke();
  if(working){
    const tool = workProfile?.tool || "utility";
    const toolX = rightX + unit * .12;
    const toolY = rightY - unit * .06;
    const swing = Math.sin(time * (tool === "drill" ? 19 : 12)) * .055;
    ctx.save(); ctx.translate(toolX, toolY);
    ctx.rotate(tool === "welder" ? swing * 1.8 : tool === "wrench" ? swing : 0);
    ctx.strokeStyle = accent; ctx.fillStyle = workProfile?.panel || "#17384a";
    ctx.lineWidth = Math.max(1.5, tile * .035); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * .3, -unit * .08); ctx.stroke();
    if (tool === "drill") {
      const spin = time * 18;
      ctx.save(); ctx.translate(unit * .34, -unit * .08); ctx.rotate(spin);
      ctx.beginPath(); ctx.moveTo(-unit*.09,-unit*.09); ctx.lineTo(unit*.11,0); ctx.lineTo(-unit*.09,unit*.09); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (tool === "wrench") {
      ctx.beginPath(); ctx.arc(unit*.34,-unit*.08,unit*.12,-Math.PI*.78,Math.PI*.78); ctx.stroke();
    } else if (tool === "welder") {
      ctx.beginPath(); ctx.moveTo(unit*.29,-unit*.17); ctx.lineTo(unit*.39,0); ctx.lineTo(unit*.29,unit*.04); ctx.stroke();
    } else if (tool === "scanner" || tool === "survey_scanner") {
      const scan = .35 + .65 * (0.5 + 0.5 * Math.sin(time * 4));
      ctx.globalAlpha = scan; ctx.beginPath(); ctx.arc(unit*.3,-unit*.08,unit*(tool === "survey_scanner" ? .27 : .17),-.9,.9); ctx.stroke();
      if (tool === "survey_scanner") { ctx.beginPath(); ctx.arc(unit*.3,-unit*.08,unit*.36,-.7,.7); ctx.stroke(); }
    } else if (tool === "medical") {
      ctx.fillRect(unit*.25,-unit*.17,unit*.2,unit*.2);
      ctx.strokeStyle="#fff1f2"; ctx.lineWidth=Math.max(1.5,tile*.04);
      ctx.beginPath();ctx.moveTo(unit*.35,-unit*.14);ctx.lineTo(unit*.35,unit*.0);ctx.moveTo(unit*.28,-unit*.07);ctx.lineTo(unit*.42,-unit*.07);ctx.stroke();
    } else if (tool === "cargo") {
      ctx.strokeRect(unit*.24,-unit*.18,unit*.22,unit*.18);
      ctx.beginPath();ctx.moveTo(unit*.35,-unit*.18);ctx.lineTo(unit*.35,0);ctx.stroke();
    } else {
      ctx.beginPath();ctx.arc(unit*.34,-unit*.08,unit*.1,0,Math.PI*2);ctx.stroke();
    }
    if (tool === "welder" || tool === "drill") {
      ctx.globalAlpha=.45+.55*Math.sin(time*17)**2; ctx.fillStyle="#fff1a8";
      ctx.beginPath();ctx.arc(unit*.43,-unit*.08,unit*.065,0,Math.PI*2);ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha=1;
  }
  if(mineProgress>0){ctx.strokeStyle="#fde047";ctx.lineWidth=Math.max(2,tile*.06);ctx.beginPath();ctx.arc(0,-unit*.08,unit*1.12,-Math.PI/2,-Math.PI/2+Math.PI*2*mineProgress);ctx.stroke();}
  ctx.restore();
  if(label||statusLabel){const font=Math.max(8,Math.floor(tile*.18));ctx.save();ctx.font="700 "+font+"px system-ui,sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";const width=Math.max(ctx.measureText(label).width+10,statusLabel?ctx.measureText(statusLabel).width+10:0);const h=font+6;const safe=pickHudSafeLabelBox(cx-width/2,cy-unit*1.2-h,y*tile+unit*1.25,width,h,hudLayout);if(!safe.hidden){ctx.fillStyle="rgba(5,18,28,.9)";ctx.fillRect(cx-width/2,safe.y,width,h);ctx.strokeStyle=accent;ctx.strokeRect(cx-width/2,safe.y,width,h);ctx.fillStyle="#f8fafc";ctx.fillText(label,cx,safe.y+h/2);if(statusLabel){ctx.font="800 "+Math.max(7,font-1)+"px system-ui,sans-serif";ctx.fillStyle=accent;ctx.fillText(statusLabel,cx,safe.y+h+font*.55);}}ctx.restore();}
  ctx.restore(); return true;
}
export function drawEngineerAvatarSprite(ctx, x, y, tile, nowSec, opts = {}) {
    const {
      fillColor,
      strokeColor,
      dirX = 1,
      dirY = 0,
      facingKey = null,
      animState = "idle",
      mineProgress = 0,
      label = "",
      statusLabel = "",
      isBot = false,
      robotProfile = null,
      workProfile = null,
      profession = "engineer",
      cargo = null,
      remote = false,
      hudLayout = null
    } = opts;
    if (!isBot) {
      const playerOptions = {
        facingKey, dirX, dirY, animState, workProfile, mineProgress, label, hudLayout,
        forceWalk: opts.forceWalk === true
      };
      // If the astronaut atlas is still loading or failed, keep the player visible
      // with the existing vector character renderer instead of returning a blank frame.
      if (drawPlayerCharacter(ctx, x, y, tile, nowSec, playerOptions)) return;
      if (drawSvgCharacter(ctx, x, y, tile, nowSec, {
        fillColor, label, dirX, dirY, facingKey, animState, isBot, profession, robotProfile, workProfile, cargo, remote, hudLayout
      })) return;
    }
    // Human NPCs must bypass the legacy robot atlas; the player keeps its dedicated astronaut atlas.
    if (isBot) {
      drawHumanColonist(ctx, x, y, tile, nowSec, {
        ...opts, fillColor, strokeColor, dirX, dirY, animState, label, statusLabel,
        workProfile, mineProgress, hudLayout
      });
      return;
    }
    if (drawSvgCharacter(ctx, x, y, tile, nowSec, {
      fillColor, label, dirX, dirY, facingKey, animState, isBot, profession, robotProfile, workProfile, cargo, remote, hudLayout
    })) return;
    const phase = nowSec * 14;
    const isWalking = animState === "walk";
    const isWorking = animState === "mine" || animState === "work";
    const workPulse = isWorking ? Math.sin(nowSec * 18) : 0;
    const cx = x * tile;
    const unit = getCharacterVisualUnit(tile, isBot);
    const smoothedDirection = getSmoothedAvatarDirection(facingKey, dirX, dirY, nowSec);
    const facing = getAvatarFacingPose(smoothedDirection.x, smoothedDirection.y);
    const walkMotion = getAvatarWalkMotion(phase, facing, unit, isBot);
    const walkBob = isWalking ? Math.sin(phase * 2) * unit * 0.045 : 0;
    const cy = y * tile + walkBob;
    const faceX = facing.faceX * unit;
    const faceY = facing.faceY * unit;

    // Tieň zostáva ukotvený na teréne, zatiaľ čo končatiny sa animujú nad ním.
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(cx, y * tile + unit * 1.12, unit * 0.95, unit * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    if (facing.mirrorX) ctx.scale(-1, 1);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Batoh a nohy sú vykreslené za trupom.
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1, tile * 0.035);
    ctx.beginPath();
    ctx.roundRect(-unit * 0.72, -unit * 0.28, unit * 0.42, unit * 0.9, unit * 0.12);
    ctx.fill();
    ctx.stroke();
    if (isBot) drawRobotEquipmentModule(ctx, unit, tile, robotProfile);

    const strideX = isWalking ? walkMotion.strideX : 0;
    const strideY = isWalking ? walkMotion.strideY : 0;
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = unit * 0.29;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.2, unit * 0.43);
    ctx.lineTo(-unit * 0.22 + strideX, unit * 1.02 + strideY);
    ctx.moveTo(unit * 0.2, unit * 0.43);
    ctx.lineTo(unit * 0.22 - strideX, unit * 1.02 - strideY);
    ctx.stroke();
    if (isBot) {
      // Kĺbové kryty a členkové servá robia robotické nohy čitateľné aj pri malom zoome.
      ctx.fillStyle = "#94a3b8"; ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = Math.max(1, tile * 0.018);
      ctx.beginPath();
      ctx.arc(-unit * 0.22 + strideX, unit * 0.73 + strideY * 0.55, unit * 0.105, 0, Math.PI * 2);
      ctx.arc(unit * 0.22 - strideX, unit * 0.73 - strideY * 0.55, unit * 0.105, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = unit * 0.11;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.22 + strideX, unit * 1.02 + strideY);
    ctx.lineTo(-unit * 0.42 + strideX, unit * 1.04 + strideY);
    ctx.moveTo(unit * 0.22 - strideX, unit * 1.02 - strideY);
    ctx.lineTo(unit * 0.02 - strideX, unit * 1.04 - strideY);
    ctx.stroke();
    if (isBot) {
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = Math.max(1, tile * 0.022);
      for (const kneeX of [-unit * 0.22 + strideX * 0.5, unit * 0.22 - strideX * 0.5]) {
        ctx.beginPath(); ctx.arc(kneeX, unit * 0.72, unit * 0.105, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(-unit * 0.49 + strideX, unit * 0.98 + strideY, unit * 0.24, unit * 0.13);
      ctx.fillRect(unit * 0.02 - strideX, unit * 0.98 - strideY, unit * 0.24, unit * 0.13);
    }

    // Hrudný pancier a farebný identifikačný panel.
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.2, tile * 0.045);
    ctx.beginPath();
    ctx.roundRect(-unit * 0.48, -unit * 0.48, unit * 0.96, unit * 1.02, unit * 0.2);
    ctx.fill();
    ctx.stroke();
    if (isBot && robotProfile) {
      // Robotický pracovník má vrstvený hrudný pancier a čitateľný profesijný panel.
      ctx.fillStyle = robotProfile.panel;
      ctx.strokeStyle = robotProfile.accent;
      ctx.lineWidth = Math.max(1, tile * 0.026);
      ctx.beginPath();
      ctx.roundRect(-unit * 0.34, -unit * 0.25, unit * 0.68, unit * 0.48, unit * 0.08);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = robotProfile.accent;
      ctx.fillRect(-unit * 0.23, -unit * 0.16, unit * 0.46, unit * 0.055);
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(nowSec * 4 + x * 0.7 + y * 0.4);
      ctx.fillRect(-unit * 0.2, unit * 0.08, unit * 0.4, unit * 0.045);
      ctx.globalAlpha = 1;
    }
    if (facing.backFacing) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-unit * 0.25, -unit * 0.2, unit * 0.5, unit * 0.42);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = Math.max(1, tile * 0.025);
      ctx.beginPath();
      ctx.moveTo(-unit * 0.16, -unit * 0.12);
      ctx.lineTo(unit * 0.16, -unit * 0.12);
      ctx.moveTo(-unit * 0.16, unit * 0.02);
      ctx.lineTo(unit * 0.16, unit * 0.02);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(-unit * 0.23, -unit * 0.12, unit * 0.46, unit * 0.28);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(-unit * 0.1, unit * 0.28, unit * 0.2, unit * 0.07);
    }

    // Ramená: pri práci sa predná ruka zdvihne ako pri obsluhe nástroja.
    const armSwingX = isWalking ? walkMotion.armSwingX : 0;
    const armSwingY = isWalking ? walkMotion.armSwingY : 0;
    const botArmSwingX = isWalking ? walkMotion.botArmSwingX : 0;
    const botArmSwingY = isWalking ? walkMotion.botArmSwingY : 0;
    const toolLift = isWorking ? unit * (0.25 + workPulse * 0.13) : 0;
    const leftHandX = -unit * 0.62 - armSwingX - botArmSwingX;
    const leftHandY = unit * 0.22 + armSwingY - botArmSwingY;
    const rightHandX = unit * 0.62 + armSwingX + botArmSwingX;
    const rightHandY = unit * 0.18 - armSwingY + botArmSwingY - toolLift;
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = unit * 0.25;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.4, -unit * 0.28);
    ctx.lineTo(leftHandX, leftHandY);
    ctx.moveTo(unit * 0.4, -unit * 0.28);
    ctx.lineTo(rightHandX, rightHandY);
    ctx.stroke();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1, tile * 0.035);
    ctx.beginPath();
    ctx.arc(leftHandX, leftHandY, unit * 0.11, 0, Math.PI * 2);
    ctx.arc(rightHandX, rightHandY, unit * 0.11, 0, Math.PI * 2);
    ctx.stroke();

    // Helma s priezorom orientovaným podľa smeru pohybu.
    ctx.fillStyle = "#dbeafe";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.2, tile * 0.045);
    ctx.beginPath();
    ctx.arc(0, -unit * 0.62, unit * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha *= facing.visorAlpha;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(unit * 0.08 + faceX, -unit * 0.62 + faceY, unit * (facing.horizontalWeight > 0.72 ? 0.19 : 0.24), unit * 0.2, 0, -Math.PI * 0.85, Math.PI * 0.85);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = Math.max(1, tile * 0.025);
    ctx.beginPath();
    ctx.moveTo(unit * 0.02 + faceX * 0.45, -unit * 0.76 + faceY);
    ctx.lineTo(unit * 0.2 + faceX, -unit * 0.69 + faceY);
    ctx.stroke();
    ctx.restore();
    if (isBot) {
      ctx.strokeStyle="#cbd5e1";ctx.lineWidth=Math.max(1,tile*.028);
      ctx.beginPath();ctx.moveTo(-unit*.08,-unit*.92);ctx.lineTo(-unit*.16,-unit*1.18);ctx.stroke();
      ctx.fillStyle=fillColor;ctx.beginPath();ctx.arc(-unit*.16,-unit*1.2,unit*.09,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#38bdf8";ctx.beginPath();ctx.arc(-unit*.16,-unit*.62,unit*.055,0,Math.PI*2);ctx.arc(unit*.24,-unit*.62,unit*.055,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#0f172a";ctx.fillRect(-unit*.12,unit*.02,unit*.24,unit*.09);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = Math.max(1, tile * 0.02);
      ctx.beginPath(); ctx.moveTo(unit * 0.34, -unit * 0.72); ctx.lineTo(unit * 0.55, -unit * 0.98); ctx.stroke();
      ctx.fillStyle = robotProfile?.accent || fillColor;
      ctx.globalAlpha = 0.55 + 0.4 * Math.sin(nowSec * 5 + x);
      ctx.beginPath(); ctx.arc(unit * 0.57, -unit * 1.0, unit * 0.075, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      // Servopohon na ramenách a pulzujúci hrudný indikátor podľa pracovného cyklu.
      ctx.fillStyle="#94a3b8";ctx.strokeStyle="#e2e8f0";ctx.lineWidth=Math.max(1,tile*.018);
      ctx.beginPath();ctx.arc(leftHandX,leftHandY,unit*.14,0,Math.PI*2);ctx.arc(rightHandX,rightHandY,unit*.14,0,Math.PI*2);ctx.fill();ctx.stroke();
      const workToolMotion = isBot && isWorking
        ? getRobotWorkAnimationProfile(workProfile || robotProfile, nowSec)
        : null;
      if (workToolMotion?.active && robotProfile) {
        // Nástroj sa animuje iba počas skutočnej pracovnej činnosti.
        const activeTool = workToolMotion.tool;
        const toolX = rightHandX;
        const toolY = rightHandY;
        ctx.save();
        ctx.translate(toolX, toolY);
        ctx.rotate(workToolMotion.rotation);
        ctx.strokeStyle = workProfile?.color || robotProfile.accent;
        ctx.fillStyle = robotProfile.panel;
        ctx.lineWidth = Math.max(1, tile * 0.035);
        if (activeTool === "drill") {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * workToolMotion.reach, 0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(unit * (workToolMotion.reach - 0.12), -unit * 0.12); ctx.lineTo(unit * workToolMotion.reach, 0); ctx.lineTo(unit * (workToolMotion.reach - 0.12), unit * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (activeTool === "wrench") {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * workToolMotion.reach * 0.72, 0); ctx.stroke();
          ctx.beginPath(); ctx.arc(unit * workToolMotion.reach * 0.82, 0, unit * 0.13, -Math.PI * 0.78, Math.PI * 0.78); ctx.stroke();
        } else if (activeTool === "welder") {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * 0.3, unit * 0.08); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(unit * 0.34, -unit * 0.12); ctx.lineTo(unit * 0.34, unit * 0.12); ctx.moveTo(unit * 0.24, 0); ctx.lineTo(unit * 0.44, 0); ctx.stroke();
        } else if (activeTool === "scanner" || activeTool === "survey_scanner") {
          ctx.beginPath(); ctx.arc(unit * 0.18, 0, unit * (activeTool === "survey_scanner" ? 0.22 : 0.16), -1.1, 1.1); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * 0.32, 0); ctx.stroke();
          if (activeTool === "survey_scanner") {
            ctx.globalAlpha = 0.45;
            ctx.beginPath(); ctx.arc(unit * 0.18, 0, unit * 0.3, -0.75, 0.75); ctx.stroke();
            ctx.globalAlpha = 1;
          }
        } else if (activeTool === "medical") {
          ctx.fillRect(unit * 0.08, -unit * 0.14, unit * 0.28, unit * 0.28);
          ctx.strokeRect(unit * 0.08, -unit * 0.14, unit * 0.28, unit * 0.28);
          ctx.strokeStyle = "#fff1f2"; ctx.lineWidth = Math.max(1.5, tile * 0.045);
          ctx.beginPath(); ctx.moveTo(unit * 0.22, -unit * 0.08); ctx.lineTo(unit * 0.22, unit * 0.08); ctx.moveTo(unit * 0.14, 0); ctx.lineTo(unit * 0.3, 0); ctx.stroke();
        } else if (activeTool === "cargo") {
          ctx.fillRect(unit * 0.08, -unit * 0.1, unit * 0.28, unit * 0.2);
          ctx.strokeRect(unit * 0.08, -unit * 0.1, unit * 0.28, unit * 0.2);
          ctx.beginPath(); ctx.moveTo(unit * 0.22, -unit * 0.1); ctx.lineTo(unit * 0.22, unit * 0.1); ctx.stroke();
        } else if (activeTool === "signal") {
          ctx.beginPath(); ctx.arc(unit * 0.08, 0, unit * 0.12, -1.2, 1.2); ctx.stroke();
          ctx.beginPath(); ctx.arc(unit * 0.08, 0, unit * 0.24, -1.2, 1.2); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(unit * 0.32, -unit * 0.08); ctx.lineTo(unit * 0.32, unit * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        if (activeTool === "drill" || activeTool === "welder") {
          // Krátke iskry pri kontakte nástroja so strojom/ložiskom, bez samostatných particle objektov.
          const sparkPulse = 0.35 + workToolMotion.pulse * 0.65;
          const sparkX = unit * (activeTool === "drill" ? workToolMotion.reach : 0.42);
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = Math.max(1, tile * 0.018);
          ctx.globalAlpha = sparkPulse;
          for (let spark = 0; spark < 3; spark++) {
            const angle = nowSec * 13 + spark * (Math.PI * 2 / 3);
            const inner = unit * 0.035;
            const outer = unit * (0.12 + workToolMotion.pulse * 0.06);
            ctx.beginPath();
            ctx.moveTo(sparkX + Math.cos(angle) * inner, Math.sin(angle) * inner);
            ctx.lineTo(sparkX + Math.cos(angle) * outer, Math.sin(angle) * outer);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }
      const botPulse = 0.5 + 0.5 * Math.sin(nowSec * (animState === "mine" ? 16 : 5) + (facingKey ? 1 : 0));
      ctx.fillStyle = animState === "mine" ? "#fbbf24" : fillColor;
      ctx.globalAlpha = 0.55 + botPulse * 0.45;
      ctx.beginPath();ctx.arc(0,unit*.16,unit*(.075+botPulse*.025),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      ctx.strokeStyle="#64748b";ctx.lineWidth=Math.max(1,tile*.02);
      ctx.beginPath();ctx.moveTo(-unit*.34,-unit*.08);ctx.lineTo(-unit*.2,-unit*.08);ctx.moveTo(unit*.2,-unit*.08);ctx.lineTo(unit*.34,-unit*.08);ctx.stroke();

    }

    if (mineProgress > 0) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = Math.max(2, tile * 0.07);
      ctx.beginPath();
      ctx.arc(0, -unit * 0.08, unit * 1.22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * mineProgress);
      ctx.stroke();
    }
    ctx.restore();

    if (label) {
      const fontSize = Math.max(9, Math.floor(tile * 0.22));
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
      const textW = ctx.measureText(label).width + 10;
      const boxH = fontSize + 6;
      const tagX = cx - textW / 2;
      const defaultTagY = cy - unit * 1.15 - boxH - 5;
      const safe = pickHudSafeLabelBox(tagX, defaultTagY, y * tile + unit * 1.3, textW, boxH, hudLayout);
      if (!safe.hidden) {
        const tagY = safe.y;
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.fillRect(tagX, tagY, textW, boxH);
        ctx.strokeStyle = fillColor;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(tagX, tagY, textW, boxH);
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, cx, tagY + boxH / 2 + 0.5);
        if (statusLabel) {
          const statusFont = Math.max(8, Math.floor(tile * 0.16));
          ctx.font = `800 ${statusFont}px system-ui, sans-serif`;
          const statusW = ctx.measureText(statusLabel).width + 10;
          const statusH = statusFont + 5;
          const statusX = cx - statusW / 2;
          const statusY = tagY + boxH + 2;
          ctx.fillStyle = statusLabel === "PRACUJE" ? "rgba(20,83,45,.94)" : "rgba(30,41,59,.94)";
          ctx.fillRect(statusX, statusY, statusW, statusH);
          ctx.strokeStyle = statusLabel === "PRACUJE" ? "#4ade80" : "#64748b";
          ctx.strokeRect(statusX, statusY, statusW, statusH);
          ctx.fillStyle = "#f8fafc";
          ctx.font = `700 ${statusFont}px system-ui, sans-serif`;
          ctx.fillText(statusLabel, cx, statusY + statusH / 2 + 0.5);
        }
        ctx.textBaseline = "alphabetic";
      }
    }
  
}
