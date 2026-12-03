import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { placeElevenRares, serveLostMillennium } from './lostMillennium.mjs';
import { selectionBar } from './selectionBar.mjs';
import { nextFrames, openBinder1, resizeOpenBinder, turnUntil } from './desk.mjs';

const phone = { width: 390, height: 844 };
const laptop = { width: 1440, height: 900 };

/** A binder name of 40 characters, longer than the head has room for on a phone or a laptop. */
const longName = 'Lost Millennium master set, every rarity';

test('starts the spread of Binder 1 at most 190px from the top of a 390×844 phone', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await openBinder1(page);

    const spread = await page.getByTestId('spread').boundingBox();

    t.diagnostic(
      `spread top edge: ${spread.y}px (284px before the compact head, 146px before the brand's band)`,
    );
    assert.ok(spread.y <= 190, `the spread starts at ${spread.y}px, at most 190px`);
  });
});

test('shows the spread position under the binder name, in the first row of the phone head', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await openBinder1(page);

    const name = await page.getByRole('heading', { level: 2, name: 'Binder 1' }).boundingBox();
    const position = await page.locator('.binder__position').boundingBox();
    const back = await page
      .getByRole('button', { name: 'Back to shelf', exact: true })
      .boundingBox();

    t.diagnostic(
      `name ${name.y}–${name.y + name.height}px, position ${position.y}–${position.y + position.height}px, ` +
        `Back to shelf ${back.y}–${back.y + back.height}px`,
    );
    assert.ok(
      position.y >= name.y + name.height - 1 &&
        position.y + position.height <= back.y + back.height,
      'the position sits under the name, within the row of Back to shelf',
    );
  });
});

test('puts Add cards, Select, and both turn controls in one second row of the phone head', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await openBinder1(page);

    const tops = await buttonTops(page, [
      'Back to shelf',
      'Add cards',
      'Select',
      'Previous spread',
      'Next spread',
    ]);

    t.diagnostic(`button tops: ${JSON.stringify(tops)}`);
    const second = tops['Add cards'];
    assert.ok(second > tops['Back to shelf'], 'the second row is under Back to shelf');
    assert.deepEqual(
      tops,
      {
        'Back to shelf': tops['Back to shelf'],
        'Add cards': second,
        Select: second,
        'Previous spread': second,
        'Next spread': second,
      },
      'Add cards, Select, and the turn controls share one row',
    );
  });
});

for (const [at, viewport] of [
  ['a phone', phone],
  ['a laptop', laptop],
]) {
  test(`writes the binder name larger than anything else in the desk head on ${at}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await openBinder1(page);

      const sizes = await page.evaluate(() => {
        const head = document.querySelector('.desk .app-head');
        const name = head.querySelector('h2');
        const others = [...head.querySelectorAll('*')].filter(
          (element) => !name.contains(element) && element.textContent.trim() !== '',
        );
        return {
          name: parseFloat(getComputedStyle(name).fontSize),
          largestOther: Math.max(
            ...others.map((element) => parseFloat(getComputedStyle(element).fontSize)),
          ),
        };
      });

      t.diagnostic(`binder name ${sizes.name}px; largest other text ${sizes.largestOther}px`);
      assert.ok(sizes.name > sizes.largestOther, 'the binder name is the largest text');
    });
  });

  test(`cuts a 40-character binder name short before Binder settings on ${at}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await createBinder(page, longName);

      const name = page.getByRole('heading', { level: 2, name: longName });
      const box = await name.boundingBox();
      const settings = await page
        .getByRole('button', { name: 'Binder settings', exact: true })
        .boundingBox();
      const cut = await name.evaluate((heading) => heading.scrollWidth > heading.clientWidth);

      t.diagnostic(
        `name ${box.x}–${box.x + box.width}px, ${box.height}px tall, cut ${cut}; Binder settings from ${settings.x}px`,
      );
      assert.ok(box.x + box.width <= settings.x, 'the name ends before Binder settings');
      assert.ok(cut, 'the name is cut short rather than wrapped');
    });
  });

  test(`keeps every head control whole and apart beside a 40-character binder name on ${at}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await createBinder(page, longName);

      const clashes = await headClashes(page);

      t.diagnostic(`clashes: ${JSON.stringify(clashes)}`);
      assert.deepEqual(clashes, [], 'every control sits inside the head, clear of the others');
    });
  });
}

test(`keeps the Grandpa Shop brand clear of the selection bar on a laptop`, async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await openWithElevenCopies(page);

    await page.getByRole('button', { name: 'Select', exact: true }).click();

    await nextFrames(page);
    const brand = await page
      .getByRole('button', { name: 'Grandpa Shop', exact: true })
      .boundingBox();
    const bar = await selectionBar(page).boundingBox();
    t.diagnostic(`brand ${JSON.stringify(brand)}; bar ${JSON.stringify(bar)}`);
    assert.ok(
      brand.x + brand.width <= bar.x ||
        bar.x + bar.width <= brand.x ||
        brand.y + brand.height <= bar.y ||
        bar.y + bar.height <= brand.y,
      'the brand and the bar do not overlap',
    );
  });
});

for (const [at, viewport] of [
  ['a laptop', laptop],
  ['a 390×844 phone', phone],
]) {
  test(`goes home from the Grandpa Shop brand while selecting on ${at}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await openWithElevenCopies(page);
      await page.getByRole('button', { name: 'Select', exact: true }).click();
      await selectionBar(page).waitFor();

      await page.getByRole('button', { name: 'Grandpa Shop', exact: true }).click();

      const shelf = await page.getByRole('list', { name: 'Binder shelf' }).count();
      t.diagnostic(`binder shelves shown: ${shelf}`);
      assert.equal(shelf, 1, 'the shelf shows');
    });
  });
}

test('keeps the Grandpa Shop brand while selecting on a phone, above the bar', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await openWithElevenCopies(page);

    await page.getByRole('button', { name: 'Select', exact: true }).click();

    await selectionBar(page).waitFor();
    const brand = page.getByRole('button', { name: 'Grandpa Shop', exact: true });
    const shown = { count: await brand.count(), visible: await brand.isVisible() };
    t.diagnostic(`Grandpa Shop buttons: ${JSON.stringify(shown)}`);
    assert.deepEqual(shown, { count: 1, visible: true }, 'the brand stays while selecting');
  });
});

test('still reads out the spread position after a turn while selecting on a phone', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await openWithElevenCopies(page);
    await page.getByRole('button', { name: 'Select', exact: true }).click();

    await page.getByRole('button', { name: 'Next spread', exact: true }).click();

    await page.getByRole('region', { name: 'Page 3', exact: true }).waitFor();
    const head = await page.locator('.desk .app-head').ariaSnapshot();
    const live = await page
      .getByText('Pages 2–3', { exact: true })
      .evaluate((label) => label.closest('[aria-live]')?.getAttribute('aria-live'));
    t.diagnostic(`head as read:\n${head}\nposition's live region: ${live}`);
    assert.match(head, /Pages 2–3/, 'the head still reads "Pages 2–3"');
    assert.equal(live, 'polite', 'the position is still announced politely');
  });
});

const narrowWidths = [320, 360, 390, 430];
const spreads = [
  ['page 1', 1],
  ['pages 2–3', 3],
  ['pages 100–101', 101],
];

/** Verdana where it is installed and DejaVu Sans on Linux: wider than the macOS system font, as CI's fonts are. */
const wideFont = "'Verdana', 'DejaVu Sans', sans-serif";

const sweep = [
  ...narrowWidths.flatMap((width) => spreads.map((spread) => ({ width, spread }))),
  ...[320, 360, 375].flatMap((width) =>
    spreads.slice(1).map((spread) => ({ width, spread, font: wideFont })),
  ),
];

for (const {
  width,
  spread: [name, last],
  font,
} of sweep) {
  const inFont = font ? ' in a wide font' : '';
  // Below 390px the selecting head takes a third row, so the bar's controls never wrap under the turn controls.
  const extraRow = width < 390 ? 56 : 0;
  const height = extraRow ? 'one row taller than at rest' : 'at its resting height';
  test(`keeps the selecting head inside a ${width}px phone${inFont}, ${height}, on ${name} of a 200-page binder`, async (t) => {
    await withBuiltApp({ width, height: 844 }, serveLostMillennium, async (page) => {
      if (font) await page.addStyleTag({ content: `:root { --font-body: ${font} !important; }` });
      await openWithElevenCopies(page);
      await resizeOpenBinder(page, 200);
      await turnUntil(page, last);
      const resting = await headHeight(page);

      await page.getByRole('button', { name: 'Select', exact: true }).click();

      await selectionBar(page).waitFor();
      const selecting = await headHeight(page);
      const clashes = await headClashes(page);
      t.diagnostic(
        `head ${resting}px at rest, ${selecting}px selecting; clashes: ${JSON.stringify(clashes)}`,
      );
      assert.deepEqual(
        { clashes, selecting },
        { clashes: [], selecting: resting + extraRow },
        `every visible control sits whole in the head and the viewport, clear of the others, with no sideways scroll, and the head is ${height}`,
      );
    });
  });
}

for (const [fontName, font] of [
  ['the system font', null],
  ['a wide font', wideFont],
]) {
  test(`keeps "Pages 100–101" on one line beside Undo on a 320px phone in ${fontName}`, async (t) => {
    await withBuiltApp({ width: 320, height: 844 }, serveLostMillennium, async (page) => {
      if (font) await page.addStyleTag({ content: `:root { --font-body: ${font} !important; }` });
      await openWithElevenCopies(page);
      await resizeOpenBinder(page, 200);
      await turnUntil(page, 101);

      await nextFrames(page);
      const lines = await page.locator('.binder__position').evaluate((position) => {
        const range = document.createRange();
        range.selectNodeContents(position);
        return new Set([...range.getClientRects()].map((line) => Math.round(line.top))).size;
      });
      t.diagnostic(`"Pages 100–101" takes ${lines} line(s)`);
      assert.equal(lines, 1, 'the spread position takes one line');
    });
  });
}

for (const [state, select] of [
  ['at rest', false],
  ['while selecting', true],
]) {
  test(`shows Undo inside the head on a 390px phone ${state}`, async (t) => {
    await withBuiltApp(phone, serveLostMillennium, async (page) => {
      await openWithElevenCopies(page);
      if (select) {
        await page.getByRole('button', { name: 'Select', exact: true }).click();
        await selectionBar(page).waitFor();
      }

      await nextFrames(page);
      const undo = page.getByRole('button', { name: 'Undo', exact: true });
      const visible = await undo.isVisible();
      const box = await undo.boundingBox();
      const head = await page.locator('.desk .app-head').boundingBox();
      t.diagnostic(`Undo ${JSON.stringify(box)}; head ${JSON.stringify(head)}`);
      assert.ok(visible, 'Undo is visible');
      assert.ok(
        box.x >= head.x &&
          box.x + box.width <= head.x + head.width &&
          box.y >= head.y &&
          box.y + box.height <= head.y + head.height,
        'Undo sits inside the head',
      );
    });
  });
}

for (const width of [320, 768, 1024]) {
  test(`keeps every resting head control whole and apart at ${width}px`, async (t) => {
    await withBuiltApp({ width, height: 900 }, serveLostMillennium, async (page) => {
      await openBinder1(page);

      const clashes = await headClashes(page);

      t.diagnostic(`clashes: ${JSON.stringify(clashes)}`);
      assert.deepEqual(
        clashes,
        [],
        'every visible control sits whole in the head, clear of the others',
      );
    });
  });
}

for (const [at, viewport] of [
  ['768px', { width: 768, height: 900 }],
  ['1440px', laptop],
]) {
  test(`keeps Add cards and Select side by side at ${at}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await openBinder1(page);

      const add = await page.getByRole('button', { name: 'Add cards', exact: true }).boundingBox();
      const select = await page.getByRole('button', { name: 'Select', exact: true }).boundingBox();
      const gap = select.x - (add.x + add.width);

      t.diagnostic(`Add cards ends at ${add.x + add.width}px, Select starts at ${select.x}px`);
      assert.ok(gap >= 0 && gap <= 16, `Select follows Add cards ${gap}px after it`);
      assert.equal(select.y, add.y, 'Select sits in the row of Add cards');
    });
  });
}

test('fills Add cards with the primary colour', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await openBinder1(page);

    const add = await page
      .getByRole('button', { name: 'Add cards', exact: true })
      .evaluate((button) => getComputedStyle(button).backgroundColor);

    t.diagnostic(`Add cards ${add}`);
    assert.equal(add, 'rgb(34, 75, 135)', 'Add cards is filled with primary');
  });
});

test('draws Binder settings as a round icon with no label', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await openBinder1(page);

    const settings = await page
      .getByRole('button', { name: 'Binder settings', exact: true })
      .evaluate((button) => ({
        width: button.getBoundingClientRect().width,
        height: button.getBoundingClientRect().height,
        radius: parseFloat(getComputedStyle(button).borderTopLeftRadius),
        text: button.textContent,
      }));

    t.diagnostic(`Binder settings ${JSON.stringify(settings)}`);
    assert.equal(settings.width, settings.height, 'Binder settings is as wide as it is tall');
    assert.ok(settings.radius >= settings.height / 2, `its corners round it into a circle`);
    assert.equal(settings.text, '', 'it shows no label');
  });
});

test('shows the whole Grandpa Shop brand on a phone, still named Grandpa Shop', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await openBinder1(page);

    const brand = page.getByRole('button', { name: 'Grandpa Shop', exact: true });
    const name = await brand.getByText('Grandpa Shop', { exact: true }).boundingBox();
    const named = await brand.count();

    t.diagnostic(`buttons named Grandpa Shop: ${named}; its name's box ${JSON.stringify(name)}`);
    assert.equal(named, 1, 'the brand is still the button named Grandpa Shop');
    assert.ok(
      name.width > 50 && name.height > 10,
      'its name shows on screen at its own size, not clipped to a pixel',
    );
  });
});

/** Fills Binder 1 with The Lost Millennium's 11 rares and closes the catalogue. */
async function openWithElevenCopies(page) {
  await placeElevenRares(page);
  await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
}

/** Creates and opens a binder named `name` from the shelf. */
async function createBinder(page, name) {
  await page.getByRole('button', { name: 'New binder', exact: true }).click();
  await page.getByRole('textbox', { name: 'Binder name' }).fill(name);
  await page.getByRole('button', { name: 'Create binder', exact: true }).click();
  await page.getByTestId('spread').waitFor();
  await nextFrames(page);
}

/**
 * What is wrong with the visible controls of the desk head: a control outside the head or the viewport, two controls
 * that overlap, or a page that scrolls sideways. Empty when nothing is.
 */
function headClashes(page) {
  return page.evaluate(() => {
    const head = document.querySelector('.desk .app-head').getBoundingClientRect();
    const viewport = document.documentElement.clientWidth;
    const boxes = [...document.querySelectorAll('.desk .app-head button')]
      .filter((control) => control.checkVisibility({ visibilityProperty: true }))
      .map((control) => ({
        name: control.getAttribute('aria-label') ?? control.textContent,
        box: control.getBoundingClientRect(),
      }));
    const outside = boxes
      .filter(
        ({ box }) =>
          box.left < Math.max(head.left, 0) ||
          box.right > Math.min(head.right, viewport) ||
          box.top < head.top ||
          box.bottom > head.bottom,
      )
      .map(({ name }) => `${name} leaves the head`);
    const overlapping = boxes.flatMap((a, index) =>
      boxes
        .slice(index + 1)
        .filter(
          (b) =>
            a.box.left < b.box.right &&
            b.box.left < a.box.right &&
            a.box.top < b.box.bottom &&
            b.box.top < a.box.bottom,
        )
        .map((b) => `${a.name} overlaps ${b.name}`),
    );
    const scroll =
      document.documentElement.scrollWidth > viewport ? ['the page scrolls sideways'] : [];
    return [...outside, ...overlapping, ...scroll];
  });
}

/** The desk head's height once the layout has settled. */
async function headHeight(page) {
  await nextFrames(page);
  return (await page.locator('.desk .app-head').boundingBox()).height;
}

/** The top edge of each named button, by name. */
async function buttonTops(page, names) {
  const tops = {};
  for (const name of names) {
    tops[name] = (await page.getByRole('button', { name, exact: true }).boundingBox()).y;
  }
  return tops;
}
