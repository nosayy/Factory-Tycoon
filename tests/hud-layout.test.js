import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../style.css", import.meta.url), "utf8");
const finalLayoutStart = css.lastIndexOf("/* HUD CASCADE RECONCILIATION");
const finalLayout = css.slice(finalLayoutStart);

test("final HUD cascade uses a grid for quick-access controls", () => {
  assert.ok(finalLayoutStart >= 0, "final HUD cascade block exists");
  assert.match(finalLayout, /#hud-controls\s*\{[^}]*display:\s*grid/s);
  assert.match(finalLayout, /#hud-controls\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/s);
  assert.match(finalLayout, /#btn-backpack\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/s);
});

test("HUD has explicit phone portrait and landscape geometry", () => {
  assert.match(finalLayout, /@media\s*\(max-width:\s*699px\)[\s\S]*?#hud-controls\s*\{[^}]*bottom:/);
  assert.match(finalLayout, /@media\s*\(max-width:\s*699px\)\s*and\s*\(orientation:\s*landscape\)[\s\S]*?#hud-controls\s*\{[^}]*top:/);
  assert.match(finalLayout, /@media\s*\(max-height:\s*460px\)\s*and\s*\(orientation:\s*landscape\)/);
});


test("minimap is permanently pinned in the upper-right without a quick-access toggle", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const minimap = await readFile(new URL("../Ui/minimap.js", import.meta.url), "utf8");
  const orbital = await readFile(new URL("../Ui/orbital-command-hud.css", import.meta.url), "utf8");
  assert.doesNotMatch(html, /id="btn-minimap"/);
  assert.match(html, /id="btn-minimap-close"/);
  assert.match(css, /#minimap-panel\s*\{[^}]*top:\s*calc\(8px\s*\+\s*var\(--safe-top\)\)/s);
  assert.match(css, /#minimap-panel\s*\{[^}]*right:\s*calc\(8px\s*\+\s*var\(--safe-right\)\)/s);
  assert.match(css, /#minimap-panel\s*\{[^}]*z-index:\s*14/s);
  assert.match(css, /#minimap-panel\.hidden\s*\{\s*display:\s*none\s*!important;/);
  assert.doesNotMatch(css, /#minimap-panel\.hidden\s*\{\s*display:\s*flex\s*!important;/);
  assert.match(orbital, /body\[data-layout="phone-portrait"\] #minimap-panel:not\(\.expanded\)\s*\{[^}]*top:\s*calc\(92px\s*\+\s*var\(--safe-top\)\)[^}]*width:\s*112px/s);
  assert.match(orbital, /body\[data-layout="phone-portrait"\] #hud-controls\s*\{[^}]*top:\s*calc\(214px\s*\+\s*var\(--safe-top\)\)/s);
  assert.match(minimap, /if\(!open\)\s*\{setOpen\(true\);return;/);
  assert.match(minimap, /visibleTiles = open \? mapSize \/ mapZoom : Math\.min\(mapSize, 18\)/);
  assert.match(minimap, /setOpen\(false\)/);
  assert.match(minimap, /addEventListener\("wheel"/);
  assert.match(minimap, /pinchZoom\*d\/pinchDistance/);
});


test("AETHEL-4 HUD defines a compact tactical resource strip and separate build-mode presentation", () => {
  assert.match(css, /#hud-top[\s\S]*?height:42px/);
  assert.match(css, /body\.build-mode #hud-controls/);
  assert.match(css, /body\.build-mode #build-submenu/);
  assert.match(css, /\.task-collapse/);
  assert.match(css, /\.build-preview-card/);
});
