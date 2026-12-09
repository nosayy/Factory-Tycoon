import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '1mb' }));

// Záložný Co-op relay pre mobilné siete / prísny NAT, ak zlyhá priame WebRTC P2P
const coopRooms = new Map();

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

app.get('/api/coop/health', (_req, res) => {
  res.json({ ok: true, rooms: coopRooms.size });
});

app.get('/api/coop/stream', (req, res) => {
  const room = normalizeRoomCode(req.query.room);
  const role = req.query.role === 'host' ? 'host' : 'client';
  const peerId = String(req.query.peerId || `${role}_${Math.random().toString(36).slice(2, 8)}`);

  if (!room) {
    res.status(400).json({ error: 'missing_room' });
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
        clients: new Map()
      };
      coopRooms.set(room, entry);
    } else {
      if (entry.hostRes && entry.hostRes !== res && !entry.hostRes.writableEnded) {
        try {
          entry.hostRes.end();
        } catch (_) {}
      }
      entry.hostRes = res;
      entry.lastActive = Date.now();
    }

    writeSse(res, 'relay_ready', { ok: true, role: 'host', room, peerId });

    // Ak už v miestnosti čakajú klienti, nahlásime ich znova
    for (const cId of entry.clients.keys()) {
      writeSse(res, 'peer_join', { peerId: cId });
    }

    req.on('close', () => {
      if (entry.hostRes === res) {
        entry.hostRes = null;
        for (const cRes of entry.clients.values()) {
          writeSse(cRes, 'host_left', { room });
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
  if (!entry.clients.has(peerId) && entry.clients.size >= 1) {
    writeSse(res, 'relay_error', {
      error: 'room_full',
      message: 'Miestnosť je plná (max. 2 hráči)'
    });
    res.end();
    return;
  }
  const prevClient = entry.clients.get(peerId);
  if (prevClient && prevClient !== res && !prevClient.writableEnded) {
    try {
      prevClient.end();
    } catch (_) {}
  }
  entry.clients.set(peerId, res);

  writeSse(res, 'relay_ready', { ok: true, role: 'client', room, peerId });
  writeSse(entry.hostRes, 'peer_join', { peerId });

  req.on('close', () => {
    if (entry.clients.get(peerId) === res) {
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
  const fromRole = body.fromRole === 'host' ? 'host' : 'client';
  const peerId = String(body.peerId || '');
  const targetPeerId = body.targetPeerId ? String(body.targetPeerId) : '';
  const payload = body.payload;

  const entry = coopRooms.get(room);
  if (!entry || !payload) {
    res.status(404).json({ ok: false, error: 'room_not_found' });
    return;
  }

  entry.lastActive = Date.now();

  if (fromRole === 'client') {
    if (!entry.hostRes || entry.hostRes.writableEnded) {
      res.status(410).json({ ok: false, error: 'host_offline' });
      return;
    }
    const ok = writeSse(entry.hostRes, 'message', { peerId, payload });
    res.json({ ok });
    return;
  }

  let sent = 0;
  if (targetPeerId) {
    const targetRes = entry.clients.get(targetPeerId);
    if (targetRes && writeSse(targetRes, 'message', { payload })) sent += 1;
  } else {
    for (const cRes of entry.clients.values()) {
      if (writeSse(cRes, 'message', { payload })) sent += 1;
    }
  }
  res.json({ ok: sent > 0, sent });
});

setInterval(() => {
  const now = Date.now();
  for (const [room, entry] of coopRooms.entries()) {
    if (entry.hostRes && !entry.hostRes.writableEnded) {
      try {
        entry.hostRes.write(': ping\n\n');
      } catch (_) {}
    }
    for (const [cid, cRes] of entry.clients.entries()) {
      if (!cRes || cRes.writableEnded) {
        entry.clients.delete(cid);
      } else {
        try {
          cRes.write(': ping\n\n');
        } catch (_) {}
      }
    }
    const hasHost = Boolean(entry.hostRes && !entry.hostRes.writableEnded);
    if (!hasHost && entry.clients.size === 0 && now - entry.lastActive > 120000) {
      coopRooms.delete(room);
    } else if (now - entry.lastActive > 1800000) {
      coopRooms.delete(room);
    }
  }
}, 15000);

app.use(express.static(__dirname));

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Factory Tycoon server running at http://${HOST}:${PORT}`);
});
