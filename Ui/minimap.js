import { MAP_SIZE } from "../Core/state.js";
import { isTileExplored, isTileUnlocked } from "../Core/simulation.js";
import { ITEMS } from "../Data/items.js";
import { PLANETS, getBiomeRegionAt } from "../Data/planets.js";

const MAP_COLORS = {
  rustlands: "#986b4a",
  copper_dunes: "#b9854d",
  silicon_highlands: "#4b91a2",
  carbon_basin: "#466e62",
  volcanic_rift: "#a84f43"
};

const BUILDING_COLORS = {
  miner: "#f6c65b", generator: "#70df9a", smelter: "#ff9866",
  refinery: "#ffbf69", nuclear_reactor: "#a5f3fc", assembler: "#c4a4ff",
  belt: "#f5d36a", splitter: "#72d8ed", merger: "#b9a0ff", storage: "#8fc7e8"
};

function mapGeometry(canvas, mapSize) {
  const width = canvas.width;
  const height = canvas.height;
  const pad = 13;
  const cell = Math.min((width - pad * 2) / mapSize, (height - pad * 2) / mapSize);
  return { x: (width - cell * mapSize) / 2, y: (height - cell * mapSize) / 2, cell, size: mapSize };
}

function tileCenter(geometry, x, y) {
  return {
    x: geometry.x + (x + 0.5) * geometry.cell,
    y: geometry.y + (y + 0.5) * geometry.cell
  };
}

function roundedMarker(ctx, x, y, color, radius = 3) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(4,12,22,.9)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawStructure(ctx, geometry, structure, color, size = 3.2) {
  if (!structure || !Number.isFinite(Number(structure.x)) || !Number.isFinite(Number(structure.y))) return;
  const p = tileCenter(geometry, Number(structure.x) + (Number(structure.w) || 1) / 2 - 0.5, Number(structure.y) + (Number(structure.h) || 1) / 2 - 0.5);
  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(3,10,18,.95)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(p.x - size, p.y - size, size * 2, size * 2, 1.5);
  ctx.fill();
  ctx.stroke();
}

export function isMinimapTileVisible(state, x, y) {
  return isTileUnlocked(state, x, y) && isTileExplored(state, x, y);
}

export function setupMinimap(getState) {
  const toggle = document.getElementById("btn-minimap");
  const panel = document.getElementById("minimap-panel");
  const canvas = document.getElementById("minimap-canvas");
  const close = document.getElementById("btn-minimap-close");
  const clear = document.getElementById("btn-minimap-clear");
  const status = document.getElementById("minimap-status");
  const ctx = canvas?.getContext("2d");
  if (!toggle || !panel || !canvas || !ctx) throw new Error("Minimapa nemá pripravený canvas alebo ovládacie prvky.");

  let open = false;
  let waypoint = null;
  let lastDrawAt = 0;
  let lastStatus = "";
  const setStatus = (message) => {
    if (status && message !== lastStatus) {
      status.textContent = message;
      lastStatus = message;
    }
  };

  const setOpen = (value) => {
    open = Boolean(value);
    panel.classList.toggle("hidden", !open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.classList.toggle("active", open);
    if (open) {
      lastDrawAt = 0;
      setStatus("MAPA KOLÓNIE • klikni na preskúmané miesto pre orientačný cieľ");
      update(true);
    }
  };
  toggle.addEventListener("click", () => setOpen(!open));
  close?.addEventListener("click", () => setOpen(false));
  clear?.addEventListener("click", () => {
    waypoint = null;
    setStatus("Orientačný cieľ bol odstránený.");
    update(true);
  });

  // The minimap is part of the default gameplay HUD; users can close it at any time.
  setOpen(true);

  function draw(state) {
    const mapSize = Math.max(1, Number(state?.mapSize) || MAP_SIZE);
    const g = mapGeometry(canvas, mapSize);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#10283a");
    gradient.addColorStop(1, "#07111d");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const zones = Array.isArray(state?.zones) ? state.zones : [];
    for (let y = 0; y < mapSize; y++) {
      for (let x = 0; x < mapSize; x++) {
        const px = g.x + x * g.cell;
        const py = g.y + y * g.cell;
        if (!isMinimapTileVisible(state, x, y)) {
          ctx.fillStyle = "#080f19";
          ctx.fillRect(px, py, g.cell + 0.35, g.cell + 0.35);
          continue;
        }
        const region = getBiomeRegionAt(state?.planetId, x, y);
        const zone = region && zones.find((candidate) => candidate.id === region.zoneId);
        const base = MAP_COLORS[region?.biome] || "#526778";
        ctx.fillStyle = base;
        ctx.globalAlpha = zone?.unlocked ? 0.92 : 0.48;
        ctx.fillRect(px + 0.15, py + 0.15, Math.max(0.5, g.cell - 0.3), Math.max(0.5, g.cell - 0.3));
        ctx.globalAlpha = 1;
      }
    }

    // Sector unlock beacons remain navigable without revealing the locked biome.
    for (const zone of zones) {
      if (zone.unlocked || zone.padX == null || zone.padY == null) continue;
      const p = tileCenter(g, zone.padX, zone.padY);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "rgba(45, 35, 12, .96)";
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = Math.max(1, g.cell * 0.16);
      const side = Math.max(2.2, g.cell * 0.48);
      ctx.fillRect(-side / 2, -side / 2, side, side);
      ctx.strokeRect(-side / 2, -side / 2, side, side);
      ctx.restore();
    }

    // Only show known deposits: a radar ping alone never leaks through the fog.
    for (const deposit of state?.deposits || []) {
      if (!isMinimapTileVisible(state, deposit.x, deposit.y)) continue;
      const p = tileCenter(g, deposit.x, deposit.y);
      roundedMarker(ctx, p.x, p.y, ITEMS[deposit.item]?.color || "#d1d5db", Math.max(1.1, g.cell * 0.18));
    }

    // Ruins become map markers only after their discovery and tile reveal.
    for (const ruin of state?.ruins || []) {
      if (!ruin.discovered || !isMinimapTileVisible(state, ruin.x, ruin.y)) continue;
      const p = tileCenter(g, ruin.x, ruin.y);
      roundedMarker(ctx, p.x, p.y, "#d8b4fe", Math.max(1.8, g.cell * 0.25));
    }

    for (const building of state?.placedBuildings || []) {
      if (!isMinimapTileVisible(state, Math.floor(building.x), Math.floor(building.y))) continue;
      drawStructure(ctx, g, building, BUILDING_COLORS[building.type] || "#d5e5f2", Math.max(1.6, g.cell * 0.3));
    }

    const staticStructures = [
      [state?.hub, "#f5d36a"],
      [state?.furnaceSite, "#ff9866"],
      [state?.marketPost, "#76e0bd"],
      [state?.expeditionPad, "#c4a4ff"],
      [state?.launchPad, "#8bd5ff"]
    ];
    for (const [structure, color] of staticStructures) {
      if (!structure || !isMinimapTileVisible(state, Math.floor(structure.x), Math.floor(structure.y))) continue;
      drawStructure(ctx, g, structure, color, Math.max(2.1, g.cell * 0.36));
    }

    if (waypoint && isMinimapTileVisible(state, waypoint.x, waypoint.y)) {
      const p = tileCenter(g, waypoint.x, waypoint.y);
      const player = state?.player || {};
      const origin = tileCenter(g, Number(player.x) || 0, Number(player.y) || 0);
      ctx.save();
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = Math.max(1.2, g.cell * 0.18);
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "#ffe08a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(3, g.cell * 0.75), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const player = state?.player;
    if (player && isMinimapTileVisible(state, Math.floor(player.x), Math.floor(player.y))) {
      const p = tileCenter(g, player.x, player.y);
      const angle = Math.atan2(Number(player.dirY) || 0, Number(player.dirX) || 1);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#09243a";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(g.cell * 0.85, 0);
      ctx.lineTo(-g.cell * 0.55, -g.cell * 0.48);
      ctx.lineTo(-g.cell * 0.55, g.cell * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const remote = state?.remotePlayer;
    if (remote?.active && isMinimapTileVisible(state, Math.floor(remote.x), Math.floor(remote.y))) {
      const p = tileCenter(g, remote.x, remote.y);
      roundedMarker(ctx, p.x, p.y, "#42e8ff", Math.max(2.2, g.cell * 0.48));
    }

    ctx.strokeStyle = "rgba(124,211,252,.6)";
    ctx.lineWidth = 1;
    ctx.strokeRect(g.x - 1, g.y - 1, g.cell * mapSize + 2, g.cell * mapSize + 2);
    return g;
  }

  function update(force = false) {
    if (!open) return;
    const now = performance.now();
    if (!force && now - lastDrawAt < 250) return;
    lastDrawAt = now;
    const state = getState?.();
    if (!state) return;
    const g = draw(state);
    if (waypoint && !isMinimapTileVisible(state, waypoint.x, waypoint.y)) waypoint = null;
    const player = state.player || {};
    const px = Math.floor(Number(player.x) || 0);
    const py = Math.floor(Number(player.y) || 0);
    const region = getBiomeRegionAt(state.planetId, px, py);
    const zone = region && (state.zones || []).find((candidate) => candidate.id === region.zoneId && candidate.unlocked);
    const locationLabel = `POZÍCIA ${px + 1}:${py + 1} • ${region && zone ? region.biome.replaceAll("_", " ").toUpperCase() : "NEZNÁMY SEKTOR"}`;
    setStatus(waypoint
      ? `CIEĽ ${waypoint.x + 1}:${waypoint.y + 1} • ${locationLabel}`
      : locationLabel);
    return g;
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!open) return;
    event.preventDefault();
    const state = getState?.();
    if (!state) return;
    const rect = canvas.getBoundingClientRect();
    const mapSize = Math.max(1, Number(state.mapSize) || MAP_SIZE);
    const g = mapGeometry(canvas, mapSize);
    const x = Math.floor(((event.clientX - rect.left) * canvas.width / rect.width - g.x) / g.cell);
    const y = Math.floor(((event.clientY - rect.top) * canvas.height / rect.height - g.y) / g.cell);
    if (x < 0 || y < 0 || x >= mapSize || y >= mapSize) return;
    if (!isMinimapTileVisible(state, x, y)) {
      setStatus("Táto oblasť ešte nie je preskúmaná.");
      return;
    }
    waypoint = { x, y };
    setStatus(`ORIENTAČNÝ CIEĽ NASTAVENÝ • ${x + 1}:${y + 1}`);
    update(true);
  });

  return {
    update,
    close: () => setOpen(false),
    isOpen: () => open,
    getWaypoint: () => waypoint ? { ...waypoint } : null
  };
}
