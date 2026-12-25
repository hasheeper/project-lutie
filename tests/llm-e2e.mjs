import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';
import * as E from '../src/game/engine-v3.ts';
import { birthStar, newWeb, reinforce } from '../src/game/concept-graph.ts';
import { acceptConfirmation, performPlay } from './player.mjs';

const STORAGE_KEY = 'lutie.game.core.v3';
const CONFIG_KEY = 'lutie.llm.config.v1';
const STYLE_MARK = '【定制语感标识】像水贴玻璃那样安静';
const ENGINEERING_JARGON = /\b(?:GM|Turn|JSON|XML|Token|Prompt)\b/i;

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-goog-api-key',
  };
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

async function startDualProtocolServers(handler) {
  const calls = { openai: [], gemini: [] };
  const serverErrors = [];
  const openSockets = new Set();

  function makeServer(protocol) {
    const server = http.createServer(async (req, res) => {
      const headers = corsHeaders();
      try {
        if (req.method === 'OPTIONS') {
          res.writeHead(204, headers);
          res.end();
          return;
        }
        const body = await readJson(req);
        const url = req.url ?? '';
        if (protocol === 'openai') {
          assert.equal(req.headers.authorization, 'Bearer oai-secret-key', 'OpenAI auth header mismatch');
          assert.equal(url, '/v1/chat/completions', 'OpenAI endpoint path mismatch');
          assert.equal(body.stream, false, 'OpenAI must use non-streaming');
          assert.equal(body.response_format, undefined, 'OpenAI must not use response_format');
          assert.equal(body.tools, undefined, 'OpenAI must not use native function calling');
          assert.equal(body.tool_choice, undefined, 'OpenAI must not use tool_choice');
        } else {
          assert.equal(req.headers['x-goog-api-key'], 'gem-secret-key', 'Gemini auth header mismatch');
          assert.match(url, /^\/v1beta\/models\/[^/]+:generateContent$/, 'Gemini endpoint path mismatch');
          assert.equal(body.generationConfig?.responseSchema, undefined, 'Gemini must not use responseSchema');
          assert.equal(body.generationConfig?.responseMimeType, undefined, 'Gemini must not use responseMimeType');
          assert.equal(body.tools, undefined, 'Gemini must not use native tools');
          assert.ok(Array.isArray(body.contents) && body.contents.length > 0, 'Gemini contents required');
        }

        const system = protocol === 'openai'
          ? (body.messages?.[0]?.content ?? '')
          : (body.systemInstruction?.parts?.map(p => p.text).join('') ?? '');
        const messages = protocol === 'openai'
          ? (body.messages?.slice(1) ?? [])
          : (body.contents ?? []).map(c => ({
              role: c.role === 'model' ? 'assistant' : 'user',
              content: (c.parts ?? []).map(p => p.text).join(''),
            }));

        const record = { protocol, url, system, messages, body };
        calls[protocol].push(record);

        const outcome = await handler(record, req);
        if (res.destroyed || res.writableEnded) return;
        if (outcome.hang) {
          await new Promise(resolve => {
            const timer = setTimeout(resolve, 15000);
            timer.unref();
            res.once('close', () => { clearTimeout(timer); resolve(); });
          });
          if (!res.destroyed && !res.writableEnded) {
            res.writeHead(504, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('delayed timeout fallback');
          }
          return;
        }
        if (outcome.status && outcome.status !== 200) {
          res.writeHead(outcome.status, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
          res.end(outcome.body ?? ('HTTP ' + outcome.status));
          return;
        }
        const payload = protocol === 'openai'
          ? { choices: [{ message: { reasoning_content: 'OpenAI 内部思考片段', content: outcome.text } }] }
          : { candidates: [{ content: { parts: [{ thought: true, text: 'Gemini 内部思考片段' }, { text: outcome.text }] } }] };
        res.writeHead(200, { ...headers, 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(payload));
      } catch (err) {
        serverErrors.push(err);
        console.error('[mock-server-error]', protocol, req.url, err);
        if (!res.writableEnded) {
          res.writeHead(599, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
          res.end(err instanceof Error ? err.stack || err.message : String(err));
        }
      }
    });
    server.on('connection', socket => {
      openSockets.add(socket);
      socket.once('close', () => openSockets.delete(socket));
    });
    return server;
  }

  const openaiServer = makeServer('openai');
  const geminiServer = makeServer('gemini');
  await new Promise(resolve => openaiServer.listen(0, '127.0.0.1', resolve));
  await new Promise(resolve => geminiServer.listen(0, '127.0.0.1', resolve));

  return {
    calls,
    serverErrors,
    openaiBase: 'http://127.0.0.1:' + openaiServer.address().port + '/v1',
    geminiBase: 'http://127.0.0.1:' + geminiServer.address().port,
    close: async () => {
      for (const s of openSockets) s.destroy();
      await Promise.all([
        new Promise(r => openaiServer.close(() => r())),
        new Promise(r => geminiServer.close(() => r())),
      ]);
    },
  };
}

function makeLastSeasonSeed() {
  let state = E.startNewRun();
  while (state.run.slice < 42) {
    const scene = E.playScene(E.commitAction(state, { kind: 'room', room: 'pool' }));
    state = E.advanceSlice(E.enterWebStep(E.settleSlice(E.applyChoice(scene, 0))));
  }
  // A surviving home fruit offers the dialogue finale with free replies.
  const web = birthStar(reinforce(newWeb(), 'water'), { name:'依恋', points:{p:0,k:10,m:30} },
    'living', ['water','name'], 20, 1, {id:'home',role:'fruit'});
  web.fruitMaturedAt.home = 20;
  web.nodes.home.bodyShield = 100;
  return { ...state, run: { ...state.run, web, tides:undefined, knots:undefined, inspirationBonus: 2, inspiration: 2 } };
}

test('dual-protocol real-HTTP E2E: recovery, unbounded GM tools, reload rebuild, waning growth, finale and offline parity', async t => {
  const appServer = await preview({
    configFile: false,
    build: { outDir: '.' },
    logLevel: 'silent',
    preview: { host: '127.0.0.1', port: 0 },
  });
  t.after(() => appServer.close());
  const origin = 'http://127.0.0.1:' + appServer.httpServer.address().port;

  // Scenario state machine for both real local Mock OpenAI & Gemini HTTP servers.
  const counters = {
    whisperFail: 0,
    whisperRepair: 0,
    officeBriefStep: 0,
    officeReply: 0,
    officeSettle: 0,
    edgeText: 0,
    seasonSettle: 0,
    waningBrief: 0,
    waningReply: 0,
    waningSettle: 0,
    endingBrief: 0,
    endingReply: 0,
    endingNote: 0,
  };
  let phase = 'whisper';
  let releaseFirstSettle;
  const firstSettleDone = new Promise(r => { releaseFirstSettle = r; });

  const mock = await startDualProtocolServers(async (req) => {
    const { system, messages } = req;
    const isRepair = system.includes('仅修复所给文本的输出格式');

    // Verify stylePrompt routing: Writer & Fast carry stylePrompt; GM NEVER receives stylePrompt.
    const isGm = system.includes('<scene_brief>') || system.includes('<scene_settle>') || system.includes('<season_settlement>');
    if (isGm && !isRepair) {
      assert.equal(system.includes(STYLE_MARK), false, 'GM prompt must NOT receive stylePrompt');
    } else if (!isRepair) {
      assert.equal(system.includes(STYLE_MARK), true, 'Writer/Fast prompt must include stylePrompt');
    }

    // 1. Format repair calls (runWithFormatRepair uses fast slot)
    if (isRepair) {
      if (system.includes('<lutie>')) {
        counters.whisperRepair++;
        return { text: '<think>整理一下词句</think><cue>{"expr":"happy","body":"nod","glass":true}</cue><lutie>光贴在玻璃上。</lutie>' };
      }
    }

    // 2. Observation window whispers
    if (system.includes('<lutie>')) {
      const lastUser = messages.at(-1)?.content ?? '';
      if (lastUser.includes('超时我就先不说了')) {
        return { hang: true };
      }
      if (req.protocol === 'openai') {
        const statuses = [401, 429, 500];
        const status = statuses[Math.min(counters.whisperFail++, statuses.length - 1)];
        return { status, body: 'simulated ' + status };
      }
      // Switched to Gemini: return broken format first to prove fast-model format repair
      return { text: '只有半句碎语，故意不带标签' };
    }

    if (system.includes('<edge_text>')) {
      counters.edgeText++;
      throw Error('Pending links must not call a model');
    }

    // 4. GM Scene Opening Brief (Gemini) — 4 tool rounds (>3) in office phase!
    if (system.includes('<scene_brief>')) {
      assert.equal(req.protocol, 'gemini', 'GM brief should run on Gemini');
      if (phase === 'office') {
        const step = ++counters.officeBriefStep;
        if (step === 1) return { text: '<tool>{"name":"inspect_stars","args":{"names":["玻璃"]}}</tool>' };
        if (step === 2) return { text: '<tool>{"name":"trace_links","args":{"names":["水"],"depth":1}}</tool>' };
        if (step === 3) return { text: '<tool>{"name":"recall_snapshots","args":{}}</tool>' };
        if (step === 4) {
          return {
            text: '<tool>{"name":"inspect_stars","args":{"names":["水"]}}</tool>' +
              '<tool>{"name":"inspect_stars","args":{"names":["光"]}}</tool>',
          };
        }
        return { text: '<scene_brief>{"focus":"玻璃","relatedStars":["玻璃","水"],"tone":"清透","direction":"沿着玻璃听水"}</scene_brief>' };
      }
      if (phase === 'waning') {
        counters.waningBrief++;
        return { text: '<scene_brief>{"focus":"水","relatedStars":["水","光"],"tone":"微凉","direction":"退潮时守住一点光"}</scene_brief>' };
      }
      if (phase === 'ending') {
        counters.endingBrief++;
        return { text: '<scene_brief>{"focus":"水","relatedStars":["水"],"tone":"宁静","direction":"最后一程告别"}</scene_brief>' };
      }
    }

    // 5. GM Scene Settlement & Finale Archive Note (Gemini)
    if (system.includes('<scene_settle>')) {
      assert.equal(req.protocol, 'gemini', 'GM settle should run on Gemini');
      if (system.includes('归档批注')) {
        counters.endingNote++;
        return { text: '<scene_settle>{"gmNote":"这一世最后停在温热的水面。"}</scene_settle>' };
      }
      if (phase === 'office') {
        counters.officeSettle++;
        if (counters.officeSettle === 1) {
          setTimeout(() => releaseFirstSettle(), 10);
          return { status: 500, body: 'settle temporary failure before reload' };
        }
        return {
          text: '<scene_settle>{"focusStar":"玻璃","satellites":[{"host":"玻璃","name":"余温","p":5,"k":4,"m":4},{"host":"玻璃","name":"薄雾","p":3,"k":5,"m":2}],"links":[{"from":"水","to":"玻璃","bridgeZh":"映出波纹"}]}</scene_settle>',
        };
      }
      if (phase === 'waning') {
        counters.waningSettle++;
        return {
          text: '<scene_settle>{"focusStar":"水","satellites":[{"host":"水","name":"逆潮微光","p":8,"k":2,"m":1}],"links":[{"from":"光","to":"玻璃","bridgeZh":"潮落仍亮"}]}</scene_settle>',
        };
      }
    }

    // 6. GM Season Settlement (Gemini)
    if (system.includes('<season_settlement>')) {
      assert.equal(req.protocol, 'gemini', 'GM season processing should run on Gemini');
      counters.seasonSettle++;
      if (phase === 'office') {
        return {
          text: '<season_settlement>{"promote":[{"satellite":{"host":"玻璃","name":"余温"},"p":12,"k":10,"m":10,"bridgeZh":"玻璃生出暖意"}],"brewingPool":[{"id":"glass-water","nodeIds":["玻璃","水"],"note":"窗前还有回声"}],"nextSeasonMemo":"杯沿上的温水"}</season_settlement>',
        };
      }
      return { text: '<season_settlement>{}</season_settlement>' };
    }

    // 7. Writer Opening & Continuation (OpenAI)
    if (system.includes('<beat ')) {
      assert.equal(req.protocol, 'openai', 'Writer should run on OpenAI');
      if (system.includes('开场必须')) {
        return {
          text: '<think>组织开场节奏</think><beat speaker="inner"><text>玻璃后面有轻微的水光。</text><exp-think>安静上浮注视玻璃外侧，适合舒展张臂与微弱脉动。</exp-think><cue expr="calm" body="open" glow="steady" pulse="true" glass="false"/></beat><beat speaker="lutie"><text>你靠近了一点吗？</text><exp-think>表层是轻声确认，带着好奇试探，切歪头探询并贴近玻璃。</exp-think><cue expr="curious" body="peek" glow="pulse" pulse="true" glass="true"/></beat><choices>[{"label":"把手贴近","hint":"静静等她","tendency":"gentle"},{"label":"轻叩两下","hint":"给她节拍","tendency":"guide"}]</choices>',
        };
      }
      if (phase === 'office') {
        counters.officeReply++;
        if (counters.officeReply === 1) {
          return {
            text: '<beat speaker="lutie" expr="happy" body="nod">杯沿是暖的。</beat><choices>[{"label":"再停一会儿","hint":"听玻璃余温","tendency":"gentle"}]</choices>',
          };
        }
        return {
          text: '<beat speaker="inner">水声在掌心下慢了下来。</beat><beat speaker="lutie" expr="calm">我记住这层暖意了。</beat><snapshot>我记住这层暖意了。</snapshot><journal>隔着玻璃留下一小片温热。</journal>',
        };
      }
      if (phase === 'waning') {
        counters.waningReply++;
        return {
          text: '<beat speaker="lutie" expr="calm">水退得很快，可光还浮在上面。</beat><snapshot>光还浮在上面。</snapshot><journal>退潮里仍有一粒微光落了下来。</journal>',
        };
      }
      if (phase === 'ending') {
        counters.endingReply++;
        if (counters.endingReply === 1) {
          return {
            text: '<beat speaker="lutie" expr="happy">我也记着你的手。</beat><choices>[{"label":"轻声道别","hint":"把这一程收好","tendency":"gentle"}]</choices>',
          };
        }
        return {
          text: '<beat speaker="lutie" expr="calm">灯熄之前，水面还是暖的。</beat><snapshot>水面还是暖的。</snapshot><journal>最后一程留在温热的水里。</journal>',
        };
      }
    }

    throw new Error('Unhandled mock request: ' + JSON.stringify({ protocol: req.protocol, system: system.slice(0, 120) }));
  });
  t.after(() => mock.close());

  const browser = await chromium.launch({
    args: [
      '--no-proxy-server',
      ...(process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] : []),
    ],
  });
  t.after(() => browser.close());

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  const exceptions = [];
  page.on('pageerror', err => exceptions.push(err.message));

  const initialConfig = {
    mode: 'online',
    stylePrompt: STYLE_MARK,
    regexRules: [],
    providers: [
      { id: 'oai', name: '本地OpenAI', protocol: 'openai', baseUrl: mock.openaiBase, apiKey: 'oai-secret-key', model: 'gpt-mock' },
      { id: 'gem', name: '本地Gemini', protocol: 'gemini', baseUrl: mock.geminiBase, apiKey: 'gem-secret-key', model: 'gemini-mock' },
    ],
    slots: {
      fast: { providerId: 'oai', model: 'fast-oai', timeoutSec: 5 },
      gm: { providerId: 'gem', model: 'gm-gem', timeoutSec: 60 },
      writer: { providerId: 'oai', model: 'writer-oai', timeoutSec: 60 },
    },
  };

  await page.addInitScript(({ cfg, key, saveKey, seed }) => {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, JSON.stringify(cfg));
    localStorage.setItem(saveKey, JSON.stringify(seed));
  }, { cfg: initialConfig, key: CONFIG_KEY, saveKey: STORAGE_KEY, seed: E.selectAir(E.startNewRun(),'tide') });

  const readSave = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), STORAGE_KEY);
  const loaded = () => page.waitForFunction(() => window.Lutie?.Rooms && !document.querySelector('#stage').dataset.routing);
  const modal = page.locator('#actionConfirm');
  const dialog = page.locator('#dialog');
  const modalBtn = name => modal.getByRole('button', { name, exact: true });
  const freeField = page.getByRole('textbox', { name: '自由回应' });

  async function sendWhisper(text) {
    if (await dialog.getAttribute('data-whisper') === 'responding') await dialog.click();
    await page.locator('#whisperDock').click();
    await page.locator('#whisperInput').fill(text);
    await page.locator('#whisperInput').press('Enter');
  }

  async function enterRoom(zone) {
    await page.locator('#mapEntry').press('Enter');
    await page.locator(`.callout[data-zone="${zone}"]`).click();
    await page.locator('[data-map-action="enter-room"]').click();
    await acceptConfirmation(page);
  }

  async function advanceToChoices() {
    await page.waitForFunction(() =>
      document.querySelector('#choices.is-open') || document.querySelector('#dialog.is-ready'),
    );
    for (let i = 0; i < 6; i++) {
      if (await page.locator('#choices.is-open .choice').first().isVisible()) return;
      await dialog.click();
      await page.waitForTimeout(80);
    }
    await page.locator('#choices.is-open .choice').first().waitFor();
  }

  // ── Phase 1: Observation Window Whisper (401 → 429 → 500 → OpenAI→Gemini switch + repair + real timeout + abandon) ──
  await page.goto(origin + '/prototype/?skipTitle=1', { waitUntil: 'domcontentloaded' });
  await loaded();

  const wait401 = page.waitForResponse(r => r.url().includes('/chat/completions'));
  await sendWhisper('灯下的水光在晃吗？');
  assert.equal((await wait401).status(), 401, 'Expected 401 on first whisper');
  assert.deepEqual(mock.serverErrors, [], 'Mock server errors on 401');
  // 401
  await modalBtn('重新尝试').waitFor();
  assert.doesNotMatch(await modal.innerText(), ENGINEERING_JARGON, 'Player modal leaked jargon on 401');
  const wait429 = page.waitForResponse(r => r.url().includes('/chat/completions'));
  await modalBtn('重新尝试').click();
  assert.equal((await wait429).status(), 429, 'Expected 429 on second whisper');
  // 429
  await modalBtn('重新尝试').waitFor();
  const wait500 = page.waitForResponse(r => r.url().includes('/chat/completions'));
  await modalBtn('重新尝试').click();
  assert.equal((await wait500).status(), 500, 'Expected 500 on third whisper');
  // 500 → open AI settings & switch fast slot from OpenAI to Gemini
  await modalBtn('前往设置与调试').waitFor();
  await modalBtn('前往设置与调试').click();

  const whisperDebug = page.getByRole('region', { name: '低语调试' });
  await whisperDebug.waitFor();
  assert.deepEqual(mock.serverErrors, [], 'Mock server errors encountered');
  assert.match(await whisperDebug.innerText(), /HTTP 500/);

  await page.getByLabel('快速模型供应商').selectOption('gem');
  const fastModelInput = page.getByLabel('快速模型模型覆盖');
  await fastModelInput.fill('fast-gem');
  await fastModelInput.press('Tab');

  await whisperDebug.getByRole('button', { name: '保存并原位重试' }).click();
  await page.waitForFunction(k => (JSON.parse(localStorage.getItem(k))?.run.whispersThisSlice ?? []).length === 1, STORAGE_KEY);
  const whispersAfterRepair = (await readSave()).run.whispersThisSlice;
  assert.deepEqual(whispersAfterRepair, [{ source:'player', input: '灯下的水光在晃吗？', reply: '光贴在玻璃上。' }]);
  assert.equal(counters.whisperRepair, 1, 'Expected fast-model format repair to fire once');

  // Real 5-second timeout + abandon (0 writes)
  await sendWhisper('这句如果超时我就先不说了');
  await modalBtn('放弃这句').waitFor({ timeout: 12000 });
  assert.doesNotMatch(await modal.innerText(), ENGINEERING_JARGON, 'Player modal leaked jargon on timeout');
  await modalBtn('前往设置与调试').click();
  await whisperDebug.waitFor();
  assert.match(await whisperDebug.innerText(), /超时/);
  await page.keyboard.press('Escape');
  await modalBtn('放弃这句').waitFor();
  await modalBtn('放弃这句').click();
  await modal.waitFor({ state: 'hidden' });
  assert.equal((await readSave()).run.whispersThisSlice.length, 1, 'Abandoned whisper must write 0 entries');

  // ── Phase 2: Multi-stage Ordinary Room + >3 GM Tool Rounds + Reload Cold Rebuild + Multi-Satellite/Link + Star Web Recovery + Promotion ──
  phase = 'office';
  await enterRoom(1); // office

  await advanceToChoices();
  await freeField.waitFor();
  assert.equal(counters.officeBriefStep, 5, 'Expected 4 GM tool rounds + 1 final brief (5 GM turns total)');
  assert.equal((await readSave()).run.turn.sceneBrief.focus, '玻璃');

  // Multi-stage turn 1: Style A free input
  await freeField.fill('我把杯沿轻轻贴上玻璃。');
  await freeField.press('Enter');
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k))?.run.turn?.decisions?.length === 1, STORAGE_KEY);

  // Multi-stage turn 2: preset choice → closes scene with settlement === null
  await page.locator('#choices.is-open .choice').first().click();
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k))?.run.turn?.settlement === null, STORAGE_KEY);
  await firstSettleDone;
  assert.equal(await modal.isVisible(), false, 'Background settlement failure must wait until final page turn');

  // Mid-season reload cold rebuild while phase === 'theatre' && turn.settlement === null
  await page.reload({ waitUntil: 'domcontentloaded' });
  await loaded();
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k))?.run.turn?.settlement?.nodeId === 'glass', STORAGE_KEY);
  assert.equal(counters.officeBriefStep, 5, 'Reload must NOT re-run GM opening brief');

  // Advance to journal & enter Star Web
  for (let i = 0; i < 8 && (await readSave()).run.phase === 'theatre'; i++) {
    await dialog.click();
  }
  await page.locator('#ledgerEnter').click();
  await page.locator('.web__finish').waitFor();

  const webBeforeLink = (await readSave()).run;
  assert.equal(webBeforeLink.inspiration,1);
  assert.equal(webBeforeLink.snapshots.length, 1);
  const satNames = Object.values(webBeforeLink.web.satellites).map(s => s.name);
  assert.ok(satNames.includes('余温') && satNames.includes('薄雾'), 'Both GM satellites must be attached');
  assert.ok(Object.values(webBeforeLink.web.edges).some(e => e.bridgeZh === '映出波纹' && e.bornSlice === webBeforeLink.slice), 'GM link must record bornSlice');

  // A player reserves the thread immediately. Only a later narrative settlement can name it.
  const star = id => page.locator(`.web__node[data-concept="${id}"]`);
  await star('water').press('Enter');
  await star('touch').press('Enter');
  await page.waitForFunction(k=>Object.values(JSON.parse(localStorage.getItem(k)).run.web.edges)
    .some(e=>e.status==='pending' && e.ends.includes('water') && e.ends.includes('touch')),STORAGE_KEY);
  assert.equal(counters.edgeText,0);
  assert.equal(await page.locator('.web__word-notice').isVisible(),false);
  assert.equal(await modal.isVisible(),false);

  // Check zero runtime backdrop-filter: blur() across active UI
  const blurCount = await page.evaluate(() =>
    [...document.querySelectorAll('#stage *, #actionConfirm *')]
      .filter(el => (getComputedStyle(el).backdropFilter || '').includes('blur(') &&
        el.checkVisibility({visibilityProperty:true,opacityProperty:true})).length,
  );
  assert.equal(blurCount, 0, 'Zero runtime backdrop-filter: blur() allowed');

  // GM Season Processing (Gemini): promote '余温' + brewingPool + nextSeasonMemo
  const beforeSeasonEnd = (await readSave()).run;
  await page.locator('.web__finish').click();
  if (beforeSeasonEnd.inspiration > 0) await acceptConfirmation(page);
  await page.waitForFunction(({ k, target }) => JSON.parse(localStorage.getItem(k))?.run.slice === target, {
    k: STORAGE_KEY,
    target: beforeSeasonEnd.slice + 1,
  });

  const slice2 = (await readSave()).run;
  assert.ok(Object.values(slice2.web.nodes).some(n => n.name === '余温' && n.alive), 'Promoted satellite must become a live star');
  assert.ok(Object.values(slice2.web.satellites).some(s => s.name === '余温' && s.status === 'promoted'), 'Satellite status must be promoted');
  assert.ok(slice2.brewingPool.some(b => b.id === 'glass-water'), 'Brewing pool must reflect GM output');
  assert.equal(slice2.nextSeasonMemo, '杯沿上的温水');

  // ── Phase 3: Cycle 7–8 Counter-Tide Growth + Decay + Interactive Finale (Dual Protocol) ──
  phase = 'waning';
  await page.evaluate(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
    key: STORAGE_KEY,
    seed: makeLastSeasonSeed(),
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await loaded();

  await enterRoom(0); // pool (Cycle 8 waning)
  await advanceToChoices();
  await page.locator('#choices.is-open .choice').first().click();
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k))?.run.turn?.settlement?.nodeId === 'water', STORAGE_KEY);
  for (let i = 0; i < 8 && (await readSave()).run.phase === 'theatre'; i++) {
    await dialog.click();
  }
  await page.locator('#ledgerEnter').click();
  await page.locator('.web__finish').waitFor();
  const web42 = (await readSave()).run;
  await page.locator('.web__finish').click();
  if (web42.inspiration > 0) await acceptConfirmation(page);
  await page.locator('#restartRun').waitFor();

  const summary = (await readSave()).run;
  assert.equal(summary.lastDecay?.slice, 42, 'Cycle 8 deterministic decay must still run');
  assert.ok(Object.values(summary.web.satellites).some(s => s.name === '逆潮微光'), 'Cycle 8 counter-tide satellite must grow');
  assert.ok(Object.values(summary.web.edges).some(e => e.bridgeZh === '潮落仍亮'), 'Cycle 8 counter-tide link must connect');

  // Interactive Finale: GM brief (Gemini) → Writer free input + preset (OpenAI) → background gmNote (Gemini) → replay
  phase = 'ending';
  await page.locator('[data-intent="keep"]').click();
  await page.locator('#restartRun').click();
  await advanceToChoices();
  await freeField.waitFor();
  await freeField.fill('谢谢你一直记着光。');
  await freeField.press('Enter');
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k))?.run.turn?.decisions?.length === 1, STORAGE_KEY);
  await page.locator('#choices.is-open .choice').first().click();
  await page.waitForFunction(k => !!JSON.parse(localStorage.getItem(k))?.run.turn?.settlement?.gmNote, STORAGE_KEY);
  for (let i = 0; i < 8 && !(await readSave()).run.ending; i++) {
    await dialog.click();
  }
  await page.getByText('这一世最后停在温热的水面。', { exact: true }).waitFor();
  await page.getByRole('button', { name: '重温尾声' }).click();
  await page.locator('[data-memory-replay]').waitFor();

  // Confirm both real HTTP protocol servers were exercised end-to-end
  assert.ok(mock.calls.openai.length >= 7, 'Expected multiple real OpenAI HTTP calls');
  assert.ok(mock.calls.gemini.length >= 12, 'Expected multiple real Gemini HTTP calls');

  // ── Phase 4: Pure Offline Mode 0-Network Regression across BOTH HTTP Servers ──
  const countsBeforeOffline = { openai: mock.calls.openai.length, gemini: mock.calls.gemini.length };
  await page.evaluate(({ cfgKey, saveKey, cfg }) => {
    localStorage.setItem(cfgKey, JSON.stringify({ ...cfg, mode: 'offline' }));
    localStorage.removeItem(saveKey);
  }, { cfgKey: CONFIG_KEY, saveKey: STORAGE_KEY, cfg: initialConfig });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await loaded();
  await page.keyboard.press('t');
  const whisperInput = page.locator('#whisperInput');
  await whisperInput.fill('水');
  await whisperInput.press('Enter');
  await page.waitForFunction(k => (JSON.parse(localStorage.getItem(k))?.run.whispersThisSlice ?? []).length === 1, STORAGE_KEY);

  await enterRoom(1);
  await performPlay(page);
  assert.equal(await freeField.isVisible(), false, 'Free input bar must be hidden in offline mode');
  await page.locator('#ledgerEnter').click();
  const offlineWeb = (await readSave()).run;
  await page.locator('.web__finish').click();
  if (offlineWeb.inspiration > 0) await acceptConfirmation(page);
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k))?.run.phase === 'brief', STORAGE_KEY);

  assert.equal(mock.calls.openai.length, countsBeforeOffline.openai, 'Offline mode must make 0 OpenAI requests');
  assert.equal(mock.calls.gemini.length, countsBeforeOffline.gemini, 'Offline mode must make 0 Gemini requests');
  assert.deepEqual(mock.serverErrors, [], 'Zero mock server handler errors expected');
  assert.deepEqual(exceptions, [], 'Zero uncaught page errors expected');
});
