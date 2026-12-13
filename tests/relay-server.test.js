import test, { after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

process.env.PORT = "0";
const { server, writeSseHeartbeat } = await import("../server.js");
await once(server, "listening");
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const openReaders = [];

async function readSseEvent(reader) {
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) throw new Error("SSE stream closed before an event arrived");
    buffer += new TextDecoder().decode(value);
    const boundary = buffer.indexOf("\n\n");
    if (boundary < 0) continue;
    const block = buffer.slice(0, boundary);
    const event = block.match(/^event: (.+)$/m)?.[1] || "message";
    const data = block.match(/^data: (.+)$/m)?.[1] || "{}";
    return { event, data: JSON.parse(data) };
  }
}

async function openStream(query) {
  const response = await fetch(`${baseUrl}/api/coop/stream?${query}`);
  const reader = response.body.getReader();
  openReaders.push(reader);
  const firstEvent = await readSseEvent(reader);
  return { response, reader, ...firstEvent };
}

async function postMessage(body) {
  return fetch(`${baseUrl}/api/coop/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

after(async () => {
  for (const reader of openReaders) {
    try { await reader.cancel(); } catch (_) {}
  }
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
});

test("relay sessions authenticate host and client identities", async () => {
  const room = "AE4-TEST1";
  const host = await openStream(`room=${room}&role=host&peerId=host_test`);
  assert.equal(host.event, "relay_ready");
  assert.equal(host.data.role, "host");
  assert.match(host.data.token, /^[a-f0-9]{64}$/);

  const client = await openStream(`room=${room}&role=client&peerId=client_test`);
  assert.equal(client.event, "relay_ready");
  assert.equal(client.data.role, "client");
  assert.match(client.data.token, /^[a-f0-9]{64}$/);

  const baseClientMessage = {
    room,
    fromRole: "client",
    peerId: "client_test",
    payload: { type: "client_action", reqId: 1, payload: { kind: "order_cancel" } }
  };

  const badClientToken = await postMessage({ ...baseClientMessage, token: "wrong-token" });
  assert.equal(badClientToken.status, 403);

  const goodClientToken = await postMessage({ ...baseClientMessage, token: client.data.token });
  assert.equal(goodClientToken.status, 200);

  const spoofedPeer = await postMessage({
    ...baseClientMessage,
    peerId: "other_client",
    token: client.data.token
  });
  assert.equal(spoofedPeer.status, 403);

  const clientForbiddenType = await postMessage({
    ...baseClientMessage,
    token: client.data.token,
    payload: { type: "state_sync", snapshot: {} }
  });
  assert.equal(clientForbiddenType.status, 400);

  const baseHostMessage = {
    room,
    fromRole: "host",
    peerId: "host_test",
    targetPeerId: "client_test",
    payload: { type: "state_sync", snapshot: {} }
  };

  const badHostToken = await postMessage({ ...baseHostMessage, token: "wrong-token" });
  assert.equal(badHostToken.status, 403);

  const goodHostToken = await postMessage({ ...baseHostMessage, token: host.data.token });
  assert.equal(goodHostToken.status, 200);

  // The host's own avatar is replicated to clients over the same authenticated relay.
  const hostMovement = await postMessage({
    ...baseHostMessage,
    token: host.data.token,
    payload: { type: "player_move", x: 12.5, y: 12, dirX: 1, dirY: 0, animState: "walk" }
  });
  assert.equal(hostMovement.status, 200);

  const hostHijack = await openStream(`room=${room}&role=host&peerId=intruder`);
  assert.equal(hostHijack.event, "relay_error");
  assert.equal(hostHijack.data.error, "host_auth_failed");

  const thirdClient = await openStream(`room=${room}&role=client&peerId=third_client`);
  assert.equal(thirdClient.event, "relay_error");
  assert.equal(thirdClient.data.error, "room_full");
});


test("relay limits message bursts per authenticated client", async () => {
  const room = "AE4-RATE1";
  await openStream(`room=${room}&role=host&peerId=host_rate`);
  const client = await openStream(`room=${room}&role=client&peerId=client_rate`);

  const requests = Array.from({ length: 31 }, (_, index) => postMessage({
    room,
    fromRole: "client",
    peerId: "client_rate",
    token: client.data.token,
    payload: { type: "player_move", x: 10 + index / 100, y: 10 }
  }));
  const responses = await Promise.all(requests);
  const statuses = responses.map((response) => response.status);
  assert.equal(statuses.filter((status) => status === 200).length, 30);
  assert.equal(statuses.filter((status) => status === 429).length, 1);
});


test("relay heartbeat writes a valid SSE comment frame", () => {
  const chunks = [];
  const response = {
    writableEnded: false,
    write(chunk) { chunks.push(chunk); }
  };

  assert.equal(writeSseHeartbeat(response), true);
  assert.deepEqual(chunks, [": ping" + String.fromCharCode(10, 10)]);
  response.writableEnded = true;
  assert.equal(writeSseHeartbeat(response), false);
  assert.equal(chunks.length, 1);
});


test("relay API supports cross-origin browser clients from the static game host", async () => {
  const preflight = await fetch(`${baseUrl}/api/coop/send`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://nosayy.github.io",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type"
    }
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "*");
  assert.match(preflight.headers.get("access-control-allow-methods") || "", /POST/);
});
