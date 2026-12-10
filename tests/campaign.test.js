import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};
const { createInitialState } = await import("../Core/state.js");
const { LAUNCH_PHASES } = await import("../Data/items.js");
const { updateSimulation, getTutorialPrompt } = await import("../Core/simulation.js");
const { deliverToLaunchPad } = await import("../Core/logistics.js");
const { getChapterOneObjective, getChapterFiveObjective, getChapterSevenObjective } = await import("../Data/quests.js");

test("launch module completion grants the one-time chapter-two expansion reserve", () => {
  const state = createInitialState();
  state.launchPad.completed = true;
  const startingCredits = state.credits;

  updateSimulation(state, 0);
  assert.equal(state.campaign.chapterTwoCompleted, true);
  assert.equal(state.campaign.chapterTwoRewardClaimed, true);
  assert.equal(state.credits, startingCredits + 200);

  updateSimulation(state, 0);
  assert.equal(state.credits, startingCredits + 200);
});

test("launch module completion does not mark the whole planet campaign as completed", () => {
  const state = createInitialState();
  state.launchPad.phaseIndex = 3;
  state.launchPad.delivered = {
    iron_plate: 16,
    wire_coil: 14,
    power_coil: 9
  };

  assert.equal(deliverToLaunchPad(state, "power_coil", 1), 1);
  assert.equal(state.launchPad.completed, true);
  assert.equal(state.planetCompleted, false);
  assert.match(state.statusMessage, /ŠTARTOVACÍ MODUL DOKONČENÝ/);

  updateSimulation(state, 0);
  assert.equal(state.planetCompleted, false);
  assert.equal(state.campaign.chapterSevenCompleted, false);
});

function createLateCampaignState() {
  const state = createInitialState();
  state.furnaceSite.completed = true;
  state.launchPad.completed = true;
  state.campaign.chapterOneCompleted = true;
  state.campaign.chapterOneRewardClaimed = true;
  state.campaign.chapterTwoCompleted = true;
  state.campaign.chapterTwoRewardClaimed = true;
  state.campaign.chapterThreeCompleted = true;
  state.campaign.chapterThreeRewardClaimed = true;
  state.campaign.chapterFourCompleted = true;
  state.campaign.chapterFourRewardClaimed = true;
  state.campaign.chapterFiveCompleted = true;
  state.campaign.chapterFiveRewardClaimed = true;
  state.campaign.chapterSixCompleted = true;
  state.campaign.chapterSixRewardClaimed = true;
  state.research.unlocked = {
    basic_automation: true,
    advanced_mining: true,
    alloy_smelting: true,
    express_belts: true,
    grid_optimization: true,
    maintenance_tech: true,
    exploration_radar: true
  };
  state.orders.completed = 4;
  state.orders.completedIds = ["iron_start", "wires", "plates", "composites"];
  state.research.surveyedBiomes = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin", "volcanic_rift"];
  state.zones.forEach((zone) => { zone.unlocked = true; });
  state.placedBuildings = [
    { id: "campaign-generator", type: "generator", x: 0, y: 0 },
    { id: "campaign-belt", type: "belt", x: 1, y: 0 },
    { id: "campaign-smelter", type: "smelter", x: 2, y: 0 },
    { id: "campaign-assembler", type: "assembler", x: 3, y: 0 },
    { id: "splitter", type: "splitter", x: 2, y: 2 },
    { id: "storage", type: "storage", x: 3, y: 2 },
    { id: "merger", type: "merger", x: 4, y: 2 },
    ...["dep_oil_1", "dep_ti_1", "dep_cr_1", "dep_ur_1"].map((id, i) => {
      const deposit = state.deposits.find((item) => item.id === id);
      return { id: "outpost-" + i, type: "miner", x: deposit.x, y: deposit.y, minedTotal: 1, minedByDeposit: { [id]: 1 } };
    })
  ];
  return state;
}

test("trade chapter requires the advanced composite-panel contract", () => {
  const state = createLateCampaignState();
  state.orders.completed = 4;
  state.orders.completedIds = ["iron_start"];
  assert.equal(getChapterFiveObjective(state)?.id, "trade_network");

  state.orders.completedIds = ["iron_start", "wires", "plates"];
  assert.equal(getChapterFiveObjective(state)?.id, "trade_network");

  state.orders.completedIds.push("composites");
  assert.equal(getChapterFiveObjective(state), null);
});

test("trade campaign objective displays progress for distinct completed order types", () => {
  const state = createLateCampaignState();
  state.orders.completed = 9;
  state.orders.completedIds = ["iron_start", "wires"];
  assert.match(getTutorialPrompt(state).text, /Rôzne dokončené zákazky: 2\/4/);

  state.orders.completedIds = ["iron_start", "wires", "plates"];
  assert.match(getTutorialPrompt(state).text, /Rôzne dokončené zákazky: 3\/4/);

  state.orders.completedIds.push("coils");
  assert.match(getTutorialPrompt(state).text, /kompozitné panely/i);
});

test("exploration campaign objective displays live sector and outpost progress", () => {
  const state = createLateCampaignState();
  state.research.surveyedBiomes = [];
  state.placedBuildings = state.placedBuildings.filter((b) => b.id !== "outpost-2" && b.id !== "outpost-3");

  const prompt = getTutorialPrompt(state);
  assert.match(prompt.text, /Prieskum planéty: 7\/10 cieľov/);
  assert.match(prompt.text, /sektory 5\/5, ťažobné stanovištia 2\/4/);
  assert.match(prompt.text, /kryštálové ložisko|kryštál/i);

  const crystal = state.deposits.find((item) => item.id === "dep_cr_1");
  state.placedBuildings.push({ id: "crystal-outpost-restored", type: "miner", x: crystal.x, y: crystal.y, minedTotal: 1, minedByDeposit: { dep_cr_1: 1 } });
  assert.match(getTutorialPrompt(state).text, /Prieskum planéty: 8\/10 cieľov/);
  assert.match(getTutorialPrompt(state).text, /sektory 5\/5, ťažobné stanovištia 3\/4/);
});

test("exploration chapter now requires scientific surveys of all five biomes", () => {
  const state = createLateCampaignState();
  state.research.surveyedBiomes = [];
  assert.equal(getTutorialPrompt(state).text.includes("Navštív ruiny v každom prostredí"), true);
  assert.equal(getChapterSevenObjective(state), null);
  state.research.surveyedBiomes = ["rustlands", "copper_dunes", "silicon_highlands", "carbon_basin"];
  assert.equal(getTutorialPrompt(state).text.includes("Navštív ruiny v každom prostredí"), true);
  state.research.surveyedBiomes.push("volcanic_rift");
  assert.equal(getChapterSevenObjective(state)?.id, "activate_reactor");
});

test("outpost progress cannot reuse mining totals earned at another deposit", () => {
  const state = createLateCampaignState();
  const oil = state.deposits.find((deposit) => deposit.id === "dep_oil_1");
  const miner = state.placedBuildings.find((building) => building.x === oil.x && building.y === oil.y);
  miner.minedTotal = 99;
  miner.minedByDeposit = {};
  assert.equal(getTutorialPrompt(state).text.includes("vyťaží aspoň jednu jednotku ropy"), true);

  miner.minedByDeposit.dep_oil_1 = 1;
  assert.equal(getTutorialPrompt(state).text.includes("vyťaží aspoň jednu jednotku ropy"), false);
});

test("final chapter stays locked until every rare outpost has mined its deposit", () => {
  const state = createLateCampaignState();
  state.placedBuildings = state.placedBuildings.filter((b) => b.id !== "outpost-3");
  assert.equal(getChapterSevenObjective(state), null);

  const uranium = state.deposits.find((item) => item.id === "dep_ur_1");
  state.placedBuildings.push({
    id: "uranium-outpost", type: "miner", x: uranium.x, y: uranium.y, minedTotal: 1, minedByDeposit: { dep_ur_1: 1 }
  });
  assert.equal(getChapterSevenObjective(state)?.id, "activate_reactor");
});

test("finale requires a six-cell reactor fuel reserve", () => {
  const state = createLateCampaignState();
  const reactor = {
    id: "fuel-reserve-reactor", type: "nuclear_reactor", x: 5, y: 5,
    enabled: true, durability: 100,
    inputs: { crystal_capacitor: 1, uranium_cell: 5 }, outputs: {}
  };
  state.placedBuildings.push(reactor);
  assert.equal(getChapterSevenObjective(state)?.id, "activate_reactor");

  reactor.inputs.uranium_cell = 6;
  assert.equal(getChapterSevenObjective(state), null);
});

test("finale requires an enabled reactor with remaining durability", () => {
  const state = createLateCampaignState();
  const reactor = {
    id: "final-reactor",
    type: "nuclear_reactor",
    x: 5,
    y: 5,
    enabled: false,
    durability: 100,
    inputs: { crystal_capacitor: 1, uranium_cell: 6 },
    outputs: {}
  };
  state.placedBuildings.push(reactor);
  assert.equal(getChapterSevenObjective(state)?.id, "activate_reactor");

  reactor.enabled = true;
  reactor.durability = 0;
  assert.equal(getChapterSevenObjective(state)?.id, "activate_reactor");

  reactor.durability = 1;
  assert.equal(getChapterSevenObjective(state), null);
});

test("reactor activation completes AETHEL-4 once and grants the finale reward", () => {
  const state = createLateCampaignState();
  state.placedBuildings.push({
    id: "final-reactor",
    type: "nuclear_reactor",
    x: 5,
    y: 5,
    enabled: true,
    inputs: { crystal_capacitor: 1, uranium_cell: 6 },
    outputs: {}
  });
  const startingCredits = state.credits;

  updateSimulation(state, 0);

  assert.equal(state.planetCompleted, true);
  assert.equal(state.campaign.chapterSevenCompleted, true);
  assert.equal(state.campaign.chapterSevenRewardClaimed, true);
  assert.equal(state.credits, startingCredits + 3000);
  assert.match(getTutorialPrompt(state).step, /MISIA DOKONČENÁ/);
  assert.match(getTutorialPrompt(state).text, /rezervu šiestich uránových článkov/);

  updateSimulation(state, 0);
  assert.equal(state.credits, startingCredits + 3000);
});

test("finale cannot be claimed before chapters three through six are complete", () => {
  const state = createInitialState();
  state.launchPad.completed = true;
  state.placedBuildings.push({
    id: "premature-reactor",
    type: "nuclear_reactor",
    x: 5,
    y: 5,
    enabled: true,
    inputs: { crystal_capacitor: 1, uranium_cell: 1 },
    outputs: {}
  });

  updateSimulation(state, 0);

  assert.equal(state.planetCompleted, false);
  assert.equal(state.campaign.chapterSevenCompleted, false);
  assert.equal(state.campaign.chapterSevenRewardClaimed, false);
});


test("exploration chapter requires actual mining and describes outpost objectives accurately", async () => {
  const { CHAPTER_SIX } = await import("../Data/quests.js");
  const uranium = CHAPTER_SIX.objectives.find((objective) => objective.id === "uranium_outpost");
  assert.match(uranium.briefing, /umiestni Vrták priamo na uránové ložisko/i);
  assert.match(uranium.briefing, /vyťaží aspoň jednu jednotku uránu/i);
  assert.doesNotMatch(uranium.briefing, /napoj.*logistik/i);
  assert.match(CHAPTER_SIX.completionText, /strategické stanovištia získali prvé vzorky/i);
  assert.doesNotMatch(CHAPTER_SIX.completionText, /ložiská sú napojené/i);
});


test("exploration outposts must mine at least one unit from each rare deposit", () => {
  const state = createLateCampaignState();
  const ids = ["dep_oil_1", "dep_ti_1", "dep_cr_1", "dep_ur_1"];
  for (const id of ids) {
    const deposit = state.deposits.find((item) => item.id === id);
    const miner = state.placedBuildings.find((b) => b.x === deposit.x && b.y === deposit.y);
    miner.minedTotal = 0;
    miner.minedByDeposit = {};
  }
  assert.equal(getTutorialPrompt(state).text.includes("vyťaží aspoň jednu jednotku ropy"), true);
  state.placedBuildings.find((b) => b.x === state.deposits.find((d) => d.id === "dep_oil_1").x && b.y === state.deposits.find((d) => d.id === "dep_oil_1").y).minedTotal = 1;
  state.placedBuildings.find((b) => b.x === state.deposits.find((d) => d.id === "dep_oil_1").x && b.y === state.deposits.find((d) => d.id === "dep_oil_1").y).minedByDeposit = { dep_oil_1: 1 };
  assert.equal(getTutorialPrompt(state).text.includes("vyťaží aspoň jednu jednotku titánu"), true);
  for (const id of ids.slice(1)) {
    const deposit = state.deposits.find((item) => item.id === id);
    const miner = state.placedBuildings.find((b) => b.x === deposit.x && b.y === deposit.y);
    miner.minedTotal = 1;
    miner.minedByDeposit = { [id]: 1 };
  }
  assert.equal(getChapterSevenObjective(state)?.id, "activate_reactor");
});

test("final chapter HUD shows live reactor fuel and capacitor requirements", () => {
  const state = createLateCampaignState();
  state.placedBuildings.push({
    id: "progress-reactor", type: "nuclear_reactor", x: 5, y: 5,
    enabled: true, durability: 100,
    inputs: { crystal_capacitor: 0, uranium_cell: 5 }, outputs: {}
  });
  let prompt = getTutorialPrompt(state);
  assert.match(prompt.text, /uránové články 5\/6/);
  assert.match(prompt.text, /kondenzátor chýba/);

  const reactor = state.placedBuildings.at(-1);
  reactor.inputs.uranium_cell = 6;
  reactor.inputs.crystal_capacitor = 1;
  updateSimulation(state, 0);
  assert.equal(state.campaign.chapterSevenCompleted, true);
  assert.equal(state.campaign.chapterSevenRewardClaimed, true);
  prompt = getTutorialPrompt(state);
  assert.match(prompt.text, /Misia na AETHEL-4 je dokončená/i);
});


test("exploration sector briefings explain the resources and their campaign purpose", async () => {
  const { CHAPTER_SIX } = await import("../Data/quests.js");
  const expected = {
    east_sector: /meden.*drôty.*cievky/i,
    north_sector: /kremík.*cievky.*polymér/i,
    south_sector: /železa.*medi.*kremíka.*rezerv/i,
    west_sector: /uhlie.*oprave.*ropa.*paliva.*polyméru/i,
    volcano_sector: /titán.*rámy.*uránové články.*kryštál.*kondenzátor/i
  };
  for (const [id, pattern] of Object.entries(expected)) {
    const objective = CHAPTER_SIX.objectives.find((item) => item.id === id);
    assert.ok(objective, `missing sector objective: ${id}`);
    assert.match(objective.briefing, pattern, `unclear briefing for ${id}`);
  }
});


test("later campaign rewards stay locked until the preceding chapter is complete", () => {
  const state = createInitialState();
  state.launchPad.completed = true;

  updateSimulation(state, 0);

  assert.equal(state.campaign.chapterThreeCompleted, false);
  assert.equal(state.campaign.chapterFourCompleted, false);
  assert.equal(state.campaign.chapterFiveCompleted, false);
  assert.equal(state.campaign.chapterSixCompleted, false);
  assert.equal(state.campaign.chapterFourRewardClaimed, false);
  assert.equal(state.campaign.chapterFiveRewardClaimed, false);
  assert.equal(state.campaign.chapterSixRewardClaimed, false);
});

test("mid-campaign milestones grant one-time credits to fund continued expansion", () => {
  const state = createLateCampaignState();
  for (const chapter of ["Three", "Four", "Five", "Six"]) {
    state.campaign[`chapter${chapter}Completed`] = false;
    state.campaign[`chapter${chapter}RewardClaimed`] = false;
  }
  const startingCredits = state.credits;

  updateSimulation(state, 0);

  assert.equal(state.campaign.chapterThreeCompleted, true);
  assert.equal(state.campaign.chapterFourCompleted, true);
  assert.equal(state.campaign.chapterFiveCompleted, true);
  assert.equal(state.campaign.chapterSixCompleted, true);
  assert.equal(state.campaign.chapterThreeRewardClaimed, true);
  assert.equal(state.campaign.chapterFourRewardClaimed, true);
  assert.equal(state.campaign.chapterFiveRewardClaimed, true);
  assert.equal(state.campaign.chapterSixRewardClaimed, true);
  assert.equal(state.credits, startingCredits + 700);

  updateSimulation(state, 0);
  assert.equal(state.credits, startingCredits + 700);
});


test("final campaign HUD follows the best active reactor instead of an older disabled one", () => {
  const state = createLateCampaignState();
  state.placedBuildings.push(
    {
      id: "old-reactor",
      type: "nuclear_reactor",
      x: 5, y: 5,
      enabled: false,
      durability: 100,
      inputs: { crystal_capacitor: 0, uranium_cell: 0 },
      outputs: {}
    },
    {
      id: "active-reactor",
      type: "nuclear_reactor",
      x: 7, y: 5,
      enabled: true,
      durability: 100,
      inputs: { crystal_capacitor: 1, uranium_cell: 5 },
      outputs: {}
    }
  );

  const prompt = getTutorialPrompt(state);
  assert.match(prompt.text, /uránové články 5\/6/);
  assert.match(prompt.text, /kondenzátor vložený/);
});


test("chapter zero tutorial explains tap-to-move and cumulative mining taps", () => {
  const state = createInitialState();
  const prompt = getTutorialPrompt(state);
  assert.match(prompt.text, /Ťukni na voľné miesto na mape pre presun/);
  assert.match(prompt.text, /čiastočná ťažba sa sčítava/);
});


test("chapter one advances through the complete first factory and pays its reward once", () => {
  const state = createInitialState();
  const startingCredits = state.credits;
  state.research.unlocked.basic_automation = true;
  const expected = ["generator", "miner", "belt", "smelter", "assembler"];
  for (const type of expected) {
    assert.equal(getChapterOneObjective(state)?.id, type);
    state.placedBuildings.push({ id: "first-" + type, type, x: 1 + state.placedBuildings.length, y: 1 });
  }
  assert.equal(getChapterOneObjective(state)?.id, "order");
  state.orders.completed = 1;
  assert.equal(getChapterOneObjective(state), null);

  updateSimulation(state, 0);
  assert.equal(state.campaign.chapterOneCompleted, true);
  assert.equal(state.campaign.chapterOneRewardClaimed, true);
  assert.equal(state.credits, startingCredits + 500);
  updateSimulation(state, 0);
  assert.equal(state.credits, startingCredits + 500);
});


test("all four launch phases accept exact requirements and pay each reward once", () => {
  const state = createInitialState();
  const startingCredits = state.credits;
  const expectedRewards = LAUNCH_PHASES.reduce((sum, phase) => sum + phase.rewardCredits, 0);

  for (let index = 0; index < LAUNCH_PHASES.length; index++) {
    const phase = LAUNCH_PHASES[index];
    for (const [itemId, qty] of Object.entries(phase.requirements)) {
      assert.equal(deliverToLaunchPad(state, itemId, qty), qty);
    }
    if (index < LAUNCH_PHASES.length - 1) {
      assert.equal(state.launchPad.phaseIndex, index + 1);
      assert.equal(state.launchPad.completed, false);
    }
  }

  assert.equal(state.launchPad.completed, true);
  assert.equal(state.planetCompleted, false);
  assert.equal(state.credits, startingCredits + expectedRewards);
  assert.equal(deliverToLaunchPad(state, "iron_plate", 100), 0);
  assert.equal(state.credits, startingCredits + expectedRewards);
});
