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

test('scrolls Back to results and the set summary away with the printings in the 390×844 sheet', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    const panel = await openLostMillennium(page);
    const scroll = panel.locator('.catalogue__scroll');
    const back = panel.getByRole('button', { name: 'Back to results', exact: true });
    const summary = panel.getByRole('heading', { name: 'The Lost Millennium', exact: true });
    const list = panel.getByRole('list', { name: 'Printings' });
    const area = await box(scroll);
    const listBefore = shownHeight(await box(list), area);

    await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2);
    await page.mouse.wheel(0, 600);
    await page.waitForFunction((element) => element.scrollTop > 0, await scroll.elementHandle());

    const listAfter = shownHeight(await box(list), await box(scroll));
    const [backAfter, summaryAfter] = [await box(back), await box(summary)];
    t.diagnostic(
      `list area shown: ${listBefore}px before scrolling, ${listAfter}px after, ` +
        `in a ${area.height}px scroll area; Back to results ends at ${backAfter.y + backAfter.height}px, ` +
        `the summary at ${summaryAfter.y + summaryAfter.height}px, the scroll area starts at ${area.y}px`,
    );
    assert.ok(
      backAfter.y + backAfter.height <= area.y,
      'Back to results has scrolled above the scroll area',
    );
    assert.ok(
      summaryAfter.y + summaryAfter.height <= area.y,
      'the set summary has scrolled above the scroll area',
    );
    assert.equal(listAfter, area.height, 'the printings fill the whole scroll area');
  });
});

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

for (const [colorScheme, colours] of Object.entries(schemes)) {
  test(`paints a pressed rarity toggle selectedContainer and Place all as an outlined action in ${colorScheme}`, async (t) => {
    await withBuiltApp(
      laptop,
      serveLostMillennium,
      async (page) => {
        const panel = await openLostMillennium(page);
        const common = panel
          .getByRole('group', { name: 'Rarity' })
          .getByRole('button', { name: 'Common 35', exact: true });
        await common.click();
        await page.mouse.move(0, 0);

        const look = (locator) =>
          locator.evaluate((element) => ({
            background: getComputedStyle(element).backgroundColor,
            edge: getComputedStyle(element).boxShadow,
          }));
        const toggle = await look(common);
        const placeAll = await look(
          panel.getByRole('button', { name: 'Place all 35', exact: true }),
        );

        t.diagnostic(`toggle ${JSON.stringify(toggle)}, Place all ${JSON.stringify(placeAll)}`);
        assert.equal(
          toggle.background,
          colours.selectedContainer,
          'the toggle is selectedContainer',
        );
        assert.deepEqual(
          placeAll,
          { background: 'rgba(0, 0, 0, 0)', edge: colours.outlineEdge },
          'Place all has no fill and an outline edge',
        );
      },
      { colorScheme },
    );
  });
}
