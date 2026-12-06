import assert from 'node:assert/strict';
import { finishSeason, openJournal, performRoom, playerReady, snapshot } from './player.mjs';

/** Follow a first-year player from loose threads to a hatched mind. */
export async function checkWeb(browser, url) {
  const page = await browser.newPage({ viewport: {width: 1536, height: 1024}, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().startsWith(url) && r.status() >= 400) errors.push(r.url()); });
  const node = id => page.locator(`.web__node[data-concept="${id}"]`);
  const webEntry = page.locator('#webEntry');
  const card = page.getByRole('complementary', {name: '概念推导卡'});
  async function link(from, to) {
    await node(from).press('Enter');
    await node(to).press('Enter');
  }
  try {
    await page.goto(url + 'prototype/', {waitUntil: 'domcontentloaded'});
    await playerReady(page);
    await webEntry.click();
    await page.locator('#stage[data-mode="web"]').waitFor();
    assert.equal(await page.getByRole('radio', {name: /YUMA|LUTIE/i}).count(), 0);
    await node('water').press('i');
    const guide = card.getByRole('button', {name:'连线指南'});
    await guide.click();
    assert.equal(await guide.getAttribute('aria-expanded'), 'true');
    assert.match(await card.locator('#insight-guide').innerText(), /水 → 痛 → 玻璃 → 水/);
    await card.getByRole('button', {name:'收起推导卡'}).click();
    await link('pain','glass');
    await link('glass','water');
    await page.waitForFunction(() => document.querySelector('.web-budget.is-empty') && !document.querySelector('.web-gems .is-lit'));
    const loop = await snapshot(page);
    assert.equal(loop.web.starBuds[0]?.targetMindId, 'boundary');
    assert.equal(loop.web.starBuds[0].charge, 0);
    assert.ok(!loop.web.litNodes.includes('boundary'));
    await link('touch','light');
    await page.locator('#feedbackRack[data-placement="web"] .feedback-banner:visible').filter({hasText:'灵感已用尽'}).waitFor();
    assert.deepEqual((await snapshot(page)).web.links, loop.web.links);
    await page.locator('#consoleBack').click();
    await page.locator('#mapEntry').click();
    await page.getByRole('radio', { name: /以太潮汐/ }).click();

    const fog = await performRoom(page, 1, 1);
    assert.equal(fog.web.starBuds[0].charge, 2);
    const memory = fog.snapshots.find(s => s.nodeId === 'glass');
    assert.ok(memory?.quote);
    assert.ok(fog.web.ambientSats.some(a => a.hostId === 'glass' && !a.lost));
    await openJournal(page);
    await page.reload({waitUntil: 'domcontentloaded'});
    await playerReady(page);
    await node('glass').click({force: true});
    await card.waitFor();
    await card.getByRole('button', {name:/伴星/}).click();
    assert.equal(await card.getAttribute('data-page'), 'companions');
    assert.match(await card.innerText(), /氛围伴星/);
    assert.ok((await card.locator('.insight__sat-name').allTextContents()).includes(fog.web.ambientSats.find(a => a.hostId === 'glass' && !a.lost).zh));
    await card.getByRole('button', {name:'返回玻璃概念详情'}).click();
    const text = await card.innerText();
    assert.ok(text.includes(memory.quote));
    assert.match(text, /抗抹除护盾\s*\d+/);
    assert.match(text, /充能中/);
    assert.doesNotMatch(text, /2\s*\/\s*4/);
    await card.getByRole('button', {name:'收起推导卡'}).click();
    assert.ok(await card.isHidden());
    assert.equal((await finishSeason(page)).inspiration, 3);

    const charged = await performRoom(page, 1, 0);
    assert.equal(charged.web.starBuds[0].charge, charged.web.starBuds[0].required);
    await openJournal(page);
    await finishSeason(page);
    await page.locator('#mapEntry.has-amber').waitFor();
    await page.locator('#mapEntry').click();
    assert.ok(await page.locator('[data-console-tab="map"].has-pip--amber').isVisible());
    const hatched = await performRoom(page, 0);
    assert.ok(hatched.web.starBuds[0].hatched);
    assert.ok(hatched.web.litNodes.includes('boundary'));
    assert.equal(hatched.snapshots.at(-1).nodeId, 'boundary');
    await openJournal(page);
    await node('boundary').waitFor();
    const saved = await snapshot(page);

    await page.goto(url + 'prototype/?preview=web-stress', {waitUntil:'domcontentloaded'});
    await playerReady(page);
    await page.waitForFunction(() => Lutie.Web.stats().nodes >= 40);
    const size = await page.evaluate(() => Lutie.Web.stats());
    assert.ok(size.satellites >= 100 && size.links >= 45, JSON.stringify(size));
    await page.mouse.move(760,510);
    await page.mouse.wheel(0,-220);
    await page.waitForFunction(before => Math.abs(Lutie.Web.stats().zoom - before) > .02, size.zoom);
    await page.mouse.down();
    await page.mouse.move(810,552,{steps:5});
    await page.mouse.up();
    assert.deepEqual(await snapshot(page), saved);
    assert.deepEqual(errors, []);
    console.log('PASS M2 · budget, theme loop, concept memories, tide charge, singularity, dense web');
  } finally {
    await page.close();
  }
}
