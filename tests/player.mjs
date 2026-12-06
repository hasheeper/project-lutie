import assert from 'node:assert/strict';

export const snapshot = page => page.evaluate(() => JSON.parse(localStorage.getItem('lutie.game.progress')));
export const playerReady = page => page.waitForFunction(() => window.LutieDemo && document.querySelector('.lutie--live canvas'));

export async function acceptConfirmation(page) {
  const dialog = page.locator('#actionConfirm');
  await dialog.locator('[data-answer="accept"]').click();
  await dialog.waitFor({ state: 'hidden' });
}

export async function performPlay(page, choice = 0) {
  const phase = () => page.locator('#stage').getAttribute('data-scene');
  const turnPage = () => page.locator('#dialog').click();
  await page.locator('#stage:is([data-scene="prelude"],[data-scene="act"])').waitFor();
  if (await phase() === 'prelude') await turnPage();
  await page.waitForFunction(() => Lutie.Theatre.phase() === 'act');
  for (let i = 0; i < 10 && await phase() === 'act'; i++) await turnPage();
  assert.equal(await phase(), 'choice');
  await page.locator('#choices .choice').nth(choice).click();
  await page.waitForFunction(() => Lutie.Theatre.phase() === 'act' || !document.getElementById('actionConfirm').hidden);
  if (await page.locator('#actionConfirm').isVisible()) await acceptConfirmation(page);
  await page.waitForFunction(() => Lutie.Theatre.phase() === 'act');
  for (let i = 0; i < 10 && await phase() === 'act'; i++) await turnPage();
  assert.equal(await phase(), 'settle');
  return snapshot(page);
}

export async function performRoom(page, zone, choice = 0) {
  if (await page.locator('#stage').getAttribute('data-mode') !== 'map') await page.locator('#mapEntry').click();
  await page.locator(`.callout[data-zone="${zone}"]`).click();
  await page.locator('[data-map-action="enter-room"]').click();
  return performPlay(page, choice);
}

export async function openJournal(page) {
  await page.locator('#ledgerEnter').click();
  await page.locator('#web[aria-hidden="false"]').waitFor();
}

export async function finishSeason(page) {
  const before = await snapshot(page);
  await page.locator('.web__finish').click();
  if (before.inspiration > 0) await acceptConfirmation(page);
  await page.waitForFunction(slice => {
    const saved = JSON.parse(localStorage.getItem('lutie.game.progress'));
    return saved.slice > slice || saved.phase === 'summary';
  }, before.slice);
  await page.waitForFunction(() => Lutie.Theatre.phase() === 'idle');
  await page.locator('#seasonSequence').waitFor({ state: 'hidden' });
  return snapshot(page);
}
