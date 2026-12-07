// Odľahčený co-op modul postavený na PeerJS (posiela iba zmeny, nie celý stav hry)

export class CoopManager {
  constructor(onRemoteEvent, onStatusChange) {
    this.onRemoteEvent = onRemoteEvent;
    this.onStatusChange = onStatusChange;

    this.peer = null;
    this.conn = null;
    this.role = null; // "host" | "client" | null
    this.roomCode = null;
    this.connected = false;

    // Obmedzenie frekvencie posielania pohybu (~18x za sekundu)
    this.lastMoveSentAt = 0;
    this.moveIntervalMs = 55;
  }

  setStatus(text) {
    if (this.onStatusChange) this.onStatusChange(text);
  }

  createRoom(customCode = "") {
    if (typeof window.Peer === "undefined") {
      this.setStatus("PeerJS nie je načítaný (skontroluj pripojenie k internetu)");
      return;
    }
    this.disconnect();
    this.role = "host";
    const code = (customCode || "").trim().toUpperCase() || this._generateCode();
    this.roomCode = code;

    this.peer = new window.Peer(`ft-room-${code}`);
    this.setStatus(`Vytváram miestnosť ${code}...`);

    this.peer.on("open", () => {
      this.setStatus(`Miestnosť ${code} pripravená. Čakám na 2. hráča...`);
    });

    this.peer.on("connection", (connection) => {
      this._attachConnection(connection);
    });

    this.peer.on("error", (err) => {
      this.setStatus(`Chyba siete: ${err?.type || "neznáma"}`);
    });
  }

  joinRoom(codeInput) {
    if (typeof window.Peer === "undefined") {
      this.setStatus("PeerJS nie je načítaný (skontroluj pripojenie k internetu)");
      return;
    }
    const code = (codeInput || "").trim().toUpperCase();
    if (!code) {
      this.setStatus("Zadaj kód miestnosti.");
      return;
    }

    this.disconnect();
    this.role = "client";
    this.roomCode = code;

    this.peer = new window.Peer();
    this.setStatus(` Pripájam sa do ${code}...`);

    this.peer.on("open", () => {
      const connection = this.peer.connect(`ft-room-${code}`, { reliable: true });
      this._attachConnection(connection);
    });

    this.peer.on("error", (err) => {
      this.setStatus(`Nepodarilo sa pripojiť: ${err?.type || "chyba"}`);
    });
  }

  _attachConnection(connection) {
    this.conn = connection;

    this.conn.on("open", () => {
      this.connected = true;
      this.setStatus(`Co-op pripojený (${this.roomCode})`);
      this.sendEvent("hello", { role: this.role });
    });

    this.conn.on("data", (msg) => {
      if (!msg || typeof msg !== "object" || !msg.type) return;
      if (this.onRemoteEvent) this.onRemoteEvent(msg.type, msg.payload);
    });

    this.conn.on("close", () => {
      this.connected = false;
      this.setStatus("Druhý hráč sa odpojil.");
    });

    this.conn.on("error", () => {
      this.connected = false;
      this.setStatus("Spojenie prerušené.");
    });
  }  sendMove(x, y, carryItem, carryCount) {
    if (!this.connected || !this.conn || !this.conn.open) return;
    const now = performance.now();
    if (now - this.lastMoveSentAt < this.moveIntervalMs) return;
    this.lastMoveSentAt = now;

    this.conn.send({
      type: "player_move",
      payload: { x, y, carryItem, carryCount }
    });
  }

  sendEvent(type, payload = {}) {
    if (!this.connected || !this.conn || !this.conn.open) return;
    this.conn.send({ type, payload });
  }

  _generateCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < 5; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  disconnect() {
    this.connected = false;
    this.role = null;
    this.roomCode = null;
    if (this.conn) {
      try { this.conn.close(); } catch (_) {}
      this.conn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (_) {}
      this.peer = null;
    }
    this.setStatus("Singleplayer / odpojené");
  }
}
