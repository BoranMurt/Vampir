// Optional real-browser regression test. Requires playwright-core and Google Chrome.
// All traffic stays on a temporary loopback server. No production rooms are created.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { createVampirServer } = require('../server');
const path = require('node:path');
const { server, rooms } = createVampirServer();
const errors = [];
const tap = (p, a) =>
  p
    .locator('[data-a="' + a + '"]')
    .last()
    .click();
const wait = (p, selector) => p.waitForSelector(selector, { timeout: 25000 });
const shot = async (p, id) => {
  if (process.env.KG_SHOTS)
    await p.screenshot({ path: path.join(process.env.KG_SHOTS, 'real-' + id + '.jpg'), quality: 90 });
};
async function run() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  });
  const all = await Promise.all(
    [
      [390, 844],
      [320, 640],
      [430, 932],
      [1366, 768],
    ].map(async ([width, height], i) => {
      const p = await browser.newPage({
        viewport: { width, height },
        hasTouch: i < 3,
        isMobile: i < 3,
        reducedMotion: i === 1 ? 'reduce' : 'no-preference',
      });
      p.setDefaultTimeout(4500);
      p.on('pageerror', (e) => {
        errors.push(String(e));
        console.error('page error', e);
      });
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.status() + ':' + r.url());
      });
      return p;
    }),
  );
  const [host, guest] = all;
  try {
    await host.goto(url);
    await wait(host, '[data-a=create]');
    await host.waitForTimeout(500);
    await shot(host, 'menu');
    await tap(host, 'guide');
    await tap(host, 'filter:bad');
    assert.equal(await host.locator('.roles button').count(), 5);
    await tap(host, 'detail:vampir');
    await tap(host, 'close');
    await tap(host, 'back');
    await tap(host, 'create');
    await tap(host, 'avatar');
    await tap(host, 'animal:4');
    await wait(host, '.entry-photo');
    await host.fill('#input-name', 'Boran');
    await host.click('#btn-submit-entry');
    await wait(host, '#lobby-room-code');
    const room = [...rooms.values()][0];
    const names = ['Boran', 'Mina', 'Kerem', 'Leyla'];
    for (let i = 1; i < 4; i++) {
      const p = all[i];
      await p.goto(url + '/?room=' + room.code);
      await p.fill('#input-name', names[i]);
      await p.click('#btn-submit-entry');
      await wait(p, '[data-a=ready]');
      await tap(p, 'ready');
    }
    const players = room.getPlayerList();
    assert.equal(players.length, 4);
    assert.ok(players[0].photo);
    await tap(host, 'bot');
    await wait(host, '.person:nth-child(5)');
    await host.locator('.person').last().click();
    await tap(host, 'kick');
    await tap(host, 'remove');
    await host.waitForFunction(() => document.querySelectorAll('.person').length === 4);
    await tap(guest, 'chat');
    await guest.fill('#message', 'Merhaba <abc>');
    await guest.press('#message', 'Enter');
    await tap(host, 'chat');
    await host.getByText('Merhaba <abc>').waitFor();
    await tap(host, 'close');
    await tap(guest, 'close');
    await tap(host, 'config');
    await tap(host, 'balance');
    await tap(host, 'pool');
    for (let id of ['doktor', 'avci', 'gozcu']) await tap(host, 'adjust:' + id + ':1');
    await tap(host, 'group:bad');
    await tap(host, 'adjust:vampir:1');
    await tap(host, 'close');
    await tap(host, 'rules');
    await host.fill('[data-rule=cardBonusSec]', '0');
    await host.press('[data-rule=cardBonusSec]', 'Tab');
    await tap(host, 'toggle:showVotesPublicly');
    await tap(host, 'config');
    await tap(host, 'lobby');
    assert.equal(room.settings.cardBonusSec, 0);
    assert.equal(room.settings.showVotesPublicly, false);
    for (let id of ['doktor', 'avci', 'gozcu', 'vampir']) assert.equal(room.settings.fixedRoles[id], 1);
    await guest.reload();
    await wait(guest, '[data-a=ready]');
    assert.equal(room.players.size, 4);
    await tap(guest, 'overview');
    assert.ok((await guest.locator('.inside').innerText()).includes('Doktor'));
    await tap(guest, 'close');
    await host.waitForTimeout(400);
    await shot(host, 'lobby');
    console.log('PASS lobby, avatar, guide, invite, chat, reconnect, fixed roles and settings');
    const sequence = [];
    await host.exposeFunction('markStage', (s) => sequence.push(s));
    await host.evaluate(() => {
      const el = document.getElementById('event-stage');
      new MutationObserver(() => {
        let mode = [...el.classList].find((x) => x.startsWith('mode-'));
        if (mode && !el.classList.contains('hidden')) window.markStage(mode);
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    });
    await tap(host, 'start');
    await wait(host, '.mode-role_reveal:not(.hidden)');
    await host.waitForTimeout(1300);
    await shot(host, 'role');
    await shot(guest, 'smallrole');
    const settle = async (phase) => {
      await Promise.all(
        all.map((p) =>
          p.waitForSelector('body[data-phase=' + phase + '] #event-stage.hidden', {
            state: 'attached',
            timeout: 30000,
          }),
        ),
      );
      console.log('phase', phase);
    };
    await settle('mayor');
    await tap(guest, 'votes');
    await wait(guest, '.sheet');
    await tap(guest, 'close');
    const select = async (p, id) => {
      await tap(p, 'pick:' + id);
      await tap(p, 'commit');
    };
    await Promise.all(all.map((p) => select(p, players[0].id)));
    await wait(host, '.mode-mayor_elected:not(.hidden)');
    await host.waitForTimeout(900);
    await shot(host, 'mayor');
    await settle('night');
    assert.equal(room.mayorId, players[0].id);
    const index = (r) => players.findIndex((p) => p.role === r),
      player = (r) => players[index(r)],
      client = (r) => all[index(r)];
    await tap(host, 'myrole');
    await tap(host, 'hide');
    await tap(host, 'myrole');
    await tap(host, 'show');
    await tap(client('vampir'), 'pick:' + player('avci').id);
    await host.waitForTimeout(450);
    await shot(host, 'night');
    await shot(all[3], 'desktop');
    await tap(client('vampir'), 'commit');
    await select(client('avci'), player('vampir').id);
    await select(client('doktor'), player('avci').id);
    await tap(client('gozcu'), 'pass');
    await tap(client('gozcu'), 'skip');
    await settle('day');
    assert.equal(room.getAlivePlayers().length, 4);
    assert.equal(await guest.locator('[data-a=votes]').count(), 0);
    await tap(guest, 'journal');
    await tap(guest, 'tab:log');
    await tap(guest, 'close');
    await shot(host, 'day');
    await Promise.all(
      players.map((person, i) =>
        person.role === 'vampir'
          ? tap(all[i], 'pass').then(() => tap(all[i], 'skip'))
          : select(all[i], player('vampir').id),
      ),
    );
    await settle('ended');
    assert.equal(room.winner.team, 'good');
    await shot(host, 'end');
    assert.equal(await host.locator('.results button').count(), 4);
    assert.equal(await guest.locator('[data-a=restart]').count(), 0);
    await tap(host, 'restart');
    await wait(guest, '[data-a=ready]');
    console.log([...new Set(sequence)]);
    for (let mode of [
      'role_reveal',
      'mayor_intro',
      'mayor_elected',
      'night',
      'suspense',
      'morning_safe',
      'lynch',
      'saved_doctor',
    ])
      assert.ok(sequence.includes('mode-' + mode), mode);
    assert.deepEqual(errors, []);
    console.log('PASS 4 real browser sessions and automatic scenes');
  } catch (e) {
    await shot(host, 'error');
    await shot(guest, 'error2');
    throw e;
  } finally {
    await browser.close();
    server.close();
  }
}
run()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
