import test from "node:test";
import assert from "node:assert/strict";
import {
  getFurnaceConstructionStage,
  getLaunchModuleVisualStage,
  getRuinDiscoverySignalProfile,
  getHubVisualProfile,
  getBuildingGroundApron
} from "../Render/structure-renderer.js";

test("furnace and launch structures expose all construction stages", () => {
  assert.equal(getFurnaceConstructionStage(null), 0);
  assert.equal(getFurnaceConstructionStage({ deliveredIron: 1 }), 1);
  assert.equal(getFurnaceConstructionStage({ deliveredIron: 3 }), 2);
  assert.equal(getFurnaceConstructionStage({ completed: true }), 3);
  assert.equal(getLaunchModuleVisualStage({ phaseIndex: 0 }), 0);
  assert.equal(getLaunchModuleVisualStage({ phaseIndex: 3 }), 3);
  assert.equal(getLaunchModuleVisualStage({ completed: true }), 4);
});

test("ruin and hub profiles are deterministic and building ground aprons remain footprint-aligned", () => {
  assert.equal(getRuinDiscoverySignalProfile(null), null);
  assert.deepEqual(getRuinDiscoverySignalProfile({ x: 2, y: 3 }, 4), getRuinDiscoverySignalProfile({ x: 2, y: 3 }, 4));
  assert.equal(getRuinDiscoverySignalProfile({ discovered: true }).color, "#67e8f9");
  assert.equal(getHubVisualProfile().shell, "#102b3c");
  const apron = getBuildingGroundApron({ type: "smelter", x: 2, y: 3, w: 2, h: 2 }, 16);
  assert.equal(apron.width, 36.48);
  assert.equal(apron.height, 36.48);
});
