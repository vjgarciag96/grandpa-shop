import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { placeElevenRares, serveLostMillennium, turnToPages2And3 } from './lostMillennium.mjs';
import { selectPageButton, selectionBar } from './selectionBar.mjs';
import { nextFrames } from './desk.mjs';

const laptop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };

/** Each scheme's colours, pinned here so a wrong value in tokens.json is caught. */
const schemes = {
  light: {
    primaryContainer: 'rgb(211, 227, 253)',
    onPrimaryContainer: 'rgb(21, 45, 82)',
    outline: 'rgb(121, 109, 88)',
  },
  dark: {
    primaryContainer: 'rgb(30, 61, 107)',
    onPrimaryContainer: 'rgb(216, 229, 255)',
    outline: 'rgb(163, 152, 131)',
  },
};

/** Fills Binder 1 with The Lost Millennium's 11 rares, closes the catalogue, and starts selecting. */
async function selectWithElevenCopies(page) {
  await placeElevenRares(page);
  await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await selectionBar(page).waitFor();
}

const clearSelected = (page) =>
  selectionBar(page).getByRole('button', { name: 'Clear selected', exact: true });

const box = (locator) => locator.boundingBox();

for (const [colorScheme, colours] of Object.entries(schemes)) {
  test(`fills the selection bar with the selection colour and writes its count on it in ${colorScheme}`, async (t) => {
    await withBuiltApp(
      laptop,
      serveLostMillennium,
      async (page) => {
        await selectWithElevenCopies(page);

        const painted = await selectionBar(page).evaluate((bar) => ({
          bar: getComputedStyle(bar).backgroundColor,
          count: getComputedStyle(bar.querySelector('[role="status"]')).color,
        }));

        t.diagnostic(`bar ${painted.bar}, count ${painted.count}`);
        assert.deepEqual(
          painted,
          { bar: colours.primaryContainer, count: colours.onPrimaryContainer },
          'the bar is primaryContainer and its count onPrimaryContainer',
        );
      },
      { colorScheme },
    );
  });

  test(`outlines Select page 1 and Clear selected on the bar in ${colorScheme}`, async (t) => {
    await withBuiltApp(
      laptop,
      serveLostMillennium,
      async (page) => {
        await selectWithElevenCopies(page);
        await selectPageButton(page, 1).click();
        await page.mouse.move(0, 0);

        const looks = {};
        for (const [name, button] of [
          ['page', selectPageButton(page, 1)],
          ['clear', clearSelected(page)],
        ]) {
          looks[name] = await button.evaluate((element) => {
            const style = getComputedStyle(element);
            return { fill: style.backgroundColor, edge: style.boxShadow, label: style.color };
          });
        }

        t.diagnostic(`looks: ${JSON.stringify(looks)}`);
        const outlined = {
          fill: 'rgba(0, 0, 0, 0)',
          edge: `${colours.outline} 0px 0px 0px 1px inset`,
          label: colours.onPrimaryContainer,
        };
        assert.deepEqual(
          looks,
          { page: outlined, clear: outlined },
          'no fill, an outline edge, and an onPrimaryContainer label',
        );
      },
      { colorScheme },
    );
  });
}

test('lays the selection bar over the first row of a 390×844 phone head, no taller than the head at rest', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await nextFrames(page);
    const resting = await box(page.locator('.desk .app-head'));
    const firstRow = await box(page.locator('.desk .app-identity'));

    await page.getByRole('button', { name: 'Select', exact: true }).click();

    await nextFrames(page);
    const selecting = await box(page.locator('.desk .app-head'));
    const bar = await box(selectionBar(page));
    t.diagnostic(
      `head ${resting.height}px at rest, ${selecting.height}px selecting; first row ${firstRow.y}–` +
        `${firstRow.y + firstRow.height}px; bar ${bar.y}–${bar.y + bar.height}px`,
    );
    assert.ok(
      selecting.height <= resting.height,
      `the head is ${selecting.height}px selecting, at most its ${resting.height}px at rest`,
    );
    assert.ok(
      bar.y <= firstRow.y && bar.y + bar.height >= firstRow.y + firstRow.height,
      'the bar covers the first row, so no blank band sits above or inside it',
    );
  });
});

for (const width of [320, 390, 768]) {
  for (const [name, setUp] of [
    ['page 1', async () => {}],
    ['pages 2–3', turnToPages2And3],
  ]) {
    test(`keeps the selection bar clear of the turn controls at ${width}px on ${name}`, async (t) => {
      await withBuiltApp({ width, height: 844 }, serveLostMillennium, async (page) => {
        await selectWithElevenCopies(page);

        await setUp(page);

        await nextFrames(page);
        const bar = await box(selectionBar(page));
        const turns = [
          await box(page.getByRole('button', { name: 'Previous spread', exact: true })),
          await box(page.getByRole('button', { name: 'Next spread', exact: true })),
        ];
        t.diagnostic(`bar ${JSON.stringify(bar)}; turns ${JSON.stringify(turns)}`);
        assert.deepEqual(
          turns.filter(
            (turn) =>
              bar.x < turn.x + turn.width &&
              turn.x < bar.x + bar.width &&
              bar.y < turn.y + turn.height &&
              turn.y < bar.y + bar.height,
          ),
          [],
          'no turn control sits on the bar',
        );
      });
    });
  }
}

test('puts Clear selected one gap after Page 1 on a 768px desk too narrow for one row', async (t) => {
  await withBuiltApp({ width: 768, height: 900 }, serveLostMillennium, async (page) => {
    await selectWithElevenCopies(page);

    await nextFrames(page);

    const count = await box(selectionBar(page).getByRole('status'));
    const page1 = await box(selectPageButton(page, 1));
    const clear = await box(clearSelected(page));
    const gaps = {
      countToPage1: page1.x - (count.x + count.width),
      page1ToClear: clear.x - (page1.x + page1.width),
    };
    t.diagnostic(
      `gaps: count to Page 1 ${gaps.countToPage1}px, Page 1 to Clear ${gaps.page1ToClear}px`,
    );
    assert.deepEqual(
      gaps,
      { countToPage1: gaps.countToPage1, page1ToClear: gaps.countToPage1 },
      'no hidden room sits between Page 1 and Clear',
    );
  });
});

test('widens Page 1 over the room of a second page button on a laptop, so no hole opens before Clear', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await selectWithElevenCopies(page);
    await nextFrames(page);
    const page1 = await box(selectPageButton(page, 1));
    const clearOnPage1 = await box(clearSelected(page));

    await turnToPages2And3(page);

    await nextFrames(page);
    const page2 = await box(selectPageButton(page, 2));
    const page3 = await box(selectPageButton(page, 3));
    const spans = {
      page1: {
        left: page1.x,
        right: page1.x + page1.width,
        toClear: clearOnPage1.x - (page1.x + page1.width),
      },
      pages2And3: {
        left: page2.x,
        right: page3.x + page3.width,
        toClear: (await box(clearSelected(page))).x - (page3.x + page3.width),
      },
    };
    t.diagnostic(`page buttons span ${JSON.stringify(spans)}`);
    assert.deepEqual(
      spans,
      { page1: spans.pages2And3, pages2And3: { ...spans.pages2And3, toClear: 8 } },
      'Page 1 alone spans what Page 2 and Page 3 span together, one gap before Clear',
    );
  });
});
