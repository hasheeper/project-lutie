import assert from 'node:assert/strict';

const storageKey = 'lutie.game.progress';

export async function checkSlice(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1536, height: 1024 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && response.url().startsWith(url)) errors.push(response.url());
  });
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
  const phase = () => page.locator('#stage').getAttribute('data-scene');
  const ready = () => page.waitForFunction(() => window.LutieDemo && document.querySelector('.lutie--live canvas'));
  async function play(room, choice, during) {
    await page.locator('#mapEntry').click();
    await page.locator(`.callout[data-zone="${room}"]`).click();
    await page.locator('.room-go').click();
    await page.waitForFunction(() => Lutie.Theatre.phase() === 'act');
    if (during) await during();
    for (let i = 0; i < 8 && await phase() === 'act'; i++) await page.locator('#dialog').click();
    assert.equal(await phase(), 'choice');
    await page.locator('#choices .choice').nth(choice).click();
    await page.waitForFunction(() => Lutie.Theatre.phase() === 'act');
    for (let i = 0; i < 10 && await phase() === 'act'; i++) await page.locator('#dialog').click();
    assert.equal(await phase(), 'settle');
    return saved();
  }
  async function openJournal() {
    await page.locator('#notes').click();
    await page.locator('#web[aria-hidden="false"]').waitFor();
  }
  async function finish() {
    await page.getByRole('button', { name: /结束本季/ }).click();
    await page.waitForFunction(() => Lutie.Theatre.phase() === 'idle');
    return saved();
  }
  try {
    await page.goto(url + 'prototype/', { waitUntil: 'domcontentloaded' });
    await ready();
    const prism = await play(3, 0, async () => {
      const charged = await saved();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await ready();
      await page.waitForFunction(() => Lutie.Theatre.phase() === 'act');
      assert.deepEqual((await saved()).vitals, charged.vitals);
    });
    assert.equal(prism.slice, 1);
    assert.equal(prism.cycle, 1);
    assert.equal(prism.phase, 'settle');
    assert.ok(!prism.web.litNodes.includes('prism'));
    assert.ok(prism.web.seedSats.some(s => s.targetKnowledgeId === 'prism' && !s.promoted));
    assert.ok(prism.vitals.hyd < 100);
    assert.ok(prism.snapshots.some(m => m.nodeId === 'prism' && m.quote.includes('暖暖的')));
    assert.ok((await page.locator('#notesBody').textContent()).includes('暖暖的'));
    await openJournal();
    await page.locator('.web__node[data-concept="light"]').press('i');
    assert.match(await page.locator('.web-insight').innerText(), /◎ 棱镜/);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    await page.locator('#web[aria-hidden="false"]').waitFor();
    const second = await finish();
    assert.equal(second.slice, 2);
    assert.equal(second.vitals.hyd, prism.vitals.hyd);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    const restored = await saved();
    assert.deepEqual(restored.vitals, second.vitals);
    assert.deepEqual(restored.snapshots, second.snapshots);
    assert.equal(restored.air, second.air);
    const pool = await play(0, 0);
    assert.equal(pool.vitals.hyd, pool.vitals.hydCap);
    assert.ok(pool.history.length > prism.history.length);
    await openJournal();
    assert.equal((await finish()).slice, 3);
    const revisit = await play(3, 0);
    assert.ok(revisit.web.litNodes.includes('prism'));
    assert.ok(revisit.web.links.some(e => e.from === 'light' && e.to === 'prism'));
    assert.deepEqual(errors, []);
    console.log('PASS M1 · living prism, branch quote, mid-scene and WEB reload, next slice, pool recovery');
  } finally {
    await page.close();
  }
}
