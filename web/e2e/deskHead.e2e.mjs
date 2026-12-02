import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { placeElevenRares, serveLostMillennium } from './lostMillennium.mjs';
import { selectionBar } from './selectionBar.mjs';

const phone = { width: 390, height: 844 };
const laptop = { width: 1440, height: 900 };
const tokens = JSON.parse(await readFile(new URL('../../design/tokens.json', import.meta.url)));

/** A binder name of 40 characters, longer than the head has room for on a phone or a laptop. */
const longName = 'Lost Millennium master set, every rarity';

test('starts the spread of Binder 1 at most 150px from the top of a 390×844 phone', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await openBinder1(page);

    const spread = await page.getByTestId('spread').boundingBox();

    t.diagnostic(`spread top edge: ${spread.y}px (284px before the compact head)`);
    assert.ok(spread.y <= 150, `the spread starts at ${spread.y}px, at most 150px`);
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

test('moves the spread position between the turn controls while selecting on a phone', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await openWithElevenCopies(page);

    await page.getByRole('button', { name: 'Select', exact: true }).click();

    await nextFrames(page);
    const previous = await page.getByRole('button', { name: 'Previous spread' }).boundingBox();
    const next = await page.getByRole('button', { name: 'Next spread' }).boundingBox();
    const position = await page.locator('.binder__position').boundingBox();
    t.diagnostic(
      `Previous spread ${previous.x}–${previous.x + previous.width}px, position ${position.x}–` +
        `${position.x + position.width}px at ${position.y}px, Next spread from ${next.x}px`,
    );
    assert.ok(
      position.x >= previous.x + previous.width &&
        position.x + position.width <= next.x &&
        position.y >= previous.y &&
        position.y + position.height <= previous.y + previous.height,
      'the position sits between Previous spread and Next spread, in their row',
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

      const clashes = await page.evaluate(() => {
        const head = document.querySelector('.desk .app-head').getBoundingClientRect();
        const controls = [
          ...document.querySelectorAll('.desk__tools button, .binder__turns button'),
        ];
        const boxes = controls.map((control) => ({
          name: control.getAttribute('aria-label') ?? control.textContent,
          box: control.getBoundingClientRect(),
        }));
        const outside = boxes
          .filter(({ box }) => box.left < head.left || box.right > head.right)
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
        return [...outside, ...overlapping];
      });

      t.diagnostic(`clashes: ${JSON.stringify(clashes)}`);
      assert.deepEqual(clashes, [], 'every control sits inside the head, clear of the others');
    });
  });

  test(`keeps the Grandpa Shop brand clear of the selection bar on ${at}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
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

test('fills Add cards with the primary colour and draws Binder settings as a round icon', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await openBinder1(page);

    const add = await page
      .getByRole('button', { name: 'Add cards', exact: true })
      .evaluate((button) => getComputedStyle(button).backgroundColor);
    const settings = await page
      .getByRole('button', { name: 'Binder settings', exact: true })
      .evaluate((button) => ({
        width: button.getBoundingClientRect().width,
        height: button.getBoundingClientRect().height,
        text: button.textContent,
      }));

    t.diagnostic(`Add cards ${add}; Binder settings ${JSON.stringify(settings)}`);
    assert.deepEqual(
      { add, settings },
      {
        add: rgb(tokens.color.light.primary),
        settings: { width: settings.height, height: settings.height, text: '' },
      },
    );
  });
});

/** Opens Binder 1 from the shelf the app starts on and waits for its first page. */
async function openBinder1(page) {
  await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
  await page.getByTestId('spread').waitFor();
  await nextFrames(page);
}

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

/** The top edge of each named button, by name. */
async function buttonTops(page, names) {
  const tops = {};
  for (const name of names) {
    tops[name] = (await page.getByRole('button', { name, exact: true }).boundingBox()).y;
  }
  return tops;
}

/** `#224B87` as a browser reports a computed colour: `rgb(34, 75, 135)`. */
function rgb(hex) {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `rgb(${red}, ${green}, ${blue})`;
}

/** Let a resize or a swapped head reach the layout before measuring it. */
const nextFrames = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
