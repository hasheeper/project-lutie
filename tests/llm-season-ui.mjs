import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';
import {startNewRun} from '../src/game/engine-v3.ts';
import {connect} from '../src/game/concept-graph.ts';
import {acceptConfirmation,performPlay} from './player.mjs';

const fork = text=>'<beat speaker="lutie">'+text+'</beat><choices>[{"label":"把手贴近","hint":"等一会儿","tendency":"gentle"}]</choices>';
const brief='<scene_brief>{"focus":"玻璃","relatedStars":["玻璃"],"tone":"轻","direction":"听玻璃"}</scene_brief>';
const ending='<beat speaker="inner">我等水静下来。</beat><beat speaker="lutie">手还暖。</beat><snapshot>手还暖。</snapshot><journal>指尖停了一会儿。</journal>';
const sceneResult='<scene_settle>{"focusStar":"玻璃","satellites":[{"host":"玻璃","name":"余温","p":4,"k":3,"m":4}]}</scene_settle>';
const seasonResult='<season_settlement>{"brewingPool":[{"id":"波","nodeIds":["水","光"],"note":"下次再听"}],"nextSeasonMemo":"掌心的温度"}</season_settlement>';

test('one room through the live map, staged recovery, journal, web and next season',async t=>{
  const server=await preview({configFile:false,build:{outDir:'.'},logLevel:'silent',preview:{host:'127.0.0.1',port:0}});
  t.after(()=>server.close());
  const browser=await chromium.launch({args:process.platform==='darwin'?['--use-gl=angle','--use-angle=metal','--enable-gpu']:[]});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[], calls=[];
  page.on('pageerror',e=>errors.push(e.message));
  const origin='http://127.0.0.1:'+server.httpServer.address().port;
  const cfg={mode:'online',providers:[{id:'a',protocol:'openai',name:'星图',apiKey:'mock',model:'local',baseUrl:origin+'/mock'}],
    slots:Object.fromEntries(['gm','writer','fast'].map(role=>[role,{providerId:'a',model:role}])),stylePrompt:'',regexRules:[]};
  const initial=startNewRun();
  const triangle=[['water','light'],['light','glass'],['glass','water']].reduce((w,[a,b])=>connect(w,a,b),initial.run.web);
  const seed={...initial,run:{...initial.run,web:triangle,brewingPool:[{id:'film',nodeIds:['water','glass'],note:'听见玻璃'}]}};
  await page.addInitScript(({cfg,seed})=>{
    if (localStorage.getItem('lutie.llm.config.v1')) return;
    localStorage.setItem('lutie.llm.config.v1',JSON.stringify(cfg));
    localStorage.setItem('lutie.game.core.v3',JSON.stringify(seed));
  },{cfg,seed});
  let releaseBrief,releaseReply;
  const pendingBrief=new Promise(resolve=>{releaseBrief=resolve;});
  const pendingReply=new Promise(resolve=>{releaseReply=resolve;});
  await page.route('**/mock/**',async route=>{
    const body=route.request().postDataJSON(), system=body.messages[0].content;
    const kind=system.includes('<season_settlement>')?'season':system.includes('<scene_settle>')?'settle':
      system.includes('<scene_brief>')?'brief':system.includes('开场必须')?'opening':'reply';
    calls.push({kind,body});
    const n=calls.filter(c=>c.kind===kind).length;
    if(kind==='brief')await pendingBrief;
    if(kind==='reply' && n===1)await pendingReply;
    if(['opening','settle','season'].includes(kind) && n===1){
      await route.fulfill({status:503,body:'mock'});return;
    }
    const content={brief,opening:fork('听见了吗？'),reply:n===1?fork('再近一点？'):ending,settle:sceneResult,season:seasonResult}[kind];
    await route.fulfill({json:{choices:[{message:{content}}]}});
  });
  const key='lutie.game.core.v3';
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const loaded=()=>page.waitForFunction(()=>window.Lutie?.Rooms && !document.querySelector('#stage').dataset.routing);
  const modal=page.locator('#actionConfirm'), stage=page.locator('#stage'), line=page.locator('#dialog');
  const button=name=>modal.getByRole('button',{name,exact:true});
  const field=page.getByRole('textbox',{name:'自由回应'});
  async function enterOffice(){
    await page.locator('#mapEntry').press('Enter');
    await page.locator('.callout[data-zone="1"]').click();
    await page.locator('[data-map-action="enter-room"]').click();
    await acceptConfirmation(page);
  }
  await page.goto(origin+'/prototype/?skipTitle=1',{waitUntil:'domcontentloaded'});
  await loaded();await enterOffice();
  await page.locator('#agentPresence:not([hidden])').waitFor();
  assert.ok(await page.locator('.hud').evaluate(el=>el.inert));
  releaseBrief();
  await button('重新尝试').waitFor();
  const cached=await read();
  assert.equal(cached.run.phase,'prelude');assert.equal(cached.run.turn.sceneBrief.focus,'玻璃');
  await button('重新尝试').click();
  await field.waitFor();
  assert.equal(calls.filter(c=>c.kind==='brief').length,1);
  const intent='  把掌心往她那边挪一点。  ';
  await field.fill(intent); await field.press('Enter');
  await page.locator('#dialog[data-agent-loading]').waitFor();releaseReply();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.turn.decisions?.length===1);
  await page.locator('#choices.is-open .choice').first().click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.turn.settlement===null);
  const pending=await read();
  assert.deepEqual(pending.run.turn.decisions.map(d=>d.label),[intent,'把手贴近']);
  assert.equal(pending.run.snapshots.length,0);
  // The scene error waits for the reader to reach the end.
  assert.equal(await modal.isVisible(),false);
  for(let i=0;i<6 && !(await modal.isVisible());i++){
    if((await read()).run.turn.journalRequested)break;
    await line.click();
  }
  await button('使用默认继续').click();
  await page.locator('#ledgerEnter').click();
  await page.locator('.web__finish').waitFor();
  await page.evaluate(()=>Lutie.Web.focus('water'));
  await page.getByRole('button',{name:'连线指南',exact:true}).click();
  const clues=page.locator('#insight-guide .insight__guide-clue');
  assert.deepEqual(await clues.allTextContents(),['水 → 玻璃 → 水']);
  await page.evaluate(()=>Lutie.Web.focus(null));
  const web=await read();
  assert.equal(web.run.snapshots.length,1);
  assert.equal(web.run.turn.seasonEndRequested,undefined);
  await page.locator('.web__finish').click();
  if(web.run.inspiration>0)await acceptConfirmation(page);
  await button('前往设置与调试').click();
  const card=page.getByRole('region',{name:'相处调试'});
  await card.waitFor();assert.equal(await page.locator('.hud').evaluate(el=>el.inert),false);
  assert.equal((await read()).run.turn.seasonEndRequested,true);
  await page.keyboard.press('Escape');await button('重新尝试').waitFor();
  assert.equal(await stage.getAttribute('data-mode'),'web');
  await button('前往设置与调试').click();
  await card.getByRole('button',{name:'保存并原位重试'}).click();
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.slice===n,web.run.slice+1);
  const next=await read();assert.equal(next.run.turn,null);
  assert.equal(next.run.nextSeasonMemo,'掌心的温度');assert.equal(next.run.brewingPool.length,1);
  // Reload the same closing performance. This time settlement wins the race with the page turn.
  await page.evaluate(({key,pending})=>localStorage.setItem(key,JSON.stringify(pending)),{key,pending});
  await page.reload({waitUntil:'domcontentloaded'});await loaded();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.turn?.settlement?.nodeId==='glass');
  assert.equal((await read()).run.snapshots.length,0);
  for(let i=0;i<8 && (await read()).run.phase==='theatre';i++)await line.click();
  const settled=await read();
  assert.equal(settled.run.phase,'settle');assert.equal(settled.run.snapshots.length,1);
  assert.equal(Object.values(settled.run.web.satellites).filter(s=>s.name==='余温').length,1);
  const before=calls.length;
  await page.evaluate(({key,cfg})=>{
    localStorage.removeItem(key);
    localStorage.setItem('lutie.llm.config.v1',JSON.stringify({...cfg,mode:'offline'}));
  },{key,cfg});
  await page.reload({waitUntil:'domcontentloaded'});await loaded();await enterOffice();
  await performPlay(page);
  assert.equal(await field.isVisible(),false);
  await page.locator('#ledgerEnter').click();
  const offlineWeb=await read();await page.locator('.web__finish').click();
  if(offlineWeb.run.inspiration>0)await acceptConfirmation(page);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.phase==='brief');
  assert.equal(calls.length,before);
  assert.deepEqual(errors,[]);
});
