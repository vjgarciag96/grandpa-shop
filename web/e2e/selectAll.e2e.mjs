import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { turnUntil } from './desk.mjs';
import { everyPage, placeAllLostMillennium, serveLostMillennium } from './lostMillennium.mjs';
import { selectionBar } from './selectionBar.mjs';

const laptop = { width: 1440, height: 900 };

/** Places all 85 printings of The Lost Millennium in Binder 1, closes the catalogue, and starts selecting. */
async function selectWithAllLostMillennium(page) {
  await placeAllLostMillennium(page);
  await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await selectionBar(page).waitFor();
}

const selectedCount = (page) => selectionBar(page).getByRole('status').textContent();

/** Each pocket of page `number` in slot order, as its name and whether it is pressed. */
const pocketsOn = (page, number) =>
  page
    .getByRole('region', { name: `Page ${number}`, exact: true })
    .getByRole('button')
    .evaluateAll((pockets) =>
      pockets.map((pocket) => [pocket.getAttribute('aria-label'), pocket.ariaPressed]),
    );

test('selects all 85 copies of Binder 1, on every page, and clears them for good', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await selectWithAllLostMillennium(page);

    await selectionBar(page)
      .getByRole('button', { name: 'Select all copies', exact: true })
      .click();

    const selected = await selectedCount(page);
    await turnUntil(page, 11);
    const page10 = await pocketsOn(page, 10);
    await selectionBar(page).getByRole('button', { name: 'Clear selected', exact: true }).click();
    const confirmation = page.getByRole('dialog');
    const title = await confirmation.getAttribute('aria-label');
    const confirm = confirmation.getByRole('button', { name: /^Clear \d+ cop/ });
    const confirmLabel = await confirm.textContent();
    await confirm.click();
    await confirmation.waitFor({ state: 'detached' });
    const announcement = (await page.locator('.binder__announcement').textContent()).trim();
    const cleared = await everyPage(page);
    await page.reload();
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    const reloaded = await everyPage(page);
    t.diagnostic(`selected: ${selected}; page 10: ${JSON.stringify(page10)}`);
    t.diagnostic(
      `confirmation: ${title}, confirmed with ${confirmLabel}; announced: ${announcement}`,
    );
    t.diagnostic(`copies per page after the clear: ${cleared.filled.join(',')}`);
    t.diagnostic(`copies per page after a reload: ${reloaded.filled.join(',')}`);
    assert.equal(selected, '85 selected');
    assert.deepEqual(
      page10,
      [
        ['Page 10, slot 1: Card TLM-EN082', 'true'],
        ['Page 10, slot 2: Card TLM-EN083', 'true'],
        ['Page 10, slot 3: Card TLM-EN084', 'true'],
        ['Page 10, slot 4: Card TLM-EN085', 'true'],
        ['Page 10, slot 5, empty', null],
        ['Page 10, slot 6, empty', null],
        ['Page 10, slot 7, empty', null],
        ['Page 10, slot 8, empty', null],
        ['Page 10, slot 9, empty', null],
      ],
      'page 10, which the spread did not show, has its 4 copies selected, and its 5 empty pockets cannot be',
    );
    assert.deepEqual([title, confirmLabel], ['Clear 85 copies?', 'Clear 85 copies']);
    assert.equal(announcement, 'Cleared 85 copies.');
    assert.deepEqual(cleared.filled, Array(40).fill(0), 'each of the 40 pages is empty');
    assert.deepEqual(reloaded.filled, Array(40).fill(0), 'the emptied binder is saved');
  });
});

test('selects all 85 copies of Binder 1 with Control+A', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await selectWithAllLostMillennium(page);

    await page.keyboard.press('Control+A');

    const selected = await selectedCount(page);
    t.diagnostic(`selected: ${selected}`);
    assert.equal(selected, '85 selected');
  });
});
