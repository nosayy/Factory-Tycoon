import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState } from "../Core/state.js";
import { discoverRuin } from "../Core/simulation.js";

test("ruins are discovered once and grant their configured credits", () => {
  const state = createInitialState();
  const ruin = state.ruins.find((item) => item.id === "ruin_rust_archive");
  state.player.x = ruin.x + 0.5;
  state.player.y = ruin.y + 0.5;
  const before = state.credits;

  assert.equal(discoverRuin(state, ruin.id), true);
  assert.equal(ruin.discovered, true);
  assert.equal(state.credits, before + ruin.rewardCredits);
  assert.equal(state.hub.storage.iron_plate, 2);
  assert.match(state.statusMessage, /Archív prvej kolónie/);
  assert.match(state.statusMessage, /HUB: \+2× Konštrukčný plát/);
  assert.equal(discoverRuin(state, ruin.id), false);
  assert.equal(state.credits, before + ruin.rewardCredits);
  assert.equal(state.hub.storage.iron_plate, 2);
});

test("ruins cannot be discovered from far away or inside locked sectors", () => {
  const state = createInitialState();
  const archive = state.ruins.find((item) => item.id === "ruin_rust_archive");
  assert.equal(discoverRuin(state, archive.id), false);

  const copper = state.ruins.find((item) => item.id === "ruin_copper_relay");
  state.player.x = copper.x + 0.5;
  state.player.y = copper.y + 0.5;
  assert.equal(discoverRuin(state, copper.id), false);
  assert.equal(copper.discovered, false);

  state.zones.find((zone) => zone.id === "east_copper_zone").unlocked = true;
  assert.equal(discoverRuin(state, copper.id), true);
});
