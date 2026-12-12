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

export function mapGeometry(canvas, mapSize, center = null, viewportTiles = mapSize) {
  const width = canvas.width;
  const height = canvas.height;
  const pad = 13;
  const visibleSize = Math.max(1, Math.min(mapSize, (Number(viewportTiles) || mapSize)));
  const maxStart = Math.max(0, mapSize - visibleSize);
  const startX = center ? Math.max(0, Math.min(maxStart, (Number(center.x) - visibleSize / 2))) : 0;
  const startY = center ? Math.max(0, Math.min(maxStart, (Number(center.y) - visibleSize / 2))) : 0;
  const cell = Math.min((width - pad * 2) / visibleSize, (height - pad * 2) / visibleSize);
  return { x: (width - cell * visibleSize) / 2, y: (height - cell * visibleSize) / 2, cell, size: mapSize, startX, startY, visibleSize };
}

function tileCenter(geometry, x, y) {
  return {
    x: geometry.x + (x - (geometry.startX || 0) + 0.5) * geometry.cell,
    y: geometry.y + (y - (geometry.startY || 0) + 0.5) * geometry.cell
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
  const panel = document.getElementById("minimap-panel");
  const canvas = document.getElementById("minimap-canvas");
  const close = document.getElementById("btn-minimap-close");
  const clear = document.getElementById("btn-minimap-clear");
  const status = document.getElementById("minimap-status");
  const ctx = canvas?.getContext("2d");
  if (!panel || !canvas || !ctx) throw new Error("Minimapa nemá pripravený canvas.");

  let open = false;
  let waypoint = null;
  let lastDrawAt = 0;
  let lastStatus = "";
  let mapZoom = 1;
  let mapCenter = null;
  const pointers = new Map();
  let gestureStart = null;
  let gestureMoved = false;
  let pinchDistance = 0;
  let pinchZoom = 1;
  const clampCenter = (state, zoom = mapZoom, center = mapCenter) => {
    const size = Math.max(1, Number(state?.mapSize) || MAP_SIZE);
    const visible = size / zoom;
    const c = center || { x: size / 2, y: size / 2 };
    return { x: Math.max(visible / 2, Math.min(size - visible / 2, Number(c.x) || size / 2)), y: Math.max(visible / 2, Math.min(size - visible / 2, Number(c.y) || size / 2)) };
  };
  const zoomMap = (value, anchor = null) => {
    if (!open) return;
    const state = getState?.();
    const size = Math.max(1, Number(state?.mapSize) || MAP_SIZE);
    const old = clampCenter(state);
    const next = Math.max(1, Math.min(5, Number(value) || 1));
    const visible = size / mapZoom;
    if (anchor) mapCenter = { x: old.x + (anchor.x / canvas.width - 0.5) * visible * (1 - next / mapZoom), y: old.y + (anchor.y / canvas.height - 0.5) * visible * (1 - next / mapZoom) };
    else mapCenter = old;
    mapZoom = next; mapCenter = clampCenter(state, mapZoom, mapCenter);
    update(true); setStatus("MAPA KOLÓNIE • ZOOM " + mapZoom.toFixed(1) + "× • potiahni na posun");
  };
  const setStatus = (message) => {
    if (status && message !== lastStatus) {
      status.textContent = message;
      lastStatus = message;
    }
  };

  const setOpen = (value) => {
    open = Boolean(value);
    panel.classList.toggle("hidden", false);
    panel.classList.toggle("expanded", open);
    panel.setAttribute("aria-modal", open ? "true" : "false");
    panel.setAttribute("aria-label", open ? "Veľká mapa kolónie" : "Náhľad okolia kolónie");
    canvas.setAttribute("aria-label", open ? "Veľká mapa kolónie" : "Zväčšený výrez okolia kolónie");
    document.body.classList.toggle("minimap-expanded", open);
    if (open) {
      mapZoom = 1; mapCenter = clampCenter(getState?.(), 1, null); lastDrawAt = 0;
      setStatus("MAPA KOLÓNIE • potiahni na posun, priblíž dvoma prstami");
    } else { pointers.clear(); gestureStart = null; }
    update(true);
  };
  clear?.addEventListener("click", (event) => {
    event.stopPropagation();
    waypoint = null;
    setStatus("Orientačný cieľ bol odstránený.");
    update(true);
  });
  close?.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(false);
  });

  // The compact map is always visible; tapping it opens the full colony map.
  setOpen(false);

  function draw(state) {
    const mapSize = Math.max(1, Number(state?.mapSize) || MAP_SIZE);
    const playerPosition = state?.player || { x: mapSize / 2, y: mapSize / 2 };
    const visibleTiles = open ? mapSize / mapZoom : Math.min(mapSize, 18);
    const center = open ? clampCenter(state) : playerPosition;
    if (open) mapCenter = center;
    const g = mapGeometry(canvas, mapSize, center, visibleTiles);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#10283a");
    gradient.addColorStop(1, "#07111d");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const zones = Array.isArray(state?.zones) ? state.zones : [];
    for (let y = Math.floor(g.startY); y < Math.ceil(g.startY + g.visibleSize); y++) {
      for (let x = Math.floor(g.startX); x < Math.ceil(g.startX + g.visibleSize); x++) {
        if (x < 0 || y < 0 || x >= mapSize || y >= mapSize) continue;
        const px = g.x + (x - g.startX) * g.cell;
        const py = g.y + (y - g.startY) * g.cell;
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
      if (zone.padX < g.startX || zone.padY < g.startY || zone.padX >= g.startX + g.visibleSize || zone.padY >= g.startY + g.visibleSize) continue;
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
      roundedMarker(ctx, p.x, p.y, ITEMS[deposit.item]?.color || "#d1d5db", Math.max(2.4, Math.min(5, g.cell * 0.34)));
    }

    // Ruins become map markers only after their discovery and tile reveal.
    for (const ruin of state?.ruins || []) {
      if (!ruin.discovered || !isMinimapTileVisible(state, ruin.x, ruin.y)) continue;
      const p = tileCenter(g, ruin.x, ruin.y);
      roundedMarker(ctx, p.x, p.y, "#d8b4fe", Math.max(3.2, Math.min(6, g.cell * 0.48)));
    }

    for (const building of state?.placedBuildings || []) {
      if (!isMinimapTileVisible(state, Math.floor(building.x), Math.floor(building.y))) continue;
      drawStructure(ctx, g, building, BUILDING_COLORS[building.type] || "#d5e5f2", Math.max(2.8, Math.min(6, g.cell * 0.46)));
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
      drawStructure(ctx, g, structure, color, Math.max(3.4, Math.min(7, g.cell * 0.54)));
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
      const arrow = Math.max(3.5, Math.min(10, g.cell * 0.72));
      ctx.moveTo(arrow, 0);
      ctx.lineTo(-arrow * 0.68, -arrow * 0.62);
      ctx.lineTo(-arrow * 0.68, arrow * 0.62);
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
    ctx.strokeRect(g.x - 1, g.y - 1, g.cell * g.visibleSize + 2, g.cell * g.visibleSize + 2);
    return g;
  }

  function update(force = false) {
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
    const zoomLabel = open ? ` • ZOOM ${mapZoom.toFixed(1)}×` : "";
    setStatus(waypoint
      ? `CIEĽ ${waypoint.x + 1}:${waypoint.y + 1} • ${locationLabel}${zoomLabel}`
      : `${locationLabel}${zoomLabel}`);
    return g;
  }

  const pointFor = (event) => { const r=canvas.getBoundingClientRect(); return {x:(event.clientX-r.left)*canvas.width/r.width,y:(event.clientY-r.top)*canvas.height/r.height}; };
  const distance = () => { const p=[...pointers.values()]; return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y); };
  const midpoint = () => { const p=[...pointers.values()]; return p.length<2?null:{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}; };
  canvas.addEventListener("pointerdown",(event)=>{ event.preventDefault(); const point=pointFor(event); if(!open){setOpen(true);return;} event.stopPropagation(); canvas.setPointerCapture?.(event.pointerId); pointers.set(event.pointerId,point); gestureMoved=false; if(pointers.size===1) gestureStart={point,center:{...clampCenter(getState?.())}}; else if(pointers.size===2){pinchDistance=distance();pinchZoom=mapZoom;} });
  canvas.addEventListener("pointermove",(event)=>{ if(!open||!pointers.has(event.pointerId))return; event.preventDefault(); pointers.set(event.pointerId,pointFor(event)); const state=getState?.(); if(!state)return; if(pointers.size>=2){const d=distance(),mid=midpoint();if(pinchDistance>0&&d>0){zoomMap(pinchZoom*d/pinchDistance,mid);if(Math.abs(mapZoom-pinchZoom)>.015)gestureMoved=true;pinchZoom=mapZoom;pinchDistance=d;}return;} if(!gestureStart?.point)return; const p=pointers.get(event.pointerId),dx=p.x-gestureStart.point.x,dy=p.y-gestureStart.point.y;if(Math.hypot(dx,dy)>5)gestureMoved=true;if(!gestureMoved)return;const visible=(Number(state.mapSize)||MAP_SIZE)/mapZoom,scale=visible/canvas.width;mapCenter=clampCenter(state,mapZoom,{x:gestureStart.center.x-dx*scale,y:gestureStart.center.y-dy*scale});update(true); });
  const finish=(event)=>{ if(!pointers.has(event.pointerId))return;const tap=!gestureMoved&&pointers.size===1,p=pointers.get(event.pointerId);pointers.delete(event.pointerId);if(tap&&open){const state=getState?.(),size=Math.max(1,Number(state?.mapSize)||MAP_SIZE);if(state){const g=mapGeometry(canvas,size,clampCenter(state),size/mapZoom),x=Math.floor(g.startX+(p.x-g.x)/g.cell),y=Math.floor(g.startY+(p.y-g.y)/g.cell);if(x>=0&&y>=0&&x<size&&y<size){if(!isMinimapTileVisible(state,x,y))setStatus("Táto oblasť ešte nie je preskúmaná.");else{waypoint={x,y};setStatus("ORIENTAČNÝ CIEĽ NASTAVENÝ • "+(x+1)+":"+(y+1));update(true);}}}}if(pointers.size===1){gestureStart={point:[...pointers.values()][0],center:{...clampCenter(getState?.())}};gestureMoved=true;}else if(!pointers.size){gestureStart=null;pinchDistance=0;gestureMoved=false;} };
  canvas.addEventListener("pointerup",finish);canvas.addEventListener("pointercancel",finish);canvas.addEventListener("lostpointercapture",finish);
  canvas.addEventListener("wheel",(event)=>{if(!open)return;event.preventDefault();zoomMap(mapZoom*(event.deltaY<0?1.18:1/1.18),pointFor(event));},{passive:false});
  canvas.addEventListener("dblclick",(event)=>{if(!open)return;event.preventDefault();zoomMap(mapZoom<1.5?2:1,pointFor(event));});

  return {
    update,
    close: () => setOpen(false),
    isOpen: () => open,
    getWaypoint: () => waypoint ? { ...waypoint } : null
  };
}
