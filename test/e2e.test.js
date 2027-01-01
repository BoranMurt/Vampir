'use strict';

const assert = require('assert');
const { createVampirServer } = require('../server');
const { VampirRoom } = require('../lib/gameEngine');

function electMayor(room, targetId = null) {
  assert.strictEqual(room.phase, 'mayor', 'Game must start in mayor election phase');
  const alive = room.getAlivePlayers();
  const pick = targetId || alive[0].id;
  for (const p of alive) {
    if (room.phase !== 'mayor') break;
    if (!room.votes.has(p.id)) room.submitVote(p.id, pick);
  }
  assert.strictEqual(room.phase, 'night', 'Mayor election must transition to night Round 1');
  assert(room.mayorId, 'A mayor must be elected');
}

function testPoliceReports() {
  // Both officers must receive the same report as for a player who stayed home,
  // including private notes. The killer's attack must still resolve.
  function play(targetRole, attack) {
    const room = new VampirRoom('QUIET', () => {});
    const roles = ['polis', 'kotu_polis', 'serikatil', 'survivor', 'avci', 'doktor'];
    for (const name of roles) room.addPlayer({ name });
    room.updateSettings(room.hostId, {
      fixedRoles: Object.fromEntries(Object.keys(room.settings.fixedRoles).map(id => [id, Number(roles.includes(id))])),
      randomCounts: { good: 0, bad: 0, neutral: 0 }
    });
    room.startGame(room.hostId);
    electMayor(room);
    const p = Object.fromEntries(room.getPlayerList().map(player => [player.role, player]));
    const target = p[targetRole];
    target.name = 'Mine';
    room.submitNightAction(p.polis.id, { type: 'target', targetId: target.id });
    room.submitNightAction(p.kotu_polis.id, { type: 'ability', targetId: target.id });
    room.submitNightAction(p.serikatil.id, attack ? { type: 'target', targetId: p.avci.id } : { type: 'skip' });
    for (const player of [p.survivor, p.avci, p.doktor]) {
      room.submitNightAction(player.id, { type: 'skip' });
    }
    room._clearTimer();
    assert.strictEqual(p.avci.alive, !attack, 'Police must not cancel the serial killer attack');
    return [p.polis, p.kotu_polis].map(officer => {
      const state = room.getStateFor(officer.id);
      const { lastPersonalEvent, lastPrivateResult, privateNotes, lastBlockedTargetId } = state.me;
      assert.strictEqual(lastBlockedTargetId, target.id, 'Keep the consecutive-night restriction');
      assert.strictEqual(lastPersonalEvent.kind, 'police_quiet');
      assert.strictEqual(lastPersonalEvent.title, 'EVDEN ÇIKMADI');
      return { lastPersonalEvent, lastPrivateResult, privateNotes };
    });
  }
  const quiet = play('survivor', false);
  assert.deepStrictEqual(play('serikatil', true), quiet);
  assert.deepStrictEqual(play('serikatil', false), quiet);
}

async function testUnitEngine() {
  testPoliceReports();
  const fullRoom = new VampirRoom('NAMES', () => {});
  fullRoom.addPlayer({ name: 'MİNE' });
  for (let i = 1; i < 16; i++) fullRoom.addBot();
  const names = fullRoom.getPlayerList().map(p => p.name.toLocaleLowerCase('tr'));
  assert.strictEqual(new Set(names).size, 16);
  assert.ok(names.every(name => /^\p{L}+$/u.test(name) && !name.startsWith('bot')));
  assert.throws(() => fullRoom.addBot(), /16/);

  // 1. Test Deli disguise + Avci + Doktor + Polis + Gozcu + Bombaci + Survivor + Hirsiz
  let broadcasts = 0;
  const room = new VampirRoom('TEST1', () => { broadcasts++; });

  const p1 = room.addPlayer({ name: 'Alice' }); // host
  const p2 = room.addPlayer({ name: 'Bob' });
  const p3 = room.addPlayer({ name: 'Cem' });
  const p4 = room.addPlayer({ name: 'Derya' });
  const p5 = room.addPlayer({ name: 'Efe' });
  const p6 = room.addPlayer({ name: 'Furkan' });

  // Configure exact 6 roles: 1 vampir, 1 doktor, 1 polis, 1 gozcu, 1 deli, 1 survivor
  room.updateSettings(p1.id, {
    nightDuration: 30,
    dayDuration: 60,
    survivorShields: 2,
    fixedRoles: {
      vampir: 1,
      doktor: 1,
      polis: 1,
      gozcu: 1,
      deli: 1,
      survivor: 1,
      avci: 0,
      buyucu: 0,
      ispiyoncu: 0,
      serikatil: 0,
      hirsiz: 0,
      bombaci: 0
    },
    randomCounts: { good: 0, bad: 0, neutral: 0 }
  });

  // Test Ready toggle in lobby
  assert.strictEqual(p2.ready, false);
  room.toggleReady(p2.id);
  assert.strictEqual(p2.ready, true);

  room.startGame(p1.id);
  electMayor(room, p1.id);
  assert.strictEqual(room.mayorId, p1.id);
  assert.strictEqual(room.phase, 'night');
  assert.strictEqual(room.round, 1);

  const byRole = (r) => room.getPlayerList().find((p) => p.role === r);
  const vamp = byRole('vampir');
  const doc = byRole('doktor');
  const polis = byRole('polis');
  const gozcu = byRole('gozcu');
  const deli = byRole('deli');
  const surv = byRole('survivor');

  assert(vamp && doc && polis && gozcu && deli && surv, 'All 6 roles must be assigned');
  assert.strictEqual(deli.isDeli, true);
  assert.notStrictEqual(deli.displayRole, 'deli', 'Deli must see a disguised good role');

  // Verify Deli state hides true role during game
  const deliState = room.getStateFor(deli.id);
  assert.strictEqual(deliState.me.roleId, deli.displayRole);
  assert.strictEqual(deliState.me.wasDeli, false);

  // Verify Vampire secret night chat: Vampir can whisper at night, Innocents cannot see it
  room.addChatMessage(vamp.id, 'Gizli vampir mesaji');
  assert.throws(() => room.addChatMessage(doc.id, 'Gece konusma'));
  assert.strictEqual(room.getStateFor(vamp.id).chat.length, 1);
  assert.strictEqual(room.getStateFor(vamp.id).chat[0].vampOnly, true);
  assert.strictEqual(room.getStateFor(doc.id).chat.length, 0);

  // Night 1: Vampir attacks Gozcu, Doktor saves Gozcu, Polis blocks Deli, Survivor uses shield, Gozcu watches Gozcu->Vamp
  room.submitNightAction(vamp.id, { type: 'target', targetId: gozcu.id });
  room.submitNightAction(doc.id, { type: 'target', targetId: gozcu.id });
  room.submitNightAction(polis.id, { type: 'target', targetId: deli.id });
  room.submitNightAction(gozcu.id, { type: 'target', targetId: vamp.id });
  room.submitNightAction(surv.id, { type: 'shield' });
  room.submitNightAction(deli.id, { type: 'skip' });

  // All submitted -> automatically resolves to day!
  assert.strictEqual(room.phase, 'day', 'Should transition to day after all night actions');
  assert.strictEqual(gozcu.alive, true, 'Doctor must save Gozcu from Vampire');
  assert.strictEqual(surv.shieldsLeft, 1, 'Survivor shield count must persist and decrement to 1');
  assert.strictEqual(room.lastMorningSummary.deaths.length, 0);
  assert.strictEqual(room.lastMorningSummary.savedIds, undefined, 'savedIds must NOT be exposed publicly');
  assert.strictEqual(room.lastMorningSummary.savedCount, undefined, 'savedCount must NOT be exposed publicly');
  assert.strictEqual(gozcu.lastPersonalEvent?.kind, 'saved_doctor', 'Saved player must receive saved_doctor personal event');
  assert.strictEqual(doc.lastPersonalEvent?.kind, 'doctor_heal', 'Doctor must receive doctor_heal personal event');
  if (deli.displayRole === 'buyucu') {
    assert.strictEqual(Boolean(deli.lastPersonalEvent), false, 'Stay-home disguised Deli (Büyücü) is NOT blocked by Police');
  } else {
    assert.strictEqual(deli.lastPersonalEvent?.kind, 'blocked_police', 'Blocked player must receive blocked_police personal event');
  }

  // Day 1: Everyone votes out Vampir -> Good (+ Survivor) wins!
  for (const p of room.getAlivePlayers()) {
    if (p.id === vamp.id) {
      room.submitVote(p.id, doc.id);
    } else {
      room.submitVote(p.id, vamp.id);
    }
  }

  assert.strictEqual(room.phase, 'ended', 'Eliminating sole vampire must end the game');
  assert.strictEqual(room.winner.team, 'good');
  assert(room.winner.winners.includes(surv.id), 'Surviving Survivor wins with winning faction');

  // End game reveals Deli!
  const endState = room.getStateFor(deli.id);
  assert.strictEqual(endState.me.wasDeli, true);
  assert.strictEqual(endState.me.actualRoleId, 'deli');

  room._clearTimer();
  assert(broadcasts > 0);

  // 2. Test Bomber plant & detonate + Thief role steal stripping Deli
  const room2 = new VampirRoom('TEST2', () => {});
  const a1 = room2.addPlayer({ name: 'P1' });
  const a2 = room2.addPlayer({ name: 'P2' });
  const a3 = room2.addPlayer({ name: 'P3' });
  const a4 = room2.addPlayer({ name: 'P4' });
  room2.updateSettings(a1.id, {
    fixedRoles: { bombaci: 1, hirsiz: 1, deli: 1, avci: 1, vampir: 0, doktor: 0, polis: 0, gozcu: 0, buyucu: 0, ispiyoncu: 0, serikatil: 0, survivor: 0 },
    randomCounts: { good: 0, bad: 0, neutral: 0 }
  });
  room2.startGame(a1.id);
  electMayor(room2);
  const byR2 = (r) => room2.getPlayerList().find((p) => p.role === r);
  const bombaci = byR2('bombaci');
  const hirsiz = byR2('hirsiz');
  const deli2 = byR2('deli');
  const avci2 = byR2('avci');

  // Night 1: Bombaci plants on Avci, Hirsiz steals from Deli -> becomes Deli's disguised role (NOT 'deli')
  room2.submitNightAction(bombaci.id, { type: 'bomb', targetId: avci2.id });
  room2.submitNightAction(hirsiz.id, { type: 'target', targetId: deli2.id });
  room2.submitNightAction(deli2.id, { type: 'skip' });
  room2.submitNightAction(avci2.id, { type: 'target', targetId: bombaci.id });

  assert.strictEqual(deli2.alive, false, 'Thief target dies when unshielded');
  assert.strictEqual(deli2.lastPersonalEvent?.kind, 'died_murder', 'Murdered player must receive died_murder personal event');
  assert.strictEqual(hirsiz.isDeli, false, 'Thief must NOT become Deli');
  assert.strictEqual(hirsiz.role, deli2.displayRole, 'Thief steals disguised non-Deli role');
  assert.strictEqual(hirsiz.lastPersonalEvent?.kind, 'role_stolen', 'Thief receives role_stolen personal event');
  assert.strictEqual(room2.phase, 'day');

  // Day 1: Everyone skips -> Night 2 -> Bombaci detonates Avci!
  for (const p of room2.getAlivePlayers()) room2.submitVote(p.id, 'skip');
  assert.strictEqual(room2.phase, 'night');
  room2.submitNightAction(bombaci.id, { type: 'detonate' });
  room2.submitNightAction(hirsiz.id, { type: 'skip' });
  room2.submitNightAction(avci2.id, { type: 'skip' });
  assert.strictEqual(avci2.alive, false, 'Bomber detonation must eliminate bombed target');
  assert.strictEqual(avci2.lastPersonalEvent?.kind, 'died_bomb', 'Bombed player must receive died_bomb personal event');
  room2._clearTimer();

  // 3. Test 4-phase simultaneous mechanics:
  //    - 2 Police mutually blocking each other BOTH get blocked fairly (no array-order bias)
  //    - Police CANNOT block Seri Katil
  //    - Kötü Polis + Vampir act independently (kill + ability, both see each other, both whisper at night)
  //    - Avcı investigating Kötü Polis gets POZİTİF!
  const room3 = new VampirRoom('TEST3', () => {});
  const b1 = room3.addPlayer({ name: 'PolA' });
  const b2 = room3.addPlayer({ name: 'PolB' });
  const b3 = room3.addPlayer({ name: 'SK' });
  const b4 = room3.addPlayer({ name: 'KPol' });
  const b5 = room3.addPlayer({ name: 'Avci' });
  const b6 = room3.addPlayer({ name: 'Vamp' });

  const zeroFixed = {};
  for (const k of Object.keys(room3.settings.fixedRoles)) zeroFixed[k] = 0;
  room3.updateSettings(b1.id, {
    fixedRoles: { ...zeroFixed, polis: 2, serikatil: 1, kotu_polis: 1, avci: 1, vampir: 1 },
    randomCounts: { good: 0, bad: 0, neutral: 0 }
  });
  room3.startGame(b1.id);
  electMayor(room3);

  const all3 = room3.getPlayerList();
  const pols = all3.filter((p) => p.role === 'polis');
  const sk = all3.find((p) => p.role === 'serikatil');
  const kpol = all3.find((p) => p.role === 'kotu_polis');
  const avci3 = all3.find((p) => p.role === 'avci');
  const vamp3 = all3.find((p) => p.role === 'vampir');

  // Verify Kötü Polis & Vampir see each other and can both whisper in night chat
  const kpolState = room3.getStateFor(kpol.id);
  assert.strictEqual(kpolState.players.find((p) => p.id === vamp3.id).revealedRole, 'vampir');
  room3.addChatMessage(kpol.id, 'Ben SK yi deneyeyim sen PolA ya vur');
  assert.strictEqual(room3.getStateFor(vamp3.id).chat.length, 1);
  assert.strictEqual(room3.getStateFor(avci3.id).chat.length, 0);

  // Night 1:
  // - Pol1 & Pol2 mutually target each other -> BOTH blocked!
  // - Kötü Polis uses ability to try blocking Seri Katil -> Seri Katil MUST NOT be blocked!
  // - Seri Katil kills Pol1
  // - Vampir kills Pol2 (independent kills!)
  // - Avcı investigates Kötü Polis -> must get POZİTİF!
  room3.submitNightAction(pols[0].id, { type: 'target', targetId: pols[1].id });
  room3.submitNightAction(pols[1].id, { type: 'target', targetId: pols[0].id });
  room3.submitNightAction(kpol.id, { type: 'ability', targetId: sk.id });
  room3.submitNightAction(sk.id, { type: 'target', targetId: pols[0].id });
  room3.submitNightAction(vamp3.id, { type: 'kill', targetId: pols[1].id });
  room3.submitNightAction(avci3.id, { type: 'target', targetId: kpol.id });

  assert.strictEqual(pols[0].alive, false, 'Seri Katil must NOT be blocked by Kötü Polis and must kill Pol1');
  assert.strictEqual(pols[1].alive, false, 'Vampir independently kills Pol2');
  assert(avci3.lastPrivateResult.includes('POZİTİF'), 'Avcı investigating Kötü Polis must get POZİTİF');
  assert.strictEqual(avci3.lastPersonalEvent?.kind, 'intel_positive');

  // Verify mutual Police hold on a fresh room where Pol1 & Pol2 live:
  // Exactly ONE holds the other (police_arrest) and the other is held (blocked_police).
  const room4 = new VampirRoom('TEST4', () => {});
  const c1 = room4.addPlayer({ name: 'M1' });
  const c2 = room4.addPlayer({ name: 'M2' });
  const c3 = room4.addPlayer({ name: 'M3' });
  const c4 = room4.addPlayer({ name: 'M4' });
  room4.updateSettings(c1.id, {
    fixedRoles: { ...zeroFixed, polis: 2, kotu_buyucu: 1, doktor: 1 },
    randomCounts: { good: 0, bad: 0, neutral: 0 }
  });
  room4.startGame(c1.id);
  electMayor(room4);
  const all4 = room4.getPlayerList();
  const mp = all4.filter((p) => p.role === 'polis');
  const kbuy = all4.find((p) => p.role === 'kotu_buyucu');
  const doc4 = all4.find((p) => p.role === 'doktor');
  room4.submitNightAction(mp[0].id, { type: 'target', targetId: mp[1].id });
  room4.submitNightAction(mp[1].id, { type: 'target', targetId: mp[0].id });
  room4.submitNightAction(kbuy.id, { type: 'ability', targetId: kbuy.id }); // self-protect
  assert.throws(() => room4.submitNightAction(doc4.id, { type: 'target', targetId: doc4.id }), /Kendini hedef/, 'Doktor must NOT self-protect');
  room4.submitNightAction(doc4.id, { type: 'target', targetId: kbuy.id });
  const mutualKinds = [mp[0].lastPersonalEvent?.kind, mp[1].lastPersonalEvent?.kind].sort();
  assert.deepStrictEqual(mutualKinds, ['blocked_police', 'police_arrest'], 'Mutual police hold must yield 1 arrest and 1 blocked');
  const holder4 = mp.find((p) => p.lastPersonalEvent?.kind === 'police_arrest');
  const held4 = mp.find((p) => p.lastPersonalEvent?.kind === 'blocked_police');
  assert.strictEqual(holder4.lastBlockedTargetId, held4.id, 'Holder police keeps consecutive-night cooldown');
  assert.strictEqual(held4.lastBlockedTargetId, null, 'Held police must NOT get consecutive-night cooldown');
  room3._clearTimer();
  room4._clearTimer();

  // 4. Verify strict Bad Pool count compliance (10 Good / 2 Bad / 4 Neutral -> strictly 2 Bad from pool, Vampir optional)
  const room5 = new VampirRoom('TEST5', () => {});
  const host5 = room5.addPlayer({ name: 'H1' });
  for (let i = 2; i <= 16; i++) room5.addPlayer({ name: `P${i}`, isBot: true });
  room5.updateSettings(host5.id, {
    fixedRoles: zeroFixed,
    randomCounts: { good: 10, bad: 2, neutral: 4 },
    randomPool: {
      good: ['deli', 'polis', 'gozcu', 'buyucu', 'avci', 'doktor', 'ispiyoncu'],
      bad: ['kotu_polis', 'kotu_gozcu', 'kotu_buyucu', 'kotu_ispiyoncu'], // no plain vampir!
      neutral: ['serikatil', 'survivor', 'hirsiz', 'bombaci']
    }
  });
  room5.startGame(host5.id);
  electMayor(room5);
  const { ROLE_DEFS } = require('../lib/gameEngine');
  const teamCounts = { good: 0, bad: 0, neutral: 0 };
  for (const p of room5.getPlayerList()) {
    teamCounts[ROLE_DEFS[p.role].team]++;
    assert.notStrictEqual(p.role, 'vampir', 'Plain vampir must not appear when excluded from Bad pool');
  }
  assert.strictEqual(teamCounts.good, 10, 'Must strictly match 10 Good');
  assert.strictEqual(teamCounts.bad, 2, 'Must strictly match 2 Bad');
  assert.strictEqual(teamCounts.neutral, 4, 'Must strictly match 4 Neutral');
  room5._clearTimer();

  // 5. Verify hard cap validation (total roles cannot exceed current player count) & secret voting (showVotesPublicly: false)
  const room6 = new VampirRoom('TEST6', () => {});
  const h6 = room6.addPlayer({ name: 'H6' });
  const q2 = room6.addPlayer({ name: 'Q2' });
  const q3 = room6.addPlayer({ name: 'Q3' });
  const q4 = room6.addPlayer({ name: 'Q4' });
  const q5 = room6.addPlayer({ name: 'Q5' }); // 5 players -> max 5 roles!
  room6.updateSettings(h6.id, {
    fixedRoles: zeroFixed,
    randomCounts: { good: 3, bad: 1, neutral: 1 },
    showVotesPublicly: false
  });
  // Attempt to exceed 5 players -> must clamp cleanly at 5!
  room6.updateSettings(h6.id, { randomCounts: { good: 4 } });
  assert.strictEqual(room6.getConfiguredRoleTotal(), 5, 'Role total must never exceed current player count');
  room6.startGame(h6.id);
  electMayor(room6);
  // Skip night to enter Day
  for (const p of room6.getAlivePlayers()) room6.submitNightAction(p.id, { type: 'skip' });
  assert.strictEqual(room6.phase, 'day');
  // Q2 votes for Q3 -> Q2 sees own vote, H6 sees null voteTarget + hasVotedDay: true!
  room6.submitVote(q2.id, q3.id);
  const stQ2 = room6.getStateFor(q2.id);
  const stH6 = room6.getStateFor(h6.id);
  assert.strictEqual(stQ2.players.find((p) => p.id === q2.id).voteTarget, q3.id);
  assert.strictEqual(stH6.players.find((p) => p.id === q2.id).voteTarget, null, 'Secret voting must hide others vote targets');
  assert.strictEqual(stH6.players.find((p) => p.id === q2.id).hasVotedDay, true, 'Secret voting must still show hasVotedDay');
  room6._clearTimer();

  // 6. Verify all 5 new TODO rules:
  //    (1) Doktor cannot self-protect
  //    (2) Büyücü cannot protect same target (including self) 2 nights in a row
  //    (3) Polis cannot block same target 2 nights in a row
  //    (4) İspiyoncu only has 1 spy use across the entire game
  //    (5) Seri Katil & Hırsız kills hide victim's role as "Bilinmiyor" even when revealRoleOnDeath is ON
  const room7 = new VampirRoom('TEST7', () => {});
  const r7p = [
    room7.addPlayer({ name: 'T1' }),
    room7.addPlayer({ name: 'T2' }),
    room7.addPlayer({ name: 'T3' }),
    room7.addPlayer({ name: 'T4' }),
    room7.addPlayer({ name: 'T5' }),
    room7.addPlayer({ name: 'T6' }),
    room7.addPlayer({ name: 'T7' })
  ];
  room7.updateSettings(r7p[0].id, {
    revealRoleOnDeath: true,
    fixedRoles: { ...zeroFixed, doktor: 1, buyucu: 1, polis: 1, ispiyoncu: 1, serikatil: 1, hirsiz: 1, gozcu: 1 },
    randomCounts: { good: 0, bad: 0, neutral: 0 }
  });
  room7.startGame(r7p[0].id);
  electMayor(room7);
  const byR7 = (r) => room7.getPlayerList().find((p) => p.role === r);
  const doc7 = byR7('doktor');
  const buy7 = byR7('buyucu');
  const pol7 = byR7('polis');
  const spy7 = byR7('ispiyoncu');
  const sk7 = byR7('serikatil');
  const thf7 = byR7('hirsiz');
  const goz7 = byR7('gozcu');

  // Night 1:
  // - Doktor self-target fails
  assert.throws(() => room7.submitNightAction(doc7.id, { type: 'target', targetId: doc7.id }));
  // - Büyücü self-protects, Polis blocks Doktor, İspiyoncu uses its 1-time ability on Büyücü,
  //   Seri Katil kills Gözcü (role must stay Bilinmiyor!), Hırsız skips Night 1
  room7.submitNightAction(doc7.id, { type: 'target', targetId: spy7.id });
  room7.submitNightAction(buy7.id, { type: 'target', targetId: buy7.id });
  room7.submitNightAction(pol7.id, { type: 'target', targetId: doc7.id });
  room7.submitNightAction(spy7.id, { type: 'target', targetId: buy7.id });
  room7.submitNightAction(sk7.id, { type: 'target', targetId: goz7.id });
  room7.submitNightAction(thf7.id, { type: 'skip' });
  room7.submitNightAction(goz7.id, { type: 'skip' });

  assert.strictEqual(room7.phase, 'day');
  assert.strictEqual(goz7.alive, false);
  assert.strictEqual(goz7.roleHiddenOnDeath, true, 'Seri Katil victim role must be hidden');
  const stDay7 = room7.getStateFor(buy7.id);
  const gozCard = stDay7.players.find((p) => p.id === goz7.id);
  assert.strictEqual(gozCard.revealedRole, null, 'Seri Katil victim revealedRole must be null during game');
  assert.strictEqual(gozCard.revealedRoleUnknown, true, 'Seri Katil victim must show Bilinmiyor');
  assert.strictEqual(room7.lastMorningSummary.deaths.find((d) => d.id === goz7.id).roleName, 'Bilinmiyor');
  assert.strictEqual(spy7.spyUsesLeft, 0, 'İspiyoncu must have 0 uses left after using once');

  // Skip Day 1 -> Night 2
  for (const p of room7.getAlivePlayers()) room7.submitVote(p.id, 'skip');
  assert.strictEqual(room7.phase, 'night');
  // Night 2 checks:
  // - Büyücü CANNOT protect self again consecutively
  assert.throws(() => room7.submitNightAction(buy7.id, { type: 'target', targetId: buy7.id }), /Üst üste/);
  // - Polis CANNOT block Doktor again consecutively
  assert.throws(() => room7.submitNightAction(pol7.id, { type: 'target', targetId: doc7.id }), /Üst üste/);
  // - İspiyoncu CANNOT use spy ability a 2nd time
  assert.throws(() => room7.submitNightAction(spy7.id, { type: 'target', targetId: pol7.id }), /zaten kullandın/);
  // - Hırsız steals Doktor -> Doktor dies with role "Bilinmiyor"
  room7.submitNightAction(buy7.id, { type: 'target', targetId: spy7.id }); // different target OK!
  room7.submitNightAction(pol7.id, { type: 'target', targetId: buy7.id }); // different target OK!
  room7.submitNightAction(spy7.id, { type: 'skip' });
  room7.submitNightAction(doc7.id, { type: 'target', targetId: pol7.id });
  room7.submitNightAction(sk7.id, { type: 'target', targetId: buy7.id });
  room7.submitNightAction(thf7.id, { type: 'target', targetId: doc7.id });

  assert.strictEqual(doc7.alive, false);
  assert.strictEqual(doc7.roleHiddenOnDeath, true, 'Hırsız victim role must be hidden');
  const stDay7r2 = room7.getStateFor(spy7.id);
  const docCard = stDay7r2.players.find((p) => p.id === doc7.id);
  assert.strictEqual(docCard.revealedRole, null);
  assert.strictEqual(docCard.revealedRoleUnknown, true, 'Hırsız victim must show Bilinmiyor');

  // Dead spectator (doc7) must see ALL players' true roles while game is still running!
  const deadDocView = room7.getStateFor(doc7.id);
  assert(
    deadDocView.players.every((p) => p.revealedRole !== null),
    'Dead spectator must see every player true role during active game'
  );
  assert.strictEqual(
    deadDocView.players.find((p) => p.id === sk7.id).revealedRole,
    'serikatil',
    'Dead spectator must see living Serial Killer true role'
  );
  assert.strictEqual(
    deadDocView.players.find((p) => p.id === doc7.id).revealedRole,
    doc7.role,
    'Dead spectator must see own true role'
  );
  room7._clearTimer();

  // 7. Verify synced reveal timers & all role-specific morning feedback events (Police left/quiet, Doctor heal/tea, Thief fail, Survivor shield/skip, Attack strike)
  const room8 = new VampirRoom('TEST8', () => {});
  const r8p = [];
  for (let i = 1; i <= 7; i++) r8p.push(room8.addPlayer({ name: `F${i}` }));
  room8.updateSettings(r8p[0].id, {
    nightDuration: 35,
    dayDuration: 90,
    fixedRoles: { ...zeroFixed, polis: 2, doktor: 1, hirsiz: 1, buyucu: 1, vampir: 1, survivor: 1 },
    randomCounts: { good: 0, bad: 0, neutral: 0 }
  });
  room8.startGame(r8p[0].id);
  electMayor(room8);
  // Night 1 timer must include revealDurationMs before 35s countdown starts!
  assert(room8.revealDurationMs > 0, 'Night 1 must reserve revealDurationMs');
  assert.strictEqual(room8.phaseEndsAt - room8.phaseActiveAt, 35000, 'Night timer must give full 35s after reveal');

  const all8 = room8.getPlayerList();
  const pol8 = all8.filter((p) => p.role === 'polis');
  const doc8 = all8.find((p) => p.role === 'doktor');
  const thf8 = all8.find((p) => p.role === 'hirsiz');
  const buy8 = all8.find((p) => p.role === 'buyucu');
  const vmp8 = all8.find((p) => p.role === 'vampir');
  const srv8 = all8.find((p) => p.role === 'survivor');

  // Night 1:
  // - PolA blocks Vampir (who tries to leave -> police_arrest!)
  // - PolB watches Survivor (who skips -> police_quiet!)
  // - Büyücü shields Doktor (wizard_cast!)
  // - Hırsız tries to steal Doktor (who is shielded -> thief_fail!)
  // - Doktor visits Survivor (unattacked -> doctor_tea!)
  room8.submitNightAction(pol8[0].id, { type: 'target', targetId: vmp8.id });
  room8.submitNightAction(pol8[1].id, { type: 'target', targetId: srv8.id });
  room8.submitNightAction(vmp8.id, { type: 'kill', targetId: doc8.id });
  room8.submitNightAction(buy8.id, { type: 'target', targetId: doc8.id });
  room8.submitNightAction(thf8.id, { type: 'target', targetId: doc8.id });
  room8.submitNightAction(doc8.id, { type: 'target', targetId: srv8.id });
  room8.submitNightAction(srv8.id, { type: 'skip' });

  assert.strictEqual(room8.phase, 'day');
  assert.strictEqual(room8.phaseEndsAt - room8.phaseActiveAt, 90000, 'Day timer must give full 90s after morning reveal');
  assert.strictEqual(pol8[0].lastPersonalEvent?.kind, 'police_arrest', 'PolA must see police_arrest when Vampir tried to leave');
  assert.strictEqual(pol8[1].lastPersonalEvent?.kind, 'police_quiet', 'PolB must see police_quiet when Survivor stayed home');
  assert.strictEqual(buy8.lastPersonalEvent?.kind, 'wizard_cast', 'Büyücü must see wizard_cast');
  assert.strictEqual(thf8.lastPersonalEvent?.kind, 'thief_fail', 'Hırsız must see thief_fail when target was shielded');
  assert.strictEqual(doc8.lastPersonalEvent?.kind, 'protected_shield', 'Shielded Doktor attacked by Hırsız sees protected_shield');
  assert.strictEqual(vmp8.lastPersonalEvent?.kind, 'blocked_police', 'Blocked Vampir sees blocked_police');
  assert.strictEqual(srv8.lastPersonalEvent, null, 'Stay-home Survivor who skipped is NOT blocked by Police');
  room8._clearTimer();

  // Test 9: Thief failure messages must be identical for shield protection vs doctor rescue
  const roomThiefShield = new VampirRoom('THFS1', () => {});
  const t1 = roomThiefShield.addPlayer({ name: 'T1' });
  roomThiefShield.addPlayer({ name: 'T2' });
  roomThiefShield.addPlayer({ name: 'T3' });
  roomThiefShield.addPlayer({ name: 'T4' });
  roomThiefShield.settings.fixedRoles = {
    ...Object.fromEntries(Object.keys(ROLE_DEFS).map((k) => [k, 0])),
    hirsiz: 1,
    buyucu: 1,
    vampir: 1,
    doktor: 1
  };
  roomThiefShield.settings.randomCounts = { good: 0, bad: 0, neutral: 0 };
  roomThiefShield.startGame(t1.id);
  roomThiefShield.phase = 'night';
  roomThiefShield.round = 1;
  const tsAll = roomThiefShield.getPlayerList();
  const tsThief = tsAll.find((p) => p.role === 'hirsiz');
  const tsWiz = tsAll.find((p) => p.role === 'buyucu');
  const tsVamp = tsAll.find((p) => p.role === 'vampir');
  const tsDoc = tsAll.find((p) => p.role === 'doktor');
  roomThiefShield.submitNightAction(tsWiz.id, { type: 'target', targetId: tsDoc.id });
  roomThiefShield.submitNightAction(tsThief.id, { type: 'target', targetId: tsDoc.id });
  roomThiefShield.submitNightAction(tsVamp.id, { type: 'skip' });
  roomThiefShield.submitNightAction(tsDoc.id, { type: 'skip' });
  assert.strictEqual(tsThief.lastPersonalEvent?.kind, 'thief_fail');
  assert.strictEqual(tsThief.lastPersonalEvent?.scene, 'thief_fail');
  assert.strictEqual(tsThief.lastPersonalEvent?.title, 'ROL ÇALINAMADI');
  assert.strictEqual(
    tsThief.lastPrivateResult,
    `Bu gece ${tsDoc.name}'nin rolünü çalamadın. Başka bir gece tekrar deneyebilirsin.`
  );
  assert.strictEqual(tsThief.lastPersonalEvent?.subtitle, tsThief.lastPrivateResult);
  assert.strictEqual(tsThief.role, 'hirsiz', 'Thief keeps role after failed steal on shielded target');
  roomThiefShield._clearTimer();

  const roomThiefDoc = new VampirRoom('THFD1', () => {});
  const td1 = roomThiefDoc.addPlayer({ name: 'D1' });
  roomThiefDoc.addPlayer({ name: 'D2' });
  roomThiefDoc.addPlayer({ name: 'D3' });
  roomThiefDoc.addPlayer({ name: 'D4' });
  roomThiefDoc.settings.fixedRoles = {
    ...Object.fromEntries(Object.keys(ROLE_DEFS).map((k) => [k, 0])),
    hirsiz: 1,
    buyucu: 1,
    vampir: 1,
    doktor: 1
  };
  roomThiefDoc.settings.randomCounts = { good: 0, bad: 0, neutral: 0 };
  roomThiefDoc.startGame(td1.id);
  roomThiefDoc.phase = 'night';
  roomThiefDoc.round = 1;
  const tdAll = roomThiefDoc.getPlayerList();
  const tdThief = tdAll.find((p) => p.role === 'hirsiz');
  const tdWiz = tdAll.find((p) => p.role === 'buyucu');
  const tdVamp = tdAll.find((p) => p.role === 'vampir');
  const tdDoc = tdAll.find((p) => p.role === 'doktor');
  roomThiefDoc.submitNightAction(tdWiz.id, { type: 'skip' });
  roomThiefDoc.submitNightAction(tdThief.id, { type: 'target', targetId: tdWiz.id });
  roomThiefDoc.submitNightAction(tdVamp.id, { type: 'skip' });
  roomThiefDoc.submitNightAction(tdDoc.id, { type: 'target', targetId: tdWiz.id });
  assert.strictEqual(tdThief.lastPersonalEvent?.kind, 'thief_fail');
  assert.strictEqual(tdThief.lastPersonalEvent?.scene, 'thief_fail');
  assert.strictEqual(tdThief.lastPersonalEvent?.title, 'ROL ÇALINAMADI');
  assert.strictEqual(
    tdThief.lastPrivateResult,
    `Bu gece ${tdWiz.name}'nin rolünü çalamadın. Başka bir gece tekrar deneyebilirsin.`
  );
  assert.strictEqual(tdThief.lastPersonalEvent?.subtitle, tdThief.lastPrivateResult);
  assert.strictEqual(tdThief.role, 'hirsiz', 'Thief keeps role after failed steal on doctor-saved target');
  roomThiefDoc._clearTimer();

  // Test 10: Büyücü and Kötü Büyücü (ability) must NOT appear as visitors to Gözcü / Kötü Gözcü;
  // Kötü Büyücü (kill) MUST still appear as a visitor.
  const roomWizVisit = new VampirRoom('WIZV1', () => {});
  const wv1 = roomWizVisit.addPlayer({ name: 'W1' });
  roomWizVisit.addPlayer({ name: 'W2' });
  roomWizVisit.addPlayer({ name: 'W3' });
  roomWizVisit.addPlayer({ name: 'W4' });
  roomWizVisit.addPlayer({ name: 'W5' });
  roomWizVisit.settings.fixedRoles = {
    ...Object.fromEntries(Object.keys(ROLE_DEFS).map((k) => [k, 0])),
    buyucu: 1,
    kotu_buyucu: 1,
    gozcu: 1,
    kotu_gozcu: 1,
    survivor: 1
  };
  roomWizVisit.settings.randomCounts = { good: 0, bad: 0, neutral: 0 };
  roomWizVisit.startGame(wv1.id);
  roomWizVisit.phase = 'night';
  roomWizVisit.round = 1;
  const wvAll = roomWizVisit.getPlayerList();
  const wvBuyucu = wvAll.find((p) => p.role === 'buyucu');
  const wvKotuBuyucu = wvAll.find((p) => p.role === 'kotu_buyucu');
  const wvGozcu = wvAll.find((p) => p.role === 'gozcu');
  const wvKotuGozcu = wvAll.find((p) => p.role === 'kotu_gozcu');
  const wvSurv = wvAll.find((p) => p.role === 'survivor');
  roomWizVisit.submitNightAction(wvBuyucu.id, { type: 'target', targetId: wvSurv.id });
  roomWizVisit.submitNightAction(wvKotuBuyucu.id, { type: 'ability', targetId: wvSurv.id });
  roomWizVisit.submitNightAction(wvGozcu.id, { type: 'target', targetId: wvSurv.id });
  roomWizVisit.submitNightAction(wvKotuGozcu.id, { type: 'ability', targetId: wvSurv.id });
  roomWizVisit.submitNightAction(wvSurv.id, { type: 'skip' });
  assert(
    !wvGozcu.lastPrivateResult.includes(wvBuyucu.name) &&
      !wvGozcu.lastPrivateResult.includes(wvKotuBuyucu.name),
    'Gözcü must not see Büyücü or Kötü Büyücü (ability) protecting a target'
  );
  assert(
    !wvKotuGozcu.lastPrivateResult.includes(wvBuyucu.name) &&
      !wvKotuGozcu.lastPrivateResult.includes(wvKotuBuyucu.name),
    'Kötü Gözcü must not see Büyücü or Kötü Büyücü (ability) protecting a target'
  );

  // Night 2: Kötü Büyücü kills Survivor -> Gözcü MUST see Kötü Büyücü
  roomWizVisit.phase = 'night';
  roomWizVisit.round = 2;
  roomWizVisit.nightActions.clear();
  roomWizVisit.submitNightAction(wvBuyucu.id, { type: 'skip' });
  roomWizVisit.submitNightAction(wvKotuBuyucu.id, { type: 'kill', targetId: wvSurv.id });
  roomWizVisit.submitNightAction(wvGozcu.id, { type: 'target', targetId: wvSurv.id });
  roomWizVisit.submitNightAction(wvKotuGozcu.id, { type: 'skip' });
  roomWizVisit.submitNightAction(wvSurv.id, { type: 'skip' });
  assert(
    wvGozcu.lastPrivateResult.includes(wvKotuBuyucu.name),
    'Gözcü MUST still see Kötü Büyücü when using kill'
  );
  roomWizVisit._clearTimer();

  console.log('Unit engine test PASSED');
}

async function testWebSocketE2E() {
  const { server } = createVampirServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;

  // Verify HTTP health and static files
  const pkg = require('../package.json');
  const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
  assert.strictEqual(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.strictEqual(healthJson.ok, true);
  assert.strictEqual(healthJson.version, pkg.version);
  assert.strictEqual(healthJson.version, '1.1.0');
  const indexRes = await fetch(`http://127.0.0.1:${port}/`);
  assert.strictEqual(indexRes.status, 200);
  const html = await indexRes.text();
  assert(html.includes('KIZIL GECE'));

  // Connect 2 real WebSocket clients + add 3 bots = 5 players
  const connectClient = () =>
    new Promise((resolve, reject) => {
      const sock = new WebSocket(`ws://127.0.0.1:${port}`);
      const queue = [];
      let waiter = null;

      sock.addEventListener('message', (ev) => {
        const msg = JSON.parse(ev.data);
        if (waiter) {
          const fn = waiter;
          waiter = null;
          fn(msg);
        } else {
          queue.push(msg);
        }
      });

      const nextMsg = (predicate) =>
        new Promise((res, rej) => {
          const timeout = setTimeout(() => rej(new Error('WS timeout')), 4000);
          const check = (msg) => {
            if (!predicate || predicate(msg)) {
              clearTimeout(timeout);
              res(msg);
            } else {
              waiter = check;
            }
          };
          while (queue.length > 0) {
            const m = queue.shift();
            if (!predicate || predicate(m)) {
              clearTimeout(timeout);
              res(m);
              return;
            }
          }
          waiter = check;
        });

      sock.addEventListener('open', () => resolve({ sock, nextMsg }));
      sock.addEventListener('error', reject);
    });

  const c1 = await connectClient();
  c1.sock.send(JSON.stringify({ type: 'create_room', name: 'Boran' }));
  const joined1 = await c1.nextMsg((m) => m.type === 'joined');
  const roomCode = joined1.roomCode;
  await c1.nextMsg((m) => m.type === 'state');

  const c2 = await connectClient();
  c2.sock.send(JSON.stringify({ type: 'join_room', roomCode, name: 'Kerem' }));
  await c2.nextMsg((m) => m.type === 'joined');
  await c2.nextMsg((m) => m.type === 'state');

  // Host adds 3 bots, recommends settings, starts game
  c1.sock.send(JSON.stringify({ type: 'add_bot' }));
  c1.sock.send(JSON.stringify({ type: 'add_bot' }));
  c1.sock.send(JSON.stringify({ type: 'add_bot' }));
  await c1.nextMsg((m) => m.type === 'state' && m.state.players.length === 5);

  c1.sock.send(JSON.stringify({ type: 'recommend_settings' }));
  await c1.nextMsg((m) => m.type === 'state' && m.state.configuredRoleTotal === 5);

  c1.sock.send(JSON.stringify({ type: 'start_game' }));
  const mayorStateMsg = await c1.nextMsg((m) => m.type === 'state' && m.state.phase === 'mayor');
  assert.strictEqual(mayorStateMsg.state.phase, 'mayor');
  assert(mayorStateMsg.state.me.roleId, 'Host must receive a role during mayor phase');

  // Both human players vote for host as mayor (bots already voted) -> transitions to night
  c1.sock.send(JSON.stringify({ type: 'day_vote', targetId: mayorStateMsg.state.me.id }));
  c2.sock.send(JSON.stringify({ type: 'day_vote', targetId: mayorStateMsg.state.me.id }));
  const nightStateMsg = await c1.nextMsg((m) => m.type === 'state' && m.state.phase === 'night');
  assert.strictEqual(nightStateMsg.state.phase, 'night');
  assert(nightStateMsg.state.mayorId, 'Mayor must be assigned');

  // Both human players skip night (bots already submitted) -> transitions to day or ended
  c1.sock.send(JSON.stringify({ type: 'night_action', action: { type: 'skip' } }));
  c2.sock.send(JSON.stringify({ type: 'night_action', action: { type: 'skip' } }));
  const afterNight = await c1.nextMsg(
    (m) => m.type === 'state' && (m.state.phase === 'day' || m.state.phase === 'ended')
  );
  assert(afterNight.state.phase === 'day' || afterNight.state.phase === 'ended');

  c1.sock.close();
  c2.sock.close();
  await new Promise((resolve) => server.close(resolve));
  console.log('WebSocket E2E test PASSED');
}

(async () => {
  await testUnitEngine();
  await testWebSocketE2E();
  console.log('ALL TESTS PASSED');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
