// Run against the production build after npm run build.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { applyChoice, commitAction, enterWebStep, playScene, settleSlice, startNewRun } from '../src/game/engine-v3.ts';
import { keys } from '../src/browser/store-v3.ts';

const dir = 'test-results/koma-sound-m3';
const server = await preview({ base: '/project-lutie/', logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 } });
const url = `http://127.0.0.1:${server.httpServer.address().port}/project-lutie/prototype/`;
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu'] : [],
});
const evidence = [];
try {
  await mkdir(dir, { recursive: true });
  for (const [width, height] of [[1600, 900], [1280, 720]]) {
    const size = `${width}x${height}`;
    const page = await browser.newPage({ viewport: { width, height } });
    page.setDefaultTimeout(20000);
    const messages = [];
    page.on('pageerror', err => messages.push(err.message));
    page.on('console', entry => {
      if (['error', 'warning'].includes(entry.type())) messages.push(entry.text());
    });
    await page.addInitScript(() => {
      window.createdAudioContexts = 0;
      window.musicConnections = 0;
      window.AudioContext = class extends window.AudioContext {
        constructor(...args) {
          super(...args);
          window.createdAudioContexts++;
        }
      };
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (destination, ...args) {
        const bgm = window.Lutie?.Audio?.sound?.engine.buses.bgm;
        if (bgm && destination === bgm) window.musicConnections++;
        return connect.call(this, destination, ...args);
      };
    });
    const shot = async (name) => {
      const framing = await page.locator('#stage').evaluate(el => {
        const box = el.getBoundingClientRect();
        return { left: box.left, top: box.top, localX: el.scrollLeft, localY: el.scrollTop };
      });
      assert.ok(Object.values(framing).every(value => Math.abs(value) < 1),
        `${size} ${name} stage moved: ${JSON.stringify(framing)}`);
      await page.screenshot({ path: `${dir}/${size}-${name}.png` });
    };
    const space = (base, overlay, sense = false) => page.waitForFunction(({ base, overlay, sense }) => {
      const sound = window.Lutie?.Audio?.sound;
      return sound?.snapshots.base === base && sound.snapshots.overlay === overlay &&
        sound.snapshots.modulators.has('sense_lutie') === sense;
    }, { base, overlay, sense });
    const startTestSignal = () => page.evaluate(() => {
      // A near-silent signal keeps Chromium processing otherwise-idle gain nodes.
      const { ctx, buses } = Lutie.Audio.sound.engine;
      const signal = ctx.createConstantSource();
      signal.offset.value = 0.00001;
      Object.values(buses).forEach((bus) => signal.connect(bus));
      signal.start();
      window.testSignal = signal;
    });
    const stopTestSignal = () => page.evaluate(() => {
      window.testSignal.stop();
      window.testSignal.disconnect();
    });
    const cue = id => page.waitForFunction(id => window.heard?.some(entry => entry.id === id), id);
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.locator('#titleScreen:not([hidden])').waitFor();
      await page.waitForFunction(() => window.Lutie?.Audio?.applySettings && document.querySelector('[data-title-action="enter"]'));
      await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: true })));
      assert.equal(await page.evaluate(() => window.createdAudioContexts), 0);
      await page.locator('.title__video').evaluate(video => video.readyState >= 2 ||
        new Promise(resolve => video.addEventListener('loadeddata', resolve, { once: true })));
      await shot('title');
      await page.locator('[data-title-action="enter"]').click();
      await page.locator('#titleScreen').waitFor({ state: 'hidden' });
      await page.waitForFunction(() => {
        const sound = window.Lutie?.Audio?.sound;
        return sound?.engine.ready && sound.engine.reverb.mode === 'Dattorro Worklet';
      });
      assert.equal(await page.evaluate(() => window.createdAudioContexts), 1);
      await space('opening', 'none');
      await page.waitForFunction(() => Lutie.Audio.sound.currentBgm === 'opening-childhood');
      await page.locator('#openingSkip').waitFor({ state: 'visible' });
      await page.locator('#openingSkip').click();
      await space('window', 'none');
      await page.waitForFunction(() => !Lutie.Passage.busy());
      await page.waitForSelector('.lutie--live', { state: 'attached' });
      await page.evaluate(() => {
        const sound = Lutie.Audio.sound;
        window.heard = [];
        window.dragEnds = [];
        window.dragTensions = [];
        const trigger = sound.trigger;
        sound.trigger = (id, at, x, variant) => {
          const voice = trigger(id, at, x, variant);
          if (voice) window.heard.push({ id, x, at: voice.at });
          return voice;
        };
        const setParam = sound.setParam;
        sound.setParam = (key, value, at) => {
          if (key === 'dragTension') window.dragTensions.push(value);
          return setParam(key, value, at);
        };
        const stop = sound.stopDrag;
        sound.stopDrag = (...args) => { window.dragEnds.push(args[0]); return stop(...args); };
      });
      const pane = await page.locator('#stage').boundingBox();
      await page.mouse.click(pane.x + pane.width * .27, pane.y + pane.height * .64);
      await cue('world.pane.tap');
      await cue('voice.vowel');
      await shot('window');
      await page.keyboard.press('v');
      await space('window', 'none', true);
      await page.keyboard.press('v');
      await space('window', 'none');

      await page.locator('#webEntry').click({ force: true });
      await space('window', 'terminal');
      await cue('ui.focus.in');
      await page.waitForFunction(() => Lutie.Audio.sound.currentBgm === 'terminal-quiet-ocean');
      const star = page.locator('.web__node[data-state="lit"]').first();
      await star.hover();
      await cue('ui.sonar.hover');
      const pip = await page.evaluate(() => window.heard.find(entry => entry.id === 'ui.sonar.hover'));
      assert.ok(pip.x >= 0 && pip.x <= 1);
      await star.click();
      const tier = await star.getAttribute('data-tier');
      await cue({ perception: 'web.star.p', knowledge: 'web.star.k', mind: 'web.star.m' }[tier]);
      await page.waitForTimeout(800);
      const orb = await star.boundingBox();
      await page.mouse.move(orb.x + orb.width / 2, orb.y + orb.height / 2);
      await page.mouse.down();
      await page.mouse.move(orb.x + orb.width / 2 + 135, orb.y + orb.height / 2 + 60, { steps: 12 });
      await page.mouse.up();
      assert.ok(await page.evaluate(() => window.dragTensions.some(value => value > 0) && window.dragEnds.length));
      await shot('terminal');
      await page.locator('[data-console-tab="archive"]').click();
      await space('window', 'terminal');
      await page.locator('[data-arch-tab]').first().click();
      await cue('ui.sonar.confirm');
      await page.locator('[data-console-tab="map"]').click();
      await page.locator('.callout[data-zone="3"]').click();
      await page.locator('[data-map-action="enter-room"]').click();
      await page.locator('[data-answer="accept"]').click();
      await page.waitForFunction(() => document.querySelector('#stage').dataset.room === 'living' && !Lutie.Passage.busy());
      await space('shore_living', 'none');
      await page.waitForFunction(() => Lutie.Audio.sound.currentBgm === 'living-elementary');
      await cue('ui.focus.out');
      await shot('living');

      await page.locator('#sysEntry').click({ force: true });
      await space('shore_living', 'system_sheet');
      const tabs = page.locator('#sheet [role="tab"]');
      assert.equal(await tabs.count(), 4);
      assert.equal(await tabs.first().getAttribute('aria-selected'), 'true');
      const slider = page.getByRole('slider', { name: '总音量', exact: true });
      const track = await slider.boundingBox();
      await page.mouse.move(track.x + track.width * 0.8, track.y + track.height / 2);
      await page.mouse.down();
      await page.mouse.move(track.x + track.width * 0.43, track.y + track.height / 2, { steps: 12 });
      await page.mouse.up();
      const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('lutie.settings.v1')));
      const master = (await stored()).audioMaster;
      assert.ok(master > 0.25 && master < 0.55);
      await page.waitForFunction(gain => Math.abs(Lutie.Audio.sound.engine.master.gain.value - gain) < 0.01, master);
      assert.equal(await page.getByRole('slider', { name: '音乐', exact: true }).count(), 1);
      await startTestSignal();
      for (const [label, key, buses] of [
        ['音乐', 'audioBgm', ['bgm']],
        ['环境', 'audioAmbience', ['ambience']],
        ['音效', 'audioSfx', ['sfx_ui', 'sfx_world']], ['露缇短音', 'audioVoice', ['voice']],
      ]) {
        await page.getByRole('slider', { name: label, exact: true }).press('Home');
        assert.equal((await stored())[key], 0);
        await page.waitForFunction(buses => buses.every(bus => Lutie.Audio.sound.engine.buses[bus].gain.value < 0.001), buses);
        await page.getByRole('slider', { name: label, exact: true }).press('End');
      }
      await page.waitForFunction(() => Math.abs(Lutie.Audio.sound.engine.voiceFilter.frequency.value - 18000) < 180);
      assert.equal(await page.getByRole('radiogroup', { name: '配乐风格' }).count(), 0);
      await page.getByRole('radiogroup', { name: '心跳回响' }).getByRole('radio', { name: '关闭' }).click();
      await page.getByRole('radiogroup', { name: '隔窗听感' }).getByRole('radio', { name: '拟真' }).click();
      assert.equal((await stored()).heartbeatEcho, false);
      assert.equal((await stored()).paneFilterVivid, true);
      // Ashore she is in the same room. The pane preference applies on return to a glass-separated space.
      await page.waitForFunction(() => Math.abs(Lutie.Audio.sound.engine.voiceFilter.frequency.value - 18000) < 180);
      await stopTestSignal();
      await page.locator('#sheet .page.is-on').evaluate(el => { el.scrollTop = 0; });
      await page.waitForFunction(() => !document.querySelector('.lutie').getAnimations()
        .some(animation => animation.transitionProperty === 'translate' && animation.playState === 'running'));
      const boxes = await tabs.evaluateAll(items => items.map(el => el.getBoundingClientRect().toJSON()));
      assert.ok(boxes.slice(1).every((box, i) => box.top - boxes[i].bottom > 6));
      const portrait = await page.evaluate(() => {
        const el = document.querySelector('.lutie__rig');
        const box = el.getBoundingClientRect();
        return { live: el.closest('.lutie').classList.contains('lutie--live'), center: box.x + box.width / 2,
          width: window.innerWidth, filter: getComputedStyle(document.querySelector('#sheet .glass__body')).backdropFilter };
      });
      assert.ok(portrait.live && portrait.center > portrait.width * 0.61 && portrait.center < portrait.width,
        `${size} ${JSON.stringify(portrait)}`);
      assert.equal(portrait.filter, 'none');
      await shot('settings');
      await tabs.last().click({ force: true });
      await page.waitForFunction(() => document.querySelector('#sheet [data-glass="nav3"]').getAttribute('aria-selected') === 'true');
      await page.locator('#sysEntry').click({ force: true });
      await space('shore_living', 'none');
      assert.ok(await page.evaluate(() => window.musicConnections > 0));

      await page.goto(url + '#/title');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('[data-title-action="load"]').click();
      const folio = page.getByRole('region', { name: '观测留影' });
      await folio.waitFor();
      assert.equal(await folio.getAttribute('data-mode'), 'load');
      assert.equal(await folio.locator('[data-slot]:visible').count(), 6);
      assert.equal(await folio.evaluate(el => getComputedStyle(el).backdropFilter), 'none');
      assert.ok(await folio.locator('[data-folio-mode="save"]').isDisabled());
      await space('title','system_sheet');
      await page.locator('#folioEntry').click();
      const menuSettings = page.locator('[data-title-action="system"]');
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('.title__frame')).filter.startsWith('blur(0px)'));
      // Sample from the click itself to catch a one-frame zoom or a cold sheet
      // that opens at its chamber size and then grows to the menu size.
      await menuSettings.evaluate(button => button.addEventListener('click', () => {
        const frame = document.querySelector('.title__frame'), sheet = document.querySelector('#sheet');
        const first = frame.getBoundingClientRect(), start = performance.now(), samples = [];
        window.menuTransition = new Promise(resolve => {
          function sample() {
            const rect = frame.getBoundingClientRect(), panel = sheet.getBoundingClientRect();
            samples.push({still:['x','y','height','width'].every(k=>Math.abs(rect[k]-first[k])<.1),
              width:panel.width, blur:parseFloat(getComputedStyle(frame).filter.slice(5))});
            if (performance.now()-start < 800) requestAnimationFrame(sample);
            else resolve(samples);
          }
          sample();
        });
      },{once:true,capture:true}));
      await menuSettings.click();
      assert.equal(await page.getByRole('tab', { name: '音频 AUDIO' }).getAttribute('aria-selected'), 'true');
      assert.equal(Number(await page.getByRole('slider', { name: '总音量', exact: true }).getAttribute('aria-valuenow')),
        Math.round(master * 100));
      assert.equal(await page.getByRole('radiogroup', { name: '心跳回响' }).getByRole('radio', { name: '关闭' }).getAttribute('aria-checked'), 'true');
      assert.equal(await page.getByRole('radiogroup', { name: '隔窗听感' }).getByRole('radio', { name: '拟真' }).getAttribute('aria-checked'), 'true');

      await space('title','system_sheet');
      await startTestSignal();
      const paneChoice = page.getByRole('radiogroup', { name:'隔窗听感' });
      await paneChoice.getByRole('radio',{name:'柔和'}).click();
      await page.waitForFunction(() => Lutie.Audio.sound.engine.voiceFilter.frequency.value > 1000);
      const soft = await page.evaluate(() => Lutie.Audio.sound.engine.voiceFilter.frequency.value);
      await paneChoice.getByRole('radio',{name:'拟真'}).click();
      await page.waitForFunction(hz => Lutie.Audio.sound.engine.voiceFilter.frequency.value < hz * .8, soft);
      await stopTestSignal();
      await page.waitForFunction(()=>Lutie.Audio.sound.currentBgm === 'title-raindrop');
      const transition = await page.evaluate(()=>window.menuTransition);
      assert.ok(transition.every(s=>s.still && Math.abs(s.width-transition[0].width)<.1));
      assert.ok(transition.some(s=>s.blur>0 && s.blur<8),'expected an intermediate blur frame');
      assert.equal(await page.locator('#sheet > .glass__light').count(),1,'unused settings panes should not bake behind the title');
      const titleSettings = await page.locator('#stage').evaluate(el => {
        const shown = selector => el.querySelector(selector).checkVisibility({visibilityProperty:true,opacityProperty:true});
        const sheet = el.querySelector('#sheet'), box=sheet.getBoundingClientRect(), stage=el.getBoundingClientRect();
        return { title:el.dataset.title, menu:shown('#titleScreen'), frozen:el.querySelector('.title__video').paused,
          inert:el.querySelector('#titleScreen').inert, blurred:getComputedStyle(el.querySelector('.title__frame')).filter.startsWith('blur(8px)'), room:shown('.lutie'),
          env:shown('.w-env'), cycle:shown('.w-cycle'), hull:shown('.hull'), larger:box.width/stage.width>.65,
          centered:Math.abs(box.x+box.width/2-(stage.x+stage.width/2))<1 && Math.abs(box.y+box.height/2-(stage.y+stage.height/2))<1,
          blur:getComputedStyle(el.querySelector('#titleScreen')).backdropFilter, sheetFilter:getComputedStyle(sheet).filter };
      });
      assert.deepEqual(titleSettings,{title:'system',menu:true,frozen:true,inert:true,blurred:true,room:false,env:false,cycle:false,hull:false,larger:true,centered:true,blur:'none',sheetFilter:'none'});
      await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.sheet__pages')).opacity)===1);
      await shot('title-settings');
      const back = await page.getByRole('button',{name:'返回标题',exact:true}).boundingBox();
      await page.mouse.click(back.x + back.width/2, back.y + back.height/2);
      await page.waitForFunction(()=>document.activeElement?.dataset.titleAction === 'system');

      const web = enterWebStep(settleSlice(applyChoice(playScene(commitAction(startNewRun(),{kind:'room',room:'pool'})),0)));
      assert.equal(web.run.phase,'web_step');
      await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key:keys.core,save:web});
      await page.reload({waitUntil:'domcontentloaded'});
      await page.locator('[data-title-action="enter"]').waitFor();
      await page.keyboard.press('x');
      await space('title','none');
      await page.waitForFunction(()=>Lutie.Audio.sound.currentBgm === 'title-raindrop');
      assert.equal(await page.evaluate(()=>Lutie.store.get('mode')),'observe');
      await page.locator('[data-title-action="load"]').click();
      await folio.waitFor();
      assert.equal(await page.evaluate(()=>Lutie.Audio.sound.currentBgm),'title-raindrop');
      await page.keyboard.press('Escape');
      await page.locator('[data-title-action="system"]').click();
      await space('title','system_sheet');
      await page.keyboard.press('Escape');
      await space('title','none');
      await page.locator('[data-title-action="enter"]').click();
      await space('window','terminal');
      await page.waitForFunction(()=>Lutie.Audio.sound.currentBgm === 'terminal-quiet-ocean');
      assert.equal(await page.evaluate(()=>Lutie.store.get('mode')),'web');

      await page.goto(url + '?preview=v3-play', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.Lutie?.Audio?.applySettings);
      await page.keyboard.press('Shift');
      await page.locator('#mapEntry').press('Enter');
      assert.equal(await page.evaluate(() => window.createdAudioContexts), 0);

      // Exercise the standalone art preview through its own boot path and real controls.
      await page.goto(url + '?preview=nursery&view=cores', { waitUntil: 'domcontentloaded' });
      await page.locator('.nursery[data-view="cores"]').waitFor();
      assert.equal(await page.evaluate(() => window.createdAudioContexts), 0);
      await page.getByRole('slider', { name: '流度' }).press('ArrowRight');
      await space('opening', 'none');
      await page.waitForFunction(() => Lutie.Audio.sound.engine.ready);
      assert.equal(await page.evaluate(() => window.createdAudioContexts), 1);
      await page.evaluate(() => {
        const sound = Lutie.Audio.sound;
        const trigger = sound.trigger;
        window.heard = [];
        sound.trigger = (id, ...args) => {
          const voice = trigger(id, ...args);
          if (voice) window.heard.push({ id });
          return voice;
        };
      });
      await page.getByRole('button', { name: '滴入水样' }).click();
      await cue('nursery.drop');
      await page.getByRole('slider', { name: '照度' }).press('ArrowLeft');
      await cue('nursery.dial.tick');
      await page.getByRole('button', { name: '月光' }).click();
      await cue('nursery.submerge');
      const tank = await page.locator('.nursery__near').boundingBox();
      await page.mouse.click(tank.x + tank.width * .26, tank.y + tank.height * .38);
      await cue('world.pane.tap');
      await cue('nursery.orb.bloop');
      assert.deepEqual(messages, []);
      evidence.push({ size, master, boxes, portrait, messages });
      console.log(size, 'Dattorro Worklet, title → window → terminal → living → settings, zero browser errors');
    } finally {
      await page.close();
    }
  }
  await writeFile(`${dir}/playwright.json`, JSON.stringify(evidence, null, 2) + '\n');
} finally {
  await browser.close();
  await server.close();
}
