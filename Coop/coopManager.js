
function validateNetworkPacket(packet) {
  const issues = [];
  if (!packet || typeof packet !== "object" || Array.isArray(packet)) {
    issues.push("packet must be an object");
  } else {
    const type = packet.type;
    if (typeof type !== "string" || !type.trim()) issues.push("type must be a non-empty string");
    const requireValue = (object, key, predicate, label = key) => {
      if (!object || object[key] === undefined || !predicate(object[key])) issues.push(label + " is missing or invalid");
    };
    if (type === "player_move") {
      requireValue(packet, "x", Number.isFinite);
      requireValue(packet, "y", Number.isFinite);
    } else if (type === "client_action") {
      requireValue(packet, "reqId", Number.isSafeInteger);
      requireValue(packet, "payload", (value) => Boolean(value && typeof value === "object" && !Array.isArray(value)));
      requireValue(packet.payload, "kind", (value) => typeof value === "string" && value.trim().length > 0, "payload.kind");
    } else if (type === "client_action_ack") {
      requireValue(packet, "reqId", Number.isSafeInteger);
      requireValue(packet, "ok", (value) => typeof value === "boolean");
    } else if (type === "state_sync") {
      requireValue(packet, "snapshot", (value) => Boolean(value && typeof value === "object" && !Array.isArray(value)));
      requireValue(packet.snapshot, "credits", Number.isFinite, "snapshot.credits");
    }
    const seen = new WeakSet();
    const inspectNumbers = (value, path) => {
      if (!value || typeof value !== "object") {
        if (typeof value === "number" && Number.isNaN(value)) issues.push(path + " is NaN");
        return;
      }
      if (seen.has(value)) return;
      seen.add(value);
      for (const key of Object.keys(value)) inspectNumbers(value[key], path + "." + key);
    };
    inspectNumbers(packet, "packet");
  }
  if (issues.length) {
    try { console.error("[NET_SCHEMA_ERROR]", { issues, packet }); } catch (_) {}
    return false;
  }
  return true;
}

function sendValidatedPacket(connection, packet) {
  if (!validateNetworkPacket(packet)) return false;
  try { connection?.send?.(packet); return true; }
  catch (error) {
    try { console.error("[NET_SCHEMA_ERROR]", { issues: ["send failed: " + (error?.message || error)], packet }); } catch (_) {}
    return false;
  }
}

import { isPlayerPathAllowed } from "../Core/simulation.js";
import { getExpectedCarryMax, getTotalCarried } from "../Core/state.js";

const PEER_OPTIONS = {
  debug: 1,
  config: {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
      { urls: "stun:stun2.l.google.com:19302" },
      { urls: "stun:stun.cloudflare.com:3478" }
    ],
    iceCandidatePoolSize: 4
  }
};

function normalizeRoomCode(raw) {
  let clean = String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (/^[A-Z0-9]{5}$/.test(clean)) {
    clean = `AE4-${clean}`;
  } else if (/^AE4[A-Z0-9]{5}$/.test(clean)) {
    clean = `AE4-${clean.slice(3)}`;
  }
  return clean;
}

function getRelayBaseUrl() {
  const metaUrl = typeof document !== "undefined"
    ? document.querySelector('meta[name="factory-coop-relay"]')?.content
    : "";
  const configured = String(window.FACTORY_COOP_RELAY_URL || metaUrl || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  const location = window.location;
  if (!location) return "";
  const host = String(location.hostname || "");
  if (host === "localhost" || host === "127.0.0.1") return location.origin || "";
  // GitHub Pages serves static files only; a same-origin /api path cannot host the relay.
  if (host.endsWith("github.io")) return "";
  return location.origin || "";
}

function relayUrl(path) {
  const base = getRelayBaseUrl();
  return base ? base + path : '';
}
function formatPeerError(err) {
  const type = err?.type || "";
  switch (type) {
    case "peer-unavailable":
      return "Miestnosť sa nenašla (skontroluj kód alebo pripojenie hosta)";
    case "unavailable-id":
      return "Kód miestnosti je obsadený";
    case "network":
    case "socket-error":
    case "socket-closed":
      return "Výpadok signálovej siete";
    case "webrtc":
      return "Chyba WebRTC P2P spojenia";
    case "browser-incompatible":
      return "Prehliadač nepodporuje WebRTC";
    default:
      return err?.message || type || "Neznáma chyba spojenia";
  }
}

export class CoopManager {
  constructor(state, onApplyRemoteAction, onApplyClientAck, onClientJoinReset) {
    this.state = state;
    this.onApplyRemoteAction = onApplyRemoteAction || null;
    this.onApplyClientAck = onApplyClientAck || null;
    this.onClientJoinReset = onClientJoinReset || null;
    this.peer = null;
    this.conn = null;
    this.connections = [];
    this.myId = "";
    this.role = "none"; // "host" | "client" | "none"
    this.transport = "none"; // "p2p" | "relay" | "none"
    this.lastPacketTick = 0;
    this.lastPacketAt = 0;
    this.syncTimer = 0;
    this.snapshotTimer = 0;
    this.idleHeartbeat = 0;
    this._lastMoveSig = "";
    this._reqSeq = 1;
    this._pendingReqs = new Map();
    this._optimisticBuildings = new Map();
    this._seenActionReqs = new WeakMap();
    this._relaySource = null;
    this._relayPeerId = `p_${Math.random().toString(36).slice(2, 9)}`;
    this._relayRoom = "";
    this._relayHostToken = "";
    this._relayClientToken = "";
    this._relayMoveBusy = false;
    this._relaySyncBusy = false;
    this._relayCheckedAt = 0;
    this._busy = false;
    this._sessionId = 0;
    this._roomCode = "";
    this._reconnectTimer = null;
    this._reconnectAttempts = 0;
    this._hostRelayReconnectTimer = null;
    this._hostRelayReconnectAttempts = 0;

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          this._handleResume();
        }
      });
    }
  }

  _scheduleReconnect(reason = "") {
    if (this.role !== "client" || !this._roomCode || this._reconnectTimer || this._busy) return;
    const delay = Math.min(10000, 1000 * (2 ** Math.min(this._reconnectAttempts, 3)));
    this._reconnectAttempts += 1;
    this.state.remotePlayer.active = false;
    this.state.coopStatus = "Spojenie prerušené – obnovujem...";
    this.state.statusMessage = reason
      ? `Co-op: ${reason}. Pokúšam sa obnoviť spojenie.`
      : "Co-op spojenie sa obnovuje...";
    this._reconnectTimer = setTimeout(async () => {
      this._reconnectTimer = null;
      if (this.role !== "client" || !this._roomCode || this._busy) return;
      const room = this._roomCode;
      this.role = "client";
      const restored = await this.joinRoom(room);
      if (restored) {
        this._reconnectAttempts = 0;
        this.state.statusMessage = "Co-op spojenie bolo obnovené";
      } else {
        this.role = "client";
        this._scheduleReconnect("Opätovné pripojenie zlyhalo");
      }
    }, delay);
  }

  _scheduleHostRelayReconnect() {
    if (this.role !== "host" || !this._relayRoom || this._hostRelayReconnectTimer) return;
    const delay = Math.min(8000, 1000 * (2 ** Math.min(this._hostRelayReconnectAttempts, 3)));
    this._hostRelayReconnectAttempts += 1;
    this._hostRelayReconnectTimer = setTimeout(async () => {
      this._hostRelayReconnectTimer = null;
      if (this.role !== "host" || !this._relayRoom) return;
      const restored = await this._startHostRelay(this._relayRoom);
      if (!restored) this._scheduleHostRelayReconnect();
    }, delay);
  }

  _handleResume() {
    if (this.role === "client" && (!this.conn || !this.conn.open)) {
      this._scheduleReconnect("Návrat do hry");
    }
    if (this.peer && !this.peer.destroyed && this.peer.disconnected) {
      try {
        this.peer.reconnect();
      } catch (_) {}
    }
    if (
      this.role === "host" &&
      this._relayRoom &&
      (!this._relaySource || this._relaySource.readyState === 2)
    ) {
      this._startHostRelay(this._relayRoom);
    }
  }

  _generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "AE4-";
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  _destroyPeerOnly() {
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (_) {}
      this.peer = null;
    }
  }

  _destroyRelayOnly() {
    if (this._relaySource) {
      try {
        this._relaySource.close();
      } catch (_) {}
      this._relaySource = null;
    }
    this._relayRoom = "";
    this._relayMoveBusy = false;
    this._relayMovePending = null;
    this._relaySyncBusy = false;
  }

  _destroyPeer() {
    this.connections = [];
    this.conn = null;
    this.transport = "none";
    this._pendingReqs.clear();
    this._optimisticBuildings.clear();
    this._lastMoveSig = "";
    this._destroyPeerOnly();
    this._destroyRelayOnly();
    this._relayHostToken = "";
    this._relayClientToken = "";
  }

  disconnect() {
    this._sessionId += 1;
    this._busy = false;
    if (this._reconnectTimer) clearTimeout(this._reconnectTimer);
    if (this._hostRelayReconnectTimer) clearTimeout(this._hostRelayReconnectTimer);
    this._reconnectTimer = null;
    this._hostRelayReconnectTimer = null;
    this._hostRelayReconnectAttempts = 0;
    this._roomCode = "";
    this._reconnectAttempts = 0;
    this._destroyPeer();
    this.role = "none";
    this.myId = "";
    if (this.state.remotePlayer) {
      this.state.remotePlayer.active = false;
    }
    this.state.coopStatus = "Singleplayer";
    this.state.statusMessage = "Odpojené z Co-op relácie";
  }

  isPending(tag) {
    if (!tag) return false;
    const now = Date.now();
    for (const [reqId, info] of this._pendingReqs.entries()) {
      if (info.expiresAt <= now) {
        this._pendingReqs.delete(reqId);
      } else if (info.tag === tag) {
        return true;
      }
    }
    return false;
  }

  setOptimisticBuildingPatch(buildingId, patch) {
    if (!buildingId || !patch) return;
    const prev = this._optimisticBuildings.get(buildingId) || {};
    this._optimisticBuildings.set(buildingId, {
      ...prev,
      ...patch,
      expiresAt: Date.now() + 1200
    });
  }

  _canUseHttpRelay() {
    if (typeof window === "undefined" || typeof EventSource !== "function") return false;
    const proto = window.location?.protocol || "";
    const host = window.location?.hostname || "";
    if (proto !== "http:" && proto !== "https:") return false;
    if (host === "localhost" && !window.location?.port) return false;
    return true;
  }

  async _checkHttpRelayAvailable() {
    if (!this._canUseHttpRelay()) return false;
    if (this._relayAvailable === true) return true;
    // A sleeping/free relay may wake after the first probe. Do not cache a
    // negative health check forever; retry it after a short cooldown.
    if (this._relayAvailable === false && Date.now() - this._relayCheckedAt < 5000) return false;
    const endpoint = relayUrl("/api/coop/health");
    if (!endpoint) {
      this._relayAvailable = false;
      this._relayCheckedAt = Date.now();
      return false;
    }
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(endpoint, { signal: ctrl.signal });
      const contentType = res.headers.get("content-type") || "";
      this._relayAvailable = res.ok && contentType.includes("application/json");
    } catch (_) {
      this._relayAvailable = false;
    } finally {
      clearTimeout(timeout);
      this._relayCheckedAt = Date.now();
    }
    return this._relayAvailable;
  }

  async _postRelay(fromRole, room, targetPeerId, payload) {
    if (!validateNetworkPacket(payload)) return;
    const kind = payload?.type || "";
    if (kind === "player_move") {
      if (this._relayMoveBusy) {
        this._relayMovePending = { fromRole, room, targetPeerId, payload };
        return;
      }
      this._relayMoveBusy = true;
    } else if (kind === "state_sync") {
      if (this._relaySyncBusy) return;
      this._relaySyncBusy = true;
    }

    try {
      const endpoint = relayUrl("/api/coop/send");
      if (!endpoint) return;
      await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room,
          fromRole,
          peerId: this._relayPeerId,
          token: fromRole === "host" ? this._relayHostToken : this._relayClientToken,
          targetPeerId: targetPeerId || "",
          payload
        })
      });
    } catch (_) {
    } finally {
      if (kind === "player_move") {
        this._relayMoveBusy = false;
        const pending = this._relayMovePending;
        this._relayMovePending = null;
        if (pending && this.role !== "none") {
          this._postRelay(pending.fromRole, pending.room, pending.targetPeerId, pending.payload);
        }
      } else if (kind === "state_sync") this._relaySyncBusy = false;
    }
  }

  async _startHostRelay(roomCode) {
    if (!(await this._checkHttpRelayAvailable())) return false;
    this._destroyRelayOnly();
    this._relayRoom = roomCode;

    return new Promise((resolve) => {
      let settled = false;
      const url = relayUrl(`/api/coop/stream?room=${encodeURIComponent(roomCode)}&role=host&peerId=${encodeURIComponent(this._relayPeerId)}&authToken=${encodeURIComponent(this._relayHostToken)}`);
      const es = new EventSource(url);
      this._relaySource = es;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      }, 3500);

      es.addEventListener("relay_ready", (ev) => {
        let data = {};
        try {
          data = JSON.parse(ev.data || "{}");
        } catch (_) {}
        if (typeof data.token === "string") this._relayHostToken = data.token;
        this._hostRelayReconnectAttempts = 0;
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(true);
        }
      });

      es.addEventListener("peer_join", (ev) => {
        if (this.role !== "host") return;
        let data = {};
        try {
          data = JSON.parse(ev.data || "{}");
        } catch (_) {}
        const cId = data.peerId;
        if (!cId) return;

        let vConn = this.connections.find((c) => c._isRelay && c.peerId === cId);
        if (!vConn) {
          vConn = {
            _isRelay: true,
            peerId: cId,
            open: true,
            send: (msg) => this._postRelay("host", roomCode, cId, msg)
          };
          this.connections.push(vConn);
        }
        vConn.open = true;
        this.transport = "relay";
        this._activateRemotePlayer();
        this.state.coopStatus = `Pripojený (${this.connections.length} hráč • Relay)`;
        this.state.statusMessage = "Spoluhráč sa pripojil do miestnosti (Relay)";
        this._relaySyncBusy = false;
        this.sendStateSnapshot();
      });

      es.addEventListener("peer_leave", (ev) => {
        let data = {};
        try {
          data = JSON.parse(ev.data || "{}");
        } catch (_) {}
        const cId = data.peerId;
        this.connections = this.connections.filter((c) => !(c._isRelay && c.peerId === cId));
        this.state.remotePlayer.active = this.connections.length > 0;
        this.state.coopStatus = this.connections.length > 0
          ? `Pripojený (${this.connections.length} hráč)`
          : "Host (čaká na hráča)";
      });

      es.addEventListener("message", (ev) => {
        let data = {};
        try {
          data = JSON.parse(ev.data || "{}");
        } catch (_) {}
        const vConn = this.connections.find((c) => c._isRelay && c.peerId === data.peerId) || null;
        if (data.payload) {
          this._handleMessage(data.payload, vConn);
        }
      });

      es.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          es.close();
          if (this._relaySource === es) this._relaySource = null;
          resolve(false);
        } else if (es.readyState === 2 && this._relaySource === es) {
          this._relaySource = null;
          this.connections = this.connections.filter((connection) => !connection._isRelay);
          if (this.connections.length === 0) {
            this.state.remotePlayer.active = false;
            this.state.coopStatus = "Host (obnovujem Relay spojenie...)";
          }
          this._scheduleHostRelayReconnect();
        }
      };
    });
  }

  async _connectClientRelay(roomCode, sessionId = this._sessionId) {
    if (!(await this._checkHttpRelayAvailable())) {
      return { ok: false, reason: "Záložný relay nie je na tomto hostingu dostupný" };
    }
    if (sessionId !== this._sessionId || this.role !== "client" || this._roomCode !== roomCode) {
      return { ok: false, reason: "Pripájanie bolo zrušené" };
    }
    this._destroyRelayOnly();
    this._relayRoom = roomCode;

    return new Promise((resolve) => {
      let settled = false;
      const url = relayUrl(`/api/coop/stream?room=${encodeURIComponent(roomCode)}&role=client&peerId=${encodeURIComponent(this._relayPeerId)}&authToken=${encodeURIComponent(this._relayClientToken)}`);
      const es = new EventSource(url);
      this._relaySource = es;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          es.close();
          if (this._relaySource === es) this._relaySource = null;
          resolve({ ok: false, reason: "Časový limit pripojenia k miestnosti vypršal" });
        }
      }, 5000);

      es.addEventListener("relay_ready", (ev) => {
        if (sessionId !== this._sessionId || this.role !== "client" || this._roomCode !== roomCode || this._relaySource !== es) {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            es.close();
            resolve({ ok: false, reason: "Pripájanie bolo zrušené" });
          }
          return;
        }
        let data = {};
        try {
          data = JSON.parse(ev.data || "{}");
        } catch (_) {}
        if (typeof data.token === "string") this._relayClientToken = data.token;
        if (settled) return;
        settled = true;
        clearTimeout(timer);

        const vConn = {
          _isRelay: true,
          peerId: roomCode,
          open: true,
          send: (msg) => this._postRelay("client", roomCode, "", msg)
        };
        this.conn = vConn;
        this.transport = "relay";
        this.state.coopStatus = "Pripojený k hostovi (Relay)";
        this.state.statusMessage = "Pripojené k Co-op miestnosti (záložné spojenie)";
        resolve({ ok: true });
      });

      es.addEventListener("relay_error", (ev) => {
        let data = {};
        try {
          data = JSON.parse(ev.data || "{}");
        } catch (_) {}
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          es.close();
          if (this._relaySource === es) this._relaySource = null;
          resolve({ ok: false, reason: data.message || "Miestnosť sa nenašla" });
        }
      });

      es.addEventListener("host_left", () => {
        if (this.conn && this.conn._isRelay) {
          this.conn.open = false;
        }
        this.state.remotePlayer.active = false;
        this.state.coopStatus = "Host sa znovu pripája...";
        this.state.statusMessage = "Spojenie s hostom sa obnovuje";
      });

      es.addEventListener("host_restored", () => {
        if (this.conn && this.conn._isRelay) {
          this.conn.open = true;
          this.state.coopStatus = "Pripojený k hostovi (Relay)";
          this.state.statusMessage = "Spojenie s hostom bolo obnovené";
          this._sendRaw(this._buildMovePacket());
        }
      });

      es.addEventListener("message", (ev) => {
        let data = {};
        try {
          data = JSON.parse(ev.data || "{}");
        } catch (_) {}
        if (data.payload) {
          this._handleMessage(data.payload, this.conn);
        }
      });

      es.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          es.close();
          if (this._relaySource === es) this._relaySource = null;
          resolve({ ok: false, reason: "Relay server neodpovedá" });
        } else if (es.readyState === 2 && this._relaySource === es) {
          this._relaySource = null;
          if (this.conn?._isRelay) {
            this.conn.open = false;
            this._scheduleReconnect("Záložné spojenie vypadlo");
          }
        }
      };
    });
  }

  _activateRemotePlayer() {
    const rp = this.state.remotePlayer;
    if (!rp) return;
    // The guest avatar is reset to this deterministic spawn on every join.
    // Start the host-side movement clock here so the first packet is validated too.
    rp.x = 11.5;
    rp.y = 12.2;
    rp.targetX = 11.5;
    rp.targetY = 12.2;
    rp._velocityX = 0;
    rp._velocityY = 0;
    rp._lastPacketAt = 0;
    rp._moveIntervalMs = 50;
    rp._moveJitterMs = 0;
    rp.animState = "idle";
    rp.active = true;
    rp._lastMoveAt = Date.now();
  }

  _setupConnection(conn, onFail, sessionId = this._sessionId) {
    conn.on("open", () => {
      if (sessionId !== this._sessionId) {
        try { conn.close(); } catch (_) {}
        return;
      }
      if (this.role === "host") {
        if (!this.connections.includes(conn) && this.connections.some((existing) => existing.open)) {
          try {
            sendValidatedPacket(conn, { type: "room_full" });
            conn.close();
          } catch (_) {}
          return;
        }
        if (!this.connections.includes(conn)) {
          this.connections.push(conn);
        }
        this.transport = "p2p";
        this._activateRemotePlayer();
        this.state.coopStatus = `Pripojený (${this.connections.length} hráč • P2P)`;
        this.state.statusMessage = "Spoluhráč sa pripojil do miestnosti";
        this.sendStateSnapshot();
      } else {
        this.conn = conn;
        this.transport = "p2p";
        this.state.coopStatus = "Pripojený k hostovi (P2P)";
        this.state.statusMessage = "Pripojené k Co-op miestnosti";
      }
    });

    conn.on("data", (msg) => {
      if (sessionId !== this._sessionId) return;
      this._handleMessage(msg, conn);
    });

    conn.on("iceStateChanged", (iceState) => {
      if (sessionId !== this._sessionId || iceState !== "failed") return;
      if (this.role === "client" && this.conn === conn) {
        this._scheduleReconnect("WebRTC spojenie zlyhalo");
      } else if (typeof onFail === "function") {
        onFail("Chyba WebRTC P2P (ICE zlyhalo)");
      }
    });

    conn.on("close", () => {
      if (sessionId !== this._sessionId) return;
      if (this.role === "host") {
        this.connections = this.connections.filter((c) => c !== conn);
        this.state.remotePlayer.active = this.connections.length > 0;
        this.state.coopStatus = this.connections.length > 0
          ? `Pripojený (${this.connections.length} hráč)`
          : "Host (čaká na hráča)";
      } else if (this.conn === conn) {
        this.conn = null;
        this.state.remotePlayer.active = false;
        this.state.coopStatus = "Odpojené od hosta";
        this._scheduleReconnect("Spojenie s hostom sa prerušilo");
      }
    });

    conn.on("error", (err) => {
      if (sessionId !== this._sessionId) return;
      const reason = formatPeerError(err);
      this.state.statusMessage = `Chyba Co-op spojenia: ${reason}`;
      if (typeof onFail === "function") {
        onFail(reason);
      }
    });
  }

  _handleMessage(msg, senderConn) {
    if (!validateNetworkPacket(msg)) return;
    this.lastPacketTick += 1;
    this.lastPacketAt = Date.now();

    if (msg.type === "room_full" && this.role === "client") {
      this.disconnect();
      this.state.coopStatus = "Miestnosť je plná (max. 2 hráči)";
      this.state.statusMessage = "Do tejto Co-op miestnosti sa už nedá pripojiť";
      return;
    }

    if (msg.type === "player_move") {
      if (this.role === "host" &&
          (!senderConn || !senderConn.open || !this.connections.includes(senderConn))) return;
      if (this.role === "client" &&
          (!senderConn || senderConn !== this.conn || !senderConn.open)) return;

      const rp = this.state.remotePlayer;
      const nx = Number(msg.x);
      const ny = Number(msg.y);
      const mapLimit = Math.max(1, Number(this.state.mapSize) || 34);
      if (!Number.isFinite(nx) || !Number.isFinite(ny) || nx < 0 || ny < 0 || nx >= mapLimit || ny >= mapLimit) {
        return;
      }

      const now = Date.now();
      let packetGapMs = 50;
      if (rp._lastPacketAt) {
        const rawGap = Math.max(0, now - rp._lastPacketAt);
        packetGapMs = Math.max(16, Math.min(2000, rawGap));
        if (rawGap <= 250) {
          const mean = Number.isFinite(rp._moveIntervalMs) ? rp._moveIntervalMs : packetGapMs;
          rp._moveJitterMs = Number.isFinite(rp._moveJitterMs)
            ? rp._moveJitterMs + (Math.abs(packetGapMs - mean) - rp._moveJitterMs) * 0.2
            : 0;
          rp._moveIntervalMs = mean + (packetGapMs - mean) * 0.1;
        } else {
          // A deliberate idle heartbeat / tab pause is not network jitter.
          rp._moveJitterMs = 0;
          rp._moveIntervalMs = 50;
        }
      }
      const previousX = Number.isFinite(rp.targetX) ? rp.targetX : rp.x;
      const previousY = Number.isFinite(rp.targetY) ? rp.targetY : rp.y;
      if (this.role === "host" && rp._lastMoveAt) {
        const elapsedMs = now - rp._lastMoveAt;
        // P2P normally sends every 50 ms; reject bursts instead of granting
        // a free minimum movement allowance for every received packet.
        if (elapsedMs < 30) return;
        const elapsed = Math.max(0, Math.min(1, elapsedMs / 1000));
        const exosuitTier = Math.max(1, Number(rp.upgrades?.exosuitTier) || 1);
        const maxSpeed = 4.5 + (exosuitTier - 1) * 0.6;
        const maxStep = Math.min(2, 0.02 + elapsed * maxSpeed * 1.05);
        if (Math.hypot(nx - previousX, ny - previousY) > maxStep) {
          return;
        }
      }
      if (!isPlayerPathAllowed(this.state, previousX, previousY, nx, ny)) {
        return;
      }

      // Odhad rýchlosti slúži iba na krátku vizuálnu predikciu medzi paketmi;
      // hostiteľské kontroly pohybu naďalej používajú prijaté autoritatívne súradnice.
      const packetSeconds = Math.max(0.016, packetGapMs / 1000);
      const measuredVX = Math.max(-6.5, Math.min(6.5, (nx - previousX) / packetSeconds));
      const measuredVY = Math.max(-6.5, Math.min(6.5, (ny - previousY) / packetSeconds));
      rp._velocityX = Math.hypot(nx - previousX, ny - previousY) < 0.002 ? 0 : measuredVX;
      rp._velocityY = Math.hypot(nx - previousX, ny - previousY) < 0.002 ? 0 : measuredVY;
      rp._lastPacketAt = now;
      rp._lastMoveAt = now;
      if (!rp.active || Math.hypot(nx - rp.x, ny - rp.y) > 4) {
        rp.x = nx;
        rp.y = ny;
      }
      rp.active = true;
      rp.targetX = nx;
      rp.targetY = ny;
      rp.dirX = Number.isFinite(msg.dirX) ? Math.max(-1, Math.min(1, msg.dirX)) : (rp.dirX ?? 1);
      rp.dirY = Number.isFinite(msg.dirY) ? Math.max(-1, Math.min(1, msg.dirY)) : (rp.dirY ?? 0);
      rp.animState = typeof msg.animState === "string" ? msg.animState.slice(0, 24) : "idle";
      rp.mineProgress = Number.isFinite(msg.mineProgress) ? Math.max(0, Math.min(1, msg.mineProgress)) : 0;
      rp.inventory = rp.inventory || {};
      rp.carryCount = Number.isFinite(msg.carryCount) ? Math.max(0, Math.floor(msg.carryCount)) : getTotalCarried(rp);
      rp.carryItem = typeof msg.carryItem === "string" && msg.carryItem
        ? msg.carryItem
        : (msg.carryItem === null ? null : Object.keys(rp.inventory).find((itemId) => (Number(rp.inventory[itemId]) || 0) > 0) || null);
      return;
    }

    if (msg.type === "state_sync" && this.role === "client" && msg.snapshot) {
      const s = msg.snapshot;
      this.state.planetCompleted = Boolean(s.planetCompleted);
      this.state.credits = typeof s.credits === "number" ? s.credits : this.state.credits;
      this.state.powerUsed = typeof s.powerUsed === "number" ? s.powerUsed : this.state.powerUsed;
      this.state.powerGenerated = typeof s.powerGenerated === "number" ? s.powerGenerated : this.state.powerGenerated;
      this.state.powerEfficiency = typeof s.powerEfficiency === "number" ? s.powerEfficiency : this.state.powerEfficiency;

      if (typeof s.logisticsTier === "number") {
        this.state.upgrades = this.state.upgrades || {};
        this.state.upgrades.logisticsTier = s.logisticsTier;
      }

      if (Array.isArray(s.exploredTiles)) {
        this.state.exploredTiles = [...new Set(s.exploredTiles.map((value) => Math.floor(Number(value))).filter((value) => Number.isSafeInteger(value) && value >= 0 && value < Math.pow(Math.max(1, Number(this.state.mapSize) || 34), 2)))].slice(-Math.pow(Math.max(1, Number(this.state.mapSize) || 34), 2));
      }
      if (s.environment && typeof s.environment === "object") {
        this.state.environment = { ...this.state.environment, ...s.environment };
      }
      if (s.biomeEvents && typeof s.biomeEvents === "object") {
        this.state.biomeEvents = { ...this.state.biomeEvents, ...s.biomeEvents };
      }
      if (s.colony && typeof s.colony === "object") {
        this.state.colony = {
          ...this.state.colony,
          ...s.colony,
          colonists: Array.isArray(s.colony.colonists) ? s.colony.colonists.map((colonist) => ({ ...colonist })) : this.state.colony?.colonists || []
        };
      }
      if (s.drones && typeof s.drones === "object") {
        this.state.drones = {
          ...this.state.drones,
          ...s.drones,
          units: Array.isArray(s.drones.units) ? s.drones.units.map((drone) => ({ ...drone })) : this.state.drones?.units || []
        };
      }
      if (Array.isArray(s.blueprints)) {
        this.state.blueprints = s.blueprints.map((blueprint) => ({ ...blueprint }));
      }
      if (Array.isArray(s.ruins)) {
        const discoveredById = new Map(s.ruins.map((ruin) => [ruin.id, ruin]));
        this.state.ruins = (this.state.ruins || []).map((ruin) => {
          const synced = discoveredById.get(ruin.id);
          return synced ? { ...ruin, discovered: Boolean(synced.discovered), choice: synced.choice || null } : ruin;
        });
      }
      if (s.expeditionPad && typeof s.expeditionPad === "object") {
        this.state.expeditionPad = {
          ...this.state.expeditionPad,
          ...s.expeditionPad,
          mission: { ...(this.state.expeditionPad?.mission || {}), ...(s.expeditionPad.mission || {}) }
        };
      }
      if (s.campaign && typeof s.campaign === "object") {
        this.state.campaign = { ...this.state.campaign, ...s.campaign };
      }

      if (Array.isArray(s.zones)) {
        for (const rz of s.zones) {
          const lz = this.state.zones.find((z) => z.id === rz.id);
          if (lz) lz.unlocked = Boolean(rz.unlocked);
        }
      }

      if (s.hub?.storage) {
        this.state.hub.storage = {
          ...s.hub.storage
        };
      }

      if (s.furnaceSite) {
        this.state.furnaceSite = {
          ...this.state.furnaceSite,
          ...s.furnaceSite
        };
      }

      if (s.launchPad) {
        this.state.launchPad = {
          ...this.state.launchPad,
          ...s.launchPad
        };
      }

      if (s.research && typeof s.research === "object") {
        this.state.research = {
          ...this.state.research,
          ...s.research,
          unlocked: { ...(this.state.research?.unlocked || {}), ...(s.research.unlocked || {}) },
          expeditionsCompleted: { ...(this.state.research?.expeditionsCompleted || {}), ...(s.research.expeditionsCompleted || {}) },
          surveyedBiomes: Array.isArray(s.research.surveyedBiomes) ? [...s.research.surveyedBiomes] : this.state.research?.surveyedBiomes || [],
          biomeStoryClues: Array.isArray(s.research.biomeStoryClues) ? [...s.research.biomeStoryClues] : this.state.research?.biomeStoryClues || []
        };
        if (this.state.player) this.state.player.carryMax = getExpectedCarryMax(this.state);
      }

      if (s.orders && typeof s.orders === "object") {
        this.state.orders = {
          ...this.state.orders,
          ...s.orders,
          activeId: s.orders.activeId ?? null,
          completed: Number(s.orders.completed) || 0,
          completedIds: Array.isArray(s.orders.completedIds) ? [...s.orders.completedIds] : this.state.orders?.completedIds || []
        };
      }

      if (this.state.remotePlayer && s.hostPlayerInventory && typeof s.hostPlayerInventory === "object") {
        this.state.remotePlayer.inventory = { ...s.hostPlayerInventory };
        this.state.remotePlayer.carryMax = Number(s.hostPlayerCarryMax) || this.state.remotePlayer.carryMax || 12;
        this.state.remotePlayer.carryCount = getTotalCarried(this.state.remotePlayer);
        this.state.remotePlayer.carryItem = Object.keys(this.state.remotePlayer.inventory).find((itemId) => (Number(this.state.remotePlayer.inventory[itemId]) || 0) > 0) || null;
      }

      if (this.state.player && s.remotePlayerInventory && typeof s.remotePlayerInventory === "object") {
        this.state.player.inventory = { ...s.remotePlayerInventory };
        this.state.player.carryMax = Number(s.remoteCarryMax) || getExpectedCarryMax(this.state);
        if (s.remoteUpgrades && typeof s.remoteUpgrades === "object") {
          this.state.upgrades = this.state.upgrades || {};
          this.state.upgrades.backpackTier = Math.max(1, Number(s.remoteUpgrades.backpackTier) || 1);
          this.state.upgrades.exosuitTier = Math.max(1, Number(s.remoteUpgrades.exosuitTier) || 1);
          this.state.player.speed = 4.5 + (this.state.upgrades.exosuitTier - 1) * 0.6;
        }
      }

      if (Array.isArray(s.placedBuildings)) {
        const now = Date.now();
        for (const [bId, patch] of this._optimisticBuildings.entries()) {
          if (!patch || patch.expiresAt <= now) {
            this._optimisticBuildings.delete(bId);
            continue;
          }
          const target = s.placedBuildings.find((b) => b.id === bId);
          if (target) {
            if (patch.dir) target.dir = { ...patch.dir };
            if (typeof patch.x === "number") target.x = patch.x;
            if (typeof patch.y === "number") target.y = patch.y;
            if (patch.recipeId) target.recipeId = patch.recipeId;
          }
        }
        this.state.placedBuildings = s.placedBuildings;

        if (this.state._pendingSelectTile && Date.now() - this.state._pendingSelectTile.at < 2000) {
          const pt = this.state._pendingSelectTile;
          const found = s.placedBuildings.find((b) => b.x === pt.x && b.y === pt.y);
          if (found) {
            this.state.selectedBuildingId = found.id;
            this.state._pendingSelectTile = null;
          }
        }
      }
      return;
    }

    if (msg.type === "client_action" && this.role === "host" && this.onApplyRemoteAction) {
      // Only a connection registered by this host may submit gameplay actions.
      if (!senderConn || !senderConn.open || !this.connections.includes(senderConn)) return;
      if (!Number.isSafeInteger(msg.reqId) || msg.reqId < 1) return;

      let seen = this._seenActionReqs.get(senderConn);
      if (!seen) {
        seen = new Map();
        this._seenActionReqs.set(senderConn, seen);
      }
      if (seen.has(msg.reqId)) {
        try {
          sendValidatedPacket(senderConn, seen.get(msg.reqId));
        } catch (_) {}
        return;
      }

      const result = this.onApplyRemoteAction(msg.payload) || {};
      if (result.ok && result.invDelta && this.state.remotePlayer) {
        const inventory = this.state.remotePlayer.inventory || (this.state.remotePlayer.inventory = {});
        for (const [itemId, delta] of Object.entries(result.invDelta)) {
          const next = Math.max(0, (Number(inventory[itemId]) || 0) + (Number(delta) || 0));
          inventory[itemId] = next;
        }
        this.state.remotePlayer.carryCount = getTotalCarried(this.state.remotePlayer);
        this.state.remotePlayer.carryItem =
          Object.keys(inventory).find((itemId) => (Number(inventory[itemId]) || 0) > 0) || null;
      }

      const ack = {
        type: "client_action_ack",
        reqId: msg.reqId,
        ok: Boolean(result.ok),
        message: result.message || "",
        invDelta: result.invDelta || null,
        upgradeApplied: result.upgradeApplied || null,
        createdBuildingId: result.createdBuildingId || null
      };
      seen.set(msg.reqId, ack);
      if (seen.size > 256) seen.delete(seen.keys().next().value);
      try {
        sendValidatedPacket(senderConn, ack);
      } catch (_) {}

      this._relaySyncBusy = false;
      this.sendStateSnapshot();
      return;
    }

    if (msg.type === "client_action_ack" && this.role === "client") {
      if (msg.reqId != null) {
        const reqInfo = this._pendingReqs.get(msg.reqId);
        if (reqInfo?.buildingId) {
          const patch = this._optimisticBuildings.get(reqInfo.buildingId);
          if (!patch || !patch.reqId || patch.reqId === msg.reqId) {
            this._optimisticBuildings.delete(reqInfo.buildingId);
          }
        }
        this._pendingReqs.delete(msg.reqId);
      }
      if (this.onApplyClientAck) {
        this.onApplyClientAck(msg);
      }
    }
  }

  _sendRaw(data) {
    if (this.role === "host") {
      for (const c of this.connections) {
        if (c && c.open) {
          try {
            sendValidatedPacket(c, data);
          } catch (_) {}
        }
      }
    } else if (this.role === "client" && this.conn && this.conn.open) {
      try {
        sendValidatedPacket(this.conn, data);
      } catch (_) {}
    }
  }

  _buildMovePacket() {
    const p = this.state.player;
    return {
      type: "player_move",
      x: p.x,
      y: p.y,
      dirX: p.dirX ?? 1,
      dirY: p.dirY ?? 0,
      animState: p.animState || "idle",
      mineProgress: p.mineProgress || 0,
      carryItem: p.carryItem,
      carryCount: p.carryCount
    };
  }

  sendClientAction(payload, tag = "") {
    if (this.role === "client" && this.conn && this.conn.open) {
      const reqId = this._reqSeq++;
      if (tag || payload?.buildingId) {
        this._pendingReqs.set(reqId, {
          tag,
          buildingId: payload?.buildingId || "",
          expiresAt: Date.now() + 1400
        });
      }
      const p = this.state?.player;
      const enrichedPayload = p && typeof p.x === "number" && typeof p.y === "number"
        ? { ...payload, clientPos: { x: p.x, y: p.y } }
        : payload;
      try {
        this._relayMoveBusy = false;
        sendValidatedPacket(this.conn, this._buildMovePacket());
        sendValidatedPacket(this.conn, {
          type: "client_action",
          reqId,
          payload: enrichedPayload
        });
      } catch (_) {
        if (tag || payload?.buildingId) this._pendingReqs.delete(reqId);
      }
      return reqId;
    }
    return null;
  }

  sendStateSnapshot() {
    if (this.role !== "host" || this.connections.length === 0) return;
    const s = this.state;
    const snapshot = {
      planetCompleted: Boolean(s.planetCompleted),
      credits: Number(s.credits) || 0,
      powerUsed: Number(s.powerUsed) || 0,
      powerGenerated: Number(s.powerGenerated) || 0,
      powerEfficiency: Number(s.powerEfficiency ?? 1),
      logisticsTier: s.upgrades?.logisticsTier || 1,
      zones: s.zones.map((z) => ({ id: z.id, unlocked: Boolean(z.unlocked) })),
      exploredTiles: Array.isArray(s.exploredTiles) ? s.exploredTiles : [],
      environment: { ...(s.environment || {}) },
      biomeEvents: { ...(s.biomeEvents || {}) },
      colony: {
        ...(s.colony || {}),
        colonists: Array.isArray(s.colony?.colonists) ? s.colony.colonists.map((colonist) => ({ ...colonist })) : []
      },
      drones: {
        ...(s.drones || {}),
        units: Array.isArray(s.drones?.units) ? s.drones.units.map((drone) => ({ ...drone })) : []
      },
      blueprints: Array.isArray(s.blueprints) ? s.blueprints.map((blueprint) => ({ ...blueprint })) : [],
      ruins: Array.isArray(s.ruins) ? s.ruins.map((ruin) => ({ id: ruin.id, discovered: Boolean(ruin.discovered), choice: ruin.choice || null })) : [],
      expeditionPad: { ...(s.expeditionPad || {}), mission: { ...(s.expeditionPad?.mission || {}) } },
      hub: { storage: { ...(s.hub?.storage || {}) } },
      furnaceSite: { ...s.furnaceSite },
      launchPad: { ...s.launchPad, delivered: { ...(s.launchPad?.delivered || {}) }, totalDelivered: { ...(s.launchPad?.totalDelivered || {}) } },
      research: {
        ...(s.research || {}),
        unlocked: { ...(s.research?.unlocked || {}) },
        expeditionsCompleted: { ...(s.research?.expeditionsCompleted || {}) },
        surveyedBiomes: [...(s.research?.surveyedBiomes || [])],
        biomeStoryClues: [...(s.research?.biomeStoryClues || [])]
      },
      campaign: { ...(s.campaign || {}) },
      orders: { ...(s.orders || { activeId: null, completed: 0 }), completedIds: [...(s.orders?.completedIds || [])] },
      hostPlayerInventory: { ...(s.player?.inventory || {}) },
      hostPlayerCarryMax: Number(s.player?.carryMax) || 12,
      remotePlayerInventory: { ...(s.remotePlayer?.inventory || {}) },
      remoteCarryMax: Number(s.remotePlayer?.carryMax) || 12,
      remoteUpgrades: { ...(s.remotePlayer?.upgrades || { backpackTier: 1, exosuitTier: 1 }) },
      placedBuildings: s.placedBuildings
    };
    this._sendRaw({ type: "state_sync", snapshot });
  }

  update(dt) {
    if (this.role === "none") return;

    const remote = this.state.remotePlayer;
    if (remote?.active && Number.isFinite(remote.targetX) && Number.isFinite(remote.targetY)) {
      const step = Math.max(0, Math.min(0.25, Number(dt) || 0));
      // Pri kolísavom príchode paketov spomaľ vizuálne dobiehanie cieľa,
      // aby krátke sieťové medzery nepôsobili ako prudké trhnutia.
      const packetAgeMs = Math.max(0, Date.now() - (Number(remote._lastPacketAt) || Date.now()));
      if (packetAgeMs > 320) {
        remote.animState = "idle";
        remote._velocityX = 0;
        remote._velocityY = 0;
      }
      // Krátka predikcia (max. 60 ms) prekryje jitter siete; po nej sa
      // postava plynulo približuje k poslednému prijatému cieľu.
      const prediction = Math.min(0.06, packetAgeMs / 1000);
      const mapLimit = Math.max(1, Number(this.state.mapSize) || 34);
      const predictedX = Math.max(0.5, Math.min(mapLimit - 0.5,
        remote.targetX + (Number(remote._velocityX) || 0) * prediction));
      const predictedY = Math.max(0.5, Math.min(mapLimit - 0.5,
        remote.targetY + (Number(remote._velocityY) || 0) * prediction));
      const jitterMs = Math.max(0, Math.min(120, Number(remote._moveJitterMs) || 0));
      const followRate = Math.max(9, 18 - jitterMs * 0.075);
      const blend = 1 - Math.exp(-followRate * step);
      const dx = predictedX - remote.x;
      const dy = predictedY - remote.y;
      if (Math.hypot(dx, dy) < 0.008) {
        remote.x = predictedX;
        remote.y = predictedY;
      } else {
        remote.x += dx * blend;
        remote.y += dy * blend;
      }
    }

    const isRelay = this.role === "client"
      ? Boolean(this.conn?._isRelay)
      : this.connections.some((c) => c._isRelay);

    const moveInterval = isRelay ? 0.067 : 0.04;
    const snapInterval = isRelay ? 0.5 : 0.25;

    this.syncTimer += dt;
    this.idleHeartbeat += dt;
    if (this.syncTimer >= moveInterval) {
      this.syncTimer = 0;
      const p = this.state.player;
      const sig = `${p.x.toFixed(2)},${p.y.toFixed(2)},${(p.dirX ?? 1).toFixed(2)},${(p.dirY ?? 0).toFixed(2)},${p.animState || "idle"},${(p.mineProgress || 0).toFixed(2)}`;
      if (sig !== this._lastMoveSig || this.idleHeartbeat >= 0.6) {
        this._lastMoveSig = sig;
        this.idleHeartbeat = 0;
        this._sendRaw(this._buildMovePacket());
      }
    }

    if (this.role === "host" && this.connections.length > 0) {
      this.snapshotTimer += dt;
      if (this.snapshotTimer >= snapInterval) {
        this.snapshotTimer = 0;
        this.sendStateSnapshot();
      }
    }
  }

  async hostRoom() {
    if (this._busy) return this.myId || null;
    this._busy = true;

    try {
      this._destroyPeer();
      this.role = "host";
      const code = this._generateRoomCode();
      this.myId = code;
      this.state.coopStatus = "Vytváram miestnosť...";

      const relayPromise = this._startHostRelay(code);

      if (typeof window.Peer !== "function") {
        const relayOk = await relayPromise;
        if (relayOk) {
          this.transport = "relay";
          this.state.coopStatus = "Host (čaká na hráča • Relay)";
          this.state.statusMessage = `Miestnosť vytvorená: ${this.myId}`;
          return this.myId;
        }
        this.role = "none";
        this.state.coopStatus = "Chyba hosta: PeerJS sa nenačítal";
        this.state.statusMessage = "PeerJS sa nenačítal (skontroluj internet)";
        return null;
      }

      const peerId = await new Promise((resolve) => {
        let settled = false;
        const peer = new window.Peer(code, PEER_OPTIONS);
        this.peer = peer;

        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve(null);
          }
        }, 5500);

        peer.on("open", (id) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(id || code);
        });

        peer.on("connection", (conn) => {
          this._setupConnection(conn);
        });

        peer.on("disconnected", () => {
          if (this.peer === peer && !peer.destroyed) {
            setTimeout(() => {
              if (this.peer === peer && !peer.destroyed && peer.disconnected) {
                try {
                  peer.reconnect();
                } catch (_) {}
              }
            }, 900);
          }
        });

        peer.on("error", (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(null);
          } else {
            this.state.statusMessage = `Co-op signál: ${formatPeerError(err)}`;
          }
        });
      });

      const relayOk = await relayPromise;
      if (peerId) {
        this.myId = peerId;
        this.state.coopStatus = "Host (čaká na hráča)";
        this.state.statusMessage = `Miestnosť vytvorená: ${this.myId}`;
        return this.myId;
      }

      if (relayOk) {
        this.transport = "relay";
        this.state.coopStatus = "Host (čaká na hráča • Relay)";
        this.state.statusMessage = `Miestnosť vytvorená cez záložný server: ${this.myId}`;
        return this.myId;
      }

      this.role = "none";
      this.state.coopStatus = "Chyba hosta (nedostupný server)";
      this.state.statusMessage = "Nepodarilo sa vytvoriť Co-op miestnosť";
      return null;
    } finally {
      this._busy = false;
    }
  }

  async joinRoom(hostCode) {
    if (this._busy) return false;
    const cleanCode = normalizeRoomCode(hostCode);
    if (!cleanCode) return false;

    const sessionId = ++this._sessionId;
    this._busy = true;
    try {
      this._destroyPeer();
      this.role = "client";
      this._roomCode = cleanCode;
      this.state.coopStatus = "Pripájam sa...";
      this.state.statusMessage = `Pripájam sa k ${cleanCode}...`;

      let p2pError = "";
      if (typeof window.Peer === "function") {
        const p2pResult = await new Promise((resolve) => {
          let settled = false;
          const finish = (ok, reason = "") => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve({ ok, reason });
          };

          const peer = new window.Peer(PEER_OPTIONS);
          this.peer = peer;

          const timer = setTimeout(() => {
            finish(false, "Časový limit P2P spojenia vypršal");
          }, 4500);

          peer.on("open", (id) => {
            if (sessionId !== this._sessionId || this.role !== "client" || this._roomCode !== cleanCode) {
              try { peer.destroy(); } catch (_) {}
              finish(false, "Pripájanie bolo zrušené");
              return;
            }
            this.myId = id || "";
            const conn = peer.connect(cleanCode, {
              reliable: true,
              serialization: "json"
            });
            this._setupConnection(conn, (reason) => finish(false, reason), sessionId);
            conn.on("open", () => finish(true));
          });

          peer.on("error", (err) => {
            finish(false, formatPeerError(err));
          });
        });

        if (sessionId !== this._sessionId || this.role !== "client" || this._roomCode !== cleanCode) return false;
        if (p2pResult.ok) {
          this._reconnectAttempts = 0;
          this.transport = "p2p";
          if (typeof this.onClientJoinReset === "function") {
            this.onClientJoinReset();
          }
          this._sendRaw(this._buildMovePacket());
          return true;
        }
        p2pError = p2pResult.reason || "";
        this._destroyPeerOnly();
      } else {
        p2pError = "PeerJS sa nenačítal";
      }

      if (this._canUseHttpRelay()) {
        this.state.coopStatus = "Pripájam sa cez záložný server...";
        const relayRes = await this._connectClientRelay(cleanCode, sessionId);
        if (sessionId !== this._sessionId || this.role !== "client" || this._roomCode !== cleanCode) return false;
        if (relayRes.ok) {
          this._reconnectAttempts = 0;
          if (typeof this.onClientJoinReset === "function") {
            this.onClientJoinReset();
          }
          this._sendRaw(this._buildMovePacket());
          return true;
        }
        const errText = relayRes.reason || p2pError || "Spojenie zlyhalo";
        this.role = "none";
        this.state.coopStatus = `Chyba pripojenia: ${errText}`;
        this.state.statusMessage = `Nepodarilo sa pripojiť: ${errText}`;
        return false;
      }

      this.role = "none";
      const errText = p2pError || "Spojenie zlyhalo";
      this.state.coopStatus = `Chyba pripojenia: ${errText}`;
      this.state.statusMessage = `Nepodarilo sa pripojiť: ${errText}`;
      return false;
    } finally {
      if (sessionId === this._sessionId) this._busy = false;
    }
  }
}
