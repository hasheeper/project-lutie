// Run against the production build with: node --test tests/passage-smoke.mjs
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { paidCarry, withCarrier } from './carrier-fixture.mjs';

let server, browser, url;
before(async () => {
  server = await preview({ base: '/project-lutie/', logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
  url = `http://127.0.0.1:${server.httpServer.address().port}/project-lutie/prototype/`;
  browser = await chromium.launch({
    args: process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] : [],
  });
});
after(async () => { await browser?.close(); await server?.close(); });

async function openChamber(t, reducedMotion = 'no-preference', query = '') {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion });
  t.after(() => page.close());
  const target = query || '?skipTitle=1';
  await page.goto(url + target, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.Lutie?.Rooms && !document.getElementById('stage').dataset.routing);
  return page;
}

async function openMap(t, reducedMotion, query) {
  const page = await openChamber(t, reducedMotion, query);
  await page.locator('#mapEntry').press('Enter');
  await page.locator('.callout[data-zone="3"]').waitFor();
  return page;
}

async function acceptLivingWithSlowArt(page) {
  await page.locator('.callout[data-zone="3"]').click();
  await page.locator('[data-map-action="enter-room"]').click();
  // A cached thumbnail must not let the transition outrun the full-size background.
  await page.evaluate(() => {
    const decode = HTMLImageElement.prototype.decode;
    const gate = new Promise(resolve => { window.releaseBackground = resolve; });
    HTMLImageElement.prototype.decode = async function () {
      await decode.call(this);
      if (this.src.includes('shore-living')) await gate;
    };
  });
  await page.locator('[data-answer="accept"]').click();
  await page.waitForFunction(() => {
    const veil = document.querySelector('.passage__veil');
    return getComputedStyle(veil).opacity === '1' && veil.getAnimations().some(a => a.playState === 'finished');
  });
  assert.equal(await page.locator('#stage').getAttribute('data-mode'), 'map');
}

async function assertShot(page, phase, room) {
  await page.waitForFunction(phase => window.Lutie?.Theatre?.phase() === phase && !Lutie.Passage.busy(), phase);
  const shot = await page.locator('#stage').evaluate(el => ({
    room: el.dataset.room ?? 'pool',
    windowVisible: getComputedStyle(el.querySelector('.scene')).visibility === 'visible',
    roomVisible: getComputedStyle(el.querySelector('.shore__art')).visibility === 'visible' && el.hasAttribute('data-art'),
  }));
  assert.deepEqual(shot, { room, windowVisible: room === 'pool', roomVisible: room !== 'pool' });
}

const readRun = page => page.evaluate(() => JSON.parse(localStorage.getItem('lutie.game.core.v3')).run);

test('the title screen displays the logo and looping video and dismisses cleanly into the chamber', async t => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  t.after(() => page.close());
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('#titleScreen:not([hidden])').waitFor();
  assert.equal(new URL(page.url()).hash, '#/title');
  assert.equal(await page.evaluate(() => !!Lutie.Map), false);
  const ready = await page.waitForFunction(() => {
    const logo = document.querySelector('.title__logo');
    const video = document.querySelector('.title__video');
    const rect = logo?.getBoundingClientRect();
    return logo instanceof SVGSVGElement && rect.width > 200 && rect.height > 80 &&
      logo.querySelectorAll('path').length >= 10 && !logo.querySelector('text,image') && video?.readyState >= 2;
  });
  assert.ok(ready);
  await page.locator('[data-title-action="enter"]').click();
  await page.locator('#titleScreen').waitFor({ state: 'hidden' });
  const state = await page.evaluate(() => ({
    titleAttr: document.querySelector('#stage')?.dataset.title ?? null,
    curtainOpacity: getComputedStyle(document.querySelector('.curtain')).opacity,
    paused: document.querySelector('.title__video')?.paused,
    mode: window.Lutie?.store?.get('mode'),
  }));
  assert.deepEqual(state, { titleAttr: 'dismissed', curtainOpacity: '0', paused: true, mode: 'observe' });
  assert.equal(new URL(page.url()).hash, '#/play');
  await page.locator('#stage:not([data-routing])').waitFor();
  await page.goBack();
  await page.locator('#stage[data-route="title"] #titleScreen:not([hidden])').waitFor();
  await page.goForward();
  await page.locator('#stage[data-route="play"]:not([data-routing])').waitFor();
  await page.locator('#titleScreen').waitFor({ state: 'hidden' });
});

test('the foreground canvas covers the portrait with corner rocks only', async t => {
  const page = await openChamber(t);
  const sample = await page.waitForFunction(() => {
    const canvas = document.querySelector('[data-chamber-layers] .chamber__near');
    if (!canvas) return;
    const gl = canvas.getContext('webgl');
    const cover = Math.max(canvas.width / 2496, canvas.height / 1664);
    function alpha(x, y) {
      const dx = (2496 * cover - canvas.width) * .5;
      const dy = (1664 * cover - canvas.height) * .44;
      const pixel = new Uint8Array(4);
      gl.readPixels(Math.floor(x * cover - dx), canvas.height - 1 - Math.floor(y * cover - dy),
        1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return pixel[3];
    }
    // Sample inside the small tuft from the report and inside the solid right rock,
    // on a frame in which WebGL has drawn and the browser has not yet cleared the buffer.
    if (alpha(2380, 1220) === 255) return { grass: alpha(862, 1150) };
  });
  assert.deepEqual(await sample.jsonValue(), { grass: 0 });
});

test('the displaced observation backdrop recenters through the map blur before handing off to the still plate', async t => {
  const page = await openChamber(t);
  await page.locator('#stage[data-chamber-layers]').waitFor();
  await page.mouse.move(1310, 390);
  await page.waitForFunction(() => {
    const camera = document.querySelector('.chamber-camera');
    return new DOMMatrix(getComputedStyle(camera).transform).m41 < -18;
  });
  const { before, opened, frames } = await page.evaluate(async () => {
    const stage = document.querySelector('#stage');
    const camera = stage.querySelector('.chamber-camera');
    const scene = stage.querySelector('.scene');
    const canvas = scene.querySelector('.chamber__back');
    const staticPlate = scene.querySelector('.scene__bg');
    function shot() {
      const style = getComputedStyle(scene);
      const x = new DOMMatrix(getComputedStyle(camera).transform).m41 + new DOMMatrix(style.transform).m41;
      return { x, mode: stage.dataset.mode, filter: style.filter, layered: canvas.checkVisibility(),
        mix: Number(getComputedStyle(canvas).opacity), still: getComputedStyle(staticPlate).visibility };
    }
    const before = shot();
    stage.querySelector('#mapEntry').click();
    await Promise.resolve();
    const opened = shot(), frames = [];
    const end = performance.now() + 4000;
    do {
      await new Promise(requestAnimationFrame);
      frames.push(shot());
    } while (frames.at(-1).layered && performance.now() < end);
    return { before, opened, frames };
  });
  assert.equal(opened.mode, 'map');
  assert.equal(opened.layered, true);
  assert.equal(opened.x, before.x);
  assert.ok(frames.some(frame => frame.layered && frame.x < -2 && frame.x > before.x + 3 && frame.filter.includes('blur(')));
  const blend = frames.find(frame => frame.layered && frame.mix > 0 && frame.mix < 1);
  assert.ok(blend && Math.abs(blend.x) < 1 && blend.still === 'visible');
  assert.equal(frames.at(-1).layered, false);
  assert.ok(Math.abs(frames.at(-1).x) < .4);
});

test('all three tabs move and fade their prepared contents while the common frame stays put', async t => {
  const page = await openChamber(t);
  const tabBar = page.locator('.console-tabs-crest');
  const panel = mode => page.locator(`[data-console-page="${mode}"]`);
  const geometry = el => {
    const style = getComputedStyle(el);
    return { alpha: Number(style.opacity), x: new DOMMatrix(style.transform).m41 };
  };
  const read = mode => panel(mode).evaluate(geometry);
  async function switchTo(from, to) {
    await page.evaluate(({ from, to }) => {
      const next = document.querySelector(`[data-console-page="${to}"]`);
      const prev = document.querySelector(`[data-console-page="${from}"]`);
      window.pageMotion = null;
      const watch = new MutationObserver(() => {
        if (!next.classList.contains('is-current')) return;
        watch.disconnect();
        window.pageMotion = [next, prev].filter(Boolean).flatMap(el => el.getAnimations());
        for (const a of window.pageMotion) { a.pause(); a.currentTime = a.effect.getComputedTiming().endTime / 2; }
      });
      watch.observe(next, { attributes: true, attributeFilter: ['class'] });
    }, { from, to });
    await page.locator(from ? `[data-console-tab="${to}"]` : '#mapEntry').press('Enter');
    await page.waitForFunction(() => window.pageMotion?.length);
  }
  async function finish() {
    await page.evaluate(() => window.pageMotion.forEach(a => a.finish()));
  }

  await switchTo(null, 'map');
  const wing = page.locator('#consoleWingRight');
  const mid = await read('map');
  assert.ok(Math.abs(mid.alpha - .5) < .01 && mid.x > 0);
  assert.match(await wing.innerText(), /区域详情/);
  assert.ok(await wing.locator('.cslot-thumb img').evaluate(img => img.complete && img.naturalWidth > 0));
  // The shoulders overlap the recessed rim, while the controls stay clear.
  const recess = await panel('map').locator('.console-page__inset canvas').evaluate(canvas => {
    const box = canvas.getBoundingClientRect(), ctx = canvas.getContext('2d');
    const toX = x => Math.floor((x - box.left) / box.width * canvas.width);
    const toY = y => Math.floor((y - box.top) / box.height * canvas.height);
    const left = document.querySelector('#consoleWingLeft').getBoundingClientRect();
    const right = document.querySelector('#consoleWingRight').getBoundingClientRect();
    const briefing = document.querySelector('#consoleLeftSlot .cslot-zone').getBoundingClientRect();
    const details = document.querySelector('#consoleMapRightSlot .cslot-zone').getBoundingClientRect();
    function paints(x, top, bottom) {
      const y = toY(top);
      const pixels = ctx.getImageData(toX(x), y, 1, Math.max(1, toY(bottom) - y)).data;
      return pixels.some((channel, index) => index % 4 === 3 && channel > 0);
    }
    return {
      center: paints(box.left + box.width / 2, left.top, left.bottom),
      leftShoulder: paints(left.right - 2, left.top, left.bottom),
      rightShoulder: paints(right.left + 2, right.top, right.bottom),
      leftContent: paints(briefing.right, left.top, left.bottom),
      rightContent: paints(details.left, right.top, right.bottom),
    };
  });
  assert.deepEqual(recess, {
    center: true, leftShoulder: true, rightShoulder: true, leftContent: false, rightContent: false,
  });
  await finish();

  const bar = await tabBar.boundingBox();
  for (const [from, to] of [['map', 'web'], ['web', 'archive'], ['archive', 'map']]) {
    await switchTo(from, to);
    for (const time of [.25, .5, .75]) {
      await page.evaluate(f => window.pageMotion.forEach(a => { a.currentTime = f * a.effect.getComputedTiming().endTime; }), time);
      const old = await read(from), incoming = await read(to);
      assert.ok(Math.abs(old.alpha + incoming.alpha - 1) < .02);
      assert.ok(incoming.alpha > 0 && incoming.alpha < 1);
      assert.ok(time === .5 ? Math.abs(incoming.alpha - .5) < .01 : (incoming.alpha < .5) === (time < .5));
      assert.ok(old.x * incoming.x < 0 && Math.abs(incoming.x) < 22);
      assert.equal(await panel(from).evaluate(el => getComputedStyle(el).visibility), 'visible');
    }
    assert.deepEqual(await tabBar.boundingBox(), bar);
    assert.equal(await tabBar.evaluate(el => getComputedStyle(el).opacity), '1');
    assert.equal(await page.locator('#stage').evaluate(el => getComputedStyle(el).opacity), '1');
    await finish();
  }
  await page.evaluate(() => {
    for (const tab of ['archive', 'web', 'archive', 'map']) document.querySelector(`[data-console-tab="${tab}"]`).click();
  });
  await page.waitForFunction(() => [...document.querySelectorAll('.console-page')].every(el => {
    const selected = el.dataset.consolePage === 'map';
    return el.inert !== selected && Number(getComputedStyle(el).opacity) === Number(selected);
  }));
  await page.locator('[data-map-action="enter-room"]').click();
  await page.locator('#actionConfirm [data-answer="cancel"]').click();
});

test('the map reveals the living room in the prelude and keeps it through reload and the first line', async t => {
  const page = await openMap(t);
  await acceptLivingWithSlowArt(page);
  const revealed = await page.evaluate(async () => {
    const stage = document.querySelector('#stage'), veil = stage.querySelector('.passage__veil');
    const rooms = new Set();
    window.releaseBackground();
    while (Lutie.Passage.busy()) {
      await new Promise(requestAnimationFrame);
      if (stage.dataset.mode === 'observe' && Number(getComputedStyle(veil).opacity) < 1) {
        rooms.add(stage.dataset.room ?? 'pool');
      }
    }
    return [...rooms];
  });
  assert.deepEqual(revealed, ['living']);
  await assertShot(page, 'prelude', 'living');
  const paid = await readRun(page);
  assert.equal(paid.turn.script, null);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await assertShot(page, 'prelude', 'living');
  await page.locator('#dialog').press('Enter');
  await assertShot(page, 'act', 'living');
  assert.deepEqual((await readRun(page)).vitals, paid.vitals);
});

test('leaving the map during decode cancels the pending room and its cost', async t => {
  const page = await openMap(t);
  const before = await readRun(page);
  await acceptLivingWithSlowArt(page);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => Lutie.store.get('mode') === 'observe');
  await page.evaluate(() => window.releaseBackground());
  await assertShot(page, 'idle', 'pool');
  assert.deepEqual(await readRun(page), before);
});

test('solo street errand selects the purchase on the same map and slice', async t => {
  const page = await openMap(t, 'reduce');
  const before = await readRun(page);
  await page.locator('[data-map-action="open-outing"]').click();
  assert.equal(await page.locator('[data-outing-mode="carry"]').isVisible(), false);
  await page.locator('[data-outing-mode="solo"]').click();
  await page.locator('[data-outing-dest="street"]').click();
  await page.locator('[data-map-action="depart-outing"]').click();
  await page.locator('[data-answer="accept"]').click();
  const enter = page.locator('[data-map-action="enter-room"]');
  await enter.waitFor();
  const run = await readRun(page);
  assert.equal(run.slice, before.slice);
  assert.equal(run.turn, null);
  assert.equal(run.items.length, before.items.length + 1);
  const item = run.items.at(-1);
  assert.deepEqual([item.templateId, item.room], ['caramel-cup', 'dining']);
  assert.ok((await enter.innerText()).includes('携「' + item.name + '」'));
  assert.equal(run.firstSolo, 'pending');
  assert.match(await page.locator('.cslot-room-cue').innerText(), /门重新打开的时候/);
  await page.locator('[data-console-tab="web"]').press('Enter');
  await page.locator('.web__node.has-concern').first().waitFor({state:'attached'});
  assert.match(await page.locator('.web__loads').innerText(), /门外的空荡/);
});

for (const dest of ['shoal', 'institute']) {
  test(`restored carry to ${dest} uses the scripted camera and expression with reduced motion`, async t => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    t.after(() => page.close());
    const saved = paidCarry(withCarrier(), dest);
    await page.addInitScript(save => localStorage.setItem('lutie.game.core.v3', save), JSON.stringify(saved));
    await page.goto(url + '?skipTitle=1', { waitUntil: 'domcontentloaded' });
    await assertShot(page, 'prelude', dest);
    await page.locator('#dialog').click();
    await assertShot(page, 'act', dest);
    const run = await readRun(page);
    assert.equal(await page.evaluate(() => Lutie.store.get('mood')), run.turn.script.beats[0].expression);
    assert.deepEqual(run.vitals, saved.run.vitals);
  });
}

test('a staged finale goes from the sealing folio through two choices into a replayable archive', async t => {
  const page = await browser.newPage({ viewport: { width:1440, height:900 }, reducedMotion:'no-preference' });
  t.after(() => page.close());
  // Supply only the content adapter. The real folio, theatre, store and archive handle the entire visit.
  await page.route('**/assets/v3-play-samples-*.js', route => route.fulfill({
    contentType:'text/javascript',
    body:`
      import { playSample as offline } from ${JSON.stringify(route.request().url() + '?offline')};
      const line = text => ({ speaker:'lutie', text });
      const fork = (text, labels) => ({ ...line(text), choices:labels.map(label => ({label, hint:''})) });
      export function playSample() {
        return { ...offline('finale'),
          endingOpening: sheet => ({ id:'last-window', where:sheet.title,
            beats:[{...fork('在吗？', ['在这里']), expression:'teary', glow:'warm'}] }),
          prepareReply: async (_signal, _index, run) => run.turn.decisions?.length
            ? { kind:'close', afterBeat:1, beats:[line('我也听到了。')], snapshotQuote:'我也听到了。', journal:{entry:'听了一会儿雨。'} }
            : { kind:'continue', afterBeat:0, beats:[fork('听到什么？', ['风', '水', '脚步', '雨'])] }
        };
      }`,
  }));
  await page.goto(url + '?preview=v3-play&scenario=finale', {waitUntil:'domcontentloaded'});
  await page.locator('[data-intent="keep"]').click();
  await page.evaluate(() => {
    window.finaleEntrances = [];
    document.addEventListener('animationstart', event => {
      if (event.target.id === 'endingPlates') window.finaleEntrances.push('scene');
      if (event.target.dataset.chapter === 'record') window.finaleEntrances.push('record');
    });
  });
  await page.locator('#restartRun').click();
  await page.waitForFunction(() => document.querySelector('#stage').dataset.endingCg === 'on' && !Lutie.Passage.busy());
  const shot = await page.locator('#endingPlate').evaluateHandle(el => el.getAnimations()[0]);
  await page.locator('#choices.is-open button').filter({hasText:'在这里'}).click();
  await page.locator('#choices.is-open button').filter({hasText:'雨'}).click();
  await page.waitForFunction(() => Lutie.V3Preview.inspect().view.scene?.beat === 2 &&
    document.querySelector('#dialog').classList.contains('is-ready'));
  const performance = () => page.evaluate(() => [Lutie.store.get('mood'), document.querySelector('#stage').dataset.glow]);
  assert.deepEqual(await performance(), ['teary', 'warm']);
  await page.locator('#dialog').press('ArrowRight');
  await page.waitForFunction(() => !!Lutie.V3Preview.inspect().view.finale?.ending);
  await page.locator('[data-chapter="record"]').waitFor();
  // Replacing the live background with another cover image resets the framing.
  assert.ok(await page.locator('#endingPlate').evaluate((el, shot) =>
    !!shot && el.getAnimations().includes(shot) && getComputedStyle(el.parentElement).visibility === 'visible', shot));
  assert.doesNotMatch(await page.locator('#runSummary').evaluate(el => getComputedStyle(el).backgroundImage), /url\(/);
  await page.waitForFunction(() => window.finaleEntrances.includes('record'));
  assert.deepEqual(await page.evaluate(() => window.finaleEntrances), ['scene', 'record']);
  const ending = await page.evaluate(() => Lutie.V3Preview.inspect().view.finale.ending);
  assert.deepEqual(ending.decisions.map(d => [d.afterBeat, d.label]), [[0,'在这里'], [1,'雨']]);
  await page.getByRole('button', {name:'重温尾声'}).click();
  await page.waitForFunction(() => document.querySelector('#stage').hasAttribute('data-memory-replay') && !Lutie.Passage.busy());
  assert.match(await page.locator('#memoryReplayPage').innerText(), /01\s*\/\s*05/);
  await page.waitForFunction(() => document.querySelector('#dialog').classList.contains('is-ready'));
  await page.locator('#dialog').press('ArrowRight');
  assert.equal(await page.locator('#memoryReplayDecision').isVisible(), true);
  assert.equal(await page.locator('#whisper').innerText(), '在这里');
  assert.deepEqual(await performance(), ['teary', 'warm']);
});
