import test from "node:test";
import assert from "node:assert/strict";
import {
  getProductionMachineAccent,
  getConveyorVisualProfile,
  getMachineDetailProfile,
  getStormLightningProfile,
  getMachineAnimationProfile,
  getMinerExtractionVisualProfile,
  getMachineOperationalStatus,
  getLogisticsNodeVisualProfile
} from "../Render/machine-profiles.js";

test("machine profiles expose stable visual identities and safe fallbacks", () => {
  assert.equal(getProductionMachineAccent("smelter"), "#fb923c");
  assert.equal(getProductionMachineAccent("unknown"), "#94a3b8");
  assert.equal(getMachineDetailProfile("refinery").trim, "#fbbf24");
  assert.equal(getMachineAnimationProfile("unknown").motion, "idle");
  assert.equal(getConveyorVisualProfile().bed, "#182635");
  assert.deepEqual(getStormLightningProfile(0), getStormLightningProfile(0));
});

test("machine status and extraction profiles reflect disabled, waiting and active states", () => {
  assert.equal(getMachineOperationalStatus({}, { type: "miner", enabled: false }).id, "disabled");
  const deposit = { item: "iron_ore", richness: 2 };
  const miner = { type: "miner", x: 2, y: 3, timer: 0.5, bufferOut: 2, enabled: true };
  const extraction = getMinerExtractionVisualProfile(miner, deposit, 2);
  assert.equal(extraction.active, true);
  assert.equal(extraction.richness, 2);
  assert.equal(extraction.centerX, 2.5);
  assert.equal(getMinerExtractionVisualProfile({ type: "smelter" }, deposit), null);
});

test("logistics node profiles distinguish disabled and empty storage", () => {
  assert.equal(getLogisticsNodeVisualProfile({}, { type: "storage", enabled: false }).status, "DISABLED");
  const profile = getLogisticsNodeVisualProfile({ placedBuildings: [] }, {
    type: "storage", x: 1, y: 1, storage: {}, dir: { dx: 1, dy: 0 }
  });
  assert.equal(profile.status, "EMPTY");
  assert.equal(profile.fill, 0);
});
