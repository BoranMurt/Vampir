'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { VampirRoom, ROLE_DEFS } = require('../lib/gameEngine');

const ROOT = path.join(__dirname, '..');
const CARD_SWAP_MS = 320;

// Mirrors public/app.js triggerPhaseCinematic queue timing calculation exactly
// so we can verify every player archetype finishes cutscenes at the exact server phaseActiveAt.
function computeClientCinematicTotalMs(state, prevPhase) {
  const T = state.timing;
  const durations = [];

  const expectedDayRound = state.phase === 'ended' ? state.round : state.round - 1;
  const freshDaySummary =
    state.lastDaySummary && state.lastDaySummary.round === expectedDayRound
      ? state.lastDaySummary
      : null;

  if (prevPhase === 'day' && freshDaySummary) {
    durations.push(T.DAY_DECISION_MS);
  }

  const pEv = state.me?.lastPersonalEvent;
  const hasPersonalSlot = Boolean(state.lastMorningSummary?.hasPersonalSlot);
  if (
    prevPhase === 'night' &&
    (pEv?.round === state.round || (hasPersonalSlot && (state.phase === 'day' || state.phase === 'ended')))
  ) {
    if (pEv && pEv.round === state.round && pEv.kind === 'saved_doctor') {
      const availableMs = Math.max(200, T.PERSONAL_FEEDBACK_MS - CARD_SWAP_MS);
      const hitMs = Math.round(availableMs * 0.4);
      const healMs = availableMs - hitMs;
      durations.push(hitMs);
      durations.push(healMs);
    } else {
      durations.push(T.PERSONAL_FEEDBACK_MS);
    }
  }

  const enqueueMorningReveal = (revealMs) => {
    if (state.lastMorningSummary?.explosionOccurred) durations.push(T.EXPLOSION_MS);
    durations.push(T.SUSPENSE_MS);
    durations.push(revealMs);
    const spyCount = (state.lastMorningSummary?.spyAnnouncements || []).length;
    for (let i = 0; i < spyCount; i++) durations.push(T.SPY_ANNOUNCE_MS);
  };

  if (prevPhase === 'lobby' && state.phase === 'mayor' && state.me?.roleId) {
    durations.push(T.ROLE_REVEAL_MS);
    durations.push(T.MAYOR_INTRO_MS);
  } else if (state.phase === 'night') {
    if (prevPhase === 'mayor' && state.mayorId) durations.push(T.MAYOR_ELECTED_MS);
    durations.push(T.NIGHT_FALL_MS);
  } else if (state.phase === 'day') {
    enqueueMorningReveal(T.MORNING_REVEAL_MS);
  } else if (state.phase === 'ended') {
    if (prevPhase === 'night' && state.lastMorningSummary?.round === state.round) {
      enqueueMorningReveal(4600);
    }
    durations.push(5200);
  }

  const sumDurations = durations.reduce((a, b) => a + b, 0);
  const swapOverhead = Math.max(0, durations.length - 1) * CARD_SWAP_MS;
  return {
    cardCount: durations.length,
    durations,
    sumDurations,
    withSwapOverheadMs: sumDurations + swapOverhead
  };
}

function testCutsceneSyncAcrossCardBonusValues() {
  for (const bonusSec of [0, 3, 8]) {
    const room = new VampirRoom(`SYN${bonusSec}`, () => {});
    const roles = ['vampir', 'doktor', 'ispiyoncu', 'bombaci', 'survivor', 'gozcu'];
    const players = roles.map((r, i) => room.addPlayer({ name: `S${i}_${r}` }));
    const fixedRoles = Object.fromEntries(Object.keys(ROLE_DEFS).map((k) => [k, 0]));
    for (const r of roles) fixedRoles[r] = 1;
    room.updateSettings(players[0].id, {
      cardBonusSec: bonusSec,
      fixedRoles,
      randomCounts: { good: 0, bad: 0, neutral: 0 }
    });

    // 1. lobby -> mayor
    room.startGame(players[0].id);
    for (const p of players) {
      const st = room.getStateFor(p.id);
      const calc = computeClientCinematicTotalMs(st, 'lobby');
      assert.strictEqual(
        calc.sumDurations,
        st.revealDurationMs,
        `[bonus=${bonusSec}] lobby->mayor sumDurations must equal server revealDurationMs`
      );
    }

    // 2. mayor -> night
    for (const p of players) {
      if (room.phase === 'mayor') room.submitVote(p.id, players[0].id);
    }
    assert.strictEqual(room.phase, 'night');
    for (const p of players) {
      const st = room.getStateFor(p.id);
      const calc = computeClientCinematicTotalMs(st, 'mayor');
      assert.strictEqual(
        calc.sumDurations,
        st.revealDurationMs,
        `[bonus=${bonusSec}] mayor->night sumDurations must equal server revealDurationMs`
      );
    }

    // Force exact roles for deterministic night -> day with:
    // - Doctor rescue (saved_doctor 2-card combo!)
    // - Bomb explosion (explosionOccurred)
    // - Spy announcement (spyAnnouncements)
    // - Silent skipped player (survivor)
    const list = room.getPlayerList();
    list.forEach((p, idx) => {
      p.role = roles[idx];
      p.displayRole = roles[idx];
      p.isDeli = false;
      p.spyUsesLeft = roles[idx] === 'ispiyoncu' ? 1 : 0;
      p.plantedBombs = new Set();
    });
    const [vamp, doc, spy, bomb, surv, goz] = list;
    // Note: keep target alive from bomb by bombing vamp's non-fatal? No, detonate kills goz while doc saves surv.
    bomb.plantedBombs.add(goz.id);
    room.nightActions.clear();
    room.submitNightAction(vamp.id, { type: 'kill', targetId: surv.id });
    room.submitNightAction(doc.id, { type: 'target', targetId: surv.id });
    room.submitNightAction(spy.id, { type: 'target', targetId: vamp.id });
    room.submitNightAction(bomb.id, { type: 'detonate' });
    room.submitNightAction(goz.id, { type: 'skip' });
    room.submitNightAction(surv.id, { type: 'skip' });

    assert.strictEqual(room.phase, 'day');
    assert.strictEqual(surv.lastPersonalEvent?.kind, 'saved_doctor');
    assert.strictEqual(room.lastMorningSummary.explosionOccurred, true);
    assert.strictEqual(room.lastMorningSummary.spyAnnouncements.length, 1);

    // Every single player (rescued, dead, spy, doctor, killer, silent) must have IDENTICAL raw sumDurations === revealDurationMs
    // And rescued player's 2-card split ALREADY accounts for the extra CARD_SWAP_MS between hit & heal!
    const allSwaps = [];
    for (const p of list) {
      const st = room.getStateFor(p.id);
      const calc = computeClientCinematicTotalMs(st, 'night');
      const expectedTotal =
        p.id === surv.id
          ? st.revealDurationMs - CARD_SWAP_MS
          : st.revealDurationMs;
      assert.strictEqual(
        calc.sumDurations,
        expectedTotal,
        `[bonus=${bonusSec} player=${p.role}] personal+morning durations must match server revealDurationMs`
      );
      allSwaps.push({ role: p.role, cards: calc.cardCount, sum: calc.sumDurations, withSwaps: calc.withSwapOverheadMs });
    }
    // Verify that rescued player's total wall-clock time WITH swaps equals every other player's total wall-clock time WITH swaps!
    const wallClocks = new Set(allSwaps.map((x) => x.withSwaps));
    assert.strictEqual(
      wallClocks.size,
      1,
      `[bonus=${bonusSec}] All players must finish cutscenes at the exact same wall-clock ms! Got: ${JSON.stringify(allSwaps)}`
    );

    // Verify SUSPENSE_MS stays fixed at 2200ms regardless of cardBonusSec (drumroll sync)
    assert.strictEqual(room.getStateFor(vamp.id).timing.SUSPENSE_MS, 2200);

    // 3. day -> night (skip vote -> no_lynch)
    for (const p of room.getAlivePlayers()) {
      if (room.phase === 'day') room.submitVote(p.id, 'skip');
    }
    assert.strictEqual(room.phase, 'night');
    for (const p of list) {
      const st = room.getStateFor(p.id);
      const calc = computeClientCinematicTotalMs(st, 'day');
      assert.strictEqual(calc.sumDurations, st.revealDurationMs);
    }

    // Verify no stale day summary leak on subsequent check
    assert.strictEqual(room.lastDaySummary.round, 1);
    room.round = 3;
    const staleSt = room.getStateFor(vamp.id);
    const staleExpectedRound = staleSt.phase === 'ended' ? staleSt.round : staleSt.round - 1;
    assert.notStrictEqual(staleSt.lastDaySummary.round, staleExpectedRound, 'Stale day summary must be filtered by round check');

    // Note the swap drift vs server revealDurationMs (informative metric!)
    const sample = allSwaps[0];
    console.log(
      `  [SYNC bonus=+${bonusSec}s] server revealDurationMs=${room._getTiming ? '' : ''}${sample.sum}ms | cards=${sample.cards} | wallClockWithSwaps=${sample.withSwaps}ms (+${sample.withSwaps - sample.sum}ms crossfade drift)`
    );
    room._clearTimer();
  }

  console.log('  [PASS] Cutscene timing & wall-clock sync across cardBonusSec 0/3/8');
}

function testAppAndServerStaticConsistency() {
  // Verify every role portrait & scene image & audio sample referenced by game exists on disk
  for (const roleId of Object.keys(ROLE_DEFS)) {
    const file = path.join(ROOT, 'public', 'assets', 'roles', `${roleId}.png`);
    assert(fs.existsSync(file), `Missing role portrait asset: ${file}`);
  }

  const requiredScenes = [
    'attack_strike', 'doctor_heal', 'doctor_tea',
    'police_arrest', 'police_quiet', 'survivor_shield', 'thief_fail'
  ];
  for (const sc of requiredScenes) {
    const file = path.join(ROOT, 'public', 'assets', 'scenes', `${sc}.png`);
    assert(fs.existsSync(file), `Missing scene asset: ${file}`);
  }

  const lynchSfx = path.join(ROOT, 'public', 'assets', 'sfx', 'lynch-crowd.mp3');
  assert(fs.existsSync(lynchSfx), 'Missing lynch-crowd.mp3');

  // Verify public/app.js guards against reconnect re-triggering cinematics & clears timers cleanly
  const appJs = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
  assert(appJs.includes('if (phaseChanged && prevPhase) triggerPhaseCinematic'), 'triggerPhaseCinematic must require prevPhase');
  assert(appJs.includes('CARD_SWAP_MS = 320'), 'CARD_SWAP_MS constant must exist');
  assert(appJs.includes("sfx.setMusicMode('none')"), 'Music must pause during event stage');

  // Verify index.html references existing versioned JS/CSS files
  const indexHtml = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  for (const asset of ['app.js', 'ui.js', 'fx.js', 'sfx.js', 'icons.js', 'fonts.css', 'gothic.css']) {
    assert(indexHtml.includes(asset), `index.html missing ${asset}`);
    assert(fs.existsSync(path.join(ROOT, 'public', asset)), `public/${asset} missing`);
  }

  // Verify demo.html exists and includes the key cards
  const demoHtml = fs.readFileSync(path.join(ROOT, 'public', 'demo.html'), 'utf8');
  assert(demoHtml.includes('spy_announce'), 'demo.html missing spy_announce');
  assert(demoHtml.includes('survivor_shield'), 'demo.html missing survivor_shield');
  assert(demoHtml.includes('bomb_explosion'), 'demo.html missing bomb_explosion');

  console.log('  [PASS] All role portraits, scene illustrations, audio samples & client transition guards verified');
}

console.log('Running Transitions & Sync Test Suite...');
testCutsceneSyncAcrossCardBonusValues();
testAppAndServerStaticConsistency();
console.log('TRANSITIONS & SYNC TEST SUITE PASSED');
