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
  const card = page.getByRole('complementary', {name: 'YUMA 推导卡'});
  async function link(from, to) {
    await node(from).press('Enter');
    await node(to).press('Enter');
  }
  try {
    await page.goto(url + 'prototype/', {waitUntil: 'domcontentloaded'});
    await playerReady(page);
    await webEntry.click();
    await page.locator('#webViews button').filter({hasText:'LUTIE'}).waitFor();
    assert.ok(await page.locator('#webViews button').filter({hasText:'LUTIE'}).isDisabled());
    const guide = page.getByRole('radio', { name: 'YUMA', exact: true });
    await guide.press('Space');
    assert.equal(await guide.getAttribute('aria-expanded'), 'true');
    assert.match(await page.locator('.web-guide__body').innerText(), /水 → 痛 → 玻璃 → 水/);
    await guide.press('Escape');
    assert.equal(await guide.getAttribute('aria-expanded'), 'false');
    assert.ok(await page.locator('.web-guide__body').isHidden());
    await link('pain','glass');
    await link('glass','water');
    await page.waitForFunction(() => document.querySelector('.web-budget b').textContent === '0');
    const loop = await snapshot(page);
    assert.equal(loop.web.starBuds[0]?.targetMindId, 'boundary');
    assert.equal(loop.web.starBuds[0].charge, 0);
    assert.ok(!loop.web.litNodes.includes('boundary'));
    await link('touch','light');
    assert.match(await page.locator('.web-notice').innerText(), /灵感已用尽/);
    assert.deepEqual((await snapshot(page)).web.links, loop.web.links);
    await webEntry.click();
    await page.locator('#air button').filter({hasText:'以太潮汐'}).click();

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
    const text = await card.innerText();
    assert.ok(text.includes(memory.quote));
    assert.match(text, /抗抹除 \d+/);
    assert.match(text, /氛围伴星/);
    assert.match(text, /2 \/ 4/);
    await card.getByRole('button', {name:'收起推导卡'}).click();
    assert.ok(await card.isHidden());
    assert.equal((await finishSeason(page)).inspiration, 3);

    const charged = await performRoom(page, 1, 0);
    assert.equal(charged.web.starBuds[0].charge, charged.web.starBuds[0].required);
    await openJournal(page);
    await finishSeason(page);
    await page.locator('.singularity-notice').waitFor();
    await page.locator('#mapEntry').click();
    assert.match(await page.locator('.singularity-notice').innerText(), /奇点就绪/);
    await page.locator('#mapEntry').click();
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
    console.log('PASS M2 · budget, theme loop, YUMA memories, tide charge, singularity, dense web');
  } finally {
    await page.close();
  }
}
