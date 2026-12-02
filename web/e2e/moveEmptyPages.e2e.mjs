import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import {
  everyPage,
  placeAllLostMillennium,
  serveLostMillennium,
  sum,
  turnToPages2And3,
} from './lostMillennium.mjs';
import { selectPageButton, selectionBar } from './selectionBar.mjs';

const laptop = { width: 1440, height: 900 };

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
