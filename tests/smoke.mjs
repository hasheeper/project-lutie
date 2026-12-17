// Historical V2 browser suite. The current V3 smoke command is defined in package.json.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { checkOuting } from './outing-smoke.mjs';
import { checkDecay } from './decay-smoke.mjs';
import { checkWeb } from './web-smoke.mjs';
import { checkSlice } from './slice-smoke.mjs';

const output = 'test-results/smoke';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] : [],
});

async function checkSite(base) {
  const server = await preview({ base, logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
  const url = `http://127.0.0.1:${server.httpServer.address().port}${base}`;
  const page = await browser.newPage({ viewport: { width: 1536, height: 1024 } });
  const errors = [];
  const workGate = Promise.withResolvers();
  const portraitRequests = [];
  page.on('request', request => {
    if (request.url().includes('portrait-transparent')) portraitRequests.push(request.url());
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', request => errors.push(`${request.failure()?.errorText} ${request.url()}`));
  const capture = async name => {
    if (base === '/') await page.screenshot({ path: `${output}/${name}.png` });
  };
  const waitForRig = () => page.locator('.lutie--live .lutie__rig canvas').first()
    .waitFor({ state: 'visible', timeout: 60_000 });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('lutie.game.progress')));
  try {
    await checkSlice(browser, url);
    if (base === '/') {
      await checkWeb(browser, url);
      await checkOuting(browser, url);
      await checkDecay(browser, url);
    }
    await page.goto(url + 'design-studio/');
    await page.getByText('3D 模型就绪', { exact: true }).waitFor();
    assert.ok(await page.locator('#canvas-host canvas').evaluate(canvas => canvas.getContext('webgl2')?.drawingBufferWidth > 0));
    await capture('studio');
    if (base !== '/') {
      await page.evaluate(() => localStorage.setItem('lutie.game.progress', '{broken'));
    }
    const workManifest = '**/works/lutie/koma-work.json';
    await page.route(workManifest, async route => {
      await workGate.promise;
      await route.continue();
    }, { times: 1 });
    await Promise.all([page.waitForRequest(workManifest), page.goto(url)]);
    await page.waitForURL(url + 'prototype/');
    assert.equal(await page.locator('.lutie img').count(), 0);
    assert.equal(await page.locator('.lutie').isVisible(), false);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.curtain')).opacity === '0');
    await capture('loading');
    workGate.resolve();
    await waitForRig();
    assert.deepEqual(portraitRequests, []);
    assert.equal(await page.locator('#webEntry.has-news, .web__node[aria-label^="鼓点"]').count(), 0);
    await capture('observation');
    const moodBeforeKnock = await page.locator('#stage').getAttribute('data-mood');
    await page.mouse.click(810, 470);
    await page.locator('#webEntry.has-news').waitFor();
    assert.equal(await page.locator('.tap').last().locator('i').count(), 3);
    assert.equal(await page.locator('#stage').getAttribute('data-mood'), moodBeforeKnock);
    const pulse = page.getByRole('button', { name: /^鼓点 Pulse/, includeHidden: true });
    const number = await pulse.locator('.web__cap').textContent();
    await capture('knock');
    await page.mouse.click(810, 470);
    assert.equal(await pulse.locator('.web__cap').textContent(), number);
    const knocked = await saved();
    assert.equal(knocked.version, 2);
    assert.equal(knocked.slice, 1);
    assert.equal(knocked.cycle, 1);
    assert.equal(knocked.web.litNodes.filter(id => id === 'pulse').length, 1);
    assert.deepEqual(knocked.web.pendingReveal, ['pulse']);
    await page.reload();
    await waitForRig();
    assert.equal(await page.locator('#webEntry.has-news').count(), 1);
    assert.equal(await page.locator('.tap').count(), 0);
    assert.equal(await page.locator('#stage').getAttribute('data-mood'), 'calm');
    await page.locator('#webEntry').click({ force: true });
    await page.locator('#web[aria-hidden="false"]').waitFor();
    await page.waitForFunction(() => {
      const node = document.querySelector('.web__node[aria-label^="鼓点"]');
      return node?.style.transform && !node.classList.contains('is-pending');
    });
    assert.equal(await page.locator('#webEntry.has-news').count(), 0);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.web__canvas')).opacity === '1');
    await capture('web');
    assert.deepEqual((await saved()).web.pendingReveal, []);

    // The existing keyboard controls let a player connect two moving nodes.
    for (const name of [/^水 Water,/, /^玻璃 Glass,/]) {
      await page.getByRole('button', { name }).press('Enter');
    }
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('lutie.game.progress')).web.links
      .some(edge => edge.from === 'water' && edge.to === 'glass'));
    const before = await saved();
    assert.equal(before.web.links.filter(edge => edge.from === 'water' && edge.to === 'glass').length, 1);
    const counts = await page.locator('.web__count').evaluateAll(els => els.map(el => el.dataset.level));
    await page.reload();
    await waitForRig();
    assert.equal(await page.locator('#webEntry.has-news, .tap').count(), 0);
    assert.equal(await pulse.locator('.web__cap').textContent(), number);
    assert.deepEqual(await page.locator('.web__count').evaluateAll(els => els.map(el => el.dataset.level)), counts);
    assert.deepEqual(await saved(), before);
    await page.locator('#webEntry').click({ force: true });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.web__canvas')).opacity === '1');
    assert.equal(await page.getByRole('radio', { name: /^(YUMA|LUTIE)$/ }).count(), 0);
    await capture('restored');
    await page.locator('[data-console-tab="map"]').press('Enter');
    const map = page.locator('#map.has-model[aria-hidden="false"] .map__canvas');
    await map.waitFor({ state: 'visible' });
    assert.ok(await map.evaluate(canvas => canvas.getContext('webgl2')?.drawingBufferWidth > 0));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.map__lines')).opacity === '1');
    await capture('map');
    await page.locator('#consoleBack').press('Enter');

    const settings = page.locator('#sysEntry');
    const sheet = page.locator('#sheet');
    const tab = name => sheet.getByRole('tab', { name });
    const slider = name => sheet.getByRole('slider', { name });
    const radio = (group, name) => sheet.getByRole('radiogroup', { name: group }).getByRole('radio', { name });
    await settings.click({ force: true });
    await sheet.locator('.page.is-on[aria-label="音频"]').waitFor();
    assert.equal(await tab('音频 AUDIO').getAttribute('aria-selected'), 'true');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.sheet__pages')).opacity === '1');
    await capture('system-audio');
    await slider('主音量').press('ArrowLeft');
    assert.equal(await slider('主音量').getAttribute('aria-valuetext'), '75 %');

    await tab('显示 DISPLAY').press('Enter');
    const caustics = slider('水面焦散');
    await caustics.press('Home');
    assert.equal(await caustics.getAttribute('aria-valuenow'), '0');
    assert.equal(await page.locator('#stage').evaluate(el => el.style.getPropertyValue('--fx-caustics')), '0.000');
    // Press the water channel itself to move the drop to its midpoint.
    await caustics.click();
    assert.ok(Math.abs(Number(await caustics.getAttribute('aria-valuenow')) - 50) <= 2);
    await radio('扫描光栅', '关闭').click();
    assert.equal(await page.locator('#stage').getAttribute('data-raster'), 'off');
    await page.waitForFunction(() => {
      const canvas = document.querySelector('.page.is-on .level__liquid');
      return canvas?.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((v, i) => i % 4 === 3 && v > 0);
    });
    const bead = sheet.getByRole('radiogroup', { name: '扫描光栅' }).locator('.lobes__bead');
    await bead.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
    await capture('system-display');

    await tab('文本 TEXT').press('Enter');
    await slider('停留时长').press('End');
    assert.equal(await slider('停留时长').getAttribute('aria-valuetext'), '6.0 S');
    await tab('音频 AUDIO').press('Enter');
    assert.equal(await slider('主音量').getAttribute('aria-valuenow'), '75');
    await tab('存档 SAVE').press('Enter');
    assert.equal(await slider('记录间隔').getAttribute('aria-valuetext'), '10 MIN');
    const pausedAt = await saved();
    await radio('自动记录', '关闭').click();
    await page.keyboard.press('Escape');
    assert.equal(await settings.getAttribute('aria-expanded'), 'false');

    const dial = page.locator('#dial');
    const light = Number(await dial.getAttribute('aria-valuenow'));
    await dial.press('ArrowLeft');
    assert.equal(Number(await dial.getAttribute('aria-valuenow')), Math.max(0, light - 5));
    await page.locator('#webEntry').press('Enter');
    for (const id of ['pain', 'glass']) await page.locator(`.web__node[data-concept="${id}"]`).press('Enter');
    await page.locator('.web-budget.is-empty').waitFor();
    assert.deepEqual(await saved(), pausedAt);
    await page.locator('#consoleBack').press('Enter');

    await settings.click({ force: true });
    assert.equal(await tab('存档 SAVE').getAttribute('aria-selected'), 'true');
    assert.equal(await radio('自动记录', '关闭').getAttribute('aria-checked'), 'true');
    await radio('自动记录', '开启').click();
    const remembered = await saved();
    assert.deepEqual(remembered.web.pendingReveal, pausedAt.web.pendingReveal);
    assert.deepEqual(remembered.web.links.slice(0, -1), pausedAt.web.links);
    assert.ok(remembered.web.links.some(edge => edge.from === 'pain' && edge.to === 'glass'));
    await page.reload();
    await waitForRig();
    assert.deepEqual(await saved(), remembered);
    assert.equal(await page.locator('#webEntry.has-news').count(), 0);

    assert.deepEqual(portraitRequests, []);
    await page.keyboard.press('v');
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#senseSelf');
      return canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3] > 0;
    });
    assert.equal(portraitRequests.length, 1);
    await page.keyboard.press('v');
    for (const room of ['living', 'dining', 'support']) {
      const response = await page.request.get(url + 'references/game-hud/shore-' + room + '.png');
      assert.equal(response.status(), 200);
      assert.match(response.headers()['content-type'], /image\/png/);
    }
    assert.deepEqual(errors, []);
    console.log(`PASS ${base} · loading, live rig, knock, WEB, pending/seen reload, system controls and save toggle, map, studio, sense · 0 errors`);
  } catch (error) {
    console.error(base, page.url(), errors);
    throw error;
  } finally {
    workGate.resolve();
    await page.close();
    await server.close();
  }
}

try {
  for (const base of ['/', '/project-lutie/']) await checkSite(base);
} finally {
  await browser.close();
}
