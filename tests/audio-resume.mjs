// Production browser test. Use AUDIO_STRESS=1 for twenty real 30 s sleeps.
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ base: '/project-lutie/', logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
try {
  await page.addInitScript(() => {
    const logs = window.trace = { contexts: 0, sources: new Set(), states: [], visibility: [] };
    const create = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 60) {
        logs.sources.add(this);
        this.addEventListener('ended', () => logs.sources.delete(this), { once: true });
      }
      return create.apply(this, args);
    };
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args);
        logs.contexts++;
        this.addEventListener('statechange', () => logs.states.push(this.state));
      }
    };
    document.addEventListener('visibilitychange', () => logs.visibility.push([document.hidden, document.visibilityState]));
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/project-lutie/prototype/`);
  await page.locator('[data-title-action="enter"]').click();
  await page.locator('#openingSkip').click();
  await page.waitForFunction(() => !Lutie.Passage.busy() && Lutie.Audio.sound?.bgmState?.slotKey === 'window'
    && Lutie.Audio.sound.currentBgm.startsWith('window-') && trace.sources.size === 1);
  const state = () => page.evaluate(() => {
    const { ctx, wet, outputFade } = Lutie.Audio.sound.engine;
    return { contexts: trace.contexts, state: ctx.state, sampleRate: ctx.sampleRate, track: Lutie.Audio.sound.currentBgm,
      sources: [...trace.sources].map(s => [s.playbackRate.value, s.detune.value]), gain: outputFade.gain.value, wet: wet.gain.value };
  });
  const stable = async (wet) => {
    await page.waitForFunction(target => Math.abs(Lutie.Audio.sound.engine.wet.gain.value - target) < 0.01, wet, { timeout: 4000 });
    const s = await state();
    assert.equal(s.sampleRate, 48000);
    assert.equal(s.contexts, 1);
    assert.equal(s.state, 'running');
    assert.deepEqual(s.sources, [[1, 0]]);
    assert.ok(s.gain > 0.99);
    return s;
  };
  const hide = hidden => page.evaluate(value => {
    Object.defineProperty(document, 'hidden', { value, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  for (const wet of [0, 0.82]) {
    if (wet) await page.keyboard.press('v');
    await stable(wet);
    for (const key of ['Control+v', 'Meta+v', 'Alt+v']) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => Lutie.Audio.sound.snapshots.modulators.has('sense_lutie')), !!wet);
    }
    await page.evaluate(() => {
      for (const init of [{ repeat: true }, { isComposing: true }])
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'V', ...init }));
      for (const tag of ['input', 'textarea', 'div']) {
        const el = document.body.appendChild(document.createElement(tag));
        if (tag === 'div') el.contentEditable = 'true';
        el.focus();
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'v', bubbles: true }));
        el.remove();
      }
    });
    assert.equal(await page.evaluate(() => Lutie.Audio.sound.snapshots.modulators.has('sense_lutie')), !!wet);
    const initial = await stable(wet);
    await page.evaluate(() => Lutie.Audio.sound.engine.ctx.suspend());
    await page.mouse.click(300, 455);
    await page.waitForFunction(() => Lutie.Audio.sound.engine.ready);
    await wait(180);
    console.log('gesture', await stable(wet));
    const stress = process.env.AUDIO_STRESS === '1';
    for (const ms of stress ? [60, 250, 30000] : [60, 250]) {
      const repeats = stress ? 10 : 1;
      for (let i = 0; i < repeats; i++) {
        await hide(true);
        await wait(ms);
        if (ms > 195) await page.waitForFunction(() => Lutie.Audio.sound.engine.ctx.state === 'suspended');
        await hide(false);
        await page.waitForFunction(() => Lutie.Audio.sound.engine.ready);
        await wait(190);
        const restored = await stable(wet);
        assert.equal(restored.track, initial.track);
      }
      console.log({ ms, repeats, wet, restored: await state() });
    }
  }
  await page.keyboard.press('Escape');
  await stable(0);
  console.log(await page.evaluate(() => ({ visibility: trace.visibility.length, states: trace.states.length })));
} finally {
  await browser.close();
  await server.close();
}

