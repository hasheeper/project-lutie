// Run after npm run build: node --test tests/agent-presence-smoke.mjs
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { serializeGame, startNewRun } from '../src/game/engine-v3.ts';

let server, browser, url;
before(async () => {
  server = await preview({base:'/project-lutie/',logLevel:'error',preview:{host:'127.0.0.1',port:0}});
  url = 'http://127.0.0.1:'+server.httpServer.address().port+'/project-lutie/prototype/';
  browser=await chromium.launch({args:process.platform==='darwin'?['--use-gl=angle','--use-angle=metal','--enable-gpu']:[]});
});
after(async () => { await browser?.close(); await server?.close(); });

async function open(t, query = '', options = {}, fallback = false) {
  const p=await browser.newPage({viewport:{width:1280,height:720},...options});
  const errors=[], artwork=[];
  p.on('pageerror', e=>errors.push(e.message));
  p.on('request', req=>{ if(req.url().includes('/references/agent-presence/')) artwork.push(req.url()); });
  t.after(async()=>{await p.close();assert.deepEqual(errors,[]);assert.deepEqual(artwork,[]);});
  await p.addInitScript(fallback=>{
    document.addEventListener('DOMContentLoaded',()=>{
      const inline=document.querySelector('.presence-inline'), whisper=document.querySelector('#whisper');
      window.dialogEvidence={phrases:[],partial:false};
      new MutationObserver(()=>{
        if(!inline.hidden) window.dialogEvidence.phrases.push(inline.textContent);
      }).observe(inline,{attributes:true,childList:true,subtree:true});
      new MutationObserver(()=>{
        if(window.dialogEvidence.phrases.length && inline.hidden && whisper.querySelector('.ch.is-on') && whisper.querySelector('.ch:not(.is-on)')) {
          window.dialogEvidence.partial=true;
        }
      }).observe(whisper,{attributes:true,childList:true,subtree:true});
    });
    if (fallback) {
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args) {
        if(type==='webgl' && this.closest('.presence-orb')) return null;
        return get.call(this,type,...args);
      };
    }
    window.orbFrames=[];
    window.lit={start:false,response:false,complete:false};
    // Sample the actual shader's pixels before the compositor clears the buffer.
    const draw=WebGLRenderingContext.prototype.drawArrays;
    WebGLRenderingContext.prototype.drawArrays=function(...args) {
      draw.apply(this,args);
      if(!this.canvas.closest('.presence-orb')) return;
      const pixels=new Uint8Array(12*12*4);
      this.readPixels(this.canvas.width*.57,this.canvas.height*.57,12,12,this.RGBA,this.UNSIGNED_BYTE,pixels);
      window.orbFrames.push(pixels.reduce((n,v)=>((n*31)^v)>>>0,17));
      window.orbChroma=0;
      for(let i=0;i<pixels.length;i+=4) window.orbChroma=Math.max(window.orbChroma,Math.abs(pixels[i]-pixels[i+2]),Math.abs(pixels[i+1]-pixels[i]));
      const program=this.getParameter(this.CURRENT_PROGRAM);
      const [start,response,complete]=this.getUniform(program,this.getUniformLocation(program,'eventLight'));
      if(start>.01) lit.start=true;
      if(response>0) lit.response=true;
      if(complete>.01) lit.complete=true;
    };
  },fallback);
  await p.goto(url+query,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.Lutie?.AgentPresence && window.Lutie?.Theatre);
  return p;
}
const visible='.presence-steps li:not([data-leaving])';
test('independent activities append, scroll, pulse and complete by id across bursts and replays',async t=>{
  const p=await open(t);
  await p.evaluate(()=>{ window.feed=Lutie.AgentPresence.showTransition({title:'本季观测'}); });
  await p.waitForFunction(()=>new Set(orbFrames).size>=8);
  await p.evaluate(()=>feed.activity({id:'a',type:'start',label:'甲开始'}));
  await p.waitForFunction(()=>lit.start);
  assert.equal(await p.locator('.hud').evaluate(e=>getComputedStyle(e).opacity),'0');
  assert.equal(await p.locator(visible).count(),1);
  await p.evaluate(()=>feed.activity({id:'b',type:'start',label:'乙开始'}));
  await p.evaluate(()=>feed.activity({id:'a',type:'response',eventId:'a1',label:'甲收到第一段'}));
  await p.waitForFunction(()=>lit.response);
  const orb=p.locator('.presence-orb');
  assert.equal(await orb.getAttribute('data-active-count'),'2');
  assert.deepEqual(await p.locator(visible).allTextContents(),['甲开始','乙开始','甲收到第一段']);
  // A fourth arrival moves existing rows and the new text through the clipped window.
  const motion=await p.evaluate(async()=>{
    const row=document.querySelector('[data-step="b"]');
    await Promise.all(row.getAnimations().map(a=>a.finished));
    const before=row.getBoundingClientRect().y;
    feed.activity({id:'c',type:'start',label:'丙开始'});
    getComputedStyle(row).transform;
    const slide=row.getAnimations().find(a=>a.transitionProperty==='transform');
    const enter=document.querySelector('[data-step="c"]').getAnimations().find(a=>!a.transitionProperty);
    slide.pause();slide.currentTime=130;enter.pause();enter.currentTime=130;
    const middle=row.getBoundingClientRect().y, opacity=Number(getComputedStyle(enter.effect.target).opacity);
    slide.finish();enter.finish();
    return [before,middle,row.getBoundingClientRect().y,opacity,getComputedStyle(row.parentElement).overflow];
  });
  assert.ok(motion[0]>motion[1] && motion[1]>motion[2] && motion[3]>0 && motion[3]<1 && motion[4]==='hidden');
  await p.evaluate(()=>{
    feed.activity({id:'a',type:'response',eventId:'a1',label:'甲收到第一段'});
    feed.activity({id:'a',type:'complete'});
  });
  await p.waitForFunction(()=>lit.complete);
  assert.equal(await orb.getAttribute('data-active-count'),'2');
  assert.equal(await p.locator(visible+'[data-step="a"]').getAttribute('data-state'),'done');
  assert.equal(await p.locator(visible+'[data-step="b"]').getAttribute('data-state'),'active');
  await p.evaluate(()=>{
    for(let i=0;i<16;i++) feed.activity({id:'n'+i,type:'complete',label:'回执'+i});
    feed.activity({id:'b',type:'complete',label:'乙已完成'}); // evicted from the window
    feed.activity({id:'a',type:'response',label:'已结束的迟到响应'});
    feed.activity({id:'c',type:'complete'});
  });
  assert.equal(await orb.getAttribute('data-active-count'),'0');
  assert.deepEqual(await p.locator(visible).allTextContents(),['回执13','回执14','回执15']);
  await p.waitForFunction(()=>document.querySelector('.presence-steps').children.length===3);
});

test('aborts and errors stop orbit and shader in gray, retry isolates the previous feed and restores focus',async t=>{
  const p=await open(t);
  await p.evaluate(()=>{
    window.abort=new AbortController();
    window.old=Lutie.AgentPresence.showTransition({title:'处理中',signal:abort.signal});
    old.activity({id:'a',type:'start',label:'正在接收…'});
  });
  await p.waitForFunction(()=>orbChroma>5);
  const beadPositions=()=>p.locator('.presence-orb svg > g[transform^="translate"]').evaluateAll(els=>els.map(el=>el.getAttribute('transform')));
  const positions=await p.evaluate(()=>{
    const beads=Array.from(document.querySelectorAll('.presence-orb svg > g[transform^="translate"]'),el=>el.getAttribute('transform'));
    abort.abort();old.activity({id:'after',type:'response',label:'迟到'});
    return beads;
  });
  const layer=p.locator('#agentPresence');
  assert.equal(await layer.getAttribute('data-frozen'),'interrupt');
  assert.equal(await p.evaluate(()=>orbChroma),0);
  assert.equal(await p.locator('.presence-orb').evaluate(e=>getComputedStyle(e).filter),'grayscale(1)');
  const stopped=await p.evaluate(()=>orbFrames.length);
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(()=>orbFrames.length),stopped);
  assert.deepEqual(await beadPositions(),positions);
  assert.deepEqual(await p.locator(visible).allTextContents(),['正在接收…']);
  await p.evaluate(async()=>{
    const hiding=old.hide();
    window.fresh=Lutie.AgentPresence.showTransition({title:'重试'});
    old.activity({id:'x',type:'start',label:'过期'});old.freeze();await old.hide();await hiding;
    fresh.activity({id:'retry',type:'response',label:'恢复'});
  });
  await p.waitForFunction(n=>orbFrames.length>n+2 && orbChroma>5,stopped);
  assert.deepEqual(await p.locator(visible).allTextContents(),['恢复']);
  await p.evaluate(()=>fresh.freeze('error'));
  assert.equal(await layer.getAttribute('data-frozen'),'error');
  assert.equal(await p.evaluate(()=>orbChroma),0);
  await p.evaluate(()=>fresh.hide({instant:true}));
  const hidden=await p.evaluate(()=>orbFrames.length);
  await p.waitForTimeout(230);
  assert.equal(await p.evaluate(()=>orbFrames.length),hidden);
  assert.equal(await p.locator('.hud').evaluate(e=>e.inert),false);
});

test('the error preview also renders a still gray cut on the Canvas fallback',async t=>{
  const p=await open(t,'?preview=agent-transition&state=error',{},true);
  await p.locator('#agentPresence[data-frozen="error"]').waitFor();
  const canvas=p.locator('.presence-orb canvas');
  const data=await canvas.evaluate(c=>{
    const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let tint=0,opaque=0;
    for(let i=0;i<pixels.length;i+=4) if(pixels[i+3]>64) {
      opaque++;tint=Math.max(tint,Math.abs(pixels[i]-pixels[i+1]),Math.abs(pixels[i]-pixels[i+2]));
    }
    return {tint,opaque,png:c.toDataURL()};
  });
  assert.ok(data.opaque>1000 && data.tint<=2);
  await p.waitForTimeout(200);assert.equal(await canvas.evaluate(c=>c.toDataURL()),data.png);
});

test('reduced motion holds one procedural frame and the scene preview reaches its own theatre without writing a save',async t=>{
  const p=await open(t,'?preview=agent-scene',{reducedMotion:'reduce'});
  await p.waitForFunction(()=>orbFrames.length>0);
  const count=await p.evaluate(()=>orbFrames.length);
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(()=>orbFrames.length),count);
  await p.waitForFunction(()=>!Lutie.AgentPresence.isActive() && Lutie.Theatre.phase()==='act');
  assert.equal(await p.locator('#stage').getAttribute('data-room'),'office');
  assert.equal(await p.evaluate(()=>localStorage.getItem('lutie.game.core.v3')),null);
});

test('a vector-only orb still animates, and the season preview hands off to the existing ceremony',async t=>{
  const p=await open(t,'?preview=agent-transition',{},true);
  const canvas=p.locator('.presence-orb canvas');
  await canvas.waitFor();
  const content=()=>canvas.evaluate(c=>c.toDataURL());
  const first=await content();await p.waitForTimeout(250);assert.notEqual(await content(),first);
  await p.locator('#seasonSequence').waitFor({state:'visible'});
  await p.locator('#agentPresence').waitFor({state:'hidden'});
  assert.equal(await p.evaluate(()=>localStorage.getItem('lutie.game.core.v3')),null);
});

test('dialog stays on its baseline through the status update and returns to the real typewriter',async t=>{
  const p=await open(t,'?preview=agent-dialog&room=living');
  const inline=p.locator('.presence-inline');
  await inline.waitFor();
  const box=await p.locator('#dialog').boundingBox();
  const pos=await inline.evaluate(el=>[getComputedStyle(el).left,getComputedStyle(el).top]);
  assert.deepEqual(pos,['59px','55px']);
  await p.waitForFunction(()=>window.dialogEvidence.phrases.some(s=>s.includes('记录这一刻')));
  await p.waitForFunction(()=>Lutie.Theatre.phase()==='act' && !Lutie.AgentPresence.isActive());
  await p.waitForFunction(()=>window.dialogEvidence.partial);
  assert.equal(await inline.isVisible(),false);
  const rect=await p.locator('#dialog').boundingBox();
  assert.equal(rect.width,box.width);assert.equal(rect.height,box.height);
  assert.deepEqual(await p.locator('#whisper').evaluate(el=>[getComputedStyle(el).left,getComputedStyle(el).top]),pos);
  assert.equal(await p.locator('.presence-orb canvas').count(),0);
});

test('a quick first line never paints the waiting indicator',async t=>{
  const p=await open(t,'?preview=agent-dialog&response=fast');
  await p.evaluate(()=>{
    window.sawLoading=false;
    new MutationObserver(records=>{if(records.some(r=>r.attributeName==='data-agent-loading'))window.sawLoading=true;})
      .observe(document.querySelector('#dialog'),{attributes:true});
  });
  await p.waitForFunction(()=>Lutie.Theatre.phase()==='act');
  assert.equal(await p.evaluate(()=>window.sawLoading),false);
});

test('the showcase plays a full slice and reloads the archive baseline without touching the player save', async t => {
  const p = await open(t, '?preview=v3-showcase', { viewport: { width:1600, height:900 } });
  const stage = p.locator('#stage'), agent = p.locator('#agentPresence');
  const inspect = () => p.evaluate(() => Lutie.V3Preview.inspect());
  const start = await inspect();
  assert.equal(await stage.getAttribute('data-mode'), 'map');
  assert.deepEqual([start.view.runIndex, start.view.cycle, start.slice], [8, 4, 17]);
  assert.equal(start.view.items.length, 5);
  assert.equal(start.view.snapshotCount, 12);
  const playerSave = serializeGame(startNewRun());
  await p.evaluate(save => localStorage.setItem('lutie.game.core.v3', save), playerSave);

  await p.locator('.callout[data-zone="3"]').click();
  await p.locator('[data-map-action="enter-room"]').click();
  await p.evaluate(() => {
    const decode = HTMLImageElement.prototype.decode;
    const gate = new Promise(resolve => { window.releaseBackground = resolve; });
    HTMLImageElement.prototype.decode = async function () {
      await decode.call(this);
      if (this.src.includes('shore-living')) await gate;
    };
    const stage = document.querySelector('#stage');
    const veil = document.querySelector('.passage__veil');
    window.revealedRooms = new Set();
    function observe() {
      if (stage.dataset.mode === 'observe' && !stage.hasAttribute('data-presence') && Number(getComputedStyle(veil).opacity) < 1) {
        window.revealedRooms.add(stage.dataset.room ?? 'pool');
      }
      if (Lutie.Theatre.phase() !== 'act' || Lutie.Passage.busy()) requestAnimationFrame(observe);
    }
    requestAnimationFrame(observe);
  });
  await p.locator('#actionConfirm [data-answer="accept"]').click();
  await agent.waitFor();
  assert.equal(await p.locator('#presenceTitle').textContent(), '正在前往客厅');
  await p.locator('.presence-steps [data-step="scene"][data-state="active"]').waitFor();
  await p.keyboard.press('ArrowRight');
  assert.equal((await inspect()).save, start.save);
  await p.evaluate(() => window.releaseBackground());
  await p.waitForFunction(() => Lutie.Theatre.phase() === 'act' && !Lutie.Passage.busy());
  assert.deepEqual(await p.evaluate(() => [...window.revealedRooms]), ['living']);

  for (let i = 0; i < 12 && await p.evaluate(() => Lutie.Theatre.phase()) === 'act'; i++) {
    await p.locator('#dialog').press('ArrowRight');
  }
  await p.locator('.choice').first().click();
  for (let i = 0; i < 20 && await p.evaluate(() => Lutie.Theatre.phase()) === 'act'; i++) {
    await p.locator('#dialog').press('ArrowRight');
  }
  await p.locator('#ledgerEnter').click();
  await p.locator('.web__finish').click();
  await p.locator('#actionConfirm [data-answer="accept"]').click();
  await agent.waitFor();
  assert.equal(await p.locator('#presenceTitle').textContent(), '本季切片演算中');
  assert.equal(await stage.getAttribute('data-mode'), 'observe');
  assert.equal(await stage.getAttribute('data-web-sky'), null);
  assert.equal((await inspect()).slice, start.slice);
  await p.evaluate(() => {
    const agent = document.querySelector('#agentPresence');
    const season = document.querySelector('#seasonSequence');
    const dialog = document.querySelector('#dialog');
    const hud = dialog.closest('.hud');
    const samples = window.seasonDialog = { frames: 0, peak: 0 };
    function sample() {
      if (season.dataset.step === 'reaction') return;
      if (agent.hidden) {
        const style = getComputedStyle(dialog);
        const opacity = style.visibility === 'visible' ? Number(style.opacity) * Number(getComputedStyle(hud).opacity) : 0;
        samples.frames++;
        samples.peak = Math.max(samples.peak, opacity);
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await p.locator('#seasonSequence').waitFor();
  await agent.waitFor({state:'hidden'});
  await p.waitForFunction(() => document.querySelector('#seasonSequence').dataset.step === 'reaction' &&
    Number(getComputedStyle(document.querySelector('#dialog')).opacity) > 0);
  const dialog = await p.evaluate(() => window.seasonDialog);
  assert.ok(dialog.frames > 0);
  assert.equal(dialog.peak, 0, 'The old dialogue must stay covered between the Agent and the seasonal reaction.');
  await p.locator('#seasonSequence').waitFor({state:'hidden'});
  const next = await inspect();
  assert.equal(next.slice, start.slice + 1);
  assert.equal(next.view.snapshotCount, start.view.snapshotCount + 1);
  assert.equal(await p.locator('.hud').evaluate(el => el.inert), false);
  await p.locator('#mapEntry').press('Enter');
  await p.locator('[data-map-action="enter-room"]').waitFor();
  assert.equal(await p.evaluate(() => localStorage.getItem('lutie.game.core.v3')), playerSave);

  await p.reload({ waitUntil:'domcontentloaded' });
  await p.waitForFunction(() => window.Lutie?.V3Preview);
  assert.equal(await stage.getAttribute('data-mode'), 'map');
  assert.equal((await inspect()).save, start.save);
});

test('the inherited crystal reunion starts an Agent scene with reduced motion', async t => {
  const p = await open(t, '?preview=v3-showcase', { reducedMotion:'reduce' });
  await p.locator('[data-console-tab="web"]').press('Enter');
  await p.locator('[data-reunion]').press('Enter');
  await p.locator('#actionConfirm [data-answer="accept"]').click();
  await p.locator('#agentPresence').waitFor();
  assert.equal(await p.locator('#presenceTitle').textContent(), '正在循光重逢');
  await p.waitForFunction(() => Lutie.Theatre.phase() === 'act' && !Lutie.AgentPresence.isActive());
  assert.match(await p.evaluate(() => Lutie.V3Preview.inspect().view.scene.id), /^reunion-/);
  assert.equal(await p.locator('#stage').getAttribute('data-place'), 'window');
});
