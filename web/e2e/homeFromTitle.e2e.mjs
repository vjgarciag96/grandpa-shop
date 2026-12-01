import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { serveLostMillennium } from './lostMillennium.mjs';

const desktop = { width: 1440, height: 900 };

test('goes home to the shelf from a click on the Grandpa Shop name in Binder 1', async (t) => {
  await withBuiltApp(desktop, serveLostMillennium, async (page) => {
    await openBinder1(page);

    await page.getByRole('button', { name: 'Grandpa Shop', exact: true }).click();

    await assertHomeFromBinder1(t, page);
  });
});

test('goes home to the shelf from one click on the logo mark in Binder 1', async (t) => {
  await withBuiltApp(desktop, serveLostMillennium, async (page) => {
    await openBinder1(page);

    await page.locator('.app-mark').click();

    await assertHomeFromBinder1(t, page);
  });
});

test('goes home to the shelf when Enter is pressed on the Grandpa Shop name reached by Tab', async (t) => {
  await withBuiltApp(desktop, serveLostMillennium, async (page) => {
    await openBinder1(page);
    const home = page.getByRole('button', { name: 'Grandpa Shop', exact: true });
    const focused = () => home.evaluate((button) => button === document.activeElement);
    let tabs = 0;
    while (tabs < 30 && !(await focused())) {
      await page.keyboard.press('Tab');
      tabs++;
    }
    t.diagnostic(`Tab presses to reach the name: ${tabs}`);
    assert.equal(await focused(), true, 'Tab reaches the Grandpa Shop name within 30 presses');

    await page.keyboard.press('Enter');

    await page.getByRole('list', { name: 'Binder shelf' }).waitFor();
  });
});

/** Opens Binder 1 from the shelf the app starts on and waits for its first page. */
async function openBinder1(page) {
  await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
  await page
    .locator('.binder__position')
    .filter({ hasText: /^Page 1$/ })
    .waitFor();
}

/** Asserts the shelf shows, no binder is open, and focus is on the Binder 1 spine. */
async function assertHomeFromBinder1(t, page) {
  const shelf = page.getByRole('list', { name: 'Binder shelf' });
  await shelf.waitFor();
  const positions = await page.locator('.binder__position').count();
  const focused = await shelf
    .getByRole('button', { name: 'Binder 1', exact: true })
    .evaluate((spine) => spine === document.activeElement);

  t.diagnostic(`.binder__position count: ${positions}; Binder 1 spine focused: ${focused}`);
  assert.equal(positions, 0, 'no binder spread is on the page');
  assert.equal(focused, true, 'focus is on the Binder 1 spine');
}
