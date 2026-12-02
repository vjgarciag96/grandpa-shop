import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import {
  chooseSuperAndUltra,
  openLostMillennium,
  pocketNamed,
  serveLostMillennium,
} from './lostMillennium.mjs';

const laptop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };

/** Each scheme's colours, pinned here so a wrong value in tokens.json is caught. */
const schemes = {
  light: {
    selectedContainer: 'rgb(181, 205, 243)',
    outlineEdge: 'rgb(121, 109, 88) 0px 0px 0px 1px inset',
  },
  dark: {
    selectedContainer: 'rgb(58, 90, 140)',
    outlineEdge: 'rgb(163, 152, 131) 0px 0px 0px 1px inset',
  },
};

const box = (locator) => locator.boundingBox();

/** How many css px of `inner` show inside `outer`'s box. */
function shownHeight(inner, outer) {
  const top = Math.max(inner.y, outer.y);
  const bottom = Math.min(inner.y + inner.height, outer.y + outer.height);
  return Math.max(0, bottom - top);
}

test('keeps the announcement line one height when "Placed 11 printings…" arrives in the 390×844 sheet', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    const panel = await openLostMillennium(page);
    await chooseSuperAndUltra(panel);
    const announcement = page.locator('.catalogue__announcement');
    const before = await box(announcement);

    await panel.getByRole('button', { name: 'Place all 11', exact: true }).click();

    await pocketNamed(page, 1, 9, 'Card TLM-EN058').waitFor();
    const after = await box(announcement);
    t.diagnostic(`announcement height: ${before.height}px empty, ${after.height}px announcing`);
    assert.equal(
      (await announcement.textContent()).trim(),
      'Placed 11 printings from page 1, slot 1 to page 2, slot 2.',
      'the full announcement stays in the live region',
    );
    assert.equal(after.height, before.height, 'the announcement line keeps its height');
  });
});
