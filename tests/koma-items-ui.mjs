import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {preview} from 'vite';
import * as E from '../src/game/engine-v3.ts';
import {acceptConfirmation} from './player.mjs';

test('published game selects the carried instance in the dining tray and sends two different model perspectives',async t=>{
  const server=await preview({configFile:false,build:{outDir:'dist'},logLevel:'silent',preview:{host:'127.0.0.1',port:0}});
  t.after(()=>server.close());
  const browser=await chromium.launch({args:process.platform==='darwin' ? ['--use-gl=angle','--use-angle=metal','--enable-gpu'] : []});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  page.setDefaultTimeout(14000);
  const origin='http://127.0.0.1:'+server.httpServer.address().port;
  const cfg={mode:'online',providers:[{id:'p',protocol:'openai',name:'餐厨',apiKey:'mock',model:'mock',baseUrl:origin+'/mock'}],
    slots:Object.fromEntries(['gm','writer','fast'].map(role=>[role,{providerId:'p',model:role}])),stylePrompt:'',regexRules:[]};
  const trip=E.commitAction(E.startNewRun(),{kind:'outing',dest:'street',mode:'solo'},'narrative');
  const seed=E.advanceSlice(E.enterWebStep(E.settleSlice(E.applyChoice(E.playScene(trip),0))),{});
  const item=seed.run.items[0], key='lutie.game.core.v3';
  await page.addInitScript(({cfg,seed,key})=>{
    localStorage.setItem(key,JSON.stringify(seed));
    localStorage.setItem('lutie.llm.config.v1',JSON.stringify(cfg));
  },{cfg,seed,key});
  const calls=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const sharedResponses=new Map();
  page.on('response',r=>{
    const path=new URL(r.url()).pathname.slice(1);
    if (['prototype/js/runtime/game/engine-v3.js','prototype/js/runtime/llm/codec.js'].includes(path)) sharedResponses.set(path,r);
  });
  await page.route('**/mock/**',async route=>{
    const {messages,model}=route.request().postDataJSON();
    const system=messages[0].content;
    calls.push({model,messages:messages.slice(1)});
    let content;
    if(system.includes('<scene_settle>')) content='<scene_settle>'+JSON.stringify({recognizedItemId:item.id,
      satellites:[{host:'水',name:'甜晃',p:1,k:0,m:0}]})+'</scene_settle>';
    else if(system.includes('<scene_brief>')) content='<scene_brief>{"focus":"水","relatedStars":["水"],"direction":"靠近焦糖布丁","tone":"温柔"}</scene_brief>';
    else if(system.includes('开场必须')) content='<beat speaker="lutie">它在轻轻晃。</beat><choices>[{"label":"轻碰杯沿","hint":"听一听"}]</choices>';
    else content='<beat speaker="lutie">原来叫布丁。</beat><snapshot>原来叫布丁。</snapshot><journal>她碰了一下杯沿。</journal>';
    await route.fulfill({json:{choices:[{message:{content}}]}});
  });
  await page.goto(origin+'/prototype/index.html?skipTitle=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.Lutie?.Rooms && !document.querySelector('#stage').dataset.routing);
  await page.locator('#mapEntry').press('Enter');
  await page.locator('.callout[data-zone="3"]').click();
  await page.locator('[data-living-room="dining"]').click();
  await page.locator('[data-relic-id="'+item.id+'"]').click();
  await page.locator('[data-map-action="enter-room"]').click();
  await acceptConfirmation(page);
  const input=page.getByRole('textbox',{name:'自由回应'});
  await input.fill('这个叫布丁。');await input.press('Enter');
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).run.turn?.settlement?.recognizedItemId,key);
  const gm=JSON.stringify(calls.find(c=>c.model==='gm').messages);
  assert.match(gm,/caramel-cup/);assert.match(gm,/pudding/);assert.match(gm,/首次/);
  const writer=calls.filter(c=>c.model==='writer');
  assert.equal(writer.length,2);
  assert.match(JSON.stringify(writer[0].messages),/Yuma 递到面前的东西：[^"]*琥珀色/);
  assert.doesNotMatch(JSON.stringify(writer[0].messages),/布丁|pudding|caramel-cup/);
  assert.doesNotMatch(JSON.stringify(writer[1].messages.slice(0,-1)),/布丁|pudding|caramel-cup/);
  assert.match(writer[1].messages.at(-1).content,/这个叫布丁。/);
  await page.locator('#dialog.is-ready').press('ArrowRight');
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).run.recognitions?.length===1,key);
  const run=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).run,key);
  assert.equal(run.history.at(-1).presentedItemId,item.id);
  assert.deepEqual(run.recognitions,[{itemId:item.id,templateId:item.templateId,memoryId:run.snapshots.at(-1).id}]);
  assert.equal(run.snapshots.at(-1).quote,'原来叫布丁。');
  const manifest=JSON.parse(await readFile(new URL('../dist-koma/lutie.koma-app/manifest.json',import.meta.url)));
  assert.equal(sharedResponses.size,2);
  for(const response of sharedResponses.values()) {
    const path=new URL(response.url()).pathname.slice(1);
    assert.equal(createHash('sha256').update(await response.body()).digest('hex'),manifest.entries.shared[path]);
  }
  assert.deepEqual(errors,[]);
});
