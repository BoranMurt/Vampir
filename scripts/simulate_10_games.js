'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { createVampirServer } = require('../server');
const { VampirRoom, ROLE_DEFS, isBadRole } = require('../lib/gameEngine');

const MONITOR_EVENT_URL = 'http://127.0.0.1:4173/api/event';
const REPORTS_DIR = path.join(__dirname, '..', 'reports');
fs.mkdirSync(REPORTS_DIR, { recursive: true });

async function notifyMonitor(category, message) {
  try {
    await fetch(MONITOR_EVENT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, message })
    });
  } catch (_) {
    // monitor optional
  }
}

function zeroFixed() {
  const obj = {};
  for (const k of Object.keys(ROLE_DEFS)) obj[k] = 0;
  return obj;
}

function sixteenRolesWithSoytari() {
  const obj = Object.fromEntries(Object.keys(ROLE_DEFS).map((k) => [k, 1]));
  obj.kotu_gozcu = 0; // Keep 16-player deck while including Soytarı
  return obj;
}

const SCENARIOS = [
  {
    id: 1,
    name: 'Tüm 16 Rol — Dengeli Büyük Oyun',
    settings: {
      fixedRoles: sixteenRolesWithSoytari(),
      randomCounts: { good: 0, bad: 0, neutral: 0 },
      revealRoleOnDeath: true,
      survivorShields: 2
    }
  },
  {
    id: 2,
    name: 'Kötü Ağırlıklı (5 Kötü vs 9 İyi + 2 Tarafsız)',
    settings: {
      fixedRoles: {
        ...zeroFixed(),
        vampir: 1, kotu_polis: 1, kotu_gozcu: 1, kotu_buyucu: 1, kotu_ispiyoncu: 1,
        doktor: 2, avci: 2, polis: 2, buyucu: 1, gozcu: 1, deli: 1,
        serikatil: 1, survivor: 1
      },
      randomCounts: { good: 0, bad: 0, neutral: 0 }
    }
  },
  {
    id: 3,
    name: 'Çift Polis & Seri Katil Çakışma Senaryosu',
    settings: {
      fixedRoles: {
        ...zeroFixed(),
        polis: 3, kotu_polis: 2, serikatil: 2,
        doktor: 2, avci: 2, buyucu: 1, deli: 2, vampir: 1, survivor: 1
      },
      randomCounts: { good: 0, bad: 0, neutral: 0 }
    }
  },
  {
    id: 4,
    name: 'Bombacı & Doktor Kaosu',
    settings: {
      fixedRoles: {
        ...zeroFixed(),
        bombaci: 2, doktor: 3, buyucu: 3, kotu_buyucu: 1,
        vampir: 2, avci: 2, deli: 2, gozcu: 1
      },
      randomCounts: { good: 0, bad: 0, neutral: 0 }
    }
  },
  {
    id: 5,
    name: 'Deli & İstihbarat Çılgınlığı',
    settings: {
      fixedRoles: {
        ...zeroFixed(),
        deli: 4, avci: 2, gozcu: 2, ispiyoncu: 2,
        kotu_gozcu: 1, kotu_ispiyoncu: 1, vampir: 1, doktor: 2, hirsiz: 1
      },
      randomCounts: { good: 0, bad: 0, neutral: 0 }
    }
  },
  {
    id: 6,
    name: 'Hırsızlar & Survivor Senaryosu',
    settings: {
      fixedRoles: {
        ...zeroFixed(),
        hirsiz: 3, survivor: 3, vampir: 2, kotu_polis: 1,
        doktor: 2, buyucu: 2, polis: 1, avci: 1, deli: 1
      },
      randomCounts: { good: 0, bad: 0, neutral: 0 }
    }
  },
  {
    id: 7,
    name: 'Tam Rastgele Dengeli Havuz (10 İyi / 2 Kötü / 4 Tarafsız)',
    settings: {
      fixedRoles: zeroFixed(),
      randomCounts: { good: 10, bad: 2, neutral: 4 }
    }
  },
  {
    id: 8,
    name: 'Sessiz Ölüm (Ölenlerin Rolü Gizli)',
    settings: {
      fixedRoles: sixteenRolesWithSoytari(),
      randomCounts: { good: 0, bad: 0, neutral: 0 },
      revealRoleOnDeath: false
    }
  },
  {
    id: 9,
    name: 'Maksimum Kalkan (Survivor 4 Kalkan + 4 Büyücü)',
    settings: {
      fixedRoles: {
        ...zeroFixed(),
        survivor: 2, buyucu: 2, kotu_buyucu: 2, doktor: 2,
        vampir: 2, serikatil: 1, bombaci: 1, avci: 2, polis: 1, deli: 1
      },
      randomCounts: { good: 0, bad: 0, neutral: 0 },
      survivorShields: 4
    }
  },
  {
    id: 10,
    name: 'Gerçek 16 Eşzamanlı WebSocket İstemci Stres Testi',
    useWebSocket: true,
    settings: {
      fixedRoles: sixteenRolesWithSoytari(),
      randomCounts: { good: 0, bad: 0, neutral: 0 }
    }
  }
];

function checkInvariants(room, anomalies, scenarioId) {
  const players = room.getPlayerList();
  for (const p of players) {
    const st = room.getStateFor(p.id);
    // Invariant 1: Deli must NEVER see 'deli' before game end
    if (room.phase !== 'ended' && p.isDeli) {
      if (st.me.roleId === 'deli' || st.me.wasDeli === true) {
        anomalies.push(`Senaryo ${scenarioId}: Deli rolü oyun bitmeden sızdırıldı (${p.name})!`);
      }
    }
    // Invariant 2: Good/Neutral players must NEVER see vampOnly chat messages before game end
    if (room.phase !== 'ended' && !isBadRole(p.role)) {
      if (st.chat.some((m) => m.vampOnly)) {
        anomalies.push(`Senaryo ${scenarioId}: Vampir fısıltısı ${p.name} (${p.role}) oyuncusuna sızdı!`);
      }
    }
    // Invariant 3: Survivor shields never negative
    if (p.shieldsLeft < 0) {
      anomalies.push(`Senaryo ${scenarioId}: ${p.name} negatif kalkan sayısına düştü (${p.shieldsLeft})!`);
    }
  }
}

async function runEngineScenario(sc) {
  const started = Date.now();
  const anomalies = [];
  const room = new VampirRoom(`SIM${sc.id}`, () => {});

  // Add 1 human-like host + 15 bots (so we can drive all 16 cleanly round-by-round)
  const players = [];
  for (let i = 1; i <= 16; i++) {
    players.push(room.addPlayer({ name: `Ajan${String(i).padStart(2, '0')}`, isBot: i > 1 }));
  }
  const host = players[0];
  room.updateSettings(host.id, {
    nightDuration: 30,
    dayDuration: 60,
    ...sc.settings
  });

  // Start game
  room.startGame(host.id);
  checkInvariants(room, anomalies, sc.id);

  // Test Bad night whisper isolation on Round 1
  const badPlayer = room.getAlivePlayers().find((p) => isBadRole(p.role));
  if (badPlayer && room.phase === 'night') {
    room.addChatMessage(badPlayer.id, `Senaryo ${sc.id} gizli kötü fısıltısı`);
    checkInvariants(room, anomalies, sc.id);
  }

  let safetyLoops = 0;
  while (room.phase !== 'ended' && safetyLoops < 60) {
    safetyLoops++;
    checkInvariants(room, anomalies, sc.id);

    if (room.phase === 'night') {
      // Host submits a valid role action; bots auto-submitted when night began
      if (host.alive && !room.nightActions.has(host.id)) {
        const alive = room.getAlivePlayers();
        const others = alive.filter((p) => p.id !== host.id);
        const eff = host.isDeli ? host.displayRole : host.role;
        const def = ROLE_DEFS[eff];
        if (eff === 'soytari') {
          room.submitNightAction(host.id, { type: 'skip' });
        } else if (eff === 'survivor') {
          room.submitNightAction(host.id, host.shieldsLeft > 0 ? { type: 'shield' } : { type: 'skip' });
        } else if (eff === 'bombaci') {
          const aliveBombed = Array.from(host.plantedBombs).filter((id) => room.players.get(id)?.alive);
          if (aliveBombed.length >= 2) {
            room.submitNightAction(host.id, { type: 'detonate' });
          } else if (others.length > 0) {
            room.submitNightAction(host.id, { type: 'bomb', targetId: others[0].id });
          } else {
            room.submitNightAction(host.id, { type: 'skip' });
          }
        } else if (eff === 'ispiyoncu') {
          if (host.spyUsesLeft > 0 && others.length > 0) {
            room.submitNightAction(host.id, { type: 'target', targetId: others[0].id });
          } else {
            room.submitNightAction(host.id, { type: 'skip' });
          }
        } else if (eff === 'buyucu') {
          const pool = alive.filter((p) => p.id !== host.lastProtectedTargetId);
          room.submitNightAction(host.id, pool.length ? { type: 'target', targetId: pool[0].id } : { type: 'skip' });
        } else if (eff === 'polis') {
          const pool = others.filter((p) => p.id !== host.lastBlockedTargetId);
          room.submitNightAction(host.id, pool.length ? { type: 'target', targetId: pool[0].id } : { type: 'skip' });
        } else if (def.actionType === 'bad_dual' && others.length > 0) {
          const canAbility = eff !== 'kotu_ispiyoncu' || host.spyUsesLeft > 0;
          const wantAbility = canAbility && room.round % 2 === 0;
          const abPool = others.filter((p) => {
            if (eff === 'kotu_buyucu' && p.id === host.lastProtectedTargetId) return false;
            if (eff === 'kotu_polis' && p.id === host.lastBlockedTargetId) return false;
            return true;
          });
          if (wantAbility && abPool.length > 0) {
            room.submitNightAction(host.id, { type: 'ability', targetId: abPool[0].id });
          } else {
            room.submitNightAction(host.id, { type: 'kill', targetId: others[0].id });
          }
        } else if (others.length > 0) {
          room.submitNightAction(host.id, { type: 'target', targetId: others[0].id });
        } else {
          room.submitNightAction(host.id, { type: 'skip' });
        }
      }
      // If host is dead, bots already submitted -> resolve if needed
      if (room.phase === 'night') room._resolveNight();
    } else if (room.phase === 'day') {
      if (host.alive && !room.votes.has(host.id)) {
        const others = room.getAlivePlayers().filter((p) => p.id !== host.id);
        room.submitVote(host.id, others.length > 0 ? others[room.round % others.length].id : 'skip');
      }
      if (room.phase === 'day') room._resolveDayVote();
    }
  }

  if (room.phase !== 'ended') {
    anomalies.push(`Senaryo ${sc.id}: 60 döngüde bitmedi (takılma şüphesi)!`);
  }

  const finalPlayers = room.getPlayerList().map((p) => ({
    name: p.name,
    role: p.role,
    roleName: ROLE_DEFS[p.role]?.name,
    team: ROLE_DEFS[p.role]?.team,
    wasDeliDisguise: p.isDeli ? p.displayRole : null,
    alive: p.alive
  }));

  room._clearTimer();

  return {
    id: sc.id,
    name: sc.name,
    mode: 'engine',
    rounds: room.round,
    durationMs: Date.now() - started,
    winnerTeam: room.winner?.team || 'timeout',
    winnerTitle: room.winner?.title || 'Tamamlanmadı',
    winnerReason: room.winner?.reason || '',
    survivorsLeft: finalPlayers.filter((p) => p.alive).length,
    logLines: room.publicLog.length,
    anomalies,
    players: finalPlayers,
    log: room.publicLog.map((l) => l.text)
  };
}

async function runWebSocketScenario(sc) {
  const started = Date.now();
  const anomalies = [];
  const { server, rooms } = createVampirServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;

  const clients = [];
  const connectOne = () =>
    new Promise((resolve, reject) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);
      const stateRef = { latest: null, joined: null, errors: [] };
      ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'joined') stateRef.joined = msg;
        if (msg.type === 'state') stateRef.latest = msg.state;
        if (msg.type === 'error') stateRef.errors.push(msg.message);
      });
      ws.addEventListener('open', () => resolve({ ws, stateRef }));
      ws.addEventListener('error', reject);
    });

  for (let i = 0; i < 16; i++) clients.push(await connectOne());

  // Host creates room
  clients[0].ws.send(JSON.stringify({ type: 'create_room', name: 'WS_Ajan01' }));
  while (!clients[0].stateRef.joined) await new Promise((r) => setTimeout(r, 20));
  const roomCode = clients[0].stateRef.joined.roomCode;

  // 15 real WebSocket clients join & mark ready
  for (let i = 1; i < 16; i++) {
    clients[i].ws.send(
      JSON.stringify({ type: 'join_room', roomCode, name: `WS_Ajan${String(i + 1).padStart(2, '0')}` })
    );
  }
  while (clients.some((c) => !c.stateRef.joined)) await new Promise((r) => setTimeout(r, 25));

  for (let i = 1; i < 16; i++) {
    clients[i].ws.send(JSON.stringify({ type: 'toggle_ready' }));
  }

  // Configure all 16 roles & start
  clients[0].ws.send(JSON.stringify({ type: 'update_settings', settings: sc.settings }));
  await new Promise((r) => setTimeout(r, 80));
  clients[0].ws.send(JSON.stringify({ type: 'start_game' }));
  while (clients[0].stateRef.latest?.phase !== 'night') await new Promise((r) => setTimeout(r, 25));

  const room = rooms.get(roomCode);
  let safety = 0;
  while (room.phase !== 'ended' && safety < 50) {
    safety++;
    checkInvariants(room, anomalies, sc.id);

    if (room.phase === 'night') {
      for (const c of clients) {
        const st = c.stateRef.latest;
        if (!st?.me?.alive) continue;
        const aliveOthers = st.players.filter((p) => p.alive && p.id !== st.me.id);
        const target = aliveOthers.length ? aliveOthers[Math.floor(Math.random() * aliveOthers.length)] : null;

        if (st.me.roleId === 'soytari') {
          c.ws.send(JSON.stringify({ type: 'night_action', action: { type: 'skip' } }));
        } else if (st.me.roleId === 'survivor') {
          c.ws.send(JSON.stringify({ type: 'night_action', action: { type: st.me.shieldsLeft > 0 ? 'shield' : 'skip' } }));
        } else if (st.me.roleId === 'bombaci') {
          const aliveBombed = (st.me.plantedBombs || []).filter((id) => st.players.find((p) => p.id === id && p.alive));
          if (aliveBombed.length >= 2) {
            c.ws.send(JSON.stringify({ type: 'night_action', action: { type: 'detonate' } }));
          } else if (target) {
            c.ws.send(JSON.stringify({ type: 'night_action', action: { type: 'bomb', targetId: target.id } }));
          }
        } else if (st.me.roleId === 'ispiyoncu') {
          if ((st.me.spyUsesLeft ?? 0) > 0 && target) {
            c.ws.send(JSON.stringify({ type: 'night_action', action: { type: 'target', targetId: target.id } }));
          } else {
            c.ws.send(JSON.stringify({ type: 'night_action', action: { type: 'skip' } }));
          }
        } else if (st.me.roleId === 'buyucu') {
          const pool = st.players.filter((p) => p.alive && p.id !== st.me.lastProtectedTargetId);
          const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
          c.ws.send(JSON.stringify({ type: 'night_action', action: pick ? { type: 'target', targetId: pick.id } : { type: 'skip' } }));
        } else if (st.me.roleId === 'polis') {
          const pool = aliveOthers.filter((p) => p.id !== st.me.lastBlockedTargetId);
          const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
          c.ws.send(JSON.stringify({ type: 'night_action', action: pick ? { type: 'target', targetId: pick.id } : { type: 'skip' } }));
        } else if (st.me.actionType === 'bad_dual' && target) {
          const canAbility = st.me.roleId !== 'kotu_ispiyoncu' || (st.me.spyUsesLeft ?? 0) > 0;
          const abPool = aliveOthers.filter((p) => {
            if (st.me.roleId === 'kotu_buyucu' && p.id === st.me.lastProtectedTargetId) return false;
            if (st.me.roleId === 'kotu_polis' && p.id === st.me.lastBlockedTargetId) return false;
            return true;
          });
          if (canAbility && abPool.length > 0 && Math.random() < 0.35) {
            const pick = abPool[Math.floor(Math.random() * abPool.length)];
            c.ws.send(JSON.stringify({ type: 'night_action', action: { type: 'ability', targetId: pick.id } }));
          } else {
            c.ws.send(JSON.stringify({ type: 'night_action', action: { type: 'kill', targetId: target.id } }));
          }
        } else if (target) {
          c.ws.send(JSON.stringify({ type: 'night_action', action: { type: 'target', targetId: target.id } }));
        } else {
          c.ws.send(JSON.stringify({ type: 'night_action', action: { type: 'skip' } }));
        }
      }
      await new Promise((r) => setTimeout(r, 120));
    } else if (room.phase === 'day') {
      for (const c of clients) {
        const st = c.stateRef.latest;
        if (!st?.me?.alive) continue;
        const aliveOthers = st.players.filter((p) => p.alive && p.id !== st.me.id);
        const pick = aliveOthers.length ? aliveOthers[Math.floor(Math.random() * aliveOthers.length)].id : 'skip';
        c.ws.send(JSON.stringify({ type: 'day_vote', targetId: pick }));
      }
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  for (const c of clients) {
    if (c.stateRef.errors.length > 0) {
      anomalies.push(`WS hata (${c.stateRef.joined?.playerId}): ${c.stateRef.errors.join('; ')}`);
    }
    c.ws.close();
  }

  const finalPlayers = room.getPlayerList().map((p) => ({
    name: p.name,
    role: p.role,
    roleName: ROLE_DEFS[p.role]?.name,
    team: ROLE_DEFS[p.role]?.team,
    wasDeliDisguise: p.isDeli ? p.displayRole : null,
    alive: p.alive
  }));

  const result = {
    id: sc.id,
    name: sc.name,
    mode: 'websocket-16-clients',
    rounds: room.round,
    durationMs: Date.now() - started,
    winnerTeam: room.winner?.team || 'timeout',
    winnerTitle: room.winner?.title || 'Tamamlanmadı',
    winnerReason: room.winner?.reason || '',
    survivorsLeft: finalPlayers.filter((p) => p.alive).length,
    logLines: room.publicLog.length,
    anomalies,
    players: finalPlayers,
    log: room.publicLog.map((l) => l.text)
  };

  await new Promise((r) => server.close(r));
  return result;
}

(async () => {
  await notifyMonitor('agent', '🚀 10 Senaryolu 16 Oyunculu Simülasyon başladı...');
  const results = [];
  const winCounts = { good: 0, bad: 0, neutral: 0, draw: 0, timeout: 0 };

  for (const sc of SCENARIOS) {
    await notifyMonitor('agent', `⏳ [Senaryo ${sc.id}/10] Çalıştırılıyor: ${sc.name} (16 oyuncu)`);
    const res = sc.useWebSocket ? await runWebSocketScenario(sc) : await runEngineScenario(sc);
    results.push(res);
    winCounts[res.winnerTeam] = (winCounts[res.winnerTeam] || 0) + 1;

    const statusIcon = res.anomalies.length === 0 ? '✅' : '⚠️';
    const summaryLine = `${statusIcon} [Senaryo ${sc.id}/10] Bitti (${res.rounds} tur, ${res.durationMs}ms) → ${res.winnerTitle} | Kalan: ${res.survivorsLeft} | Anomali: ${res.anomalies.length}`;
    console.log(summaryLine);
    await notifyMonitor(res.anomalies.length === 0 ? 'agent' : 'error', summaryLine);
    // Brief pacing so the user can watch each scenario stream cleanly in Live Monitor
    await new Promise((r) => setTimeout(r, 450));
  }

  const totalAnomalies = results.reduce((sum, r) => sum + r.anomalies.length, 0);
  const avgRounds = (results.reduce((sum, r) => sum + r.rounds, 0) / results.length).toFixed(1);

  const report = {
    generatedAt: new Date().toISOString(),
    totalScenarios: results.length,
    playersPerScenario: 16,
    totalAnomalies,
    averageRounds: Number(avgRounds),
    winCounts,
    results
  };

  const jsonPath = path.join(REPORTS_DIR, 'simulation-report.json');
  const mdPath = path.join(REPORTS_DIR, 'simulation-report.md');
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');

  const mdLines = [
    '# VAMPİR — 10 Senaryo × 16 Oyuncu Simülasyon Raporu',
    '',
    `- **Tarih:** ${report.generatedAt}`,
    `- **Toplam Oyun:** 10 senaryo × 16 oyuncu (Senaryo 10 gerçek 16 eşzamanlı WebSocket bağlantısıyla)`,
    `- **Ortalama Tur Sayısı:** ${avgRounds}`,
    `- **Toplam Anomali / Hata:** ${totalAnomalies}`,
    `- **Kazanma Dağılımı:** Masumlar: ${winCounts.good} | Kötüler: ${winCounts.bad} | Tarafsız: ${winCounts.neutral} | Berabere: ${winCounts.draw}`,
    '',
    '| # | Senaryo | Mod | Tur | Süre | Kazanan | Kalan | Anomali |',
    '|---|---|---|---|---|---|---|---|',
    ...results.map(
      (r) =>
        `| ${r.id} | ${r.name} | ${r.mode} | ${r.rounds} | ${r.durationMs}ms | ${r.winnerTitle} | ${r.survivorsLeft} | ${r.anomalies.length} |`
    ),
    '',
    '## Anomali Detayları',
    totalAnomalies === 0
      ? '- Hiçbir senaryoda hata, kilitlenme, Deli rol sızıntısı veya Vampir fısıltısı sızıntısı tespit edilmedi.'
      : results.flatMap((r) => r.anomalies.map((a) => `- ${a}`)).join('\n')
  ];
  fs.writeFileSync(mdPath, mdLines.join('\n'), 'utf8');

  await notifyMonitor(
    totalAnomalies === 0 ? 'server' : 'error',
    `🏁 10/10 Simülasyon tamamlandı! Ort. tur: ${avgRounds} | Masum:${winCounts.good} Kötü:${winCounts.bad} Tarafsız:${winCounts.neutral} | Anomali: ${totalAnomalies} → reports/simulation-report.md`
  );

  assert.strictEqual(totalAnomalies, 0, `Anomalies detected: ${totalAnomalies}`);
  console.log('REPORT SAVED:', mdPath);
})().catch(async (err) => {
  await notifyMonitor('error', `Simülasyon hatası: ${err.message}`);
  console.error(err);
  process.exit(1);
});
