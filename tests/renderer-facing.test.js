import test from "node:test";
import assert from "node:assert/strict";
import { getAvatarFacingPose, getSmoothedAvatarDirection, smoothAvatarFacingAngle, getColonistActivityProfile, getHubOperationalVisualProfile, getMachineAnimationProfile, getMachineOperationalStatus, getDroneFlightProfile, getDroneCargoVisualProfile, getDroneDockPoint, getDroneRoutePoints, getHubDockingVisualProfile, getHubDroneTrafficProfile, getHubPerimeterVisualProfile, getBuildingGroundIdentity, getBuildingGroundApron, getBiomeTransitionEdges, getBiomeVegetationProfile, getRuinDiscoverySignalProfile, getDepositVisualProfile, getMinerExtractionVisualProfile, getMinerConveyorLinkProfile, getBeltFlowVisualProfile, getBeltTurnProfile, getBeltItemVisualPosition, getMachineFlowVisualProfile, getMachineInputTransferVisualProfiles, getMachineOutputTransferVisualProfile, getLogisticsNodeVisualProfile, getLogisticsConnectionVisuals, getLogisticsTransferVisualProfile } from "../Render/renderer.js";

test("avatar facing resolves all eight movement directions", () => {
  const directions = [
    [1, 0], [1, 1], [0, 1], [-1, 1],
    [-1, 0], [-1, -1], [0, -1], [1, -1]
  ];
  const poses = directions.map(([x, y]) => getAvatarFacingPose(x, y));
  assert.equal(new Set(poses.map((pose) => `${pose.facingX.toFixed(3)},${pose.facingY.toFixed(3)}`)).size, 8);
});

test("left and upper-left facings mirror the upright character instead of rotating it", () => {
  assert.equal(getAvatarFacingPose(-1, 0).mirrorX, true);
  assert.equal(getAvatarFacingPose(-1, -1).mirrorX, true);
  assert.equal(getAvatarFacingPose(1, 0).mirrorX, false);
  assert.equal(getAvatarFacingPose(1, -1).mirrorX, false);
});

test("walking pose exposes horizontal and vertical gait components", () => {
  const horizontal = getAvatarFacingPose(1, 0);
  const vertical = getAvatarFacingPose(0, 1);
  const diagonal = getAvatarFacingPose(-1, 1);
  assert.ok(Math.abs(horizontal.horizontalWeight - 1) < 0.001);
  assert.ok(horizontal.verticalWeight < 0.001);
  assert.ok(vertical.horizontalWeight < 0.001);
  assert.ok(Math.abs(vertical.verticalWeight - 1) < 0.001);
  assert.ok(diagonal.horizontalWeight > 0.6 && diagonal.verticalWeight > 0.6);
});

test("back-facing pose suppresses the front visor and chest details", () => {
  const back = getAvatarFacingPose(0, -1);
  const front = getAvatarFacingPose(0, 1);
  assert.equal(back.backFacing, true);
  assert.ok(back.visorAlpha < 0.1);
  assert.ok(back.frontAlpha < 0.2);
  assert.equal(front.backFacing, false);
  assert.ok(Math.abs(front.visorAlpha - 0.9) < 0.001);
  assert.equal(front.frontAlpha, 1);
});

test("avatar turns through the shortest angular path across the wrap boundary", () => {
  const start = 350 * Math.PI / 180;
  const target = 10 * Math.PI / 180;
  const next = smoothAvatarFacingAngle(start, target, 1 / 60, 12);
  const moved = Math.atan2(Math.sin(next - start), Math.cos(next - start));
  assert.ok(moved > 0);
  assert.ok(moved < 20 * Math.PI / 180);
});

test("avatar facing interpolation is stable for paused or long frame gaps", () => {
  const current = 0;
  const target = Math.PI / 2;
  assert.equal(smoothAvatarFacingAngle(current, target, 0), current);
  const afterGap = smoothAvatarFacingAngle(current, target, 5);
  const afterNormalFrame = smoothAvatarFacingAngle(current, target, 0.1);
  assert.ok(Math.abs(afterGap - afterNormalFrame) < 0.000001);
});


test("idle characters preserve their last movement direction", () => {
  const character = {};
  const movedLeft = getSmoothedAvatarDirection(character, -1, 0, 1);
  assert.ok(movedLeft.x < -0.99);
  const idleLeft = getSmoothedAvatarDirection(character, 0, 0, 2);
  assert.ok(idleLeft.x < -0.99);
  assert.ok(Math.abs(idleLeft.y) < 0.001);

  // Turning remains deliberately eased; idle must preserve the intermediate
  // facing exactly rather than snapping to east or continuing to rotate.
  const turning = getSmoothedAvatarDirection(character, 0, -1, 2.1);
  assert.ok(turning.y < idleLeft.y);
  const idleTurning = getSmoothedAvatarDirection(character, 0, 0, 3);
  assert.ok(Math.abs(idleTurning.x - turning.x) < 0.001);
  assert.ok(Math.abs(idleTurning.y - turning.y) < 0.001);
});


test("conveyor visual profile detects only a real perpendicular upstream turn", async () => {
  const { getBeltTurnProfile } = await import("../Render/renderer.js");
  const belt = { type: "belt", x: 4, y: 4, dir: { dx: 1, dy: 0 } };
  const north = { type: "belt", x: 4, y: 3, dir: { dx: 0, dy: 1 } };
  const south = { type: "belt", x: 4, y: 5, dir: { dx: 0, dy: -1 } };
  const straight = { type: "belt", x: 3, y: 4, dir: { dx: 1, dy: 0 } };
  assert.deepEqual(getBeltTurnProfile(belt, [north, belt]), { entry: { dx: 0, dy: -1 }, incoming: { dx: 0, dy: 1 }, outgoing: { dx: 1, dy: 0 } });
  assert.deepEqual(getBeltTurnProfile(belt, [south, belt]), { entry: { dx: 0, dy: 1 }, incoming: { dx: 0, dy: -1 }, outgoing: { dx: 1, dy: 0 } });
  assert.equal(getBeltTurnProfile(belt, [straight, belt]), null);
  assert.equal(getBeltTurnProfile(belt, [belt]), null);
});



test("conveyor cargo follows two straight legs through an exact 90-degree elbow", () => {
  const incoming = { type: "belt", x: 4, y: 4, dir: { dx: 1, dy: 0 }, items: [] };
  const turning = { type: "belt", x: 5, y: 4, dir: { dx: 0, dy: 1 }, items: [] };
  const line = [incoming, turning];
  const start = getBeltItemVisualPosition(turning, { id: "iron_ore", progress: 0 }, 32, line);
  const quarter = getBeltItemVisualPosition(turning, { id: "iron_ore", progress: 0.25 }, 32, line);
  const middle = getBeltItemVisualPosition(turning, { id: "iron_ore", progress: 0.5 }, 32, line);
  const threeQuarter = getBeltItemVisualPosition(turning, { id: "iron_ore", progress: 0.75 }, 32, line);
  const end = getBeltItemVisualPosition(turning, { id: "iron_ore", progress: 1 }, 32, line);
  assert.ok(Math.abs(start.x - 5 * 32) < 0.001, "cargo enters from the west edge");
  assert.ok(Math.abs(start.y - 4.5 * 32) < 0.001);
  assert.ok(Math.abs(quarter.x - 5.25 * 32) < 0.001 && Math.abs(quarter.y - 4.5 * 32) < 0.001, "first leg stays perfectly straight");
  assert.ok(Math.abs(middle.x - 5.5 * 32) < 0.001 && Math.abs(middle.y - 4.5 * 32) < 0.001, "cargo reaches the exact square corner");
  assert.ok(Math.abs(threeQuarter.x - 5.5 * 32) < 0.001 && Math.abs(threeQuarter.y - 4.25 * 32) < 0.001, "second leg stays perfectly straight");
  assert.ok(Math.abs(end.x - 5.5 * 32) < 0.001);
  assert.ok(Math.abs(end.y - 5 * 32) < 0.001, "cargo reaches the exact south edge of this southbound elbow");
  assert.ok([start, middle, end].every((point) => Number.isFinite(point.x) && Number.isFinite(point.y)));
  assert.ok(Math.abs(start.angle) < 0.001, "cargo enters the elbow facing east");
  assert.ok(Math.abs(quarter.angle) < 0.001, "cargo stays aligned with the first straight leg");
  assert.ok(Math.abs(threeQuarter.angle - Math.PI / 2) < 0.001, "cargo aligns with the second straight leg");
  assert.ok(Math.abs(end.angle - Math.PI / 2) < 0.001, "cargo leaves this elbow facing south");
});

test("conveyor cargo crosses both elbow seams without a positional jump", () => {
  const incoming = { type: "belt", x: 4, y: 4, dir: { dx: 1, dy: 0 }, items: [] };
  const turning = { type: "belt", x: 5, y: 4, dir: { dx: 0, dy: -1 }, items: [] };
  const outgoing = { type: "belt", x: 5, y: 3, dir: { dx: 0, dy: -1 }, items: [] };
  const line = [incoming, turning, outgoing];
  const sourceExit = getBeltItemVisualPosition(incoming, { id: "iron_ore", progress: 1 }, 32, line);
  const elbowEntry = getBeltItemVisualPosition(turning, { id: "iron_ore", progress: 0 }, 32, line);
  const elbowExit = getBeltItemVisualPosition(turning, { id: "iron_ore", progress: 1 }, 32, line);
  const nextEntry = getBeltItemVisualPosition(outgoing, { id: "iron_ore", progress: 0 }, 32, line);
  assert.ok(Math.hypot(sourceExit.x - elbowEntry.x, sourceExit.y - elbowEntry.y) < 0.001, "straight belt meets elbow at the west edge");
  assert.ok(Math.hypot(elbowExit.x - nextEntry.x, elbowExit.y - nextEntry.y) < 0.001, "elbow meets northbound belt at the north edge");
  assert.ok(Math.abs(elbowEntry.angle) < 0.001, "cargo enters the elbow facing east");
  assert.ok(Math.abs(elbowExit.angle + Math.PI / 2) < 0.001, "cargo leaves the elbow facing north");
});

test("robot workers spend a meaningful cycle working at their assigned workplace", () => {
  const outbound = getColonistActivityProfile(1, 0);
  const working = getColonistActivityProfile(7.5, 0);
  const returning = getColonistActivityProfile(12, 0);
  assert.equal(outbound.phase, "outbound");
  assert.ok(outbound.progress > 0 && outbound.progress < 1);
  assert.equal(working.phase, "working");
  assert.equal(working.atWork, true);
  assert.equal(working.progress, 1);
  assert.equal(working.direction, 0);
  assert.equal(returning.phase, "returning");
  assert.ok(returning.progress > 0 && returning.progress < 1);
  assert.equal(returning.direction, -1);
});

test("robot worker activity timing remains safe for invalid or negative render time", () => {
  assert.deepEqual(getColonistActivityProfile(NaN, 0), getColonistActivityProfile(0, 0));
  assert.deepEqual(getColonistActivityProfile(-10, 0), getColonistActivityProfile(0, 0));
});


test("HUB atlas overlay exposes live storage activity and deterministic scan motion", () => {
  const empty = getHubOperationalVisualProfile({}, 2);
  const loaded = getHubOperationalVisualProfile({ iron_ore: 12, copper_ore: 4, coal: 0 }, 2);
  assert.equal(empty.status, "STANDBY");
  assert.equal(empty.activeSlots, 0);
  assert.equal(loaded.status, "STORAGE_ACTIVE");
  assert.equal(loaded.totalItems, 16);
  assert.equal(loaded.activeSlots, 2);
  assert.equal(loaded.pulse, empty.pulse);
  assert.equal(loaded.scanAngle, empty.scanAngle);
  assert.notEqual(getHubOperationalVisualProfile({}, 3).scanAngle, empty.scanAngle);
});

test("HUB drone traffic profile reports docked and active drone states safely", () => {
  const state = { hub: { x: 10, y: 8, w: 2, h: 2 }, placedBuildings: [], drones: { units: [] } };
  assert.deepEqual(getHubDroneTrafficProfile(state, 2), {
    docked: 0, approaching: 0, active: 0, total: 0, status: "IDLE"
  });

  state.drones.units.push({ id: "idle-drone", mode: "idle", battery: 100 });
  const docked = getHubDroneTrafficProfile(state, 2);
  assert.equal(docked.docked, 1);
  assert.equal(docked.active, 0);
  assert.equal(docked.status, "DOCKED");

  const malformed = getHubDroneTrafficProfile({ drones: { units: [null, {}] } }, NaN);
  assert.equal(malformed.total, 2);
  assert.ok(Number.isFinite(malformed.docked));
  assert.ok(Number.isFinite(malformed.approaching));
});

test("ruin discovery ground signal changes from scanning to discovered state", () => {
  const unknown = getRuinDiscoverySignalProfile({ x: 16, y: 16, discovered: false }, 4);
  const surveyed = getRuinDiscoverySignalProfile({ x: 16, y: 16, discovered: true }, 4);
  assert.equal(unknown.discovered, false);
  assert.equal(unknown.color, "#fbbf24");
  assert.ok(unknown.pulse >= 0 && unknown.pulse <= 1);
  assert.ok(unknown.sweep >= 0 && unknown.sweep < 1);
  assert.equal(surveyed.discovered, true);
  assert.equal(surveyed.color, "#67e8f9");
  assert.ok(surveyed.sweep >= 0 && surveyed.sweep < 1);
  assert.equal(getRuinDiscoverySignalProfile(null, 4), null);
  const invalid = getRuinDiscoverySignalProfile({ x: NaN, y: Infinity }, NaN);
  assert.equal(invalid.discovered, false);
  assert.ok(invalid.pulse >= 0 && invalid.pulse <= 1);
});

test("biome vegetation animation is deterministic, wind-driven and supports all five biomes", () => {
  const mire = getBiomeVegetationProfile("mire", 5, 12);
  assert.deepEqual(mire, getBiomeVegetationProfile("mire", 5, 12));
  assert.ok(Math.abs(mire.sway) <= 0.12);
  assert.ok(mire.pulse >= 0 && mire.pulse <= 1);
  assert.ok(Math.abs(getBiomeVegetationProfile("strata", 5, 12).sway) <= 0.075);
  assert.equal(getBiomeVegetationProfile("crystal", 5, 12).motif, "crystal");
  assert.equal(getBiomeVegetationProfile("lava", 5, 12).motif, "lava");
  const invalid = getBiomeVegetationProfile("mire", NaN, NaN);
  assert.equal(invalid.sway, 0);
  assert.equal(invalid.pulse, 0.5);
});

test("biome transition edges only mark actual neighboring biome changes", () => {
  assert.deepEqual(
    getBiomeTransitionEdges("rustlands", { north: "rustlands", east: "copper", south: null, west: "silicon" }),
    ["east", "west"]
  );
  assert.deepEqual(getBiomeTransitionEdges("lava", {}), []);
  assert.deepEqual(getBiomeTransitionEdges(null, { east: "crystal" }), []);
  assert.deepEqual(getBiomeTransitionEdges("mire", { north: "mire", east: "mire" }), []);
});

test("facility ground aprons follow rotated footprints without reserving construction space", () => {
  const horizontal = getBuildingGroundApron({ type: "storage", x: 4, y: 7, w: 2, h: 3 }, 40);
  const vertical = getBuildingGroundApron({ type: "storage", x: 4, y: 7, w: 3, h: 2 }, 40);
  assert.deepEqual([horizontal.x, horizontal.y], [vertical.x, vertical.y]);
  assert.equal(horizontal.width, vertical.height);
  assert.equal(horizontal.height, vertical.width);
  assert.ok(Math.abs(horizontal.margin - 5.6) < 1e-9);
  assert.equal(getBuildingGroundApron({ type: "belt", x: 0, y: 0 }, 40), null);
  assert.equal(getBuildingGroundApron({ type: "storage", x: 0, y: 0 }, NaN), null);
  const legacy = getBuildingGroundApron({ type: "storage", x: 2, y: 3 }, 32);
  assert.equal(legacy.width, 32 + legacy.margin * 2);
});

test("player-built facilities receive distinct non-restrictive ground identities", () => {
  assert.deepEqual(getBuildingGroundIdentity("storage"), { group: "storage", color: "#38bdf8", pattern: "slots" });
  assert.equal(getBuildingGroundIdentity("miner").group, "production");
  assert.equal(getBuildingGroundIdentity("smelter").pattern, "workzone");
  assert.equal(getBuildingGroundIdentity("generator").group, "power");
  assert.equal(getBuildingGroundIdentity("nuclear_reactor").pattern, "warning");
  assert.equal(getBuildingGroundIdentity("habitat_dome").group, "colony");
  assert.equal(getBuildingGroundIdentity("belt"), null);
  assert.equal(getBuildingGroundIdentity("unknown_building"), null);
});

test("HUB perimeter guidance profile animates deterministically and handles invalid time", () => {
  const first = getHubPerimeterVisualProfile(8);
  assert.deepEqual(first, getHubPerimeterVisualProfile(8));
  assert.notEqual(first.sweep, getHubPerimeterVisualProfile(12).sweep);
  assert.ok(first.pulse >= 0 && first.pulse <= 1);
  assert.ok(first.intensity >= 0.22 && first.intensity <= 0.4);

  const invalid = getHubPerimeterVisualProfile(NaN);
  assert.equal(invalid.pulse, 0.5);
  assert.equal(invalid.sweep, 0);
  assert.equal(invalid.intensity, 0.31);
});

test("HUB docking apron profile stays bounded and pulses deterministically", () => {
  const first = getHubDockingVisualProfile(4.5, 2);
  const same = getHubDockingVisualProfile(4.5, 2);
  assert.deepEqual(first, same);
  assert.equal(first.occupiedBays, 2);
  assert.equal(first.availableBays, 2);
  assert.ok(first.pulse >= 0 && first.pulse <= 1);
  assert.ok(first.beaconPhase >= 0 && first.beaconPhase < 1);

  const full = getHubDockingVisualProfile(10, 9);
  assert.equal(full.occupiedBays, 4);
  assert.equal(full.availableBays, 0);
  const invalid = getHubDockingVisualProfile(NaN, -3);
  assert.equal(invalid.pulse, 0.5);
  assert.equal(invalid.beaconPhase, 0);
  assert.equal(invalid.occupiedBays, 0);
  assert.equal(invalid.availableBays, 4);
});

test("HUB operational visual profile safely handles malformed storage and time", () => {
  const profile = getHubOperationalVisualProfile({ iron_ore: "bad", copper_ore: -5, coal: 3 }, NaN);
  assert.equal(profile.totalItems, 3);
  assert.equal(profile.activeSlots, 1);
  assert.equal(profile.pulse, 0.5);
  assert.equal(profile.scanAngle, 0);
});


test("production machines use distinct motion signatures", () => {
  const expected = {
    miner: "drill",
    generator: "rotor",
    smelter: "heat",
    refinery: "flow",
    assembler: "arm",
    nuclear_reactor: "containment"
  };
  for (const [type, motion] of Object.entries(expected)) {
    const profile = getMachineAnimationProfile(type);
    assert.equal(profile.motion, motion, type);
    assert.ok(profile.speed > 0, type);
    assert.match(profile.color, /^#[0-9a-f]{6}$/i, type);
  }
  assert.equal(new Set(Object.values(expected)).size, 6);
});


test("machine status reflects disabled, damaged, waiting, working and power-starved states", () => {
  const smelter = { id: "smelter-1", type: "smelter", enabled: true, durability: 100, inputs: {}, outputs: {}, timer: 0 };
  const state = { placedBuildings: [smelter], powerEfficiency: 1, deposits: [] };
  assert.equal(getMachineOperationalStatus(state, smelter).id, "waiting_input");

  smelter.inputs.iron_ore = 1;
  assert.equal(getMachineOperationalStatus(state, smelter).id, "working");

  state.powerEfficiency = 0.4;
  assert.equal(getMachineOperationalStatus(state, smelter).id, "low_power");

  state.powerEfficiency = 1;
  smelter.enabled = false;
  assert.equal(getMachineOperationalStatus(state, smelter).id, "disabled");

  smelter.enabled = true;
  smelter.durability = 0;
  assert.equal(getMachineOperationalStatus(state, smelter).id, "damaged");
});

test("machine status detects full output buffers and miners without deposits", () => {
  const smelter = {
    id: "smelter-full", type: "smelter", enabled: true, durability: 100,
    inputs: { iron_ore: 1 }, outputs: { iron_ingot: 20 }
  };
  const state = { placedBuildings: [smelter], powerEfficiency: 1, deposits: [] };
  assert.equal(getMachineOperationalStatus(state, smelter).id, "blocked");

  const miner = { id: "miner-1", type: "miner", x: 4, y: 4, enabled: true, durability: 100, bufferOut: 0 };
  state.placedBuildings = [miner];
  assert.equal(getMachineOperationalStatus(state, miner).id, "waiting_input");
  state.deposits = [{ x: 4, y: 4, item: "iron_ore" }];
  assert.equal(getMachineOperationalStatus(state, miner).id, "working");
  miner.bufferOut = 12;
  assert.equal(getMachineOperationalStatus(state, miner).id, "blocked");
});

test("generator and nuclear reactor status follows demand and fuel availability", () => {
  const generator = { id: "gen", type: "generator", enabled: true, durability: 100 };
  const smelter = { id: "sm", type: "smelter", enabled: true, durability: 100, inputs: { iron_ore: 1 }, outputs: {} };
  const state = { placedBuildings: [generator, smelter], powerEfficiency: 1, deposits: [] };
  assert.equal(getMachineOperationalStatus(state, generator).id, "working");
  smelter.inputs.iron_ore = 0;
  assert.equal(getMachineOperationalStatus(state, generator).id, "standby");

  const reactor = { id: "reactor", type: "nuclear_reactor", enabled: true, durability: 100, inputs: {} };
  assert.equal(getMachineOperationalStatus(state, reactor).id, "waiting_input");
  reactor.inputs.uranium_cell = 1;
  reactor.inputs.crystal_capacitor = 1;
  assert.equal(getMachineOperationalStatus(state, reactor).id, "working");
});


test("drone flight follows a smooth arcing route with clear outbound and return phases", () => {
  const from = { x: 2, y: 3 };
  const to = { x: 12, y: 9 };
  const start = getDroneFlightProfile(from, to, 0);
  const middle = getDroneFlightProfile(from, to, 0.5, "outbound");
  const returning = getDroneFlightProfile(to, from, 0.5, "returning");
  const end = getDroneFlightProfile(from, to, 1);
  assert.deepEqual({ x: start.x, y: start.y, altitude: start.altitude }, { x: 2, y: 3, altitude: 0 });
  assert.ok(middle.x > from.x && middle.x < to.x);
  assert.ok(middle.y > from.y && middle.y < to.y);
  assert.ok(middle.altitude > 0);
  assert.equal(middle.phase, "outbound");
  assert.equal(returning.phase, "returning");
  assert.ok(returning.x < to.x && returning.x > from.x);
  assert.equal(start.docked, true);
  assert.equal(end.docked, true);
  assert.ok(Math.abs(end.x - to.x) < 0.000001);
  assert.ok(Math.abs(end.y - to.y) < 0.000001);
});

test("drone flight profile safely handles malformed coordinates and progress", () => {
  const profile = getDroneFlightProfile({ x: NaN, y: "bad" }, { x: Infinity, y: 5 }, NaN);
  assert.deepEqual({ x: profile.x, y: profile.y, altitude: profile.altitude }, { x: 0, y: 0, altitude: 0 });
  assert.equal(profile.docked, true);
  const clamped = getDroneFlightProfile({ x: 0, y: 0 }, { x: 10, y: 0 }, 3);
  assert.equal(clamped.x, 10);
  assert.equal(clamped.progress, 1);
});


test("drone cargo is visible only while carrying an assigned item outbound", () => {
  const loaded = getDroneCargoVisualProfile("supply", "iron_ore", "outbound", 80);
  assert.equal(loaded.loaded, true);
  assert.equal(loaded.itemId, "iron_ore");
  assert.ok(loaded.label.length > 0);
  assert.equal(getDroneCargoVisualProfile("supply", "iron_ore", "returning", 80).loaded, false);
  assert.equal(getDroneCargoVisualProfile("repair", "iron_ore", "outbound", 80).loaded, false);
  assert.equal(getDroneCargoVisualProfile("logistics", "unknown_item", "outbound", 80).loaded, false);
  assert.equal(getDroneCargoVisualProfile("supply", "iron_ore", "outbound", 0).loaded, false);
});


test("drone docks at the center of full rotated building footprints", () => {
  assert.deepEqual(getDroneDockPoint({ x: 4, y: 7, w: 2, h: 3 }), { x: 5, y: 8.5 });
  assert.deepEqual(getDroneDockPoint({ x: 9, y: 2, w: 1, h: 1 }), { x: 9.5, y: 2.5 });
  assert.deepEqual(getDroneDockPoint({ x: 6, y: 4 }), { x: 6.5, y: 4.5 });
  assert.deepEqual(getDroneDockPoint(null), { x: 11, y: 9 });
});

test("drone route endpoints match assigned storage, production, repair and HUB", () => {
  const storage = { id: "store", type: "storage", x: 2, y: 3, w: 2, h: 2 };
  const machine = { id: "smelter", type: "smelter", x: 12, y: 8, w: 2, h: 2 };
  const hub = { x: 20, y: 20, w: 4, h: 4 };
  const state = { hub, placedBuildings: [storage, machine] };
  const supply = getDroneRoutePoints(state, { mode: "supply", sourceStorageId: "store", targetBuildingId: "smelter" });
  assert.deepEqual(supply.from, { x: 3, y: 4 });
  assert.deepEqual(supply.to, { x: 13, y: 9 });
  const logistics = getDroneRoutePoints(state, { mode: "logistics", targetBuildingId: "store" });
  assert.deepEqual(logistics.from, { x: 3, y: 4 });
  assert.deepEqual(logistics.to, { x: 22, y: 22 });
  const repair = getDroneRoutePoints(state, { mode: "repair", targetBuildingId: "smelter" });
  assert.deepEqual(repair.from, { x: 22, y: 22 });
  assert.deepEqual(repair.to, { x: 13, y: 9 });
  const colony = getDroneRoutePoints(state, { mode: "colony_supply", sourceStorageId: "store" });
  assert.deepEqual(colony.to, { x: 22, y: 22 });
});

test("deposit visuals communicate richness tiers without trusting malformed values", () => {
  const low = getDepositVisualProfile({ item: "iron_ore", x: 8, y: 10, richness: 1 }, 4);
  const medium = getDepositVisualProfile({ item: "iron_ore", x: 8, y: 10, richness: 2 }, 4);
  const rich = getDepositVisualProfile({ item: "iron_ore", x: 8, y: 10, richness: 3 }, 4);
  assert.equal(low.ringCount, 1);
  assert.equal(medium.ringCount, 2);
  assert.equal(rich.ringCount, 3);
  assert.ok(low.sizeScale < medium.sizeScale && medium.sizeScale < rich.sizeScale);
  assert.equal(rich.label, "RICH");
  assert.equal(getDepositVisualProfile({ item: "copper_ore", richness: 99 }).richness, 3);
  assert.equal(getDepositVisualProfile({ item: "coal", richness: 0 }).richness, 1);
  assert.equal(getDepositVisualProfile({ item: "coal", richness: NaN }).sizeScale, 0.84);
  assert.equal(getDepositVisualProfile(null), null);
  assert.equal(getDepositVisualProfile({ item: "coal" }, NaN).pulse >= 0, true);
});

test("production machine input transfer follows real incoming belts and recipe inputs", () => {
  const smelter = { type: "smelter", x: 10, y: 10, w: 2, h: 2, dir: { dx: 1, dy: 0 }, inputs: {} };
  const incoming = {
    type: "belt", id: "ore-feed", x: 9, y: 10, dir: { dx: 1, dy: 0 },
    items: [{ id: "iron_ore", progress: 0.25 }, { id: "copper_ore", progress: 0.7 }]
  };
  const invalid = {
    type: "belt", x: 10, y: 9, dir: { dx: 0, dy: 1 },
    items: [{ id: "iron_plate", progress: 0.9 }]
  };
  const state = { placedBuildings: [smelter, incoming, invalid] };
  const profiles = getMachineInputTransferVisualProfiles(state, smelter);
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].beltId, "ore-feed");
  assert.equal(profiles[0].itemId, "copper_ore");
  assert.deepEqual([profiles[0].targetX, profiles[0].targetY], [10, 10]);
  assert.equal(profiles[0].progress, 0.7);

  const noItems = getMachineInputTransferVisualProfiles({ placedBuildings: [smelter, { ...incoming, items: [] }] }, smelter);
  assert.deepEqual(noItems, []);
  const wrongWay = getMachineInputTransferVisualProfiles({
    placedBuildings: [smelter, { ...incoming, dir: { dx: -1, dy: 0 } }]
  }, smelter);
  assert.deepEqual(wrongWay, []);

  const assembler = { type: "assembler", x: 20, y: 20, w: 2, h: 2, recipeId: "wire_coil" };
  const wrongRecipeItem = { type: "belt", x: 19, y: 20, dir: { dx: 1, dy: 0 }, items: [{ id: "iron_ore", progress: 0.8 }] };
  assert.deepEqual(getMachineInputTransferVisualProfiles({ placedBuildings: [assembler, wrongRecipeItem] }, assembler), []);

  const rotated = { type: "refinery", x: 30, y: 30, w: 2, h: 3, dir: { dx: 0, dy: 1 } };
  const rotatedBelt = { type: "belt", x: 30, y: 29, dir: { dx: 0, dy: 1 }, items: [{ id: "oil", progress: 0.4 }] };
  const rotatedProfiles = getMachineInputTransferVisualProfiles({ placedBuildings: [rotated, rotatedBelt] }, rotated);
  assert.equal(rotatedProfiles.length, 1);
  assert.deepEqual([rotatedProfiles[0].targetX, rotatedProfiles[0].targetY], [30, 30]);
});

test("production machine output transfer follows its real rotated output port and belt capacity", () => {
  const smelter = {
    type: "smelter", x: 5, y: 6, w: 2, h: 2,
    dir: { dx: 1, dy: 0 }, outputs: { iron_plate: 4 }
  };
  const belt = { type: "belt", id: "smelter-output", x: 7, y: 7, dir: { dx: 1, dy: 0 }, items: [] };
  const state = { placedBuildings: [smelter, belt] };
  const ready = getMachineOutputTransferVisualProfile(state, smelter, 0.16);
  assert.equal(ready.status, "READY");
  assert.equal(ready.itemId, "iron_plate");
  assert.deepEqual([ready.sourceX, ready.sourceY, ready.targetX, ready.targetY], [6, 7, 7, 7]);
  assert.equal(ready.beltId, "smelter-output");
  assert.ok(ready.progress > 0 && ready.progress < 1);

  belt.items = [{ id: "iron_ore", progress: 0.1 }, { id: "iron_ore", progress: 0.2 }, { id: "iron_ore", progress: 0.3 }];
  const blocked = getMachineOutputTransferVisualProfile(state, smelter, 0.2);
  assert.equal(blocked.status, "BLOCKED");
  assert.equal(blocked.blocked, true);

  const noRoute = getMachineOutputTransferVisualProfile({ placedBuildings: [smelter] }, smelter, 0.2);
  assert.equal(noRoute.status, "NO_ROUTE");
  const empty = getMachineOutputTransferVisualProfile({ placedBuildings: [smelter] }, { ...smelter, outputs: {} }, 0.2);
  assert.equal(empty.status, "EMPTY");

  const rotated = { ...smelter, x: 12, y: 8, dir: { dx: 0, dy: -1 }, w: 2, h: 2 };
  const rotatedBelt = { type: "belt", x: 13, y: 7, dir: { dx: 0, dy: -1 }, items: [] };
  const rotatedProfile = getMachineOutputTransferVisualProfile({ placedBuildings: [rotated, rotatedBelt] }, rotated, 0.3);
  assert.equal(rotatedProfile.status, "READY");
  assert.deepEqual([rotatedProfile.sourceX, rotatedProfile.sourceY, rotatedProfile.targetX, rotatedProfile.targetY], [13, 8, 13, 7]);
});

test("buffered logistics cargo highlights only an available real output", () => {
  const splitter = { type: "splitter", x: 10, y: 10, dir: { dx: 1, dy: 0 }, bufferItem: "iron_ore", splitToggle: false };
  const input = { type: "belt", x: 9, y: 10, dir: { dx: 1, dy: 0 } };
  const direct = { type: "belt", x: 11, y: 10, dir: { dx: 1, dy: 0 }, items: [] };
  const side = { type: "belt", x: 10, y: 11, dir: { dx: 0, dy: 1 }, items: [] };
  const state = { placedBuildings: [splitter, input, direct, side] };
  const transfer = getLogisticsTransferVisualProfile(state, splitter, 0.18);
  assert.equal(transfer.ready, true);
  assert.equal(transfer.itemId, "iron_ore");
  assert.deepEqual([transfer.targetX, transfer.targetY], [11, 10]);
  assert.ok(transfer.progress > 0 && transfer.progress < 1);

  direct.items = [{ id: "iron_ore", progress: 0.2 }, { id: "iron_ore", progress: 0.1 }, { id: "iron_ore", progress: 0 }];
  const fallback = getLogisticsTransferVisualProfile(state, splitter, 0.2);
  assert.equal(fallback.ready, true);
  assert.deepEqual([fallback.targetX, fallback.targetY], [10, 11]);
  side.items = [{ id: "iron_ore", progress: 0.2 }, { id: "iron_ore", progress: 0.1 }, { id: "iron_ore", progress: 0 }];
  const blocked = getLogisticsTransferVisualProfile(state, splitter, 0.2);
  assert.equal(blocked.ready, false);
  assert.equal(blocked.blocked, true);
  splitter.splitFilter = "iron_ore";
  const filteredBlocked = getLogisticsTransferVisualProfile(state, splitter, 0.2);
  assert.equal(filteredBlocked.ready, false, "filtered item must wait for its side output rather than using the direct output");

  const merger = { type: "merger", x: 20, y: 20, dir: { dx: 1, dy: 0 }, bufferItem: "copper_ore" };
  const mergerOut = { type: "belt", x: 21, y: 20, dir: { dx: 1, dy: 0 }, items: [] };
  const merged = getLogisticsTransferVisualProfile({ placedBuildings: [merger, mergerOut] }, merger, 0.36);
  assert.equal(merged.ready, true);
  assert.equal(merged.itemId, "copper_ore");
  assert.deepEqual([merged.targetX, merged.targetY], [21, 20]);
  assert.equal(getLogisticsTransferVisualProfile(state, { ...splitter, bufferItem: null }, 1), null);
});

test("logistics connection overlay exposes real splitter, merger and storage ports", () => {
  const splitter = { id: "sp", type: "splitter", x: 10, y: 10, dir: { dx: 1, dy: 0 }, bufferItem: "iron_ore" };
  const incoming = { type: "belt", x: 9, y: 10, dir: { dx: 1, dy: 0 }, items: [] };
  const forward = { type: "belt", x: 11, y: 10, dir: { dx: 1, dy: 0 }, items: [] };
  const side = { type: "belt", x: 10, y: 11, dir: { dx: 0, dy: 1 }, items: [] };
  const splitPorts = getLogisticsConnectionVisuals({ placedBuildings: [splitter, incoming, forward, side] }, splitter);
  assert.deepEqual(splitPorts.map((port) => [port.role, port.x, port.y, port.connected]), [
    ["INPUT", 9, 10, true], ["OUT", 11, 10, true], ["SIDE", 10, 11, true]
  ]);
  const missingSide = getLogisticsConnectionVisuals({ placedBuildings: [splitter, incoming, forward] }, splitter);
  assert.equal(missingSide.find((port) => port.role === "SIDE").connected, false);

  const merger = { id: "mg", type: "merger", x: 20, y: 20, dir: { dx: 1, dy: 0 }, bufferItem: null };
  const mergeInputs = [
    { type: "belt", x: 19, y: 20, dir: { dx: 1, dy: 0 } },
    { type: "belt", x: 20, y: 19, dir: { dx: 0, dy: 1 } },
    { type: "belt", x: 20, y: 21, dir: { dx: 0, dy: -1 } }
  ];
  const mergeOut = { type: "belt", x: 21, y: 20, dir: { dx: 1, dy: 0 } };
  const mergePorts = getLogisticsConnectionVisuals({ placedBuildings: [merger, ...mergeInputs, mergeOut] }, merger);
  assert.equal(mergePorts.filter((port) => port.role === "INPUT" && port.connected).length, 3);
  assert.equal(mergePorts.find((port) => port.role === "OUT").connected, true);

  const storage = { type: "storage", x: 30, y: 30, w: 2, h: 2, dir: { dx: 1, dy: 0 }, storage: {} };
  const storageIn = { type: "belt", x: 29, y: 30, dir: { dx: 1, dy: 0 } };
  const storageNorthIn = { type: "belt", x: 30, y: 29, dir: { dx: 0, dy: 1 } };
  const storageEastIn = { type: "belt", x: 32, y: 30, dir: { dx: -1, dy: 0 } };
  const storageOut = { type: "belt", x: 32, y: 31, dir: { dx: 1, dy: 0 } };
  const storagePorts = getLogisticsConnectionVisuals({ placedBuildings: [storage, storageIn, storageNorthIn, storageEastIn, storageOut] }, storage);
  assert.equal(storagePorts.find((port) => port.role === "OUT").connected, true);
  assert.equal(storagePorts.filter((port) => port.role === "INPUT" && port.connected).length, 3);

  const rotated = { type: "splitter", x: 40, y: 40, dir: { dx: 0, dy: -1 }, bufferItem: null };
  const rotatedInput = { type: "belt", x: 40, y: 41, dir: { dx: 0, dy: -1 } };
  const rotatedOut = { type: "belt", x: 40, y: 39, dir: { dx: 0, dy: -1 } };
  const rotatedSide = { type: "belt", x: 41, y: 40, dir: { dx: 1, dy: 0 } };
  const rotatedPorts = getLogisticsConnectionVisuals({ placedBuildings: [rotated, rotatedInput, rotatedOut, rotatedSide] }, rotated);
  assert.equal(rotatedPorts.every((port) => port.connected), true);
  assert.deepEqual(getLogisticsConnectionVisuals({}, null), []);
});

test("logistics node profile reflects storage levels and splitter/merger buffers", () => {
  const storage = { id: "st1", type: "storage", x: 4, y: 4, w: 2, h: 2, dir: { dx: 1, dy: 0 }, storage: { iron_ore: 12 } };
  const storagePort = { type: "belt", x: 6, y: 5, dir: { dx: 1, dy: 0 } };
  const stored = getLogisticsNodeVisualProfile({ placedBuildings: [storage, storagePort] }, storage);
  assert.equal(stored.status, "READY");
  assert.equal(stored.total, 12);
  assert.equal(stored.connected, true);
  assert.ok(stored.fill > 0 && stored.fill < 1);
  const noOutlet = getLogisticsNodeVisualProfile({ placedBuildings: [storage] }, storage);
  assert.equal(noOutlet.status, "NO_ROUTE");
  const empty = getLogisticsNodeVisualProfile({ placedBuildings: [] }, { ...storage, storage: {} });
  assert.equal(empty.status, "EMPTY");

  const splitter = { id: "sp1", type: "splitter", x: 10, y: 10, dir: { dx: 1, dy: 0 }, bufferItem: "copper_ore" };
  const splitterOut = { type: "belt", x: 11, y: 10, dir: { dx: 1, dy: 0 } };
  const splitProfile = getLogisticsNodeVisualProfile({ placedBuildings: [splitter, splitterOut] }, splitter);
  assert.equal(splitProfile.status, "LOADED");
  assert.equal(splitProfile.item, "copper_ore");
  assert.equal(splitProfile.connectedCount, 1);
  assert.equal(getLogisticsNodeVisualProfile({ placedBuildings: [splitter] }, splitter).status, "BLOCKED");

  const merger = { id: "mg1", type: "merger", x: 20, y: 20, dir: { dx: 0, dy: 1 }, bufferItem: "iron_ore" };
  const mergerOut = { type: "storage", x: 20, y: 21, dir: { dx: 0, dy: 1 } };
  const mergeProfile = getLogisticsNodeVisualProfile({ placedBuildings: [merger, mergerOut] }, merger);
  assert.equal(mergeProfile.status, "LOADED");
  assert.equal(mergeProfile.connected, true);
  assert.equal(getLogisticsNodeVisualProfile({ placedBuildings: [merger] }, { ...merger, enabled: false }).status, "DISABLED");
  assert.equal(getLogisticsNodeVisualProfile({}, { type: "belt" }), null);
});

test("machine flow profile reports real buffers and correctly connected output belt", () => {
  const machine = { id: "sm1", type: "smelter", x: 8, y: 10, w: 2, h: 2, dir: { dx: 1, dy: 0 }, inputs: { iron_ore: 3 }, outputs: { iron_ingot: 5 } };
  const belt = { id: "out1", type: "belt", x: 10, y: 11, dir: { dx: 1, dy: 0 } };
  const state = { placedBuildings: [machine, belt] };
  const profile = getMachineFlowVisualProfile(state, machine);
  assert.equal(profile.inputCount, 3);
  assert.equal(profile.outputCount, 5);
  assert.equal(profile.outputConnected, true);
  assert.equal(profile.outputBeltId, "out1");
  assert.equal(profile.outputPort.x, 10);
  assert.equal(profile.outputPort.y, 11);
  const disconnected = getMachineFlowVisualProfile({ placedBuildings: [machine] }, machine);
  assert.equal(disconnected.outputConnected, false);
  assert.equal(disconnected.outputState, "READY");
  const full = getMachineFlowVisualProfile({ placedBuildings: [machine] }, { ...machine, outputs: { iron_ingot: 20 } });
  assert.equal(full.outputState, "FULL");
  assert.equal(full.outputRatio, 1);
  assert.equal(getMachineFlowVisualProfile(state, { type: "miner" }), null);
});

test("conveyor flow profile distinguishes empty, moving, queued, blocked and disconnected belts", () => {
  const belt = { type: "belt", x: 4, y: 4, dir: { dx: 1, dy: 0 }, items: [] };
  assert.equal(getBeltFlowVisualProfile(belt, [belt]).status, "NO_ROUTE");
  const next = { type: "belt", x: 5, y: 4, dir: { dx: 1, dy: 0 }, items: [] };
  assert.equal(getBeltFlowVisualProfile(belt, [belt, next]).status, "CONNECTED");
  const turning = { ...next, dir: { dx: 0, dy: 1 } };
  const turnProfile = getBeltTurnProfile(turning, [belt, turning]);
  assert.equal(getBeltFlowVisualProfile(belt, [belt, turning]).status, "CONNECTED");
  assert.ok(turnProfile, "90° receiving belt must expose a valid turn profile");
  assert.equal(getBeltFlowVisualProfile({ ...belt, items: [{ id: "iron_ore", progress: 0.4 }] }, [belt, next]).status, "MOVING");
  assert.equal(getBeltFlowVisualProfile({ ...belt, items: [{ id: "iron_ore", progress: 0.2 }, { id: "copper_ore", progress: 0.1 }] }, [belt, next]).status, "QUEUE");
  const fullNext = { ...next, items: [{ id: "iron_ore" }, { id: "iron_ore" }, { id: "iron_ore" }] };
  assert.equal(getBeltFlowVisualProfile({ ...belt, items: [{ id: "iron_ore", progress: 0.9 }] }, [belt, fullNext]).status, "BLOCKED");
  assert.equal(getBeltFlowVisualProfile(null, []), null);
});

test("miner conveyor link only reports a correctly oriented adjacent output belt", () => {
  const miner = { id: "m1", type: "miner", x: 8, y: 10, w: 2, h: 2, dir: { dx: 1, dy: 0 } };
  const belt = { id: "b1", type: "belt", x: 10, y: 11, dir: { dx: 1, dy: 0 } };
  const connected = getMinerConveyorLinkProfile(miner, [miner, belt]);
  assert.equal(connected.connected, true);
  assert.deepEqual([connected.sourceX, connected.sourceY, connected.targetX, connected.targetY], [9, 11, 10, 11]);
  assert.equal(connected.beltId, "b1");
  assert.equal(getMinerConveyorLinkProfile(miner, [miner, { ...belt, dir: { dx: 0, dy: 1 } }]).connected, false);
  assert.equal(getMinerConveyorLinkProfile(miner, [miner, { ...belt, x: 11 }]).connected, false);
  assert.equal(getMinerConveyorLinkProfile({ type: "smelter" }, [belt]), null);
});

test("miner extraction visual follows real cycle progress and output buffer", () => {
  const deposit = { item: "copper_ore", richness: 3, x: 8, y: 10 };
  const working = getMinerExtractionVisualProfile({ type: "miner", x: 8, y: 10, timer: 1.5, bufferOut: 6, enabled: true }, deposit, 2);
  assert.equal(working.active, true);
  assert.ok(working.progress > 0 && working.progress <= 1);
  assert.equal(working.bufferRatio, 0.5);
  assert.equal(working.richness, 3);
  assert.equal(working.item, "copper_ore");
  assert.ok(working.rotation > 0);
  assert.deepEqual(
    [working.footprintW, working.footprintH, working.centerX, working.centerY],
    [2, 2, 9, 11]
  );
  const rotated = getMinerExtractionVisualProfile({
    type: "miner", x: 8, y: 10, w: 3, h: 2, timer: 0.5, bufferOut: 0
  }, deposit, 1);
  assert.deepEqual([rotated.footprintW, rotated.footprintH, rotated.centerX, rotated.centerY], [3, 2, 9.5, 11]);
  const legacy = getMinerExtractionVisualProfile({ type: "miner", x: 4, y: 5 }, deposit, 1);
  assert.deepEqual([legacy.centerX, legacy.centerY], [5, 6]);
  const full = getMinerExtractionVisualProfile({ type: "miner", timer: 0.2, bufferOut: 999 }, deposit, 3);
  assert.equal(full.active, false);
  assert.equal(full.bufferRatio, 1);
  const disabled = getMinerExtractionVisualProfile({ type: "miner", timer: 0.2, bufferOut: 0, enabled: false }, deposit, 3);
  assert.equal(disabled.active, false);
  assert.equal(getMinerExtractionVisualProfile({ type: "smelter" }, deposit), null);
  const malformed = getMinerExtractionVisualProfile({ type: "miner", timer: NaN, bufferOut: NaN }, null, NaN);
  assert.equal(malformed.progress, 0);
  assert.equal(malformed.bufferRatio, 0);
  assert.equal(malformed.item, "iron_ore");
});
