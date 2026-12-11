const SPECIAL_STRUCTURE_BOUNDS = Object.freeze({
  furnaceSite: Object.freeze({ x: -0.04, y: 0.44, width: 0.08, height: 1.58 }),
  launchPad: Object.freeze({ x: -0.02, y: 0.44, width: 0.04, height: 1.58 }),
  expeditionPad: Object.freeze({ x: 0, y: 0.44, width: 0, height: 1.58 }),
  marketPost: Object.freeze({ x: 0, y: 0.44, width: 0, height: 1.58 })
});

export function getSpecialStructureTileBounds(type, rect) {
  const profile = SPECIAL_STRUCTURE_BOUNDS[type];
  if (!profile || !rect) return null;
  const x = Number(rect.x) || 0;
  const y = Number(rect.y) || 0;
  const width = Math.max(1, Number(rect.w) || 1);
  return {
    x: x + profile.x,
    y: y + profile.y,
    width: width + profile.width,
    height: profile.height,
    baselineY: y + profile.y + profile.height
  };
}
