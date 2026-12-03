import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import {
  placeElevenRares,
  pocketNames,
  serveLostMillennium,
  turnToPages2And3,
} from './lostMillennium.mjs';
import { selectPageButton, selectionBar } from './selectionBar.mjs';
import { nextFrames, resizeOpenBinder, turnUntil } from './desk.mjs';

const laptop = { width: 1440, height: 900 };

/** Verdana where it is installed and DejaVu Sans on Linux: wider than the macOS system font, as CI's fonts are. */
const wideFont = "'Verdana', 'DejaVu Sans', sans-serif";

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

const selectedCount = (page) => selectionBar(page).getByRole('status').textContent();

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
    assert.equal(body, '9 copies leave the binder.');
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

for (const pages of [40, 200]) {
  for (const viewport of viewports) {
    const at = `${viewport.width}×${viewport.height}`;

    test(`keeps the resting desk head of a ${pages}-page binder as tall as a bar with no page buttons makes it at ${at}`, async (t) => {
      await withBuiltApp(viewport, serveLostMillennium, async (page) => {
        await openBinderOf(page, pages);
        const resting = await headHeight(page);

        await restoreBarWithoutPageButtons(page);

        const baseline = await headHeight(page);
        t.diagnostic(
          `${pages} pages: desk head ${resting}px at rest, ${baseline}px with a bar with no page buttons`,
        );
        assert.ok(
          Math.abs(resting - baseline) <= 0.5,
          `the page buttons add no row to the head: ${resting}px against ${baseline}px`,
        );
      });
    });
  }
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

test('keeps Clear selected the same distance from the count while turning a 200-page binder from page 1 to pages 100–101', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await resizeOpenBinder(page, 200);
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    const lefts = {};

    lefts.page1 = await clearFromCount(page);
    await turnUntil(page, 3);
    lefts.pages2And3 = await clearFromCount(page);
    await turnUntil(page, 11);
    lefts.pages10And11 = await clearFromCount(page);
    await turnUntil(page, 101);
    lefts.pages100And101 = await clearFromCount(page);

    t.diagnostic(
      `Clear selected from the count: page 1 ${lefts.page1}px, pages 2–3 ${lefts.pages2And3}px, ` +
        `pages 10–11 ${lefts.pages10And11}px, pages 100–101 ${lefts.pages100And101}px`,
    );
    assert.deepEqual(
      lefts,
      {
        page1: lefts.page1,
        pages2And3: lefts.page1,
        pages10And11: lefts.page1,
        pages100And101: lefts.page1,
      },
      'the page buttons keep one width on every spread',
    );
  });
});

/** How far Clear selected starts from the count's left edge; the spread-turn label beside the bar can move both. */
async function clearFromCount(page) {
  await nextFrames(page);
  const count = await selectionBar(page).getByRole('status').boundingBox();
  const clear = await selectionBar(page)
    .getByRole('button', { name: 'Clear selected', exact: true })
    .boundingBox();
  return clear.x - count.x;
}

for (const pages of [40, 200]) {
  test(`lays the selection bar of a ${pages}-page binder out no wider than the desk tools at 1920×1080`, async (t) => {
    await withBuiltApp({ width: 1920, height: 1080 }, serveLostMillennium, async (page) => {
      await openBinderOf(page, pages);

      const tools = await controlsWidth(page, '.desk__tools');
      const bar = await controlsWidth(page, '.selection-bar');

      t.diagnostic(`${pages} pages: controls span ${tools}px in the tools and ${bar}px in the bar`);
      assert.ok(bar <= tools, `the bar's ${bar}px fit in the tools' ${tools}px`);
    });
  });
}

for (const [fontName, font] of [
  ['the system font', null],
  ['a wide font', wideFont],
]) {
  test(`puts the count, All, Page 1, Sort, and Clear selected one gap apart on a 390px phone in ${fontName}`, async (t) => {
    await withBuiltApp({ width: 390, height: 844 }, serveLostMillennium, async (page) => {
      if (font) await page.addStyleTag({ content: `:root { --font-body: ${font} !important; }` });
      await placeElevenRares(page);
      await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();

      await page.getByRole('button', { name: 'Select', exact: true }).click();

      await nextFrames(page);
      const count = await selectionBar(page).getByRole('status').boundingBox();
      const all = await selectionBar(page)
        .getByRole('button', { name: 'Select all copies', exact: true })
        .boundingBox();
      const page1 = await selectPageButton(page, 1).boundingBox();
      const sort = await selectionBar(page)
        .getByRole('button', { name: 'Sort selected copies', exact: true })
        .boundingBox();
      const clear = await selectionBar(page)
        .getByRole('button', { name: 'Clear selected', exact: true })
        .boundingBox();
      const gaps = {
        countToAll: all.x - (count.x + count.width),
        allToPage1: page1.x - (all.x + all.width),
        page1ToSort: sort.x - (page1.x + page1.width),
        sortToClear: clear.x - (sort.x + sort.width),
      };
      const room = await selectionBar(page).evaluate((bar) => {
        const end =
          bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight);
        return end - bar.querySelector('.selection-bar__clear').getBoundingClientRect().right;
      });
      t.diagnostic(`room after Clear selected on the first row: ${room}px`);
      t.diagnostic(
        `gaps: count to All ${gaps.countToAll}px, All to Page 1 ${gaps.allToPage1}px, ` +
          `Page 1 to Sort ${gaps.page1ToSort}px, Sort to Clear ${gaps.sortToClear}px`,
      );
      assert.deepEqual(
        gaps,
        {
          countToAll: gaps.countToAll,
          allToPage1: gaps.countToAll,
          page1ToSort: gaps.countToAll,
          sortToClear: gaps.countToAll,
        },
        'All follows the count, Page 1 follows All, and Clear follows Sort by one gap, and no hidden room sits between Page 1 and Sort',
      );
    });
  });
}

for (const [name, setUp, from, key, expected] of [
  ['the next spread', async () => {}, 'Select page 1', 'ArrowRight', 'Select page 2'],
  ['the previous spread', turnToPages2And3, 'Select page 2', 'ArrowLeft', 'Select page 1'],
  ['a spread of empty pages', clearPage2AndTurnBack, 'Select page 1', 'ArrowRight', 'Done'],
]) {
  test(`keeps focus in the selection bar when ${key} turns from ${from} to ${name}`, async (t) => {
    await withBuiltApp(laptop, serveLostMillennium, async (page) => {
      await placeElevenRares(page);
      await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
      await page.getByRole('button', { name: 'Select', exact: true }).click();
      await setUp(page);
      await selectionBar(page).getByRole('button', { name: from, exact: true }).focus();

      await page.keyboard.press(key);

      await page
        .getByRole('region', { name: key === 'ArrowRight' ? 'Page 3' : 'Page 1', exact: true })
        .waitFor();
      const focused = await focusedName(page);
      t.diagnostic(`focus after ${key} from ${from}: ${focused}`);
      assert.equal(focused, expected);
    });
  });
}

test('returns focus to Select page 1 after a turn and a cancelled Delete', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    await turnToPages2And3(page);
    await selectPageButton(page, 2).click();
    await page.keyboard.press('ArrowLeft');
    await page.getByRole('region', { name: 'Page 1', exact: true }).waitFor();
    await page.keyboard.press('Delete');
    const confirmation = page.getByRole('dialog', { name: 'Clear page 2?' });
    await confirmation.waitFor();

    await confirmation.getByRole('button', { name: 'Cancel', exact: true }).click();

    await confirmation.waitFor({ state: 'detached' });
    const focused = await focusedName(page);
    t.diagnostic(`focus after the cancel: ${focused}`);
    assert.equal(focused, 'Select page 1');
  });
});

/** From pages 2–3, clears page 2 with Select page 2 and turns back to page 1. */
async function clearPage2AndTurnBack(page) {
  await turnToPages2And3(page);
  await selectPageButton(page, 2).click();
  await clearSelected(page, 'Clear page 2?', 'Clear 2 copies');
  await page.getByRole('button', { name: 'Previous spread', exact: true }).click();
  await page.getByRole('region', { name: 'Page 1', exact: true }).waitFor();
}

/** Opens Binder 1, first giving it `pages` pages in Binder settings when that is not the 40 it starts with. */
async function openBinderOf(page, pages) {
  await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
  if (pages !== 40) await resizeOpenBinder(page, pages);
}

const focusedName = (page) =>
  page.evaluate(
    () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent,
  );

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
 * Lays the selection bar out with no page buttons, in the fonts this browser has: a Clear selected that shows its full
 * name, and the tools' gap and button padding. Throws when a part it changes is missing, so a renamed class cannot
 * leave the bar as it is and pass.
 */
async function restoreBarWithoutPageButtons(page) {
  await page.evaluate(() => {
    const find = (root, selector) => {
      const found = root.querySelector(selector);
      if (!found) throw new Error(`No ${selector} to restore`);
      return found;
    };
    const bar = find(document, '.selection-bar');
    const tools = find(document, '.desk__tools');
    const pageButtons = bar.querySelectorAll('.selection-bar__page');
    if (pageButtons.length !== 2)
      throw new Error(`Expected 2 page buttons, found ${pageButtons.length}`);
    pageButtons.forEach((button) => button.remove());
    find(bar, '[aria-label="Clear selected"]').textContent = 'Clear selected';
    const toolsButton = getComputedStyle(find(tools, '.control--tonal'));
    bar.style.gap = getComputedStyle(tools).gap;
    bar.querySelectorAll('.control').forEach((control) => {
      control.style.paddingInline = toolsButton.paddingInline;
    });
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
