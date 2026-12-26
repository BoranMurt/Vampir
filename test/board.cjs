// Chrome layout and cinematic regression checks. No production traffic.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { createVampirServer } = require('../server');
const { VampirRoom } = require('../lib/gameEngine');
const path = require('node:path');

async function run() {
  const room = new VampirRoom('BOARD', () => {});
  const host = room.addPlayer({ name: 'Ada' });
  for (let i = 0; i < 15; i++) room.addBot();
  const view = () => room.getStateFor(host.id);
  const lobby = view();
  room.updateSettings(host.id, { showVotesPublicly: true });
  room.startGame(host.id);
  const mayor = view();
  room.submitVote(host.id, host.id);
  const night = view();
  assert.equal(night.phase, 'night');
  room._startDay();
  const day = view();
  room._clearTimer();
  // Exercise the maximum height of the task, controls and private information.
  Object.assign(night.me, { roleId: 'kotu_buyucu', roleTeam: 'bad', actionType: 'bad_dual' });
  night.lastDaySummary = { round: night.round - 1, lynched: { name: 'Zeynep' } };
  day.lastMorningSummary = { round: day.round, deaths: [{ name: 'Mine' }, { name: 'Kerem' }] };
  day.me.lastPrivateResult = 'Evde birden fazla ziyaretçi vardı.';
  const { server } = createVampirServer();
  const browser = await chromium.launch({ channel: 'chrome' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  const errors = [];
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 375, height: 812 },
    });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url());
    });
    const shot = async (name) => {
      if (process.env.KG_SHOTS)
        await page.screenshot({
          path: path.join(process.env.KG_SHOTS, 'board-' + name + '.jpg'),
          quality: 90,
        });
    };
    await page.route('**/app.js*', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: 'window.ui=createGameUI({send:()=>{},playerAvatarUrl:()=>null,showToast:console.warn});',
      }),
    );
    await page.goto(url);
    const render = (s) =>
      page.evaluate(async (s) => {
        ui.update(s, true);
        await document.fonts.ready;
      }, s);
    await render(lobby);
    assert.equal(await page.locator('.person').count(), 16);
    assert.equal(await page.locator('.person small').count(), 1);
    await shot('lobby');
    for (const [width, height] of [
      [375, 812],
      [320, 568],
      [844, 390],
      [568, 320],
      [1366, 768],
    ]) {
      await page.setViewportSize({ width, height });
      for (const state of [mayor, night, day]) {
        await render(state);
        const info = await page.evaluate(() => {
          const q = (s) => document.querySelector(s);
          const rect = (s) => q(s).getBoundingClientRect();
          const sc = q('.board-list');
          const top = rect('.task').top,
            first = rect('.person').top;
          const last = q('.person:last-child');
          sc.scrollTop = sc.scrollHeight;
          return {
            pinned: rect('.task').top === top,
            moved: first - rect('.person').top,
            height: sc.clientHeight,
            visible: last.getBoundingClientRect().bottom <= sc.getBoundingClientRect().bottom + 1,
            fits:
              rect('footer').bottom <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth,
            gap: rect('footer').top - rect('.board-head .section').bottom,
            bot: /\bBot\b/.test(sc.innerText),
            statusSize: q('.ready')?.offsetWidth || 0,
          };
        });
        const label = width + '-' + state.phase;
        await shot(label);
        assert.ok(
          info.pinned &&
            !info.bot &&
            info.statusSize <= 8 &&
            info.height >= 60 &&
            info.visible &&
            info.fits &&
            info.gap >= -1 &&
            (width > 900 || info.moved > 0),
          label + JSON.stringify(info),
        );
        await page.locator('.person:enabled').last().click({ timeout: 2500 });
        assert.ok(await page.locator('[data-a=commit]').isEnabled());
        assert.ok(
          await page.evaluate(() => {
            const sc = document.querySelector('.board-list');
            const selected = document.querySelector('.person.marked').getBoundingClientRect();
            return selected.bottom <= sc.getBoundingClientRect().bottom + 1;
          }),
          label + ' selected target stays visible',
        );
        if (state.phase === 'day') {
          await page.locator('[data-a=summary]').click({ timeout: 2000 });
          assert.match(await page.locator('.sheet').innerText(), /ziyaretçi/);
          await page.locator('.sheet [data-a=close]').click();
        }
      }
      console.log('PASS pinned board ' + width + 'x' + height);
    }

    await page.unroute('**/app.js*');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(url);
    for (const [key, mode] of [
      ['attack_strike', 'attack_strike'],
      ['revive_combo', 'died_murder'],
      ['morning_bam', 'morning_bam'],
      ['doctor_heal', 'doctor_heal'],
      ['wizard_cast', 'wizard_cast'],
      ['police_arrest', 'police_arrest'],
    ]) {
      await page.evaluate((k) => window.__playVampirDemo(k), key);
      await page.waitForSelector('.mode-' + mode + ':not(.hidden)', { timeout: 9000 });
      await page.waitForTimeout(750);
      const painted = await page.evaluate(() => {
        const c = document.getElementById('event-fx-canvas');
        return c
          .getContext('2d')
          .getImageData(0, 0, c.width, c.height)
          .data.some((n) => n > 0);
      });
      await shot(key);
      assert.ok(painted, mode);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => window.__playVampirDemo('attack_strike'));
    await page.waitForTimeout(150);
    assert.ok(
      await page.evaluate(() => {
        const c = document.getElementById('event-fx-canvas');
        return !c
          .getContext('2d')
          .getImageData(0, 0, c.width, c.height)
          .data.some((n) => n > 0);
      }),
      'Reduced motion leaves the scene still',
    );
    assert.deepEqual(errors, []);
    console.log('PASS six animated scenes');
  } finally {
    await browser.close();
    server.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
