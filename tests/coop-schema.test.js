import test from "node:test";
import assert from "node:assert/strict";
import { CoopManager } from "../Coop/coopManager.js";
import { createInitialState } from "../Core/state.js";

test("Co-op schema guard rejects malformed incoming packets and logs the protocol error", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "client";
  const originalError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args);
  try {
    manager._handleMessage({ type: "player_move", x: Number.NaN, y: 4 }, { open: true });
    manager._handleMessage({ x: 4, y: 4 }, { open: true });
  } finally {
    console.error = originalError;
  }
  assert.equal(logged.length, 2);
  assert.equal(logged[0][0], "[NET_SCHEMA_ERROR]");
  assert.equal(logged[1][0], "[NET_SCHEMA_ERROR]");
});

test("Co-op schema guard blocks malformed outgoing packets before transport send", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "client";
  const sent = [];
  manager.conn = { open: true, send: (packet) => sent.push(packet) };
  const originalError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args);
  try {
    manager._sendRaw({ type: "state_sync", snapshot: { credits: undefined } });
    manager._sendRaw({ type: "player_move", x: Number.NaN, y: 4 });
  } finally {
    console.error = originalError;
  }
  assert.equal(sent.length, 0);
  assert.equal(logged.length, 2);
  assert.ok(logged.every((entry) => entry[0] === "[NET_SCHEMA_ERROR]"));
});

test("Co-op schema guard allows valid protocol packets", () => {
  const state = createInitialState();
  const manager = new CoopManager(state);
  manager.role = "client";
  const sent = [];
  manager.conn = { open: true, send: (packet) => sent.push(packet) };
  manager._sendRaw({ type: "player_move", x: 4, y: 5 });
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0], { type: "player_move", x: 4, y: 5 });
});
