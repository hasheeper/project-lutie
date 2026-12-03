import assert from 'node:assert/strict';
import { previewSlice } from '../src/game/state.ts';
import { finishSeason, openJournal, performPlay, playerReady, snapshot } from './player.mjs';

export async function checkOuting(browser,url) {
  const page = await browser.newPage({ viewport: {width:1536,height:1024}, reducedMotion:'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().startsWith(url) && r.status() >= 400) errors.push(r.url()); });
  const map = page.locator('#mapEntry');
  const door = page.locator('.rooms__door');
  const panel = page.getByRole('region',{name:'舱门外出'});
  const mode = key => panel.locator(`[data-travel-mode="${key}"]`);
  const destination = key => panel.locator(`[data-dest="${key}"]`);
  const journey = async (dest,travel,choice,reloadPrelude = false) => {
    await map.click();
    await door.click();
    assert.equal(await panel.locator('[data-dest]').count(),3);
    await mode(travel).click();
    await destination(dest).click();
    await panel.getByRole('button',{name:'出发',exact:true}).click();
    if (reloadPrelude) {
      await page.waitForFunction(() => {
        const saved = JSON.parse(localStorage.getItem('lutie.game.progress'));
        return saved?.phase === 'prelude' && !!saved.turn?.script?.outingItem;
      });
      const cached = await snapshot(page);
      await page.reload({waitUntil:'domcontentloaded'});
      await playerReady(page);
      const restored = await snapshot(page);
      assert.deepEqual(restored.turn.script,cached.turn.script);
      assert.deepEqual(restored.vitals,cached.vitals);
      assert.equal(restored.items.length,0);
    }
    return performPlay(page,choice);
  };
  const advance = async () => { await openJournal(page); return finishSeason(page); };
  try {
    await page.goto(url+'prototype/',{waitUntil:'domcontentloaded'});
    await playerReady(page);
    let state = await journey('street','solo',0,true);
    assert.equal(state.turn.script.id,'outing-street-solo');
    const item = state.items[0];
    assert.equal(item.room,'dining');
    assert.equal(item.kind,'taste');
    assert.ok(state.web.seedSats.some(s => s.targetKnowledgeId === 'pudding' && !s.promoted));
    await advance();
    await page.reload({waitUntil:'domcontentloaded'});
    await playerReady(page);
    assert.deepEqual((await snapshot(page)).items,[item]);
    await page.locator('#air button').filter({hasText:'漫雾同居'}).click();
    await map.click();
    const token = page.getByRole('button',{name:'带入本季 · '+item.name, exact:true});
    await token.press('Enter');
    assert.equal(await token.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.token__name.is-shown').textContent(),item.name);
    await page.locator('.room-go').click();
    state = await performPlay(page,0);
    assert.match(state.turn.script.id,/^item-/);
    assert.ok(state.web.seedSats.some(s => s.targetKnowledgeId==='pudding' && s.promoted));
    assert.ok(state.web.litNodes.includes('pudding'));
    const before = await advance();
    state = await journey('shoal','carry',0);
    assert.ok(state.vitals.hyd <= before.vitals.hyd - 30);
    assert.ok(state.vitals.press >= before.vitals.press + 20);
    assert.ok(state.web.litNodes.includes('sea'));
    assert.equal(state.items.length,2);
    state = await advance();

    // Use the same real save at the three scheduled years. All travel, dialogue
    // and disclosure choices below are made through the normal player controls.
    for (const [year,slice,choice,decision] of [[3,12,1,'report'],[5,23,0,'hide'],[7,33,1,'report']]) {
      const atYear = previewSlice(state,slice,{hyd:100,press:12,air:'still'});
      await page.evaluate(save=>localStorage.setItem('lutie.game.progress',JSON.stringify(save)),atYear);
      await page.reload({waitUntil:'domcontentloaded'});
      await playerReady(page);
      if (year < 7) state = await journey('institute','solo',choice);
      else {
        await map.click();
        assert.ok(await door.isDisabled());
        await page.getByRole('button',{name:/接待研究所来访/}).click();
        state = await performPlay(page,choice);
      }
      assert.equal(state.institute.reports[year],decision);
      assert.equal(state.turn.script.id,'institute-'+year);
      state = await advance();
    }
    await page.reload({waitUntil:'domcontentloaded'});
    await playerReady(page);
    assert.deepEqual((await snapshot(page)).institute,state.institute);
    assert.equal(state.institute.supportLevel,2);
    assert.equal(state.institute.scrutiny,2);
    await map.click();
    await page.locator('.room-ledger summary').click();
    const log = await page.locator('.room-ledger__entries').innerText();
    assert.ok(log.includes(item.name) && log.includes('第 7 年') && log.includes('隐瞒了她的智慧'));
    await page.goto(url+'prototype/?preview=outing-low',{waitUntil:'domcontentloaded'});
    await playerReady(page);
    await door.click();
    assert.ok(await mode('carry').isDisabled());
    assert.match(await panel.locator('.outing-panel__gate').innerText(),/凝润/);
    assert.deepEqual(errors,[]);
    console.log('PASS M3 · solo keepsake, room catalyst, shared expedition, annual disclosures and visit, saved items');
  } finally { await page.close(); }
}
