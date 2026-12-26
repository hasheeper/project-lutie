// Browser regression for shaping, the first encounter and lookback. Run after npm run build.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createGame, keys } from '../src/browser/store-v3.ts';
import { playSample } from '../prototype/js/v3-play-samples.js';

const server = await preview({ base: '/project-lutie/', logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/project-lutie/prototype/?preview=nursery`;
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] : [],
});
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
  const click = async name => {
    await button(name).click();
    await page.locator('.nursery--flow.is-changing').waitFor({ state: 'detached' });
  };
  const dial = name => page.getByRole('slider', { name });
  const temperature = name => page.getByRole('radio', { name });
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
  let anchors, noteTop;
  const checkPanel = async () => {
    const state = await page.locator('.nursery--flow').evaluate(root => {
      const panel = root.querySelector('.nursery__panel');
      const top = selector => Math.round(panel.querySelector(selector).getBoundingClientRect().top);
      // Only the tuning instrument should expose numbers. Check the rest of
      // the copy, including archived crystal names and accessibility labels.
      const copy = root.cloneNode(true);
      copy.querySelectorAll('[data-reading]').forEach(el => el.remove());
      copy.querySelector('.nursery__balance')?.removeAttribute('aria-valuetext');
      const labels = [...copy.querySelectorAll('[aria-label], [aria-valuetext], [title]')];
      const body = panel.querySelector('.nursery__body');
      return {
        anchors: [top('h1'), top('.nursery__nav')],
        noteTop: panel.querySelector('.nursery__note')?.offsetTop,
        overflow: body.scrollHeight - body.clientHeight,
        offset: [root.scrollLeft, root.scrollTop],
        copy: [copy.textContent, ...labels.map(el => [el.ariaLabel, el.ariaValueText, el.title].join(' '))].join(' '),
      };
    });
    anchors ??= state.anchors;
    assert.deepEqual(state.anchors, anchors);
    if (state.noteTop !== undefined) {
      noteTop ??= state.noteTop;
      assert.equal(state.noteTop, noteTop, 'the note must keep its position between stages');
    }
    assert.equal(state.overflow, 0, 'step content must clear the navigation sill');
    assert.deepEqual(state.offset, [0, 0]);
    assert.doesNotMatch(state.copy, /[0-9a-z%％]/i);
  };

  // Empty-cabinet NG+ still permits shaping and skip.
  await open('ngplus', '&empty=1');
  for (const name of ['返回归档', '跳过']) {
    assert.equal(await button(name).innerText(), '');
    assert.equal(await button(name).locator('svg').count(), 1);
  }
  assert.equal(await cores.count(), 0);
  assert.match(await page.getByRole('status').innerText(), /还没有晶核/);
  await checkBubble('bed', [page.getByText('深湾玄武砾', { exact: true })]);
  await click('继续');
  assert.equal(await page.locator('.nursery__choices button').count(), 3);
  assert.equal(await page.locator('.nursery__pages').count(), 0);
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
  assert.equal(await cores.locator('.ether-well [data-specimen]').count(), 5);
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
  assert.match(await page.getByRole('status').innerText(), /曲子慢下来了/);
  await checkPanel();
  await click('继续');
  assert.equal(await page.locator('.nursery__dial[inert]').count(), 2);
  const effects = await page.locator('.nursery__choices small').evaluateAll(rows =>
    rows.map(row => row.scrollWidth <= row.clientWidth && row.textContent === row.parentElement.getAttribute('aria-description')));
  assert.deepEqual(effects, [true, true, true, true]);
  await click('暖灯浅滩水');
  await cue('nursery.drop');
  await checkPanel();
  await click('开始调谐');
  const readings = () => page.locator('[data-reading]').allTextContents();
  assert.ok(await temperature('恒温').isChecked());
  await temperature('微凉').click();
  assert.match(await page.getByRole('status').innerText(), /先缩了一下/);
  await temperature('微凉').press('ArrowRight');
  await temperature('恒温').press('ArrowRight');
  assert.ok(await temperature('微暖').isChecked());
  assert.match(await page.getByRole('status').innerText(), /多待了一会儿/);
  await checkPanel();
  assert.deepEqual(await readings(), ['50', '50', '如常', '如常']);
  await dial('流度').press('ArrowRight');
  assert.deepEqual(await readings(), ['51', '49', '−0.3%', '+0.16%']);
  assert.equal(await page.locator('.nursery__trial b').textContent(), '偏致密');
  assert.equal(await page.locator('[data-stop][aria-pressed="true"]').count(), 0);
  assert.equal(await dial('调谐体质').inputValue(), '49');
  await dial('调谐体质').press('ArrowRight');
  assert.deepEqual(await readings(), ['50', '50', '如常', '如常']);
  const arc = await dial('调谐体质').boundingBox();
  const point = (x, y) => [arc.x + x * arc.width / 360, arc.y + y * arc.height / 196];
  await page.mouse.move(...point(180, 26));
  await page.mouse.down();
  await page.mouse.move(...point(82, 66), { steps: 5 });
  await page.mouse.up();
  assert.deepEqual(await readings(), ['75', '25', '−7.5%', '+4%']);
  assert.equal(await button('偏致密').getAttribute('aria-pressed'), 'true');
  await dial('流度').press('End');
  await cue('nursery.dial.tick');
  assert.match(await page.getByRole('status').innerText(), /收紧/);
  assert.equal(await dial('照度').getAttribute('aria-valuenow'), '0');
  await click('偏柔敏');
  await dial('照度').press('ArrowLeft');
  assert.equal(await dial('流度').getAttribute('aria-valuenow'), '26');
  await click('试一次回流');
  await page.locator('[data-phase="stimulus"]').waitFor();
  assert.deepEqual(await readings(), ['26', '74', '+7.2%', '−4.8%']);
  await checkPanel();
  await click('上一步');
  assert.equal(await button('暖灯浅滩水').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await impressions(), ['bed', 'decor', 'sample']);
  await click('开始调谐');
  assert.equal(await dial('流度').getAttribute('aria-valuenow'), '26');
  assert.ok(await temperature('微暖').isChecked());
  await click('确认定型 · 偏柔敏');
  await click('重新调谐');
  assert.ok(await temperature('微暖').isChecked());
  await temperature('恒温').click();
  await click('致密');
  await click('确认定型 · 致密');
  await checkPanel();
  await click('轻敲两下玻璃');
  await button('带她去观察舱').waitFor();
  await checkPanel();
  const portrait = page.locator('.nursery__portrait canvas');
  assert.ok(await portrait.evaluate(canvas => {
    const {data} = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    return data.some((channel, index) => index % 4 === 3 && channel > 128);
  }), 'the first encounter should leave a visible portrait');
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
  const paneX = box.x + box.width * .414, paneY = box.y + box.height * .438;
  await page.mouse.dblclick(paneX, paneY, { delay:115 });
  await cue('world.pane.tap');
  await cue('nursery.dial.tick');
  await page.mouse.down();
  await page.waitForTimeout(575);
  await page.mouse.up();
  await click('拧暖左侧灯');
  await page.locator('.nursery__lamplight').waitFor();
  await page.waitForTimeout(420);
  assert.ok(await page.evaluate(() => window.before === document.querySelector('.nursery__orb').toDataURL()));
  const quiet = await page.evaluate(() => window.voices);
  assert.equal(quiet.filter(id => id === 'world.pane.tap').length, 2);
  assert.ok(!quiet.includes('nursery.orb.bloop') && !quiet.includes('nursery.hatch'));
  await page.locator('.nursery__lamplight').waitFor({state:'detached'});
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
  await click('开始调谐');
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
  assert.match(await page.getByRole('status').innerText(), /贴到玻璃/);
  const beforeFollow = await portrait.boundingBox();
  await page.keyboard.press('ArrowRight');
  await page.getByText(/跟了过来/).waitFor();
  assert.deepEqual(await portrait.boundingBox(), beforeFollow);
  await click('再试一次');
  await click('拧暖左侧灯');
  await button('再试一次').waitFor();
  assert.match(await page.getByRole('status').innerText(), /追着灯光/);
  await click('再试一次');
  await button('静静看着她').press('Enter');
  await button('再试一次').waitFor();
  assert.match(await page.getByRole('status').innerText(), /先凑过来/);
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
  const title = await browser.newPage({ reducedMotion: 'no-preference', hasTouch: true });
  title.on('pageerror', error => messages.push(error.message));
  await title.addInitScript(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key: keys.core, saved });
  const readRun = () => title.evaluate(key => JSON.parse(localStorage.getItem(key)).run, keys.core);
  const select = name => title.getByRole('button', { name, exact: true }).click();
  await title.goto(base.split('?')[0], { waitUntil: 'domcontentloaded' });
  await title.locator('[data-title-action="new"]').click();
  // A saved finale enters on the close view. The tank must finish pulling
  // back before the first sand input and before the folio is released.
  const camera = () => title.waitForFunction(() =>
    document.querySelector('.nursery-layer[inert] .nursery__plate')?.getAnimations()
      .some(animation => animation.effect.getKeyframes().some(frame => frame.transform?.includes('scale('))));
  await camera();
  await title.locator('.nursery-layer:not([inert])').getByRole('heading', { name: '铺底与埋核' }).waitFor();
  assert.equal(await title.locator('#stage[data-nursery-covered]').count(), 1);
  assert.equal(await title.locator('#mapEntry').isVisible(), false);
  assert.equal((await readRun()).runIndex, saved.run.runIndex);
  await select('继续');
  await select('低鸣小铜环');
  await select('继续');
  await select('静湾回水');
  await select('开始调谐');
  await title.getByRole('radio', {name:'微凉'}).click();
  await select('柔敏');
  await title.waitForTimeout(1300);
  await select('偏致密');
  await title.getByText(/又探出头来/).waitFor();
  await select('确认定型 · 偏致密');
  await title.getByRole('heading', { name: '打个招呼' }).waitFor();
  const pane = await title.locator('.nursery__near').boundingBox();
  const tap = () => title.touchscreen.tap(pane.x + pane.width * .4, pane.y + pane.height * .4);
  await tap();
  await tap();
  await title.getByText('带她去观察舱').waitFor();
  assert.equal((await readRun()).runIndex, saved.run.runIndex);
  await select('再敲一下');
  await select('带她去观察舱');
  await camera();
  await title.locator('.nursery-layer').waitFor({state:'detached'});
  assert.equal(await title.locator('#stage[data-nursery-covered]').count(), 0);
  assert.equal(await title.locator('#mapEntry').isVisible(), true);
  const run = await readRun();
  assert.equal(run.runIndex, saved.run.runIndex + 1);
  assert.deepEqual(run.nurseryMemory.trace, {touched:true, absorbed:true, answered:true, lightReturn:true});
  assert.deepEqual(run.nurseryTank, { version:2, substrate:'white', decorId:'ring', sampleId:'bay', flow:.75, lumen:.25, firstGesture:'knock', temperature:19 });
  assert.equal(await title.evaluate(() => document.activeElement.id), 'mapEntry');
  assert.deepEqual(messages, []);
  await title.close();
  // Exercise the full live game after the isolated, fully unlocked archive.
  await page.setViewportSize({width:960,height:720});
  await page.goto(base.split('?')[0] + '?preview=v3-play&scenario=nursery', {waitUntil:'domcontentloaded'});
  const current = () => page.evaluate(() => JSON.parse(window.Lutie.V3Preview.inspect().save).run);
  await click('继续');
  const currentPage = page.locator('.nursery__pages [aria-current="page"]');
  assert.ok(await button('上一页旧物').isDisabled());
  for (let shelf = 0; shelf < 4; shelf++) {
    assert.equal(await currentPage.getAttribute('aria-label'), '第' + '一二三四'[shelf] + '页');
    assert.equal(await page.locator('.nursery__choices button').count(), 5);
    if (shelf < 3) await click('下一页旧物');
  }
  assert.ok(await button('下一页旧物').isDisabled());
  await click('上一页旧物');
  await button('第二页').press('Enter');
  assert.equal(await page.locator('.nursery__choices button:focus-visible').count(), 1);
  await click('木壳发条八音盒');
  await click('第四页');
  assert.equal(await page.locator('.nursery__choices button:focus').count(), 0);
  assert.match(await page.locator('.nursery__note').innerText(), /已选「木壳发条八音盒」/);
  await click('第二页');
  assert.equal(await button('木壳发条八音盒').getAttribute('aria-pressed'), 'true');
  await click('继续');
  await click('远海潮汐样');
  await click('开始调谐');
  await click('确认定型 · 均衡');
  await click('轻敲两下玻璃');
  await click('再敲一下');
  await click('带她去观察舱');
  await page.locator('.nursery-layer').waitFor({state:'detached'});
  const born = await current();
  assert.deepEqual(born.nurseryMemory.trace, {touched:true, absorbed:true, answered:true});
  assert.equal(born.items[0].room, 'office');
  assert.equal(born.nurseryMemory.impression.word, '越来越慢');
  await page.mouse.click(260,310);
  await page.waitForFunction(() => JSON.parse(window.Lutie.V3Preview.inspect().save).run.nurseryMemory.echo === 'lutie');
  assert.equal(await page.locator('#whisperDock').isVisible(), false);
  await page.locator('#whisperDock').waitFor({ state: 'visible' });
  await page.locator('#mapEntry').press('Enter');
  await page.locator('.cslot-room-cue').filter({hasText:'一长一短'}).waitFor();
  assert.equal(await page.locator('.cslot-room-poem').count(), 0);
  assert.equal(await page.locator('.cslot-room-cue').getAttribute('title'), '窗外第三点光');
  assert.doesNotMatch(await page.locator('.cslot-room-cue').innerText(), /窗外第三点光/);
  assert.equal(await page.locator('.cslot-room-cue .ico--sense-ether').count(), 1);
  assert.equal(await page.locator('.cslot-room-cue').evaluate(el => getComputedStyle(el).borderStyle), 'none');
  const enter = async () => {
    await page.locator('[data-map-action="enter-room"]').click();
    await page.locator('[data-answer="accept"]').click();
    await page.waitForFunction(() => window.Lutie.Theatre.phase() === 'prelude' && !window.Lutie.Passage.busy());
  };
  const stepTo = async phase => {
    for (let step = 0; step < 18; step++) {
      if (await page.evaluate(() => window.Lutie.Theatre.phase()) === phase) return;
      await page.locator('#dialog').press('Enter');
      await page.waitForTimeout(215);
    }
    assert.fail('unreached phase ' + phase);
  };
  await enter();
  await stepTo('choice');
  assert.deepEqual(await page.locator('.choice').allInnerTexts(), ['照着她的节奏敲', '把长短换个顺序']);
  await page.locator('.choice').first().click();
  await stepTo('settle');
  assert.equal((await current()).nurseryMemory.confirmedAt, 5);
  assert.ok(!(await current()).recognitions?.length);
  await stepTo('idle');
  await click('完成本季观测');
  await page.waitForFunction(() => window.Lutie.V3Preview.inspect().slice === 6 && !window.Lutie.Passage.busy());
  await page.locator('#mapEntry').press('Enter');
  await page.locator('.callout[data-zone="1"]').click();
  await button('木壳发条八音盒').last().click();
  await enter();
  await stepTo('choice');
  await page.locator('.choice').filter({hasText:'告诉她这件东西的名字'}).click();
  await stepTo('settle');
  assert.equal((await current()).recognitions[0].templateId, 'music-box');
  await page.goto(base.split('?')[0] + '?preview=v3-play&scenario=nursery', {waitUntil:'domcontentloaded'});
  await click('继续');
  await click('磨圆浅滩砾');
  await click('继续');
  await click('深井培养液');
  await click('开始调谐');
  await temperature('微暖').click();
  await click('柔敏');
  await page.waitForTimeout(650);
  await click('均衡');
  await page.getByText(/又探出头来/).waitFor();
  await click('确认定型 · 均衡');
  await click('重新调谐');
  await click('确认定型 · 均衡');
  await click('把手贴在玻璃上');
  await button('带她去观察舱').waitFor();
  const tank = await page.locator('.nursery__near').boundingBox();
  await page.mouse.move(tank.x + tank.width * .33, tank.y + tank.height * .45);
  await page.mouse.down();
  await page.mouse.move(tank.x + tank.width * .44, tank.y + tank.height * .45, {steps:12});
  await page.mouse.up();
  await page.getByText(/跟了过来/).waitFor();
  assert.equal(await button('轻敲玻璃').count(), 0);
  await click('带她去观察舱');
  await page.locator('.nursery-layer').waitFor({state:'detached'});
  assert.equal((await current()).nurseryTank.temperature, 21);
  assert.deepEqual((await current()).nurseryMemory.trace, {touched:true, absorbed:true, answered:true, followed:true});
  await page.mouse.move(260, 310);
  await page.mouse.down();
  await page.waitForTimeout(550);
  await page.mouse.up();
  await page.waitForFunction(() => JSON.parse(window.Lutie.V3Preview.inspect().save).run.nurseryMemory.echo === 'player');
  assert.deepEqual(messages, []);
  console.log('PASS nursery · cabinet, five stages, temperature, light return, palm, lookback, glass echo, meeting and teaching');
} finally {
  await browser.close();
  await server.close();
}
