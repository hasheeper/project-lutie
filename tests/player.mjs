import assert from 'node:assert/strict';

export const snapshot = page => page.evaluate(() => JSON.parse(localStorage.getItem('lutie.game.progress')));
export const playerReady = page => page.waitForFunction(() => window.LutieDemo && document.querySelector('.lutie--live canvas'));

export async function performPlay(page, choice = 0) {
  const phase = () => page.locator('#stage').getAttribute('data-scene');
  const turnPage = () => page.locator('#dialog').click();
  await page.waitForFunction(() => Lutie.Theatre.phase() === 'act');
  for (let i = 0; i < 10 && await phase() === 'act'; i++) await turnPage();
  assert.equal(await phase(), 'choice');
  await page.locator('#choices .choice').nth(choice).click();
  await page.waitForFunction(() => Lutie.Theatre.phase() === 'act');
  for (let i = 0; i < 10 && await phase() === 'act'; i++) await turnPage();
  assert.equal(await phase(), 'settle');
  return snapshot(page);
}

export async function performRoom(page, zone, choice = 0) {
  await page.locator('#mapEntry').click();
  await page.locator(`.callout[data-zone="${zone}"]`).click();
  await page.locator('.room-go').click();
  return performPlay(page, choice);
}

export async function openJournal(page) {
  await page.locator('#notes').click();
  await page.locator('#web[aria-hidden="false"]').waitFor();
}

export async function finishSeason(page) {
  await page.getByRole('button', { name: /结束本季/ }).click();
  await page.waitForFunction(() => Lutie.Theatre.phase() === 'idle');
  return snapshot(page);
}
