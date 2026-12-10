import test from "node:test";
import { revealBiomeLandingTiles, isTileExplored } from "../Core/simulation.js";
import assert from "node:assert/strict";
import {
  BIOME_DISCOVERY_ORDER,
  BIOME_DISCOVERY_STORIES,
  getBiomeDiscoveryStory,
  getBiomeDiscoveryStoryForZone,
  getBiomeDiscoveryClue,
  recordBiomeDiscoveryClue,
  getBiomeZoneDiscoveryRequirement,
  getBiomeZoneDiscoveryStatus,
  getBiomeZoneSignalProfile,
  createBiomeDiscoveryReveal
} from "../Data/biome-discovery.js";

test("discovery story covers all five AETHEL-4 biomes in campaign order", () => {
  assert.deepEqual(BIOME_DISCOVERY_ORDER, [
    "rustlands",
    "copper_dunes",
    "silicon_highlands",
    "carbon_basin",
    "volcanic_rift"
  ]);
  assert.deepEqual(Object.keys(BIOME_DISCOVERY_STORIES).sort(), [...BIOME_DISCOVERY_ORDER].sort());
});

test("each story connects existing ruin and expedition content", () => {
  for (const biomeId of BIOME_DISCOVERY_ORDER) {
    const story = getBiomeDiscoveryStory(biomeId);
    assert.ok(story.title);
    assert.ok(story.transmission);
    assert.ok(story.premise);
    assert.equal(story.clues.length, 2);
    assert.ok(story.clues.some((clue) => clue.source === "ruin"));
    assert.ok(story.clues.some((clue) => clue.source === "expedition"));
    assert.ok(story.clues.every((clue) => clue.sourceId));
    assert.ok(story.reveal.title);
    assert.ok(story.reveal.description);
  }
});

test("zone lookup maps only the intended biome discovery sectors", () => {
  assert.equal(getBiomeDiscoveryStoryForZone("start_zone").role, "prologue");
  assert.equal(getBiomeDiscoveryStoryForZone("east_copper_zone").id, "copper_dunes");
  assert.equal(getBiomeDiscoveryStoryForZone("north_silicon_zone").id, "silicon_highlands");
  assert.equal(getBiomeDiscoveryStoryForZone("west_coal_zone").id, "carbon_basin");
  assert.equal(getBiomeDiscoveryStoryForZone("deep_volcano_zone").id, "volcanic_rift");
  assert.equal(getBiomeDiscoveryStoryForZone("south_industrial_zone"), null);
  assert.equal(getBiomeDiscoveryStory("unknown_biome"), null);
});

test("ruin and expedition discoveries record their matching story clues once", () => {
  const state = { research: { biomeStoryClues: [] } };
  const ruinClue = recordBiomeDiscoveryClue(state, "rustlands", "ruin", "ruin_rust_archive");
  assert.equal(ruinClue.id, "rust_archive");
  assert.equal(state.research.biomeStoryClues.length, 1);

  assert.equal(recordBiomeDiscoveryClue(state, "rustlands", "ruin", "ruin_rust_archive"), null);
  const expeditionClue = recordBiomeDiscoveryClue(state, "copper_dunes", "expedition", "relay");
  assert.equal(expeditionClue.id, "copper_expedition");
  assert.deepEqual(state.research.biomeStoryClues, ["rust_archive", "copper_expedition"]);
  assert.equal(getBiomeDiscoveryClue("volcanic_rift", "expedition", "signal").id, "volcanic_signal");
  assert.equal(getBiomeDiscoveryClue("unknown", "ruin", "ruin_rust_archive"), null);
  assert.equal(getBiomeDiscoveryClue("rustlands", "expedition", "unknown"), null);
});

test("story clue progress survives save and load and ignores unknown legacy entries", async () => {
  const memory = new Map();
  globalThis.localStorage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key)
  };
  const { createInitialState, saveGame, loadGame, clearSave } = await import("../Core/state.js");
  const state = createInitialState();
  state.research.biomeStoryClues = ["rust_archive", "volcanic_signal", "unknown_legacy_clue"];
  assert.equal(saveGame(state), true);
  const loaded = loadGame();
  assert.ok(loaded);
  assert.deepEqual(loaded.research.biomeStoryClues, ["rust_archive", "volcanic_signal"]);
  clearSave();
  delete globalThis.localStorage;
});

test("story sector unlock creates a deterministic reveal event for the renderer", () => {
  const state = { environment: { elapsed: 42 } };
  const reveal = createBiomeDiscoveryReveal(state, "east_copper_zone");
  assert.equal(reveal.title, "Duny odpovedajú");
  assert.deepEqual(state.biomeDiscoveryReveal, {
    zoneId: "east_copper_zone",
    biomeId: "copper_dunes",
    startedAt: 42
  });
  assert.equal(createBiomeDiscoveryReveal(state, "south_industrial_zone"), null);
});

test("biome sectors require the previous biome's ruin and expedition clues", () => {
  const cases = [
    ["east_copper_zone", ["rust_archive", "rust_signal"]],
    ["north_silicon_zone", ["copper_relay", "copper_expedition"]],
    ["west_coal_zone", ["silicon_lab", "silicon_survey"]],
    ["deep_volcano_zone", ["carbon_pump", "carbon_expedition"]]
  ];
  for (const [zoneId, clueIds] of cases) {
    const requirement = getBiomeZoneDiscoveryRequirement(zoneId);
    assert.deepEqual(requirement.clueIds, clueIds);
    const state = { research: { biomeStoryClues: [clueIds[0]] } };
    const blocked = getBiomeZoneDiscoveryStatus(state, zoneId);
    assert.equal(blocked.ready, false);
    assert.deepEqual(blocked.missing, [clueIds[1]]);
    state.research.biomeStoryClues.push(clueIds[1]);
    const ready = getBiomeZoneDiscoveryStatus(state, zoneId);
    assert.equal(ready.ready, true);
    assert.deepEqual(ready.missing, []);
  }
});

test("ordinary same-biome expansion keeps its existing credit requirement", () => {
  assert.deepEqual(getBiomeZoneDiscoveryStatus({ research: {} }, "south_industrial_zone"), {
    required: false, ready: true, found: [], missing: []
  });
});

test("rustlands expedition clue points to the existing salvage mission", () => {
  assert.equal(getBiomeDiscoveryClue("rustlands", "expedition", "salvage").id, "rust_signal");
  assert.equal(getBiomeDiscoveryClue("rustlands", "expedition", "signal"), null);
});


test("sector signal grows with discovered clues without exposing locked content", () => {
  const state = { research: { biomeStoryClues: [] } };
  const initial = getBiomeZoneSignalProfile(state, "east_copper_zone");
  assert.equal(initial.found, 0);
  assert.equal(initial.total, 2);
  assert.equal(initial.ready, false);
  assert.equal(initial.label, "SLABÝ VZDIALENÝ SIGNÁL");

  state.research.biomeStoryClues.push("rust_archive");
  const partial = getBiomeZoneSignalProfile(state, "east_copper_zone");
  assert.equal(partial.found, 1);
  assert.equal(partial.strength, 0.5);
  assert.equal(partial.color, "#67e8f9");

  state.research.biomeStoryClues.push("rust_signal");
  const ready = getBiomeZoneSignalProfile(state, "east_copper_zone");
  assert.equal(ready.ready, true);
  assert.equal(ready.label, "SIGNÁL POTVRDENÝ");
  assert.equal(ready.color, "#86efac");
  assert.deepEqual(ready.missing, []);
  assert.equal(getBiomeZoneSignalProfile(state, "south_industrial_zone"), null);
});


test("new story sector reveals a small landing area but keeps the rest under fog", () => {
  const size = 20;
  const zone = { id: "east_copper_zone", unlocked: true, padX: 10, padY: 10, x1: 8, x2: 17, y1: 8, y2: 17 };
  const state = {
    mapSize: size,
    zones: [zone],
    exploredTiles: []
  };
  const revealed = revealBiomeLandingTiles(state, zone, 2.15);
  assert.ok(revealed > 0);
  assert.equal(isTileExplored(state, 10, 10), true);
  assert.equal(isTileExplored(state, 8, 8), false);
  assert.equal(isTileExplored(state, 15, 15), false);

  const lockedState = { mapSize: size, zones: [{ ...zone, unlocked: false }], exploredTiles: [] };
  assert.equal(revealBiomeLandingTiles(lockedState, lockedState.zones[0]), 0);
  assert.deepEqual(lockedState.exploredTiles, []);
});
