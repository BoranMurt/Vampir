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
  // 1) 3-way mutual police chain: A->B, B->C, C->A -> all 3 blocked fairly
  {
    const { room, players } = makeRoomWithRoles('POL3', ['polis', 'polis', 'polis', 'vampir', 'doktor']);
    forceExactRoles(room, ['polis', 'polis', 'polis', 'vampir', 'doktor']);
    const [pA, pB, pC] = players;
    room.submitNightAction(pA.id, { type: 'target', targetId: pB.id });
    room.submitNightAction(pB.id, { type: 'target', targetId: pC.id });
    room.submitNightAction(pC.id, { type: 'target', targetId: pA.id });
    skipAllExcept(room, [pA.id, pB.id, pC.id]);
    assert.strictEqual(pA.lastPersonalEvent?.kind, 'blocked_police');
    assert.strictEqual(pB.lastPersonalEvent?.kind, 'blocked_police');
    assert.strictEqual(pC.lastPersonalEvent?.kind, 'blocked_police');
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

console.log('Running Edge Case Test Suite...');
testMagicShieldVsMultipleKillers();
const orderCheck = testThiefShieldOrderSensitivity();
testPoliceAndSpyEdgeCases();
testWizardPoliceImmunity();
testWinConditionsEdgeCases();
testPrivacyLeakAudit16Players();
testHostTransferAndReconnectState();
testSoytariRole();
testBotOnlyNoSynchronousCascade();
console.log('EDGE CASE SUITE FINISHED', orderCheck.orderBiasFound ? '(WITH 1 REAL ORDER-BIAS FINDING)' : '(CLEAN)');
