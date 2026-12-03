import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import {
  everyPage,
  placeAllLostMillennium,
  pocketNamed,
  pocketNames,
  serveLostMillennium,
  sum,
  turnToPages2And3,
} from './lostMillennium.mjs';
import { selectionBar } from './selectionBar.mjs';

const laptop = { width: 1440, height: 900 };

/** Page 1 slot 5 and page 2 slot 1 cleared: pages 1 and 2 hold 8, pages 3–9 are full, page 10 holds 4. */
const withTwoGaps = [8, 8, 9, 9, 9, 9, 9, 9, 9, 4, ...Array(30).fill(0)];

/** The 83 copies compacted: pages 1–9 full, page 10 holds 2, pages 11–40 empty. */
const compacted = [9, 9, 9, 9, 9, 9, 9, 9, 9, 2, ...Array(30).fill(0)];

test('compacts Lost Millennium after two copies are cleared and keeps it after a reload', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeAllLostMillennium(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await clearTlmEn005AndTlmEn010(page);
    const before = await everyPage(page);

    await page.getByRole('button', { name: 'Binder settings', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Binder settings' })
      .getByRole('button', { name: 'Compact binder', exact: true })
      .click();
    const confirmation = page.getByRole('dialog', {
      name: 'Move 79 copies up to close the gaps?',
    });
    const body = await confirmation.locator('p').first().textContent();
    await confirmation.getByRole('button', { name: 'Move 79 copies', exact: true }).click();
    await confirmation.waitFor({ state: 'detached' });

    const announcement = (await page.locator('.binder__announcement').textContent()).trim();
    const after = await everyPage(page);
    const page1 = await page1Slots5And9(page);
    const page10Slot2 = await pocketOnPage10(page, 2);
    await page.reload();
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    const reloaded = await everyPage(page);

    t.diagnostic(`copies per page before: ${before.filled.join(' ')} (${sum(before.filled)})`);
    t.diagnostic(`confirmation: ${body}; announced: ${announcement}`);
    t.diagnostic(`copies per page after: ${after.filled.join(' ')} (${sum(after.filled)})`);
    t.diagnostic(`page 1 slots 5 and 9: ${page1.join(' | ')}; page 10 slot 2: ${page10Slot2}`);
    t.diagnostic(`copies after a reload: ${sum(reloaded.filled)}`);
    assert.deepEqual(before.filled, withTwoGaps, 'pages 1 and 2 each have a gap');
    assert.equal(sum(before.filled), 83);
    assert.equal(body, 'The 83 copies fill page 1, slot 1 to page 10, slot 2, in the same order.');
    assert.equal(
      announcement,
      'Moved 79 copies up to close the gaps. Copies now fill page 1, slot 1 to page 10, slot 2.',
    );
    assert.deepEqual(page1, ['Page 1, slot 5: Card TLM-EN006', 'Page 1, slot 9: Card TLM-EN011']);
    assert.equal(page10Slot2, 'Page 10, slot 2: Card TLM-EN085');
    assert.deepEqual(after.filled, compacted, 'pages 1–9 are full and page 10 holds 2');
    assert.equal(sum(after.filled), 83);
    assert.deepEqual(reloaded, after, 'the compacted binder is saved');
  });
});

test('Undo puts back the two gaps after compacting Lost Millennium', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeAllLostMillennium(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await clearTlmEn005AndTlmEn010(page);
    await page.getByRole('button', { name: 'Binder settings', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Binder settings' })
      .getByRole('button', { name: 'Compact binder', exact: true })
      .click();
    await page.getByRole('button', { name: 'Move 79 copies', exact: true }).click();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();

    const undone = await everyPage(page);
    const page1Slot5 = (await pocketNamesFromStart(page, 1))[4];
    await turnToPages2And3(page);
    const page2Slot1 = (await pocketNames(page, 2))[0];
    t.diagnostic(`copies per page after Undo: ${undone.filled.join(' ')} (${sum(undone.filled)})`);
    t.diagnostic(`page 1 slot 5: ${page1Slot5}; page 2 slot 1: ${page2Slot1}`);
    assert.deepEqual(undone.filled, withTwoGaps, 'the gaps on pages 1 and 2 are back');
    assert.equal(page1Slot5, 'Page 1, slot 5, empty');
    assert.equal(page2Slot1, 'Page 2, slot 1, empty');
  });
});

/** Selects TLM-EN005 on page 1, slot 5 and TLM-EN010 on page 2, slot 1, clears both, and stops selecting. */
async function clearTlmEn005AndTlmEn010(page) {
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await pocketNamed(page, 1, 5, 'Card TLM-EN005').click();
  await turnToPages2And3(page);
  await pocketNamed(page, 2, 1, 'Card TLM-EN010').click();
  await selectionBar(page).getByRole('button', { name: 'Clear selected', exact: true }).click();
  const confirmation = page.getByRole('dialog', { name: 'Clear 2 copies?' });
  await confirmation.getByRole('button', { name: 'Clear 2 copies', exact: true }).click();
  await confirmation.waitFor({ state: 'detached' });
  await selectionBar(page).getByRole('button', { name: 'Done', exact: true }).click();
}

/** Turns back to page 1 and reads its pocket names. */
async function pocketNamesFromStart(page, number) {
  const previous = page.getByRole('button', { name: 'Previous spread', exact: true });
  while (await previous.isEnabled()) await previous.click();
  await page.getByRole('region', { name: 'Page 1', exact: true }).waitFor();
  return pocketNames(page, number);
}

/** Page 1's slots 5 and 9, read from the first spread. */
async function page1Slots5And9(page) {
  const names = await pocketNamesFromStart(page, 1);
  return [names[4], names[8]];
}

/** The name of slot `slot` on page 10, read from pages 10–11. */
async function pocketOnPage10(page, slot) {
  await pocketNamesFromStart(page, 1);
  for (let turn = 0; turn < 5; turn++) {
    await page.getByRole('button', { name: 'Next spread', exact: true }).click();
  }
  await page.getByRole('region', { name: 'Page 10', exact: true }).waitFor();
  return (await pocketNames(page, 10))[slot - 1];
}
