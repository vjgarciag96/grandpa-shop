import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import {
  chooseSuperAndUltra,
  filterCount,
  openLostMillennium,
  pocketNamed,
  pocketNames,
  printingRows,
  serveLostMillennium,
  turnToPages2And3,
} from './lostMillennium.mjs';

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`narrows The Lost Millennium to its 11 Super and Ultra Rares at ${viewport.width} px`, async () => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const panel = await openLostMillennium(page);
      const rarity = panel.getByRole('group', { name: 'Rarity' });

      await rarity.getByRole('button', { name: 'Super Rare 7', exact: true }).click();
      await rarity.getByRole('button', { name: 'Ultra Rare 4', exact: true }).click();

      await filterCount(panel).filter({ hasText: '11 of 85 printings' }).waitFor();
      assert.equal(await printingRows(panel).count(), 11, 'the Super and Ultra Rares are listed');
    });
  });

  test(`places the 11 Super and Ultra Rares from page 1, slot 1 in set-code order at ${viewport.width} px`, async () => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const panel = await openLostMillennium(page);
      await chooseSuperAndUltra(panel);

      await panel.getByRole('button', { name: 'Place all 11', exact: true }).click();

      await pocketNamed(page, 1, 9, 'Card TLM-EN058').waitFor();
      assert.deepEqual(await pocketNames(page, 1), [
        'Page 1, slot 1: Card TLM-EN050',
        'Page 1, slot 2: Card TLM-EN051',
        'Page 1, slot 3: Card TLM-EN052',
        'Page 1, slot 4: Card TLM-EN053',
        'Page 1, slot 5: Card TLM-EN054',
        'Page 1, slot 6: Card TLM-EN055',
        'Page 1, slot 7: Card TLM-EN056',
        'Page 1, slot 8: Card TLM-EN057',
        'Page 1, slot 9: Card TLM-EN058',
      ]);
      assert.equal(
        (
          await panel
            .getByRole('status')
            .filter({ hasText: /^Placed / })
            .textContent()
        ).trim(),
        'Placed 11 printings from page 1, slot 1 to page 2, slot 2.',
      );
      await turnToPages2And3(page);
      assert.deepEqual((await pocketNames(page, 2)).slice(0, 2), [
        'Page 2, slot 1: Card TLM-EN059',
        'Page 2, slot 2: Card TLM-EN060',
      ]);
      assert.equal(
        await page.getByRole('button', { name: /^Page [23], slot \d+, empty$/ }).count(),
        16,
        'page 2 slots 3–9 and all of page 3 stay empty',
      );
    });
  });

  test(`keeps the 11 placed Super and Ultra Rares in their pockets after a reload at ${viewport.width} px`, async () => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const panel = await openLostMillennium(page);
      await chooseSuperAndUltra(panel);
      await panel.getByRole('button', { name: 'Place all 11', exact: true }).click();
      await pocketNamed(page, 1, 9, 'Card TLM-EN058').waitFor();

      await page.reload();

      await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
      await pocketNamed(page, 1, 9, 'Card TLM-EN058').waitFor();
      assert.deepEqual(await pocketNames(page, 1), [
        'Page 1, slot 1: Card TLM-EN050',
        'Page 1, slot 2: Card TLM-EN051',
        'Page 1, slot 3: Card TLM-EN052',
        'Page 1, slot 4: Card TLM-EN053',
        'Page 1, slot 5: Card TLM-EN054',
        'Page 1, slot 6: Card TLM-EN055',
        'Page 1, slot 7: Card TLM-EN056',
        'Page 1, slot 8: Card TLM-EN057',
        'Page 1, slot 9: Card TLM-EN058',
      ]);
      await turnToPages2And3(page);
      assert.deepEqual((await pocketNames(page, 2)).slice(0, 3), [
        'Page 2, slot 1: Card TLM-EN059',
        'Page 2, slot 2: Card TLM-EN060',
        'Page 2, slot 3, empty',
      ]);
    });
  });

  test(`keeps the filter count where screen readers hear it before any rarity is chosen at ${viewport.width} px`, async () => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const panel = await openLostMillennium(page);

      const status = filterCount(panel);

      assert.equal(await status.count(), 1, 'the empty count is a live region already');
    });
  });

  test(`offers no print run group over The Lost Millennium's single print run at ${viewport.width} px`, async () => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const panel = await openLostMillennium(page);

      const printRun = panel.getByRole('group', { name: 'Print run' });

      assert.equal(await printRun.count(), 0, 'every printing is in the TLM-EN print run');
    });
  });

  test(`shows all 85 printings of The Lost Millennium again after Clear at ${viewport.width} px`, async () => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const panel = await openLostMillennium(page);
      const rarity = panel.getByRole('group', { name: 'Rarity' });
      await rarity.getByRole('button', { name: 'Super Rare 7', exact: true }).click();
      await rarity.getByRole('button', { name: 'Ultra Rare 4', exact: true }).click();
      await filterCount(panel).filter({ hasText: '11 of 85 printings' }).waitFor();

      await rarity.getByRole('button', { name: 'Clear', exact: true }).click();

      await rarity
        .getByRole('button', { name: 'Clear', exact: true })
        .waitFor({ state: 'detached' });
      assert.equal(await printingRows(panel).count(), 85, 'every printing is listed');
    });
  });
}

test('keeps the catalogue open as a bottom sheet after placing the 11 Super and Ultra Rares at 390 px', async () => {
  await withBuiltApp({ width: 390, height: 844 }, serveLostMillennium, async (page) => {
    const panel = await openLostMillennium(page);
    await chooseSuperAndUltra(panel);

    await panel.getByRole('button', { name: 'Place all 11', exact: true }).click();

    await pocketNamed(page, 1, 9, 'Card TLM-EN058').waitFor();
    assert.equal(await page.locator('.catalogue--sheet').isVisible(), true, 'the sheet is open');
    assert.equal(await printingRows(panel).count(), 11, 'the sheet still lists the 11 printings');
  });
});
