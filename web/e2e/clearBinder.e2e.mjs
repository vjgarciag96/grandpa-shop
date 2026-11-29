import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { placeElevenRares, serveLostMillennium, turnToPages2And3 } from './lostMillennium.mjs';

const viewport = { width: 1440, height: 900 };

test('clears the 11 placed Super and Ultra Rares from Binder 1 and keeps it empty after a reload', async (t) => {
  await withBuiltApp(viewport, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    const confirmation = await askToClear(page);
    assert.match(
      await confirmation.textContent(),
      /11 copies leave the binder\. This can't be undone\./,
    );

    await confirmation.getByRole('button', { name: 'Clear 11 copies', exact: true }).click();

    await confirmation.waitFor({ state: 'detached' });
    const announcement = (await page.locator('.binder__announcement').textContent()).trim();
    const cleared = { page1: await emptyPockets(page, 1) };
    await turnToPages2And3(page);
    cleared.page2 = await emptyPockets(page, 2);
    await page.reload();
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    const reloaded = { page1: await emptyPockets(page, 1) };
    await turnToPages2And3(page);
    reloaded.page2 = await emptyPockets(page, 2);
    t.diagnostic(`empty pockets after the clear: page 1 ${cleared.page1}, page 2 ${cleared.page2}`);
    t.diagnostic(
      `empty pockets after a reload: page 1 ${reloaded.page1}, page 2 ${reloaded.page2}`,
    );
    t.diagnostic(`announced: ${announcement}`);
    assert.equal(announcement, 'Cleared 11 copies from the binder.');
    assert.deepEqual(cleared, { page1: 9, page2: 9 }, 'every pocket on pages 1 and 2 is empty');
    assert.deepEqual(reloaded, { page1: 9, page2: 9 }, 'the cleared binder is saved');
  });
});

test('keeps the 11 placed Super and Ultra Rares when the clear is cancelled', async (t) => {
  await withBuiltApp(viewport, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    const confirmation = await askToClear(page);

    await confirmation.getByRole('button', { name: 'Cancel', exact: true }).click();

    await confirmation.waitFor({ state: 'detached' });
    await page
      .getByRole('dialog', { name: 'Binder settings' })
      .getByRole('button', { name: 'Close' })
      .click();
    const kept = { page1: await filledPockets(page, 1) };
    await turnToPages2And3(page);
    kept.page2 = await filledPockets(page, 2);
    t.diagnostic(`copies kept: page 1 ${kept.page1}, page 2 ${kept.page2}`);
    assert.deepEqual(kept, { page1: 9, page2: 2 }, 'all 11 copies stay in their pockets');
  });
});

test('offers no clear in a fresh, empty Binder 1', async () => {
  await withBuiltApp(viewport, serveLostMillennium, async (page) => {
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();

    await page.getByRole('button', { name: 'Binder settings', exact: true }).click();

    const clear = page
      .getByRole('dialog', { name: 'Binder settings' })
      .getByRole('button', { name: 'Clear binder', exact: true });
    assert.equal(await clear.isDisabled(), true, 'Clear binder is disabled');
  });
});

/** Opens Binder settings, presses Clear binder, and returns the confirmation that opens. */
async function askToClear(page) {
  await page.getByRole('button', { name: 'Binder settings', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Binder settings' })
    .getByRole('button', { name: 'Clear binder', exact: true })
    .click();
  const confirmation = page.getByRole('dialog', { name: 'Clear Binder 1?' });
  await confirmation.waitFor();
  return confirmation;
}

const pocketsOn = (page, number, name) =>
  page.getByRole('region', { name: `Page ${number}`, exact: true }).getByRole('button', { name });

const emptyPockets = (page, number) => pocketsOn(page, number, /, empty$/).count();

const filledPockets = (page, number) => pocketsOn(page, number, /: Card TLM-EN\d+$/).count();

test('wraps a long binder name in the clear confirmation at 320 px', async (t) => {
  const name = 'Grandpas_Complete_Legendary_Collection_Volume_One_Mint';
  await withBuiltApp({ width: 320, height: 568 }, serveLostMillennium, async (page) => {
    await saveOneCopyBinder(page, name);
    await page.reload();
    await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('button', { name: 'Binder settings', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Binder settings' })
      .getByRole('button', { name: 'Clear binder', exact: true })
      .click();

    const confirmation = page.getByRole('dialog', { name: `Clear ${name}?` });
    const { scrollWidth, clientWidth } = await confirmation.evaluate((dialog) => ({
      scrollWidth: dialog.scrollWidth,
      clientWidth: dialog.clientWidth,
    }));
    t.diagnostic(`confirmation scrollWidth ${scrollWidth}, clientWidth ${clientWidth}`);
    assert.ok(scrollWidth <= clientWidth, 'the confirmation does not scroll sideways');
  });
});

/** Saves a one-page shelf holding only a binder named `name` with one copy in page 1, slot 1. */
async function saveOneCopyBinder(page, name) {
  const copy = {
    card: {
      passcode: 20000050,
      name: 'Card TLM-EN050',
      kind: 'Monster',
      type: 'Effect Monster',
      text: 'A card from The Lost Millennium.',
      printings: [{ setCode: 'TLM-EN050', setName: 'The Lost Millennium', rarity: 'Super Rare' }],
    },
    printing: { setCode: 'TLM-EN050', setName: 'The Lost Millennium', rarity: 'Super Rare' },
    condition: 'Near Mint',
  };
  const slots = [copy, ...Array(8).fill(null)];
  await page.evaluate(
    (shelf) => localStorage.setItem('grandpa-shop.dev-binder.v1', JSON.stringify(shelf)),
    { binders: [{ name, binder: { capacity: { grid: 3, pages: 1 }, slots } }] },
  );
}
