// Normalized silhouettes for the first authored isometric building sprites.
// Coordinates are in the 400x400 atlas cell; the platform diamond is shared.
const PLATFORM = [[200,188],[366,270],[200,378],[34,270]];
const SPECIAL_PLATFORM = [[160,170],[278,226],[160,284],[42,226]];
const SILHOUETTES = Object.freeze({
  hub: [
    [[73,185],[200,116],[313,174],[327,185],[327,253],[200,317],[73,253]],
    PLATFORM
  ],
  miner: [
    [[114,192],[155,112],[171,52],[198,112],[232,182],[273,172],[328,205],[328,258],[205,312],[83,250],[83,206]],
    PLATFORM
  ],
  smelter: [
    [[72,185],[202,121],[330,185],[330,254],[202,320],[72,253]],
    [[283,80],[325,80],[330,185],[286,202],[286,91]],
    PLATFORM
  ],
  generator: [
    [[70,194],[201,128],[331,194],[331,253],[201,319],[70,253]],
    [[123,119],[165,98],[207,119],[207,177],[165,199],[123,177]],
    [[232,125],[266,108],[300,125],[300,183],[266,200],[232,183]],
    PLATFORM
  ],
  refinery: [
    [[70,197],[200,131],[330,197],[330,255],[200,321],[70,255]],
    [[105,115],[136,99],[167,115],[167,189],[136,205],[105,189]],
    [[229,91],[267,72],[305,91],[305,181],[267,200],[229,181]],
    PLATFORM
  ],
  assembler: [
    [[65,185],[200,117],[335,185],[335,253],[200,322],[65,253]],
    [[198,90],[228,75],[258,90],[269,107],[269,124],[198,124]],
    PLATFORM
  ],
  // Reactor collision follows the visible containment shell, not its platform.
  nuclear_reactor: [
    [[75,248],[75,194],[200,130],[325,194],[325,248],[200,312]],
    PLATFORM
  ],
  habitat_dome: [
    [[75,252],[92,229],[130,174],[200,119],[270,174],[308,229],[325,255],[200,319]],
    PLATFORM
  ],
  greenhouse: [
    [[73,202],[200,137],[327,202],[327,254],[200,319],[73,253]],
    PLATFORM
  ],
  storage: [
    [[76,202],[200,139],[324,202],[324,252],[200,315],[76,250]],
    PLATFORM
  ],
  recreation_hub: [
    [[75,250],[75,205],[200,141],[325,205],[325,252],[200,317]],
    [[114,214],[200,170],[286,214],[200,258]],
    PLATFORM
  ],
  clinic: [
    [[76,202],[200,139],[324,202],[324,252],[200,316],[76,250]],
    [[115,213],[200,170],[285,213],[200,257]],
    PLATFORM
  ],
  logistics_office: [
    [[76,202],[200,139],[324,202],[324,252],[200,316],[76,250]],
    [[177,178],[223,154],[223,275],[177,299]],
    PLATFORM
  ],
  splitter: [
    [[84,248],[84,207],[200,148],[316,207],[316,248],[200,307]],
    [[123,208],[200,169],[277,208],[200,247]],
    PLATFORM
  ],
  merger: [
    [[84,248],[84,207],[200,148],[316,207],[316,248],[200,307]],
    [[123,208],[200,169],[277,208],[200,247]],
    PLATFORM
  ],
  // Fixed starter facilities use the exact SVG draw rectangle from structure-renderer.
  // Their hitboxes cover the visible solid shell, not the full 2x2/3x2 logical footprint.
  furnaceSite: [
    [[68,82],[160,34],[252,82],[252,224],[160,270],[68,224]],
    SPECIAL_PLATFORM
  ],
  launchPad: [
    [[60,48],[260,48],[260,232],[60,232]],
    SPECIAL_PLATFORM
  ],
  expeditionPad: [
    [[62,92],[160,38],[258,92],[258,226],[160,270],[62,226]],
    SPECIAL_PLATFORM
  ],
  marketPost: [
    [[60,112],[95,66],[225,66],[260,112],[260,230],[160,280],[60,230]],
    SPECIAL_PLATFORM
  ]
});

function getSpriteTransform(type, buildingX, buildingY, buildingW = 1, buildingH = 1, dir = { dx: 1, dy: 0 }) {
  const width = Math.max(1, Number(buildingW) || 1);
  const height = Math.max(1, Number(buildingH) || 1);
  const specialBounds = {
    furnaceSite: { x: -0.04, y: 0.44, w: 0.08, h: 1.58 },
    launchPad: { x: -0.02, y: 0.44, w: 0.04, h: 1.58 },
    expeditionPad: { x: 0, y: 0.44, w: 0, h: 1.58 },
    marketPost: { x: 0, y: 0.44, w: 0, h: 1.58 }
  }[type];
  if (specialBounds) return {
    x: buildingX + specialBounds.x,
    y: buildingY + specialBounds.y,
    width: width + specialBounds.w,
    height: specialBounds.h,
    centerX: buildingX + width / 2,
    centerY: buildingY + 1.23,
    cellSize: 320,
    angle: 0
  };
  if (type === "hub") {
    return { x: buildingX - 0.34, y: buildingY - 0.34, width: width + 0.68, height: height + 0.68, centerX: buildingX + width / 2, centerY: buildingY + height / 2, angle: 0 };
  }
  const vertical = Number(dir?.dx) === 0 && Number(dir?.dy) !== 0;
  const baseWidth = vertical ? height : width;
  const baseHeight = vertical ? width : height;
  const angle = Number(dir?.dx) < 0 ? Math.PI :
    Number(dir?.dy) > 0 ? Math.PI / 2 :
    Number(dir?.dy) < 0 ? -Math.PI / 2 : 0;
  const centerX = buildingX + width / 2;
  const centerY = buildingY + height / 2;
  return {
    x: centerX - baseWidth * 0.48,
    y: centerY - baseHeight * 0.48,
    width: baseWidth * 0.96,
    height: baseHeight * 0.96,
    centerX,
    centerY,
    angle
  };
}

function toUnrotatedWorldPoint(worldX, worldY, transform) {
  if (!transform.angle) return { x: worldX, y: worldY };
  const dx = worldX - transform.centerX;
  const dy = worldY - transform.centerY;
  const cos = Math.cos(transform.angle);
  const sin = Math.sin(transform.angle);
  return {
    x: transform.centerX + dx * cos + dy * sin,
    y: transform.centerY - dx * sin + dy * cos
  };
}

function pointInPolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const intersects = ((yi > y) !== (yj > y)) &&
      (x < ((xj - xi) * (y - yi)) / ((yj - yi) || Number.EPSILON) + xi);
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Test a tap against the visible sprite silhouette in world-tile coordinates.
 * The renderer centres each atlas cell in the stored footprint at 96% of its dimensions.
 */
export function isPointInBuildingSpriteHitbox(type, worldX, worldY, buildingX, buildingY, buildingW = 1, buildingH = 1, dir = { dx: 1, dy: 0 }) {
  const shapes = SILHOUETTES[type];
  if (!shapes) return null;
  const transform = getSpriteTransform(type, buildingX, buildingY, buildingW, buildingH, dir);
  const local = toUnrotatedWorldPoint(worldX, worldY, transform);
  const cellSize = transform.cellSize || 400;
  const spriteX = ((local.x - transform.x) / transform.width) * cellSize;
  const spriteY = ((local.y - transform.y) / transform.height) * cellSize;
  return shapes.some((polygon) => pointInPolygon(spriteX, spriteY, polygon));
}

export function getBuildingSpriteHitboxTypes() {
  return Object.keys(SILHOUETTES);
}


function distanceToSegmentSquared(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared <= Number.EPSILON) return (px - ax) ** 2 + (py - ay) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  const nearestX = ax + t * dx;
  const nearestY = ay + t * dy;
  return (px - nearestX) ** 2 + (py - nearestY) ** 2;
}

/**
 * Physical collision follows the solid sprite silhouette, not its decorative
 * ground platform. The radius is expressed in world tiles.
 * Returns null for buildings without an authored sprite collision profile.
 */
export function isCircleOverlappingBuildingSprite(type, worldX, worldY, radius, buildingX, buildingY, buildingW = 1, buildingH = 1, dir = { dx: 1, dy: 0 }) {
  const shapes = SILHOUETTES[type];
  if (!shapes) return null;
  const transform = getSpriteTransform(type, buildingX, buildingY, buildingW, buildingH, dir);
  const local = toUnrotatedWorldPoint(worldX, worldY, transform);
  const cellSize = transform.cellSize || 400;
  const scaleX = cellSize / transform.width;
  const scaleY = cellSize / transform.height;
  const spriteX = (local.x - transform.x) * scaleX;
  const spriteY = (local.y - transform.y) * scaleY;
  const spriteRadius = Math.max(0, Number(radius) || 0) * Math.max(scaleX, scaleY);

  // The final polygon is the decorative platform used for selection only.
  const solidShapes = shapes.slice(0, -1);
  return solidShapes.some((polygon) => {
    if (pointInPolygon(spriteX, spriteY, polygon)) return true;
    const limit = spriteRadius * spriteRadius;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      if (distanceToSegmentSquared(spriteX, spriteY, a[0], a[1], b[0], b[1]) <= limit) return true;
    }
    return false;
  });
}
