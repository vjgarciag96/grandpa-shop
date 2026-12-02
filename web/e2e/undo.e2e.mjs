import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { openLostMillennium, pocketNamed, serveLostMillennium } from './lostMillennium.mjs';

const viewport = { width: 1440, height: 900 };

test('takes back TLM-EN001 placed with the keyboard in page 1, slot 1, and keeps the pocket empty after a reload', async (t) => {
  await withBuiltApp(viewport, serveLostMillennium, async (page) => {
    const panel = await openLostMillennium(page);
    await panel.getByRole('button', { name: /TLM-EN001 · Common$/ }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Page 1, slot 1, empty', exact: true }).focus();
    await page.keyboard.press('Enter');
    await pocketNamed(page, 1, 1, 'Card TLM-EN001').waitFor();
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    const before = await undo.getAttribute('aria-disabled');

    await undo.click();

    const emptied = page.getByRole('button', { name: 'Page 1, slot 1, empty', exact: true });
    await emptied.waitFor();
    const announcement = (await page.locator('.binder__announcement').textContent()).trim();
    const after = await undo.getAttribute('aria-disabled');
    await page.reload();
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    const emptyAfterReload = await page
      .getByRole('button', { name: 'Page 1, slot 1, empty', exact: true })
      .count();
    t.diagnostic(
      `Undo aria-disabled ${before} after the placement, ${after} after undo; announced "${announcement}"; ` +
        `empty page 1, slot 1 after a reload: ${emptyAfterReload}`,
    );
    assert.equal(before, null, 'Undo is available after the placement');
    assert.equal(announcement, 'Undid: Placed TLM-EN001 in page 1, slot 1.');
    assert.equal(after, 'true', 'Undo is unavailable once the placement is taken back');
    assert.equal(emptyAfterReload, 1, 'page 1, slot 1 is still empty after a reload');
  });
});
