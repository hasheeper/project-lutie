import assert from 'node:assert/strict';
import { StaticContentProvider } from '../src/game/providers.ts';
import {
  applyChoice, attachScript, commitAction, contextFor, enterWebStep, finishWebStep,
  nodeName, observationSummary, setBeat, settleSlice, startNewRun, withWeb,
} from '../src/game/state.ts';
import { previewWeb } from '../src/game/web-preview.ts';
import { acceptConfirmation, finishSeason, openJournal, performPlay, playerReady, snapshot } from './player.mjs';

// Create the first 31 dated memories with the ordinary rules, then install the
// peak graph. Leaving pudding unshielded lets the next season demonstrate its loss.
async function sixthYearSave() {
  let state = startNewRun();
  const provider = new StaticContentProvider();
  while (state.slice < 32) {
    state = commitAction(state, 'pool');
    const script = await provider.generateSlice(contextFor(state));
    state = applyChoice(setBeat(attachScript(state, script), 2), 0);
    state = finishWebStep(enterWebStep(settleSlice(state)));
  }
  const { web } = previewWeb(state, 'stress');
  return withWeb(state, { ...web, ambientSats: web.ambientSats.filter(s => s.hostId !== 'pudding') });
}

export async function checkDecay(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1536, height: 1024 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  const web = page.locator('#web');
  const map = page.locator('#mapEntry');
  const summary = page.getByRole('dialog', { name: '本轮观测汇总' });

  try {
    await page.goto(url + 'prototype/', { waitUntil: 'domcontentloaded' });
    const seed = await sixthYearSave();
    await page.evaluate(value => localStorage.setItem('lutie.game.progress', JSON.stringify(value)), seed);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await playerReady(page);
    let state = await snapshot(page);
    assert.equal(state.history.length, 31);
    for (let slice = 32; slice <= 42; slice++) {
      assert.equal(state.slice, slice);
      const cap = Math.max(25, 100 - 15 * (slice - 32));
      assert.equal(state.vitals.hydCap, cap);
      assert.equal(state.vitals.pressCap, cap);
      await map.click();
      if (slice < 42) assert.equal(await page.locator('[data-map-action="open-outing"]').isDisabled(), slice >= 33);
      const zones = page.locator('.callout[data-zone]');
      const closed = await zones.evaluateAll(list => list.filter(el => el.getAttribute('aria-disabled') === 'true')
        .map(el => Number(el.dataset.zone)).sort());
      assert.deepEqual(closed, [1, 2, 3].filter(zone => slice >= 37 - zone));
      if (slice >= 36) assert.match(await page.locator('.cslot-brief-foot').innerText(), /仅余 01 水域/);
      const lookback = page.locator('[data-map-action="lookback"]');
      if (slice === 42) {
        await lookback.press('Enter');
        await acceptConfirmation(page);
      } else {
        assert.equal(await lookback.count(), 0);
        await page.locator('.callout[data-zone="0"]').press('Enter');
        await page.locator('[data-map-action="enter-room"]').click();
      }
      await page.locator('#stage[data-scene="prelude"]').waitFor();
      await page.locator('#dialog').click();
      await page.waitForFunction(() => Lutie.Theatre.phase() === 'act');
      if (slice === 34) assert.match(await page.locator('#whisper').innerText(), /甜水/);
      if (slice === 42) assert.match(await page.locator('#whisper').innerText(), /二十公斤.*轻如一捧水/);
      state = await performPlay(page);
      if (slice === 34) assert.equal(state.turn.script.id, 'wane-pudding');
      if (slice === 42) assert.ok(state.caseRecalled);
      if (slice >= 33) {
        assert.ok([3, 4].includes(state.web.extinguishedThisSlice.length));
        assert.ok(state.web.extinguishedThisSlice.every(id => !state.web.litNodes.includes(id)));
        assert.equal(state.vitals.basePress, Math.min(state.web.litNodes.length, cap));
      }
      await openJournal(page);
      if (slice >= 33) {
        await page.waitForFunction(s => document.getElementById('web').dataset.decaySlice === String(s), slice);
        assert.equal(await web.locator('[data-state="extinguished"]').count(), state.web.extinguishedNodes.length);
        if (slice === 33) {
          const stats = await page.evaluate(() => Lutie.Web.stats().decay);
          assert.ok(stats.playing && stats.leaves > 0 && stats.links > 0);
          assert.equal(stats.nodes, state.web.extinguishedThisSlice.length);
          await page.locator('#web[data-decay-state="seen"]').waitFor();
          await page.reload({ waitUntil: 'domcontentloaded' });
          await playerReady(page);
          await page.locator('#web[aria-hidden="false"][data-decay-state="seen"]').waitFor();
        }
      }
      state = await finishSeason(page);
      assert.deepEqual(errors, []);
    }
    assert.equal(state.phase, 'summary');
    assert.equal(state.history.length, 42);
    const report = observationSummary(state);
    const checkReport = async () => {
      await summary.waitFor();
      assert.equal(await summary.locator('[data-stat="years"]').innerText(), '8');
      assert.equal(await summary.locator('[data-stat="snapshots"]').innerText(), String(state.snapshots.length));
      assert.equal(await summary.locator('[data-record="minds"]').innerText(), report.minds.map(nodeName).join('、') || '本轮未觉醒心智。');
      assert.equal(await summary.locator('[data-record="survivors"]').innerText(), report.survivors.map(nodeName).join('、') || '星点已全部熄灭。');
      assert.doesNotMatch(await summary.innerText(), /切面\s*\d|\/\s*42|SLICE\s+42/);
      assert.deepEqual(await summary.locator('blockquote').allTextContents(), report.snapshots.map(m => '「' + m.quote + '」'));
    };
    await checkReport();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await playerReady(page);
    await checkReport();
    await page.keyboard.press('Escape');
    assert.ok(await summary.isVisible());
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'restartRun');
    await page.keyboard.press('Enter');
    await acceptConfirmation(page);
    await summary.waitFor({ state: 'hidden' });
    const { savedAt, ...fresh } = await snapshot(page);
    assert.deepEqual(fresh, startNewRun());
    assert.ok(savedAt > 0);
    await page.goto(url + 'prototype/?preview=decay-web&demo=0');
    await web.locator('.web__decay').waitFor();
    assert.match(await web.locator('.web__decay').innerText(), /布丁/);
    await page.goto(url + 'prototype/?preview=summary&demo=0');
    await summary.waitFor();
    assert.equal(await summary.locator('[data-stat="years"]').innerText(), '8');
    assert.match(await summary.locator('figcaption').last().innerText(), /水/);
    await page.locator('#restartRun').click();
    await acceptConfirmation(page);
    assert.deepEqual(await snapshot(page), { ...fresh, savedAt });
    assert.deepEqual(errors, []);
    console.log('PASS M4 · S32–42, map closures, leaf animation, lost word, case recall, saved summary and fresh start');
  } finally { await page.close(); }
}
