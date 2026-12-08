import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import * as E from '../src/game/engine-v3.ts';
import { newWeb, reinforce } from '../src/game/concept-graph.ts';
import { acceptConfirmation } from './player.mjs';

const fork = '<beat speaker="lutie">还在这里吗？</beat><choices>[{"label":"留下","hint":"听水声"}]</choices>';
const close = '<beat speaker="lutie">我听到了。</beat><snapshot>我听到了。</snapshot><journal>她停在我手边。</journal>';
const brief = '<scene_brief>{"focus":"水","relatedStars":["水"],"tone":"轻","direction":"听声音"}</scene_brief>';
const storageKey = 'lutie.game.core.v3';
function lastSeason() {
  let state = E.startNewRun();
  while (state.run.slice < 42) {
    const scene = E.playScene(E.commitAction(state,{kind:'room',room:'pool'}));
    state = E.advanceSlice(E.enterWebStep(E.settleSlice(E.applyChoice(scene,0))));
  }
  const web = reinforce(newWeb(),'water');
  return {...state,run:{...state.run,web,inspirationBonus:3,inspiration:3}};
}

test('official star chart, last season, interactive sealing and offline replay', async t => {
  const server = await preview({configFile:false,build:{outDir:'.'},logLevel:'silent',preview:{host:'127.0.0.1',port:0}});
  t.after(()=>server.close());
  const browser = await chromium.launch({args:process.platform==='darwin'?['--use-gl=angle','--use-angle=metal','--enable-gpu']:[]});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  page.setDefaultTimeout(12000);
  const origin = 'http://127.0.0.1:'+server.httpServer.address().port;
  const cfg = {mode:'online',providers:[{id:'p',protocol:'openai',name:'星图',apiKey:'mock',model:'m',baseUrl:origin+'/mock'}],
    slots:Object.fromEntries(['gm','fast','writer'].map(role=>[role,{providerId:'p',model:role}])),stylePrompt:'',regexRules:[]};
  await page.addInitScript(({cfg,seed,key})=>{
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key,JSON.stringify(seed));
      localStorage.setItem('lutie.llm.config.v1',JSON.stringify(cfg));
    }
  },{cfg,seed:lastSeason(),key:storageKey});
  let edges=0, reviews=0, replies=0, endingBriefs=0, requests=0, releaseReview, releaseLastEdge;
  const reviewWaiting = new Promise(resolve=>{releaseReview=resolve;});
  const lastEdgeWaiting = new Promise(resolve=>{releaseLastEdge=resolve;});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/mock/**',async route=>{
    requests++;
    const messages=route.request().postDataJSON().messages, sys=messages[0].content;
    let content;
    if (sys.includes('<edge_text>')) {
      if (++edges===1) return route.fulfill({status:503,body:'busy'});
      if (edges===3) await lastEdgeWaiting;
      content=edges===3 ? '<edge_text>一起等潮落</edge_text>' : '<edge_text>隔水的两只手</edge_text>';
    } else if (sys.includes('<review_word>')) {
      if (++reviews===1) return route.fulfill({status:503,body:'busy'});
      await reviewWaiting; content='<review_word>凉丝</review_word>';
    } else if (sys.includes('<scene_brief>')) {
      if (messages[1].content.includes('封存的星')) endingBriefs++;
      content=brief;
    } else if (sys.includes('<season_settlement>')) content='<season_settlement>{}</season_settlement>';
    else if (sys.includes('<scene_settle>')) content=sys.includes('归档批注') ?
      '<scene_settle>{"gmNote":"最后一页留下了水声。"}</scene_settle>' :
      '<scene_settle>{"inspirationDelta":1,"satellites":[{"host":"水","name":"潮音","p":10,"k":1,"m":0}]}</scene_settle>';
    else if (sys.includes('开场必须')) content=fork;
    else content=(++replies%2===1)?fork:close;
    await route.fulfill({json:{choices:[{message:{content}}]}});
  });
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),storageKey);
  const star=id=>page.locator('.web__node[data-concept="'+id+'"]');
  const choice=()=>page.getByRole('button',{name:/留下.*听水声/}).click();
  const modal=page.locator('#actionConfirm'), field=page.getByRole('textbox',{name:'自由回应'});
  const loaded=()=>page.waitForFunction(()=>window.Lutie?.Rooms && !document.querySelector('#stage').dataset.routing);
  await page.goto(origin+'/prototype/?skipTitle=1'); await loaded();
  await page.locator('#webEntry').press('Enter');
  await star('water').press('Enter'); await star('touch').press('Enter');
  const notice=page.locator('.web__word-notice');
  await notice.waitFor();
  const engineering=/\b(?:GM|Turn|JSON|XML|Token|Prompt)\b/i;
  assert.doesNotMatch(await notice.innerText(),engineering);
  assert.equal((await read()).run.inspiration,2);
  assert.equal(await modal.isVisible(),false);
  await notice.click();
  assert.doesNotMatch(await modal.innerText(),engineering);
  await modal.getByRole('button',{name:'重新尝试',exact:true}).click();
  await notice.waitFor({state:'hidden'});
  await page.waitForFunction(()=>Object.values(JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.web.edges)
    .some(e=>e.bridgeZh==='隔水的两只手'));
  await page.evaluate(()=>Lutie.Web.focus('water'));
  await page.getByRole('button',{name:'驻留温习',exact:true}).click();
  const reviewed=(await read()).run, ids=reviewed.review.satelliteIds;
  assert.equal(reviewed.inspiration,2); assert.equal(edges,2); assert.equal(ids.length,2);
  await page.locator('[data-page="companions"]').first().click();
  const selected=ids[1];
  const row=page.locator('[data-sat="'+selected+'"]').first();
  await row.click();
  await notice.click();
  await modal.getByRole('button',{name:'前往设置与调试'}).click();
  const debug=page.getByRole('region',{name:'相处调试'});
  await debug.waitFor();
  await page.keyboard.press('Escape');
  await modal.getByRole('button',{name:'前往设置与调试'}).click();
  await debug.getByRole('button',{name:'保存并原位重试'}).click();
  await page.waitForFunction(()=>document.querySelector('#stage').dataset.mode==='web');
  releaseReview();
  await page.waitForFunction(id=>document.querySelector('[data-sat="'+id+'"][aria-pressed="true"]')?.textContent.includes('凉丝'),selected);
  assert.ok(await page.getByText('隔水的两只手',{exact:true}).count());
  assert.equal(reviews,2);
  await page.locator('#consoleBack').click();
  await page.locator('#mapEntry').press('Enter'); await page.locator('.callout[data-zone="0"]').click();
  await page.locator('[data-map-action="enter-room"]').click(); await acceptConfirmation(page);
  const lookback=page.locator('#sceneLookback');
  await lookback.click(); await modal.locator('[data-answer="cancel"]').click(); await modal.waitFor({state:'hidden'});
  assert.equal((await read()).run.caseRecalled,false);
  await lookback.click(); await acceptConfirmation(page);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.caseRecalled);
  assert.equal(await lookback.isVisible(),false);
  await choice();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.turn.settlement?.inspirationDelta===1);
  await page.locator('#dialog.is-ready').press('ArrowRight');
  await page.locator('#ledgerEnter').click();
  await page.locator('.web__finish').waitFor();
  const chart=await read(), nodes=Object.keys(chart.run.web.nodes);
  const pair=nodes.flatMap((a,i)=>nodes.slice(i+1).map(b=>[a,b])).find(([a,b])=>E.addLink(chart,a,b)!==chart);
  assert.ok(pair);
  for (const id of pair) await star(id).press('Enter');
  await page.locator('.web__finish').click();
  await modal.waitFor();
  releaseLastEdge();
  await page.waitForFunction(()=>Object.values(JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.web.edges)
    .some(e=>e.bridgeZh==='一起等潮落'));
  await acceptConfirmation(page);
  await page.locator('#restartRun').waitFor();
  const summary=await read();
  assert.equal(summary.run.lastDecay.slice,42);
  assert.ok(Object.values(summary.run.web.satellites).some(s=>s.name==='潮音'));
  await page.locator('#restartRun').click(); await field.fill('我把手贴上去。'); await field.press('Enter');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.turn?.decisions?.length===1);
  await choice();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.turn?.settlement?.gmNote);
  await page.locator('#dialog.is-ready').press('ArrowRight');
  await page.getByText('最后一页留下了水声。',{exact:true}).waitFor();
  assert.equal(endingBriefs,1);
  const ending=(await read()).run.ending;
  assert.deepEqual(ending.decisions.map(d=>d.label),['我把手贴上去。','留下']);
  const count=requests;
  await page.getByRole('button',{name:'重温尾声'}).click();
  await page.locator('[data-memory-replay]').waitFor();
  await page.evaluate(({summary,cfg,key})=>{
    localStorage.setItem(key,JSON.stringify(summary)); localStorage.setItem('lutie.llm.config.v1',JSON.stringify({...cfg,mode:'offline'}));
  },{summary,cfg,key:storageKey});
  await page.reload(); await loaded(); await page.locator('#restartRun').click();
  await page.locator('[data-memory-replay]').waitFor();
  assert.equal((await read()).run.ending.gmNote,undefined);
  assert.equal(requests,count); assert.deepEqual(errors,[]);
});
