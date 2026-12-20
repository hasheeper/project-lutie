import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

// Use real Web Audio and a short PCM fixture. Hold the HTTP response until the
// context has actually suspended, including the natural rotation callback.
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const url = 'http://127.0.0.1:' + server.httpServer.address().port;
  await page.route('**/probe.html', route => route.fulfill({ contentType: 'text/html', body: '<button>start</button>' }));
  await page.goto(url + '/probe.html');
  await page.locator('button').click();
  await page.evaluate(async () => {
    const { MusicDeck } = await import('/src/audio/dsp/music-deck.ts');
    const { createPlaybackContext } = await import('/src/audio/core/playback-context.ts');
    const Native = AudioContext;
    window.AudioContext = class extends Native {
      constructor(options) {
        if (options?.sampleRate) throw Error('unsupported');
        super();
      }
    };
    const fallback = createPlaybackContext();
    await fallback.close();
    window.AudioContext = Native;
    const ctx = createPlaybackContext();
    const engine = {
      ctx, buses: { bgm: ctx.createGain() }, get ready() { return ctx.state === 'running'; },
      clock: { at(_, fn) { window.rotate = fn; return () => { window.rotate = undefined; }; } },
      setBgmWet() {},
    };
    engine.buses.bgm.connect(ctx.destination);
    await ctx.resume();
    window.deck = new MusicDeck(engine, new URL('/probe/', location.href));
    window.sync = (overlay = 'none') => deck.sync({ base: 'window', overlay, cycle: 2 }, 0.1);
  });
  const pcm = Buffer.alloc(44 + 8000 * 2 * 60);
  pcm.write('RIFF');
  pcm.writeUInt32LE(pcm.length - 8, 4);
  pcm.write('WAVEfmt ', 8);
  for (const [offset, value] of [[16, 16], [24, 8000], [28, 16000], [40, pcm.length - 44]]) pcm.writeUInt32LE(value, offset);
  for (const [offset, value] of [[20, 1], [22, 1], [32, 2], [34, 16]]) pcm.writeUInt16LE(value, offset);
  pcm.write('data', 36);
  const pending = new Map();
  await page.route('**/probe/music/**', route => {
    const slug = route.request().url().split('/').pop().split('.')[0];
    pending.get(slug)(route);
  });
  async function hold(slug, trigger) {
    const route = new Promise(resolve => pending.set(slug, resolve));
    await page.evaluate(trigger);
    return await route;
  }
  async function release(route, slug) {
    await page.evaluate(() => deck.engine.ctx.suspend());
    await route.fulfill({ body: pcm, contentType: 'audio/wav' });
    await page.waitForFunction(() => !deck.loading.size);
    const actual = await page.evaluate(() => ({
      state: deck.engine.ctx.state, track: deck.active.slug, fading: deck.fading.size, pending: deck.pendingTrackSlug,
    }));
    assert.equal(actual.state, 'suspended');
    assert.equal(actual.track, slug);
    assert.equal(actual.pending, '');
    assert.ok(actual.fading <= 1);
    await page.evaluate(() => deck.engine.ctx.resume());
    await page.waitForFunction(() => deck.active && !deck.fading.size && deck.active.gain.gain.value > 0.99);
    assert.equal(await page.evaluate(() => deck.state.slug), slug);
    console.log('resumed', slug);
  }
  await release(await hold('window-sleep', () => sync()), 'window-sleep');
  await release(await hold('terminal-quiet-ocean', () => sync('terminal')), 'terminal-quiet-ocean');
  await release(await hold('window-reverie', () => sync()), 'window-reverie');
  await release(await hold('window-growing-up', () => deck.next(0.1)), 'window-growing-up');
  await page.evaluate(() => deck.active.source.stop());
  await page.waitForFunction(() => !!window.rotate);
  await release(await hold('window-sleep', () => rotate()), 'window-sleep');
  const late = await hold('terminal-quiet-ocean', () => sync('terminal'));
  const latest = await hold('window-reverie', () => sync());
  await page.evaluate(() => deck.engine.ctx.suspend());
  await latest.fulfill({ body: pcm, contentType: 'audio/wav' });
  await page.waitForFunction(() => deck.currentTrack === 'window-reverie');
  await release(late, 'window-reverie');
  await page.evaluate(() => deck.stop(0.1));
  await page.waitForFunction(() => !deck.active && !deck.fading.size && !deck.loading.size);
  await page.evaluate(() => { deck.dispose(); return deck.engine.ctx.close(); });
} finally {
  await browser.close();
  await server.close();
}

