import { getColonistActivityProfile, getBotWorkVisualProfile, getRobotVisualProfile } from "./visual-profiles.js";
import { getColonistVisualRoute, sampleVisualRoute } from "./character-profiles.js";
import { drawEngineerAvatarSprite } from "./character-renderer.js";

// Keep names readable at normal zoom and hide secondary labels when the world is dense.
export function getActorLabelVisibility(tile) {
  const size = Number(tile);
  return {
    name: Number.isFinite(size) && size >= 22,
    status: Number.isFinite(size) && size >= 30
  };
}

export function drawColonists(ctx, state, tile, animationTime, minTx, maxTx, minTy, maxTy, depthFilter = null) {
  // Disposable screenshot-tour actors: only populated by the ?debug E2E seam.
  // They make workers visible in every QA camera frame without altering saves.
  const qaBots = Array.isArray(state._qaBotPositions) ? state._qaBotPositions : [];
  if (qaBots.length) {
    const colors = ["#86efac", "#fbbf24", "#67e8f9", "#c4b5fd", "#fb7185", "#fda4af"];
    const professions = ["botanist", "miner", "technician", "engineer", "logistician", "scout", "medic", "entertainer"];
    const labels = ["BOT", "BAN", "TECH", "INZ", "LOG", "PR", "MED", "AN"];
    for (let index = 0; index < qaBots.length; index++) {
      const bot = qaBots[index];
      if (bot.x < minTx - 1 || bot.x > maxTx + 1 || bot.y < minTy - 1 || bot.y > maxTy + 1 || (depthFilter && !depthFilter(bot.y, bot.x))) continue;
      const profession = professions[index % professions.length];
      const labelVisibility = getActorLabelVisibility(tile);
      drawEngineerAvatarSprite(ctx, bot.x, bot.y, tile, animationTime, {
        fillColor: colors[index % colors.length],
        strokeColor: "#0f172a",
        dirX: index % 2 ? -1 : 1,
        dirY: index % 3 ? 0.35 : -0.25,
        facingKey: bot,
        animState: index % 3 === 0 ? "work" : index % 3 === 1 ? "walk" : "idle",
        label: labelVisibility.name ? `QA-${index + 1} • ${labels[index % labels.length]}` : null,
        statusLabel: labelVisibility.status ? (index % 2 ? "PRESUN" : "PRACUJE") : null,
        robotProfile: getRobotVisualProfile(profession),
        profession,
        isBot: true,
        workProfile: index % 3 === 0 ? getBotWorkVisualProfile(profession, "assembler") : null
      });
    }
  }
  const colonists = state.colony?.colonists || [];
  const colonistLayoutSignature = [
    [state.hub,state.furnaceSite,state.expeditionPad,state.marketPost,state.launchPad].map((r) => r ? [r.x,r.y,r.w||1,r.h||1].join(":") : "-").join(","),
    (state.zones || []).map((z) => z.id + (z.unlocked ? "1" : "0")).join(","),
    (state.placedBuildings || []).map((b) => [b.id,b.x,b.y,b.w||1,b.h||1].join(":")).join("|")
  ].join("/");
  const professionColors = {
    botanist: "#86efac",
    miner: "#fbbf24",
    technician: "#67e8f9",
    engineer: "#c4b5fd",
    logistician: "#fbbf24",
    scout: "#fb7185",
    medic: "#fda4af",
    entertainer: "#c4b5fd"
  };
  const professionLabels = {
    botanist: "BOT",
    miner: "BAN",
    technician: "TECH",
    engineer: "INZ",
    logistician: "LOG",
    scout: "PR",
    medic: "MED",
    entertainer: "AN"
  };
  for (let index = 0; index < colonists.length; index++) {
    const colonist = colonists[index];
    const workplace = colonist.workBuildingId === "expedition_pad" ? state.expeditionPad : (state.placedBuildings || []).find((building) => building.id === colonist.workBuildingId);
    const home = state.hub || { x: 10, y: 8, w: 2, h: 2 };
    const homePoint = {
      x: home.x + home.w / 2 - 0.28 + (index % 2) * 0.56,
      y: home.y + home.h / 2 + 0.35 + (index % 3) * 0.12
    };
    const route = getColonistVisualRoute(state, colonist, home, workplace, colonistLayoutSignature);
    // Robotický pracovník používa trasu okolo prekážok, nie priamku cez stroje.
    const activity = getColonistActivityProfile(animationTime, index);
    const routeSample = sampleVisualRoute(route, activity.progress);
    const workerX = routeSample.x;
    const workerY = routeSample.y;
    if (workerX < minTx - 1 || workerX > maxTx + 1 || workerY < minTy - 1 || workerY > maxTy + 1 || (depthFilter && !depthFilter(workerY, workerX))) continue;
    const profession = colonist.profession || "botanist";
    const atWork = Boolean(workplace) && activity.atWork;
    const workAnimation = atWork ? "work" : workplace ? "walk" : "idle";
    const workProfile = atWork ? getBotWorkVisualProfile(profession, workplace.type) : null;
    const dx = routeSample.dx * activity.direction;
    const dy = routeSample.dy * activity.direction;
    const labelVisibility = getActorLabelVisibility(tile);
    drawEngineerAvatarSprite(ctx, workerX, workerY, tile, animationTime, {
      fillColor: professionColors[profession] || "#cbd5e1",
      strokeColor: "#0f172a",
      dirX: dx,
      dirY: dy,
      facingKey: colonist,
      animState: workAnimation,
      label: labelVisibility.name ? `${colonist.name || "Kolonista " + (index + 1)} • ${professionLabels[profession] || "KOL"}` : null,
      statusLabel: labelVisibility.status ? (workplace ? (atWork ? "PRACUJE" : "PRESUN") : "VOĽNÝ") : null,
      robotProfile: getRobotVisualProfile(profession),
      profession,
      isBot: true,
      workProfile
    });
  }
}

export function drawPlayerPath(ctx, state, tile) {
  if (Array.isArray(state.playerPath) && state.playerPath.length) {
    ctx.save();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.78)";
    ctx.fillStyle = "rgba(103, 232, 249, 0.88)";
    ctx.lineWidth = Math.max(2, tile * 0.045);
    ctx.setLineDash([tile * 0.16, tile * 0.12]);
    ctx.beginPath();
    ctx.moveTo(state.player.x * tile, state.player.y * tile);
    for (const point of state.playerPath) ctx.lineTo(point.x * tile, point.y * tile);
    ctx.stroke();
    ctx.setLineDash([]);
    const destination = state.playerPath[state.playerPath.length - 1];
    ctx.beginPath();
    ctx.arc(destination.x * tile, destination.y * tile, tile * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawPlayerAvatars(ctx, state, tile, animationTime, depthFilter = null) {
  const rp = state.remotePlayer;
  if (rp && rp.active && (!depthFilter || depthFilter(rp.y, rp.x))) {
    const labelVisibility = getActorLabelVisibility(tile);
    drawEngineerAvatarSprite(ctx, rp.x, rp.y, tile, animationTime, {
      fillColor: "#f472b6",
      strokeColor: "#ffffff",
      dirX: rp.dirX ?? 1,
      dirY: rp.dirY ?? 0,
      facingKey: rp,
      animState: rp.animState || "idle",
      mineProgress: rp.mineProgress || 0,
      label: labelVisibility.name ? "SPOLUHRÁČ" : null,
      remote: true
    });
  }

  const p = state.player;
  if (!depthFilter || depthFilter(p.y, p.x)) drawEngineerAvatarSprite(ctx, p.x, p.y, tile, animationTime, {
    fillColor: "#38bdf8",
    strokeColor: "#f8fafc",
    dirX: p.dirX ?? 1,
    dirY: p.dirY ?? 0,
    facingKey: p,
    animState: p.animState || "idle",
    mineProgress: p.mineProgress || 0
  });
}
