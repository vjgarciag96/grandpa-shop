import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { turnUntil } from './desk.mjs';
import {
  everyPage,
  placeAllLostMillennium,
  pocketNames,
  serveLostMillennium,
} from './lostMillennium.mjs';
import { selectionBar } from './selectionBar.mjs';

const laptop = { width: 1440, height: 900 };

const trapFirst = [
  'Trap',
  'Normal',
  'Effect',
  'Ritual',
  'Fusion',
  'Synchro',
  'Xyz',
  'Pendulum',
  'Link',
  'Spell',
];

/** The 8 Traps, then the first Normal. */
const page1Sorted = [
  'Page 1, slot 1: Card TLM-EN010',
  'Page 1, slot 2: Card TLM-EN020',
  'Page 1, slot 3: Card TLM-EN030',
  'Page 1, slot 4: Card TLM-EN040',
  'Page 1, slot 5: Card TLM-EN050',
  'Page 1, slot 6: Card TLM-EN060',
  'Page 1, slot 7: Card TLM-EN070',
  'Page 1, slot 8: Card TLM-EN080',
  'Page 1, slot 9: Card TLM-EN001',
];

/** The last 4 Spells, then the 5 pockets that were empty before the sort. */
const page10Sorted = [
  'Page 10, slot 1: Card TLM-EN049',
  'Page 10, slot 2: Card TLM-EN059',
  'Page 10, slot 3: Card TLM-EN069',
  'Page 10, slot 4: Card TLM-EN079',
  'Page 10, slot 5, empty',
  'Page 10, slot 6, empty',
  'Page 10, slot 7, empty',
  'Page 10, slot 8, empty',
  'Page 10, slot 9, empty',
];

const sortDialog = (page) => page.getByRole('dialog', { name: 'Sort selected copies' });

/** Starts selecting, selects every copy, and opens the sort. */
async function openSortOfEveryCopy(page) {
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await selectionBar(page).getByRole('button', { name: 'Select all copies', exact: true }).click();
  await selectionBar(page)
    .getByRole('button', { name: 'Sort selected copies', exact: true })
    .click();
  await sortDialog(page).waitFor();
}

const frameOrder = (page) =>
  sortDialog(page)
    .getByRole('list', { name: 'Frame order' })
    .locator('.sort-dialog__name')
    .allTextContents();

/** Page 1's pockets on the first spread, then page 10's after turning to pages 10–11. */
async function pages1And10(page) {
  const page1 = await pocketNames(page, 1);
  await turnUntil(page, 11);
  return { page1, page10: await pocketNames(page, 10) };
}

test('sorts all 85 copies of Binder 1 Trap first and keeps the order after a reload', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeAllLostMillennium(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await openSortOfEveryCopy(page);
    const moveTrapUp = sortDialog(page).getByRole('button', { name: 'Move Trap up', exact: true });
    for (let press = 0; press < 9; press++) await moveTrapUp.click();
    const chosen = await frameOrder(page);

    await sortDialog(page).getByRole('button', { name: 'Sort 85 copies', exact: true }).click();

    await sortDialog(page).waitFor({ state: 'detached' });
    const announcement = (await page.locator('.binder__announcement').textContent()).trim();
    const selected = await selectionBar(page).getByRole('status').textContent();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    const sorted = await pages1And10(page);
    const counts = await everyPage(page);
    await page.reload();
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    const reloaded = await pages1And10(page);
    await openSortOfEveryCopy(page);
    const reopened = await frameOrder(page);

    t.diagnostic(`chosen order: ${chosen.join(', ')}; after a reload: ${reopened.join(', ')}`);
    t.diagnostic(`announced: ${announcement}; bar: ${selected}`);
    t.diagnostic(`copies per page: ${counts.filled.join(',')}`);
    assert.deepEqual(chosen, trapFirst, 'nine presses of Move Trap up put Trap first');
    assert.equal(announcement, 'Sorted 85 copies.');
    assert.equal(selected, '85 selected');
    assert.deepEqual(sorted, { page1: page1Sorted, page10: page10Sorted });
    // prettier-ignore
    assert.deepEqual(counts.filled, [
      9, 9, 9, 9, 9, 9, 9, 9, 9, 4,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    assert.deepEqual(reloaded, sorted, 'the sorted binder is saved');
    assert.deepEqual(reopened, trapFirst, 'the chosen order is saved');
  });
});
