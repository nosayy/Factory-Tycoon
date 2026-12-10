import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const guide = await readFile(new URL("../Ui/guide.js", import.meta.url), "utf8");
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("colony guide explains the current mobile and keyboard controls", () => {
  assert.match(guide, /ťuknutím na voľné miesto mapy zadáš pohyb/);
  assert.match(guide, /R otočí stavbu, Enter ju potvrdí/);
  assert.match(guide, /AKCIU \\(E\\) alebo medzerník/);
});

test("guide documents fog-aware minimap and non-automatic waypoint behavior", () => {
  assert.match(guide, /id: "map", tab: "Mapa a hmla"/);
  assert.match(guide, /Neobjavené oblasti zostávajú skryté/);
  assert.match(guide, /nie automatický presun/);
});

test("guide explains direct building details and selling from backpack", () => {
  assert.match(guide, /Ťukni priamo na umiestnenú budovu a otvorí sa jej detail/);
  assert.match(guide, /z osobného batoha a potvrď PREDAŤ/);
});

test("initial guide progress matches the current section count", () => {
  const sectionCount = (guide.match(/\n    id: "/g) || []).length;
  assert.equal(sectionCount, 11);
  assert.match(html, new RegExp(`id="guide-progress">01 / ${sectionCount}</span>`));
});
