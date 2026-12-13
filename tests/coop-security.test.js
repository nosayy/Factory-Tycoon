import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis.window || {};

const { createInitialState } = await import("../Core/state.js");
const { applyHostCoopAction } = await import("../Core/simulation.js");
const { CoopManager } = await import("../Coop/coopManager.js");

test("host ignores a forged clientPos when unlocking a zone", () => {
  const state = createInitialState();
  state.credits = 1000;
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 12;
  state.remotePlayer.targetY = 12;

  const result = applyHostCoopAction(state, {
    kind: "unlock_zone",
    zoneId: "east_copper_zone",
    clientPos: { x: 17.5, y: 11.5 }
  });

  assert.equal(result.ok, false);
  assert.equal(state.zones.find((z) => z.id === "east_copper_zone").unlocked, false);
  assert.equal(state.credits, 1000);
});

test("host accepts a zone action when the authoritative remote position is nearby", () => {
  const state = createInitialState();
  state.credits = 1000;
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 60.5;
  state.remotePlayer.targetY = 20.5;
  state.research.biomeStoryClues = ["rust_archive", "rust_signal"];

  const result = applyHostCoopAction(state, {
    kind: "unlock_zone",
    zoneId: "east_copper_zone",
    clientPos: { x: 1, y: 1 }
  });

  assert.equal(result.ok, true);
  assert.equal(state.zones.find((z) => z.id === "east_copper_zone").unlocked, true);
  assert.equal(state.credits, 1000);
});

test("movement packets cannot teleport the remote player", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "host";
  const sender = { open: true, send: () => {} };
  manager.connections.push(sender);
  const remote = state.remotePlayer;
  remote.active = true;
  remote.x = 12;
  remote.y = 12;
  remote.targetX = 12;
  remote.targetY = 12;
  remote._lastMoveAt = Date.now() - 50;

  manager._handleMessage({ type: "player_move", x: 25, y: 25 }, sender);
  assert.equal(remote.targetX, 12);
  assert.equal(remote.targetY, 12);

  manager._handleMessage({ type: "player_move", x: 12.2, y: 12.1 }, sender);
  assert.equal(remote.targetX, 12.2);
  assert.equal(remote.targetY, 12.1);
});


test("host rejects co-op movement paths that cross factory buildings", () => {
  const state = createInitialState();
  const remote = state.remotePlayer;
  remote.active = true;
  remote.x = 11.5;
  remote.y = 12.5;
  remote.targetX = 11.5;
  remote.targetY = 12.5;
  remote._lastMoveAt = Date.now() - 1000;
  state.placedBuildings.push({ id: "wall", type: "storage", x: 12, y: 12 });
  const manager = new CoopManager(state);
  manager.role = "host";
  const sender = { open: true, send: () => {} };
  manager.connections.push(sender);

  manager._handleMessage({ type: "player_move", x: 13.5, y: 12.5 }, sender);
  assert.equal(remote.targetX, 11.5);
  assert.equal(remote.targetY, 12.5);

  manager._handleMessage({ type: "player_move", x: 11.7, y: 12.5 }, sender);
  assert.equal(remote.targetX, 11.7);
  assert.equal(remote.targetY, 12.5);
});

test("host transfer uses its own inventory, not clientHave", () => {
  const state = createInitialState();
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 11;
  state.remotePlayer.targetY = 9;
  state.remotePlayer.inventory = { iron_ore: 3 };
  state.remotePlayer.carryMax = 12;

  const manager = new CoopManager(state, (payload) => applyHostCoopAction(state, payload));
  manager.role = "host";
  const sent = [];
  const sender = { open: true, send: (message) => sent.push(message) };
  manager.connections.push(sender);

  manager._handleMessage({
    type: "client_action",
    reqId: 7,
    payload: {
      kind: "transfer",
      targetKind: "hub",
      mode: "put",
      itemId: "iron_ore",
      qty: 99,
      clientHave: 999
    }
  }, sender);

  assert.equal(state.hub.storage.iron_ore, 3);
  assert.equal(state.remotePlayer.inventory.iron_ore, 0);
  assert.equal(sent[0].ok, true);
  assert.equal(sent[0].invDelta.iron_ore, -3);
});

test("host transfer limits pickup to the real remaining backpack capacity", () => {
  const state = createInitialState();
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 11;
  state.remotePlayer.targetY = 9;
  state.remotePlayer.inventory = { iron_ore: 11 };
  state.remotePlayer.carryMax = 12;
  state.hub.storage.coal = 8;

  const manager = new CoopManager(state, (payload) => applyHostCoopAction(state, payload));
  manager.role = "host";
  const sender = { open: true, send: () => {} };
  manager.connections.push(sender);

  manager._handleMessage({
    type: "client_action",
    reqId: 8,
    payload: {
      kind: "transfer",
      targetKind: "hub",
      mode: "take",
      itemId: "coal",
      qty: 8,
      clientFreeBag: 999
    }
  }, sender);

  assert.equal(state.hub.storage.coal, 7);
  assert.equal(state.remotePlayer.inventory.coal, 1);
  assert.equal(Object.values(state.remotePlayer.inventory).reduce((sum, qty) => sum + qty, 0), 12);
});


test("host rejects actions from unregistered connections", () => {
  const state = createInitialState();
  state.credits = 1000;
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 60.5;
  state.remotePlayer.targetY = 20.5;
  state.research.biomeStoryClues = ["rust_archive", "rust_signal"];

  const manager = new CoopManager(state, (payload) => applyHostCoopAction(state, payload));
  manager.role = "host";
  const sender = { open: true, send: () => {} };

  manager._handleMessage({
    type: "client_action",
    reqId: 20,
    payload: { kind: "unlock_zone", zoneId: "east_copper_zone" }
  }, sender);

  assert.equal(state.credits, 1000);
  assert.equal(state.zones.find((z) => z.id === "east_copper_zone").unlocked, false);
});

test("host processes a repeated request id only once", () => {
  const state = createInitialState();
  state.credits = 2000;
  state.research.biomeStoryClues = ["rust_archive", "rust_signal"];
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 60.5;
  state.remotePlayer.targetY = 20.5;

  const manager = new CoopManager(state, (payload) => applyHostCoopAction(state, payload));
  manager.role = "host";
  const sent = [];
  const sender = { open: true, send: (message) => sent.push(message) };
  manager.connections.push(sender);

  const request = {
    type: "client_action",
    reqId: 21,
    payload: { kind: "unlock_zone", zoneId: "east_copper_zone" }
  };
  manager._handleMessage(request, sender);
  manager._handleMessage({
    ...request,
    payload: { kind: "buy_upgrade", upgradeKind: "backpack" }
  }, sender);

  assert.equal(state.credits, 2000);
  assert.equal(state.zones.find((z) => z.id === "east_copper_zone").unlocked, true);
  assert.equal(state.zones.find((z) => z.id === "south_industrial_zone").unlocked, false);
  const acknowledgements = sent.filter((message) => message.type === "client_action_ack");
  assert.equal(acknowledgements.length, 2);
  assert.deepEqual(acknowledgements[0], acknowledgements[1]);
});


test("host rejects a second P2P guest", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "host";
  manager.connections.push({ open: true });

  const handlers = {};
  const conn = {
    open: false,
    closed: false,
    on: (event, callback) => { handlers[event] = callback; },
    send: () => {},
    close: () => { conn.closed = true; conn.open = false; }
  };
  manager._setupConnection(conn);
  handlers.open();

  assert.equal(conn.closed, true);
  assert.equal(manager.connections.length, 1);
});


test("host validates guest build and demolition range using the guest position", () => {
  const state = createInitialState();
  state.player.x = 2;
  state.player.y = 2;
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 13.5;
  state.remotePlayer.targetY = 13.5;
  state.research.unlocked.basic_automation = true;
  state.credits = 1000;

  const build = applyHostCoopAction(state, {
    kind: "build",
    tool: "storage",
    x: 13,
    y: 13,
    dir: { dx: 1, dy: 0 }
  });
  assert.equal(build.ok, true);
  assert.equal(state.placedBuildings.length, 1);
  assert.equal(state.player.x, 2);
  assert.equal(state.player.y, 2);

  const demolish = applyHostCoopAction(state, {
    kind: "demolish",
    x: 13,
    y: 13
  });
  assert.equal(demolish.ok, true);
  assert.equal(state.placedBuildings.length, 0);
});

test("host rejects moving a building to a destination outside guest range", () => {
  const state = createInitialState();
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 13.5;
  state.remotePlayer.targetY = 13.5;
  state.research.unlocked.basic_automation = true;
  state.placedBuildings = [{ id: "storage-1", type: "storage", x: 13, y: 13 }];

  const result = applyHostCoopAction(state, {
    kind: "move_building",
    buildingId: "storage-1",
    x: 16,
    y: 16
  });

  assert.equal(result.ok, false);
  assert.equal(state.placedBuildings[0].x, 13);
  assert.equal(state.placedBuildings[0].y, 13);
});

test("host accepts moving a building to a nearby destination", () => {
  const state = createInitialState();
  state.research.unlocked.basic_automation = true;
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 14.5;
  state.remotePlayer.targetY = 12.5;
  state.placedBuildings = [{ id: "storage-1", type: "storage", x: 13, y: 13 }];

  const result = applyHostCoopAction(state, {
    kind: "move_building",
    buildingId: "storage-1",
    x: 15,
    y: 14
  });

  assert.equal(result.ok, true);
  assert.equal(state.placedBuildings[0].x, 15);
  assert.equal(state.placedBuildings[0].y, 14);
});

test("host rejects non-cardinal directions for co-op build and rotate actions", () => {
  const state = createInitialState();
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 13.5;
  state.remotePlayer.targetY = 20.5;
  state.research.unlocked.basic_automation = true;
  state.credits = 1000;
  state.buildDir = { dx: 0, dy: 1 };
  state.placedBuildings = [{ id: "storage-1", type: "storage", x: 12, y: 10, dir: { dx: 1, dy: 0 } }];

  const build = applyHostCoopAction(state, {
    kind: "build",
    tool: "belt",
    x: 13,
    y: 10,
    dir: { dx: 5, dy: 5 }
  });
  const rotate = applyHostCoopAction(state, {
    kind: "rotate_building",
    buildingId: "storage-1",
    dir: { dx: 0, dy: 0 }
  });

  assert.equal(build.ok, false);
  assert.equal(rotate.ok, false);
  assert.deepEqual(state.placedBuildings[0].dir, { dx: 1, dy: 0 });
  assert.deepEqual(state.buildDir, { dx: 0, dy: 1 });
  assert.equal(state.placedBuildings.length, 1);
});


test("host ignores movement packets from unregistered connections", () => {
  const state = createInitialState();
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 12;
  state.remotePlayer.targetY = 12;
  const manager = new CoopManager(state);
  manager.role = "host";
  const stranger = { open: true, send: () => {} };

  manager._handleMessage({ type: "player_move", x: 12.1, y: 12 }, stranger);

  assert.equal(state.remotePlayer.targetX, 12);
  assert.equal(state.remotePlayer.targetY, 12);
});

test("host rejects rapid movement packets that exceed the packet interval", () => {
  const realNow = Date.now;
  let now = 100000;
  Date.now = () => now;
  try {
    const state = createInitialState();
    const remote = state.remotePlayer;
    remote.active = true;
    remote.x = 12;
    remote.y = 12;
    remote.targetX = 12;
    remote.targetY = 12;
    remote._lastMoveAt = now - 50;

    const manager = new CoopManager(state);
    manager.role = "host";
    const sender = { open: true, send: () => {} };
    manager.connections.push(sender);

    manager._handleMessage({ type: "player_move", x: 12.2, y: 12 }, sender);
    assert.equal(remote.targetX, 12.2);

    now += 5;
    manager._handleMessage({ type: "player_move", x: 12.4, y: 12 }, sender);
    assert.equal(remote.targetX, 12.2);
  } finally {
    Date.now = realNow;
  }
});


test("host validates the first movement packet from the deterministic guest spawn", () => {
  const realNow = Date.now;
  let now = 200000;
  Date.now = () => now;
  try {
    const state = createInitialState();
    const manager = new CoopManager(state);
    manager.role = "host";
    const sender = { open: true, send: () => {} };
    manager.connections.push(sender);
    manager._activateRemotePlayer();

    now += 50;
    manager._handleMessage({ type: "player_move", x: 25, y: 25 }, sender);

    assert.equal(state.remotePlayer.targetX, 11.5);
    assert.equal(state.remotePlayer.targetY, 12.2);
  } finally {
    Date.now = realNow;
  }
});


test("host accepts a replacement guest connection and restores the authoritative snapshot after reconnect", () => {
  const hostState = createInitialState();
  hostState.remotePlayer.inventory = { copper_ore: 7, wire_coil: 3 };
  hostState.remotePlayer.carryMax = 20;
  hostState.remotePlayer.upgrades = { backpackTier: 2, exosuitTier: 3 };
  hostState.credits = 4321;
  hostState.environment.weather = "storm";
  hostState.colony.morale = 41;
  hostState.colony.colonists[0].name = "Mira";
  hostState.drones.units = [{ id: "drone-1", status: "working", x: 8, y: 9 }];
  hostState.blueprints = [{ id: "bp-1", type: "smelter", x: 7, y: 8 }];
  hostState.ruins[0].discovered = true;
  hostState.ruins[0].choice = "survey";
  hostState.expeditionPad.mission = { status: "active", missionId: "survey-rustlands", remaining: 42 };
  hostState.research.surveyedBiomes = ["rustlands"];
  hostState.campaign.chapterTwoCompleted = true;
  hostState.player.inventory.iron_ore = 5;
  hostState.placedBuildings.push({
    id: "saved-smelter", type: "smelter", x: 8, y: 9,
    dir: { dx: 0, dy: 1 }, inputs: { copper_ore: 2 }, outputs: { copper_ingot: 1 }
  });

  const host = new CoopManager(hostState);
  host.role = "host";

  const makeConnection = () => {
    const handlers = {};
    const sent = [];
    return {
      open: false,
      handlers,
      sent,
      on(event, callback) { handlers[event] = callback; },
      send(message) { sent.push(structuredClone(message)); },
      close() { this.open = false; handlers.close?.(); }
    };
  };

  const first = makeConnection();
  host._setupConnection(first);
  first.open = true;
  first.handlers.open();
  assert.equal(host.connections.length, 1);
  first.close();
  assert.equal(host.connections.length, 0);
  assert.equal(hostState.remotePlayer.active, false);

  const replacement = makeConnection();
  host._setupConnection(replacement);
  replacement.open = true;
  replacement.handlers.open();

  assert.equal(host.connections.length, 1);
  assert.equal(hostState.remotePlayer.active, true);
  const snapshotMessage = replacement.sent.find((message) => message.type === "state_sync");
  assert.ok(snapshotMessage, "the host must send a fresh snapshot to the reconnected guest");

  const clientState = createInitialState();
  const client = new CoopManager(clientState);
  client.role = "client";
  const clientConnection = { open: true };
  client.conn = clientConnection;
  client._handleMessage(snapshotMessage, clientConnection);

  assert.equal(clientState.credits, 4321);
  assert.deepEqual(clientState.player.inventory, { copper_ore: 7, wire_coil: 3 });
  assert.equal(clientState.player.carryMax, 20);
  assert.equal(clientState.upgrades.backpackTier, 2);
  assert.equal(clientState.upgrades.exosuitTier, 3);
  assert.equal(clientState.player.speed, 5.7);
  assert.deepEqual(clientState.placedBuildings[0], hostState.placedBuildings[0]);
  assert.equal(clientState.environment.weather, "storm");
  assert.equal(clientState.colony.morale, 41);
  assert.equal(clientState.colony.colonists[0].name, "Mira");
  assert.deepEqual(clientState.drones.units, hostState.drones.units);
  assert.deepEqual(clientState.blueprints, hostState.blueprints);
  assert.equal(clientState.ruins[0].discovered, true);
  assert.equal(clientState.ruins[0].choice, "survey");
  assert.equal(clientState.expeditionPad.mission.missionId, "survey-rustlands");
  assert.deepEqual(clientState.research.surveyedBiomes, ["rustlands"]);
  assert.equal(clientState.campaign.chapterTwoCompleted, true);
  assert.equal(clientState.remotePlayer.inventory.iron_ore, 5);
});


test("host validates guest proximity before repairing a machine", () => {
  const state = createInitialState();
  state.credits = 1000;
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 2.5;
  state.remotePlayer.targetY = 2.5;
  state.placedBuildings = [{ id: "repair-target", type: "miner", x: 2, y: 2, enabled: true, durability: 50 }];

  const result = applyHostCoopAction(state, {
    kind: "repair_building",
    buildingId: "repair-target"
  });

  assert.equal(result.ok, true);
  assert.equal(state.placedBuildings[0].durability, 100);
  assert.equal(state.credits, 1000 - result.cost);
});

test("host rejects machine repair when the guest is too far away", () => {
  const state = createInitialState();
  state.credits = 1000;
  state.remotePlayer.active = true;
  state.remotePlayer.targetX = 18;
  state.remotePlayer.targetY = 18;
  state.placedBuildings = [{ id: "repair-target", type: "miner", x: 2, y: 2, enabled: true, durability: 50 }];

  const result = applyHostCoopAction(state, {
    kind: "repair_building",
    buildingId: "repair-target"
  });

  assert.equal(result.ok, false);
  assert.equal(state.placedBuildings[0].durability, 50);
  assert.equal(state.credits, 1000);
});


test("client schedules bounded automatic reconnect after a lost session", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "client";
  manager._roomCode = "AE4-ABCDE";
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeout = globalThis.clearTimeout;
  let scheduled = null;
  let cleared = null;
  try {
    globalThis.setTimeout = (callback, delay) => {
      scheduled = { callback, delay };
      return { reconnectTimer: true };
    };
    globalThis.clearTimeout = (timer) => { cleared = timer; };
    manager._scheduleReconnect("test disconnect");
    assert.equal(state.remotePlayer.active, false);
    assert.match(state.coopStatus, /obnovujem/);
    assert.equal(scheduled.delay, 1000);
    assert.equal(typeof scheduled.callback, "function");
    manager.disconnect();
    assert.deepEqual(cleared, { reconnectTimer: true });
    assert.equal(manager._roomCode, "");
    assert.equal(manager._reconnectTimer, null);
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    globalThis.clearTimeout = originalClearTimeout;
  }
});

test("reconnect backoff increases and is capped at ten seconds", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "client";
  manager._roomCode = "AE4-ABCDE";
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeout = globalThis.clearTimeout;
  const delays = [];
  try {
    globalThis.setTimeout = (_callback, delay) => {
      delays.push(delay);
      return { timer: delays.length };
    };
    globalThis.clearTimeout = () => {};
    for (let i = 0; i < 6; i++) {
      manager._scheduleReconnect();
      manager._reconnectTimer = null;
    }
    assert.deepEqual(delays, [1000, 2000, 4000, 8000, 8000, 8000]);
    assert.equal(manager._reconnectAttempts, 6);
    manager.disconnect();
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    globalThis.clearTimeout = originalClearTimeout;
  }
});


test("host schedules bounded relay recovery after its stream closes", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "host";
  manager._relayRoom = "AE4-ABCDE";
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeout = globalThis.clearTimeout;
  let scheduled = null;
  let cleared = null;
  try {
    globalThis.setTimeout = (callback, delay) => {
      scheduled = { callback, delay };
      return { hostRelayTimer: true };
    };
    globalThis.clearTimeout = (timer) => { cleared = timer; };
    manager._scheduleHostRelayReconnect();
    assert.equal(scheduled.delay, 1000);
    assert.equal(typeof scheduled.callback, "function");
    manager.disconnect();
    assert.deepEqual(cleared, { hostRelayTimer: true });
    assert.equal(manager._hostRelayReconnectTimer, null);
    assert.equal(manager._relayRoom, "");
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    globalThis.clearTimeout = originalClearTimeout;
  }
});

test("host relay reconnect backoff is capped at eight seconds", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "host";
  manager._relayRoom = "AE4-ABCDE";
  const originalSetTimeout = globalThis.setTimeout;
  const delays = [];
  try {
    globalThis.setTimeout = (_callback, delay) => {
      delays.push(delay);
      return { timer: delays.length };
    };
    for (let i = 0; i < 6; i++) {
      manager._scheduleHostRelayReconnect();
      manager._hostRelayReconnectTimer = null;
    }
    assert.deepEqual(delays, [1000, 2000, 4000, 8000, 8000, 8000]);
    assert.equal(manager._hostRelayReconnectAttempts, 6);
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    manager.disconnect();
  }
});


test("remote player rendering position eases toward the latest network target", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "client";
  state.remotePlayer.active = true;
  state.remotePlayer.x = 10;
  state.remotePlayer.y = 10;
  state.remotePlayer.targetX = 12;
  state.remotePlayer.targetY = 10;
  manager.update(1 / 30);
  assert.ok(state.remotePlayer.x > 10);
  assert.ok(state.remotePlayer.x < 12);
  assert.equal(state.remotePlayer.y, 10);
  for (let i = 0; i < 30; i++) manager.update(1 / 30);
  assert.ok(Math.abs(state.remotePlayer.x - 12) < 0.01);
});

test("relay movement keeps only the newest packet while a request is in flight", async () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "client";
  manager._relayClientToken = "test-token";
  const originalFetch = globalThis.fetch;
  const originalRelayUrl = window.FACTORY_COOP_RELAY_URL;
  window.FACTORY_COOP_RELAY_URL = "http://localhost:3000";
  const requests = [];
  let releaseFirst;
  globalThis.fetch = (_url, options) => new Promise((resolve) => {
    requests.push(JSON.parse(options.body));
    if (requests.length === 1) releaseFirst = () => resolve({ ok: true });
    else resolve({ ok: true });
  });
  try {
    const first = manager._postRelay("client", "AE4-ABCDE", "", { type: "player_move", x: 1, y: 12 });
    await Promise.resolve();
    await manager._postRelay("client", "AE4-ABCDE", "", { type: "player_move", x: 2, y: 12 });
    await manager._postRelay("client", "AE4-ABCDE", "", { type: "player_move", x: 3, y: 12 });
    assert.equal(requests.length, 1);
    releaseFirst();
    await first;
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.deepEqual(requests.map((request) => request.payload.x), [1, 3]);
  } finally {
    globalThis.fetch = originalFetch;
    window.FACTORY_COOP_RELAY_URL = originalRelayUrl;
  }
});



test("remote interpolation adapts to movement packet jitter", () => {
  const realNow = Date.now;
  let now = 300000;
  Date.now = () => now;
  try {
    const state = createInitialState();
    const manager = new CoopManager(state);
    const connection = { open: true };
    manager.role = "client";
    manager.conn = connection;
    state.remotePlayer.active = true;
    state.remotePlayer.x = 10;
    state.remotePlayer.y = 10;
    state.remotePlayer.targetX = 10;
    state.remotePlayer.targetY = 10;

    manager._handleMessage({ type: "player_move", x: 10.1, y: 10 }, connection);
    now += 50;
    manager._handleMessage({ type: "player_move", x: 10.2, y: 10 }, connection);
    now += 150;
    manager._handleMessage({ type: "player_move", x: 10.3, y: 10 }, connection);

    assert.ok(state.remotePlayer._moveJitterMs > 0);
    const jitter = state.remotePlayer._moveJitterMs;
    state.remotePlayer.x = 10;
    state.remotePlayer.targetX = 12;
    manager.update(1 / 30);

    const fixedRateDelta = 2 * (1 - Math.exp(-18 / 30));
    assert.ok(state.remotePlayer.x - 10 < fixedRateDelta);
    assert.ok(state.remotePlayer._moveJitterMs >= jitter);
  } finally {
    Date.now = realNow;
  }
});


test("cancelled relay join cannot restore a Co-op connection after disconnect", async () => {
  const OriginalEventSource = globalThis.EventSource;
  class MockEventSource {
    constructor(url) {
      this.url = url;
      this.handlers = new Map();
      this.closed = false;
      MockEventSource.latest = this;
    }
    addEventListener(name, callback) {
      this.handlers.set(name, callback);
    }
    close() {
      this.closed = true;
    }
    emit(name, data = {}) {
      this.handlers.get(name)?.({ data: JSON.stringify(data) });
    }
  }

  globalThis.EventSource = MockEventSource;
  try {
    const state = createInitialState();
    const manager = new CoopManager(state);
    manager.role = "client";
    manager._roomCode = "AE4-ABCDE";
    manager._checkHttpRelayAvailable = async () => true;

    const pendingJoin = manager._connectClientRelay("AE4-ABCDE", manager._sessionId);
    await new Promise((resolve) => setImmediate(resolve));
    const source = MockEventSource.latest;
    assert.ok(source, "relay EventSource should be created");

    manager.disconnect();
    assert.equal(source.closed, true);
    source.emit("relay_ready", { token: "late-token" });

    const result = await pendingJoin;
    assert.equal(result.ok, false);
    assert.equal(manager.conn, null);
    assert.equal(manager.transport, "none");
    assert.equal(manager.role, "none");
    assert.equal(manager._relayClientToken, "");
    assert.equal(state.coopStatus, "Singleplayer");
  } finally {
    if (OriginalEventSource === undefined) delete globalThis.EventSource;
    else globalThis.EventSource = OriginalEventSource;
  }
});
