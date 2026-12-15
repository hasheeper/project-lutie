// Run against the production bundle after npm run build.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { commitAction, playScene, setBeat, startNewRun } from '../src/game/engine-v3.ts';
import { defaults } from '../src/browser/preferences.ts';
import { keys } from '../src/browser/store-v3.ts';

const directory = 'test-results/frontend-closure/theatre';
const server = await preview({ base: '/project-lutie/', logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/project-lutie/prototype/?skipTitle=1';
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] : [],
});

async function checkRoom(width, height, room) {
  const reduced = width === 1280;
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
  const state = setBeat(playScene(commitAction(startNewRun(), { kind: 'room', room })), 1);
  assert.equal(state.run.phase, 'theatre');
  await page.addInitScript(({ core, settings, keys }) => {
    if (!localStorage.getItem(keys.core)) {
      localStorage.setItem(keys.core, JSON.stringify(core));
      localStorage.setItem(keys.settings, JSON.stringify(settings));
    }
  }, { core: { ...state, savedAt: Date.now() }, settings: { ...defaults, dwell: 1 }, keys });

  const auto = page.locator('[data-dialog-auto]');
  const rail = page.getByRole('group', { name: '剧场控制' });
  const log = page.locator('.dialog-backlog');
  const hidden = page.locator('.dialog-restore[open]');
  const shot = name => page.screenshot({ path: directory + '/' + width + 'x' + height + '-' + room + '-' + name + '.png' });
  // Idle bubbles keep bobbing. Touch their live centre and verify the hit target.
  async function tapBubble(locator) {
    const point = await locator.evaluate(el => {
      const rect = el.getBoundingClientRect(), x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      return { x, y, hit: el.contains(document.elementFromPoint(x, y)) };
    });
    assert.ok(point.hit);
    await page.mouse.click(point.x, point.y);
  }
  const cursor = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).run.turn, keys.core);
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await rail.waitFor();
    await page.waitForFunction(() => document.querySelector('.lutie--live') && !Lutie.Passage.busy(), null, { timeout: 30000 });
    if (room !== 'pool') await page.waitForFunction(() => document.querySelector('#stage').hasAttribute('data-art'));
    assert.deepEqual(await rail.getByRole('button').allTextContents().then(names => names.map(name => name.trim())), ['回看','自动','隐屏']);
    const geometry = await rail.evaluate(el => {
      const rect = el.getBoundingClientRect(), dialog = document.querySelector('#dialog'), box = dialog.getBoundingClientRect();
      const text = document.querySelector('#whisper').getBoundingClientRect();
      const tag = document.querySelector('.w-dialog__tag').getBoundingClientRect();
      return { above: rect.bottom <= text.top, inside: rect.right <= box.right && rect.left >= tag.right, visible: rect.top >= 0,
        w: dialog.offsetWidth, h: dialog.offsetHeight, x: getComputedStyle(document.querySelector('#whisper')).left,
        y: getComputedStyle(document.querySelector('#whisper')).top, blur: getComputedStyle(el).backdropFilter };
    });
    assert.ok(geometry.above && geometry.inside && geometry.visible, JSON.stringify(geometry));
    assert.equal(geometry.blur, 'none');
    if (room !== 'pool') assert.deepEqual([geometry.w, geometry.h, geometry.x, geometry.y], [856, 164, '59px', '55px']);
    await shot('rail');

    const before = await cursor();
    const checkAudio = reduced && room === 'living';
    if (checkAudio) {
      await page.keyboard.press('x');
      await page.waitForFunction(() => Lutie.Audio.sound?.engine.ready);
      await page.evaluate(() => {
        const sound = Lutie.Audio.sound, trigger = sound.trigger;
        window.dialogPresses = 0;
        sound.trigger = (...args) => {
          if (args[0] === 'ui.gel.down') window.dialogPresses++;
          return trigger(...args);
        };
      });
    }
    await rail.getByRole('button', { name: '回看' }).click();
    await log.waitFor();
    assert.deepEqual(await log.locator('[data-speaker]').evaluateAll(rows => rows.map(row => row.dataset.speaker)), ['inner', 'lutie']);
    assert.equal(await log.evaluate(el => getComputedStyle(el).backdropFilter), 'none');
    await page.waitForFunction(()=>['#dialog','#choices','.dialog-tools'].every(s=>Number(getComputedStyle(document.querySelector(s)).opacity)===0));
    const {columns, ...veil} = await log.evaluate(el => {
      const rect = el.getBoundingClientRect(), stageRect = document.querySelector('#stage').getBoundingClientRect();
      const stageBox = el.querySelector('.dialog-backlog__stage').getBoundingClientRect();
      const row = el.querySelector('[data-speaker="inner"]');
      const fills = ['left', 'top', 'width', 'height'].every(k => Math.abs(rect[k] - stageRect[k]) < 1)
        && stageBox.top >= stageRect.top && stageBox.bottom <= stageRect.bottom
        && stageBox.left >= stageRect.left && stageBox.right <= stageRect.right;
      return {fills,
        radius:getComputedStyle(el).borderRadius,quoteBar:getComputedStyle(row).borderLeftWidth,
        font:getComputedStyle(row).fontStyle,columns:getComputedStyle(row).gridTemplateColumns,caption:row.querySelector('small').textContent};
    });
    assert.deepEqual(veil,{fills:true,radius:'0px',quoteBar:'0px',font:'normal',caption:'—'});
    assert.match(columns,/^112px /);
    assert.equal(await log.locator('canvas,kbd').count(),0);
    await log.locator('[data-speaker="inner"]').click();
    assert.ok(await log.isVisible());
    await shot('log');
    await page.keyboard.press('l');
    await log.waitFor({ state: 'hidden' });
    if (checkAudio) assert.equal(await page.evaluate(() => window.dialogPresses), 2);
    assert.equal(await rail.getByRole('button', { name: '回看' }).evaluate(el => el === document.activeElement), true);

    const dialog = await page.locator('#dialog').boundingBox();
    const x = dialog.x + dialog.width / 2, y = dialog.y + dialog.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -90);
    await log.waitFor();
    await page.mouse.click(12, 12);
    await log.waitFor({ state: 'hidden' });

    await rail.getByRole('button', { name: '自动' }).click();
    assert.equal(await auto.getAttribute('aria-pressed'), 'true');
    assert.equal(await auto.evaluate(el => getComputedStyle(el).getPropertyValue('--auto-dwell')), '6000ms');
    assert.equal(await auto.evaluate(el => getComputedStyle(el, '::after').animationName), reduced ? 'none' : 'dialog-dwell');
    await page.keyboard.press('h');
    await hidden.waitFor();
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.hud__reach')).opacity) === 0);
    assert.equal(await auto.evaluate(el => el.classList.contains('is-counting')), false);
    await shot('hidden');
    await page.mouse.click(x, y);
    await hidden.waitFor({ state: 'hidden' });
    assert.deepEqual(await cursor(), before);
    await page.keyboard.press('a');

    await page.mouse.click(x, y, { button: 'right' });
    await hidden.waitFor();
    await page.mouse.click(x, y, { button: 'right' });
    await hidden.waitFor({ state: 'hidden' });
    assert.deepEqual(await cursor(), before);
    for (const key of ['Space', 'Escape', 'h']) {
      await page.keyboard.press('h');
      await hidden.waitFor();
      await page.keyboard.press(key);
      await hidden.waitFor({ state: 'hidden' });
      assert.deepEqual(await cursor(), before);
    }

    if (room === 'living') {
      await page.keyboard.press('s');
      const folio = page.locator('#saveFolio');
      await folio.waitFor();
      assert.equal(await folio.getAttribute('data-mode'), 'save');
      await folio.getByRole('button', { name: '封存留影 01' }).click();
      await page.locator('#actionConfirm [data-answer="accept"]').click();
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key) || '[]').length === 1, keys.slots);
      const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key))[0].state.run.turn, keys.slots);
      assert.deepEqual(saved, before);
      await page.keyboard.press('Escape');
      await rail.waitFor();
      assert.deepEqual(await cursor(), before);
    }

    // An active timer and its light restart together when the setting changes.
    await page.keyboard.press('a');
    await page.evaluate(() => Lutie.store.set('dwellMs', 180));
    await page.waitForFunction(() => Lutie.Theatre.phase() === 'choice');
    assert.equal(await auto.getAttribute('aria-pressed'), 'false');
    assert.equal(await auto.isDisabled(), true);
    const choice = page.locator('#choices button').first();
    const choiceBox = await choice.boundingBox();
    await page.keyboard.press('h');
    await page.mouse.click(choiceBox.x + choiceBox.width / 2, choiceBox.y + choiceBox.height / 2);
    await hidden.waitFor({ state: 'hidden' });
    assert.equal((await cursor()).choice, null);
    if (room === 'living') {
      const choiceCursor = await cursor();
      await tapBubble(page.locator('#folioEntry'));
      await page.locator('#stage[data-mode="folio"] #saveFolio[data-mode="save"]').waitFor();
      assert.deepEqual(await cursor(), choiceCursor);
      await page.keyboard.press('Escape');
      await choice.waitFor();
      assert.equal((await cursor()).choice, null);
    }
    await tapBubble(choice);
    await page.keyboard.press('l');
    await log.waitFor();
    assert.equal(await log.locator('[data-speaker="choice"]').count(), 1);
    assert.ok((await log.locator('[data-speaker="choice"]').textContent()).includes(await choice.locator('.choice__text').textContent()));
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
    console.log(width + 'x' + height, room, 'rail, log, auto, hide, choice and cursor passed');
  } catch (error) {
    const context = await page.evaluate(() => ({
      stage: { ...document.querySelector('#stage')?.dataset }, portrait: document.querySelector('.lutie')?.className,
      focus: document.activeElement?.outerHTML.slice(0, 160),
    }));
    throw new Error(`${width}×${height} ${room}: ${JSON.stringify({ errors, context })}`, { cause: error });
  } finally { await page.close(); }
}

try {
  await mkdir(directory, { recursive: true });
  for (const [w, h] of [[1600, 900], [1280, 720]]) {
    for (const room of ['living', 'pool', 'support']) await checkRoom(w, h, room);
  }
} finally { await browser.close(); await server.close(); }
