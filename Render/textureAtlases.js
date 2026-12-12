/**
 * Shared source layout for authored sprite atlases.
 * Cell coordinates are expressed in source pixels, never screen pixels.
 */
export const TEXTURE_ATLASES = Object.freeze({
  decorations: Object.freeze({ src: "../Assets/biome-decoration-atlas.svg?v=biome-clean-v3", columns: 15, rows: 1, cellWidth: 128, cellHeight: 128, count: 15 }),
  industrialDecorations: Object.freeze({ src: "../Assets/industrial-decoration-atlas.svg?v=industrial-clean-v2", columns: 5, rows: 1, cellWidth: 128, cellHeight: 128, count: 5 }),
  characters: Object.freeze({ src: "../Assets/character-sprite-atlas.svg?v=character-clean-v5", columns: 4, rows: 9, cellWidth: 128, cellHeight: 160, count: 36 }),
  drones: Object.freeze({ src: "../Assets/drone-sprite-atlas.svg?v=drone-clean-v2", columns: 4, rows: 9, cellWidth: 128, cellHeight: 160, count: 36 }),
  ruins: Object.freeze({ src: "../Assets/ruin-landmark-atlas.svg?v=ruins-clean-v3", columns: 5, rows: 1, cellWidth: 160, cellHeight: 160, count: 5 }),
  resources: Object.freeze({ src: "../Assets/resource-deposit-atlas.svg?v=deposit-clean-v2", columns: 15, rows: 1, cellWidth: 128, cellHeight: 128, count: 15 }),
  items: Object.freeze({ src: "../Assets/item-sprite-atlas.svg?v=item-clean-v3", columns: 5, rows: 8, cellWidth: 160, cellHeight: 160, count: 37 }),
  terrain: Object.freeze({ src: "../Assets/biome-terrain-atlas.svg", columns: 5, rows: 1, cellWidth: 256, cellHeight: 256, count: 5 }),
  buildings: Object.freeze({
    src: "../Assets/building-atlas.svg?v=unified-isometric-v6",
    columns: 3,
    rows: 5,
    cellWidth: 400,
    cellHeight: 400,
    count: 15
  }),
  specialStructures: Object.freeze({
    src: "../Assets/special-structure-atlas.svg?v=facility-iso-v2",
    columns: 4,
    rows: 3,
    cellWidth: 320,
    cellHeight: 320,
    count: 12
  })
});

export function getAtlasCellRect(atlas, index) {
  const columns = Math.floor(Number(atlas?.columns));
  const rows = Math.floor(Number(atlas?.rows));
  const cellWidth = Number(atlas?.cellWidth);
  const cellHeight = Number(atlas?.cellHeight);
  const cellIndex = Number(index);
  const count = Number.isFinite(Number(atlas?.count))
    ? Math.max(0, Math.floor(Number(atlas.count)))
    : columns * rows;

  if (!Number.isInteger(columns) || columns < 1 ||
      !Number.isInteger(rows) || rows < 1 ||
      !Number.isFinite(cellWidth) || cellWidth <= 0 ||
      !Number.isFinite(cellHeight) || cellHeight <= 0 ||
      !Number.isInteger(cellIndex) || cellIndex < 0 || cellIndex >= count ||
      cellIndex >= columns * rows) return null;

  return {
    x: (cellIndex % columns) * cellWidth,
    y: Math.floor(cellIndex / columns) * cellHeight,
    width: cellWidth,
    height: cellHeight
  };
}
