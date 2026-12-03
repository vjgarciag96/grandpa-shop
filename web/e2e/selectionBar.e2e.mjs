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
    disabledEdge: 'color(srgb 0.137255 0.117647 0.0862745 / 0.12) 0px 0px 0px 1px inset',
  },
  dark: {
    primaryContainer: 'rgb(30, 61, 107)',
    onPrimaryContainer: 'rgb(216, 229, 255)',
    outline: 'rgb(163, 152, 131)',
    disabledEdge: 'color(srgb 0.929412 0.894118 0.827451 / 0.12) 0px 0px 0px 1px inset',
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

const sortSelected = (page) =>
  selectionBar(page).getByRole('button', { name: 'Sort selected copies', exact: true });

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

  test(`outlines Select page 1, Sort selected copies, and Clear selected on the bar in ${colorScheme}`, async (t) => {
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
          ['sort', sortSelected(page)],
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
          { page: outlined, sort: outlined, clear: outlined },
          'no fill, an outline edge, and an onPrimaryContainer label',
        );
      },
      { colorScheme },
    );
  });

  test(`mutes the disabled Sort selected copies and Clear selected to a faint edge in ${colorScheme}`, async (t) => {
    await withBuiltApp(
      laptop,
      serveLostMillennium,
      async (page) => {
        await selectWithElevenCopies(page);

        const looks = {};
        for (const [name, button] of [
          ['sort', sortSelected(page)],
          ['clear', clearSelected(page)],
        ]) {
          looks[name] = await button.evaluate((element) => {
            const style = getComputedStyle(element);
            return {
              disabled: element.disabled,
              fill: style.backgroundColor,
              edge: style.boxShadow,
            };
          });
        }

        t.diagnostic(`Sort and Clear selected at 0 selected: ${JSON.stringify(looks)}`);
        const faint = { disabled: true, fill: 'rgba(0, 0, 0, 0)', edge: colours.disabledEdge };
        assert.deepEqual(
          looks,
          { sort: faint, clear: faint },
          'no fill and an onSurface edge at 12%',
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
    const firstRow = await box(page.getByRole('button', { name: 'Back to shelf', exact: true }));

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

/** Verdana where it is installed and DejaVu Sans on Linux: wider than the macOS system font, as CI's fonts are. */
const wideFont = "'Verdana', 'DejaVu Sans', sans-serif";

const narrowDesks = [
  { width: 320 },
  { width: 320, font: wideFont },
  { width: 390 },
  { width: 768 },
  { width: 1024 },
];

for (const { width, font } of narrowDesks) {
  const inFont = font ? ' in a wide font' : '';
  for (const [name, setUp] of [
    ['page 1', async () => {}],
    ['pages 2–3', turnToPages2And3],
  ]) {
    test(`tints the head behind every bar control and both turn controls at ${width}px${inFont} on ${name}`, async (t) => {
      await withBuiltApp({ width, height: 844 }, serveLostMillennium, async (page) => {
        if (font) await page.addStyleTag({ content: `:root { --font-body: ${font} !important; }` });
        await selectWithElevenCopies(page);

        await setUp(page);

        await nextFrames(page);
        const problems = await tintProblems(page);
        t.diagnostic(`problems: ${JSON.stringify(problems)}`);
        assert.deepEqual(
          problems,
          [],
          'the tint holds every bar control and both turn controls, inside the viewport, and none of them overlap',
        );
      });
    });
  }
}

/**
 * What is wrong with the tint of the head while selecting: a visible bar control or turn control outside it, a
 * bar control on a turn control, or a tint that leaves the viewport. Empty when nothing is.
 */
function tintProblems(page) {
  return page.evaluate(() => {
    const tint = document.querySelector('.selection-bar').getBoundingClientRect();
    const named = (control) => ({
      name: control.getAttribute('aria-label') ?? control.textContent,
      box: control.getBoundingClientRect(),
    });
    const bar = [...document.querySelectorAll('.selection-bar button')]
      .filter((control) => control.checkVisibility({ visibilityProperty: true }))
      .map(named);
    const turns = [...document.querySelectorAll('.binder__turns button')].map(named);
    const outside = [...bar, ...turns]
      .filter(
        ({ box }) =>
          box.left < tint.left ||
          box.right > tint.right ||
          box.top < tint.top ||
          box.bottom > tint.bottom,
      )
      .map(({ name }) => `${name} is off the tint`);
    const overlapping = bar.flatMap((a) =>
      turns
        .filter(
          (b) =>
            a.box.left < b.box.right &&
            b.box.left < a.box.right &&
            a.box.top < b.box.bottom &&
            b.box.top < a.box.bottom,
        )
        .map((b) => `${a.name} overlaps ${b.name}`),
    );
    const viewport = document.documentElement.clientWidth;
    const leaves = tint.left < 0 || tint.right > viewport ? ['the tint leaves the viewport'] : [];
    return [...outside, ...overlapping, ...leaves];
  });
}

test('edges the disabled Previous spread on the tint of a 390×844 phone head', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await selectWithElevenCopies(page);

    const previous = await page
      .getByRole('button', { name: 'Previous spread', exact: true })
      .evaluate((element) => ({
        disabled: element.disabled,
        edge: getComputedStyle(element).boxShadow,
      }));

    t.diagnostic(`Previous spread on page 1: ${JSON.stringify(previous)}`);
    assert.deepEqual(
      previous,
      { disabled: true, edge: schemes.light.disabledEdge },
      'page 1 has no spread before it, and its turn keeps an onSurface edge at 12%',
    );
  });
});

for (const { width, font } of [{ width: 1024 }, { width: 768 }, { width: 768, font: wideFont }]) {
  const inFont = font ? ' in a wide font' : '';
  test(`keeps Clear selected in place when turning from page 1 to pages 2–3 at ${width}px${inFont}`, async (t) => {
    await withBuiltApp({ width, height: 900 }, serveLostMillennium, async (page) => {
      if (font) await page.addStyleTag({ content: `:root { --font-body: ${font} !important; }` });
      await selectWithElevenCopies(page);
      await nextFrames(page);
      const onPage1 = await box(clearSelected(page));

      await turnToPages2And3(page);

      await nextFrames(page);
      const onPages2And3 = await box(clearSelected(page));
      t.diagnostic(
        `Clear selected at ${onPage1.x},${onPage1.y} on page 1, ${onPages2And3.x},${onPages2And3.y} on pages 2–3`,
      );
      assert.deepEqual(
        { x: onPages2And3.x, y: onPages2And3.y },
        { x: onPage1.x, y: onPage1.y },
        'Clear selected does not move',
      );
    });
  });
}

for (const viewport of [laptop, { width: 320, height: 844 }]) {
  test(`draws every control of the selection bar at least 48px wide at ${viewport.width}px`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await selectWithElevenCopies(page);

      const widths = await selectionBar(page).evaluate((bar) =>
        Object.fromEntries(
          [...bar.querySelectorAll('button')].map((control) => [
            control.getAttribute('aria-label') ?? control.textContent,
            control.getBoundingClientRect().width,
          ]),
        ),
      );

      t.diagnostic(`control widths: ${JSON.stringify(widths)}`);
      const narrow = Object.entries(widths).filter(([, width]) => width < 48);
      assert.deepEqual(narrow, [], 'every control is at least the 48px target wide');
    });
  });
}

test('ends the selection bar one padding after Done on a laptop, with the page beyond it', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await selectWithElevenCopies(page);

    await nextFrames(page);

    const bar = await box(selectionBar(page));
    const done = await box(selectionBar(page).getByRole('button', { name: 'Done', exact: true }));
    const afterDone = bar.x + bar.width - (done.x + done.width);
    t.diagnostic(`bar ${bar.x}–${bar.x + bar.width}px; Done ends at ${done.x + done.width}px`);
    assert.equal(afterDone, 8, 'the tint ends 8px after Done');
  });
});

test('widens Page 1 over the room of a second page button on a laptop, so no hole opens before Sort', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await selectWithElevenCopies(page);
    await nextFrames(page);
    const page1 = await box(selectPageButton(page, 1));
    const sortOnPage1 = await box(sortSelected(page));

    await turnToPages2And3(page);

    await nextFrames(page);
    const page2 = await box(selectPageButton(page, 2));
    const page3 = await box(selectPageButton(page, 3));
    const spans = {
      page1: {
        left: page1.x,
        right: page1.x + page1.width,
        toSort: sortOnPage1.x - (page1.x + page1.width),
      },
      pages2And3: {
        left: page2.x,
        right: page3.x + page3.width,
        toSort: (await box(sortSelected(page))).x - (page3.x + page3.width),
      },
    };
    t.diagnostic(`page buttons span ${JSON.stringify(spans)}`);
    assert.deepEqual(
      spans,
      { page1: spans.pages2And3, pages2And3: { ...spans.pages2And3, toSort: 8 } },
      'Page 1 alone spans what Page 2 and Page 3 span together, one gap before Sort',
    );
  });
});
