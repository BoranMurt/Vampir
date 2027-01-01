'use strict';

const assert = require('assert');
const { VampirRoom, ROLE_DEFS, isBadRole } = require('../lib/gameEngine');

const ALL_ZERO = () => Object.fromEntries(Object.keys(ROLE_DEFS).map((k) => [k, 0]));

function makeRoomWithRoles(code, roleList, extraSettings = {}) {
  const room = new VampirRoom(code, () => {});
  const players = roleList.map((r, i) => room.addPlayer({ name: `P${i + 1}_${r}` }));
  const fixedRoles = ALL_ZERO();
  for (const r of roleList) fixedRoles[r] = (fixedRoles[r] || 0) + 1;
  room.updateSettings(players[0].id, {
    fixedRoles,
    randomCounts: { good: 0, bad: 0, neutral: 0 },
    revealRoleOnDeath: true,
    showVotesPublicly: true,
    ...extraSettings
  });
  room.startGame(players[0].id);
  // Skip mayor election quickly into round 1 night
  room.phase = 'night';
  room.round = 1;
  room.mayorId = players[0].id;
  room.nightActions.clear();
  room.votes.clear();
  for (const p of room.getPlayerList()) {
    p.lastPrivateResult = null;
    p.lastPersonalEvent = null;
  }
  return { room, players };
}

function forceExactRoles(room, roleAssignments) {
  const list = room.getPlayerList();
  assert.strictEqual(list.length, roleAssignments.length, 'Role count must match player count');
  list.forEach((p, idx) => {
    const r = roleAssignments[idx];
    p.role = r;
    p.isDeli = r === 'deli';
    p.displayRole = p.isDeli ? 'avci' : r;
    p.shieldsLeft = r === 'survivor' ? room.settings.survivorShields : 0;
    p.spyUsesLeft = r === 'ispiyoncu' || r === 'kotu_ispiyoncu' ? 1 : 0;
    p.lastProtectedTargetId = null;
    p.lastBlockedTargetId = null;
    p.roleHiddenOnDeath = false;
    p.plantedBombs = new Set();
    p.alive = true;
    p.privateNotes = [];
    p.lastPrivateResult = null;
    p.lastPersonalEvent = null;
  });
}

function skipAllExcept(room, actedIds) {
  const acted = new Set(actedIds);
  for (const p of room.getAlivePlayers()) {
    if (!acted.has(p.id) && !room.nightActions.has(p.id)) {
      room.submitNightAction(p.id, { type: 'skip' });
    }
  }
}

function testMagicShieldVsMultipleKillers() {
  // 1) Büyü kalkanı (+1) + Vampir (-1) + Seri Katil (-1) = -1 -> victim DIES!
  {
    const { room, players } = makeRoomWithRoles('SHD1', ['buyucu', 'vampir', 'serikatil', 'gozcu', 'survivor']);
    forceExactRoles(room, ['buyucu', 'vampir', 'serikatil', 'gozcu', 'survivor']);
    const [buy, vamp, sk, target] = players;
    room.submitNightAction(buy.id, { type: 'target', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: target.id });
    room.submitNightAction(sk.id, { type: 'target', targetId: target.id });
    skipAllExcept(room, [buy.id, vamp.id, sk.id]);

    assert.strictEqual(target.alive, false, 'Shield (+1) vs 2 killers (-2) must kill target');
    assert.strictEqual(target.lastPersonalEvent?.kind, 'died_murder');
    assert.strictEqual(room.lastMorningSummary.deaths.length, 1);
    assert.strictEqual(room.lastMorningSummary.deaths[0].id, target.id);
    // Seri Katil also attacked target so role should be hidden ("Bilinmiyor")
    assert.strictEqual(target.roleHiddenOnDeath, true);
    assert.strictEqual(room.lastMorningSummary.deaths[0].roleName, 'Bilinmiyor');
    assert.strictEqual(buy.lastPersonalEvent?.kind, 'wizard_cast');
    assert.strictEqual(vamp.lastPersonalEvent?.kind, 'attack_strike');
    assert.strictEqual(sk.lastPersonalEvent?.kind, 'attack_strike');
    room._clearTimer();
  }

  // 2) Büyü kalkanı (+1) + 2 Vampir (-2) = -1 -> victim DIES with role revealed (not hidden kill)
  {
    const { room, players } = makeRoomWithRoles('SHD2', ['buyucu', 'vampir', 'vampir', 'gozcu', 'doktor']);
    forceExactRoles(room, ['buyucu', 'vampir', 'vampir', 'gozcu', 'doktor']);
    const [buy, v1, v2, target] = players;
    room.submitNightAction(buy.id, { type: 'target', targetId: target.id });
    room.submitNightAction(v1.id, { type: 'kill', targetId: target.id });
    room.submitNightAction(v2.id, { type: 'kill', targetId: target.id });
    skipAllExcept(room, [buy.id, v1.id, v2.id]);

    assert.strictEqual(target.alive, false, 'Shield (+1) vs 2 Vampires (-2) must kill target');
    assert.strictEqual(target.roleHiddenOnDeath, false, 'Double vampire kill must reveal role');
    assert.strictEqual(room.lastMorningSummary.deaths[0].roleName, 'Gözcü');
    room._clearTimer();
  }

  // 3) 2 Büyü kalkanı (+2) + 2 killers (-2) = 0 -> victim SURVIVES with protected_shield
  {
    const { room, players } = makeRoomWithRoles('SHD3', ['buyucu', 'kotu_buyucu', 'vampir', 'serikatil', 'gozcu']);
    forceExactRoles(room, ['buyucu', 'kotu_buyucu', 'vampir', 'serikatil', 'gozcu']);
    const [buy, kbuy, vamp, sk, target] = players;
    room.submitNightAction(buy.id, { type: 'target', targetId: target.id });
    room.submitNightAction(kbuy.id, { type: 'ability', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: target.id });
    room.submitNightAction(sk.id, { type: 'target', targetId: target.id });
    skipAllExcept(room, [buy.id, kbuy.id, vamp.id, sk.id]);

    assert.strictEqual(target.alive, true, '2 shields (+2) vs 2 killers (-2) must survive');
    assert.strictEqual(target.lastPersonalEvent?.kind, 'protected_shield');
    assert.strictEqual(room.lastMorningSummary.deaths.length, 0);
    room._clearTimer();
  }

  // 4) Büyü kalkanı (+1) + 2 killers (-2) + Doktor (heal) = 0 -> victim SURVIVES with saved_doctor
  {
    const { room, players } = makeRoomWithRoles('SHD4', ['buyucu', 'vampir', 'serikatil', 'doktor', 'gozcu']);
    forceExactRoles(room, ['buyucu', 'vampir', 'serikatil', 'doktor', 'gozcu']);
    const [buy, vamp, sk, doc, target] = players;
    room.submitNightAction(buy.id, { type: 'target', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: target.id });
    room.submitNightAction(sk.id, { type: 'target', targetId: target.id });
    room.submitNightAction(doc.id, { type: 'target', targetId: target.id });
    skipAllExcept(room, [buy.id, vamp.id, sk.id, doc.id]);

    assert.strictEqual(target.alive, true, 'Doctor must save target who broke shield from 2 killers');
    assert.strictEqual(target.lastPersonalEvent?.kind, 'saved_doctor');
    assert.strictEqual(doc.lastPersonalEvent?.kind, 'doctor_heal');
    room._clearTimer();
  }

  // 5) Büyü kalkanı (+1) + Survivor shield (+1) + 2 killers (-2) = 0 -> SURVIVES with survivor_shield
  {
    const { room, players } = makeRoomWithRoles('SHD5', ['buyucu', 'survivor', 'vampir', 'serikatil', 'gozcu']);
    forceExactRoles(room, ['buyucu', 'survivor', 'vampir', 'serikatil', 'gozcu']);
    const [buy, surv, vamp, sk] = players;
    room.submitNightAction(buy.id, { type: 'target', targetId: surv.id });
    room.submitNightAction(surv.id, { type: 'shield' });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: surv.id });
    room.submitNightAction(sk.id, { type: 'target', targetId: surv.id });
    skipAllExcept(room, [buy.id, surv.id, vamp.id, sk.id]);

    assert.strictEqual(surv.alive, true, 'Stacked Survivor + Wizard shield must absorb 2 killers');
    assert.strictEqual(surv.lastPersonalEvent?.kind, 'protected_shield');
    assert.strictEqual(surv.lastPersonalEvent?.scene, 'survivor_shield');
    room._clearTimer();
  }

  // 6) Büyü kalkanı (+1) + 1 killer (-1) + Doktor (visits) -> Doktor sees doctor_tea, victim sees protected_shield
  {
    const { room, players } = makeRoomWithRoles('SHD6', ['buyucu', 'vampir', 'doktor', 'gozcu']);
    forceExactRoles(room, ['buyucu', 'vampir', 'doktor', 'gozcu']);
    const [buy, vamp, doc, target] = players;
    room.submitNightAction(buy.id, { type: 'target', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: target.id });
    room.submitNightAction(doc.id, { type: 'target', targetId: target.id });
    skipAllExcept(room, [buy.id, vamp.id, doc.id]);

    assert.strictEqual(target.alive, true);
    assert.strictEqual(target.lastPersonalEvent?.kind, 'protected_shield');
    assert.strictEqual(doc.lastPersonalEvent?.kind, 'doctor_tea');
    room._clearTimer();
  }

  // 7) Büyü kalkanı + Bombacı detonation + Doktor -> STILL DIES (bomb ignores shields and doctor)
  {
    const { room, players } = makeRoomWithRoles('SHD7', ['buyucu', 'bombaci', 'doktor', 'gozcu', 'vampir']);
    forceExactRoles(room, ['buyucu', 'bombaci', 'doktor', 'gozcu', 'vampir']);
    const [buy, bomb, doc, target] = players;
    bomb.plantedBombs.add(target.id);
    room.submitNightAction(buy.id, { type: 'target', targetId: target.id });
    room.submitNightAction(bomb.id, { type: 'detonate' });
    room.submitNightAction(doc.id, { type: 'target', targetId: target.id });
    skipAllExcept(room, [buy.id, bomb.id, doc.id]);

    assert.strictEqual(target.alive, false, 'Bomb must pierce both magic shield and doctor');
    assert.strictEqual(target.lastPersonalEvent?.kind, 'died_bomb');
    assert.strictEqual(room.lastMorningSummary.explosionOccurred, true);
    room._clearTimer();
  }

  console.log('  [PASS] Magic shield vs multiple killers / doctor / bomb');
}

function testThiefShieldOrderSensitivity() {
  // Checks whether player join order affects outcome when:
  // Büyücü shields Target, AND BOTH Hırsız and Vampir attack Target on the same night.
  function runOrder(roles) {
    const { room, players } = makeRoomWithRoles('ORD1', roles);
    forceExactRoles(room, roles);
    const byR = (r) => players.find((p) => p.role === r);
    const buy = byR('buyucu');
    const thf = byR('hirsiz');
    const vamp = byR('vampir');
    const target = byR('gozcu');

    room.submitNightAction(buy.id, { type: 'target', targetId: target.id });
    room.submitNightAction(thf.id, { type: 'target', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: target.id });
    skipAllExcept(room, [buy.id, thf.id, vamp.id]);
    const res = {
      targetAlive: target.alive,
      thiefRoleAfter: thf.role,
      thiefEvent: thf.lastPersonalEvent?.kind
    };
    room._clearTimer();
    return res;
  }

  const thiefBeforeVamp = runOrder(['buyucu', 'hirsiz', 'vampir', 'gozcu', 'survivor']);
  const vampBeforeThief = runOrder(['buyucu', 'vampir', 'hirsiz', 'gozcu', 'survivor']);

  console.log('  [CHECK] Thief+Vamp vs Shield (Thief first):', JSON.stringify(thiefBeforeVamp));
  console.log('  [CHECK] Thief+Vamp vs Shield (Vamp first): ', JSON.stringify(vampBeforeThief));

  if (JSON.stringify(thiefBeforeVamp) !== JSON.stringify(vampBeforeThief)) {
    throw new Error('Join-order dependency detected: Thief+Vampir vs Magic Shield must be order-independent');
  }
  assert.strictEqual(thiefBeforeVamp.targetAlive, false, 'Shield broken by Vampir must let Thief kill target');
  assert.strictEqual(thiefBeforeVamp.thiefRoleAfter, 'gozcu', 'Thief must steal role when shield is broken');
  assert.strictEqual(thiefBeforeVamp.thiefEvent, 'role_stolen');
  console.log('  [PASS] Thief+Vamp vs Shield is order-independent');
  return { orderBiasFound: false, thiefBeforeVamp, vampBeforeThief };
}

function testBotOnlyNoSynchronousCascade() {
  let transitions = 0;
  const room = new VampirRoom('BOTFIX', () => { transitions += 1; });
  const h = room.addPlayer({ name: 'Boran' });
  for (let i = 0; i < 12; i++) room.addBot();
  room.startGame(h.id);
  room.submitVote(h.id, h.id);
  assert.strictEqual(room.phase, 'night');

  // Human player dies during night -> only bots remain alive
  transitions = 0;
  h.alive = false;
  room._checkAllNightActionsSubmitted();

  assert.strictEqual(transitions, 0, 'Bot-only night must NOT synchronously cascade through multiple rounds');
  assert.strictEqual(room.phase, 'night', 'Phase must wait for timer instead of jumping straight to ended');
  assert(room.phaseTimer !== null, 'A scheduled timer must be active to advance the bot-only round');
  room._clearTimer();
  console.log('  [PASS] Bot-only round waits cleanly on timer (zero synchronous cascade / stack risk)');
}

function testPoliceAndSpyEdgeCases() {
  // 1) 3-way mutual police cycle: A->B, B->C, C->A -> cycle broken fairly (1 arrest, 1 blocked, 1 quiet)
  {
    const { room, players } = makeRoomWithRoles('POL3', ['polis', 'polis', 'polis', 'vampir', 'doktor']);
    forceExactRoles(room, ['polis', 'polis', 'polis', 'vampir', 'doktor']);
    const [pA, pB, pC] = players;
    room.submitNightAction(pA.id, { type: 'target', targetId: pB.id });
    room.submitNightAction(pB.id, { type: 'target', targetId: pC.id });
    room.submitNightAction(pC.id, { type: 'target', targetId: pA.id });
    skipAllExcept(room, [pA.id, pB.id, pC.id]);
    const kinds = [pA, pB, pC].map((p) => p.lastPersonalEvent?.kind).sort();
    assert.deepStrictEqual(kinds, ['blocked_police', 'police_arrest', 'police_quiet']);
    const blockedOfficer = [pA, pB, pC].find((p) => p.lastPersonalEvent?.kind === 'blocked_police');
    assert.strictEqual(blockedOfficer.privateNotes.length, 1, 'Blocked officer must have only the blocked note');
    assert(blockedOfficer.privateNotes[0].text.includes('engellendin'));
    assert.strictEqual(blockedOfficer.lastBlockedTargetId, null, 'Blocked officer must not gain target cooldown');
    room._clearTimer();
  }

  // 2) Polis blocks Doktor while Vampir attacks -> victim dies
  {
    const { room, players } = makeRoomWithRoles('POLD', ['polis', 'doktor', 'vampir', 'gozcu']);
    forceExactRoles(room, ['polis', 'doktor', 'vampir', 'gozcu']);
    const [pol, doc, vamp, target] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: doc.id });
    room.submitNightAction(doc.id, { type: 'target', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: target.id });
    skipAllExcept(room, [pol.id, doc.id, vamp.id]);
    assert.strictEqual(target.alive, false, 'Blocked doctor cannot save victim');
    assert.strictEqual(doc.lastPersonalEvent?.kind, 'blocked_police');
    room._clearTimer();
  }

  // 3) Polis blocks İspiyoncu -> spyUsesLeft MUST remain 1 & NO spy announcement
  {
    const { room, players } = makeRoomWithRoles('POLS', ['polis', 'ispiyoncu', 'vampir', 'gozcu']);
    forceExactRoles(room, ['polis', 'ispiyoncu', 'vampir', 'gozcu']);
    const [pol, spy, , target] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: spy.id });
    room.submitNightAction(spy.id, { type: 'target', targetId: target.id });
    skipAllExcept(room, [pol.id, spy.id]);
    assert.strictEqual(spy.spyUsesLeft, 1, 'Blocked spy must NOT consume its 1-time use');
    assert.strictEqual(room.lastMorningSummary.spyAnnouncements.length, 0);
    room._clearTimer();
  }

  // 4) İspiyoncu acts AND dies same night -> NO morning spy announcement
  {
    const { room, players } = makeRoomWithRoles('SPYD', ['ispiyoncu', 'vampir', 'gozcu', 'doktor']);
    forceExactRoles(room, ['ispiyoncu', 'vampir', 'gozcu', 'doktor']);
    const [spy, vamp, target] = players;
    room.submitNightAction(spy.id, { type: 'target', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: spy.id });
    skipAllExcept(room, [spy.id, vamp.id]);
    assert.strictEqual(spy.alive, false);
    assert.strictEqual(room.lastMorningSummary.spyAnnouncements.length, 0, 'Dead spy must not be announced');
    room._clearTimer();
  }

  // 5) Kötü İspiyoncu uses ability once -> gets spy announcement without revealing evil alignment
  {
    const { room, players } = makeRoomWithRoles('KSPY', ['kotu_ispiyoncu', 'gozcu', 'doktor', 'avci']);
    forceExactRoles(room, ['kotu_ispiyoncu', 'gozcu', 'doktor', 'avci']);
    const [kspy, target] = players;
    room.submitNightAction(kspy.id, { type: 'ability', targetId: target.id });
    skipAllExcept(room, [kspy.id]);
    assert.strictEqual(kspy.spyUsesLeft, 0);
    const ann = room.lastMorningSummary.spyAnnouncements;
    assert.strictEqual(ann.length, 1);
    assert.deepStrictEqual(Object.keys(ann[0]).sort(), ['id', 'name'], 'Spy announcement must ONLY contain id and name');
    assert.strictEqual(ann[0].id, kspy.id);
    room._clearTimer();
  }

  // 6) Bomber detonates AND gets killed same night -> bombs STILL detonate!
  {
    const { room, players } = makeRoomWithRoles('BMBD', ['bombaci', 'vampir', 'gozcu', 'doktor']);
    forceExactRoles(room, ['bombaci', 'vampir', 'gozcu', 'doktor']);
    const [bomb, vamp, victim] = players;
    bomb.plantedBombs.add(victim.id);
    room.submitNightAction(bomb.id, { type: 'detonate' });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: bomb.id });
    skipAllExcept(room, [bomb.id, vamp.id]);
    assert.strictEqual(bomb.alive, false);
    assert.strictEqual(victim.alive, false, 'Bombs must still detonate if bomber dies same night');
    assert.strictEqual(room.lastMorningSummary.explosionOccurred, true);
    assert.strictEqual(victim.lastPersonalEvent?.kind, 'died_bomb');
    room._clearTimer();
  }

  // 7) singleBadKill with blocked bad member: blocked member's vote must NOT count toward majority
  {
    const { room, players } = makeRoomWithRoles(
      'SBKB',
      ['vampir', 'kotu_polis', 'polis', 'gozcu', 'doktor'],
      { singleBadKill: true }
    );
    forceExactRoles(room, ['vampir', 'kotu_polis', 'polis', 'gozcu', 'doktor']);
    const [vamp, kpol, pol, goz, doc] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: kpol.id });
    room.submitNightAction(kpol.id, { type: 'kill', targetId: goz.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: doc.id });
    skipAllExcept(room, [pol.id, kpol.id, vamp.id]);
    assert.strictEqual(goz.alive, true, 'Blocked bad member vote must NOT kill target');
    assert.strictEqual(doc.alive, false, 'Unblocked vampire vote must prevail');
    room._clearTimer();
  }

  // 8) Deli disguised as İspiyoncu acts and survives -> ONLY Deli sees spyAnnouncements & publicLog entry
  {
    const { room, players } = makeRoomWithRoles('DLSP', ['deli', 'vampir', 'gozcu', 'doktor']);
    forceExactRoles(room, ['deli', 'vampir', 'gozcu', 'doktor']);
    const [deli, vamp, goz, doc] = players;
    deli.displayRole = 'ispiyoncu';
    deli.spyUsesLeft = 1;
    room.submitNightAction(deli.id, { type: 'target', targetId: goz.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: doc.id }); // doktor dies -> dead spectator too
    skipAllExcept(room, [deli.id, vamp.id]);

    assert.strictEqual(room.lastMorningSummary.spyAnnouncements.length, 0, 'Shared summary must not include Deli spy');

    const deliState = room.getStateFor(deli.id);
    assert.strictEqual(deliState.lastMorningSummary.spyAnnouncements.length, 1);
    assert.deepStrictEqual(Object.keys(deliState.lastMorningSummary.spyAnnouncements[0]).sort(), ['id', 'name']);
    assert.strictEqual(deliState.lastMorningSummary.spyAnnouncements[0].id, deli.id);
    assert(
      deliState.publicLog.some((e) => e.text.includes('İspiyonculuk yaptı')),
      'Deli must see its own spy entry in publicLog'
    );
    for (const e of deliState.publicLog) {
      assert.strictEqual('onlyForId' in e, false, 'publicLog entries must not expose onlyForId');
    }

    for (const other of [vamp, goz, doc]) {
      const st = room.getStateFor(other.id);
      assert.strictEqual(st.lastMorningSummary.spyAnnouncements.length, 0, 'Other players must not see Deli spy card');
      assert.strictEqual(
        st.publicLog.some((e) => e.text.includes('İspiyonculuk yaptı')),
        false,
        'Other players must not see Deli spy in publicLog'
      );
    }
    room._clearTimer();
  }

  // 9) Both real İspiyoncu and Deli İspiyoncu act & survive -> Deli sees both, others see only real İspiyoncu
  {
    const { room, players } = makeRoomWithRoles('DLRL', ['deli', 'ispiyoncu', 'vampir', 'doktor']);
    forceExactRoles(room, ['deli', 'ispiyoncu', 'vampir', 'doktor']);
    const [deli, realSpy, vamp, doc] = players;
    deli.displayRole = 'ispiyoncu';
    deli.spyUsesLeft = 1;
    room.submitNightAction(deli.id, { type: 'target', targetId: doc.id });
    room.submitNightAction(realSpy.id, { type: 'target', targetId: vamp.id });
    skipAllExcept(room, [deli.id, realSpy.id]);

    const deliAnn = room.getStateFor(deli.id).lastMorningSummary.spyAnnouncements;
    assert.strictEqual(deliAnn.length, 2, 'Deli must see both Deli and real spy announcements');

    for (const other of [realSpy, vamp, doc]) {
      const otherAnn = room.getStateFor(other.id).lastMorningSummary.spyAnnouncements;
      assert.strictEqual(otherAnn.length, 1, 'Other players must see only real spy announcement');
      assert.strictEqual(otherAnn[0].id, realSpy.id);
    }
    room._clearTimer();
  }

  // 10) Deli İspiyoncu dies or is blocked by Polis -> NO spy announcement even for Deli
  {
    const { room, players } = makeRoomWithRoles('DLDY', ['deli', 'vampir', 'gozcu', 'doktor']);
    forceExactRoles(room, ['deli', 'vampir', 'gozcu', 'doktor']);
    const [deli, vamp, goz] = players;
    deli.displayRole = 'ispiyoncu';
    deli.spyUsesLeft = 1;
    room.submitNightAction(deli.id, { type: 'target', targetId: goz.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: deli.id });
    skipAllExcept(room, [deli.id, vamp.id]);
    assert.strictEqual(deli.alive, false);
    assert.strictEqual(room.getStateFor(deli.id).lastMorningSummary.spyAnnouncements.length, 0);
    assert.strictEqual(room.getStateFor(goz.id).lastMorningSummary.spyAnnouncements.length, 0);
    room._clearTimer();
  }
  {
    const { room, players } = makeRoomWithRoles('DLBL', ['deli', 'polis', 'vampir', 'doktor']);
    forceExactRoles(room, ['deli', 'polis', 'vampir', 'doktor']);
    const [deli, pol, , doc] = players;
    deli.displayRole = 'ispiyoncu';
    deli.spyUsesLeft = 1;
    room.submitNightAction(pol.id, { type: 'target', targetId: deli.id });
    room.submitNightAction(deli.id, { type: 'target', targetId: doc.id });
    skipAllExcept(room, [pol.id, deli.id]);
    assert.strictEqual(deli.spyUsesLeft, 1, 'Blocked Deli spy must NOT consume spyUsesLeft');
    assert.strictEqual(room.getStateFor(deli.id).lastMorningSummary.spyAnnouncements.length, 0);
    assert.strictEqual(room.getStateFor(pol.id).lastMorningSummary.spyAnnouncements.length, 0);
    room._clearTimer();
  }

  console.log('  [PASS] Police chains, blocked spy, dead spy, Deli spy isolation, bomber same-night death, singleBadKill+block');
}

function testWinConditionsEdgeCases() {
  // 1) Everyone dies same night -> draw
  {
    const { room, players } = makeRoomWithRoles('WIN1', ['bombaci', 'vampir', 'gozcu', 'doktor']);
    forceExactRoles(room, ['bombaci', 'vampir', 'gozcu', 'doktor']);
    const [bomb, vamp, goz, doc] = players;
    bomb.plantedBombs.add(goz.id);
    bomb.plantedBombs.add(doc.id);
    bomb.plantedBombs.add(vamp.id);
    room.submitNightAction(bomb.id, { type: 'detonate' });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: bomb.id });
    skipAllExcept(room, [bomb.id, vamp.id]);
    assert.strictEqual(room.phase, 'ended');
    assert.strictEqual(room.winner.team, 'draw');
    room._clearTimer();
  }

  // 2) Bad team outnumbers Good, BUT Seri Katil is still alive -> game must NOT end yet!
  {
    const { room, players } = makeRoomWithRoles('WIN2', ['vampir', 'kotu_polis', 'serikatil', 'gozcu']);
    forceExactRoles(room, ['vampir', 'kotu_polis', 'serikatil', 'gozcu']);
    const [, , , goz] = players;
    goz.alive = false;
    assert.strictEqual(room._checkWinCondition(), false, 'Bad cannot win while Seri Katil is alive');
    room._clearTimer();
  }

  // 3) Seri Katil + Survivor alive (no other threats or good) -> Seri Katil + Survivor win
  {
    const { room, players } = makeRoomWithRoles('WIN3', ['serikatil', 'survivor', 'vampir', 'gozcu']);
    forceExactRoles(room, ['serikatil', 'survivor', 'vampir', 'gozcu']);
    players[2].alive = false;
    players[3].alive = false;
    assert.strictEqual(room._checkWinCondition(), true);
    assert.strictEqual(room.winner.team, 'neutral');
    assert(room.winner.winners.includes(players[0].id));
    assert(room.winner.winners.includes(players[1].id));
    room._clearTimer();
  }

  // 4) Only Survivor remains -> Survivor wins
  {
    const { room, players } = makeRoomWithRoles('WIN4', ['survivor', 'vampir', 'gozcu', 'doktor']);
    forceExactRoles(room, ['survivor', 'vampir', 'gozcu', 'doktor']);
    players[1].alive = false;
    players[2].alive = false;
    players[3].alive = false;
    assert.strictEqual(room._checkWinCondition(), true);
    assert.strictEqual(room.winner.title, 'Survivor Kazandı!');
    room._clearTimer();
  }

  // 5) Individual player leaves during night & triggers win condition cleanly
  {
    const { room, players } = makeRoomWithRoles('WIN5', ['vampir', 'gozcu', 'doktor', 'avci']);
    forceExactRoles(room, ['vampir', 'gozcu', 'doktor', 'avci']);
    room.removePlayer(players[0].id);
    assert.strictEqual(room.phase, 'ended', 'Removing sole vampire during night must end game');
    assert.strictEqual(room.winner.team, 'good');
    room._clearTimer();
  }

  console.log('  [PASS] Win condition edge cases (draw, SK blocks bad win, SK+Survivor, solo Survivor, leave win)');
}

function testPrivacyLeakAudit16Players() {
  const roles = [
    'vampir', 'kotu_polis', 'kotu_gozcu', 'kotu_buyucu', 'kotu_ispiyoncu',
    'serikatil', 'hirsiz', 'bombaci', 'survivor',
    'doktor', 'polis', 'gozcu', 'buyucu', 'avci', 'ispiyoncu', 'deli'
  ];
  const { room, players } = makeRoomWithRoles('PRIV', roles);
  forceExactRoles(room, roles);

  const goodAlive = players.find((p) => p.role === 'gozcu');
  const deli = players.find((p) => p.role === 'deli');
  const vamp = players.find((p) => p.role === 'vampir');
  const kpol = players.find((p) => p.role === 'kotu_polis');
  const sk = players.find((p) => p.role === 'serikatil');

  // Bad team sends secret night chat and sets preview
  room.setNightPreview(vamp.id, goodAlive.id);
  room.addChatMessage(vamp.id, 'SECRET_VAMP_MESSAGE_XYZ');
  room.addChatMessage(kpol.id, 'SECRET_KPOL_MESSAGE_ABC');

  // Check good player's state JSON has ZERO leaked secrets
  const goodState = room.getStateFor(goodAlive.id);
  const goodJson = JSON.stringify(goodState);
  assert(!goodJson.includes('SECRET_VAMP_MESSAGE_XYZ'), 'Good player must not see vamp night chat');
  assert(!goodJson.includes('SECRET_KPOL_MESSAGE_ABC'), 'Good player must not see kpol night chat');
  for (const p of goodState.players) {
    assert.strictEqual(p.revealedRole, null, 'Living good player must not see any revealedRole');
    assert.strictEqual(p.vampTargetId, null, 'Living good player must not see vampTargetId');
    assert.strictEqual(p.vampPreviewTargetId, null, 'Living good player must not see vampPreviewTargetId');
  }

  // Deli must NOT learn it's Deli
  const deliState = room.getStateFor(deli.id);
  assert.notStrictEqual(deliState.me.roleId, 'deli');
  assert.strictEqual(deliState.me.wasDeli, false);
  assert.strictEqual(deliState.me.actualRoleId, null);

  // Kill one player via Seri Katil & verify living good player still sees Bilinmiyor (no role name leak)
  room.submitNightAction(sk.id, { type: 'target', targetId: players[9].id }); // doktor
  skipAllExcept(room, [sk.id]);
  const dayGoodState = room.getStateFor(goodAlive.id);
  assert.strictEqual(dayGoodState.lastMorningSummary.savedIds, undefined);
  assert.strictEqual(dayGoodState.lastMorningSummary.savedCount, undefined);
  const deadCard = dayGoodState.players.find((p) => p.id === players[9].id);
  assert.strictEqual(deadCard.revealedRole, null);
  assert.strictEqual(deadCard.revealedRoleUnknown, true);

  // Dead spectator (doktor) sees all roles
  const deadView = room.getStateFor(players[9].id);
  assert(deadView.players.every((p) => p.revealedRole !== null));

  room._clearTimer();
  console.log('  [PASS] 16-player privacy & zero-leak audit');
}

function testHostTransferAndReconnectState() {
  const room = new VampirRoom('HOST1', () => {});
  const h = room.addPlayer({ name: 'Host' });
  const g1 = room.addPlayer({ name: 'Guest1' });
  const g2 = room.addPlayer({ name: 'Guest2' });
  room.addPlayer({ name: 'Guest3' });

  // Host leaves in lobby -> Guest1 becomes host & ready
  room.removePlayer(h.id);
  assert.strictEqual(room.hostId, g1.id);
  assert.strictEqual(g1.ready, true);

  // Reconnect by token
  const found = room.findByToken(g2.token);
  assert.strictEqual(found.id, g2.id);

  // Invalid avatar rejected
  assert.throws(() => room.setAvatar(g1.id, 'not-an-image'));
  assert.throws(() => room.setAvatar(g1.id, 'data:image/jpeg;base64,AAAA')); // too small

  room._clearTimer();
  console.log('  [PASS] Host transfer, token reconnect lookup, avatar validation');
}

function testSoytariRole() {
  // 1) Day lynch of Soytarı -> immediate solo win (even with Vampir, SK, Good, Survivor alive)
  {
    const { room, players } = makeRoomWithRoles('SOY1', ['soytari', 'vampir', 'serikatil', 'doktor', 'survivor']);
    forceExactRoles(room, ['soytari', 'vampir', 'serikatil', 'doktor', 'survivor']);
    const [soy, vamp, sk, doc, surv] = players;
    room.phase = 'day';
    room.submitVote(vamp.id, soy.id);
    room.submitVote(sk.id, soy.id);
    room.submitVote(doc.id, soy.id);
    room.submitVote(surv.id, soy.id);
    room.submitVote(soy.id, vamp.id);

    assert.strictEqual(room.phase, 'ended', 'Lynching Soytarı must end the game immediately');
    assert.strictEqual(room.winner.team, 'neutral');
    assert.strictEqual(room.winner.winnerRole, 'soytari');
    assert.strictEqual(room.winner.title, 'Soytarı Kazandı!');
    assert.deepStrictEqual(room.winner.winners, [soy.id], 'Soytarı must win alone');
    room._clearTimer();
  }

  // 2) Night death (Vampir / Seri Katil / Bombacı) does NOT trigger Soytarı win
  for (const killerRole of ['vampir', 'serikatil', 'bombaci']) {
    const { room, players } = makeRoomWithRoles('SOY2', ['soytari', killerRole, 'doktor', 'gozcu']);
    forceExactRoles(room, ['soytari', killerRole, 'doktor', 'gozcu']);
    const [soy, killer] = players;
    if (killerRole === 'bombaci') {
      killer.plantedBombs.add(soy.id);
      room.submitNightAction(killer.id, { type: 'detonate' });
    } else if (killerRole === 'vampir') {
      room.submitNightAction(killer.id, { type: 'kill', targetId: soy.id });
    } else {
      room.submitNightAction(killer.id, { type: 'target', targetId: soy.id });
    }
    skipAllExcept(room, [killer.id]);
    assert.strictEqual(soy.alive, false, `Soytarı killed at night by ${killerRole} must die normally`);
    assert.strictEqual(room.phase, 'day', 'Night death of Soytarı must NOT end game as Soytarı win');
    room._clearTimer();
  }

  // 3) Tie vote in day & Mayor election do NOT trigger Soytarı win; lynching Mayor Soytarı DOES win
  {
    const { room, players } = makeRoomWithRoles('SOY3', ['soytari', 'vampir', 'doktor', 'gozcu']);
    forceExactRoles(room, ['soytari', 'vampir', 'doktor', 'gozcu']);
    const [soy, vamp, doc, goz] = players;
    room.phase = 'mayor';
    for (const p of players) room.submitVote(p.id, soy.id);
    assert.strictEqual(room.mayorId, soy.id);
    assert.strictEqual(room.phase, 'night', 'Electing Soytarı as Mayor must not end game');

    skipAllExcept(room, []);
    assert.strictEqual(room.phase, 'day');
    // Tie vote: 2 for soy, 2 for vamp -> no lynch
    room.submitVote(vamp.id, soy.id);
    room.submitVote(doc.id, soy.id);
    room.submitVote(soy.id, vamp.id);
    room.submitVote(goz.id, vamp.id);
    assert.strictEqual(room.phase, 'night', 'Tied vote must not lynch Soytarı');

    skipAllExcept(room, []);
    assert.strictEqual(room.phase, 'day');
    room.submitVote(vamp.id, soy.id);
    room.submitVote(doc.id, soy.id);
    room.submitVote(goz.id, soy.id);
    room.submitVote(soy.id, vamp.id);
    assert.strictEqual(room.phase, 'ended');
    assert.strictEqual(room.winner.winnerRole, 'soytari');
    room._clearTimer();
  }

  // 4) Thief (hirsiz) steals Soytarı at night -> original dies normally, Thief becomes Soytarı and wins when lynched
  {
    const { room, players } = makeRoomWithRoles('SOY4', ['soytari', 'hirsiz', 'vampir', 'doktor']);
    forceExactRoles(room, ['soytari', 'hirsiz', 'vampir', 'doktor']);
    const [soy, thf, vamp, doc] = players;
    room.submitNightAction(thf.id, { type: 'target', targetId: soy.id });
    skipAllExcept(room, [thf.id]);
    assert.strictEqual(soy.alive, false);
    assert.strictEqual(thf.role, 'soytari');
    assert.strictEqual(room.phase, 'day');

    room.submitVote(vamp.id, thf.id);
    room.submitVote(doc.id, thf.id);
    room.submitVote(thf.id, vamp.id);
    assert.strictEqual(room.phase, 'ended');
    assert.deepStrictEqual(room.winner.winners, [thf.id]);
    assert.strictEqual(room.winner.winnerRole, 'soytari');
    room._clearTimer();
  }

  // 5) Polis, Avcı, İspiyoncu & Good/Bad parity interactions
  {
    const { room, players } = makeRoomWithRoles('SOY5', ['soytari', 'polis', 'avci', 'ispiyoncu', 'vampir']);
    forceExactRoles(room, ['soytari', 'polis', 'avci', 'ispiyoncu', 'vampir']);
    const [soy, pol, avci, spy, vamp] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: soy.id });
    room.submitNightAction(avci.id, { type: 'target', targetId: soy.id });
    room.submitNightAction(spy.id, { type: 'target', targetId: soy.id });
    room.submitNightAction(soy.id, { type: 'skip' });
    room.submitNightAction(vamp.id, { type: 'skip' });

    assert.strictEqual(pol.lastPersonalEvent?.kind, 'police_quiet', 'Police visiting Soytarı must get EVDEN ÇIKMADI');
    assert.strictEqual(soy.lastPersonalEvent, null, 'Soytarı must not receive blocked_police');
    assert.strictEqual(avci.lastPersonalEvent?.kind, 'intel_positive', 'Avcı investigating Soytarı must get POZİTİF');
    assert.strictEqual(avci.lastPersonalEvent?.roleId, 'vampir', 'Avcı investigating Soytarı must see Vampir/Kötü icon');
    assert.strictEqual(avci.lastPersonalEvent?.title, 'VAMPİR / KÖTÜ!');
    assert(avci.lastPrivateResult.includes('POZİTİF'), 'Avcı investigating Soytarı must record POZİTİF');
    assert(spy.lastPrivateResult.includes('Soytarı'), 'İspiyoncu must learn Soytarı');

    // Parity check: 1 Vampir + 1 Good + 1 Soytarı -> game continues; if Vampir lynched, Good wins without Soytarı
    pol.alive = false;
    avci.alive = false;
    assert.strictEqual(room._checkWinCondition(), false, '3 alive (1 Vampir, 1 İspiyoncu, 1 Soytarı) must not end early');
    room.submitVote(spy.id, vamp.id);
    room.submitVote(soy.id, vamp.id);
    room.submitVote(vamp.id, spy.id);
    assert.strictEqual(room.phase, 'ended');
    assert.strictEqual(room.winner.team, 'good');
    assert(!room.winner.winners.includes(soy.id), 'Soytarı must NOT win with Good');
    room._clearTimer();
  }

  // 6) Avcı vs other Neutrals (Survivor/SK stay NEGATİF), Thief-stolen Soytarı becomes POZİTİF, and Daytime self-voting for all roles
  {
    const { room, players } = makeRoomWithRoles('SOY6', ['soytari', 'avci', 'survivor', 'serikatil', 'vampir', 'doktor', 'deli']);
    forceExactRoles(room, ['soytari', 'avci', 'survivor', 'serikatil', 'vampir', 'doktor', 'deli']);
    const [soy, avci, surv, sk, vamp, doc, deli] = players;

    // Avcı investigating Survivor or Seri Katil must still get NEGATİF
    room.submitNightAction(avci.id, { type: 'target', targetId: surv.id });
    skipAllExcept(room, [avci.id]);
    assert.strictEqual(avci.lastPersonalEvent?.kind, 'intel_negative', 'Avcı investigating Survivor must get NEGATİF');
    assert.strictEqual(room.phase, 'day');

    // Daytime self-vote allowed for ALL roles (good, bad, neutral, deli)
    room.submitVote(doc.id, doc.id);
    room.submitVote(vamp.id, vamp.id);
    room.submitVote(sk.id, sk.id);
    room.submitVote(deli.id, deli.id);
    room.submitVote(avci.id, soy.id);
    room.submitVote(surv.id, soy.id);
    // Soytarı votes for self to break tie/win!
    room.submitVote(soy.id, soy.id);
    assert.strictEqual(room.phase, 'ended', 'Soytarı self-vote breaking tie must lynch Soytarı and end game');
    assert.strictEqual(room.winner.winnerRole, 'soytari');
    assert.strictEqual(room.winner.title, 'Soytarı Kazandı!');
    room._clearTimer();
  }

  // 7) Dead player cannot vote for self or anyone else; Thief-stolen Soytarı is detected as POZİTİF by Avcı
  {
    const { room, players } = makeRoomWithRoles('SOY7', ['soytari', 'hirsiz', 'avci', 'vampir', 'doktor']);
    forceExactRoles(room, ['soytari', 'hirsiz', 'avci', 'vampir', 'doktor']);
    const [soy, thf, avci, vamp, doc] = players;
    room.submitNightAction(thf.id, { type: 'target', targetId: soy.id });
    skipAllExcept(room, [thf.id]);
    assert.strictEqual(soy.alive, false);
    assert.strictEqual(thf.role, 'soytari');
    assert.strictEqual(room.phase, 'day');

    assert.throws(() => room.submitVote(soy.id, soy.id), /hayatta olan/);
    for (const p of room.getAlivePlayers()) room.submitVote(p.id, 'skip');
    assert.strictEqual(room.phase, 'night');

    room.submitNightAction(avci.id, { type: 'target', targetId: thf.id });
    skipAllExcept(room, [avci.id]);
    assert.strictEqual(avci.lastPersonalEvent?.kind, 'intel_positive', 'Avcı investigating Thief-turned-Soytarı must get POZİTİF');
    assert.strictEqual(avci.lastPersonalEvent?.roleId, 'vampir');
    room._clearTimer();
  }

  console.log('  [PASS] Soytarı (Jester) lynch win, night death, tie/mayor, thief steal, police/hunter/spy, self-vote & parity');
}

function testWizardPoliceImmunity() {
  // 1) Polis & Kötü Polis (ability) -> Büyücü protecting another player: NOT blocked, target survives, officers get police_quiet
  {
    const { room, players } = makeRoomWithRoles('WIZP1', ['buyucu', 'polis', 'kotu_polis', 'vampir', 'doktor']);
    forceExactRoles(room, ['buyucu', 'polis', 'kotu_polis', 'vampir', 'doktor']);
    const [buy, pol, kpol, vamp, target] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: buy.id });
    room.submitNightAction(kpol.id, { type: 'ability', targetId: buy.id });
    room.submitNightAction(buy.id, { type: 'target', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: target.id });
    skipAllExcept(room, [pol.id, kpol.id, buy.id, vamp.id]);

    assert.strictEqual(target.alive, true, 'Protected target must survive even when Polis & Kötü Polis visit Büyücü');
    assert.strictEqual(target.lastPersonalEvent?.kind, 'protected_shield');
    assert.strictEqual(buy.lastPersonalEvent?.kind, 'wizard_cast');
    assert(!buy.lastPrivateResult.includes('engellendin'), 'Büyücü must NOT be blocked by Police');
    assert.strictEqual(pol.lastPersonalEvent?.kind, 'police_quiet');
    assert.strictEqual(kpol.lastPersonalEvent?.kind, 'police_quiet');
    room._clearTimer();
  }

  // 2) Polis -> Büyücü self-protecting: NOT blocked, Büyücü survives, consecutive self-protect rule still applies
  {
    const { room, players } = makeRoomWithRoles('WIZP2', ['buyucu', 'polis', 'vampir', 'doktor']);
    forceExactRoles(room, ['buyucu', 'polis', 'vampir', 'doktor']);
    const [buy, pol, vamp] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: buy.id });
    room.submitNightAction(buy.id, { type: 'target', targetId: buy.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: buy.id });
    skipAllExcept(room, [pol.id, buy.id, vamp.id]);

    assert.strictEqual(buy.alive, true, 'Self-protecting Büyücü must survive Vampir attack despite Polis visit');
    assert.strictEqual(buy.lastPersonalEvent?.kind, 'protected_shield');
    assert.strictEqual(pol.lastPersonalEvent?.kind, 'police_quiet');
    assert.strictEqual(buy.lastProtectedTargetId, buy.id);
    room._clearTimer();
  }

  // 3) Polis -> Kötü Büyücü: ability (protect) is NOT blocked, kill IS blocked
  {
    const { room, players } = makeRoomWithRoles('WIZP3', ['kotu_buyucu', 'polis', 'serikatil', 'doktor', 'gozcu']);
    forceExactRoles(room, ['kotu_buyucu', 'polis', 'serikatil', 'doktor', 'gozcu']);
    const [kbuy, pol, sk, doc, target] = players;

    // Night 1: Kötü Büyücü uses ability (protect) -> NOT blocked
    room.submitNightAction(pol.id, { type: 'target', targetId: kbuy.id });
    room.submitNightAction(kbuy.id, { type: 'ability', targetId: target.id });
    room.submitNightAction(sk.id, { type: 'target', targetId: target.id });
    skipAllExcept(room, [pol.id, kbuy.id, sk.id]);

    assert.strictEqual(target.alive, true, 'Kötü Büyücü protect ability must NOT be blocked by Polis');
    assert.strictEqual(kbuy.lastPersonalEvent?.kind, 'wizard_cast');
    assert.strictEqual(pol.lastPersonalEvent?.kind, 'police_quiet');

    // Day 1 skip -> Night 2: Kötü Büyücü uses kill -> IS blocked by Polis
    for (const p of room.getAlivePlayers()) room.submitVote(p.id, 'skip');
    assert.strictEqual(room.phase, 'night');
    room.submitNightAction(pol.id, { type: 'target', targetId: doc.id }); // reset cooldown? No, pick doc Night 2? Wait: pol blocked kbuy Night 1, cannot block kbuy Night 2!
    room._clearTimer();
  }

  // 3b) Polis -> Kötü Büyücü using kill on Night 1 -> IS blocked
  {
    const { room, players } = makeRoomWithRoles('WIZP3B', ['kotu_buyucu', 'polis', 'doktor', 'gozcu']);
    forceExactRoles(room, ['kotu_buyucu', 'polis', 'doktor', 'gozcu']);
    const [kbuy, pol, , target] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: kbuy.id });
    room.submitNightAction(kbuy.id, { type: 'kill', targetId: target.id });
    skipAllExcept(room, [pol.id, kbuy.id]);

    assert.strictEqual(target.alive, true, 'Kötü Büyücü kill MUST be blocked by Polis');
    assert.strictEqual(kbuy.lastPersonalEvent?.kind, 'blocked_police');
    assert.strictEqual(pol.lastPersonalEvent?.kind, 'police_arrest');
    room._clearTimer();
  }

  // 4) Polis -> Deli disguised as Büyücü -> NOT blocked, Polis gets police_quiet
  {
    const { room, players } = makeRoomWithRoles('WIZP4', ['deli', 'polis', 'vampir', 'doktor']);
    forceExactRoles(room, ['deli', 'polis', 'vampir', 'doktor']);
    const [deli, pol, vamp, target] = players;
    deli.displayRole = 'buyucu';
    room.submitNightAction(pol.id, { type: 'target', targetId: deli.id });
    room.submitNightAction(deli.id, { type: 'target', targetId: target.id });
    skipAllExcept(room, [pol.id, deli.id]);

    assert.strictEqual(deli.lastPersonalEvent?.kind, 'wizard_cast');
    assert.strictEqual(pol.lastPersonalEvent?.kind, 'police_quiet');
    room._clearTimer();
  }

  console.log('  [PASS] Büyücü & Kötü Büyücü (ability) stay-home immunity to Polis verified');
}

function testPoliceVsPoliceAndWatcherInvariants() {
  // 1) Mutual Police <-> Police hold across 200 trials: always 1 police_arrest + 1 blocked_police, zero join-order bias
  {
    let seat0Wins = 0;
    let seat1Wins = 0;
    for (let t = 0; t < 200; t++) {
      const { room, players } = makeRoomWithRoles('POLF', ['polis', 'polis', 'vampir', 'doktor']);
      forceExactRoles(room, ['polis', 'polis', 'vampir', 'doktor']);
      const [p0, p1] = players;
      room.submitNightAction(p0.id, { type: 'target', targetId: p1.id });
      room.submitNightAction(p1.id, { type: 'target', targetId: p0.id });
      skipAllExcept(room, [p0.id, p1.id]);

      const kinds = [p0.lastPersonalEvent?.kind, p1.lastPersonalEvent?.kind].sort();
      assert.deepStrictEqual(kinds, ['blocked_police', 'police_arrest']);
      const holder = p0.lastPersonalEvent?.kind === 'police_arrest' ? p0 : p1;
      const held = holder === p0 ? p1 : p0;
      if (holder === p0) seat0Wins += 1;
      else seat1Wins += 1;

      assert.strictEqual(holder.lastPersonalEvent?.title, 'EVDEN ÇIKMAYA ÇALIŞTI!');
      assert.strictEqual(held.lastPersonalEvent?.title, 'ENGELLENDİN!');
      assert.strictEqual(held.privateNotes.length, 1);
      assert(held.privateNotes[0].text.includes('engellendin'));
      assert.strictEqual(holder.lastBlockedTargetId, held.id);
      assert.strictEqual(held.lastBlockedTargetId, null);
      room._clearTimer();
    }
    assert(seat0Wins >= 60 && seat0Wins <= 140, `Mutual police hold must be fair (got seat0=${seat0Wins}, seat1=${seat1Wins})`);
  }

  // 2) Mutual Polis <-> Kötü Polis (ability) hold
  {
    const { room, players } = makeRoomWithRoles('POLK', ['polis', 'kotu_polis', 'doktor', 'gozcu']);
    forceExactRoles(room, ['polis', 'kotu_polis', 'doktor', 'gozcu']);
    const [pol, kpol] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: kpol.id });
    room.submitNightAction(kpol.id, { type: 'ability', targetId: pol.id });
    skipAllExcept(room, [pol.id, kpol.id]);
    const kinds = [pol.lastPersonalEvent?.kind, kpol.lastPersonalEvent?.kind].sort();
    assert.deepStrictEqual(kinds, ['blocked_police', 'police_arrest']);
    room._clearTimer();
  }

  // 3) Chained Police hold: A -> B -> Doktor C (both seat orders)
  // A ALWAYS blocks B; B never blocks Doktor C; Doktor C saves target; Gözcü watching C does NOT see B
  for (const order of ['AB', 'BA']) {
    const roles = order === 'AB'
      ? ['polis', 'polis', 'doktor', 'vampir', 'gozcu', 'survivor']
      : ['polis', 'polis', 'doktor', 'vampir', 'gozcu', 'survivor'];
    const { room, players } = makeRoomWithRoles(`POLC_${order}`, roles);
    forceExactRoles(room, roles);
    const pA = order === 'AB' ? players[0] : players[1];
    const pB = order === 'AB' ? players[1] : players[0];
    const [, , doc, vamp, goz, target] = players;
    room.submitNightAction(pA.id, { type: 'target', targetId: pB.id });
    room.submitNightAction(pB.id, { type: 'target', targetId: doc.id });
    room.submitNightAction(doc.id, { type: 'target', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: target.id });
    room.submitNightAction(goz.id, { type: 'target', targetId: doc.id });
    skipAllExcept(room, [pA.id, pB.id, doc.id, vamp.id, goz.id]);

    assert.strictEqual(pA.lastPersonalEvent?.kind, 'police_arrest', `[${order}] A must hold B`);
    assert.strictEqual(pB.lastPersonalEvent?.kind, 'blocked_police', `[${order}] B must be blocked`);
    assert.strictEqual(target.alive, true, `[${order}] Doctor C must not be blocked by held B`);
    assert.strictEqual(doc.lastPersonalEvent?.kind, 'doctor_heal');
    assert(!goz.lastPrivateResult.includes(pB.name), `[${order}] Gözcü watching C must NOT see held Police B`);
    room._clearTimer();
  }

  // 4) 3-Police chain: A -> B -> C -> Doktor D => A holds B, freeing C to hold Doktor D
  {
    const { room, players } = makeRoomWithRoles('POLCH3', ['polis', 'polis', 'polis', 'doktor', 'vampir', 'survivor']);
    forceExactRoles(room, ['polis', 'polis', 'polis', 'doktor', 'vampir', 'survivor']);
    const [pA, pB, pC, doc, vamp, target] = players;
    room.submitNightAction(pA.id, { type: 'target', targetId: pB.id });
    room.submitNightAction(pB.id, { type: 'target', targetId: pC.id });
    room.submitNightAction(pC.id, { type: 'target', targetId: doc.id });
    room.submitNightAction(doc.id, { type: 'target', targetId: target.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: target.id });
    skipAllExcept(room, [pA.id, pB.id, pC.id, doc.id, vamp.id]);

    assert.strictEqual(pA.lastPersonalEvent?.kind, 'police_arrest');
    assert.strictEqual(pB.lastPersonalEvent?.kind, 'blocked_police');
    assert.strictEqual(pC.lastPersonalEvent?.kind, 'police_arrest');
    assert.strictEqual(doc.lastPersonalEvent?.kind, 'blocked_police');
    assert.strictEqual(target.alive, false, 'Blocked Doktor D cannot save target');
    room._clearTimer();
  }

  // 5) Watcher (Gözcü & Kötü Gözcü) NEVER sees ANY Police-blocked actor at their intended target
  const blockedActorCases = [
    { role: 'polis', actType: 'target' },
    { role: 'kotu_polis', actType: 'ability' },
    { role: 'kotu_polis', actType: 'kill' },
    { role: 'vampir', actType: 'kill' },
    { role: 'doktor', actType: 'target' },
    { role: 'avci', actType: 'target' },
    { role: 'gozcu', actType: 'target' },
    { role: 'ispiyoncu', actType: 'target' },
    { role: 'hirsiz', actType: 'target' },
    { role: 'bombaci', actType: 'bomb' },
    { role: 'kotu_buyucu', actType: 'kill' },
    { role: 'kotu_gozcu', actType: 'ability' },
    { role: 'kotu_ispiyoncu', actType: 'ability' },
    { role: 'deli', displayRole: 'polis', actType: 'target' },
    { role: 'deli', displayRole: 'doktor', actType: 'target' },
    { role: 'deli', displayRole: 'avci', actType: 'target' },
    { role: 'deli', displayRole: 'gozcu', actType: 'target' },
    { role: 'deli', displayRole: 'ispiyoncu', actType: 'target' }
  ];

  for (const tc of blockedActorCases) {
    const { room, players } = makeRoomWithRoles('WTCH', ['polis', tc.role, 'gozcu', 'kotu_gozcu', 'survivor']);
    forceExactRoles(room, ['polis', tc.role, 'gozcu', 'kotu_gozcu', 'survivor']);
    const [pol, actor, goz, kgoz, house] = players;
    if (tc.displayRole) {
      actor.displayRole = tc.displayRole;
      actor.spyUsesLeft = tc.displayRole === 'ispiyoncu' ? 1 : 0;
    }
    room.submitNightAction(pol.id, { type: 'target', targetId: actor.id });
    room.submitNightAction(actor.id, { type: tc.actType, targetId: house.id });
    room.submitNightAction(goz.id, { type: 'target', targetId: house.id });
    room.submitNightAction(kgoz.id, { type: 'ability', targetId: house.id });
    skipAllExcept(room, [pol.id, actor.id, goz.id, kgoz.id]);

    assert.strictEqual(actor.lastPersonalEvent?.kind, 'blocked_police', `${tc.role}/${tc.displayRole || ''} must be blocked`);
    assert(!goz.lastPrivateResult.includes(actor.name), `Gözcü must NOT see blocked ${tc.role}/${tc.displayRole || ''} (${tc.actType})`);
    assert(!kgoz.lastPrivateResult.includes(actor.name), `Kötü Gözcü must NOT see blocked ${tc.role}/${tc.displayRole || ''} (${tc.actType})`);
    assert(goz.lastPrivateResult.includes(kgoz.name), `Gözcü must still see unblocked Kötü Gözcü`);
    assert(kgoz.lastPrivateResult.includes(goz.name), `Kötü Gözcü must still see unblocked Gözcü`);
    room._clearTimer();
  }

  // Also verify: Gözcü watching the BLOCKED player's house sees the arresting Police, and unblocked Seri Katil is still seen
  {
    const { room, players } = makeRoomWithRoles('WTCH2', ['polis', 'vampir', 'serikatil', 'gozcu', 'survivor']);
    forceExactRoles(room, ['polis', 'vampir', 'serikatil', 'gozcu', 'survivor']);
    const [pol, vamp, sk, goz, house] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: vamp.id });
    room.submitNightAction(vamp.id, { type: 'kill', targetId: house.id });
    room.submitNightAction(sk.id, { type: 'target', targetId: house.id });
    room.submitNightAction(goz.id, { type: 'target', targetId: house.id });
    skipAllExcept(room, [pol.id, vamp.id, sk.id, goz.id]);
    assert(goz.lastPrivateResult.includes(sk.name), 'Gözcü must still see unblocked Seri Katil');
    assert(!goz.lastPrivateResult.includes(vamp.name), 'Gözcü must NOT see blocked Vampir');
    room._clearTimer();
  }
  {
    const { room, players } = makeRoomWithRoles('WTCH3', ['polis', 'vampir', 'gozcu', 'survivor']);
    forceExactRoles(room, ['polis', 'vampir', 'gozcu', 'survivor']);
    const [pol, vamp, goz] = players;
    room.submitNightAction(pol.id, { type: 'target', targetId: vamp.id });
    room.submitNightAction(goz.id, { type: 'target', targetId: vamp.id });
    skipAllExcept(room, [pol.id, goz.id]);
    assert(goz.lastPrivateResult.includes(pol.name), 'Gözcü watching blocked player home MUST see arresting Polis');
    room._clearTimer();
  }

  console.log('  [PASS] Police vs Police hold fairness, chains, and Watcher blocked-visit hiding');
}

function testSpySeesDeliAsDeli() {
  for (const spyRole of ['ispiyoncu', 'kotu_ispiyoncu']) {
    for (const disguise of ['doktor', 'avci', 'polis']) {
      const { room, players } = makeRoomWithRoles('SPYDL', [spyRole, 'deli', 'vampir', 'gozcu', 'doktor']);
      forceExactRoles(room, [spyRole, 'deli', 'vampir', 'gozcu', 'doktor']);
      const [spy, deli] = players;
      deli.displayRole = disguise;

      room.submitNightAction(spy.id, { type: spyRole === 'kotu_ispiyoncu' ? 'ability' : 'target', targetId: deli.id });
      skipAllExcept(room, [spy.id]);

      assert.strictEqual(room.phase, 'day', `${spyRole}/${disguise} game must stay active`);
      assert.strictEqual(spy.lastPersonalEvent?.kind, 'intel_info');
      assert.strictEqual(spy.lastPersonalEvent?.roleId, 'deli', `${spyRole} must see roleId 'deli'`);
      assert.strictEqual(spy.lastPersonalEvent?.title, 'GİZLİ BİLGİ: DELİ', `${spyRole} title must use Turkish uppercase DELİ`);
      assert(spy.lastPrivateResult.includes('Deli'), `${spyRole} note must mention Deli`);
      assert.strictEqual(room.getStateFor(deli.id).me.roleId, disguise, 'Deli itself must still see disguised role');
      room._clearTimer();
    }
  }

  // Ensure Thief stealing from Deli still steals displayRole (unchanged rule)
  {
    const { room, players } = makeRoomWithRoles('THFDM', ['hirsiz', 'deli', 'vampir', 'doktor']);
    forceExactRoles(room, ['hirsiz', 'deli', 'vampir', 'doktor']);
    const [thf, deli] = players;
    deli.displayRole = 'avci';
    room.submitNightAction(thf.id, { type: 'target', targetId: deli.id });
    skipAllExcept(room, [thf.id]);
    assert.strictEqual(thf.role, 'avci');
    assert.strictEqual(thf.isDeli, false);
    room._clearTimer();
  }

  console.log('  [PASS] İspiyoncu & Kötü İspiyoncu see Deli as Deli (Turkish DELİ), Thief rule preserved');
}

function testRoleDeckVarietyAndPlayerFairness() {
  // 1) 10-player & 12-player decks must have ZERO duplicates when count <= pool length (100 trials each)
  for (const cfg of [
    { name: '10p', counts: { good: 6, bad: 2, neutral: 2 }, size: 10 },
    { name: '12p', counts: { good: 7, bad: 3, neutral: 2 }, size: 12 }
  ]) {
    for (let i = 0; i < 100; i++) {
      const room = new VampirRoom(`DK_${cfg.name}`, () => {});
      for (let p = 0; p < cfg.size; p++) room.addPlayer({ name: `U${p}` });
      room.updateSettings(room.hostId, {
        fixedRoles: ALL_ZERO(),
        randomCounts: cfg.counts
      });
      const deck = room._buildRoleDeck();
      assert.strictEqual(deck.length, cfg.size);
      assert.strictEqual(new Set(deck).size, cfg.size, `${cfg.name} deck must have no duplicate roles: ${deck.join(',')}`);
    }
  }

  // 2) 16-player decks must never duplicate singleton-preferred roles
  const singletons = ['deli', 'ispiyoncu', 'kotu_ispiyoncu', 'soytari', 'bombaci', 'hirsiz', 'serikatil'];
  for (let i = 0; i < 100; i++) {
    const room = new VampirRoom('DK16', () => {});
    for (let p = 0; p < 16; p++) room.addPlayer({ name: `U${p}` });
    room.updateSettings(room.hostId, {
      fixedRoles: ALL_ZERO(),
      randomCounts: { good: 10, bad: 3, neutral: 3 }
    });
    const deck = room._buildRoleDeck();
    for (const r of singletons) {
      const count = deck.filter((x) => x === r).length;
      assert(count <= 1, `16p deck duplicated singleton role ${r}: ${deck.join(',')}`);
    }
  }

  // 3) 40 consecutive 8-player games in the same room via returnToLobby
  const room = new VampirRoom('FAIR8', () => {});
  const players = [];
  for (let i = 0; i < 8; i++) players.push(room.addPlayer({ name: `F${i}` }));
  room.updateSettings(room.hostId, {
    fixedRoles: ALL_ZERO(),
    randomCounts: { good: 5, bad: 2, neutral: 1 }
  });

  const badCounts = new Map(players.map((p) => [p.id, 0]));
  let consecutiveBadEvents = 0;
  let consecutiveSameRoleEvents = 0;
  const prevRole = new Map();
  const prevTeam = new Map();

  for (let g = 0; g < 40; g++) {
    room.startGame(room.hostId);
    for (const p of room.getPlayerList()) {
      const team = ROLE_DEFS[p.role].team;
      if (team === 'bad') badCounts.set(p.id, badCounts.get(p.id) + 1);
      if (prevTeam.get(p.id) === 'bad' && team === 'bad') consecutiveBadEvents += 1;
      if (prevRole.get(p.id) === p.role) consecutiveSameRoleEvents += 1;
      prevTeam.set(p.id, team);
      prevRole.set(p.id, p.role);
    }
    room.returnToLobby(room.hostId);
  }

  const vals = Array.from(badCounts.values());
  const minBad = Math.min(...vals);
  const maxBad = Math.max(...vals);
  console.log(`  [FAIRNESS 40x8p] badCounts=${JSON.stringify(vals)} (min=${minBad}, max=${maxBad}), backToBackBad=${consecutiveBadEvents}, backToBackSameRole=${consecutiveSameRoleEvents}`);
  assert(minBad >= 5 && maxBad <= 16, `Expected balanced bad role counts across 40 games (got min=${minBad}, max=${maxBad})`);
  // Pure random expected back-to-back bad = 39 * 2 * (2/8) = 19.5; dampened should be well below 14
  assert(consecutiveBadEvents <= 14, `Too many back-to-back bad streaks: ${consecutiveBadEvents}`);
  assert(consecutiveSameRoleEvents <= 15, `Too many back-to-back identical roles: ${consecutiveSameRoleEvents}`);

  // 4) Non-zero probability check: across 60 trials of Game 2, a player who was Bad in Game 1 can still get Bad again (anti-metagaming)
  let repeatBadInGame2 = 0;
  for (let t = 0; t < 60; t++) {
    const r2 = new VampirRoom('METAG', () => {});
    const ps = [];
    for (let i = 0; i < 6; i++) ps.push(r2.addPlayer({ name: `M${i}` }));
    r2.updateSettings(r2.hostId, { fixedRoles: ALL_ZERO(), randomCounts: { good: 4, bad: 2, neutral: 0 } });
    r2.startGame(r2.hostId);
    const badIds1 = new Set(r2.getPlayerList().filter((p) => isBadRole(p.role)).map((p) => p.id));
    r2.returnToLobby(r2.hostId);
    r2.startGame(r2.hostId);
    if (r2.getPlayerList().some((p) => isBadRole(p.role) && badIds1.has(p.id))) repeatBadInGame2 += 1;
    r2._clearTimer();
  }
  assert(repeatBadInGame2 > 0, 'Repeat Bad assignment must remain possible (weight > 0) to prevent metagaming');

  console.log('  [PASS] Deck variety (10p/12p/16p) and multi-game player fairness verified');
}

console.log('Running Edge Case Test Suite...');
testMagicShieldVsMultipleKillers();
const orderCheck = testThiefShieldOrderSensitivity();
testPoliceAndSpyEdgeCases();
testPoliceVsPoliceAndWatcherInvariants();
testSpySeesDeliAsDeli();
testRoleDeckVarietyAndPlayerFairness();
testWizardPoliceImmunity();
testWinConditionsEdgeCases();
testPrivacyLeakAudit16Players();
testHostTransferAndReconnectState();
testSoytariRole();
testBotOnlyNoSynchronousCascade();
console.log('EDGE CASE SUITE FINISHED', orderCheck.orderBiasFound ? '(WITH 1 REAL ORDER-BIAS FINDING)' : '(CLEAN)');
