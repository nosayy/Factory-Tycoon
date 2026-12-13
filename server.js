import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomBytes, timingSafeEqual } from 'node:crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT === '0' ? 0 : (Number(process.env.PORT) || 3000);
const HOST = '0.0.0.0';

// The game may run on GitHub Pages while this Node relay uses a separate origin.
// Room access is protected by explicit random tokens, not browser cookies.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: '1mb' }));

// Záložný Co-op relay pre mobilné siete / prísny NAT, ak zlyhá priame WebRTC P2P
const coopRooms = new Map();

function createRelayToken() {
  return randomBytes(32).toString('hex');
}

function tokenMatches(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

function allowRateLimit(bucket, limit) {
  if (!bucket) return false;
  const now = Date.now();
  if (now - bucket.windowStart >= 1000) {
    bucket.windowStart = now;
    bucket.count = 0;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

function normalizeRoomCode(raw) {
  let clean = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^[A-Z0-9]{5}$/.test(clean)) {
    clean = `AE4-${clean}`;
  } else if (/^AE4[A-Z0-9]{5}$/.test(clean)) {
    clean = `AE4-${clean.slice(3)}`;
  }
  return clean;
}

function writeSse(res, eventName, dataObj) {
  if (!res || res.writableEnded) return false;
  try {
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(dataObj)}\n\n`);
    return true;
  } catch (_) {
    return false;
  }
}

export function writeSseHeartbeat(res) {
  if (!res || res.writableEnded) return false;
  try {
    res.write(': ping\n\n');
    return true;
  } catch (_) {
    return false;
  }
}

app.get('/api/coop/health', (_req, res) => {
  res.json({ ok: true, rooms: coopRooms.size });
});

app.get('/api/coop/stream', (req, res) => {
  const room = normalizeRoomCode(req.query.room);
  const role = req.query.role === 'host' ? 'host' : 'client';
  const peerId = String(req.query.peerId || `${role}_${Math.random().toString(36).slice(2, 8)}`);
  const authToken = String(req.query.authToken || '');

  if (!room || !/^[A-Za-z0-9_-]{1,48}$/.test(peerId)) {
    res.status(400).json({ error: 'invalid_room_or_peer' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  if (role === 'host') {
    let entry = coopRooms.get(room);
    if (!entry) {
      entry = {
        room,
        createdAt: Date.now(),
        lastActive: Date.now(),
        hostRes: res,
        hostPeerId: peerId,
        hostToken: createRelayToken(),
        hostRate: { windowStart: 0, count: 0 },
        clients: new Map()
      };
      coopRooms.set(room, entry);
    } else {
      if (peerId !== entry.hostPeerId || !tokenMatches(authToken, entry.hostToken)) {
        writeSse(res, 'relay_error', { error: 'host_auth_failed', message: 'Host miestnosti už existuje alebo overenie zlyhalo' });
        res.end();
        return;
      }
      if (entry.hostRes && entry.hostRes !== res && !entry.hostRes.writableEnded) {
        try {
          entry.hostRes.end();
        } catch (_) {}
      }
      entry.hostRes = res;
      entry.lastActive = Date.now();
      for (const client of entry.clients.values()) {
        writeSse(client.res, 'host_restored', { room });
      }
    }

    writeSse(res, 'relay_ready', {
      ok: true,
      role: 'host',
      room,
      peerId,
      token: entry.hostToken
    });

    for (const cId of entry.clients.keys()) {
      writeSse(res, 'peer_join', { peerId: cId });
    }

    req.on('close', () => {
      if (entry.hostRes === res) {
        entry.hostRes = null;
        for (const client of entry.clients.values()) {
          writeSse(client.res, 'host_left', { room });
        }
      }
    });
    return;
  }

  const entry = coopRooms.get(room);
  if (!entry || !entry.hostRes || entry.hostRes.writableEnded) {
    writeSse(res, 'relay_error', {
      error: 'room_not_found',
      message: 'Miestnosť sa nenašla alebo host nie je pripojený'
    });
    res.end();
    return;
  }

  entry.lastActive = Date.now();
  if (entry.clients.has(peerId)) {
    const existing = entry.clients.get(peerId);
    if (!tokenMatches(authToken, existing.token)) {
      writeSse(res, 'relay_error', { error: 'client_auth_failed', message: 'Overenie klienta zlyhalo' });
      res.end();
      return;
    }
  } else if (entry.clients.size >= 1) {
    writeSse(res, 'relay_error', {
      error: 'room_full',
      message: 'Miestnosť je plná (max. 2 hráči)'
    });
    res.end();
    return;
  }

  const prevClient = entry.clients.get(peerId);
  if (prevClient && prevClient.res !== res && !prevClient.res.writableEnded) {
    try {
      prevClient.res.end();
    } catch (_) {}
  }
  const clientToken = prevClient?.token || createRelayToken();
  entry.clients.set(peerId, { res, token: clientToken, rate: { windowStart: 0, count: 0 } });

  writeSse(res, 'relay_ready', { ok: true, role: 'client', room, peerId, token: clientToken });
  writeSse(entry.hostRes, 'peer_join', { peerId });

  req.on('close', () => {
    if (entry.clients.get(peerId)?.res === res) {
      entry.clients.delete(peerId);
      if (entry.hostRes && !entry.hostRes.writableEnded) {
        writeSse(entry.hostRes, 'peer_leave', { peerId });
      }
    }
  });
});

app.post('/api/coop/send', (req, res) => {
  const body = req.body || {};
  const room = normalizeRoomCode(body.room);
  const fromRole = body.fromRole;
  const peerId = String(body.peerId || '');
  const token = String(body.token || '');
  const targetPeerId = body.targetPeerId ? String(body.targetPeerId) : '';
  const payload = body.payload;

  const entry = coopRooms.get(room);
  if (!entry || !payload || typeof payload !== 'object' || Array.isArray(payload)) {
    res.status(404).json({ ok: false, error: 'room_not_found' });
    return;
  }
  if (JSON.stringify(payload).length > 65536) {
    res.status(413).json({ ok: false, error: 'payload_too_large' });
    return;
  }

  if (fromRole === 'client') {
    const client = entry.clients.get(peerId);
    if (!client || !tokenMatches(token, client.token)) {
      res.status(403).json({ ok: false, error: 'client_auth_failed' });
      return;
    }
    entry.lastActive = Date.now();
    if (!allowRateLimit(client.rate, 30)) {
      res.status(429).json({ ok: false, error: 'client_rate_limited' });
      return;
    }
    if (!['player_move', 'client_action'].includes(payload.type)) {
      res.status(400).json({ ok: false, error: 'client_message_type_denied' });
      return;
    }
    if (!entry.hostRes || entry.hostRes.writableEnded) {
      res.status(410).json({ ok: false, error: 'host_offline' });
      return;
    }
    const ok = writeSse(entry.hostRes, 'message', { peerId, payload });
    res.json({ ok });
    return;
  }

  if (fromRole !== 'host' || peerId !== entry.hostPeerId || !tokenMatches(token, entry.hostToken)) {
    res.status(403).json({ ok: false, error: 'host_auth_failed' });
    return;
  }
  entry.lastActive = Date.now();
  if (!allowRateLimit(entry.hostRate, 60)) {
    res.status(429).json({ ok: false, error: 'host_rate_limited' });
    return;
  }
  if (!['state_sync', 'client_action_ack', 'room_full', 'player_move'].includes(payload.type)) {
    res.status(400).json({ ok: false, error: 'host_message_type_denied' });
    return;
  }
  if (!targetPeerId) {
    res.status(400).json({ ok: false, error: 'missing_target_peer' });
    return;
  }
  const target = entry.clients.get(targetPeerId);
  if (!target) {
    res.status(404).json({ ok: false, error: 'client_not_found' });
    return;
  }
  const ok = writeSse(target.res, 'message', { payload });
  res.json({ ok, sent: ok ? 1 : 0 });
});

const relaySweepTimer = setInterval(() => {
  const now = Date.now();
  for (const [room, entry] of coopRooms.entries()) {
    if (entry.hostRes && !entry.hostRes.writableEnded) {
      try {
        entry.hostRes.write(': ping\n\n');
      } catch (_) {}
    }
    for (const [cid, client] of entry.clients.entries()) {
      const cRes = client?.res;
      if (!cRes || cRes.writableEnded) {
        entry.clients.delete(cid);
      } else {
        try {
          writeSseHeartbeat(cRes);
        } catch (_) {}
      }
    }
    const hasHost = Boolean(entry.hostRes && !entry.hostRes.writableEnded);
    const hasClients = entry.clients.size > 0;
    if (hasHost || hasClients) {
      entry.lastActive = now;
    } else if (now - entry.lastActive > 120000) {
      coopRooms.delete(room);
    }
  }
}, 15000);
relaySweepTimer.unref();

app.get('/api/tiktok/download/:file', (req, res) => {
  const safeName = path.basename(String(req.params.file || ''));
  if (!/^[A-Za-z0-9_.-]+\.(mp4|png|jpg)$/.test(safeName)) {
    res.status(400).json({ error: 'invalid_filename' });
    return;
  }
  const filePath = path.join(__dirname, 'public', 'tiktok', safeName);
  res.setHeader('Cache-Control', 'no-store');
  res.download(filePath, safeName, (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ error: 'file_not_found' });
    }
  });
});

app.use(express.static(__dirname));

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

export const server = app.listen(PORT, HOST, () => {
  console.log(`Factory Tycoon server running at http://${HOST}:${PORT}`);
});
