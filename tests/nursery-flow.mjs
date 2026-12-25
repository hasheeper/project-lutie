// Browser regression for shaping, the first encounter and lookback. Run after npm run build.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createGame, keys } from '../src/browser/store-v3.ts';
import { playSample } from '../prototype/js/v3-play-samples.js';

const server = await preview({ base: '/project-lutie/', logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/project-lutie/prototype/?preview=nursery`;
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const messages = [];
  page.on('pageerror', error => messages.push(error.message));
  page.on('console', entry => {
    if (['warning', 'error'].includes(entry.type())) messages.push(entry.text());
  });
  const open = async (mode, extra = '') => {
    await page.goto(base + '&mode=' + mode + extra, { waitUntil: 'domcontentloaded' });
    await page.locator('.nursery__near').waitFor();
  };
  const button = name => page.getByRole('button', { name, exact: true });
  const click = name => button(name).click();
  const dial = name => page.getByRole('slider', { name });
  const cores = page.locator('.nursery__cores button');
  const selected = page.locator('.nursery__cores [aria-pressed="true"]');
  const impressions = () => page.locator('[data-impression]').evaluateAll(items =>
    items.map(item => item.dataset.impression).sort());
  const checkBubble = async (key, choices) => {
    const film = await page.locator(`[data-impression="${key}"] > canvas`).elementHandle();
    await page.waitForFunction(canvas => Number(canvas.parentNode.style.opacity) > .89, film);
    for (const choice of choices) {
      await choice.click();
      // A replay can reset the clock on click and dim the film one frame later.
      const stable = await film.evaluate(canvas => new Promise(resolve => requestAnimationFrame(() => {
        resolve(canvas.isConnected && Number(canvas.parentNode.style.opacity) > .89);
      })));
      assert.ok(stable, key + ' bubble should keep floating through reselection');
    }
    await film.dispose();
  };
  const checkPanel = async () => {
    const state = await page.locator('.nursery--flow').evaluate(root => {
      const labels = [...root.querySelectorAll('[aria-label], [aria-valuetext], [title]')];
      return {
        offset: [root.scrollLeft, root.scrollTop],
        copy: [root.innerText, ...labels.map(el => [el.ariaLabel, el.ariaValueText, el.title].join(' '))].join(' '),
      };
    });
    assert.deepEqual(state.offset, [0, 0]);
    assert.doesNotMatch(state.copy, /[0-9a-z%％]/i);
  };

  // Empty-cabinet NG+ still permits shaping and skip.
  await open('ngplus', '&empty=1');
  assert.equal(await cores.count(), 0);
  assert.match(await page.getByRole('status').innerText(), /还没有晶核/);
  await checkBubble('bed', [page.getByText('深湾玄武砾', { exact: true })]);
  await click('继续');
  assert.equal(await page.locator('.nursery__choices button').count(), 3);
  assert.ok(await button('继续').isDisabled());
  await click('磨圆浅滩砾');
  await checkBubble('decor', [button('磨圆浅滩砾'), button('低鸣小铜环')]);
  await click('跳过');
  await click('回望生态缸');
  await button('继续归档').waitFor();
  assert.equal(await page.locator('.nursery__seal').count(), 0);
  assert.deepEqual(await impressions(), []);

  await open('ngplus');
  assert.equal(await cores.count(), 5);
  await cores.first().click();
  assert.equal(await selected.count(), 1);
  assert.deepEqual(await impressions(), ['bed']);
  await cores.first().click();
  assert.equal(await selected.count(), 0);
  assert.deepEqual(await impressions(), ['bed']);
  await cores.first().click();
  await click('返回归档');
  await click('开启下一次观察');
  assert.equal(await selected.count(), 0);
  await click('切换界面缩放');
  await page.waitForFunction(() => window.Lutie.Audio.sound?.engine.ready);
  await page.evaluate(() => {
    // Observe accepted voices after a real gesture unlocked the preview.
    const sound = window.Lutie.Audio.sound;
    const trigger = sound.trigger;
    window.voices = [];
    sound.trigger = (id, ...args) => {
      const voice = trigger(id, ...args);
      if (voice) window.voices.push(id);
      return voice;
    };
  });
  const cue = id => page.waitForFunction(name => window.voices.includes(name), id);
  await cores.first().click();
  await cue('nursery.submerge');
  await cores.nth(1).click();
  await click('下一架');
  await click('小棱镜');
  await click('八音盒');
  assert.match(await page.getByRole('status').innerText(), /放满/);
  assert.equal(await selected.count(), 1);
  await click('上一架');
  assert.equal(await selected.count(), 2);
  await checkPanel();
  await click('继续');
  assert.equal(await page.locator('.nursery__choices button').count(), 5);
  await click('木壳发条八音盒');
  await checkPanel();
  await click('继续');
  assert.equal(await page.locator('.nursery__dial[inert]').count(), 2);
  await click('暖灯浅滩水');
  await cue('nursery.drop');
  await checkPanel();
  await click('用这支，开始调谐');
  await dial('流度').press('End');
  await cue('nursery.dial.tick');
  assert.match(await page.getByRole('status').innerText(), /收紧/);
  assert.equal(await dial('照度').getAttribute('aria-valuenow'), '0');
  await click('偏柔敏');
  await dial('照度').press('ArrowLeft');
  assert.equal(await dial('流度').getAttribute('aria-valuenow'), '26');
  await click('试一次');
  await checkPanel();
  await click('上一步');
  assert.equal(await button('暖灯浅滩水').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await impressions(), ['bed', 'decor', 'sample']);
  await click('用这支，开始调谐');
  assert.equal(await dial('流度').getAttribute('aria-valuenow'), '26');
  await click('确认定型 · 偏柔敏');
  await click('重新调谐');
  await click('致密');
  await click('确认定型 · 致密');
  await checkPanel();
  await click('隔玻璃轻敲两下');
  await button('带她去观察舱').waitFor();
  const orbCenterX = () => page.locator('.nursery__orb').evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.left + r.width / 2;
  });
  const atResponse = await orbCenterX();
  await page.waitForTimeout(2400);
  const afterGlide = await orbCenterX();
  assert.ok(afterGlide < atResponse - 18, `expected open-water glide left after right knock (${atResponse} -> ${afterGlide})`);
  const complete = ['bed', 'decor', 'gesture', 'sample', 'tuning'];
  assert.deepEqual(await impressions(), complete);
  assert.equal(await button('回望生态缸').count(), 0);
  await click('带她去观察舱');
  await button('回望生态缸').waitFor();
  const voices = await page.evaluate(() => window.voices.splice(0));
  for (const [id, count] of [['nursery.drop', 1], ['world.pane.tap', 2], ['nursery.hatch', 1]]) {
    assert.equal(voices.filter(name => name === id).length, count, id);
  }
  assert.ok(voices.includes('nursery.orb.bloop'));

  await click('回望生态缸');
  await button('继续归档').waitFor();
  assert.equal(await dial('流度').getAttribute('aria-valuenow'), '100');
  assert.equal(await page.locator('.nursery__seal').count(), 1);
  assert.deepEqual(await impressions(), complete);
  await page.evaluate(() => { window.before = document.querySelector('.nursery__orb').toDataURL(); });
  await dial('流度').press('Home');
  await dial('照度').press('End');
  const box = await page.locator('.nursery__near').boundingBox();
  await page.mouse.click(box.x + box.width * .414, box.y + box.height * .438);
  await cue('world.pane.tap');
  await cue('nursery.dial.tick');
  await page.waitForTimeout(420);
  assert.ok(await page.evaluate(() => window.before === document.querySelector('.nursery__orb').toDataURL()));
  assert.ok(!await page.evaluate(() => window.voices.includes('nursery.orb.bloop')));
  await click('继续归档');
  await click('再次回望');
  assert.equal(await dial('流度').getAttribute('aria-valuenow'), '100');
  assert.equal(await page.evaluate(() => localStorage.length), 0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open('ngplus', '&empty=1');
  await click('继续');
  await click('低鸣小铜环');
  await click('继续');
  for (const sample of ['暖灯浅滩水','静湾回水','深井培养液','远海潮汐样']) await click(sample);
  assert.deepEqual(await impressions(), ['bed', 'decor', 'sample']);
  await click('用这支，开始调谐');
  await click('确认定型 · 均衡');
  const glass = await page.locator('.nursery__near').boundingBox();
  const x = glass.x + glass.width * .414, y = glass.y + glass.height * .438;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 110, y);
  await page.mouse.up();
  await page.mouse.click(x, y);
  await page.mouse.click(x + 115, y);
  await page.waitForTimeout(3200);
  assert.match(await page.getByRole('status').innerText(), /探出头/);
  assert.equal(await button('带她去观察舱').count(), 0);
  await page.mouse.dblclick(x, y, {delay: 80});
  await click('再试一次');
  assert.deepEqual(await impressions(), ['bed', 'decor', 'sample', 'tuning']);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(550);
  await page.mouse.up();
  await button('再试一次').waitFor();
  assert.match(await page.getByRole('status').innerText(), /掌影/);
  await click('再试一次');
  await click('拧暖左侧灯');
  await button('再试一次').waitFor();
  assert.match(await page.getByRole('status').innerText(), /暖光/);
  await click('再试一次');
  await button('什么也不做，静静看着').press('Enter');
  await button('再试一次').waitFor();
  assert.match(await page.getByRole('status').innerText(), /先靠/);
  assert.deepEqual(await impressions(), ['bed', 'decor', 'gesture', 'sample', 'tuning']);
  await click('带她去观察舱');
  await click('回望生态缸');
  await button('继续归档').waitFor();
  assert.deepEqual(messages, []);

  // The production title must hand off a sealed observation without writing
  // the next run until the player has actually confirmed their encounter.
  const archived = createGame({ initial: playSample('cradle').initial });
  archived.saveNow();
  const saved = JSON.parse(archived.exportBackup()).core;
  const title = await browser.newPage({ reducedMotion: 'reduce', hasTouch: true });
  title.on('pageerror', error => messages.push(error.message));
  await title.addInitScript(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key: keys.core, saved });
  const readRun = () => title.evaluate(key => JSON.parse(localStorage.getItem(key)).run, keys.core);
  const select = name => title.getByRole('button', { name, exact: true }).click();
  await title.goto(base.split('?')[0], { waitUntil: 'domcontentloaded' });
  await title.locator('[data-title-action="new"]').click();
  await title.locator('.nursery__near').waitFor();
  assert.equal(await title.locator('#stage[data-nursery-covered]').count(), 1);
  assert.equal(await title.locator('#mapEntry').isVisible(), false);
  assert.equal((await readRun()).runIndex, saved.run.runIndex);
  await select('继续');
  await select('低鸣小铜环');
  await select('继续');
  await select('静湾回水');
  await select('用这支，开始调谐');
  await select('偏致密');
  await select('确认定型 · 偏致密');
  const pane = await title.locator('.nursery__near').boundingBox();
  const tap = () => title.touchscreen.tap(pane.x + pane.width * .4, pane.y + pane.height * .4);
  await tap();
  await tap();
  await title.getByText('带她去观察舱').waitFor();
  assert.equal((await readRun()).runIndex, saved.run.runIndex);
  await select('带她去观察舱');
  await title.locator('.nursery-layer').waitFor({state:'detached'});
  assert.equal(await title.locator('#stage[data-nursery-covered]').count(), 0);
  assert.equal(await title.locator('#mapEntry').isVisible(), true);
  const run = await readRun();
  assert.equal(run.runIndex, saved.run.runIndex + 1);
  assert.deepEqual(run.nurseryTank, { version:2, substrate:'white', decorId:'ring', sampleId:'bay', flow:.75, lumen:.25, firstGesture:'knock' });
  assert.equal(await title.evaluate(() => document.activeElement.id), 'mapEntry');
  assert.deepEqual(messages, []);
  console.log('PASS nursery · cabinet, skip, five stages, linked dials, gestures, audio, reduced motion and lookback');
} finally {
  await browser.close();
  await server.close();
}
