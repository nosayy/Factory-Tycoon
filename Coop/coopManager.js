export class CoopManager {
  constructor(state, onApplyRemoteAction) {
    this.state = state;
    this.onApplyRemoteAction = onApplyRemoteAction || null;
    this.peer = null;
    this.conn = null;
    this.connections = [];
    this.myId = "";
    this.role = "none"; // "host" | "client" | "none"
    this.syncTimer = 0;
  }

  _generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "AE4-";
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  _destroyPeer() {
    this.connections = [];
    this.conn = null;
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (_) {}
      this.peer = null;
    }
  }

  _setupConnection(conn) {
    conn.on("open", () => {
      if (this.role === "host") {
        this.connections.push(conn);
        this.state.coopStatus = `Pripojený (${this.connections.length} hráč)`;
        this.state.statusMessage = "Spoluhráč sa pripojil do miestnosti";
        this.sendStateSnapshot();
      } else {
        this.conn = conn;
        this.state.coopStatus = "Pripojený k hostovi";
        this.state.statusMessage = "Pripojené k Co-op miestnosti";
      }
    });

    conn.on("data", (msg) => {
      this._handleMessage(msg);
    });

    conn.on("close", () => {
      if (this.role === "host") {
        this.connections = this.connections.filter((c) => c !== conn);
        this.state.remotePlayer.active = this.connections.length > 0;
        this.state.coopStatus = this.connections.length > 0
          ? `Pripojený (${this.connections.length} hráč)`
          : "Čaká na hráča";
      } else {
        this.state.remotePlayer.active = false;
        this.state.coopStatus = "Odpojené od hosta";
      }
    });

    conn.on("error", () => {
      this.state.statusMessage = "Chyba Co-op spojenia";
    });
  }

  _handleMessage(msg) {
    if (!msg || typeof msg !== "object") return;

    if (msg.type === "player_move") {
      const rp = this.state.remotePlayer;
      rp.active = true;
      rp.x = typeof msg.x === "number" ? msg.x : rp.x;
      rp.y = typeof msg.y === "number" ? msg.y : rp.y;
      rp.carryItem = msg.carryItem ?? null;
      rp.carryCount = msg.carryCount ?? 0;
      return;
    }

    if (msg.type === "state_sync" && this.role === "client" && msg.snapshot) {
      const s = msg.snapshot;
      this.state.planetCompleted = Boolean(s.planetCompleted);
      this.state.credits = typeof s.credits === "number" ? s.credits : this.state.credits;
      this.state.powerUsed = typeof s.powerUsed === "number" ? s.powerUsed : this.state.powerUsed;
      this.state.powerGenerated = typeof s.powerGenerated === "number" ? s.powerGenerated : this.state.powerGenerated;

      if (Array.isArray(s.zones)) {
        for (const rz of s.zones) {
          const lz = this.state.zones.find((z) => z.id === rz.id);
          if (lz) lz.unlocked = Boolean(rz.unlocked);
        }
      }

      if (s.hub?.storage) {
        this.state.hub.storage = {
          ...this.state.hub.storage,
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

      if (Array.isArray(s.placedBuildings)) {
        this.state.placedBuildings = s.placedBuildings;
      }
      return;
    }

    if (msg.type === "client_action" && this.role === "host" && this.onApplyRemoteAction) {
      this.onApplyRemoteAction(msg.payload);
      this.sendStateSnapshot();
    }
  }

  _sendRaw(data) {
    if (this.role === "host") {
      for (const c of this.connections) {
        if (c && c.open) {
          try {
            c.send(data);
          } catch (_) {}
        }
      }
    } else if (this.role === "client" && this.conn && this.conn.open) {
      try {
        this.conn.send(data);
      } catch (_) {}
    }
  }

  sendClientAction(payload) {
    if (this.role === "client" && this.conn && this.conn.open) {
      try {
        this.conn.send({ type: "client_action", payload });
      } catch (_) {}
    }
  }

  sendStateSnapshot() {
    if (this.role !== "host" || this.connections.length === 0) return;
    const s = this.state;
    const snapshot = {
      planetCompleted: s.planetCompleted,
      credits: s.credits,
      powerUsed: s.powerUsed,
      powerGenerated: s.powerGenerated,
      zones: s.zones.map((z) => ({ id: z.id, unlocked: z.unlocked })),
      hub: { storage: { ...s.hub.storage } },
      furnaceSite: { ...s.furnaceSite },
      launchPad: { ...s.launchPad },
      placedBuildings: s.placedBuildings
    };
    this._sendRaw({ type: "state_sync", snapshot });
  }

  update(dt) {
    this.syncTimer += dt;
    if (this.syncTimer >= 0.12) {
      this.syncTimer = 0;
      const p = this.state.player;
      this._sendRaw({
        type: "player_move",
        x: p.x,
        y: p.y,
        carryItem: p.carryItem,
        carryCount: p.carryCount
      });

      if (this.role === "host" && this.connections.length > 0) {
        this.sendStateSnapshot();
      }
    }
  }

  async hostRoom() {
    if (typeof window.Peer !== "function") {
      this.state.statusMessage = "PeerJS sa nenačítal (skontroluj internet)";
      return;
    }

    this._destroyPeer();
    this.role = "host";
    const code = this._generateRoomCode();
    this.myId = code;
    this.state.coopStatus = "Vytváram miestnosť...";

    return new Promise((resolve) => {
      const peer = new window.Peer(code);
      this.peer = peer;

      peer.on("open", (id) => {
        this.myId = id || code;
        this.state.coopStatus = "Host (čaká na hráča)";
        this.state.statusMessage = `Miestnosť vytvorená: ${this.myId}`;
        resolve(this.myId);
      });

      peer.on("connection", (conn) => {
        this._setupConnection(conn);
      });

      peer.on("error", (err) => {
        this.state.coopStatus = "Chyba hosta";
        this.state.statusMessage = `Co-op chyba: ${err?.type || err?.message || "neznáma"}`;
        resolve(null);
      });
    });
  }

  async joinRoom(hostCode) {
    if (typeof window.Peer !== "function") {
      this.state.statusMessage = "PeerJS sa nenačítal (skontroluj internet)";
      return;
    }

    const cleanCode = String(hostCode || "").trim().toUpperCase();
    if (!cleanCode) return;

    this._destroyPeer();
    this.role = "client";
    this.state.coopStatus = "Pripájam sa...";
    this.state.statusMessage = `Pripájam sa k ${cleanCode}...`;

    return new Promise((resolve) => {
      const peer = new window.Peer();
      this.peer = peer;

      peer.on("open", (id) => {
        this.myId = id || "";
        const conn = peer.connect(cleanCode, { reliable: true });
        this._setupConnection(conn);
        resolve(true);
      });

      peer.on("error", (err) => {
        this.state.coopStatus = "Chyba pripojenia";
        this.state.statusMessage = `Nepodarilo sa pripojiť: ${err?.type || err?.message || "chyba"}`;
        resolve(false);
      });
    });
  }
}
