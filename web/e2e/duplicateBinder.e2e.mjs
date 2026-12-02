import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { everyPage, placeAllLostMillennium, serveLostMillennium, sum } from './lostMillennium.mjs';

const laptop = { width: 1440, height: 900 };

/** Pages 1–9 full, page 10 with 4 copies, and pages 11–40 empty. */
const allLostMillennium = [9, 9, 9, 9, 9, 9, 9, 9, 9, 4, ...Array(30).fill(0)];

test('duplicates Binder 1 holding all of Lost Millennium as Binder 1 (2), and keeps both after a reload', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeAllLostMillennium(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();

    await page.getByRole('button', { name: 'Binder settings', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Binder settings' })
      .getByRole('button', { name: 'Duplicate binder', exact: true })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Duplicate Binder 1' });
    const suggested = await dialog.getByRole('textbox', { name: 'Binder name' }).inputValue();
    await dialog.getByRole('button', { name: 'Duplicate binder', exact: true }).click();
    await dialog.waitFor({ state: 'detached' });

    const heading = await page.getByRole('heading', { level: 2 }).first().textContent();
    const duplicate = await everyPage(page);
    await page.reload();
    const shelf = await shelfNames(page);
    const reloadedDuplicate = await openAndCount(page, 'Binder 1 (2)');
    await page.getByRole('button', { name: 'Back to shelf', exact: true }).click();
    const reloadedSource = await openAndCount(page, 'Binder 1');

    t.diagnostic(`suggested name: ${suggested}; opened: ${heading}; shelf: ${shelf.join(', ')}`);
    t.diagnostic(
      `page 1, slot 1 holds ${duplicate.first}; copies per page: ${duplicate.filled.join(' ')}`,
    );
    t.diagnostic(
      `copies in Binder 1 (2): ${sum(duplicate.filled)}, after a reload: ` +
        `${sum(reloadedDuplicate.filled)}; in Binder 1 after a reload: ${sum(reloadedSource.filled)}`,
    );
    assert.equal(suggested, 'Binder 1 (2)');
    assert.equal(heading, 'Binder 1 (2)', 'the duplicate opens');
    assert.equal(duplicate.first, 'Page 1, slot 1: Card TLM-EN001');
    assert.deepEqual(duplicate.filled, allLostMillennium, 'pages 1–9 full, page 10 holds 4');
    assert.deepEqual(shelf, ['Binder 1', 'Binder 1 (2)', 'New binder']);
    assert.deepEqual(reloadedDuplicate, duplicate, 'the duplicate is saved');
    assert.deepEqual(reloadedSource, duplicate, 'Binder 1 keeps its 85 copies');
  });
});

/** The names of the buttons on the shelf, in order. */
const shelfNames = (page) =>
  page
    .getByRole('list', { name: 'Binder shelf', exact: true })
    .getByRole('button')
    .evaluateAll((buttons) => buttons.map((button) => button.textContent));

async function openAndCount(page, name) {
  await page
    .getByRole('list', { name: 'Binder shelf', exact: true })
    .getByRole('button', { name, exact: true })
    .click();
  await page.getByRole('heading', { level: 2, name, exact: true }).waitFor();
  return everyPage(page);
}
