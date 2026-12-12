import test from "node:test";
import assert from "node:assert/strict";
import {getBiomeSurfaceProfile, getBiomeAtmosphereProfile, getBiomePropHighlight, getProductionMachineAccent, getBiomeLandmarkProfile, getHubVisualProfile, getMachineDetailProfile, getConveyorVisualProfile, getBeltMachineConnectionProfile, getBuildingSpriteIndex, getBuildingGroundApron, getDroneVisualProfile, getDroneFlightProfile, getRobotVisualProfile, getBotWorkVisualProfile, getRobotWorkAnimationProfile, getMachineAnimationProfile, getBeltItemVisualPosition, getBiomeSurfaceDetailProfile, getFogBoundaryProfile, getStormLightningProfile, getDepositVisualRadius, getRuinLandmarkScale, getBiomeDecorationClearanceTiles, shouldDrawBiomeFormation, getBiomeTransitionEdges, shouldDrawBiomeSurfaceDetail, getFurnaceConstructionStage, getLaunchModuleVisualStage, getCharacterVisualUnit, getDroneVisualDimensions, getAvatarFacingPose, getAvatarWalkMotion, getBiomeTerrainAtlasIndex, getResourceAtlasIndex, getRuinAtlasIndex, getBiomeDecorationAtlasIndex} from "../Render/renderer.js";

test("building foundations use one restrained footprint-aligned steel apron", () => {
  const apron = getBuildingGroundApron({
    type: "smelter", x: 4, y: 7, w: 2, h: 2
  }, 16);
  assert.deepEqual(apron, {
    group: "production",
    color: "#fb923c",
    x: 61.76,
    y: 109.76,
    width: 36.48,
    height: 36.48,
    margin: 2.24
  });
  assert.equal(getBuildingGroundApron({ type: "belt", x: 1, y: 1, w: 1, h: 1 }, 16), null);
  assert.equal(getBuildingGroundApron({ type: "smelter", x: 1, y: 1 }, 0), null);
});

test("avatar gait drives arms and legs along all eight facing directions", () => {
  const phase = Math.PI / 2;
  const directions = [
    [1, 0], [1, 1], [0, 1], [-1, 1],
    [-1, 0], [-1, -1], [0, -1], [1, -1]
  ];
  for (const [x, y] of directions) {
    const pose = getAvatarFacingPose(x, y);
    const motion = getAvatarWalkMotion(phase, pose, 10, true);
    assert.ok(Math.abs(motion.strideX) + Math.abs(motion.strideY) > 0);
    assert.ok(Math.abs(motion.armSwingX) + Math.abs(motion.armSwingY) > 0);
    assert.ok(Math.abs(motion.botArmSwingX) + Math.abs(motion.botArmSwingY) > 0);
    assert.ok(Math.abs(motion.strideX) <= 4.2 + 1e-9);
    assert.ok(Math.abs(motion.strideY) <= 2 + 1e-9);
  }
  const idle = getAvatarWalkMotion(phase, getAvatarFacingPose(0, -1), 10, true);
  assert.equal(getAvatarWalkMotion(0, getAvatarFacingPose(1, 0), 10).strideX, 0);
  assert.equal(idle.strideX, 0);
});

test("player, robots and drones keep consistent readable scale at mobile and desktop tile sizes", () => {
  assert.equal(getCharacterVisualUnit(16), 5.44);
  assert.equal(getCharacterVisualUnit(32), 10.88);
  assert.equal(getCharacterVisualUnit(0), 0.34);
  assert.equal(getCharacterVisualUnit(16, true), 4.7872);
  assert.equal(getCharacterVisualUnit(32, true), 9.5744);
  assert.ok(getCharacterVisualUnit(16, true) < getCharacterVisualUnit(16));
  assert.deepEqual(getDroneVisualDimensions(16), {
    bodyWidth: 4.8,
    bodyHeight: 3.2,
    rotorRadius: 1.2
  });
  assert.deepEqual(getDroneVisualDimensions(32), {
    bodyWidth: 9.6,
    bodyHeight: 6.4,
    rotorRadius: 2.4
  });
  assert.ok(getDroneVisualDimensions(16).bodyWidth < getCharacterVisualUnit(16));
});

test("starter furnace advances through its four visible construction stages", () => {
  assert.equal(getFurnaceConstructionStage({ deliveredIron: 0, deliveredCoal: 0, requiredIron: 4, requiredCoal: 2, completed: false }), 0);
  assert.equal(getFurnaceConstructionStage({ deliveredIron: 1, deliveredCoal: 0, requiredIron: 4, requiredCoal: 2, completed: false }), 1);
  assert.equal(getFurnaceConstructionStage({ deliveredIron: 2, deliveredCoal: 1, requiredIron: 4, requiredCoal: 2, completed: false }), 2);
  assert.equal(getFurnaceConstructionStage({ deliveredIron: 4, deliveredCoal: 2, requiredIron: 4, requiredCoal: 2, completed: true }), 3);
  assert.equal(getFurnaceConstructionStage({ deliveredIron: 99, deliveredCoal: 99, requiredIron: 4, requiredCoal: 2, completed: false }), 3 - 1,
    "full material delivery alone must not show the completed furnace before completion is confirmed");
});

test("starter launch module visual stage follows all four campaign phases", () => {
  assert.deepEqual([0, 1, 2, 3].map((phaseIndex) => getLaunchModuleVisualStage({ phaseIndex, completed: false })), [0, 1, 2, 3]);
  assert.equal(getLaunchModuleVisualStage({ phaseIndex: 3, completed: true }), 4);
  assert.equal(getLaunchModuleVisualStage({ phaseIndex: 99, completed: false }), 3);
  assert.equal(getLaunchModuleVisualStage({ phaseIndex: -5, completed: false }), 0);
});

test("each AETHEL-4 biome motif has a distinct terrain material palette", () => {
  const motifs = ["strata", "dune", "crystal", "mire", "lava"];
  const profiles = motifs.map((motif) => getBiomeSurfaceProfile(motif));
  assert.equal(new Set(profiles.map((profile) => profile.highlight)).size, motifs.length);
  assert.equal(new Set(profiles.map((profile) => profile.grain)).size, motifs.length);
  assert.ok(profiles.every((profile) => profile.shadow.startsWith("rgba(")));
});


test("each biome has a distinct deterministic terrain detail language", () => {
  const motifs = ["strata", "dune", "crystal", "mire", "lava"];
  const profiles = motifs.map(getBiomeSurfaceDetailProfile);
  assert.deepEqual(profiles.map((profile) => profile.pattern), ["bands", "ripple", "facets", "reeds", "fissures"]);
  assert.equal(new Set(profiles.map((profile) => profile.accent)).size, motifs.length);
  assert.ok(profiles.every((profile) => profile.density > 0 && profile.density < 1));
  assert.deepEqual(getBiomeSurfaceDetailProfile("unknown"), getBiomeSurfaceDetailProfile("strata"));
});

test("unknown terrain motifs safely fall back to the rustlands material profile", () => {
  assert.deepEqual(getBiomeSurfaceProfile("unknown"), getBiomeSurfaceProfile("strata"));
  assert.deepEqual(getBiomeSurfaceProfile(undefined), getBiomeSurfaceProfile("strata"));
});

test("Fog of War frontiers inherit distinct colors from all five biomes", () => {
  const biomes = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"];
  const profiles = biomes.map(getFogBoundaryProfile);
  assert.equal(new Set(profiles.map((profile) => profile.edge)).size, biomes.length);
  assert.equal(new Set(profiles.map((profile) => profile.glow)).size, biomes.length);
  assert.ok(profiles.every((profile) => profile.edge.startsWith("rgba(") && profile.glow.startsWith("rgba(")));
  assert.deepEqual(getFogBoundaryProfile("unknown"), getFogBoundaryProfile("rustlands"));
});

test("each biome has a distinct ambient glow and haze profile", () => {
  const biomes = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"];
  const profiles = biomes.map((biome) => getBiomeAtmosphereProfile(biome));
  assert.equal(new Set(profiles.map((profile) => profile.glow)).size, biomes.length);
  assert.equal(new Set(profiles.map((profile) => profile.haze)).size, biomes.length);
});

test("each biome prop uses a distinct highlight material", () => {
  const motifs = ["strata", "dune", "crystal", "mire", "lava"];
  const highlights = motifs.map((motif) => getBiomePropHighlight(motif));
  assert.equal(new Set(highlights).size, motifs.length);
  assert.equal(getBiomePropHighlight("unknown"), getBiomePropHighlight("strata"));
});

test("production machine classes have distinct readable accent materials", () => {
  const types = ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"];
  const accents = types.map((type) => getProductionMachineAccent(type));
  assert.equal(new Set(accents).size, types.length);
  assert.equal(getProductionMachineAccent("unknown"), "#94a3b8");
});

test("HUB visual profile defines readable industrial shell and lighting", () => {
  const profile = getHubVisualProfile();
  assert.ok(profile.shell && profile.deck && profile.edge && profile.glass && profile.core && profile.accent);
  assert.notEqual(profile.shell, profile.deck);
  assert.notEqual(profile.edge, profile.accent);
});

test("five biome landmarks have distinct grounded lighting profiles", () => {
  const motifs = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"];
  const profiles = motifs.map(getBiomeLandmarkProfile);
  assert.equal(new Set(profiles.map((profile) => profile.edge)).size, 5);
  assert.equal(new Set(profiles.map((profile) => profile.glow)).size, 5);
  assert.equal(new Set(profiles.map((profile) => profile.base)).size, 5);
  assert.equal(getBiomeLandmarkProfile("unknown").edge, getBiomeLandmarkProfile("rustlands").edge);
});


test("production machines have distinct readable casing detail profiles", () => {
  const types = ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"];
  const profiles = types.map((type) => getMachineDetailProfile(type));
  assert.equal(new Set(profiles.map((profile) => profile.panel)).size, types.length);
  assert.equal(new Set(profiles.map((profile) => profile.trim)).size, types.length);
  for (const profile of profiles) {
    assert.ok(profile.panel && profile.trim && profile.warning);
  }
  assert.notEqual(getMachineDetailProfile("unknown").panel, "");
});

test("conveyor machine couplings only appear at real production ports", () => {
  const miner = { id: "miner", type: "miner", x: 2, y: 2, w: 2, h: 2, dir: { dx: 1, dy: 0 } };
  const beltFromMiner = { id: "belt-from-miner", type: "belt", x: 4, y: 3, dir: { dx: 1, dy: 0 } };
  assert.deepEqual(getBeltMachineConnectionProfile(beltFromMiner, [miner, beltFromMiner]), {
    input: true, output: false
  });

  const smelter = { id: "smelter", type: "smelter", x: 6, y: 2, w: 2, h: 2, dir: { dx: 1, dy: 0 } };
  const beltToSmelter = { id: "belt-to-smelter", type: "belt", x: 5, y: 2, dir: { dx: 1, dy: 0 } };
  assert.deepEqual(getBeltMachineConnectionProfile(beltToSmelter, [smelter, beltToSmelter]), {
    input: false, output: true
  });

  const rotatedSmelter = { id: "rotated-smelter", type: "smelter", x: 10, y: 4, w: 2, h: 2, dir: { dx: 0, dy: 1 } };
  const verticalBelt = { id: "vertical-belt", type: "belt", x: 10, y: 3, dir: { dx: 0, dy: 1 } };
  assert.deepEqual(getBeltMachineConnectionProfile(verticalBelt, [rotatedSmelter, verticalBelt]), {
    input: false, output: true
  });

  const unrelatedBelt = { id: "unrelated", type: "belt", x: 0, y: 0, dir: { dx: 1, dy: 0 } };
  assert.deepEqual(getBeltMachineConnectionProfile(unrelatedBelt, [miner, smelter, unrelatedBelt]), {
    input: false, output: false
  });
});

test("conveyor cargo stays within its tile and follows all four belt directions", () => {
  const cases = [
    [{ x: 2, y: 3, dir: { dx: 1, dy: 0 } }, { x: 48, y: 56 }],
    [{ x: 2, y: 3, dir: { dx: -1, dy: 0 } }, { x: 32, y: 56 }],
    [{ x: 2, y: 3, dir: { dx: 0, dy: 1 } }, { x: 40, y: 64 }],
    [{ x: 2, y: 3, dir: { dx: 0, dy: -1 } }, { x: 40, y: 48 }]
  ];
  for (const [belt, expected] of cases) {
    const position = getBeltItemVisualPosition({ type: "belt", ...belt }, { id: "iron_ore", progress: 1 }, 16);
    assert.deepEqual({ x: position.x, y: position.y }, expected);
  }
  assert.equal(getBeltItemVisualPosition({ type: "belt", x: 1, y: 1, dir: { dx: 1, dy: 0 } }, { progress: 3 }, 16).progress, 1);
  assert.equal(getBeltItemVisualPosition({ type: "belt", x: 1, y: 1, dir: { dx: 1, dy: 0 } }, { progress: -2 }, 16).progress, 0);
  assert.equal(getBeltItemVisualPosition({ type: "belt", x: 1, y: 1, dir: { dx: 1, dy: 1 } }, { progress: 0.5 }, 16), null);
  assert.equal(getBeltItemVisualPosition({ type: "belt", x: 1, y: 1 }, { progress: NaN }, 16).progress, 0.5);
  assert.equal(getBeltItemVisualPosition(null, { progress: 0.5 }, 16), null);
});

test("conveyor visual profile separates the moving lane from its rails and rollers", () => {
  const profile = getConveyorVisualProfile();
  assert.ok(profile.bed && profile.frame && profile.lane && profile.rail && profile.roller && profile.motion && profile.accent);
  assert.notEqual(profile.bed, profile.frame);
  assert.notEqual(profile.frame, profile.lane);
  assert.notEqual(profile.rail, profile.lane);
  assert.notEqual(profile.roller, profile.motion);
  assert.notEqual(profile.accent, profile.bed);
  assert.equal(profile.rail, "#718596");
  assert.equal(profile.accent, "#d6a64b");
});

test("authored isometric sprite atlas maps the first building family to stable cells", () => {
  assert.equal(getBuildingSpriteIndex("hub"), 0);
  assert.equal(getBuildingSpriteIndex("miner"), 1);
  assert.equal(getBuildingSpriteIndex("smelter"), 2);
  assert.equal(getBuildingSpriteIndex("generator"), 3);
  assert.equal(getBuildingSpriteIndex("nuclear_reactor"), 12);
  assert.equal(getBuildingSpriteIndex("splitter"), 13);
  assert.equal(getBuildingSpriteIndex("merger"), 14);
  assert.equal(getBuildingSpriteIndex("refinery"), 4);
  assert.equal(getBuildingSpriteIndex("assembler"), 5);
  assert.equal(getBuildingSpriteIndex("belt"), null);
});


test("drone flight profile distinguishes takeoff, cruise, landing and return visuals", () => {
  const from = { x: 2, y: 3 };
  const to = { x: 12, y: 8 };
  const takeoff = getDroneFlightProfile(from, to, 0.08, "outbound");
  const cruise = getDroneFlightProfile(from, to, 0.5, "outbound");
  const landing = getDroneFlightProfile(from, to, 0.92, "returning");
  const docked = getDroneFlightProfile(from, to, 1, "returning");
  assert.equal(takeoff.stage, "takeoff");
  assert.equal(cruise.stage, "cruise");
  assert.equal(landing.stage, "landing");
  assert.equal(landing.phase, "returning");
  assert.equal(docked.stage, "landing");
  assert.equal(docked.docked, true);
  assert.ok(cruise.altitude > takeoff.altitude);
  assert.ok(cruise.shadowOpacity < takeoff.shadowOpacity);
  assert.ok(cruise.shadowScale > takeoff.shadowScale);
  assert.equal(cruise.rotorSpeed, 22);
  assert.equal(landing.rotorSpeed, 17);
  assert.equal(takeoff.bobScale, 0.45);
  assert.equal(cruise.bobScale, 1);
  assert.equal(getDroneFlightProfile(from, to, -1).progress, 0);
  assert.equal(getDroneFlightProfile(from, to, 2).progress, 1);
});

test("drone visual profiles distinguish repair, supply and logistics roles", () => {
  assert.deepEqual(getDroneVisualProfile("repair"), { color: "#67e8f9", shell: "#075985", task: "repair", cargo: false });
  assert.deepEqual(getDroneVisualProfile("supply"), { color: "#86efac", shell: "#166534", task: "supply", cargo: true });
  assert.deepEqual(getDroneVisualProfile("logistics"), { color: "#fbbf24", shell: "#854d0e", task: "logistics", cargo: true });
});


test("robot worker professions have distinct readable armor and tool profiles", () => {
  const professions = ["botanist", "miner", "technician", "engineer", "logistician", "scout", "medic", "entertainer"];
  const profiles = professions.map(getRobotVisualProfile);
  assert.equal(new Set(profiles.map((profile) => profile.accent)).size, professions.length);
  assert.equal(new Set(profiles.map((profile) => profile.panel)).size, professions.length);
  assert.equal(new Set(profiles.map((profile) => profile.tool)).size, professions.length);
  assert.ok(profiles.every((profile) => typeof profile.tool === "string" && profile.tool.length > 0));
  assert.deepEqual(getRobotVisualProfile("unknown"), { accent: "#cbd5e1", panel: "#334155", tool: "utility" });
});



test("robot work tools animate only while working and match the assigned task", () => {
  const cases = [
    [{ task: "extract", tool: "drill" }, "drill"],
    [{ task: "process", tool: "wrench" }, "wrench"],
    [{ task: "tend", tool: "scanner" }, "scanner"],
    [{ task: "medical", tool: "scanner" }, "scanner"]
  ];
  for (const [profile, expectedTool] of cases) {
    const motion = getRobotWorkAnimationProfile(profile, 0.25);
    assert.equal(motion.active, true);
    assert.equal(motion.tool, expectedTool);
    assert.ok(Number.isFinite(motion.rotation));
    assert.ok(motion.reach > 0);
    assert.ok(motion.pulse >= 0 && motion.pulse <= 1);
  }
  assert.deepEqual(getRobotWorkAnimationProfile(null, 1), {
    active: false, tool: null, rotation: 0, reach: 0, pulse: 0
  });
  assert.deepEqual(getRobotWorkAnimationProfile({}, 1), {
    active: false, tool: null, rotation: 0, reach: 0, pulse: 0
  });
});

test("robot workers receive distinct visual task profiles for their workplace", () => {
  assert.deepEqual(getBotWorkVisualProfile("miner", "miner"), { task: "extract", color: "#fbbf24", tool: "drill" });
  assert.deepEqual(getBotWorkVisualProfile("technician", "refinery"), { task: "process", color: "#fb923c", tool: "wrench" });
  assert.deepEqual(getBotWorkVisualProfile("engineer", "assembler"), { task: "assemble", color: "#c4b5fd", tool: "wrench" });
  assert.deepEqual(getBotWorkVisualProfile("botanist", "greenhouse"), { task: "tend", color: "#86efac", tool: "scanner" });
  assert.deepEqual(getBotWorkVisualProfile("medic", "clinic"), { task: "medical", color: "#fda4af", tool: "scanner" });
  assert.equal(getBotWorkVisualProfile("scout", "recreation_hub").task, "service");
  assert.deepEqual(getBotWorkVisualProfile("technician", "storage"), { task: "service", color: "#67e8f9", tool: "scanner" });
  assert.equal(getBotWorkVisualProfile("botanist", null).task, "tend");
});


test("atlas production machines have distinct animated work mechanisms", () => {
  const types = ["miner", "generator", "smelter", "refinery", "assembler", "nuclear_reactor"];
  const profiles = types.map(getMachineAnimationProfile);
  assert.equal(new Set(profiles.map((profile) => profile.motion)).size, types.length);
  assert.equal(new Set(profiles.map((profile) => profile.color)).size, types.length);
  assert.ok(profiles.every((profile) => profile.speed > 0));
  assert.equal(getMachineAnimationProfile("unknown").motion, "idle");
});

test("storm lightning has deterministic timed flashes and safe fallback timing", () => {
  const peak = getStormLightningProfile(2.31);
  assert.equal(peak.flash, 1);
  assert.ok(peak.strikeX >= 0.24 && peak.strikeX <= 0.76);
  assert.equal(getStormLightningProfile(2.31).strikeX, peak.strikeX);
  assert.equal(getStormLightningProfile(0).flash, 0);
  assert.equal(getStormLightningProfile(Number.NaN).flash, 0);
  assert.equal(getStormLightningProfile(-10).flash, 0);
  assert.ok(getStormLightningProfile(2.62).flash > 0);
});


test("building atlas sprites fill their complete rotated footprint bounds", async () => {
  const { getBuildingSpriteBounds } = await import("../Render/renderer.js");
  const one = getBuildingSpriteBounds(32, { w: 1, h: 1 });
  assert.deepEqual(one, { x: 0.6400000000000006, y: 0.6400000000000006, width: 30.72, height: 30.72 });
  const two = getBuildingSpriteBounds(32, { w: 2, h: 2 });
  assert.equal(two.width, 61.44);
  assert.equal(two.height, 61.44);
  assert.ok(two.x > 0 && two.x < 32);
  assert.ok(two.y > 0 && two.y < 32);
  const rotated = getBuildingSpriteBounds(32, { w: 2, h: 1 });
  assert.equal(rotated.width, 61.44);
  assert.equal(rotated.height, 30.72);
  const { getBuildingAtlasSpriteTransform } = await import("../Render/renderer.js");
  const vertical = getBuildingAtlasSpriteTransform(
    32, { w: 1, h: 2 }, { w: 2, h: 1 }, { dx: 0, dy: 1 }
  );
  assert.equal(vertical.angle, Math.PI / 2);
  assert.equal(vertical.centerX, 16);
  assert.equal(vertical.centerY, 32);
  assert.equal(vertical.width, 61.44);
  assert.equal(vertical.height, 30.72);
  const horizontal = getBuildingAtlasSpriteTransform(
    32, { w: 2, h: 1 }, { w: 2, h: 1 }, { dx: 1, dy: 0 }
  );
  assert.equal(horizontal.angle, 0);
  assert.equal(horizontal.centerX, 32);
  assert.equal(horizontal.centerY, 16);
});


test("ore deposits remain readable without overpowering a tile", () => {
  assert.equal(getDepositVisualRadius(32, 1), 32 * 0.235 * 0.84);
  assert.equal(getDepositVisualRadius(32, 2), 32 * 0.235);
  assert.equal(getDepositVisualRadius(32, 3), 32 * 0.235 * 1.16);
  assert.ok(getDepositVisualRadius(32, 3) < 32 * 0.42);
  assert.equal(getDepositVisualRadius(0, 0), 0.235 * 0.84);
});

test("ruin landmark silhouette is slightly larger than its ground tile", () => {
  assert.equal(getRuinLandmarkScale(32), 34.56);
  assert.equal(getRuinLandmarkScale(16), 17.28);
  assert.equal(getRuinLandmarkScale(0), 1.08);
});


test("biome decoration clearance protects resource deposits and ruin silhouettes", () => {
  const clearance = getBiomeDecorationClearanceTiles(
    [
      { item: "iron_ore", x: 8, y: 10 },
      { item: "oil", x: 20, y: 20 }
    ],
    [{ x: 30, y: 30 }]
  );

  assert.ok(clearance.has("8,10"));
  assert.ok(clearance.has("9,10"));
  assert.ok(clearance.has("20,22"), "oil gets a slightly wider visual clearance");
  assert.ok(clearance.has("30,28"), "ruins keep a clear two-tile visual approach");
  assert.equal(clearance.has("12,10"), false);
  assert.equal(clearance.has("24,20"), false);
});

test("biome decoration clearance ignores malformed landmark coordinates", () => {
  const clearance = getBiomeDecorationClearanceTiles(
    [{ item: "iron_ore", x: Number.NaN, y: 2 }],
    [{ x: "invalid", y: 3 }]
  );
  assert.equal(clearance.size, 0);
});


test("large biome formations remain visible at normal mobile zoom without cluttering landmarks", () => {
  assert.equal(shouldDrawBiomeFormation(16, 0), true);
  assert.equal(shouldDrawBiomeFormation(20, 0), true);
  assert.equal(shouldDrawBiomeFormation(15.99, 0), false);
  assert.equal(shouldDrawBiomeFormation(32, 1), false);
  assert.equal(shouldDrawBiomeFormation(32, 0, true), false);
  assert.equal(shouldDrawBiomeFormation(32, 0, false, true), false);
  assert.equal(shouldDrawBiomeFormation(Number.NaN, 0), false);
});


test("biome transitions are drawn only on real neighboring biome boundaries", () => {
  assert.deepEqual(
    getBiomeTransitionEdges("rustlands", {
      north: "rustlands",
      east: "copper_dunes",
      south: null,
      west: "silicon_highlands"
    }),
    ["east", "west"]
  );
  assert.deepEqual(
    getBiomeTransitionEdges("volcanic_rift", {
      north: "carbon_basin",
      east: "copper_dunes",
      south: "silicon_highlands",
      west: "rustlands"
    }),
    ["north", "east", "south", "west"]
  );
  assert.deepEqual(getBiomeTransitionEdges("carbon_basin", {}), []);
  assert.deepEqual(getBiomeTransitionEdges("", { east: "rustlands" }), []);
});


test("distinct biome ground signatures remain visible at normal mobile zoom", () => {
  assert.equal(shouldDrawBiomeSurfaceDetail(16), true);
  assert.equal(shouldDrawBiomeSurfaceDetail(20), true);
  assert.equal(shouldDrawBiomeSurfaceDetail(25.99), true);
  assert.equal(shouldDrawBiomeSurfaceDetail(15.99), false);
  assert.equal(shouldDrawBiomeSurfaceDetail(Number.NaN), false);
  assert.equal(shouldDrawBiomeSurfaceDetail(Number.POSITIVE_INFINITY), false);
});


test("five biome motifs map to distinct authored terrain atlas cells", () => {
  assert.deepEqual(
    ["strata", "dune", "crystal", "mire", "lava"].map(getBiomeTerrainAtlasIndex),
    [0, 1, 2, 3, 4]
  );
  assert.equal(getBiomeTerrainAtlasIndex("unknown"), 0);
});


test("resource deposits map to stable authored atlas cells", () => {
  assert.deepEqual(
    ["iron_ore", "copper_ore", "silicon_ore", "oil", "coal", "titanium", "nickel_ore", "malachite", "prism_shard", "sulfur_crystal", "geothermal_core", "crystal", "uranium", "crystal_core"].map(getResourceAtlasIndex),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
  );
  assert.equal(getResourceAtlasIndex("unknown_resource"), 14);
});


test("each authored biome ruin uses its own landmark atlas cell", () => {
  assert.deepEqual(
    ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"].map(getRuinAtlasIndex),
    [0, 1, 2, 3, 4]
  );
  assert.equal(getRuinAtlasIndex("unknown_biome"), 0);
});


test("five biome decoration atlas cells are distinct and deterministic", () => {
  assert.deepEqual(
    ["strata", "dune", "crystal", "mire", "lava"].map((motif) => getBiomeDecorationAtlasIndex(motif)),
    [0, 3, 6, 9, 12]
  );
  assert.deepEqual(
    [0, 1, 2].map((variant) => getBiomeDecorationAtlasIndex("crystal", variant)),
    [6, 7, 8]
  );
  assert.equal(getBiomeDecorationAtlasIndex("unknown"), 0);
});
