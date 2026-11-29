import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import {
  placeElevenRares,
  pocketNames,
  serveLostMillennium,
  turnToPages2And3,
} from './lostMillennium.mjs';

const laptop = { width: 1440, height: 900 };

const viewports = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
];

const page1Empty = [
  'Page 1, slot 1, empty',
  'Page 1, slot 2, empty',
  'Page 1, slot 3, empty',
  'Page 1, slot 4, empty',
  'Page 1, slot 5, empty',
  'Page 1, slot 6, empty',
  'Page 1, slot 7, empty',
  'Page 1, slot 8, empty',
  'Page 1, slot 9, empty',
];

const page2Kept = ['Page 2, slot 1: Card TLM-EN059', 'Page 2, slot 2: Card TLM-EN060'];

const selectionBar = (page) => page.getByRole('group', { name: 'Selecting copies' });

const selectedCount = (page) => selectionBar(page).getByRole('status').textContent();

const selectPageButton = (page, number) =>
  selectionBar(page).getByRole('button', { name: `Select page ${number}`, exact: true });

const filledPockets = (page) =>
  page.getByRole('button', { name: /^Page \d+, slot \d+: Card TLM-EN\d+$/ }).count();

const announced = async (page) =>
  (await page.locator('.binder__announcement').textContent()).trim();

/** Presses Clear selected and confirms the clear titled `title`, returning the confirmation's body. */
async function clearSelected(page, title, confirm) {
  await selectionBar(page).getByRole('button', { name: 'Clear selected', exact: true }).click();
  const confirmation = page.getByRole('dialog', { name: title });
  await confirmation.waitFor();
  const body = await confirmation.locator('p').first().textContent();
  await confirmation.getByRole('button', { name: confirm, exact: true }).click();
  await confirmation.waitFor({ state: 'detached' });
  return body;
}

/** Page 1's pockets on the first spread, and page 2's first two after turning to pages 2–3, with their copies. */
async function pages1And2(page) {
  const page1 = await pocketNames(page, 1);
  const onPage1 = await filledPockets(page);
  await turnToPages2And3(page);
  const page2 = (await pocketNames(page, 2)).slice(0, 2);
  const onPage2 = await filledPockets(page);
  return { page1, page2, copies: onPage1 + onPage2 };
}

test('clears the 9 copies on page 1 and keeps the 2 on page 2', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await page.getByRole('button', { name: 'Select', exact: true }).click();

    await selectPageButton(page, 1).click();
    const count = await selectedCount(page);
    const body = await clearSelected(page, 'Clear page 1?', 'Clear 9 copies');
    const announcement = await announced(page);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    const shown = await pages1And2(page);
    await page.reload();
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    const reloaded = await pages1And2(page);

    t.diagnostic(`bar: ${count}; confirmation: ${body}; announced: ${announcement}`);
    t.diagnostic(`copies after the clear: ${shown.copies}, after a reload: ${reloaded.copies}`);
    assert.equal(count, '9 selected');
    assert.equal(body, "9 copies leave the binder. This can't be undone.");
    assert.equal(announcement, 'Cleared 9 copies from page 1.');
    assert.deepEqual(shown.page1, page1Empty, 'page 1 is all empty');
    assert.deepEqual(shown.page2, page2Kept, 'page 2 keeps TLM-EN059 and TLM-EN060');
    assert.equal(shown.copies, 2);
    assert.deepEqual(reloaded, shown, 'the cleared page is saved');
  });
});

test('disables Select page 2 once page 2 is cleared', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    await turnToPages2And3(page);
    const before = await selectPageButton(page, 2).isDisabled();

    await selectPageButton(page, 2).click();
    const body = await clearSelected(page, 'Clear page 2?', 'Clear 2 copies');

    const after = await selectPageButton(page, 2).isDisabled();
    const page3 = await selectPageButton(page, 3).isDisabled();
    t.diagnostic(
      `Select page 2 disabled before ${before}, after ${after}; Select page 3 disabled ${page3}; ${body}`,
    );
    assert.deepEqual({ before, after, page3 }, { before: false, after: true, page3: true });
  });
});

for (const viewport of viewports) {
  const at = `${viewport.width}×${viewport.height}`;

  test(`keeps the resting desk head as tall as main's selection bar makes it at ${at}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
      const resting = await headHeight(page);

      await restoreMainBar(page);

      const main = await headHeight(page);
      t.diagnostic(
        `desk head ${resting}px at rest, ${main}px with main's selection bar, in this browser's fonts`,
      );
      assert.ok(
        Math.abs(resting - main) <= 0.5,
        `the page buttons add no row to the head: ${resting}px against ${main}px`,
      );
    });
  });
}

test('keeps the spread and the head one size while selecting pages on both spreads', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      const at = `${viewport.width}×${viewport.height}`;
      const spread0 = await measureSelecting(page, 1);
      await turnToPages2And3(page);
      const spread1 = await measureSelecting(page, 2);
      await page.getByRole('button', { name: 'Previous spread', exact: true }).click();
      await page.getByRole('region', { name: 'Page 1', exact: true }).waitFor();

      for (const [name, { resting, none, paged }] of [
        ['page 1', spread0],
        ['pages 2–3', spread1],
      ]) {
        t.diagnostic(
          `${at} on ${name}: spread ${size(resting.spread)} at rest, ${size(none.spread)} at 0 selected, ` +
            `${size(paged.spread)} with a page selected; head ${resting.head}, ${none.head}, ${paged.head}px`,
        );
        for (const [label, selecting] of [
          ['0 selected', none],
          ['a page selected', paged],
        ]) {
          assert.ok(
            Math.abs(selecting.spread.width - resting.spread.width) <= 1 &&
              Math.abs(selecting.spread.height - resting.spread.height) <= 1,
            `the spread keeps its size at ${at} on ${name} with ${label}`,
          );
          assert.ok(
            Math.abs(selecting.head - resting.head) <= 1,
            `the head keeps its height at ${at} on ${name} with ${label}`,
          );
        }
      }
      assert.ok(
        Math.abs(spread0.resting.head - spread1.resting.head) <= 1,
        `the head keeps its height at ${at} on both spreads`,
      );
    }
  });
});

test('keeps Clear selected in place while turning from page 1 to pages 10–11', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    const clear = selectionBar(page).getByRole('button', { name: 'Clear selected', exact: true });
    const lefts = {};

    await nextFrames(page);
    lefts.page1 = (await clear.boundingBox()).x;
    await turnToPages2And3(page);
    await nextFrames(page);
    lefts.pages2And3 = (await clear.boundingBox()).x;
    for (let turn = 0; turn < 4; turn++) {
      await page.getByRole('button', { name: 'Next spread', exact: true }).click();
    }
    await page.getByRole('region', { name: 'Page 11', exact: true }).waitFor();
    await nextFrames(page);
    lefts.pages10And11 = (await clear.boundingBox()).x;

    t.diagnostic(
      `Clear selected left edge: page 1 ${lefts.page1}px, pages 2–3 ${lefts.pages2And3}px, ` +
        `pages 10–11 ${lefts.pages10And11}px`,
    );
    assert.deepEqual(
      lefts,
      { page1: lefts.page1, pages2And3: lefts.page1, pages10And11: lefts.page1 },
      'the page buttons keep one width on every spread',
    );
  });
});

test('lays the selection bar out no wider than the desk tools it replaces at 1920×1080', async (t) => {
  await withBuiltApp({ width: 1920, height: 1080 }, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    const tools = await controlsWidth(page, '.desk__tools');

    await page.getByRole('button', { name: 'Select', exact: true }).click();

    const bar = await controlsWidth(page, '.selection-bar');
    t.diagnostic(`controls span ${tools}px in the tools and ${bar}px in the bar`);
    assert.ok(bar <= tools, `the bar's ${bar}px fit in the tools' ${tools}px`);
  });
});

/** How far the controls in `selector` reach, from the first one's left edge to the last one's right edge. */
async function controlsWidth(page, selector) {
  await nextFrames(page);
  return page.evaluate((selector) => {
    const controls = [...document.querySelector(selector).children];
    const first = controls[0].getBoundingClientRect();
    const last = controls[controls.length - 1].getBoundingClientRect();
    return last.right - first.left;
  }, selector);
}

/** The spread and head at rest, then selecting with none selected, then with every copy on `number` selected. */
async function measureSelecting(page, number) {
  const resting = await measure(page);
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  const none = await measure(page);
  await selectPageButton(page, number).click();
  const paged = await measure(page);
  await selectionBar(page).getByRole('button', { name: 'Done', exact: true }).click();
  return { resting, none, paged };
}

/**
 * Puts the selection bar back as main (617ac44) drew it, in the fonts this browser has: no page buttons, a Clear
 * selected that shows its full name, and the tools' gap. The head then lays out as main's did.
 */
async function restoreMainBar(page) {
  await page.evaluate(() => {
    const bar = document.querySelector('.selection-bar');
    bar.querySelectorAll('.selection-bar__page').forEach((button) => button.remove());
    bar.querySelector('[aria-label="Clear selected"]').textContent = 'Clear selected';
    bar.style.gap = getComputedStyle(document.querySelector('.desk__tools')).gap;
  });
}

const deskHead = (page) => page.locator('.desk .app-head');

async function headHeight(page) {
  await nextFrames(page);
  return (await deskHead(page).boundingBox()).height;
}

async function measure(page) {
  await nextFrames(page);
  return {
    spread: await page.getByTestId('spread').boundingBox(),
    head: (await deskHead(page).boundingBox()).height,
  };
}

const size = (box) => `${Math.round(box.width)}×${Math.round(box.height)}`;

/** Let a resize or a swapped head reach the layout before measuring it. */
const nextFrames = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
