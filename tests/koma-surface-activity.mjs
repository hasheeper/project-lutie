import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { cp, mkdtemp, mkdir, rm, access, realpath, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer as createNetServer } from 'node:net';
import { randomUUID } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import { chromium } from 'playwright';

const ROOT = resolve(import.meta.dirname, '..');
const PACK_SRC = resolve(ROOT, 'dist-koma/lutie.koma-app');
const STAGE_MAIN = resolve(ROOT, '../koma-stage/packages/server/dist/main.js');

function freePort() {
  return new Promise((resolvePort, reject) => {
    const server = createNetServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(err => (err ? reject(err) : resolvePort(port)));
    });
  });
}

function createMockProvider() {
  const state = {
    openSceneDelayMs: 0,
    writerDelayMs: 0,
    seasonDelayMs: 0,
    openSceneTools: [],
    failNextOpenScene: 0,
    failNextSeason: 0,
    holdOpenScene: null, // { arrived: () => void, gate: Promise<void> }
    heldWriterReply: null,
    gmTurnIndex: new Map(), // key -> count
    requests: [],
  };

  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const request = JSON.parse(body);
    state.requests.push({ model: request.model, messageCount: request.messages?.length ?? 0 });

    const fail = (status, message) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: { message, type: 'server_error' } }));
    };

    const reply = (content, toolCalls) => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        id: 'mock-' + randomUUID(),
        created: 1,
        model: request.model,
        object: 'chat.completion',
        choices: [{
          index: 0,
          message: { role: 'assistant', content, ...(toolCalls && { tool_calls: toolCalls }) },
          finish_reason: toolCalls ? 'tool_calls' : 'stop',
        }],
        usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
      }));
    };

    const makeCall = (name, args) => [{
      id: 'call-' + randomUUID(),
      type: 'function',
      function: { name, arguments: JSON.stringify(args) },
    }];

    const messages = request.messages ?? [];
    const lastUser = [...messages].reverse().find(m => m.role === 'user')?.content ?? '';
    const lastUserText = typeof lastUser === 'string' ? lastUser : JSON.stringify(lastUser);

    if (request.model === 'gm') {
      // Find the original task message (the last user message containing JSON { event, ... })
      const taskMsg = [...messages].reverse().find(m => {
        if (m.role !== 'user' || typeof m.content !== 'string') return false;
        try { return !!JSON.parse(m.content)?.event?.action; } catch { return false; }
      });
      const parsedTask = taskMsg ? JSON.parse(taskMsg.content) : null;
      const action = parsedTask?.event?.action ?? '';
      const reqKey = parsedTask?.event?.clientRequestId ?? action;
      const step = (state.gmTurnIndex.get(reqKey) ?? 0) + 1;
      state.gmTurnIndex.set(reqKey, step);

      if (action === 'openScene') {
        if (state.holdOpenScene) {
          const holder = state.holdOpenScene;
          state.holdOpenScene = null;
          holder.arrived();
          await holder.gate;
        }
        if (state.openSceneDelayMs > 0) await pause(state.openSceneDelayMs);
        if (state.failNextOpenScene > 0) {
          state.failNextOpenScene--;
          return fail(400, 'mock openScene failure');
        }
        if (step <= state.openSceneTools.length) {
          const nextTool = state.openSceneTools[step - 1];
          return reply('', makeCall(nextTool.name, nextTool.args));
        }
        return reply('', makeCall('run_writer', {
          presetId: 'opening',
          mode: 'opening',
          decision: 'opening',
          brief: {
            writersRoom: {
              rejectedDraft: '平庸初稿：屋里静坐。毙掉。',
              privateHook: '从屋里的一束窗光切入两人互动。',
              twoSides: '露缇顺着光斑试探；Yuma 停手回应。',
            },
            focus: '光',
            relatedStars: ['光'],
            direction: '在屋里安静相处',
            tone: '轻声',
          },
        }));
      }

      if (action === 'commit_scene_settlement') {
        return reply('', makeCall('commit_scene_settlement', {
          title: '午后客厅',
          focusStar: '光',
          gmNote: '她靠在窗边听了一会儿。',
          episodes: [{
            id: 'ep1',
            title: '窗边的光',
            startTurn: 1,
            endTurn: parsedTask?.context?.本场?.总轮数 ?? 1,
            summary: '她看着窗台上的水影。',
            deltas: [],
          }],
        }));
      }

      if (action === 'finishSceneSeason') {
        if (state.seasonDelayMs > 0) await pause(state.seasonDelayMs);
        if (state.failNextSeason > 0) {
          state.failNextSeason--;
          return fail(400, 'mock finishSceneSeason failure');
        }
        return reply('', makeCall('advance_season', {
          nextSeasonMemo: '她记得客厅窗台的微光。',
          inspirationDelta: 1,
        }));
      }

      return reply('', makeCall('run_writer', {
        presetId: 'continue',
        mode: 'continue',
        decision: 'continue',
        brief: null,
      }));
    }

    // Writer model
    if (state.heldWriterReply) {
      const pending = state.heldWriterReply;
      state.heldWriterReply = null;
      return reply(await pending);
    }
    if (state.writerDelayMs > 0) await pause(state.writerDelayMs);
    if (lastUserText.includes('本轮指定 close')) {
      return reply(
        '<beat speaker="yuma">我轻声收拾好茶杯，准备回窗边。</beat>' +
        '<beat speaker="lutie">明天再来看光吧。</beat>' +
        '<snapshot>明天再来看光吧。</snapshot>' +
        '<journal>在客厅坐了一会儿，她记住了窗台的水光。</journal>',
      );
    }
    return reply(
      '<beat speaker="inner">屋里的光线很静，水光落在桌面边缘。</beat>' +
      '<beat speaker="lutie" expr="curious">这里的光，和窗外不太一样。</beat>' +
      '<choices>[{"label":"合上手记","hint":"结束这次相处","intent":"close"},{"label":"递给她温水","hint":"继续聊聊"}]</choices>',
    );
  });

  return {
    state,
    async start() {
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      return `http://127.0.0.1:${server.address().port}/v1`;
    },
    close: () => new Promise(resolveClose => server.close(() => resolveClose())),
  };
}

function startStage({ appDir, dataDir, port, surfacePort, modelsPath, play }) {
  return new Promise((resolveStage, rejectStage) => {
    const args = [
      STAGE_MAIN,
      '--app', appDir,
      '--data', dataDir,
      '--port', String(port),
      '--surface-port', String(surfacePort),
      '--models', modelsPath,
      ...(play ? ['--play'] : []),
    ];
    const child = spawn(process.execPath, args, { cwd: dataDir, stdio: ['ignore', 'pipe', 'pipe'] });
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
    child.on('error', error => { clearTimeout(timer); rejectStage(error); });
    child.on('exit', code => {
      clearTimeout(timer);
      rejectStage(new Error(`koma-stage exited early (${code})\nstdout:\n${out}\nstderr:\n${err}`));
    });
  });
}

async function waitForSurfaceFrame(page, surfaceOrigin) {
  const deadline = Date.now() + 20_000;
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
      } catch { /* retry */ }
    }
    await page.waitForTimeout(150);
  }
  throw new Error(`Timed out waiting for surface frame under ${surfaceOrigin}`);
}

async function enterObservationRoom(frame) {
  await frame.waitForFunction(() => {
    const stage = document.querySelector('#stage');
    if (stage?.dataset.title === 'open' && stage?.dataset.modal === 'confirm') {
      const accept = document.querySelector('#actionConfirm [data-answer="accept"]');
      if (accept && !accept.dataset.clickedByTest) {
        accept.dataset.clickedByTest = '1';
        accept.click();
      }
    }
    const enter = document.querySelector('.title-btn--primary, [data-title-action="continue"], [data-title-action="enter"]');
    if (enter && !enter.hidden && stage?.dataset.title === 'open' && !stage?.dataset.modal && !enter.dataset.clickedByTest) {
      enter.dataset.clickedByTest = '1';
      enter.click();
    }
    const skip = document.querySelector('#openingSkip');
    if (skip && !skip.hidden && stage?.dataset.opening) skip.click();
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
}

async function openLivingConfirm(frame) {
  await frame.locator('#mapEntry').press('Enter');
  await frame.locator('#stage[data-mode="map"] #map.has-model').waitFor({ state: 'visible', timeout: 15_000 });
  await frame.locator('#stage[data-mode="map"] #map.has-model').getByRole('button', { name: /人类生活区/ }).click();
  await frame.getByRole('button', { name: '客厅', exact: true }).click();
  await frame.locator('[data-map-action="enter-room"]').click();
  await frame.locator('#actionConfirm [data-answer="accept"]').waitFor({ state: 'visible', timeout: 10_000 });
}

async function installFrameProbe(frame) {
  await frame.evaluate(() => {
    window.__surfaceProbe?.stop?.();
    const stage = document.querySelector('#stage');
    const veil = document.querySelector('.passage__veil');
    const presence = document.querySelector('#agentPresence');
    const lutie = document.querySelector('.lutie--live') ?? document.querySelector('.lutie');
    const rig = document.querySelector('.lutie--live .lutie__rig') ?? document.querySelector('.lutie__rig');
    const webLayer = document.querySelector('.scene__web');
    const consoleFrame = document.querySelector('.console-frame');
    const backplane = document.querySelector('.console-backplane-layer');
    const season = document.querySelector('#seasonSequence');
    const seasonScrim = season?.querySelector('.season-scrim');
    const whisper = document.querySelector('#whisper');
    const hud = stage?.querySelector('.hud');

    const frames = [];
    const stepLog = [];
    const seenStepKeys = new Set();
    const longTasks = [];
    let active = true;
    let rafId = 0;

    let observer = null;
    if (typeof PerformanceObserver !== 'undefined') {
      try {
        observer = new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            longTasks.push({
              startTime: Math.round(entry.startTime),
              duration: Math.round(entry.duration),
              name: entry.name,
            });
          }
        });
        observer.observe({ type: 'longtask', buffered: false });
      } catch { /* unsupported */ }
    }

    const visibleOpacity = el => {
      if (!el || el.hidden) return 0;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      return Number(cs.opacity) || 0;
    };

    function sample() {
      if (!active) return;
      const steps = [...(presence?.querySelectorAll('ol li:not([data-leaving])') ?? [])].map(li => ({
        id: li.dataset.step || '',
        state: li.dataset.state || '',
        label: li.querySelector('.presence-copy')?.textContent?.trim() || '',
      }));
      for (const s of steps) {
        const key = `${s.id}|${s.state}|${s.label}`;
        if (!seenStepKeys.has(key)) {
          seenStepKeys.add(key);
          stepLog.push({ t: Math.round(performance.now()), ...s });
        }
      }
      const lutieAlpha = visibleOpacity(lutie) * (rig ? visibleOpacity(rig) : 1);
      const webAlpha = Math.max(visibleOpacity(webLayer), visibleOpacity(consoleFrame), visibleOpacity(backplane));
      frames.push({
        t: Math.round(performance.now()),
        mode: stage?.dataset.mode || '',
        place: stage?.dataset.place || '',
        room: stage?.dataset.room || '',
        scene: stage?.dataset.scene || '',
        passing: stage?.classList.contains('is-passing') || false,
        veilOpacity: veil ? Number(getComputedStyle(veil).opacity) : 0,
        presenceHidden: presence ? presence.hidden : true,
        presenceFrozen: presence?.dataset.frozen || '',
        presenceTitle: presence?.querySelector('h2')?.textContent?.trim() || '',
        visibleStepCount: steps.length,
        lutieAlpha,
        webAlpha,
        seasonHidden: season ? season.hidden : true,
        seasonScrimOpacity: seasonScrim ? visibleOpacity(seasonScrim) : 0,
        whisperText: whisper?.textContent?.trim() || '',
        phase: window.Lutie?.Theatre?.phase?.() || '',
        hudInert: !!hud?.inert,
      });
      rafId = requestAnimationFrame(sample);
    }
    rafId = requestAnimationFrame(sample);
    window.__surfaceProbe = {
      stop() {
        active = false;
        cancelAnimationFrame(rafId);
        observer?.disconnect();
        return { frames, stepLog, longTasks };
      },
    };
  });
}

async function stopFrameProbe(frame) {
  return frame.evaluate(() => window.__surfaceProbe?.stop?.() ?? { frames: [], stepLog: [], longTasks: [] });
}

function connectSSE(url) {
  const controller = new AbortController();
  const events = [];
  const done = (async () => {
    try {
      const res = await fetch(url, { signal: controller.signal });
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = '';
      while (true) {
        const { done: eof, value } = await reader.read();
        if (eof) break;
        buf += value;
        while (buf.includes('\n\n')) {
          const idx = buf.indexOf('\n\n');
          const chunk = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          const evLine = chunk.split('\n').find(l => l.startsWith('event: '));
          const dataLine = chunk.split('\n').find(l => l.startsWith('data: '));
          if (evLine && dataLine) {
            events.push({ event: evLine.slice(7), data: JSON.parse(dataLine.slice(6)) });
          }
        }
      }
    } catch { /* aborted on teardown */ }
  })();
  return {
    events,
    async close() {
      controller.abort();
      await done;
    },
  };
}

async function prepareStageEnv(t, { play }) {
  await access(PACK_SRC);
  await access(STAGE_MAIN);

  const mock = createMockProvider();
  const baseURL = await mock.start();
  t.after(() => mock.close());

  const tmpRoot = await realpath(await mkdtemp(join(tmpdir(), 'lutie-surface-activity-')));
  const appDir = join(tmpRoot, 'lutie.koma-app');
  const dataDir = join(tmpRoot, 'stage-data');
  await mkdir(dataDir, { recursive: true });
  await cp(PACK_SRC, appDir, { recursive: true });
  t.after(() => rm(tmpRoot, { recursive: true, force: true }));

  const modelsPath = join(tmpRoot, 'models.json');
  await writeFile(modelsPath, JSON.stringify({
    gm: { provider: 'openai-compatible', model: 'gm', baseURL, apiKey: 'mock', toolTransport: 'native' },
    writer: { provider: 'openai-compatible', model: 'writer', baseURL, apiKey: 'mock' },
  }, null, 2));

  const port = await freePort();
  const surfacePort = await freePort();
  const child = await startStage({ appDir, dataDir, port, surfacePort, modelsPath, play });
  t.after(() => { if (child.exitCode === null) child.kill('SIGTERM'); });

  return {
    mock,
    hostOrigin: `http://127.0.0.1:${port}`,
    surfaceOrigin: `http://127.0.0.1:${surfacePort}`,
  };
}

test('play mode streams real Surface Activity without raw execution, holds for slow background/rig, achieves 0 premature-rig and 0 season-web flashback frames', async t => {
  const { mock, hostOrigin, surfaceOrigin } = await prepareStageEnv(t, { play: true });

  const boot = await fetch(`${hostOrigin}/api/bootstrap`).then(r => r.json());
  assert.equal(boot.capabilities.inspector, false, '--play must disable inspector');
  assert.equal(boot.capabilities.activity, true, '--play must advertise public activity');

  const browser = await chromium.launch({
    args: process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] : [],
  });
  t.after(() => browser.close());

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const pageErrors = [];
  const commandCounts = new Map();
  let delayLivingArtMs = 0;

  page.on('pageerror', err => pageErrors.push(err.message));
  await page.route('**/*', async route => {
    const req = route.request();
    const url = req.url();
    if (req.method() === 'POST' && new URL(url).pathname === '/api/command') {
      const action = req.postDataJSON()?.action;
      if (action) commandCounts.set(action, (commandCounts.get(action) ?? 0) + 1);
    }
    if (delayLivingArtMs > 0 && /living.*\.(webp|png|jpg)/i.test(url)) {
      await pause(delayLivingArtMs);
    }
    return route.continue();
  });

  await page.goto(`${hostOrigin}/?view=play`, { waitUntil: 'domcontentloaded' });
  const frame = await waitForSurfaceFrame(page, surfaceOrigin);
  await enterObservationRoom(frame);

  // Connect sidecar SSE after session is mounted.
  const sse = connectSSE(`${hostOrigin}/api/events`);
  t.after(() => sse.close());
  await page.waitForFunction(() => true);
  await pause(80);
  assert.ok(sse.events.some(e => e.event === 'view'), 'sidecar SSE should receive initial view');

  // --- 1a. Slow openScene with real GM tool calls + slow background + delayed L.rigReady ---
  mock.state.openSceneDelayMs = 140;
  mock.state.writerDelayMs = 200;
  mock.state.openSceneTools = [
    { name: 'inspect_stars', args: { names: ['光'] } },
    { name: 'recall_snapshots', args: { query: '光' } },
  ];
  delayLivingArtMs = 360;

  // Delay L.rigReady artificially to prove reveal waits until rigReady settles.
  await frame.evaluate(() => {
    const orig = window.Lutie.rigReady;
    window.__rigGateResolved = false;
    window.Lutie.rigReady = Promise.all([
      orig,
      new Promise(r => setTimeout(() => { window.__rigGateResolved = true; r(); }, 650)),
    ]);
  });

  await openLivingConfirm(frame);
  await installFrameProbe(frame);

  await frame.locator('#actionConfirm [data-answer="accept"]').click();
  await frame.locator('#whisper').filter({ hasText: '屋里的光线很静' }).waitFor({ state: 'visible', timeout: 25_000 });
  const openProbe = await stopFrameProbe(frame);
  delayLivingArtMs = 0;

  // Verify commands each ran exactly once and rig gate finished before reveal.
  assert.equal(commandCounts.get('enterScene'), 1, 'enterScene should execute once');
  assert.equal(commandCounts.get('openScene'), 1, 'openScene should execute once');
  assert.equal(await frame.evaluate(() => window.__rigGateResolved), true, 'reveal must wait for L.rigReady');

  // Verify zero raw execution events in --play mode, and strict public activity fields.
  assert.equal(sse.events.filter(e => e.event === 'execution').length, 0, '--play SSE must never emit raw execution');
  const openActivities = sse.events.filter(e => e.event === 'activity');
  assert.ok(openActivities.length >= 6, `expected real activity events, got ${openActivities.length}`);
  const allowedKeys = new Set(['sessionId', 'branchId', 'mountId', 'mountEpoch', 'type', 'clientRequestId', 'executionId', 'seq', 'stepId', 'key', 'phase']);
  for (const ev of openActivities) {
    for (const k of Object.keys(ev.data)) assert.ok(allowedKeys.has(k), `unexpected field on activity: ${k}`);
  }
  const sseKeys = openActivities.map(e => `${e.data.key}/${e.data.phase}`);
  for (const expected of ['prepare/start', 'prepare/complete', 'stars/start', 'stars/complete', 'memories/start', 'memories/complete', 'perform/start', 'perform/response', 'perform/complete']) {
    assert.ok(sseKeys.includes(expected), `missing SSE activity ${expected} in ${JSON.stringify(sseKeys)}`);
  }

  // Verify rendered steps on #agentPresence: no title duplication, real order, max 3 visible rows.
  const labels = openProbe.stepLog.map(s => s.label);
  assert.ok(!labels.includes('正在写下相处的第一幕'), 'first activity row must not duplicate title');
  for (const expectedLabel of ['准备客厅画面', '整理这一幕的开场', '查阅星图', '翻阅过去的留影', '准备这一幕的对白', '已收到开场回应']) {
    assert.ok(labels.includes(expectedLabel), `missing UI activity label "${expectedLabel}" in ${JSON.stringify(labels)}`);
  }
  assert.ok(!labels.includes('追溯星线'), 'uncalled tool trace_links must not appear');
  assert.ok(openProbe.frames.every(f => f.visibleStepCount <= 3), 'activity list must cap at 3 visible rows');

  // Verify zero premature Lutie rig exposure before theatre reveal, and zero typing during waiting screen.
  const firstActIdx = openProbe.frames.findIndex(f => f.phase === 'act' && f.presenceHidden);
  assert.ok(firstActIdx > 0, 'should capture transition frames before theatre act');
  const preRevealFrames = openProbe.frames.slice(0, firstActIdx);
  const prematureRigFrames = preRevealFrames.filter(f =>
    f.mode === 'observe' && f.presenceHidden && f.veilOpacity < 0.85 && f.lutieAlpha > 0.05,
  );
  assert.equal(prematureRigFrames.length, 0, `premature Lutie rig frames before openScene reveal: ${JSON.stringify(prematureRigFrames.slice(0, 5))}`);
  const typingUnderPresence = openProbe.frames.filter(f => !f.presenceHidden && f.whisperText.length > 0);
  assert.equal(typingUnderPresence.length, 0, `opening line must not start typing behind presence screen: ${JSON.stringify(typingUnderPresence.slice(0, 3))}`);

  // --- 1b. Read the transcript while a continuation is pending, including across its arrival. ---
  mock.state.openSceneTools = [];
  mock.state.openSceneDelayMs = 0;
  mock.state.writerDelayMs = 40;

  await frame.locator('#dialog.is-ready').waitFor({ timeout: 10_000 });
  await frame.locator('#dialog').click();
  await frame.locator('#choices.is-open').waitFor({ timeout: 10_000 });
  const pending = Promise.withResolvers();
  mock.state.heldWriterReply = pending.promise;
  const backlog = frame.locator('.dialog-backlog');
  const leave = frame.getByRole('button', { name: '主动合上手记' });
  const loading = frame.locator('#dialog[data-agent-loading]');
  let transcript;
  try {
    await frame.locator('#choices.is-open .choice').filter({ hasText: '递给她温水' }).click();
    await loading.waitFor();
    assert.ok(await leave.isDisabled());
    await frame.locator('[data-dialog-log]').click();
    await backlog.waitFor({ timeout: 3000 });
    assert.match(await backlog.innerText(), /这里的光，和窗外不太一样/);
    await page.keyboard.press('Escape');
    await backlog.waitFor({ state: 'hidden' });
    await frame.locator('[data-dialog-hide]').click();
    await frame.locator('.dialog-restore[open]').waitFor({ timeout: 3000 });
    await page.keyboard.press('h');
    await frame.locator('.dialog-restore').waitFor({ state: 'hidden' });
    await frame.locator('#dialog').click();
    await page.keyboard.press('1');
    await page.keyboard.press('l');
    await backlog.waitFor({ timeout: 3000 });
    transcript = await backlog.innerText();
    assert.ok(await loading.isVisible());
  } finally {
    pending.resolve('<beat speaker="inner">我把温水递了过去。</beat>' +
      '<beat speaker="lutie">暖暖的。</beat><choices>[{"label":"再坐一会儿","hint":"继续聊聊"}]</choices>');
  }
  await loading.waitFor({ state: 'detached' });
  await frame.locator('#dialog.is-ready').waitFor({ timeout: 10_000 });
  assert.equal(commandCounts.get('respondScene'), 1);
  assert.ok(await backlog.evaluate(el => el.open && el.contains(document.activeElement)));
  assert.equal(await backlog.innerText(), transcript);
  await page.keyboard.press('l');
  await backlog.waitFor({ state: 'hidden' });
  assert.equal(await frame.locator('#whisper').innerText(), '我把温水递了过去。');

  // --- 1c. Close scene -> verify background settlement does not leak activity -> season failure cancel -> slow season reveal & 0 web flashback ---
  await frame.locator('#dialog').click();
  await frame.locator('#choices.is-open').waitFor({ timeout: 10_000 });
  const draft = frame.locator('#sceneInputForm input');
  await draft.fill('还想再坐一会儿。');
  await leave.click();
  const confirmation = frame.getByRole('alertdialog', { name: '结束这次相处？' });
  await confirmation.getByRole('button', { name: '继续相处' }).click();
  await confirmation.waitFor({ state: 'hidden' });
  assert.equal(await draft.inputValue(), '还想再坐一会儿。');
  assert.ok(await frame.locator('#choices.is-open').isVisible());
  assert.equal(commandCounts.get('respondScene'), 1);
  await leave.click();
  await confirmation.getByRole('button', { name: '合上手记' }).click();
  await frame.locator('#whisper').filter({ hasText: '我轻声收拾好茶杯' }).waitFor({ timeout: 15_000 });
  assert.equal(commandCounts.get('respondScene'), 2);
  assert.ok(await leave.isHidden());
  await frame.locator('#dialog.is-ready').waitFor({ timeout: 10_000 });
  await frame.locator('#dialog').click();
  await frame.locator('#whisper').filter({ hasText: '明天再来看光吧' }).waitFor({ timeout: 10_000 });
  await frame.locator('#dialog.is-ready').waitFor({ timeout: 10_000 });
  await frame.locator('#dialog').click();

  // Wait for journal/ledger card and enter concept web.
  await frame.locator('#ledgerEnter').waitFor({ state: 'visible', timeout: 15_000 });
  const bgActivities = sse.events.filter(e => e.event === 'activity' && e.data.clientRequestId.startsWith('background/'));
  assert.equal(bgActivities.length, 0, 'background settlement must never emit public activity');

  await frame.locator('#ledgerEnter').click();
  await frame.locator('#stage[data-mode="web"]').waitFor({ timeout: 10_000 });

  // Season failure -> modal retry revives frozen orb, streams real season activities, hands off cleanly with 0 web flashback.
  mock.state.seasonDelayMs = 260;
  mock.state.failNextSeason = 1;
  await installFrameProbe(frame);
  await frame.locator('.web__finish').click();
  if (await frame.locator('#actionConfirm [data-answer="accept"]').isVisible().catch(() => false)) {
    await frame.locator('#actionConfirm [data-answer="accept"]').click();
  }
  await frame.locator('#agentPresence[data-frozen="error"]').waitFor({ state: 'visible', timeout: 10_000 });
  await frame.getByRole('button', { name: '重新尝试', exact: true }).click();
  await frame.locator('#seasonSequence').waitFor({ state: 'visible', timeout: 15_000 });
  await frame.locator('#seasonSequence').waitFor({ state: 'hidden', timeout: 15_000 });
  const seasonProbe = await stopFrameProbe(frame);

  const seasonLabels = seasonProbe.stepLog.map(s => s.label);
  assert.ok(seasonLabels.includes('回顾本季的相处'), `missing season prep label in ${JSON.stringify(seasonLabels)}`);
  assert.ok(seasonLabels.includes('核对本季的变化'), `missing season tool label in ${JSON.stringify(seasonLabels)}`);

  const firstPresenceIdx = seasonProbe.frames.findIndex(f => !f.presenceHidden);
  assert.ok(firstPresenceIdx >= 0, 'season waiting screen should appear');
  const afterPresenceFrames = seasonProbe.frames.slice(firstPresenceIdx);
  // Concept web must never appear behind presence or flash back between presence hide and season ceremony.
  const webBehindPresence = afterPresenceFrames.filter(f => !f.presenceHidden && f.mode === 'web');
  assert.equal(webBehindPresence.length, 0, 'concept web must close before showing presence');
  const webFlashbackFrames = afterPresenceFrames.filter(f => f.presenceHidden && f.seasonHidden && f.webAlpha > 0.05);
  assert.equal(webFlashbackFrames.length, 0, `concept web flashed back after presence hide: ${JSON.stringify(webFlashbackFrames.slice(0, 5))}`);
  assert.equal(seasonProbe.frames.at(-1).hudInert, false, 'HUD must not remain inert after season ceremony');

  console.log('[D-telemetry] play-mode openScene frames:', openProbe.frames.length,
    'firstPresenceT:', openProbe.frames.find(f => !f.presenceHidden)?.t,
    'firstActT:', openProbe.frames[firstActIdx]?.t,
    'longTasks:', JSON.stringify(openProbe.longTasks));
  console.log('[D-telemetry] play-mode season frames:', seasonProbe.frames.length,
    'firstPresenceT:', seasonProbe.frames[firstPresenceIdx]?.t,
    'firstSeasonT:', seasonProbe.frames.find(f => !f.seasonHidden)?.t,
    'longTasks:', JSON.stringify(seasonProbe.longTasks));
  assert.deepEqual(pageErrors, [], `unexpected page errors: ${pageErrors.join('; ')}`);
});

test('workbench mode covers cancel/retry, drawer retry activity handoff, medium/fast/reduced-motion swaps, receipt replay and A->B->A session isolation', async t => {
  const { mock, hostOrigin, surfaceOrigin } = await prepareStageEnv(t, { play: false });

  const boot = await fetch(`${hostOrigin}/api/bootstrap`).then(r => r.json());
  assert.equal(boot.capabilities.inspector, true, 'workbench must enable inspector');
  assert.equal(boot.capabilities.activity, true, 'workbench must advertise public activity');

  const browser = await chromium.launch({
    args: process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] : [],
  });
  t.after(() => browser.close());

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto(`${hostOrigin}/?view=play`, { waitUntil: 'domcontentloaded' });
  const frame = await waitForSurfaceFrame(page, surfaceOrigin);
  await enterObservationRoom(frame);

  // --- 2a. openScene failure -> Cancel entry (returnBeforeEntry) returns to valid playable state ---
  const beforeCancel = await fetch(`${hostOrigin}/api/view`).then(r => r.json());
  mock.state.openSceneDelayMs = 140;
  mock.state.failNextOpenScene = 1;
  await openLivingConfirm(frame);
  await frame.locator('#actionConfirm [data-answer="accept"]').click();
  await frame.locator('#agentPresence[data-frozen="error"]').waitFor({ state: 'visible', timeout: 10_000 });
  await frame.getByRole('button', { name: '取消入场', exact: true }).click();
  await frame.locator('#agentPresence').waitFor({ state: 'hidden', timeout: 10_000 });
  await frame.locator('#stage[data-mode="observe"]').waitFor({ timeout: 10_000 });
  const afterCancel = await fetch(`${hostOrigin}/api/view`).then(r => r.json());
  assert.equal(afterCancel.branchId, beforeCancel.branchId);
  assert.deepEqual(afterCancel.branches, beforeCancel.branches);
  assert.equal(afterCancel.checkpointId, beforeCancel.checkpointId);
  assert.equal(afterCancel.view.chamber.phase, 'brief');

  // --- 2b. openScene failure -> Drawer retry (ui.surface.retry) revives frozen presence and streams live activity ---
  mock.state.openSceneDelayMs = 150;
  mock.state.writerDelayMs = 160;
  mock.state.openSceneTools = [{ name: 'inspect_stars', args: { names: ['光'] } }];
  mock.state.failNextOpenScene = 1;

  await openLivingConfirm(frame);
  await installFrameProbe(frame);
  await frame.locator('#actionConfirm [data-answer="accept"]').click();
  await frame.locator('#agentPresence[data-frozen="error"]').waitFor({ state: 'visible', timeout: 10_000 });
  const modalRetryBtn = frame.getByRole('button', { name: '重新尝试', exact: true });
  await modalRetryBtn.waitFor({ state: 'visible', timeout: 10_000 });

  // Open Workbench drawer and click drawer retry while game recover modal is still open.
  await page.getByRole('button', { name: '打开观测工作台' }).click();
  const drawerRetryBtn = page.getByRole('button', { name: '重试本轮' });
  await drawerRetryBtn.waitFor({ state: 'visible', timeout: 10_000 });
  await drawerRetryBtn.click();

  await modalRetryBtn.waitFor({ state: 'hidden', timeout: 10_000 });
  await frame.locator('#whisper').filter({ hasText: '屋里的光线很静' }).waitFor({ state: 'visible', timeout: 20_000 });
  const drawerProbe = await stopFrameProbe(frame);
  const drawerLabels = drawerProbe.stepLog.map(s => s.label);
  assert.ok(drawerLabels.includes('查阅星图'), `drawer retry must stream live activities, got ${JSON.stringify(drawerLabels)}`);
  assert.ok(drawerLabels.includes('已收到开场回应'), `drawer retry must receive writer_result response, got ${JSON.stringify(drawerLabels)}`);
  await page.getByRole('button', { name: '收起工作台' }).click();

  const postCommand = async body => {
    const res = await fetch(`${hostOrigin}/api/command`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: hostOrigin },
      body: JSON.stringify(body),
    });
    assert.equal(res.status, 200, `POST /api/command ${body.action} failed: ${res.status}`);
    return res.json();
  };

  // --- 2c. Receipt replay does not emit duplicate activity ---
  const cur = await fetch(`${hostOrigin}/api/view`).then(r => r.json());
  const replayReqId = randomUUID();
  const firstNoop = await postCommand({
    sessionId: cur.sessionId, branchId: cur.branchId, mountId: cur.mountId, mountEpoch: cur.mountEpoch,
    clientRequestId: replayReqId, expectedCheckpointId: cur.checkpointId, action: 'continue', payload: {},
  });
  const secondNoop = await postCommand({
    sessionId: cur.sessionId, branchId: cur.branchId, mountId: cur.mountId, mountEpoch: cur.mountEpoch,
    clientRequestId: replayReqId, expectedCheckpointId: cur.checkpointId, action: 'continue', payload: {},
  });
  assert.equal(firstNoop.receipt.replayed, false);
  assert.equal(secondNoop.receipt.replayed, true);

  // --- 2d. Medium-speed response (~150ms) + in-game modal retry + zero mid-fade snap ---
  // Fork back to brief via newObservation to get a clean entry point.
  const preNew = await fetch(`${hostOrigin}/api/view`).then(r => r.json());
  await postCommand({
    sessionId: preNew.sessionId, branchId: preNew.branchId, mountId: preNew.mountId, mountEpoch: preNew.mountEpoch,
    clientRequestId: randomUUID(), expectedCheckpointId: preNew.checkpointId, action: 'newObservation', payload: {},
  });
  await enterObservationRoom(frame);

  mock.state.openSceneTools = [];
  mock.state.openSceneDelayMs = 70;
  mock.state.writerDelayMs = 80;
  mock.state.failNextOpenScene = 1;
  await openLivingConfirm(frame);
  await frame.locator('#actionConfirm [data-answer="accept"]').click();
  await frame.locator('#agentPresence[data-frozen="error"]').waitFor({ state: 'visible', timeout: 10_000 });
  await installFrameProbe(frame);
  await frame.getByRole('button', { name: '重新尝试', exact: true }).click();
  await frame.locator('#whisper').filter({ hasText: '屋里的光线很静' }).waitFor({ state: 'visible', timeout: 15_000 });
  const medProbe = await stopFrameProbe(frame);
  // Check no hard snap from presence visible -> hidden under a half-transparent veil.
  let midFadeSnaps = 0;
  for (let i = 1; i < medProbe.frames.length; i++) {
    const prev = medProbe.frames[i - 1], now = medProbe.frames[i];
    if (!prev.presenceHidden && now.presenceHidden && now.veilOpacity > 0.05 && now.veilOpacity < 0.88) {
      midFadeSnaps++;
    }
  }
  assert.equal(midFadeSnaps, 0, 'medium response must never hard-cut presence under a half-transparent veil');

  // --- 2e. Session/Branch switch A -> B -> A isolation while A is in-flight ---
  const beforeSwitch = await fetch(`${hostOrigin}/api/view`).then(r => r.json());
  await postCommand({
    sessionId: beforeSwitch.sessionId, branchId: beforeSwitch.branchId, mountId: beforeSwitch.mountId, mountEpoch: beforeSwitch.mountEpoch,
    clientRequestId: randomUUID(), expectedCheckpointId: beforeSwitch.checkpointId, action: 'newObservation', payload: {},
  });
  await enterObservationRoom(frame);
  const viewA = await fetch(`${hostOrigin}/api/view`).then(r => r.json());
  const branchA = viewA.branchId;
  // Create sibling branch B at the same brief checkpoint, then switch back to A.
  const forkedB = await postCommand({
    sessionId: viewA.sessionId, branchId: viewA.branchId, mountId: viewA.mountId, mountEpoch: viewA.mountEpoch,
    clientRequestId: randomUUID(), expectedCheckpointId: viewA.checkpointId, action: 'fork', payload: { sourceCheckpointId: viewA.checkpointId },
  });
  const branchB = forkedB.snapshot.branchId;
  await postCommand({
    sessionId: forkedB.snapshot.sessionId, branchId: branchB, mountId: forkedB.snapshot.mountId, mountEpoch: forkedB.snapshot.mountEpoch,
    clientRequestId: randomUUID(), expectedCheckpointId: forkedB.snapshot.checkpointId, action: 'switch', payload: { branchId: branchA },
  });
  await enterObservationRoom(frame);

  // Hold A's openScene in flight, switch to B, then release A's mock and verify B stays completely clean.
  let arrivedA, releaseA;
  const arrivedPromise = new Promise(r => { arrivedA = r; });
  const gatePromise = new Promise(r => { releaseA = r; });
  mock.state.openSceneDelayMs = 0;
  mock.state.writerDelayMs = 0;
  mock.state.holdOpenScene = { arrived: arrivedA, gate: gatePromise };

  await openLivingConfirm(frame);
  await frame.locator('#actionConfirm [data-answer="accept"]').click();
  await arrivedPromise;
  await frame.locator('#agentPresence').waitFor({ state: 'visible', timeout: 10_000 });

  // Switch mount to branch B while A's openScene is blocked.
  const onA = await fetch(`${hostOrigin}/api/view`).then(r => r.json());
  await postCommand({
    sessionId: onA.sessionId, branchId: onA.branchId, mountId: onA.mountId, mountEpoch: onA.mountEpoch,
    clientRequestId: randomUUID(), expectedCheckpointId: onA.checkpointId, action: 'switch', payload: { branchId: branchB },
  });
  // Presence must immediately hide on replace/sessionReset.
  await frame.locator('#agentPresence').waitFor({ state: 'hidden', timeout: 10_000 });
  releaseA();
  await page.waitForTimeout(300);
  assert.equal(await frame.locator('#agentPresence').isVisible(), false, 'late events from A must not show presence on B');
  assert.equal(await frame.evaluate(() => window.Lutie.Theatre.phase()), 'idle', 'B must stay idle in brief phase');

  // Switch back B -> A and verify A is clean (cancelled openScene leaves A in prelude/usable state or clean observe).
  const onB = await fetch(`${hostOrigin}/api/view`).then(r => r.json());
  await postCommand({
    sessionId: onB.sessionId, branchId: onB.branchId, mountId: onB.mountId, mountEpoch: onB.mountEpoch,
    clientRequestId: randomUUID(), expectedCheckpointId: onB.checkpointId, action: 'switch', payload: { branchId: branchA },
  });
  // Wait for A's prelude auto-open (since A entered scene before cancel) to finish cleanly.
  await frame.locator('#whisper').filter({ hasText: '屋里的光线很静' }).waitFor({ state: 'visible', timeout: 15_000 });
  await frame.locator('#agentPresence').waitFor({ state: 'hidden', timeout: 10_000 });

  // --- 2f. Fast response (0ms) + reducedMotion: 'reduce' ---
  // Reset to a fresh brief before opening the reduced-motion browser context.
  const rmBefore = await fetch(`${hostOrigin}/api/view`).then(r => r.json());
  await postCommand({
    sessionId: rmBefore.sessionId, branchId: rmBefore.branchId, mountId: rmBefore.mountId, mountEpoch: rmBefore.mountEpoch,
    clientRequestId: randomUUID(), expectedCheckpointId: rmBefore.checkpointId, action: 'newObservation', payload: {},
  });
  await page.close();
  await context.close();
  const rmContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rmPage = await rmContext.newPage();
  rmPage.on('pageerror', err => pageErrors.push(err.message));

  await rmPage.goto(`${hostOrigin}/?view=play`, { waitUntil: 'domcontentloaded' });
  const rmFrame = await waitForSurfaceFrame(rmPage, surfaceOrigin);
  await enterObservationRoom(rmFrame);
  mock.state.openSceneDelayMs = 0;
  mock.state.writerDelayMs = 0;
  await openLivingConfirm(rmFrame);
  await installFrameProbe(rmFrame);
  await rmFrame.locator('#actionConfirm [data-answer="accept"]').click();
  await rmFrame.locator('#whisper').filter({ hasText: '屋里的光线很静' }).waitFor({ state: 'visible', timeout: 15_000 });
  const rmProbe = await stopFrameProbe(rmFrame);
  assert.equal(await rmFrame.locator('#agentPresence').isVisible(), false, 'reduced-motion fast entry must release presence');
  const rmFirstAct = rmProbe.frames.findIndex(f => f.phase === 'act' && f.presenceHidden);
  const rmPremature = rmFirstAct > 0 ? rmProbe.frames.slice(0, rmFirstAct).filter(f =>
    f.mode === 'observe' && f.presenceHidden && f.veilOpacity < 0.85 && f.lutieAlpha > 0.05,
  ) : [];
  assert.equal(rmPremature.length, 0, `reduced-motion premature rig frames: ${JSON.stringify(rmPremature)}`);

  await rmContext.close();
  assert.deepEqual(pageErrors, [], `unexpected page errors: ${pageErrors.join('; ')}`);
});
