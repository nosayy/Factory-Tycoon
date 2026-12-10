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
