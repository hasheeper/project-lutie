import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const target = process.env.KOMA_STUDIO_URL;
const server = target
  ? null
  : await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server?.listen();
const url = target ?? 'http://127.0.0.1:' + server.httpServer.address().port + '/design-studio/sound/';
const browser = await chromium.launch();
const directory = 'test-results/koma-sound';
try {
  await mkdir(directory, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1520, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (entry) => {
    if (entry.type() === 'error') errors.push(entry.text());
  });
  await page.goto(url);
  await page.locator('#power').click();
  await page.waitForFunction(() =>
    document.querySelector('#backend').textContent.includes('Dattorro Worklet'),
  );
  await page.locator('#bed').click();
  const heat = page.getByRole('slider', { name: '暖度', exact: true });
  await heat.focus();
  await heat.press('ArrowRight');
  assert.equal(Number(await heat.inputValue()), 0.73);
  const knob = await heat.locator('..').boundingBox();
  await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2);
  await page.mouse.down();
  await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2 - 14, { steps: 6 });
  await page.mouse.up();
  assert.equal(Number(await heat.inputValue()), 0.83);
  await page.locator('#pressure').selectOption('.74');
  await page.locator('#scene').selectOption('terminal');
  await page.locator('#view').click();
  const pad = await page.locator('#pad').boundingBox();
  await page.mouse.move(pad.x + 12, pad.y + 24);
  await page.mouse.down();
  await page.mouse.move(pad.x + pad.width * 0.72, pad.y + 24, { steps: 9 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: directory + '/studio.png', fullPage: true });
  await page.mouse.up();
  await page.locator('#bed').click();
  for (const [button, suffix] of [
    ['export', 'json'],
    ['download', 'wav'],
  ]) {
    const pending = page.waitForEvent('download');
    await page.locator('#' + button).click();
    const file = await pending;
    assert.ok(file.suggestedFilename().endsWith('.' + suffix));
    assert.equal(await file.failure(), null);
    const bytes = await readFile(await file.path());
    if (suffix === 'json') assert.equal(JSON.parse(bytes).schemaVersion, 1);
    else {
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
      assert.equal(bytes.readUInt32LE(40), bytes.length - 44);
    }
  }
  const rows = await page.evaluate(async () => {
    const { runAudit } = await import('/src/audio/index.ts');
    return runAudit();
  });
  await writeFile(directory + '/measurements.json', JSON.stringify(rows, null, 2) + '\n');
  console.table(
    rows.map((r) => ({
      id: r.id,
      peak: r.peakDb.toFixed(2),
      DC: r.dc.toExponential(2),
      tail: r.tailDb.toFixed(1),
      '1–4k %': (100 * r.fatigue).toFixed(2),
      'warm %': (100 * r.warm).toFixed(2),
      'silence %': (100 * r.silence).toFixed(1),
      'high %': (100 * r.high).toFixed(3),
      notes: r.notes ?? '',
      invalid: r.bad,
      pass: r.passed,
    })),
  );
  assert.deepEqual(errors, []);
  assert.ok(rows.every((r) => r.mode === 'Dattorro Worklet'));
  assert.deepEqual(
    rows.filter((r) => !r.passed).map((r) => r.id),
    [],
  );
  const pct = (value) => (100 * value).toFixed(2);
  const reportLines = [
    '# Koma Sound v0.1 声学体检',
    '',
    '44.1 kHz 双声道。以 2048 点 Hann 窗、50% 重叠计算频段功率。留白为 50 ms 帧 RMS ≤ −48 dBFS 的时长比。DC 取两个声道均值绝对值中的较大值。',
    '',
    '| 配方 | 秒 | Peak dBFS | DC 绝对值 | 末 50 ms RMS dBFS | 1–4 kHz % | 120–450 Hz % | >1.5 kHz % | 留白 % | 音符 | 非有限样本 | 判定 |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|',
    ...rows.map((r) =>
      [
        r.id,
        r.seconds,
        r.peakDb.toFixed(2),
        r.dc.toExponential(2),
        r.tailDb.toFixed(2),
        pct(r.fatigue),
        pct(r.warm),
        pct(r.high),
        pct(r.silence),
        r.notes ?? '—',
        r.bad,
        r.passed ? '通过' : '超限',
      ].join(' | '),
    ),
  ];
  await writeFile(directory + '/report.md', reportLines.join('\n') + '\n');
  await page.locator('#audit').click();
  await page.waitForFunction(
    (n) => document.querySelector('#auditStatus').textContent === n + ' / ' + n + ' 通过',
    rows.length,
    { timeout: 120000 },
  );
  assert.equal(await page.locator('tbody tr').count(), rows.length);
  await page.locator('.report').screenshot({ path: directory + '/audit.png' });
  const engineering = await page.evaluate(async () => {
    const { createKomaSound, defaultPack } = await import('/src/audio/index.ts');
    const { analyse } = await import('/src/audio/core/audit.ts');
    const ctx = new OfflineAudioContext(2, 44100, 44100);
    Object.defineProperty(ctx, 'audioWorklet', { value: undefined });
    const s = await createKomaSound({ context: ctx, seed: 871 });
    try {
      s.setSpace('shore_living');
      s.music(true);
      s.bed(true);
      for (let k = 0; k < 5; k++) {
        for (const id of Object.keys(defaultPack.cues)) s.trigger(id, 0.01 + k * 0.13);
      }
      s.engine.clock.render(1);
      return { fallback: s.engine.reverb.mode, stress: analyse(await ctx.startRendering()) };
    } finally {
      s.dispose();
    }
  });
  assert.equal(engineering.fallback, 'Convolver IR');
  assert.ok(
    engineering.stress.peakDb <= -1 && engineering.stress.peakDb > -30 && engineering.stress.bad === 0,
  );
  await writeFile(directory + '/fallback.json', JSON.stringify(engineering, null, 2) + '\n');
  assert.deepEqual(errors, []);
  // Compare the same idle graph before and after repeated source creation and cancellation.
  const lifecycle = await browser.newPage();
  lifecycle.on('pageerror', (e) => errors.push(e.message));
  await lifecycle.goto(url);
  assert.equal(
    await lifecycle.evaluate(async () => {
      const { createKomaSound } = await import('/src/audio/index.ts');
      const ctx = new AudioContext();
      await ctx.suspend();
      const sound = await createKomaSound({ context: ctx, seed: 731 });
      window.probeSound = sound;
      return sound.trigger('ui.gel.down') === undefined && sound.engine.active.size === 0;
    }),
    true,
  );
  await lifecycle.keyboard.press('Shift');
  await lifecycle.waitForFunction(() => window.probeSound.engine.ready);
  const cdp = await lifecycle.context().newCDPSession(lifecycle);
  async function retained(client, type) {
    const group = 'retention-probe';
    const proto = await client.send('Runtime.evaluate', {
      expression: type + '.prototype',
      objectGroup: group,
    });
    const { objects } = await client.send('Runtime.queryObjects', {
      prototypeObjectId: proto.result.objectId,
      objectGroup: group,
    });
    const { result } = await client.send('Runtime.callFunctionOn', {
      objectId: objects.objectId,
      functionDeclaration: 'function(){return this.length}',
      returnByValue: true,
    });
    await client.send('Runtime.releaseObjectGroup', { objectGroup: group });
    return result.value;
  }
  async function countIdleNodes() {
    await lifecycle.waitForFunction(() => window.probeSound.engine.active.size === 0);
    await cdp.send('HeapProfiler.collectGarbage');
    return retained(cdp, 'AudioNode');
  }
  async function exercise(count) {
    await lifecycle.evaluate((count) => {
      const sound = window.probeSound,
        now = sound.engine.ctx.currentTime + 0.01;
      for (let i = 0; i < count; i++) {
        const t = now + i * 0.045;
        sound.trigger('ui.gel.down', t);
        sound.trigger('ui.sonar.hover', t);
        sound.startDrag(t);
        sound.stopDrag(i % 2 === 0, t + 0.032);
      }
    }, count);
  }
  await exercise(4);
  const before = await countIdleNodes();
  await exercise(48);
  const after = await countIdleNodes();
  const transition = await lifecycle.evaluate(async () => {
    const s = window.probeSound,
      ctx = s.engine.ctx;
    let hidden = true;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((resolve) => setTimeout(resolve, 290));
    const background = ctx.state;
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((resolve) => setTimeout(resolve, 210));
    const foreground = ctx.state;
    delete document.hidden;
    s.dispose();
    await ctx.close();
    return { background, foreground };
  });
  await lifecycle.close();
  await writeFile(directory + '/lifecycle.json', JSON.stringify({ before, after, ...transition }, null, 2));
  assert.ok(after <= before, 'Transient audio nodes retained after release: ' + before + ' → ' + after);
  assert.deepEqual(transition, { background: 'suspended', foreground: 'running' });
  assert.deepEqual(errors, []);
  if (process.argv.includes('--soak')) {
    await page.close();
    const live = await browser.newPage();
    live.on('pageerror', (e) => errors.push(e.message));
    await live.goto(url);
    await live.evaluate(async () => {
      const { createKomaSound } = await import('/src/audio/index.ts');
      const ctx = new AudioContext();
      await ctx.resume();
      const s = await createKomaSound({ context: ctx, seed: 106 });
      await s.engine.unlock();
      window.soak = {
        start() {
          s.bed(true);
          s.music(true);
        },
        async quiet() {
          s.music(false);
          s.bed(false);
          s.setSpace('window');
          s.setParam('cycle', 4);
          s.setParam('pressure', 0.22);
          while (s.engine.active.size) await new Promise((resolve) => setTimeout(resolve, 50));
        },
        sample() {
          return {
            seconds: ctx.currentTime,
            late: s.engine.clock.late,
            nodes: s.engine.active.size,
            stats: ctx.playbackStats.toJSON(),
          };
        },
        perform(i) {
          s.setSpace(i % 3 === 1 ? 'shore_living' : 'window', i % 3 === 2 ? 'terminal' : 'none');
          s.setParam('cycle', i % 2 === 0 ? 4 : 8);
          s.setParam('pressure', i % 2 === 0 ? 0.9 : 0.22);
          s.trigger('web.star.m');
          s.startDrag();
          s.setParam('dragTension', 0.8);
          s.stopDrag(true, s.engine.ctx.currentTime + 0.65);
        },
        async dispose() {
          s.dispose();
          await ctx.close();
        },
      };
      for (const id of Object.keys(s.pack.cues)) s.trigger(id);
    });
    const client = await live.context().newCDPSession(live);
    const invoke = async (method) => {
      const result = await client.send('Runtime.evaluate', {
        expression: 'window.soak.' + method,
        awaitPromise: true,
        returnByValue: true,
      });
      if (result.exceptionDetails)
        throw Error(result.exceptionDetails.exception?.description ?? 'Playback probe failed');
      return result.result.value;
    };
    async function idleFootprint() {
      await invoke('quiet()');
      await client.send('HeapProfiler.collectGarbage');
      const nodes = await retained(client, 'AudioNode'),
        buffers = await retained(client, 'AudioBuffer');
      await client.send('HeapProfiler.collectGarbage');
      return { nodes, buffers, heap: await client.send('Runtime.getHeapUsage') };
    }
    await invoke('perform(1)');
    await invoke('start()');
    await live.waitForTimeout(4500);
    await invoke('perform(0)');
    await live.waitForTimeout(7000);
    await invoke('sample()');
    const baseline = await idleFootprint();
    await invoke('start()');
    const initial = await invoke('sample()'),
      samples = [];
    for (let i = 0; i < 10; i++) {
      await invoke('perform(' + i + ')');
      await live.waitForTimeout(30000);
      samples.push(await invoke('sample()'));
    }
    const final = await idleFootprint(),
      last = samples.at(-1);
    const report = {
      seconds: last.seconds - initial.seconds,
      underruns: last.stats.underrunEvents - initial.stats.underrunEvents,
      late: last.late - initial.late,
      retainedHeapDelta: final.heap.usedSize - baseline.heap.usedSize,
      baseline,
      final,
      initial,
      samples,
    };
    await invoke('dispose()');
    await writeFile(directory + '/soak.json', JSON.stringify(report, null, 2) + '\n');
    console.log('5 min playback', report);
    assert.ok(report.seconds >= 299 && samples.every((s) => s.nodes < 16));
    assert.equal(report.underruns, 0);
    assert.equal(report.late, 0);
    assert.ok(final.nodes <= baseline.nodes && final.buffers <= baseline.buffers);
    assert.ok(final.heap.backingStorageSize <= baseline.heap.backingStorageSize, 'Backing storage grew after release');
    // V8 may retain newly compiled code even when the audio graph returns to its original size.
    assert.ok(report.retainedHeapDelta < 512 * 1024);
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
  await server?.close();
}
