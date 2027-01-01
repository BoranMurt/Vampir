'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { SimpleWebSocketServer } = require('./lib/ws');
const { VampirRoom, generateRoomCode, ROLE_DEFS, NIGHT_PHASES } = require('./lib/gameEngine');
const { version: APP_VERSION } = require('./package.json');

const PUBLIC_DIR = path.join(__dirname, 'public');
const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt']);
const MEDIA_ASSET_EXTS = new Set(['.woff2', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.mp3', '.ogg', '.wav', '.ico']);
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function createVampirServer() {
  const startedAt = Date.now();
  const rooms = new Map(); // code -> VampirRoom
  const socketMeta = new WeakMap(); // ws -> { roomCode, playerId }
  const roomSockets = new Map(); // roomCode -> Set<ws>
  const sseClients = new Set(); // live monitor EventSource responses
  const monitorLogs = [];

  function getStats() {
    return {
      version: APP_VERSION,
      uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
      rooms: rooms.size,
      clients: wss ? wss.clients.size : 0
    };
  }

  function pushLog(category, message) {
    const entry = { ts: Date.now(), category, message };
    monitorLogs.push(entry);
    if (monitorLogs.length > 250) monitorLogs.shift();
    const payload = `data: ${JSON.stringify({ type: 'log', entry, stats: getStats() })}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(payload);
      } catch (_) {
        sseClients.delete(res);
      }
    }
  }

  const isCloudProd = Boolean(
    process.env.RENDER || process.env.RAILWAY_ENVIRONMENT || process.env.NODE_ENV === 'production'
  );
  const staticCache = new Map(); // safePath -> { raw, gzip, etag, contentType, cacheControl }

  // Watch workspace files only in local dev so cloud instances avoid extra kernel watchers
  const watchers = [];
  if (!isCloudProd) {
    const watchDirs = [
      __dirname,
      path.join(__dirname, 'lib'),
      path.join(__dirname, 'public'),
      path.join(__dirname, 'public', 'assets'),
      path.join(__dirname, 'public', 'assets', 'roles'),
      path.join(__dirname, 'public', 'assets', 'scenes')
    ];
    let lastFileLog = { key: '', ts: 0 };
    for (const dir of watchDirs) {
      try {
        const relPrefix = path.relative(__dirname, dir);
        const w = fs.watch(dir, (eventType, filename) => {
          if (!filename) return;
          if (filename.startsWith('.git') || filename === 'target' || filename === '.idea') return;
          staticCache.clear();
          const relFile = relPrefix ? `${relPrefix}/${filename}` : filename;
          const key = `${eventType}:${relFile}`;
          const now = Date.now();
          if (lastFileLog.key === key && now - lastFileLog.ts < 800) return;
          lastFileLog = { key, ts: now };
          pushLog('file', `Dosya güncellendi: ${relFile}`);
        });
        watchers.push(w);
      } catch (_) {
        // ignore watch errors on restricted dirs
      }
    }
  }

  const statsInterval = setInterval(() => {
    if (sseClients.size === 0) return;
    const payload = `data: ${JSON.stringify({ type: 'stats', stats: getStats() })}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(payload);
      } catch (_) {
        sseClients.delete(res);
      }
    }
  }, 2000);
  statsInterval.unref();

  function broadcastRoom(code) {
    const room = rooms.get(code);
    const sockets = roomSockets.get(code);
    if (!room || !sockets) return;

    for (const ws of sockets) {
      const meta = socketMeta.get(ws);
      if (!meta) continue;
      ws.send({ type: 'state', state: room.getStateFor(meta.playerId) });
    }
  }

  function attachSocket(ws, roomCode, playerId) {
    detachSocket(ws);
    if (!roomSockets.has(roomCode)) roomSockets.set(roomCode, new Set());
    const set = roomSockets.get(roomCode);
    // Evict any zombie/stale socket belonging to the same player immediately without broadcasting offline
    for (const existingWs of Array.from(set)) {
      if (existingWs === ws) continue;
      const om = socketMeta.get(existingWs);
      if (om && om.playerId === playerId) {
        set.delete(existingWs);
        socketMeta.delete(existingWs);
        try { existingWs.close(4000); } catch (_) {}
      }
    }
    socketMeta.set(ws, { roomCode, playerId });
    set.add(ws);
    const room = rooms.get(roomCode);
    if (room) room.setConnected(playerId, true);
  }

  function detachSocket(ws) {
    const meta = socketMeta.get(ws);
    if (!meta) return;
    const set = roomSockets.get(meta.roomCode);
    if (set) {
      set.delete(ws);
      if (set.size === 0) roomSockets.delete(meta.roomCode);
    }
    const room = rooms.get(meta.roomCode);
    let stillConnected = false;
    if (set) {
      for (const other of set) {
        const om = socketMeta.get(other);
        if (om && om.playerId === meta.playerId) {
          stillConnected = true;
          break;
        }
      }
    }
    if (room && !stillConnected) {
      room.setConnected(meta.playerId, false);
      broadcastRoom(meta.roomCode);
    }
    socketMeta.delete(ws);
  }

  // Clean up idle rooms older than 2 hours with no connected sockets
  const cleanupInterval = setInterval(() => {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      const hasSockets = (roomSockets.get(code)?.size || 0) > 0;
      if (!hasSockets && room.lastActivityAt < cutoff) {
        room._clearTimer();
        rooms.delete(code);
      }
    }
  }, 15 * 60 * 1000);
  cleanupInterval.unref();

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (urlPath === '/demo') {
      res.writeHead(302, { Location: '/demo.html' });
      res.end();
      return;
    }

    const avatarMatch = /^\/api\/avatar\/([A-Z0-9]{4,6})\/([a-f0-9]{16})$/.exec(urlPath);
    if (avatarMatch) {
      const room = rooms.get(avatarMatch[1]);
      const photo = room ? room.getAvatar(avatarMatch[2]) : null;
      if (!photo) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': photo.mime,
        'Content-Length': photo.buf.length,
        'Cache-Control': 'public, max-age=86400'
      });
      res.end(photo.buf);
      return;
    }

    if (urlPath === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, ...getStats() }));
      return;
    }

    if (urlPath === '/api/monitor/stream') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*'
      });
      res.write(`data: ${JSON.stringify({ type: 'init', logs: monitorLogs, stats: getStats() })}\n\n`);
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }

    const rel =
      urlPath === '/'
        ? 'index.html'
        : urlPath === '/monitor'
          ? 'monitor.html'
          : urlPath.replace(/^\/+/, '');
    const safePath = path.normalize(path.join(PUBLIC_DIR, rel));
    if (!safePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    function sendStaticEntry(entry) {
      if (req.headers['if-none-match'] === entry.etag) {
        res.writeHead(304, {
          ETag: entry.etag,
          'Cache-Control': entry.cacheControl
        });
        res.end();
        return;
      }
      const acceptsGzip = Boolean(entry.gzip && /\bgzip\b/i.test(req.headers['accept-encoding'] || ''));
      const body = acceptsGzip ? entry.gzip : entry.raw;
      const headers = {
        'Content-Type': entry.contentType,
        'Cache-Control': entry.cacheControl,
        ETag: entry.etag,
        'Content-Length': body.length
      };
      if (acceptsGzip) {
        headers['Content-Encoding'] = 'gzip';
        headers.Vary = 'Accept-Encoding';
      }
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : body);
    }

    const cached = staticCache.get(safePath);
    if (cached) {
      sendStaticEntry(cached);
      return;
    }

    fs.readFile(safePath, (err, content) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(safePath).toLowerCase();
      const entry = {
        raw: content,
        gzip: COMPRESSIBLE_EXTS.has(ext) && content.length >= 512 ? zlib.gzipSync(content, { level: 6 }) : null,
        etag: `W/"${content.length.toString(16)}-${crypto.createHash('sha1').update(content).digest('hex').slice(0, 12)}"`,
        contentType: MIME_TYPES[ext] || 'application/octet-stream',
        cacheControl: MEDIA_ASSET_EXTS.has(ext) ? 'public, max-age=604800, immutable' : 'no-cache'
      };
      staticCache.set(safePath, entry);
      sendStaticEntry(entry);
    });
  });

  const wss = new SimpleWebSocketServer(server);

  wss.on('connection', (ws) => {
    pushLog('server', `Yeni WebSocket bağlantısı açıldı (aktif: ${wss.clients.size})`);
    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch (_) {
        ws.send({ type: 'error', message: 'Geçersiz mesaj formatı.' });
        return;
      }

      try {
        handleMessage(ws, msg);
      } catch (err) {
        pushLog('error', `Hata (${msg.type || '?'}): ${err.message}`);
        ws.send({ type: 'error', message: err.message || 'Bir hata oluştu.' });
      }
    });

    ws.on('close', () => {
      detachSocket(ws);
      pushLog('server', `WebSocket bağlantısı kapandı (aktif: ${wss.clients.size})`);
    });
  });

  function handleMessage(ws, msg) {
    const { type } = msg;

    if (type === 'ping') {
      ws.send({ type: 'pong', ts: Number(msg.ts) || 0, serverNow: Date.now() });
      return;
    }

    if (type === 'create_room') {
      let code = generateRoomCode();
      while (rooms.has(code)) code = generateRoomCode();

      const room = new VampirRoom(code, () => broadcastRoom(code));
      const player = room.addPlayer({ name: msg.name });
      if (msg.photoData) {
        try { room.setAvatar(player.id, msg.photoData); } catch (_) {}
      }
      rooms.set(code, room);
      attachSocket(ws, code, player.id);
      pushLog('game', `Oda kuruldu: ${code} (Kurucu: ${player.name})`);

      ws.send({
        type: 'joined',
        roomCode: code,
        playerId: player.id,
        token: player.token,
        roleDefs: ROLE_DEFS,
        nightPhases: NIGHT_PHASES
      });
      broadcastRoom(code);
      return;
    }

    if (type === 'join_room') {
      const code = String(msg.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) throw new Error(`"${code}" kodlu oda bulunamadı.`);

      // Reconnect with existing token if provided
      if (msg.token) {
        const existing = room.findByToken(msg.token);
        if (existing) {
          attachSocket(ws, code, existing.id);
          ws.send({
            type: 'joined',
            roomCode: code,
            playerId: existing.id,
            token: existing.token,
            roleDefs: ROLE_DEFS,
            nightPhases: NIGHT_PHASES
          });
          broadcastRoom(code);
          return;
        }
      }

      const player = room.addPlayer({ name: msg.name });
      if (msg.photoData) {
        try { room.setAvatar(player.id, msg.photoData); } catch (_) {}
      }
      attachSocket(ws, code, player.id);
      pushLog('game', `${player.name} odaya katıldı: ${code}`);
      ws.send({
        type: 'joined',
        roomCode: code,
        playerId: player.id,
        token: player.token,
        roleDefs: ROLE_DEFS,
        nightPhases: NIGHT_PHASES
      });
      broadcastRoom(code);
      return;
    }

    const meta = socketMeta.get(ws);
    if (!meta) throw new Error('Önce bir odaya katılmalısın.');
    const room = rooms.get(meta.roomCode);
    if (!room) throw new Error('Oda artık mevcut değil.');
    const activePlayer = room.players.get(meta.playerId);
    if (activePlayer && !activePlayer.connected) {
      room.setConnected(meta.playerId, true);
    }

    switch (type) {
      case 'update_settings':
        room.updateSettings(meta.playerId, msg.settings || {});
        broadcastRoom(room.code);
        break;

      case 'recommend_settings':
        if (meta.playerId !== room.hostId) throw new Error('Sadece kurucu otomatik dengeleyebilir.');
        room.applyRecommendedSettings();
        broadcastRoom(room.code);
        break;

      case 'add_bot':
        if (meta.playerId !== room.hostId) throw new Error('Sadece kurucu bot ekleyebilir.');
        room.addBot();
        broadcastRoom(room.code);
        break;

      case 'toggle_ready':
        room.toggleReady(meta.playerId);
        broadcastRoom(room.code);
        break;

      case 'update_avatar':
        room.setAvatar(meta.playerId, msg.photoData ?? null);
        pushLog('game', `Profil fotoğrafı güncellendi — Oda ${room.code}`);
        broadcastRoom(room.code);
        break;

      case 'kick_player':
        if (meta.playerId !== room.hostId) throw new Error('Sadece kurucu oyuncu çıkarabilir.');
        if (msg.targetId === meta.playerId) throw new Error('Kendini atamazsın.');
        room.removePlayer(msg.targetId);
        // Notify kicked socket if connected
        for (const otherWs of roomSockets.get(room.code) || []) {
          const om = socketMeta.get(otherWs);
          if (om && om.playerId === msg.targetId) {
            otherWs.send({ type: 'kicked', message: 'Kurucu tarafından odadan çıkarıldın.' });
            detachSocket(otherWs);
          }
        }
        broadcastRoom(room.code);
        break;

      case 'night_preview':
        room.setNightPreview(meta.playerId, msg.targetId ?? null);
        broadcastRoom(room.code);
        break;

      case 'leave_room':
        room.removePlayer(meta.playerId);
        detachSocket(ws);
        broadcastRoom(room.code);
        break;

      case 'start_game':
        room.startGame(meta.playerId);
        pushLog('game', `Oyun başladı — Oda ${room.code} (${room.players.size} oyuncu)`);
        break;

      case 'night_action':
        room.submitNightAction(meta.playerId, msg.action || {});
        pushLog('game', `Gece aksiyonu alındı — Oda ${room.code} (${room.phase})`);
        break;

      case 'day_vote':
        room.submitVote(meta.playerId, msg.targetId);
        pushLog('game', `Gündüz oyu verildi — Oda ${room.code} (${room.phase})`);
        break;

      case 'chat':
        room.addChatMessage(meta.playerId, msg.text);
        break;

      case 'return_lobby':
        room.returnToLobby(meta.playerId);
        break;

      default:
        throw new Error(`Bilinmeyen işlem: ${type}`);
    }
  }

  // Keep-alive self-ping for Render.com Free plan (prevents 15-min idle sleep)
  const keepAliveBase = (process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '');
  const keepAliveInterval = keepAliveBase
    ? setInterval(() => {
        try {
          const target = `${keepAliveBase}/health`;
          const client = target.startsWith('https:') ? https : http;
          const req = client.get(target, { timeout: 10000 }, (res) => {
            res.resume();
          });
          req.on('error', () => {});
          req.on('timeout', () => req.destroy());
        } catch (_) {}
      }, 10 * 60 * 1000)
    : null;
  if (keepAliveInterval && typeof keepAliveInterval.unref === 'function') {
    keepAliveInterval.unref();
  }

  pushLog('server', 'Vampir sunucusu hazır ve dinlemede.');

  server.on('close', () => {
    clearInterval(cleanupInterval);
    clearInterval(statsInterval);
    if (keepAliveInterval) clearInterval(keepAliveInterval);
    for (const w of watchers) w.close();
    for (const res of sseClients) res.end();
    sseClients.clear();
    wss.close();
    for (const room of rooms.values()) room._clearTimer();
  });

  return { server, wss, rooms };
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const { server } = createVampirServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Vampir sunucusu calisiyor: http://localhost:${PORT}`);
    if (process.env.RENDER_EXTERNAL_URL || process.env.KEEP_ALIVE_URL) {
      console.log(`Keep-alive aktif: ${process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL}/health (10dk)`);
    }
  });
}

module.exports = { createVampirServer };
