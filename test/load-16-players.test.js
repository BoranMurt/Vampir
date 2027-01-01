'use strict';

const assert = require('assert');
const { createVampirServer } = require('../server');

function percentile(values, p) {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

function stats(values) {
  if (values.length === 0) return { min: 0, avg: 0, p95: 0, max: 0 };
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    min: Number(Math.min(...values).toFixed(2)),
    avg: Number((sum / values.length).toFixed(2)),
    p95: Number(percentile(values, 95).toFixed(2)),
    max: Number(Math.max(...values).toFixed(2))
  };
}

class LoadClient {
  constructor(name, url) {
    this.name = name;
    this.url = url;
    this.ws = null;
    this.roomCode = null;
    this.playerId = null;
    this.token = null;
    this.state = null;
    this.msgCount = 0;
    this.bytesReceived = 0;
    this.errors = [];
    this.waiters = [];
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
      this.ws.addEventListener('message', (ev) => {
        const raw = String(ev.data || '');
        this.msgCount += 1;
        this.bytesReceived += Buffer.byteLength(raw, 'utf8');
        let msg;
        try {
          msg = JSON.parse(raw);
        } catch (err) {
          this.errors.push(`Invalid JSON: ${err.message}`);
          return;
        }
        if (msg.type === 'error') {
          this.errors.push(`Server error: ${msg.message}`);
        } else if (msg.type === 'joined') {
          this.roomCode = msg.roomCode;
          this.playerId = msg.playerId;
          this.token = msg.token;
        } else if (msg.type === 'state') {
          this.state = msg.state;
        }
        const remaining = [];
        for (const w of this.waiters) {
          if (w.pred(msg)) {
            clearTimeout(w.timer);
            w.resolve(msg);
          } else {
            remaining.push(w);
          }
        }
        this.waiters = remaining;
      });
    });
  }

  send(payload) {
    this.ws.send(JSON.stringify(payload));
  }

  waitFor(pred, timeoutMs = 8000, label = 'msg') {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiters = this.waiters.filter((w) => w.timer !== timer);
        reject(new Error(`[${this.name}] Timeout waiting for ${label}`));
      }, timeoutMs);
      this.waiters.push({ pred, resolve, timer });
    });
  }

  close() {
    try { this.ws?.close(); } catch (_) {}
  }
}

function chooseLegalNightAction(client) {
  const s = client.state;
  const me = s.me;
  if (!me || !me.alive) return null;
  const others = s.players.filter((p) => p.alive && p.id !== me.id);
  if (others.length === 0) return { type: 'skip' };

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const role = me.roleId;

  if (role === 'soytari') {
    return { type: 'skip' };
  }
  if (role === 'survivor') {
    return me.shieldsLeft > 0 ? { type: 'shield' } : { type: 'skip' };
  }
  if (role === 'bombaci') {
    const aliveBombed = (me.plantedBombs || []).filter((id) => s.players.some((p) => p.id === id && p.alive));
    if (aliveBombed.length >= 2) return { type: 'detonate' };
    const unbombed = others.filter((p) => !(me.plantedBombs || []).includes(p.id));
    const t = pick(unbombed.length ? unbombed : others);
    return { type: 'bomb', targetId: t.id };
  }
  if (role === 'buyucu') {
    const pool = s.players.filter((p) => p.alive && p.id !== me.lastProtectedTargetId);
    return pool.length ? { type: 'target', targetId: pick(pool).id } : { type: 'skip' };
  }
  if (role === 'polis') {
    const pool = others.filter((p) => p.id !== me.lastBlockedTargetId);
    return pool.length ? { type: 'target', targetId: pick(pool).id } : { type: 'skip' };
  }
  if (role === 'ispiyoncu') {
    return me.spyUsesLeft > 0 ? { type: 'target', targetId: pick(others).id } : { type: 'skip' };
  }
  if (me.actionType === 'bad_dual') {
    const nonBad = others.filter((p) => !p.revealedRole);
    const killPool = nonBad.length ? nonBad : others;
    const canAbility = role !== 'kotu_ispiyoncu' || me.spyUsesLeft > 0;
    if (canAbility && Math.random() < 0.4) {
      let abPool = role === 'kotu_buyucu'
        ? s.players.filter((p) => p.alive && p.id !== me.lastProtectedTargetId)
        : others;
      if (role === 'kotu_polis') abPool = abPool.filter((p) => p.id !== me.lastBlockedTargetId);
      if (abPool.length) return { type: 'ability', targetId: pick(abPool).id };
    }
    return { type: 'kill', targetId: pick(killPool).id };
  }
  if (role === 'vampir') {
    const nonBad = others.filter((p) => !p.revealedRole);
    return { type: 'kill', targetId: pick(nonBad.length ? nonBad : others).id };
  }
  return { type: 'target', targetId: pick(others).id };
}

async function run16PlayerLoadTest() {
  const memStart = process.memoryUsage();
  const { server, wss } = createVampirServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const httpBase = `http://127.0.0.1:${port}`;
  const wsUrl = `ws://127.0.0.1:${port}`;

  const metrics = {
    httpHealthMs: [],
    staticBurstMs: [],
    connectMs: [],
    joinFanoutMs: [],
    phaseTransitionMs: [],
    chatBroadcastMs: [],
    previewBroadcastMs: [],
    reconnectMs: [],
    statePayloadSizesBytes: [],
    roundsPlayed: 0,
    gamesCompleted: 0,
    peakHeapMB: 0,
    peakRssMB: 0
  };

  const trackMem = () => {
    const m = process.memoryUsage();
    metrics.peakHeapMB = Math.max(metrics.peakHeapMB, m.heapUsed / (1024 * 1024));
    metrics.peakRssMB = Math.max(metrics.peakRssMB, m.rss / (1024 * 1024));
  };

  // 1. HTTP /health latency under 16 parallel requests
  await Promise.all(
    Array.from({ length: 16 }, async () => {
      const t0 = performance.now();
      const res = await fetch(`${httpBase}/health`);
      assert.strictEqual(res.status, 200);
      await res.json();
      metrics.httpHealthMs.push(performance.now() - t0);
    })
  );

  // 1b. 16-player simultaneous static burst + gzip + ETag 304 check
  const staticPaths = [
    '/',
    '/app.js',
    '/ui.js',
    '/gothic.css',
    '/assets/roles/vampir.webp',
    '/assets/scenes/doctor_heal.webp'
  ];
  let appJsEtag = null;
  {
    const t0 = performance.now();
    await Promise.all(
      Array.from({ length: 16 }, async () => {
        for (const p of staticPaths) {
          const res = await fetch(`${httpBase}${p}`, {
            headers: { 'Accept-Encoding': 'gzip' }
          });
          assert.strictEqual(res.status, 200, `Expected 200 for ${p}`);
          if (p === '/app.js') {
            assert.strictEqual(res.headers.get('content-encoding'), 'gzip', '/app.js must be gzip-encoded');
            const etag = res.headers.get('etag');
            assert(etag, '/app.js must include ETag');
            appJsEtag = etag;
          }
          await res.arrayBuffer();
        }
      })
    );
    metrics.staticBurstMs.push(performance.now() - t0);
    const res304 = await fetch(`${httpBase}/app.js`, {
      headers: { 'Accept-Encoding': 'gzip', 'If-None-Match': appJsEtag }
    });
    assert.strictEqual(res304.status, 304, 'Expected 304 Not Modified for matching ETag');
  }

  // 2. Connect 16 real WebSocket clients concurrently
  const names = [
    'Boran', 'Mina', 'Kerem', 'Leyla', 'Emre', 'Zeynep', 'Mert', 'Derya',
    'Ozan', 'Selin', 'Ece', 'Can', 'Burak', 'Deniz', 'Arda', 'Ceren'
  ];
  const clients = names.map((n) => new LoadClient(n, wsUrl));
  await Promise.all(
    clients.map(async (c) => {
      const t0 = performance.now();
      await c.connect();
      metrics.connectMs.push(performance.now() - t0);
    })
  );
  trackMem();

  // 3. Host creates room
  const host = clients[0];
  const hostJoinedP = host.waitFor((m) => m.type === 'joined');
  const hostStateP = host.waitFor((m) => m.type === 'state' && m.state.players.length === 1);
  host.send({ type: 'create_room', name: host.name });
  const hostJoined = await hostJoinedP;
  await hostStateP;
  const roomCode = hostJoined.roomCode;

  // 4. All 15 other clients join simultaneously (thundering herd)
  const joinT0 = performance.now();
  const joinAllP = clients.slice(1).map(async (c) => {
    const jp = c.waitFor((m) => m.type === 'joined');
    const sp = c.waitFor((m) => m.type === 'state' && m.state.players.length === 16, 10000, 'lobby-16');
    c.send({ type: 'join_room', roomCode, name: c.name });
    await jp;
    await sp;
  });
  await Promise.all(joinAllP);
  metrics.joinFanoutMs.push(performance.now() - joinT0);
  trackMem();

  // All 16 players see 16 players in lobby
  assert(clients.every((c) => c.state.players.length === 16));

  // Guests toggle ready simultaneously
  await Promise.all(
    clients.slice(1).map((c) => {
      const p = host.waitFor((m) => m.type === 'state' && m.state.players.find((x) => x.id === c.playerId)?.ready);
      c.send({ type: 'toggle_ready' });
      return p;
    })
  );

  // Measure lobby chat broadcast across all 16 clients
  {
    const t0 = performance.now();
    const waiters = clients.map((c) =>
      c.waitFor((m) => m.type === 'state' && m.state.chat.some((x) => x.text === 'LOAD_TEST_CHAT_16'))
    );
    host.send({ type: 'chat', text: 'LOAD_TEST_CHAT_16' });
    await Promise.all(waiters);
    metrics.chatBroadcastMs.push(performance.now() - t0);
  }

  // App-level ping -> pong check
  {
    const pongP = host.waitFor((m) => m.type === 'pong' && m.ts === 12345);
    host.send({ type: 'ping', ts: 12345 });
    const pong = await pongP;
    assert.strictEqual(typeof pong.serverNow, 'number', 'pong must include numeric serverNow');
  }

  // Test reconnect of 2 players while in lobby (token resume)
  for (const idx of [3, 11]) {
    const oldClient = clients[idx];
    const savedToken = oldClient.token;
    const savedId = oldClient.playerId;
    oldClient.close();
    await new Promise((r) => setTimeout(r, 40));
    const t0 = performance.now();
    const rejoined = new LoadClient(oldClient.name, wsUrl);
    await rejoined.connect();
    const jp = rejoined.waitFor((m) => m.type === 'joined');
    const sp = rejoined.waitFor((m) => m.type === 'state' && m.state.players.length === 16);
    rejoined.send({ type: 'join_room', roomCode, token: savedToken });
    await jp;
    await sp;
    metrics.reconnectMs.push(performance.now() - t0);
    assert.strictEqual(rejoined.playerId, savedId, 'Reconnect must preserve playerId');
    clients[idx] = rejoined;
  }

  // Zombie socket replacement check: open second socket while old socket is STILL open
  {
    const targetIdx = 5;
    const oldClient = clients[targetIdx];
    const savedToken = oldClient.token;
    const savedId = oldClient.playerId;
    const clientsBefore = wss.clients.size;
    assert.strictEqual(clientsBefore, 16, 'Expected 16 active sockets before zombie replacement');
    const replacement = new LoadClient(oldClient.name, wsUrl);
    await replacement.connect();
    const oldClosedP = new Promise((resolve) => {
      if (oldClient.ws.readyState === WebSocket.CLOSED) return resolve();
      oldClient.ws.addEventListener('close', resolve, { once: true });
      setTimeout(resolve, 2000);
    });
    const jp = replacement.waitFor((m) => m.type === 'joined');
    const sp = replacement.waitFor((m) => m.type === 'state' && m.state.players.length === 16);
    replacement.send({ type: 'join_room', roomCode, token: savedToken });
    await jp;
    await sp;
    await oldClosedP;
    await new Promise((r) => setTimeout(r, 25));
    assert.strictEqual(replacement.playerId, savedId, 'Zombie replacement must preserve playerId');
    assert.strictEqual(wss.clients.size, 16, 'Zombie socket must be evicted (no duplicate sockets)');
    const playerEntry = host.state.players.find((p) => p.id === savedId);
    assert.strictEqual(playerEntry?.connected, true, 'Replaced player must stay connected=true');
    clients[targetIdx] = replacement;
  }

  // Play 2 full 16-player games back-to-back (including return_lobby)
  for (let gameIdx = 1; gameIdx <= 2; gameIdx++) {
    // Recommend balanced 16-player settings (all 16 roles enabled in pools)
    const recP = host.waitFor((m) => m.type === 'state' && m.state.configuredRoleTotal === 16);
    host.send({ type: 'recommend_settings' });
    await recP;

    // Start game -> all 16 clients must enter mayor phase simultaneously
    const startT0 = performance.now();
    const mayorWaiters = clients.map((c) => c.waitFor((m) => m.type === 'state' && m.state.phase === 'mayor', 10000, 'mayor'));
    host.send({ type: 'start_game' });
    await Promise.all(mayorWaiters);
    metrics.phaseTransitionMs.push(performance.now() - startT0);

    // Sample state payload size from each player
    for (const c of clients) {
      metrics.statePayloadSizesBytes.push(Buffer.byteLength(JSON.stringify(c.state), 'utf8'));
    }

    // All 16 players vote simultaneously for Mayor
    const mayorVoteT0 = performance.now();
    const nightWaiters = clients.map((c) => c.waitFor((m) => m.type === 'state' && m.state.phase === 'night', 10000, 'night-1'));
    for (const c of clients) {
      c.send({ type: 'day_vote', targetId: host.playerId });
    }
    await Promise.all(nightWaiters);
    metrics.phaseTransitionMs.push(performance.now() - mayorVoteT0);
    assert(clients.every((c) => c.state.mayorId === host.playerId), 'All 16 clients must agree on mayorId');

    // Run Night/Day cycles until game ends (max 18 rounds safety guard)
    let safety = 0;
    while (host.state.phase !== 'ended' && safety < 18) {
      safety += 1;
      const curPhase = host.state.phase;
      const curRound = host.state.round;

      if (curPhase === 'night') {
        // Test live night_preview fan-out for a bad player
        const badClient = clients.find((c) => c.state.me?.alive && c.state.me.roleTeam === 'bad');
        if (badClient) {
          const target = badClient.state.players.find((p) => p.alive && p.id !== badClient.playerId);
          if (target) {
            const t0 = performance.now();
            const pw = badClient.waitFor(
              (m) => m.type === 'state' && m.state.players.find((p) => p.id === badClient.playerId)?.vampPreviewTargetId === target.id
            );
            badClient.send({ type: 'night_preview', targetId: target.id });
            await pw;
            metrics.previewBroadcastMs.push(performance.now() - t0);
          }
        }

        const t0 = performance.now();
        const nextWaiters = clients.map((c) =>
          c.waitFor(
            (m) => m.type === 'state' && (m.state.phase === 'day' || m.state.phase === 'ended'),
            10000,
            `after-night-${curRound}`
          )
        );
        for (const c of clients) {
          const action = chooseLegalNightAction(c);
          if (action) c.send({ type: 'night_action', action });
        }
        await Promise.all(nextWaiters);
        metrics.phaseTransitionMs.push(performance.now() - t0);
        metrics.roundsPlayed += 1;
      } else if (curPhase === 'day') {
        const t0 = performance.now();
        const nextWaiters = clients.map((c) =>
          c.waitFor(
            (m) => m.type === 'state' && (m.state.phase === 'night' || m.state.phase === 'ended'),
            10000,
            `after-day-${curRound}`
          )
        );
        // Everyone alive votes to lynch someone (fast game progression)
        const aliveList = host.state.players.filter((p) => p.alive);
        const target = aliveList[aliveList.length - 1];
        for (const c of clients) {
          if (!c.state.me?.alive) continue;
          const voteTarget = c.playerId === target.id ? 'skip' : target.id;
          c.send({ type: 'day_vote', targetId: voteTarget });
        }
        await Promise.all(nextWaiters);
        metrics.phaseTransitionMs.push(performance.now() - t0);
      }

      // Consistency check: ALL 16 clients must share identical phase, round, and aliveCount
      const expected = { phase: host.state.phase, round: host.state.round, aliveCount: host.state.aliveCount };
      for (const c of clients) {
        assert.strictEqual(c.state.phase, expected.phase, `[${c.name}] phase mismatch`);
        assert.strictEqual(c.state.round, expected.round, `[${c.name}] round mismatch`);
        assert.strictEqual(c.state.aliveCount, expected.aliveCount, `[${c.name}] aliveCount mismatch`);
      }
      trackMem();
    }

    assert.strictEqual(host.state.phase, 'ended', `Game ${gameIdx} must reach ended phase`);
    assert(host.state.winner && host.state.winner.team, `Game ${gameIdx} must declare winner`);
    metrics.gamesCompleted += 1;

    if (gameIdx === 1) {
      const lobbyWaiters = clients.map((c) => c.waitFor((m) => m.type === 'state' && m.state.phase === 'lobby', 10000, 'return-lobby'));
      host.send({ type: 'return_lobby' });
      await Promise.all(lobbyWaiters);
    }
  }

  // Ensure ZERO server errors on any of the 16 clients
  const allErrors = clients.flatMap((c) => c.errors.map((e) => `${c.name}: ${e}`));
  assert.deepStrictEqual(allErrors, [], `Unexpected client errors: ${allErrors.join('; ')}`);

  const totalMsgs = clients.reduce((s, c) => s + c.msgCount, 0);
  const totalBytes = clients.reduce((s, c) => s + c.bytesReceived, 0);

  for (const c of clients) c.close();
  await new Promise((resolve) => server.close(resolve));
  const memEnd = process.memoryUsage();

  const report = {
    players: 16,
    gamesCompleted: metrics.gamesCompleted,
    totalRoundsPlayed: metrics.roundsPlayed,
    totalMessagesReceived: totalMsgs,
    totalTrafficMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
    httpHealthMs: stats(metrics.httpHealthMs),
    staticBurst16x6Ms: stats(metrics.staticBurstMs),
    wsConnectMs: stats(metrics.connectMs),
    lobby16JoinFanoutMs: stats(metrics.joinFanoutMs),
    phaseTransitionMs: stats(metrics.phaseTransitionMs),
    chatBroadcastMs: stats(metrics.chatBroadcastMs),
    previewBroadcastMs: stats(metrics.previewBroadcastMs),
    reconnectMs: stats(metrics.reconnectMs),
    statePayloadKB: stats(metrics.statePayloadSizesBytes.map((b) => b / 1024)),
    memoryMB: {
      startHeap: Number((memStart.heapUsed / (1024 * 1024)).toFixed(2)),
      peakHeap: Number(metrics.peakHeapMB.toFixed(2)),
      endHeap: Number((memEnd.heapUsed / (1024 * 1024)).toFixed(2)),
      peakRss: Number(metrics.peakRssMB.toFixed(2))
    },
    errors: allErrors.length
  };

  console.log('16-PLAYER LOAD TEST PASSED');
  console.log(JSON.stringify(report, null, 2));
}

run16PlayerLoadTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
