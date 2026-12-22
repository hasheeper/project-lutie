import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { cp, mkdtemp, mkdir, rm, access, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:net';
import { chromium } from 'playwright';

const ROOT = resolve(import.meta.dirname, '..');
const PACK_SRC = resolve(ROOT, 'dist-koma/lutie.koma-app');
const STAGE_MAIN = resolve(ROOT, '../koma-stage/packages/server/dist/main.js');

function freePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(err => (err ? reject(err) : resolvePort(port)));
    });
  });
}

function startStage({ appDir, dataDir, port, surfacePort }) {
  return new Promise((resolveStage, rejectStage) => {
    const child = spawn(
      process.execPath,
      [
        STAGE_MAIN,
        '--app', appDir,
        '--play',
        '--data', dataDir,
        '--port', String(port),
        '--surface-port', String(surfacePort),
      ],
      { cwd: dataDir, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let out = '', err = '';
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      rejectStage(new Error(`koma-stage startup timeout\nstdout:\n${out}\nstderr:\n${err}`));
    }, 15_000);
    child.stdout.on('data', chunk => {
      out += chunk.toString();
      if (out.includes(`Koma Stage http://127.0.0.1:${port}`)) {
        clearTimeout(timer);
        resolveStage(child);
      }
    });
    child.stderr.on('data', chunk => { err += chunk.toString(); });
    child.on('error', error => {
      clearTimeout(timer);
      rejectStage(error);
    });
    child.on('exit', code => {
      clearTimeout(timer);
      rejectStage(new Error(`koma-stage exited early (${code})\nstdout:\n${out}\nstderr:\n${err}`));
    });
  });
}

async function waitForSurfaceFrame(page, surfaceOrigin, diag) {
  const deadline = Date.now() + 20_000;
  let lastEvalErr = '';
  while (Date.now() < deadline) {
    const frame = page.frames().find(f => f.url().startsWith(surfaceOrigin + '/prototype/index.html'));
    if (frame) {
      try {
        await frame.waitForFunction(
          () => !!window.Lutie && !document.querySelector('#stage')?.dataset.routing &&
            (!!window.Lutie.Rooms || !!document.querySelector('[data-title-action="enter"]')),
          { timeout: 10_000 },
        );
        return frame;
      } catch (err) {
        lastEvalErr = String(err?.message ?? err);
      }
    }
    await page.waitForTimeout(150);
  }
  const errText = await page.locator('.error').textContent().catch(() => '');
  throw new Error(
    `Timed out waiting for standalone surface iframe\n` +
    `frames=${JSON.stringify(page.frames().map(f => f.url()))}\n` +
    `hostError=${JSON.stringify(errText)}\n` +
    `lastEvalErr=${lastEvalErr}\n` +
    `httpErrors=${JSON.stringify(diag.httpErrors)}\n` +
    `pageErrors=${JSON.stringify(diag.pageErrors)}\n` +
    `consoleErrors=${JSON.stringify(diag.consoleErrors)}`
  );
}

test('standalone .koma-app boots offline via --app only, loads all runtime assets, toggles fullSerial, and queues continuous whispers safely', async t => {
  await access(PACK_SRC);
  await access(STAGE_MAIN);

  const tmpRoot = await realpath(await mkdtemp(join(tmpdir(), 'lutie-standalone-pack-')));
  const appDir = join(tmpRoot, 'lutie.koma-app');
  const dataDir = join(tmpRoot, 'stage-data');
  await mkdir(dataDir, { recursive: true });
  await cp(PACK_SRC, appDir, { recursive: true });
  t.after(() => rm(tmpRoot, { recursive: true, force: true }));

  const port = await freePort();
  const surfacePort = await freePort();
  const hostOrigin = `http://127.0.0.1:${port}`;
  const surfaceOrigin = `http://127.0.0.1:${surfacePort}`;

  const child = await startStage({ appDir, dataDir, port, surfacePort });
  t.after(() => {
    if (child.exitCode === null) child.kill('SIGTERM');
  });

  const browser = await chromium.launch({
    args: process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] : [],
  });
  t.after(() => browser.close());

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();

  const blockedExternal = [];
  const httpErrors = [];
  const pageErrors = [];
  const consoleErrors = [];
  const diag = { httpErrors, pageErrors, consoleErrors };
  await context.addInitScript(() => {
    const encode = HTMLCanvasElement.prototype.toDataURL;
    window.thumbEncodes = 0;
    HTMLCanvasElement.prototype.toDataURL = function (...args) {
      if (this.width === 540 && this.height === 310) window.thumbEncodes++;
      return encode.apply(this, args);
    };
  });
  const loadedPaths = new Set();
  const whisperCommands = [];
  const sceneCommands = [];
  let lastIdentity = null;
  let whisperDelayMs = 0;
  let holdNextWhisper = null;
  const greeting = Promise.withResolvers();
  let expectedStaleRequestId = null;
  let staleRequestRejected = false;

  await page.route('**/*', async route => {
    const req = route.request();
    const url = req.url();
    if (/^(data|blob|about):/.test(url)) return route.continue();
    const parsed = new URL(url);
    if (parsed.hostname !== '127.0.0.1') {
      blockedExternal.push(url);
      return route.abort('internetdisconnected');
    }
    if (req.method() === 'POST' && parsed.pathname === '/api/command') {
      const body = req.postDataJSON();
      if (body?.mountId) {
        lastIdentity = {
          mountId: body.mountId,
          sessionId: body.sessionId,
          branchId: body.branchId,
          mountEpoch: body.mountEpoch,
        };
      }
      if (body?.action === 'greetWhisper') await greeting.promise;
      if (body?.action === 'whisper') {
        whisperCommands.push({
          input: body.payload?.input,
          expectedCheckpointId: body.expectedCheckpointId,
          clientRequestId: body.clientRequestId,
        });
        if (holdNextWhisper) {
          const gate = holdNextWhisper;
          holdNextWhisper = null;
          expectedStaleRequestId = body.clientRequestId;
          gate.arrived();
          await gate.release;
        } else if (whisperDelayMs > 0) {
          await new Promise(r => setTimeout(r, whisperDelayMs));
        }
      } else if (body?.action === 'respondScene') {
        sceneCommands.push({ payload: body.payload, expectedCheckpointId: body.expectedCheckpointId });
      }
    }
    return route.continue();
  });

  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('response', res => {
    const url = res.url();
    if (!url.startsWith('http://127.0.0.1')) return;
    const parsed = new URL(url);
    loadedPaths.add(parsed.pathname);
    if (res.status() >= 400) {
      const req = res.request();
      if (res.status() === 409 && req.method() === 'POST' && parsed.pathname === '/api/command') {
        const body = (() => { try { return req.postDataJSON(); } catch { return null; } })();
        if (body?.clientRequestId && body.clientRequestId === expectedStaleRequestId) {
          staleRequestRejected = true;
          return;
        }
      }
      httpErrors.push(`${res.status()} ${req.method()} ${parsed.pathname}`);
    }
  });

  const readHostView = () => fetch(`${hostOrigin}/api/view`).then(r => r.json());

  // 1. Boot standalone package offline via Koma Stage play view (no --surface flag).
  await page.goto(`${hostOrigin}/?view=play`, { waitUntil: 'domcontentloaded' });
  let frame = await waitForSurfaceFrame(page, surfaceOrigin, diag);

  // Title screen renders and entering unlocks Web Audio + AudioWorklet + BGM.
  await frame.locator('[data-title-action="enter"]').waitFor({ state: 'visible', timeout: 15_000 });
  await frame.locator('[data-title-action="enter"]').click();

  // Skip prologue if shown and wait until observation chamber is fully interactive.
  await frame.waitForFunction(() => {
    const stage = document.querySelector('#stage');
    const skip = document.querySelector('#openingSkip');
    if (skip && !skip.hidden && stage?.dataset.opening) {
      skip.click();
    }
    const dock = document.querySelector('#whisperDock');
    return stage?.dataset.route !== 'title' &&
      !['open', 'leaving'].includes(stage?.dataset.title ?? '') &&
      !stage?.dataset.opening &&
      !stage?.dataset.routing &&
      !stage?.dataset.ceremony &&
      window.Lutie?.Rooms &&
      window.Lutie?.store?.get('mode') === 'observe' &&
      dock && !dock.hidden;
  }, { timeout: 25_000 });

  // 2. Verify local font, 2D Rig, sense silhouette, and AudioWorklet/BGM offline loading.
  const fontLoaded = await frame.evaluate(async () => {
    const faces = await document.fonts.load('400 18px "LXGW WenKai Screen"', '露缇光与水');
    return faces.some(f => f.family.includes('LXGW WenKai Screen') && f.status === 'loaded');
  });
  assert.equal(fontLoaded, true, 'Local LXGW WenKai Screen font should load offline');
  assert.ok(
    [...loadedPaths].some(p => p.startsWith('/prototype/vendor/lxgw-wenkai-screen-1.7.0/files/') && p.endsWith('.woff2')),
    'Local LXGW WenKai woff2 subsets should be served from standalone pack',
  );

  await frame.locator('.lutie--live .lutie__rig canvas').first().waitFor({ state: 'visible', timeout: 30_000 });
  const rigSize = await frame.locator('.lutie--live .lutie__rig canvas').first().evaluate(c => ({ w: c.width, h: c.height }));
  assert.ok(rigSize.w > 0 && rigSize.h > 0, '2D Rig canvas should draw with non-zero dimensions');

  assert.ok(![...loadedPaths].some(p => p.endsWith('/reference.png')), 'The live rig should not fetch a hidden fallback poster');
  // Toggle LUTIE sense view to verify portrait-transparent.webp loads under koma-stage allowlist.
  await frame.locator('#viewSwitch').click();
  await frame.waitForFunction(() => document.querySelector('#stage')?.dataset.view === 'sense');
  await frame.waitForFunction(() => {
    const c = document.querySelector('#senseSelf');
    return c && c.hasAttribute('width') && c.hasAttribute('height') && c.width > 0 && c.height > 0;
  }, { timeout: 10_000 });
  assert.ok(loadedPaths.has('/references/game-hud/portrait-transparent.webp'), 'Sense silhouette WebP should load from standalone pack');
  await frame.locator('#viewSwitch').click();
  await frame.waitForFunction(() => document.querySelector('#stage')?.dataset.view === 'human');

  // AudioWorklet and local BGM track should have booted from the real pointer gesture above.
  await page.waitForTimeout(400);
  assert.ok(
    loadedPaths.has('/prototype/js/runtime/audio/core/worklets/dattorro-reverb.js'),
    'AudioWorklet module dattorro-reverb.js should load cleanly',
  );
  assert.ok(
    [...loadedPaths].some(p => p.startsWith('/references/audio/music/')),
    'Local BGM track should load from references/audio/music/',
  );

  // Interrupt locally while the same host mount still owns an accepted greeting.
  const greetRequest = page.waitForRequest(r => r.url().endsWith('/api/command') &&
    r.method()==='POST' && r.postDataJSON()?.action==='greetWhisper');
  await frame.evaluate(()=>{window.greeting=Lutie.requestProactiveWhisper('season',{force:true});});
  const original = (await greetRequest).postDataJSON();
  await frame.locator('#whisperDock').click();
  await frame.locator('#whisperInput').waitFor({state:'visible'});
  assert.equal(await frame.evaluate(()=>window.greeting),false);
  await frame.locator('#whisperInput').press('Escape');
  await frame.locator('#whisperInput').waitFor({state:'hidden'});
  const received=page.waitForResponse(r=>r.url().endsWith('/api/command') &&
    r.request().postDataJSON()?.clientRequestId===original.clientRequestId);
  greeting.resolve();
  const {receipt}=await (await received).json();
  assert.ok(receipt.floorId);
  assert.equal(receipt.facts.eventOrigin,'season');
  const greeted=await readHostView();
  assert.equal(greeted.mountEpoch,original.mountEpoch);
  assert.equal(greeted.checkpointId,receipt.checkpointId);
  assert.equal(greeted.view.chamber.whispersThisSlice[0].source,'season');
  await frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  assert.equal(await frame.locator('#dialog').getAttribute('data-whisper'),'idle');

  // 3. Continuous 3-whisper queue: FIFO, latest checkpoint per dequeue, zero HEAD_STALE, reload persistence.
  whisperDelayMs = 220;
  const lines = [
    '第一句：窗边的水纹还在动吗？',
    '第二句：灯影是不是变暖了？',
    '第三句：等会儿再去岸上看看。',
  ];
  await frame.locator('#whisperDock').click();
  await frame.locator('#whisperInput').fill(lines[0]);
  await frame.locator('#whisperInput').press('Enter');

  // Immediately queue #2 and #3 while #1 is in-flight via the inline .whisper-key composer.
  await frame.locator('#dialog .whisper-key').waitFor({ state: 'visible' });
  await frame.locator('#dialog .whisper-key').click();
  await frame.locator('#whisperInput').fill(lines[1]);
  await frame.locator('#whisperInput').press('Enter');
  assert.equal(await frame.locator('#dialog .whisper-key').getAttribute('data-queue-count'), '1');

  await frame.locator('#dialog .whisper-key').click();
  await frame.locator('#whisperInput').fill(lines[2]);
  await frame.locator('#whisperInput').press('Enter');
  assert.equal(await frame.locator('#dialog .whisper-key').getAttribute('data-queue-count'), '2');

  // Wait for all 3 whispers to commit sequentially on the host ledger.
  const deadline = Date.now() + 25_000;
  let view;
  while (Date.now() < deadline) {
    view = await readHostView();
    if ((view.view?.chamber?.whispersThisSlice?.length ?? 0) === 4) break;
    await page.waitForTimeout(150);
  }
  assert.equal(view.view.chamber.whispersThisSlice.length, 4, 'Greeting and all 3 queued whispers should commit');
  assert.equal(whisperCommands[0].expectedCheckpointId, receipt.checkpointId);
  assert.deepEqual(view.view.chamber.whispersThisSlice.filter(w=>w.source==='player').map(w => w.input), lines);
  assert.equal(whisperCommands.length, 3, 'Exactly 3 whisper commands should be dispatched');
  assert.equal(
    new Set(whisperCommands.map(c => c.expectedCheckpointId)).size,
    3,
    'Each dequeued whisper must bind the newly updated checkpointId',
  );
  whisperDelayMs = 0;

  // Save folio slot-1 so we can later test session/mount reset via slot load.
  const preResetSnapshot = await readHostView();
  const saveRes = await fetch(`${hostOrigin}/api/folio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: hostOrigin },
    body: JSON.stringify({
      type: 'ui.folio',
      ...lastIdentity,
      requestId: crypto.randomUUID(),
      expectedCheckpointId: preResetSnapshot.checkpointId,
      operation: 'save',
      slot: 'slot-1',
      version: null,
      note: '三句低语归档',
    }),
  });
  assert.equal(saveRes.status, 200, `Saving folio slot-1 should succeed: ${await saveRes.clone().text()}`);
  const savedSlotVersion = (await saveRes.json()).folio.slots.find(s => s.id === 'slot-1')?.version;
  assert.ok(savedSlotVersion, 'Saved folio slot-1 should carry a version');

  // Reload page and verify all 3 whispers survive and remain readable in order.
  await page.reload({ waitUntil: 'domcontentloaded' });
  frame = await waitForSurfaceFrame(page, surfaceOrigin, diag);
  if (await frame.locator('[data-title-action="enter"]').isVisible().catch(() => false)) {
    await frame.locator('[data-title-action="enter"]').click();
    await frame.waitForFunction(() => {
      const accept = document.querySelector('#actionConfirm [data-answer="accept"]');
      if (accept && document.querySelector('#stage')?.dataset.modal) accept.click();
      const skip = document.querySelector('#openingSkip');
      if (skip && !skip.hidden && document.querySelector('#stage')?.dataset.opening) skip.click();
      const stage = document.querySelector('#stage');
      const dock = document.querySelector('#whisperDock');
      return stage?.dataset.route !== 'title' &&
        !['open', 'leaving'].includes(stage?.dataset.title ?? '') &&
        !stage?.dataset.opening &&
        !stage?.dataset.modal &&
        window.Lutie?.Rooms &&
        window.Lutie?.store?.get('mode') === 'observe' &&
        dock && !dock.hidden;
    }, { timeout: 15_000 });
  }
  const afterReload = await readHostView();
  assert.deepEqual(afterReload.view.chamber.whispersThisSlice.filter(w=>w.source==='player').map(w => w.input), lines);

  // 4. Mount switch / session reset clears pending whisper queue and aborts in-flight whisper.
  const arrived = Promise.withResolvers();
  const release = Promise.withResolvers();
  holdNextWhisper = { arrived: arrived.resolve, release: release.promise };
  const sentBeforeReset = whisperCommands.length;

  await frame.evaluate(() => {
    window.Lutie.queueWhisper('重置前第一句');
    window.Lutie.queueWhisper('重置前第二句');
  });
  await arrived.promise;
  assert.equal(await frame.evaluate(() => window.Lutie.whisperQueueLength()), 1);

  const curSnap = await readHostView();
  const loadRes = await fetch(`${hostOrigin}/api/folio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: hostOrigin },
    body: JSON.stringify({
      type: 'ui.folio',
      ...lastIdentity,
      requestId: crypto.randomUUID(),
      expectedCheckpointId: curSnap.checkpointId,
      operation: 'load',
      slot: 'slot-1',
      version: savedSlotVersion,
    }),
  });
  assert.equal(loadRes.status, 200, `Loading folio slot-1 should replace current mount: ${await loadRes.clone().text()}`);
  await frame.waitForFunction(() => window.Lutie.whisperQueueLength() === 0 && document.querySelector('#dialog')?.dataset.whisper === 'idle', { timeout: 10_000 });
  release.resolve();
  await page.waitForTimeout(400);
  assert.equal(
    whisperCommands.filter(c => c.input === '重置前第二句').length,
    0,
    'Queued whisper after mount reset must never be dispatched',
  );
  assert.equal(whisperCommands.length, sentBeforeReset + 1);

  // 5. Toggle fullSerial in Settings -> TEXT, verify persistence, open 3D MAP, enter a room and dispatch fullSerial choice.
  await frame.evaluate(() => window.Lutie.System.open('text'));
  await frame.getByRole('radio', { name: '全量串行', exact: true }).click();
  const savedSettings = await frame.evaluate(() => JSON.parse(localStorage.getItem('lutie.settings.v1') || '{}'));
  assert.equal(savedSettings.fullSerial, true, 'fullSerial setting should persist to localStorage');
  await frame.evaluate(() => window.Lutie.System.close());

  // Open 3D MAP and verify WebGL2 facility overview renders.
  await frame.locator('#mapEntry').click();
  await frame.waitForFunction(() => window.Lutie?.store?.get('mode') === 'map', { timeout: 10_000 });
  await frame.waitForFunction(() => {
    const canvas = document.querySelector('#map.has-model canvas.map__canvas');
    return !!canvas && (canvas.getContext('webgl2')?.drawingBufferWidth ?? 0) > 0;
  }, { timeout: 15_000 });
  assert.ok(loadedPaths.has('/design-studio/overview.js'), '3D map overview.js should load from standalone pack');
  assert.ok(loadedPaths.has('/design-studio/vendor/three.module.js'), 'Three.js should load from standalone pack');

  // Choose dining room and confirm entry to verify scene transition + fullSerial payload.
  await frame.evaluate(() => {
    window.Lutie.Rooms.setRoom('dining');
    void window.Lutie.Rooms.enter();
  });
  await frame.locator('#actionConfirm [data-answer="accept"]').click();
  await frame.waitForFunction(() => !!window.Lutie?.Shore?.place?.() && window.Lutie?.Theatre?.phase?.() !== 'idle', { timeout: 20_000 });
  async function readToChoice() {
    const choiceDeadline = Date.now() + 20_000;
    while (Date.now() < choiceDeadline) {
      if (await frame.locator('#choices.is-open button.choice').first().isVisible()) return;
      await frame.locator('#dialog').click({ timeout: 500 }).catch(() => {});
      await page.waitForTimeout(120);
    }
    assert.fail('Theatre did not return to the choice page');
  }
  await readToChoice();
  await frame.locator('#choices.is-open button.choice').first().click();
  const respondDeadline = Date.now() + 20_000;
  while (Date.now() < respondDeadline) {
    if (sceneCommands.some(c => c.payload?.pick === 0 && c.payload?.fullSerial === true)) break;
    await page.waitForTimeout(100);
  }
  assert.ok(
    sceneCommands.some(c => c.payload?.pick === 0 && c.payload?.fullSerial === true),
    'respondScene under fullSerial toggle should send { pick: 0, fullSerial: true }',
  );
  // Wait for the fullSerial GM-routed response to settle back into Theatre.
  const turnDeadline = Date.now() + 20_000;
  while (Date.now() < turnDeadline) {
    const v = await readHostView();
    if ((v.view?.chamber?.turn?.decisions?.length ?? 0) >= 1) break;
    await page.waitForTimeout(150);
  }
  const finalView = await readHostView();
  assert.ok((finalView.view?.chamber?.turn?.decisions?.length ?? 0) >= 1, 'fullSerial respondScene should commit cleanly');

  await readToChoice();
  const free = frame.locator('#sceneInputForm input');
  const text = '收拾东西，但不要送她回池边。';
  await free.fill(text);
  await free.press('Enter');
  await readToChoice();
  const continued = (await readHostView()).view.chamber.turn;
  assert.equal(continued.decisions.at(-1).label, text);
  assert.equal(continued.closingDecisionId, undefined);
  const close = page.waitForResponse(r => r.url().endsWith('/api/command') &&
    r.request().postDataJSON()?.payload?.pick?.kind === 'close');
  await frame.getByRole('button', { name: '主动合上手记' }).click();
  await frame.locator('#actionConfirm [data-answer="accept"]').click();
  assert.equal((await close).status(), 200);
  assert.ok((await readHostView()).view.chamber.turn.closingDecisionId);

  assert.equal(await frame.evaluate(() => window.thumbEncodes), 0);
  const stack = frame.locator('.lutie__rig .koma-canvas-stack').first();
  assert.equal(await stack.locator('img').getAttribute('src'), null);
  await stack.locator('canvas').evaluateAll(nodes => {
    for (const el of nodes) el.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  });
  await stack.locator('img[src$="reference.png"]').evaluate(img => img.decode());
  assert.ok([...loadedPaths].some(path => path.endsWith('/reference.png')));

  // Verify the deliberately delayed pre-reset whisper was rejected as MOUNT_STALE, with zero unexpected HTTP or page errors.
  assert.equal(staleRequestRejected, true, 'Delayed pre-reset in-flight whisper should receive expected 409 MOUNT_STALE');
  assert.deepEqual(httpErrors, [], `Unexpected local HTTP errors: ${httpErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
});
