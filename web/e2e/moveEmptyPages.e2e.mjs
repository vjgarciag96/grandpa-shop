import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import {
  placeAllLostMillennium,
  pocketNames,
  serveLostMillennium,
  turnToPages2And3,
} from './lostMillennium.mjs';

const laptop = { width: 1440, height: 900 };

const selectionBar = (page) => page.getByRole('group', { name: 'Selecting copies' });

const selectPageButton = (page, number) =>
  selectionBar(page).getByRole('button', { name: `Select page ${number}`, exact: true });

/** Pages 1–7 full, page 8 with 4 copies, and pages 9–40 empty. */
const movedUp = [9, 9, 9, 9, 9, 9, 9, 4, ...Array(32).fill(0)];

test('moves pages 3–10 of Lost Millennium up to pages 1–8 after pages 1 and 2 are cleared, and keeps them after a reload', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeAllLostMillennium(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await clearPages1And2(page);

    await page.getByRole('button', { name: 'Binder settings', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Binder settings' })
      .getByRole('button', { name: 'Move empty pages to the back', exact: true })
      .click();
    const confirmation = page.getByRole('dialog', { name: 'Move 2 empty pages to the back?' });
    const body = await confirmation.locator('p').first().textContent();
    await confirmation.getByRole('button', { name: 'Move 2 pages', exact: true }).click();
    await confirmation.waitFor({ state: 'detached' });

    const announcement = (await page.locator('.binder__announcement').textContent()).trim();
    const moved = await everyPage(page);
    await page.reload();
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    const reloaded = await everyPage(page);

    t.diagnostic(`confirmation: ${body}; announced: ${announcement}`);
    t.diagnostic(`page 1, slot 1 holds ${moved.first}; copies per page: ${moved.filled.join(' ')}`);
    t.diagnostic(
      `copies in the binder: ${sum(moved.filled)}, after a reload: ${sum(reloaded.filled)}`,
    );
    assert.equal(
      body,
      "The 8 pages with copies become pages 1–8, in the same order. This can't be undone.",
    );
    assert.equal(announcement, 'Moved 2 empty pages to the back. Pages with copies are now 1–8.');
    assert.equal(moved.first, 'Page 1, slot 1: Card TLM-EN019', 'the 19th printing leads page 1');
    assert.deepEqual(moved.filled, movedUp, 'pages 1–7 are full, page 8 holds 4, 9–40 are empty');
    assert.equal(sum(moved.filled), 67);
    assert.deepEqual(reloaded, moved, 'the moved pages are saved');
  });
});

/** Selects pages 1 and 2, clears their 18 copies, and stops selecting on pages 2–3. */
async function clearPages1And2(page) {
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await selectPageButton(page, 1).click();
  await turnToPages2And3(page);
  await selectPageButton(page, 2).click();
  await selectionBar(page).getByRole('button', { name: 'Clear selected', exact: true }).click();
  const confirmation = page.getByRole('dialog', { name: 'Clear 18 copies?' });
  await confirmation.getByRole('button', { name: 'Clear 18 copies', exact: true }).click();
  await confirmation.waitFor({ state: 'detached' });
  await selectionBar(page).getByRole('button', { name: 'Done', exact: true }).click();
}

/** Turns to page 1, then through every spread of the 40-page binder, counting the copies on each page. */
async function everyPage(page) {
  const previous = page.getByRole('button', { name: 'Previous spread', exact: true });
  while (await previous.isEnabled()) await previous.click();
  await page.getByRole('region', { name: 'Page 1', exact: true }).waitFor();
  const first = (await pocketNames(page, 1))[0];
  const filled = [await filledOn(page, 1)];
  for (let left = 2; left <= 40; left += 2) {
    await page.getByRole('button', { name: 'Next spread', exact: true }).click();
    await page.getByRole('region', { name: `Page ${left}`, exact: true }).waitFor();
    filled.push(await filledOn(page, left));
    if (left + 1 <= 40) filled.push(await filledOn(page, left + 1));
  }
  return { first, filled };
}

const filledOn = (page, number) =>
  page
    .getByRole('region', { name: `Page ${number}`, exact: true })
    .getByRole('button', { name: /: Card TLM-EN\d+$/ })
    .count();

const sum = (counts) => counts.reduce((total, count) => total + count, 0);
