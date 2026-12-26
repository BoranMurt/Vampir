// Optional Chrome regression test using the engine's private views for all roles.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { createVampirServer } = require('../server');
const { VampirRoom, ROLE_DEFS } = require('../lib/gameEngine');

async function run() {
  const r = new VampirRoom('TEST', () => {});
  const roles = Object.keys(ROLE_DEFS);
  for (const name of roles) r.addPlayer({ name });
  r.updateSettings(r.hostId, {
    randomCounts: { good: 0, bad: 0, neutral: 0 },
    fixedRoles: Object.fromEntries(roles.map((id) => [id, 1])),
  });
  r.startGame(r.hostId);
  for (const p of r.getPlayerList()) r.submitVote(p.id, r.hostId);
  assert.equal(r.phase, 'night');
  r._clearTimer();
  const browser = await chromium.launch({ channel: 'chrome' });
  const { server } = createVampirServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/app.js*', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: 'window.sent=[];window.ui=createGameUI({send:m=>sent.push(m),sfx:{isMuted:()=>true},playerAvatarUrl:()=>null, showToast:console.warn});',
      }),
    );
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.evaluate(() => document.fonts.ready);
    const tap = (a) =>
      page
        .locator('[data-a="' + a + '"]')
        .last()
        .evaluate((b) => b.click());
    for (const p of r.getPlayerList()) {
      if (p.role === 'bombaci') p.plantedBombs.add(r.getPlayerList().find((q) => q.id !== p.id).id);
      const state = r.getStateFor(p.id);
      if (p.isDeli) assert.notEqual(state.me.roleId, 'deli');
      const dual = state.me.actionType === 'bad_dual';
      const bomb = p.role === 'bombaci';
      const shield = p.role === 'survivor';
      const actions = dual
        ? ['ability', 'kill']
        : bomb
          ? ['bomb', 'detonate']
          : shield
            ? ['shield']
            : ['target'];
      for (const [i, type] of actions.entries()) {
        await page.evaluate((s) => {
          window.sent = [];
          ui.update(s, true);
        }, state);
        if (!i) {
          await tap('myrole');
          const m = await page.evaluate(async () => {
            await document.fonts.ready;
            const rect = (sel) => document.querySelector(sel).getBoundingClientRect();
            return [
              Math.round(rect('.tarot').bottom - rect('.under p').bottom),
              Math.round(rect('.under h1').height),
              document.body.scrollWidth,
            ];
          });
          assert.ok(m[0] > 0 && m[1] > 0, 'Role card text fits: ' + p.role);
          assert.ok(m[2] <= 320);
          await tap('close');
        } else await tap('verb:second');
        if (!['shield', 'detonate'].includes(type))
          await page
            .locator('.person:enabled')
            .first()
            .evaluate((b) => b.click());
        await tap('commit');
        const action = await page.evaluate(() => sent.find((m) => m.type === 'night_action')?.action);
        assert.equal(action?.type, type, p.role + ' ' + type);
        r.submitNightAction(p.id, action);
        r.nightActions.delete(p.id);
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS: all roles and alternate actions accepted by engine');
  } finally {
    r._clearTimer();
    await browser.close();
    server.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
