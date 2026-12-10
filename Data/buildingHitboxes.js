// Normalized silhouettes for the first authored isometric building sprites.
// Coordinates are in the 400x400 atlas cell; the platform diamond is shared.
const PLATFORM = [[200,188],[366,270],[200,378],[34,270]];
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
  ]
});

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
 * The renderer places each 400px atlas cell at x-0.48, y-0.86 with a 1.96x scale.
 */
export function isPointInBuildingSpriteHitbox(type, worldX, worldY, buildingX, buildingY) {
  const shapes = SILHOUETTES[type];
  if (!shapes) return null;
  const spriteX = ((worldX - (buildingX - 0.48)) / 1.96) * 400;
  const spriteY = ((worldY - (buildingY - 0.86)) / 1.96) * 400;
  return shapes.some((polygon) => pointInPolygon(spriteX, spriteY, polygon));
}

export function getBuildingSpriteHitboxTypes() {
  return Object.keys(SILHOUETTES);
}
