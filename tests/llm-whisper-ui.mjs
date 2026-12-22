import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';

// Serve the checked-in native ESM and static Vue bundle, without Vite's source aliases.
test('native observation window, settings recovery, load/title cancellation and offline parity', async t => {
  const server = await preview({ configFile:false, build:{outDir:'.'}, logLevel:'silent', preview:{host:'127.0.0.1',port:0} });
  t.after(()=>server.close());
  const origin = 'http://127.0.0.1:'+server.httpServer.address().port;
  const browser = await chromium.launch({args:process.platform==='darwin'?['--use-gl=angle','--use-angle=metal','--enable-gpu']:[]});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const exceptions=[], loaded=new Set(), calls=[];
  page.on('pageerror',error=>exceptions.push(error.message));
  page.on('response',r=>loaded.add(new URL(r.url()).pathname));
  const provider={id:'a',name:'窗边甲',protocol:'openai',model:'small',apiKey:'test-only',baseUrl:origin+'/mock/a'};
  const config={mode:'online',providers:[provider,{...provider,id:'b',name:'备用'}],stylePrompt:'',regexRules:[],
    slots:{fast:{providerId:'a',model:''},gm:{providerId:'b',model:'gm',timeoutSec:601},writer:{providerId:'b',model:'w',timeoutSec:301}}};
  await page.addInitScript(c=>{
    localStorage.setItem('lutie.llm.config.v1',JSON.stringify(c));
    // Model a response that arrives even after abort. Check the app also guards its write boundary.
    const native=window.fetch.bind(window);
    window.fetch=async(input,init)=>{
      if(!String(input).includes('/mock/') || !window.delayWhisper)return native(input,init);
      const res=await native(input,{...init,signal:undefined});
      window.lateDeliveries=(window.lateDeliveries||0)+1;
      return res;
    };
  },config);
  const queue=[];
  await page.route('**/mock/**',async route=>{
    const request=route.request();
    const body=request.postDataJSON();
    calls.push({path:new URL(request.url()).pathname,body});
    const next=queue.shift();
    if(!next){await route.fulfill({status:500,body:'未预期的调用'});return;}
    if(next.wait)await next.wait;
    const gem=request.url().includes(':generateContent');
    const response=gem?{candidates:[{content:{parts:[{thought:true,text:'单独的想法'},{text:next.text}]}}]}:
      {choices:[{message:{reasoning_content:'单独的想法',content:next.text}}]};
    await route.fulfill({status:next.status??200,contentType:'application/json',body:next.status?'测试供应商暂不可用':JSON.stringify(response)});
  });
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3'))?.run.whispersThisSlice??[]);
  const rawConfig=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lutie.llm.config.v1')));
  const go=async p=>{
    await p.goto(origin+'/prototype/?skipTitle=1',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.Lutie?.Rooms && !document.querySelector('#stage').dataset.routing);
  };
  const dialog=page.locator('#dialog'), modal=page.locator('#actionConfirm');
  const editing=page.locator('form.sys-form');
  async function send(input) {
    if(await dialog.getAttribute('data-whisper')==='responding')await dialog.click();
    await page.locator('#whisperDock').click();
    await page.locator('#whisperInput').fill(input);
    await page.locator('#whisperInput').press('Enter');
  }
  const button=(p,name)=>p.getByRole('button',{name,exact:true});
  const settings=()=>button(modal,'前往设置与调试').click();
  const confirm=()=>modal.locator('[data-answer="accept"]').click();
  const waitForCount=n=>page.waitForFunction(n=>(JSON.parse(localStorage.getItem('lutie.game.core.v3'))?.run.whispersThisSlice??[]).length===n,n);
  await go(page);
  const long='  还记得水贴着玻璃时是什么声音吗？'.repeat(9)+'  ';
  // The first paragraph is the input frame. Recalled passages and the query hint follow it.
  const checkInput = text => {
    assert.equal(JSON.parse(text.split('\n\n', 1)[0]).Yuma, long);
    assert.match(text, /<ask_gm>/);
  };
  queue.push({status:503});
  await send(long);
  await button(modal,'重新尝试').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await modal.isVisible(),true);
  assert.equal(await dialog.getAttribute('data-whisper'),'error_frozen');
  checkInput(calls[0].body.messages[1].content);
  assert.match(calls[0].body.messages[0].content, /神情延续时只写台词/);
  await settings();
  const card=page.getByRole('region',{name:'低语调试'});
  assert.match(await card.innerText(),/HTTP 503/);
  const blurCount=await page.evaluate(()=>[...document.querySelectorAll('#stage .glass__body, #whisperDock, #actionConfirm *, .sys-diagnostic')]
    .filter(el=>getComputedStyle(el).backdropFilter.includes('blur(')).length);
  assert.equal(blurCount,0);
  await page.keyboard.press('Escape');
  await button(modal,'前往设置与调试').waitFor();
  assert.equal(calls.length,1);
  await settings();
  await button(page,'编辑').first().click();
  await editing.getByLabel('通信协议').selectOption('gemini');
  const base=editing.getByLabel('Base URL');
  await base.fill('错误地址');
  await button(card,'保存并原位重试').click();
  assert.equal(await card.isVisible(),true);assert.equal(calls.length,1);
  await base.fill(origin+'/mock/new/v1beta/');
  await editing.getByLabel('默认模型名').fill('echo');
  await button(page,'＋ 添加规则').click();
  await page.getByRole('textbox',{name:'Pattern',exact:true}).fill('[');
  await button(card,'保存并原位重试').click();
  assert.match(await page.locator('.sys-message').allTextContents().then(a=>a.join(' ')),/正则/);
  assert.equal(calls.length,1);
  await page.getByRole('textbox',{name:'Pattern',exact:true}).fill('呼唤');
  await page.getByRole('textbox',{name:'替换值',exact:true}).fill('声音');
  await page.getByRole('textbox',{name:'替换值',exact:true}).press('Tab');
  await page.evaluate(()=>{
    const put=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='lutie.llm.config.v1'){Storage.prototype.setItem=put;throw new DOMException('空间不足','QuotaExceededError');}
      return put.call(this,key,value);
    };
  });
  await button(card,'保存并原位重试').click();
  assert.equal(await editing.isVisible(),true);assert.equal(calls.length,1);
  assert.equal((await rawConfig()).providers[0].protocol,'openai');
  queue.push({text:'<think>里面</think><cue>{"expr":"happy","body":"nod","glass":true}</cue><lutie>听见呼唤。</lutie>'});
  await button(card,'保存并原位重试').click();
  await waitForCount(1);
  assert.deepEqual(await read(),[{source:'player',input:long,reply:'听见声音。'}]);
  assert.match(calls[1].path,/\/mock\/new\/v1beta\/models\/echo:generateContent$/);
  checkInput(calls[1].body.contents[0].parts[0].text);

  queue.push({status:429},{status:500});
  await send('暂时放弃');
  const retried=page.waitForResponse(r=>r.url().includes('/mock/') && r.status()===500);
  await button(modal,'重新尝试').click();await retried;
  await button(modal,'放弃这句').click();await modal.waitFor({state:'hidden'});
  assert.equal((await read()).length,1);

  queue.push({text:'漏了标签的低语'},{text:'<cue>坏</cue><lutie>我在这里。</lutie>'});
  await send('格式修复');await waitForCount(2);
  await page.evaluate(()=>Lutie.System.open('ai'));await card.waitFor();
  assert.match(await card.innerText(),/格式修复 1/);
  await card.locator('summary').first().click();
  assert.match(await card.innerText(),/单独的想法/);
  await button(page,'全部同步为同一模型').click();
  let slots=(await rawConfig()).slots;
  assert.deepEqual(Object.values(slots).map(b=>b.timeoutSec),[180,601,301]);
  await button(page,'删除').first().click();
  await confirm();await modal.waitFor({state:'hidden'});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.llm.config.v1')).providers.length===1);
  slots=(await rawConfig()).slots;
  assert.ok(Object.values(slots).every(b=>b.providerId==='b'));
  assert.deepEqual(Object.values(slots).map(b=>b.timeoutSec),[180,601,301]);
  await page.keyboard.press('Escape');

  for(const destination of ['load','title']){
    let release;
    const wait=new Promise(r=>{release=r;});
    const before=calls.length;
    queue.push({text:'<lutie>迟来的答复。</lutie>',wait});
    await page.evaluate(()=>{window.delayWhisper=true;});
    const sent=page.waitForRequest(r=>r.url().includes('/mock/'));
    await send('离开前的低语');await sent;
    if(destination==='load'){
      await page.evaluate(()=>Lutie.SaveFolio.open('load'));
      await button(page,'读取自动档').click();await confirm();
      await page.waitForFunction(()=>Lutie.store.get('mode')==='observe');
    }else{
      await page.evaluate(()=>Lutie.Title.open());
      await page.locator('#stage[data-route="title"]').waitFor();
    }
    release();
    await page.waitForFunction(n=>window.lateDeliveries===n,destination==='load'?1:2);
    assert.equal(calls.length,before+1);
    assert.equal((await read()).length,2);
    assert.equal(await dialog.getAttribute('data-whisper'),'idle');
    assert.equal(await modal.isVisible(),false);
  }
  assert.ok(loaded.has('/prototype/js/runtime/system-panel.js'));
  assert.ok(loaded.has('/prototype/js/runtime/llm/error-gate.js'));
  // Navigating home also disposes a recovery dialog that is already on screen.
  await go(page);queue.push({status:401});await send('窗边还有一句');
  await button(modal,'重新尝试').waitFor();
  await page.evaluate(()=>Lutie.Title.open());
  await page.locator('#stage[data-route="title"]').waitFor();
  assert.equal(await modal.isVisible(),false);assert.equal((await read()).length,2);
  assert.deepEqual(exceptions,[]);
  await page.close();

  const offline=await browser.newPage({reducedMotion:'reduce',viewport:{width:1440,height:900}});
  const attempts=[];
  await offline.route('**/mock/**',r=>{attempts.push(r.request().url());return r.abort();});
  await offline.addInitScript(c=>localStorage.setItem('lutie.llm.config.v1',JSON.stringify({...c,mode:'offline'})),config);
  await go(offline);await offline.keyboard.press('t');
  const field=offline.locator('#whisperInput');
  await field.fill('水'.repeat(45));assert.equal((await field.inputValue()).length,28);
  await field.press('Enter');
  await offline.waitForFunction(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3'))?.run.whispersThisSlice?.length===1);
  const local=await offline.evaluate(()=>JSON.parse(localStorage.getItem('lutie.game.core.v3')).run.whispersThisSlice[0]);
  assert.deepEqual(local,{source:'player',input:'水'.repeat(28),reply:'……水。'});
  assert.deepEqual(attempts,[]);
});

