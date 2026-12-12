import { getBiomeRegionAt } from "../Data/planets.js";
import { getBiomeFieldEventVisualProfile } from "../Core/biome-events.js";
import { drawResourceAtlasSprite, drawBiomeDecorationAtlas } from "./atlas-renderer.js";
import {
  getBiomeSurfaceProfile,
  getBiomeVegetationProfile,
  getBiomeTransitionEdges,
  getBiomeSurfaceDetailProfile,
  shouldDrawBiomeSurfaceDetail,
  getBiomePropHighlight,
  getBiomeLandmarkProfile,
  getBiomeAtmosphereProfile
} from "./biome-profiles.js";

export function drawOreDeposit(ctx, itemId, cx, cy, radius, tile, time, alpha = 1) {
  if (drawResourceAtlasSprite(ctx, itemId, cx, cy, radius, alpha)) return;
  const palettes = {
    iron_ore: { base:"#513b35", dark:"#292b32", mid:"#9b6447", light:"#e7a36c", label:"Fe" },
    copper_ore: { base:"#31545a", dark:"#17424a", mid:"#c46d3b", light:"#ffc078", label:"Cu" },
    silicon_ore: { base:"#294a61", dark:"#163044", mid:"#53b9d5", light:"#c2f5ff", label:"Si" },
    coal: { base:"#343b45", dark:"#151b25", mid:"#687786", light:"#c4d0d9", label:"C" },
    titanium: { base:"#48515e", dark:"#222c3a", mid:"#9eafc5", light:"#f0f7ff", label:"Ti" },
    titanium_ore: { base:"#48515e", dark:"#222c3a", mid:"#9eafc5", light:"#f0f7ff", label:"Ti" },
    nickel_ore: { base:"#51483e", dark:"#282a31", mid:"#c0ad96", light:"#f3e5d0", label:"Ni" },
    malachite: { base:"#145344", dark:"#063b35", mid:"#34d399", light:"#bbf7d0", label:"Ma" },
    prism_shard: { base:"#164e63", dark:"#082f49", mid:"#67e8f9", light:"#ecfeff", label:"Pr" },
    sulfur_crystal: { base:"#66551b", dark:"#44320b", mid:"#eab308", light:"#fef9c3", label:"S" },
    geothermal_core: { base:"#6b263c", dark:"#3b1025", mid:"#fb7185", light:"#ffe4e6", label:"Geo" },
    oil: { base:"#202b38", dark:"#080e17", mid:"#475569", light:"#94a3b8", label:"Oil" },
    crystal: { base:"#164e63", dark:"#083344", mid:"#22d3ee", light:"#cffafe", label:"Cr" },
    uranium: { base:"#244c2f", dark:"#102c1a", mid:"#4ade80", light:"#dcfce7", label:"U" },
    crystal_core: { base:"#48345f", dark:"#211536", mid:"#a78bfa", light:"#ede9fe", label:"Cr" }
  };
  const p = palettes[itemId] || { base:"#46515e", dark:"#202a36", mid:"#94a3b8", light:"#e2e8f0", label:"?" };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(0,0,0,.38)";
  ctx.beginPath(); ctx.ellipse(cx,cy+radius*.55,radius*1.15,radius*.48,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = p.base;
  ctx.beginPath(); ctx.ellipse(cx,cy,radius*1.15,radius*.82,0,0,Math.PI*2); ctx.fill();
  const shard = (ox,oy,sx,sy,flip=1) => {
    ctx.beginPath();
    ctx.moveTo(cx+ox*radius,cy+oy*radius);
    ctx.lineTo(cx+(ox+sx*.48)*radius,cy+(oy-sy)*radius);
    ctx.lineTo(cx+(ox+sx)*radius,cy+(oy+sy*.1)*radius);
    ctx.lineTo(cx+(ox+sx*.42)*radius,cy+(oy+sy*.62)*radius);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=p.dark; ctx.lineWidth=Math.max(1,tile*.018); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx+(ox+sx*.48)*radius,cy+(oy-sy)*radius);
    ctx.lineTo(cx+(ox+sx*.42)*radius,cy+(oy+sy*.62)*radius);
    ctx.lineTo(cx+(ox+sx)*radius,cy+(oy+sy*.1)*radius); ctx.closePath();
    ctx.fillStyle=p.light; ctx.globalAlpha=alpha*.72; ctx.fill(); ctx.globalAlpha=alpha;
  };
  ctx.fillStyle=p.mid;
  if(itemId==="oil"){
    ctx.fillStyle=p.dark;ctx.beginPath();ctx.ellipse(cx,cy+radius*.12,radius*1.15,radius*.7,-.12,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=p.mid;ctx.globalAlpha=alpha*.8;ctx.beginPath();ctx.ellipse(cx-radius*.15,cy-radius*.08,radius*.52,radius*.2,-.25,0,Math.PI*2);ctx.fill();ctx.globalAlpha=alpha;
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1,tile*.025);ctx.beginPath();ctx.ellipse(cx,cy+radius*.12,radius*.82,radius*.42,-.12,.2,Math.PI*1.4);ctx.stroke();
  } else if(itemId==="geothermal_core"){
    ctx.strokeStyle=p.mid;ctx.lineWidth=Math.max(2,tile*.07);ctx.beginPath();ctx.arc(cx,cy,radius*.95,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle=p.dark;ctx.beginPath();ctx.arc(cx,cy,radius*.62,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=p.light;ctx.globalAlpha=alpha*(.55+.4*Math.sin(time*5));ctx.beginPath();ctx.arc(cx,cy,radius*.36,0,Math.PI*2);ctx.fill();ctx.globalAlpha=alpha;
  } else if(itemId==="coal"){
    for(const [ox,oy,s] of [[-.6,-.15,.42],[-.1,-.38,.48],[.35,-.12,.42],[-.25,.25,.5],[.45,.3,.3]]){
      ctx.beginPath();ctx.arc(cx+ox*radius,cy+oy*radius,radius*s,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=p.dark;ctx.lineWidth=Math.max(1,tile*.025);ctx.stroke();
    }
  } else if(itemId==="iron_ore"){
    shard(-.72,.05,.72,.72);shard(-.1,-.3,.65,.82);shard(.35,.05,.5,.65);
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1,tile*.025);
    ctx.beginPath();ctx.moveTo(cx-radius*.55,cy+radius*.05);ctx.lineTo(cx-radius*.08,cy-radius*.35);ctx.stroke();
  } else if(itemId==="copper_ore"){
    shard(-.62,.08,.6,.7);shard(-.08,-.28,.65,.8);shard(.36,.1,.48,.58);
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1.5,tile*.035);
    ctx.beginPath();ctx.moveTo(cx-radius*.58,cy+radius*.18);ctx.lineTo(cx-radius*.12,cy-radius*.12);ctx.lineTo(cx+radius*.52,cy+radius*.1);ctx.stroke();
  } else if(itemId==="malachite"){
    shard(-.62,.12,.58,.75);shard(-.18,-.34,.7,.95);shard(.32,.08,.56,.78);
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1.2,tile*.035);
    ctx.beginPath();ctx.moveTo(cx-radius*.7,cy+radius*.15);ctx.quadraticCurveTo(cx,cy-radius*.3,cx+radius*.7,cy+radius*.12);ctx.moveTo(cx-radius*.48,cy+radius*.35);ctx.quadraticCurveTo(cx,cy-radius*.05,cx+radius*.52,cy+radius*.32);ctx.stroke();
  } else if(itemId==="sulfur_crystal"){
    shard(-.7,.12,.52,.9);shard(-.18,-.4,.62,1.05);shard(.36,.1,.5,.82);
    ctx.strokeStyle=p.light;ctx.lineWidth=Math.max(1,tile*.025);ctx.beginPath();ctx.moveTo(cx-radius*.2,cy-radius*.25);ctx.lineTo(cx+radius*.25,cy+radius*.25);ctx.stroke();
  } else {
    shard(-.62,.12,.58,.75);shard(-.18,-.34,.7,.95);shard(.32,.08,.56,.78);
  }
  const pulse = .65 + .35*Math.sin(time*2.6+cx*.01);
  ctx.globalAlpha=alpha*pulse;
  ctx.fillStyle=p.light;
  ctx.beginPath();ctx.arc(cx-radius*.48,cy-radius*.36,Math.max(1,tile*.035),0,Math.PI*2);ctx.fill();
  if(tile>=24){
    ctx.globalAlpha=alpha;
    ctx.fillStyle="#f8fafc";ctx.font=`900 ${Math.max(7,Math.floor(tile*.13))}px system-ui,sans-serif`;
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(p.label,cx,cy+radius*1.05);
  }
  ctx.restore();
}



function biomeTileNoise(x, y, salt = 0) {
  let value = (Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263) + Math.imul(salt + 1, 1442695041)) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}



export function drawBiomeVegetation(ctx, motif, px, py, tile, tx, ty, time) {
  const profile = getBiomeVegetationProfile(motif, time, tx * 17 + ty * 11);
  if (!profile || tile < 14) return;
  const cx = px + tile * (0.28 + ((tx + ty) % 3) * 0.2);
  const baseY = py + tile * (0.72 - ((tx * 3 + ty) % 2) * 0.08);
  const scale = 0.72 + ((tx * 5 + ty * 7) % 4) * 0.1;
  const decorationVariant = Math.abs((tx * 7 + ty * 11 + Math.floor(biomeTileNoise(tx, ty, 127) * 3))) % 3;
  if (drawBiomeDecorationAtlas(ctx, motif, cx, baseY, tile * 0.9 * scale, profile.sway,
    motif === "mire" ? 0.62 + profile.pulse * 0.2 : 0.52 + profile.pulse * 0.16, decorationVariant)) return;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(profile.sway);
  ctx.globalAlpha = motif === "mire" ? 0.62 + profile.pulse * 0.2 : 0.52 + profile.pulse * 0.16;
  ctx.strokeStyle = motif === "mire" ? "#8da98b" : "#b5a078";
  ctx.fillStyle = motif === "mire" ? "#466b50" : "#817653";
  ctx.lineWidth = Math.max(1, tile * 0.025);
  const height = tile * 0.22 * scale;
  for (let i = -1; i <= 1; i++) {
    const offset = i * tile * 0.075;
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.quadraticCurveTo(offset - tile * 0.035, -height * 0.62, offset + tile * 0.025, -height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, tile * 0.11, tile * 0.035, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBiomeTransition(ctx, biomeId, biome, px, py, tile, tx, ty, state) {
  if (!biomeId || !biome || tile < 12) return;
  const neighbors = {
    north: getBiomeRegionAt(state.planetId, tx, ty - 1)?.biome,
    east: getBiomeRegionAt(state.planetId, tx + 1, ty)?.biome,
    south: getBiomeRegionAt(state.planetId, tx, ty + 1)?.biome,
    west: getBiomeRegionAt(state.planetId, tx - 1, ty)?.biome
  };
  const edges = getBiomeTransitionEdges(biomeId, neighbors);
  if (!edges.length) return;
  ctx.save();
  const depth = tile * 0.22;
  const tint = biome.accent || "#cbd5e1";
  for (const side of edges) {
    let gradient;
    if (side === "north") gradient = ctx.createLinearGradient(0, py, 0, py + depth);
    else if (side === "south") gradient = ctx.createLinearGradient(0, py + tile - depth, 0, py + tile);
    else if (side === "west") gradient = ctx.createLinearGradient(px, 0, px + depth, 0);
    else gradient = ctx.createLinearGradient(px + tile - depth, 0, px + tile, 0);
    gradient.addColorStop(0, tint + "2b");
    gradient.addColorStop(1, tint + "00");
    ctx.fillStyle = gradient;
    if (side === "north") ctx.fillRect(px, py, tile, depth);
    else if (side === "south") ctx.fillRect(px, py + tile - depth, tile, depth);
    else if (side === "west") ctx.fillRect(px, py, depth, tile);
    else ctx.fillRect(px + tile - depth, py, depth, tile);
  }
  ctx.restore();
}

export function drawBiomeTileSurface(ctx, biome, px, py, tile, tx, ty) {
  if (!biome || tile < 12) return;
  const profile = getBiomeSurfaceProfile(biome.motif);
  ctx.save();

  // Subtle upper-left light and lower-right contact shadow give flat cells
  // a material surface without changing the map's tile geometry.
  const bevel = ctx.createLinearGradient(px, py, px + tile, py + tile);
  bevel.addColorStop(0, "rgba(255,255,255,0.075)");
  bevel.addColorStop(0.48, "rgba(255,255,255,0.012)");
  bevel.addColorStop(1, profile.shadow);
  ctx.fillStyle = bevel;
  ctx.fillRect(px + 0.5, py + 0.5, tile - 1, tile - 1);

  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = profile.highlight;
  ctx.lineWidth = Math.max(0.7, tile * 0.018);
  ctx.beginPath();
  ctx.moveTo(px + tile * 0.08, py + tile * 0.045);
  ctx.lineTo(px + tile * 0.92, py + tile * 0.045);
  ctx.stroke();

  // Coordinate-seeded mineral grains remain stable while the camera moves.
  if (tile >= 18) {
    ctx.fillStyle = profile.grain;
    for (let i = 0; i < 2; i++) {
      const rx = biomeTileNoise(tx, ty, i * 7 + 1);
      const ry = biomeTileNoise(tx, ty, i * 11 + 3);
      const radius = tile * (0.012 + biomeTileNoise(tx, ty, i * 13 + 5) * 0.012);
      ctx.globalAlpha = 0.12 + biomeTileNoise(tx, ty, i * 17 + 9) * 0.1;
      ctx.beginPath();
      ctx.arc(px + tile * (0.14 + rx * 0.72), py + tile * (0.16 + ry * 0.68), radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Sparse, deterministic micro-relief gives each biome a readable ground signature.
  // Features are coordinate-seeded, so they never shimmer or crawl with camera movement.
  if (tile >= 22 && biomeTileNoise(tx, ty, 29) > 0.38) {
    const nx = px + tile * (0.22 + biomeTileNoise(tx, ty, 31) * 0.5);
    const ny = py + tile * (0.24 + biomeTileNoise(tx, ty, 37) * 0.48);
    const variant = biomeTileNoise(tx, ty, 41);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(0.7, tile * 0.014);
    ctx.globalAlpha = 0.14 + variant * 0.08;
    ctx.strokeStyle = profile.highlight;
    ctx.fillStyle = profile.grain;
    ctx.beginPath();
    if (biome.motif === "strata") {
      ctx.moveTo(nx - tile * .19, ny - tile * .035);
      ctx.quadraticCurveTo(nx, ny - tile * (.11 + variant * .04), nx + tile * .2, ny - tile * .015);
      ctx.moveTo(nx - tile * .12, ny + tile * .075);
      ctx.quadraticCurveTo(nx + tile * .02, ny + tile * .025, nx + tile * .15, ny + tile * .08);
      ctx.stroke();
    } else if (biome.motif === "dune") {
      ctx.moveTo(nx - tile * .22, ny + tile * .04);
      ctx.quadraticCurveTo(nx - tile * .015, ny - tile * (.12 + variant * .05), nx + tile * .22, ny + tile * .025);
      ctx.stroke();
    } else if (biome.motif === "crystal") {
      ctx.moveTo(nx - tile * .12, ny - tile * .12);
      ctx.lineTo(nx - tile * .025, ny + tile * .015);
      ctx.lineTo(nx + tile * .12, ny - tile * .075);
      ctx.moveTo(nx - tile * .025, ny + tile * .015);
      ctx.lineTo(nx + tile * .025, ny + tile * .14);
      ctx.stroke();
    } else if (biome.motif === "mire") {
      ctx.ellipse(nx, ny, tile * (.12 + variant * .06), tile * .045, -.12, .15, Math.PI * 1.8);
      ctx.stroke();
      ctx.globalAlpha *= .45;
      ctx.beginPath(); ctx.arc(nx, ny, tile * .025, 0, Math.PI * 2); ctx.fill();
    } else if (biome.motif === "lava") {
      ctx.moveTo(nx - tile * .13, ny - tile * .12);
      ctx.lineTo(nx - tile * .015, ny - tile * .015);
      ctx.lineTo(nx - tile * .055, ny + tile * .055);
      ctx.lineTo(nx + tile * .14, ny + tile * .14);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}






export function drawBiomeSurfaceDetail(ctx, motif, px, py, tile, tx, ty) {
  if (!shouldDrawBiomeSurfaceDetail(tile)) return;
  const profile = getBiomeSurfaceDetailProfile(motif);
  const seed = biomeTileNoise(tx, ty, 83);
  if (seed > profile.density) return;
  const x = px + tile * (0.18 + biomeTileNoise(tx, ty, 89) * 0.56);
  const y = py + tile * (0.2 + biomeTileNoise(tx, ty, 97) * 0.55);
  const span = tile * (0.16 + biomeTileNoise(tx, ty, 101) * 0.12);
  const variation = biomeTileNoise(tx, ty, 107);
  ctx.save();
  ctx.globalAlpha = 0.12 + variation * 0.09;
  ctx.strokeStyle = profile.accent;
  ctx.fillStyle = profile.accent;
  ctx.lineWidth = Math.max(0.65, tile * 0.012);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (profile.pattern === "bands") {
    for (let i = 0; i < 3; i++) {
      const offset = (i - 1) * tile * 0.055;
      ctx.moveTo(x - span, y + offset);
      ctx.quadraticCurveTo(x, y + offset - tile * 0.025, x + span, y + offset + tile * 0.008);
    }
    ctx.stroke();
  } else if (profile.pattern === "ripple") {
    for (let i = 0; i < 3; i++) {
      const offset = i * tile * 0.045;
      ctx.moveTo(x - span, y + offset);
      ctx.quadraticCurveTo(x - span * 0.1, y - tile * 0.045 + offset, x + span, y + offset);
    }
    ctx.stroke();
  } else if (profile.pattern === "facets") {
    ctx.moveTo(x - span * 0.55, y + tile * 0.06);
    ctx.lineTo(x - span * 0.12, y - tile * 0.08);
    ctx.lineTo(x + span * 0.22, y + tile * 0.025);
    ctx.lineTo(x + span * 0.62, y - tile * 0.055);
    ctx.moveTo(x - span * 0.12, y - tile * 0.08);
    ctx.lineTo(x + span * 0.02, y + tile * 0.1);
    ctx.stroke();
  } else if (profile.pattern === "reeds") {
    for (let i = 0; i < 3; i++) {
      const stemX = x + (i - 1) * tile * 0.045;
      ctx.moveTo(stemX, y + tile * 0.08);
      ctx.quadraticCurveTo(stemX - tile * 0.025, y, stemX + tile * 0.012, y - tile * (0.07 + variation * 0.035));
    }
    ctx.stroke();
    ctx.globalAlpha *= 0.65;
    ctx.beginPath();
    ctx.ellipse(x + span * 0.55, y + tile * 0.055, span * 0.55, tile * 0.025, -0.08, 0, Math.PI * 2);
    ctx.stroke();
  } else if (profile.pattern === "fissures") {
    ctx.moveTo(x - span * 0.8, y - tile * 0.07);
    ctx.lineTo(x - span * 0.18, y - tile * 0.012);
    ctx.lineTo(x - span * 0.34, y + tile * 0.055);
    ctx.lineTo(x + span * 0.72, y + tile * 0.1);
    ctx.stroke();
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = Math.max(0.5, tile * 0.006);
    ctx.strokeStyle = "#ff754d";
    ctx.beginPath();
    ctx.moveTo(x - span * 0.8, y - tile * 0.07);
    ctx.lineTo(x - span * 0.18, y - tile * 0.012);
    ctx.lineTo(x - span * 0.34, y + tile * 0.055);
    ctx.stroke();
  }
  ctx.restore();
}



export function drawBiomePropLighting(ctx, motif, cx, cy, tile) {
  const highlight = getBiomePropHighlight(motif);
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "rgba(5, 9, 14, 0.8)";
  ctx.beginPath();
  ctx.ellipse(cx + tile * 0.025, cy + tile * 0.14, tile * 0.24, tile * 0.085, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.68;
  ctx.strokeStyle = highlight;
  ctx.lineWidth = Math.max(0.8, tile * 0.018);
  ctx.lineCap = "round";
  ctx.beginPath();
  if (motif === "crystal") {
    ctx.moveTo(cx - tile * 0.16, cy - tile * 0.08);
    ctx.lineTo(cx - tile * 0.13, cy - tile * 0.32);
    ctx.moveTo(cx + tile * 0.015, cy - tile * 0.12);
    ctx.lineTo(cx + tile * 0.015, cy - tile * 0.3);
  } else if (motif === "mire") {
    ctx.moveTo(cx - tile * 0.18, cy + tile * 0.025);
    ctx.quadraticCurveTo(cx - tile * 0.02, cy - tile * 0.08, cx + tile * 0.12, cy + tile * 0.015);
  } else if (motif === "lava") {
    ctx.moveTo(cx - tile * 0.12, cy - tile * 0.13);
    ctx.lineTo(cx - tile * 0.015, cy - tile * 0.005);
  } else {
    ctx.moveTo(cx - tile * 0.15, cy - tile * 0.1);
    ctx.quadraticCurveTo(cx - tile * 0.02, cy - tile * 0.22, cx + tile * 0.11, cy - tile * 0.07);
  }
  ctx.stroke();
  ctx.restore();
}



export function drawBiomeLandmark(ctx, biomeId, x, y, tile, time) {
  const cx = (x + 0.5) * tile;
  const cy = (y + 0.5) * tile;
  const pulse = (Math.sin(time * 0.8 + x * 0.6 + y * 0.35) + 1) * 0.5;
  const profile = getBiomeLandmarkProfile(biomeId);
  ctx.save();
  ctx.translate(cx, cy);
  // Landmarks read as large, grounded world features rather than flat stamps.
  ctx.fillStyle = "rgba(3, 8, 13, .48)";
  ctx.beginPath();
  ctx.ellipse(tile * 0.035, tile * 0.27, tile * 0.78, tile * 0.22, -0.035, 0, Math.PI * 2);
  ctx.fill();
  const aura = ctx.createRadialGradient(0, tile * 0.02, tile * 0.08, 0, tile * 0.02, tile * 0.78);
  aura.addColorStop(0, profile.glow);
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.55 + pulse * 0.18;
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(0, tile * 0.04, tile * 0.78, tile * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // A low, biome-specific plinth separates landmark silhouettes from flat terrain.
  ctx.fillStyle = profile.base;
  ctx.strokeStyle = profile.edge;
  ctx.lineWidth = Math.max(1, tile * 0.024);
  ctx.beginPath();
  if (biomeId === "silicon_highlands") {
    ctx.moveTo(-tile * .66, tile * .2); ctx.lineTo(-tile * .42, tile * .38);
    ctx.lineTo(tile * .46, tile * .38); ctx.lineTo(tile * .68, tile * .16);
    ctx.lineTo(tile * .42, tile * .04); ctx.lineTo(-tile * .44, tile * .04);
  } else if (biomeId === "volcanic_rift") {
    ctx.moveTo(-tile * .72, tile * .18); ctx.lineTo(-tile * .48, tile * .39);
    ctx.lineTo(tile * .52, tile * .39); ctx.lineTo(tile * .72, tile * .13);
    ctx.lineTo(tile * .18, tile * .02); ctx.lineTo(-tile * .42, tile * .05);
  } else {
    ctx.ellipse(0, tile * .2, tile * .7, tile * .2, 0, 0, Math.PI * 2);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = .34;
  ctx.strokeStyle = profile.edge;
  ctx.beginPath();
  ctx.moveTo(-tile * .48, tile * .23); ctx.lineTo(tile * .45, tile * .23);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(1, tile * 0.035);
  ctx.strokeStyle = "rgba(10, 15, 22, 0.72)";
  if (biomeId === "rustlands") {
    ctx.fillStyle = "#795039";
    ctx.beginPath();
    ctx.moveTo(-tile * 0.72, tile * 0.28); ctx.lineTo(-tile * 0.56, -tile * 0.42);
    ctx.lineTo(-tile * 0.18, -tile * 0.66); ctx.lineTo(tile * 0.18, -tile * 0.38);
    ctx.lineTo(tile * 0.62, -tile * 0.48); ctx.lineTo(tile * 0.76, tile * 0.3);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#c18a57"; ctx.beginPath();
    ctx.moveTo(-tile * 0.52, -tile * 0.02); ctx.lineTo(tile * 0.57, -tile * 0.02);
    ctx.moveTo(-tile * 0.62, tile * 0.19); ctx.lineTo(tile * 0.65, tile * 0.19); ctx.stroke();
  } else if (biomeId === "copper_dunes") {
    ctx.fillStyle = "#a85d32";
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * tile * 0.08, tile * 0.34);
      ctx.quadraticCurveTo(side * tile * 0.25, -tile * 0.78, side * tile * 0.67, -tile * 0.2);
      ctx.quadraticCurveTo(side * tile * 0.42, -tile * 0.05, side * tile * 0.24, tile * 0.34);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = "#f0ae69"; ctx.beginPath();
    ctx.moveTo(-tile * 0.54, tile * 0.2); ctx.quadraticCurveTo(0, tile * 0.02, tile * 0.55, tile * 0.2); ctx.stroke();
  } else if (biomeId === "silicon_highlands") {
    ctx.fillStyle = "rgba(82, 178, 205, 0.58)";
    const spire = (sx, h, w) => {
      ctx.beginPath(); ctx.moveTo(sx, -h); ctx.lineTo(sx + w * 0.5, -h * 0.18);
      ctx.lineTo(sx + w * 0.32, tile * 0.34); ctx.lineTo(sx - w * 0.32, tile * 0.34);
      ctx.lineTo(sx - w * 0.5, -h * 0.18); ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    spire(-tile * 0.28, tile * 0.86, tile * 0.48); spire(tile * 0.22, tile * 0.62, tile * 0.38);
    ctx.strokeStyle = "rgba(218, 250, 255, 0.8)"; ctx.beginPath();
    ctx.moveTo(-tile * 0.28, -tile * 0.78); ctx.lineTo(-tile * 0.28, tile * 0.1); ctx.stroke();
  } else if (biomeId === "carbon_basin") {
    ctx.fillStyle = "#293d38"; ctx.beginPath();
    ctx.ellipse(0, tile * 0.18, tile * 0.68, tile * 0.3, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#9eaf8c"; ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(i * tile * 0.17, tile * 0.16);
      ctx.quadraticCurveTo(i * tile * 0.22, -tile * (0.25 + (i % 2) * 0.08), i * tile * 0.3, -tile * 0.58);
    }
    ctx.stroke(); ctx.globalAlpha = 0.22 + pulse * 0.14; ctx.fillStyle = "#c3e3ad";
    ctx.beginPath(); ctx.arc(tile * 0.04, -tile * 0.24, tile * 0.18, 0, Math.PI * 2); ctx.fill();
  } else if (biomeId === "volcanic_rift") {
    ctx.fillStyle = "#33272b"; ctx.beginPath();
    ctx.moveTo(-tile * 0.68, tile * 0.34); ctx.lineTo(-tile * 0.46, -tile * 0.32);
    ctx.lineTo(-tile * 0.12, -tile * 0.82); ctx.lineTo(tile * 0.18, -tile * 0.42);
    ctx.lineTo(tile * 0.48, -tile * 0.58); ctx.lineTo(tile * 0.7, tile * 0.34);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.48 + pulse * 0.22; ctx.strokeStyle = "#ff8958"; ctx.lineWidth = tile * 0.075;
    ctx.beginPath(); ctx.moveTo(-tile * 0.12, -tile * 0.58);
    ctx.lineTo(tile * 0.02, -tile * 0.12); ctx.lineTo(-tile * 0.1, tile * 0.28); ctx.stroke();
  }
  // Fine authored accents give each landmark a recognizable material language.
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = profile.edge;
  ctx.fillStyle = profile.edge;
  ctx.lineWidth = Math.max(1, tile * .018);
  ctx.globalAlpha = .72;
  if (biomeId === "rustlands") {
    // Industrial ruins: exposed rivets and a pair of weathered support braces.
    for (const px of [-.48, .48]) {
      ctx.beginPath(); ctx.arc(tile * px, tile * .12, tile * .035, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(-tile * .4, tile * .24); ctx.lineTo(-tile * .16, -tile * .24);
    ctx.moveTo(tile * .34, tile * .2); ctx.lineTo(tile * .14, -tile * .18); ctx.stroke();
  } else if (biomeId === "copper_dunes") {
    // Wind-cut dune bands with a bright sunward crest.
    for (let band = 0; band < 3; band++) {
      ctx.globalAlpha = .22 + band * .1;
      ctx.beginPath(); ctx.ellipse(0, tile * (.12 + band * .075), tile * (.34 + band * .12), tile * .07, -.04, .08, Math.PI - .08); ctx.stroke();
    }
  } else if (biomeId === "silicon_highlands") {
    // Crystal facets catch the cold light on alternating faces.
    ctx.beginPath(); ctx.moveTo(-tile * .28, -tile * .78); ctx.lineTo(-tile * .06, -tile * .2);
    ctx.lineTo(-tile * .28, tile * .12); ctx.moveTo(tile * .22, -tile * .54);
    ctx.lineTo(tile * .04, -tile * .08); ctx.stroke();
    ctx.globalAlpha = .35 + pulse * .3;
    ctx.beginPath(); ctx.arc(-tile * .28, -tile * .52, tile * .045, 0, Math.PI * 2); ctx.fill();
  } else if (biomeId === "carbon_basin") {
    // Bioluminescent seed pods along the swamp growth.
    for (const [px, py] of [[-.36, -.22], [.34, -.34], [.16, -.56]]) {
      ctx.globalAlpha = .42 + pulse * .28;
      ctx.beginPath(); ctx.arc(tile * px, tile * py, tile * .035, 0, Math.PI * 2); ctx.fill();
    }
  } else if (biomeId === "volcanic_rift") {
    // Ember vents pulse around the cooled basalt rim.
    ctx.globalAlpha = .35 + pulse * .35;
    for (const [px, py] of [[-.42, .04], [.38, .12], [.12, -.28]]) {
      ctx.beginPath(); ctx.arc(tile * px, tile * py, tile * .045, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  // Shared lit footing and a restrained pulse tie the landmark into the biome lighting.
  ctx.globalAlpha = 0.42 + pulse * 0.16;
  ctx.strokeStyle = profile.edge;
  ctx.lineWidth = Math.max(1, tile * 0.022);
  ctx.beginPath();
  ctx.ellipse(0, tile * 0.25, tile * 0.66, tile * 0.16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}


export function drawBiomeFieldEventAtmosphere(ctx, biomeId, width, height, time, remaining) {
  const profile = getBiomeFieldEventVisualProfile(biomeId);
  if (!profile || !(remaining > 0)) return;
  const intensity = Math.min(1, Math.max(0, remaining / 8));
  const wrap = (value, size) => ((value % size) + size) % size;
  ctx.save();
  const glow = ctx.createRadialGradient(width * 0.52, height * 0.52, 0, width * 0.52, height * 0.52, Math.max(width, height) * 0.72);
  glow.addColorStop(0, profile.glow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.55 + intensity * 0.45;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < profile.density; i++) {
    const seed = i * 91.73;
    const phase = time * (profile.motion === "sweeping" ? 0.34 : profile.motion === "falling" ? 0.2 : 0.13) + seed;
    const x = wrap(seed * 4.7 + phase * (profile.motion === "sweeping" ? width * 0.22 : 13), width);
    const y = wrap(seed * 7.1 + (profile.motion === "falling" ? time * 34 : profile.motion === "embers" ? -time * 24 : Math.sin(phase) * 20), height);
    const pulse = 0.38 + (Math.sin(time * 2.2 + i * 1.7) + 1) * 0.22;
    const size = 1.1 + (i % 3) * 0.65;
    ctx.globalAlpha = pulse * (0.45 + intensity * 0.45);
    ctx.strokeStyle = profile.color;
    ctx.fillStyle = profile.color;
    ctx.lineWidth = 1.15;
    if (profile.motion === "resonance") {
      const r = size * (1.4 + (Math.sin(time * 3 + i) + 1) * 0.8);
      ctx.beginPath(); ctx.moveTo(x, y - r * 2); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 2); ctx.lineTo(x - r, y); ctx.closePath(); ctx.stroke();
    } else if (profile.motion === "bubbling") {
      ctx.beginPath(); ctx.arc(x, y, size * (1 + pulse), 0, Math.PI * 2); ctx.stroke();
    } else if (profile.motion === "sweeping") {
      ctx.beginPath(); ctx.moveTo(x - size * 4, y + size); ctx.quadraticCurveTo(x, y - size, x + size * 4, y); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(x, y - size * 2); ctx.lineTo(x + size * 0.6, y + size * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, size * 0.65, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}







export function drawBiomeAtmosphere(ctx, biomeId, width, height, time, weather = "clear") {
  // Malý počet deterministických častíc vytvára pohyb bez alokovania particle objektov.
  const count = 12;
  const wind = weather === "storm" ? 1.65 : weather === "wind" ? 1.35 : weather === "rain" ? 0.82 : 1;
  const wrap = (value, size) => ((value % size) + size) % size;
  const profile = getBiomeAtmosphereProfile(biomeId);
  ctx.save();

  // Jemný farebný bloom a vzdialený opar dávajú každému sektoru vlastnú náladu.
  // Vrstvy sú nízko kontrastné, aby neznižovali čitateľnosť strojov ani ložísk.
  const weatherBoost = weather === "storm" ? 1.22 : weather === "rain" ? 1.1 : 1;
  const glow = ctx.createRadialGradient(
    width * 0.5, height * 0.48, Math.min(width, height) * 0.04,
    width * 0.5, height * 0.48, Math.max(width, height) * 0.78
  );
  glow.addColorStop(0, profile.glow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = weatherBoost;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const haze = ctx.createLinearGradient(0, 0, 0, height);
  haze.addColorStop(0, profile.haze);
  haze.addColorStop(0.58, "rgba(0,0,0,0)");
  haze.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = weather === "storm" ? 1.25 : 1;
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.15;
  for (let i = 0; i < count; i++) {
    const seed = i * 137.5;
    const shimmer = 0.38 + (Math.sin(time * 1.4 + i * 2.1) + 1) * 0.2;
    const horizontal = biomeId === "copper_dunes" ? 25 : biomeId === "carbon_basin" ? 4 : 10;
    const vertical = biomeId === "volcanic_rift" || biomeId === "carbon_basin" ? -9 : 5;
    const x = wrap(seed * 3.17 + time * horizontal * wind, width + 36) - 18;
    const y = wrap(seed * 5.73 + Math.sin(time * 0.35 + i) * 13 + time * vertical, height + 36) - 18;
    const size = 0.8 + (i % 3) * 0.45;
    ctx.globalAlpha = shimmer;
    if (biomeId === "rustlands") {
      // Jemný železitý prach.
      ctx.fillStyle = "#d99a62";
      ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
    } else if (biomeId === "copper_dunes") {
      // Piesok sa pohybuje výraznejšie vodorovne.
      ctx.strokeStyle = "#e7ad70";
      ctx.beginPath(); ctx.moveTo(x - 5 - size * 2, y + 2); ctx.quadraticCurveTo(x, y - 2, x + 7 + size * 2, y); ctx.stroke();
    } else if (biomeId === "silicon_highlands") {
      // Kryštálové odlesky pomaly pulzujú.
      const sparkle = 1 + (Math.sin(time * 2.1 + i) + 1) * 0.8;
      ctx.strokeStyle = "#b8f4ff";
      ctx.beginPath(); ctx.moveTo(x, y - sparkle * 2); ctx.lineTo(x + sparkle, y); ctx.lineTo(x, y + sparkle * 2); ctx.lineTo(x - sparkle, y); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = "#e0fbff"; ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    } else if (biomeId === "carbon_basin") {
      // Bioluminiscenčné spóry stúpajú z mokradí.
      ctx.fillStyle = "#b7d3a2";
      ctx.beginPath(); ctx.arc(x, y, size + 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = shimmer * 0.22;
      ctx.beginPath(); ctx.arc(x, y, size * 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (biomeId === "volcanic_rift") {
      // Žeravé úlomky stúpajú od lávových prieduchov.
      ctx.strokeStyle = "#ff956b";
      ctx.beginPath(); ctx.moveTo(x - size * 2, y + 2); ctx.quadraticCurveTo(x, y - 2.5, x + size * 2, y); ctx.stroke();
      ctx.fillStyle = "#ffd0a8"; ctx.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
    }
  }
  ctx.restore();
}
