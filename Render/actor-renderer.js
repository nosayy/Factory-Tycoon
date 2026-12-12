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

export function drawColonists(ctx, state, tile, animationTime, minTx, maxTx, minTy, maxTy, hudLayout = null) {
  const colonists = [...(state.colony?.colonists || []), ...(state.__qaVisualColonists || [])];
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
  const humanLooks = [
    { skinColor: "#d9a27d", hairColor: "#49352d" },
    { skinColor: "#8d5b43", hairColor: "#171717" },
    { skinColor: "#efc6a4", hairColor: "#b77942" },
    { skinColor: "#b97855", hairColor: "#29233b" },
    { skinColor: "#e0ad86", hairColor: "#6b4935" },
    { skinColor: "#a96f54", hairColor: "#3d3029" }
  ];
  for (let index = 0; index < colonists.length; index++) {
    const colonist = colonists[index];
    const workplace = colonist.workBuildingId === "expedition_pad" ? state.expeditionPad : (state.placedBuildings || []).find((building) => building.id === colonist.workBuildingId);
    const home = state.hub || { x: 10, y: 8, w: 2, h: 2 };
    const homePoint = {
      x: home.x + home.w / 2 - 0.28 + (index % 2) * 0.56,
      y: home.y + home.h / 2 + 0.35 + (index % 3) * 0.12
    };
    const route = getColonistVisualRoute(state, colonist, home, workplace, colonistLayoutSignature);
    // QA-only actors use explicit world positions and never enter saved game data.
    const activity = getColonistActivityProfile(animationTime, index);
    const routeSample = colonist.__qaPosition
      ? { ...colonist.__qaPosition, dx: 1, dy: 0 }
      : sampleVisualRoute(route, activity.progress);
    const workerX = routeSample.x;
    const workerY = routeSample.y;
    if (workerX < minTx - 1 || workerX > maxTx + 1 || workerY < minTy - 1 || workerY > maxTy + 1) continue;
    const profession = colonist.profession || "botanist";
    const atWork = Boolean(workplace) && activity.atWork;
    const workAnimation = atWork ? "work" : workplace ? "walk" : "idle";
    const workProfile = atWork ? getBotWorkVisualProfile(profession, workplace.type) : null;
    const dx = routeSample.dx * activity.direction;
    const dy = routeSample.dy * activity.direction;
    const labelVisibility = getActorLabelVisibility(tile);
    drawEngineerAvatarSprite(ctx, workerX, workerY, tile, animationTime, {
      fillColor: professionColors[profession] || "#cbd5e1",
      ...humanLooks[index % humanLooks.length],
      accentColor: professionColors[profession] || "#cbd5e1",
      strokeColor: "#0f172a",
      dirX: dx,
      dirY: dy,
      facingKey: colonist,
      animState: workAnimation,
      label: labelVisibility.name ? `${colonist.name || "Kolonista " + (index + 1)} • ${professionLabels[profession] || "KOL"}` : null,
      statusLabel: labelVisibility.status ? (workplace ? (atWork ? "PRACUJE" : "PRESUN") : "VOĽNÝ") : null,
      robotProfile: getRobotVisualProfile(profession),
      isBot: true,
      workProfile,
      hudLayout
    });
  }
}

export function drawPlayerPath(ctx, state, tile) {
  if (!state?.player) return;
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

export function drawPlayerAvatars(ctx, state, tile, animationTime, hudLayout = null) {
  const rp = state.remotePlayer;
  if (rp && rp.active) {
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
      hudLayout
    });
  }

  const p = state.player;
  if (!p) return;
  drawEngineerAvatarSprite(ctx, p.x, p.y, tile, animationTime, {
    fillColor: "#38bdf8",
    strokeColor: "#f8fafc",
    dirX: p.dirX ?? 1,
    dirY: p.dirY ?? 0,
    facingKey: p,
    animState: p.animState || "idle",
    mineProgress: p.mineProgress || 0
  });
}
