import { MAP_SIZE } from "../Core/state.js";
import { isTileUnlocked, isPlayerPositionBlocked } from "../Core/simulation.js";

const avatarFacingCache = new WeakMap();

export function smoothAvatarFacingAngle(currentAngle, targetAngle, deltaSeconds, turnSpeed = 12) {
  const delta = Math.atan2(
    Math.sin(targetAngle - currentAngle),
    Math.cos(targetAngle - currentAngle)
  );
  const elapsed = Math.max(0, Math.min(0.1, Number(deltaSeconds) || 0));
  const speed = Math.max(0, Number(turnSpeed) || 0);
  return currentAngle + delta * (1 - Math.exp(-speed * elapsed));
}

export function getSmoothedAvatarDirection(entity, dirX, dirY, nowSec) {
  let x = Number(dirX) || 0;
  let y = Number(dirY) || 0;
  const hasDirection = Math.hypot(x, y) >= 0.001;
  if (!hasDirection) {
    const cached = entity && typeof entity === "object" ? avatarFacingCache.get(entity) : null;
    // Idle characters keep the direction they last walked toward instead of
    // snapping east whenever their movement vector becomes zero.
    if (cached) {
      cached.time = nowSec;
      return { x: Math.cos(cached.angle), y: Math.sin(cached.angle) };
    }
    x = 1;
    y = 0;
  }
  const targetAngle = Math.atan2(y, x);
  if (!entity || typeof entity !== "object") return { x, y };
  const cached = avatarFacingCache.get(entity);
  if (!cached) {
    avatarFacingCache.set(entity, { angle: targetAngle, time: nowSec });
    return { x: Math.cos(targetAngle), y: Math.sin(targetAngle) };
  }
  cached.angle = smoothAvatarFacingAngle(cached.angle, targetAngle, nowSec - cached.time);
  cached.time = nowSec;
  return { x: Math.cos(cached.angle), y: Math.sin(cached.angle) };
}

/**
 * Quantizes a movement vector to one of eight stable character facings.
 * The character stays upright; left-facing poses are mirrored rather than rotated.
 */
export function getAvatarWalkMotion(phase, facing, unit, isBot = false) {
  const gait = Math.sin(Number(phase) || 0);
  const size = Math.max(0, Number(unit) || 0);
  const horizontal = Math.max(0, Math.min(1, Number(facing?.horizontalWeight) || 0));
  const vertical = Math.max(0, Math.min(1, Number(facing?.verticalWeight) || 0));
  return {
    strideX: gait * size * 0.42 * horizontal,
    strideY: gait * size * 0.2 * vertical,
    armSwingX: -gait * size * 0.24 * horizontal,
    armSwingY: gait * size * 0.12 * vertical,
    botArmSwingX: isBot ? -gait * size * 0.2 * horizontal : 0,
    botArmSwingY: isBot ? gait * size * 0.1 * vertical : 0
  };
}

export function getAvatarFacingPose(dirX = 1, dirY = 0) {
  let x = Number(dirX) || 0;
  let y = Number(dirY) || 0;
  const length = Math.hypot(x, y);
  if (length < 0.001) {
    x = 1;
    y = 0;
  } else {
    x /= length;
    y /= length;
  }

  const sector = Math.round(Math.atan2(y, x) / (Math.PI / 4));
  const angle = sector * (Math.PI / 4);
  const facingX = Math.cos(angle);
  const facingY = Math.sin(angle);
  const mirrorX = facingX < -0.2;
  const localFacingX = mirrorX ? -facingX : facingX;
  const backFacing = facingY < -0.35 && Math.abs(facingX) < 0.72;

  return {
    facingX,
    facingY,
    mirrorX,
    backFacing,
    frontAlpha: backFacing ? 0.12 : 1,
    visorAlpha: backFacing ? 0.08 : Math.max(0.42, Math.min(1, 0.72 + facingY * 0.18 + Math.abs(facingX) * 0.1)),
    faceX: localFacingX * 0.3,
    faceY: facingY * 0.14,
    horizontalWeight: Math.abs(facingX) < 1e-9 ? 0 : Math.abs(facingX),
    verticalWeight: Math.abs(facingY) < 1e-9 ? 0 : Math.abs(facingY)
  };
}


const colonistRouteCache = new WeakMap();
const colonistWalkabilityCache = new WeakMap();

function getColonistWalkabilityGrid(state, layoutSignature, mapSize) {
  const cached = colonistWalkabilityCache.get(state);
  if (cached?.key === layoutSignature) return cached.grid;
  const grid = new Uint8Array(mapSize * mapSize);
  for (let y = 0; y < mapSize; y++) {
    for (let x = 0; x < mapSize; x++) {
      if (isTileUnlocked(state, x, y) && !isPlayerPositionBlocked(state, x + .5, y + .5)) {
        grid[y * mapSize + x] = 1;
      }
    }
  }
  colonistWalkabilityCache.set(state, { key: layoutSignature, grid });
  return grid;
}

export function getColonistVisualRoute(state, colonist, home, workplace, layoutSignature) {
  const mapSize = Math.max(1, Number(state.mapSize) || MAP_SIZE);
  const layoutKey = [
    home.x, home.y, home.w, home.h,
    workplace?.id || "home", workplace?.x || 0, workplace?.y || 0,
    workplace?.w || 1, workplace?.h || 1,
    layoutSignature
  ].join("/");
  const cached = colonistRouteCache.get(colonist);
  if (cached?.key === layoutKey) return cached.route;
  const walkable = getColonistWalkabilityGrid(state, layoutSignature, mapSize);

  const exitTiles = (rect) => {
    const x=Math.floor(rect.x), y=Math.floor(rect.y);
    const w=Math.max(1,Math.floor(rect.w||1)), h=Math.max(1,Math.floor(rect.h||1));
    const candidates=[];
    for(let dx=0;dx<w;dx++){candidates.push({x:x+dx,y:y-1});candidates.push({x:x+dx,y:y+h});}
    for(let dy=0;dy<h;dy++){candidates.push({x:x-1,y:y+dy});candidates.push({x:x+w,y:y+dy});}
    return candidates.filter(p=>p.x>=0&&p.y>=0&&p.x<mapSize&&p.y<mapSize&&
      walkable[p.y * mapSize + p.x] === 1);
  };
  const homePoint={x:home.x+home.w/2,y:home.y+home.h/2};
  const targetRect=workplace||home;
  const targetPoint={x:targetRect.x+(targetRect.w||1)/2,y:targetRect.y+(targetRect.h||1)/2};
  const starts=exitTiles(home).sort((a,b)=>Math.hypot(a.x+.5-homePoint.x,a.y+.5-homePoint.y)-Math.hypot(b.x+.5-homePoint.x,b.y+.5-homePoint.y));
  const goals=exitTiles(targetRect).sort((a,b)=>Math.hypot(a.x+.5-targetPoint.x,a.y+.5-targetPoint.y)-Math.hypot(b.x+.5-targetPoint.x,b.y+.5-targetPoint.y));
  if(!starts.length||!goals.length){
    const fallback=[homePoint,targetPoint];
    colonistRouteCache.set(colonist,{key:layoutKey,route:fallback});
    return fallback;
  }
  const start=starts[0], goal=goals[0];
  const startIndex=start.y*mapSize+start.x, goalIndex=goal.y*mapSize+goal.x;
  const parent=new Int32Array(mapSize*mapSize); parent.fill(-2); parent[startIndex]=-1;
  const queue=new Int32Array(mapSize*mapSize); let head=0,tail=0; queue[tail++]=startIndex;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  while(head<tail&&parent[goalIndex]===-2){
    const index=queue[head++],x=index%mapSize,y=Math.floor(index/mapSize);
    for(const [dx,dy] of dirs){
      const nx=x+dx,ny=y+dy;
      if(nx<0||ny<0||nx>=mapSize||ny>=mapSize)continue;
      const next=ny*mapSize+nx;
      if(parent[next]!==-2||walkable[next]!==1)continue;
      parent[next]=index;queue[tail++]=next;
    }
  }
  const route=[];
  if(parent[goalIndex]!==-2){
    let cursor=goalIndex;
    while(cursor!==-1){route.push({x:cursor%mapSize+.5,y:Math.floor(cursor/mapSize)+.5});cursor=parent[cursor];}
    route.reverse();
  } else {
    route.push({x:start.x+.5,y:start.y+.5},{x:goal.x+.5,y:goal.y+.5});
  }
  colonistRouteCache.set(colonist,{key:layoutKey,route});
  return route;
}

export function sampleVisualRoute(route, progress) {
  if(!route?.length)return {x:0,y:0,dx:0,dy:0};
  if(route.length===1)return {x:route[0].x,y:route[0].y,dx:0,dy:0};
  const lengths=[];let total=0;
  for(let i=1;i<route.length;i++){const len=Math.hypot(route[i].x-route[i-1].x,route[i].y-route[i-1].y);lengths.push(len);total+=len;}
  let remaining=Math.max(0,Math.min(1,progress))*total;
  for(let i=0;i<lengths.length;i++){
    const a=route[i],b=route[i+1],len=lengths[i];
    if(remaining<=len||i===lengths.length-1){
      const t=len?Math.max(0,Math.min(1,remaining/len)):0;
      return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,dx:b.x-a.x,dy:b.y-a.y};
    }
    remaining-=len;
  }
  const last=route[route.length-1],prev=route[route.length-2];
  return {x:last.x,y:last.y,dx:last.x-prev.x,dy:last.y-prev.y};
}
