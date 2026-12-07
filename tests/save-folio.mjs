// Exercise the three player entry points against the production build.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createGame, keys } from '../src/browser/store-v3.ts';
import { startNewRun, commitAction, playScene, setBeat } from '../src/game/engine-v3.ts';

const directory = 'test-results/frontend-closure/folio';
const server = await preview({base:'/project-lutie/',logLevel:'error',preview:{host:'127.0.0.1',port:0}});
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/project-lutie/prototype/';
const browser = await chromium.launch({args:process.platform === 'darwin' ? ['--use-gl=angle','--use-angle=metal','--enable-gpu'] : []});
const db = createGame();
const scene = action => setBeat(playScene(commitAction(startNewRun(),action)),1);
for (const [id,action] of [
  ['slot-1',{kind:'room',room:'living'}],['slot-2',{kind:'room',room:'support'}],
  ['slot-3',{kind:'outing',mode:'carry',dest:'shoal'}],
]) {
  db.update(()=>scene(action)); db.saveSlot(id);
}
db.setSlotNote('slot-1','搬进客厅的那一天');
db.update(()=>startNewRun());
const initial = JSON.parse(db.exportBackup());

// Measure light type against the actual composited menu/room and transparent film.
async function checkContrast(page) {
  const background = await page.screenshot({style:'#saveFolio * { -webkit-text-fill-color:transparent !important; text-shadow:none !important; }'});
  return page.locator('#saveFolio').evaluate(async (el, png) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + png;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const {data} = ctx.getImageData(0, 0, canvas.width, canvas.height);
    // APCA 0.0.98G, reverse polarity (light text on dark backgrounds).
    function luminance(rgb) {
      const y = [0.2126729,0.7151522,0.072175].reduce((sum,k,i)=>sum+k*(rgb[i]/255)**2.4,0);
      return y < .022 ? y + (.022-y)**1.414 : y;
    }
    let primary = {lc:Infinity,label:''}, secondary = {lc:Infinity,label:''};
    const selectors = 'h2,h3,.folio-copy,.folio-empty,time,.folio-number,button:enabled:not(.folio-main)';
    for (const label of el.querySelectorAll(selectors)) {
      const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode, parent = node.parentElement;
        if (!node.textContent.trim() || parent.closest('svg,.folio-tools') || !parent.checkVisibility()) continue;
        const muted = Boolean(parent.closest('time,small,.folio-imprints,.folio-empty,.folio-season__sub,.is-unexposed .folio-number,.folio-foot button,.folio-modes button[aria-pressed="false"]'));
        const ink = luminance(getComputedStyle(parent).color.match(/[\d.]+/g).map(Number));
        const range = document.createRange();
        range.selectNodeContents(node);
        const rect = range.getBoundingClientRect(), clip = parent.getBoundingClientRect();
        const left = Math.max(rect.left,clip.left), right = Math.min(rect.right,clip.right);
        if (right <= left || !rect.height) continue;
        const y = Math.floor((rect.top+rect.bottom)/2);
        for (let x=Math.ceil(left); x<right; x+=3) {
          const index = (y*canvas.width+x)*4;
          const paper = luminance(data.subarray(index,index+3));
          const lc = (1.14*(ink**.62-paper**.65)-.027)*100;
          const bucket = muted ? secondary : primary;
          if (lc<bucket.lc) { bucket.lc=lc; bucket.label=node.textContent.trim(); }
        }
      }
    }
    return { lc: primary.lc, label: primary.label, secondary };
  }, background.toString('base64'));
}

async function exercise(width,height) {
  const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',entry=>{if(entry.type()==='error') errors.push(entry.text()+' '+entry.location().url);});
  page.setDefaultTimeout(16000);
  await page.addInitScript(({initial,keys})=>{
    if (sessionStorage.getItem('folio-fixture')) return;
    localStorage.setItem(keys.core,JSON.stringify(initial.core));
    localStorage.setItem(keys.slots,JSON.stringify(initial.slots));
    sessionStorage.setItem('folio-fixture','yes');
  },{initial,keys});
  const folio=page.locator('#saveFolio'), sheet=page.locator('#sheet'), confirm=page.locator('#actionConfirm');
  const button = name => folio.getByRole('button',{name,exact:true});
  const shot = name => page.screenshot({path:directory+'/'+width+'x'+height+'-'+name+'.png'});
  const slots = () => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),keys.slots);
  const answer = async value => {
    await confirm.locator('[data-answer="'+value+'"]').click();
    await confirm.waitFor({state:'hidden'});
  };
  const close = async () => { await page.keyboard.press('Escape'); await folio.waitFor({state:'hidden'}); };
  const loadMenu = page.locator('[data-title-action="load"]');
  const saveTab = sheet.getByRole('tab',{name:'存档 SAVE'});
  const settings = sheet.getByRole('tabpanel',{name:'存档'});
  try {
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await loadMenu.click(); await folio.waitFor();
    assert.equal(await folio.getAttribute('data-mode'),'load');
    assert.ok(await folio.locator('[data-folio-mode="save"]').isDisabled());
    assert.ok(await button('读取留影 04').isDisabled());
    assert.equal(await folio.locator('[data-slot]').count(),6);
    await page.waitForFunction(()=>[...document.querySelectorAll('#saveFolio img')].every(i=>i.complete && i.naturalWidth>0));
    const layout = await folio.evaluate(el=>{
      const cards=[...el.querySelectorAll('.folio-main')].map(c=>c.getBoundingClientRect());
      const plate=el.querySelector('.folio-plate'), box=plate.getBoundingClientRect();
      const canvas=el.querySelector('.folio-glass .optics-canvas'), optical=canvas.getBoundingClientRect();
      const scale=box.width/plate.offsetWidth;
      return { columns:new Set(cards.map(r=>r.x)).size, rows:new Set(cards.map(r=>r.y)).size,
        fits: box.left>=0 && box.top>=0 && box.right<=innerWidth && box.bottom<=innerHeight,
        blur:[el,...el.querySelectorAll('*')].some(c=>getComputedStyle(c).backdropFilter!=='none'),
        pad:[box.left-optical.left,box.top-optical.top,optical.right-box.right,optical.bottom-box.bottom].map(v=>Math.round(v/scale)),
        pixels:[canvas.width,canvas.height], lines:[...el.querySelectorAll('.folio-copy')].map(copy=>copy.children.length),
        frames:[...el.querySelectorAll('.folio-main,.folio-foot button,.folio-modes')].every(item=>{
          const css=getComputedStyle(item);
          return css.borderTopWidth==='0px' && css.borderRadius==='0px' && css.backgroundColor==='rgba(0, 0, 0, 0)';
        }), hard:/快照\s*\d|\d+\s*颗星|OFFLINE|拟态期|相处中|CYCLE|第 1 轮/.test(el.innerText) };
    });
    assert.deepEqual(layout,{columns:2,rows:3,fits:true,blur:false,pad:[28,28,28,28],pixels:[2472,1544],lines:[3,3,3],frames:true,hard:false});
    assert.deepEqual((await folio.locator('[data-slot="slot-4"] .folio-main').innerText()).trim().split(/\s+/),['04','尚未封存']);
    await page.waitForFunction(()=>document.querySelector('.title__video').paused && getComputedStyle(document.querySelector('.title__frame')).filter.startsWith('blur(8px)'));
    await shot('load');
    const titleContrast = await checkContrast(page);
    assert.ok(titleContrast.lc >= 75 && titleContrast.secondary.lc >= 52, JSON.stringify(titleContrast));
    const card = folio.locator('[data-slot="slot-1"]');
    await card.hover(); await button('编辑便签 01').click();
    await folio.getByRole('textbox').fill('🌊'.repeat(30));
    assert.equal(await folio.getByRole('textbox').inputValue(),'🌊'.repeat(28));
    await folio.getByRole('textbox').fill('沿着窗边回望');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.querySelector('.folio-hand')?.textContent==='沿着窗边回望');
    assert.equal((await slots())[0].savedAt,initial.slots[0].savedAt);
    await button('读取留影 01').click();
    await page.keyboard.press('Escape');
    await confirm.waitFor({state:'hidden'});
    assert.equal(await page.locator('#stage').getAttribute('data-modal'),'folio');
    await close();
    assert.ok(await loadMenu.evaluate(el=>el===document.activeElement));
    await page.locator('[data-title-action="system"]').click();
    await saveTab.press('Enter');
    assert.ok(await settings.getByRole('button',{name:'立即保存'}).isDisabled());
    const autoBefore = await page.evaluate(key=>localStorage.getItem(key),keys.core);
    const recording=settings.getByRole('radiogroup',{name:'自动记录'});
    await recording.getByRole('radio',{name:'关闭'}).click();
    await recording.getByRole('radio',{name:'开启'}).click();
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),keys.core),autoBefore);
    await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#sheet .page.is-on')).opacity) === 1);
    assert.ok(await settings.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
    await shot('title-save-settings');
    await settings.getByRole('button',{name:'打开观测留影簿'}).click();
    assert.ok(await folio.locator('[data-folio-mode="save"]').isDisabled());
    assert.ok(await sheet.isHidden());
    await close();
    assert.ok(await settings.getByRole('button',{name:'打开观测留影簿'}).evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Escape');
    await loadMenu.click();
    await button('读取自动档').click(); await answer('accept'); await folio.waitFor({state:'hidden'});
    await page.waitForFunction(()=>Lutie.Shore && !Lutie.Title.inMenu() && !Lutie.Shore.place());
    await page.goto(url + '#/title');
    await page.reload({waitUntil:'domcontentloaded'}); await loadMenu.click();
    await button('读取留影 01').click(); await answer('accept');
    await folio.waitFor({state:'hidden'});
    await page.waitForFunction(()=>Lutie.Shore.place()==='living' && !Lutie.Title.isOpen());
    await page.locator('[data-dialog-save]').click();
    assert.equal(await folio.getAttribute('data-mode'),'save');
    const old = await slots();
    await button('覆盖留影 02').click();
    assert.match(await confirm.locator('#confirmNote').innerText(),/原留影.*培育区.*此刻.*客厅/);
    await answer('cancel'); assert.deepEqual(await slots(),old);
    const blank = folio.locator('[data-slot="slot-4"] .folio-main');
    await page.mouse.move(0,0);
    assert.match(await blank.innerText(),/空白留影/);
    await blank.hover();
    assert.match(await blank.innerText(),/封存此刻/);
    await page.mouse.move(0,0);
    await shot('save');
    const roomContrast = await checkContrast(page);
    assert.ok(roomContrast.lc >= 75 && roomContrast.secondary.lc >= 52, JSON.stringify(roomContrast));
    await button('覆盖留影 02').click(); await answer('accept');
    assert.equal((await slots()).find(s=>s.id==='slot-2').meta.locationKey,'living');
    await button('封存留影 04').click(); await answer('accept');
    await button('更新自动档').click(); await answer('accept');
    const download = page.waitForEvent('download');
    await button('导出备份').click();
    const exported = JSON.parse(await readFile(await (await download).path(),'utf8'));
    assert.equal(exported.slots.length,4);
    assert.equal(exported.slots.find(s=>s.id==='slot-1').note,'沿着窗边回望');
    await folio.locator('[data-slot="slot-4"]').hover();
    await button('删除留影 04').click(); await answer('accept');
    assert.ok(await button('封存留影 04').isEnabled());
    await close();
    await page.locator('#sysEntry').click();
    await saveTab.press('Enter');
    await page.waitForFunction(()=>document.querySelector('.save-preview img')?.complete &&
      document.querySelector('.lutie--live') && Number(getComputedStyle(document.querySelector('#sheet .sheet__pages')).opacity)===1);
    assert.ok(await settings.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
    assert.equal(await sheet.getByRole('tab').count(),5);
    await settings.getByRole('button',{name:'立即保存'}).click();
    await settings.getByRole('status').getByText('当前进度已保存').waitFor();
    assert.ok(await settings.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
    assert.equal(await settings.locator('.save-maintenance').count(),2);
    assert.ok(await settings.locator('.save-maintenance').evaluateAll(rows=>rows.every(row=>
      Math.abs(row.getBoundingClientRect().right - row.querySelector('button:last-of-type').getBoundingClientRect().right)<1)));
    assert.ok(await settings.locator('.save-preview,.save-actions button').evaluateAll(elements => elements.every(el=>{
      const style=getComputedStyle(el);
      return style.borderTopWidth==='0px' && style.backgroundImage==='none' && style.backgroundColor==='rgba(0, 0, 0, 0)';
    })));
    await shot('settings');
    await settings.getByRole('button',{name:'打开观测留影簿'}).click();
    assert.equal(await folio.getAttribute('data-mode'),'save');
    await folio.locator('[data-folio-mode="load"]').click();
    assert.ok(await button('读取留影 04').isDisabled());
    await folio.locator('input[type=file]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await folio.getByRole('status').filter({hasText:'无法导入'}).waitFor();
    const restored={...exported,core:initial.core};
    await folio.locator('input[type=file]').setInputFiles({name:'folio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(restored))});
    await answer('accept'); await folio.waitFor({state:'hidden'});
    await page.waitForFunction(()=>Lutie.store.get('mode')==='observe' && !Lutie.Shore.place());
    assert.equal((await slots()).length,4);
    // Recover damaged bytes through the same gallery while keeping manual slots.
    await page.evaluate(key=>localStorage.setItem(key,'{damaged'),keys.core);
    await page.goto(url + '#/title');
    await page.reload({waitUntil:'domcontentloaded'});
    await folio.waitFor();
    const raw=page.waitForEvent('download');
    await button('导出原始损坏数据').click();
    assert.equal(await readFile(await (await raw).path(),'utf8'),'{damaged');
    await button('忽略并开启新观测').click(); await answer('accept'); await folio.waitFor({state:'hidden'});
    assert.equal(await page.evaluate(key=>localStorage.getItem(key+'.corrupt'),keys.core),'{damaged');
    assert.equal((await slots()).length,4);
    assert.deepEqual(errors,[]);
    console.log(width+'×'+height+' three entries, focus, six slots, note, backup, recovery and single-screen settings passed; minimum APCA |Lc| title '+titleContrast.lc.toFixed(1)+', room '+roomContrast.lc.toFixed(1));
  } catch (error) {
    await shot('failure');
    console.error(await page.locator('#stage').evaluate(el=>({...el.dataset})),errors);
    throw error;
  } finally { await page.close(); }
}
try {
  await mkdir(directory,{recursive:true});
  await exercise(1600,900);
  await exercise(1280,720);
} finally { await browser.close(); await server.close(); }
