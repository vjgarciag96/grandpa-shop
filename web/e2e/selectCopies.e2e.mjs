import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import {
  placeElevenRares,
  pocketNamed,
  pocketNames,
  serveLostMillennium,
  turnToPages2And3,
} from './lostMillennium.mjs';
import { selectionBar } from './selectionBar.mjs';

const laptop = { width: 1440, height: 900 };

/** Page 1 after clearing page 1 slots 1 and 3: TLM-EN051 and TLM-EN053–058 stay. */
const page1AfterClear = [
  'Page 1, slot 1, empty',
  'Page 1, slot 2: Card TLM-EN051',
  'Page 1, slot 3, empty',
  'Page 1, slot 4: Card TLM-EN053',
  'Page 1, slot 5: Card TLM-EN054',
  'Page 1, slot 6: Card TLM-EN055',
  'Page 1, slot 7: Card TLM-EN056',
  'Page 1, slot 8: Card TLM-EN057',
  'Page 1, slot 9: Card TLM-EN058',
];

/** The first two pockets of page 2 after clearing page 2 slot 2: TLM-EN059 stays. */
const page2AfterClear = ['Page 2, slot 1: Card TLM-EN059', 'Page 2, slot 2, empty'];

const page1Full = [
  'Page 1, slot 1: Card TLM-EN050',
  'Page 1, slot 2: Card TLM-EN051',
  'Page 1, slot 3: Card TLM-EN052',
  'Page 1, slot 4: Card TLM-EN053',
  'Page 1, slot 5: Card TLM-EN054',
  'Page 1, slot 6: Card TLM-EN055',
  'Page 1, slot 7: Card TLM-EN056',
  'Page 1, slot 8: Card TLM-EN057',
  'Page 1, slot 9: Card TLM-EN058',
];

const selectedCount = (page) => selectionBar(page).getByRole('status').textContent();

const filledPockets = (page) =>
  page.getByRole('button', { name: /^Page \d+, slot \d+: Card TLM-EN\d+$/ }).count();

/**
 * From pages 2–3, where each clear below ends, turns back and reads page 1, then turns to pages 2–3 and reads page 2's
 * first two pockets, with the copies on both pages; then reads the same again after a reload.
 */
async function binderAfterClear(page) {
  await page.getByRole('button', { name: 'Previous spread', exact: true }).click();
  const shown = await pocketsOfPages1And2(page);
  await page.reload();
  await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
  const reloaded = await pocketsOfPages1And2(page);
  return { shown, reloaded };
}

/** Reads page 1 on the first spread, then turns to pages 2–3 and reads page 2's first two pockets. */
async function pocketsOfPages1And2(page) {
  const page1 = await pocketNames(page, 1);
  const onPage1 = await filledPockets(page);
  await turnToPages2And3(page);
  const page2 = (await pocketNames(page, 2)).slice(0, 2);
  const onPage2 = await filledPockets(page);
  return { page1, page2, copies: onPage1 + onPage2 };
}

function expectThreeCleared(t, { shown, reloaded }) {
  t.diagnostic(`copies after the clear: ${shown.copies}, after a reload: ${reloaded.copies}`);
  t.diagnostic(`page 2 after the clear: ${shown.page2.join(' | ')}`);
  assert.deepEqual(shown.page1, page1AfterClear, 'page 1 slots 1 and 3 are empty');
  assert.deepEqual(shown.page2, page2AfterClear, 'page 2 slot 2 is empty and slot 1 kept');
  assert.equal(shown.copies, 8, 'the other 8 copies stay');
  assert.deepEqual(reloaded, shown, 'the cleared pockets are saved');
}

async function confirmClearOfThree(page) {
  const confirmation = page.getByRole('dialog', { name: 'Clear 3 copies?' });
  await confirmation.waitFor();
  assert.match(
    await confirmation.textContent(),
    /3 copies leave the binder\. This can't be undone\./,
  );
  await confirmation.getByRole('button', { name: 'Clear 3 copies', exact: true }).click();
  await confirmation.waitFor({ state: 'detached' });
}

const announced = async (page) =>
  (await page.locator('.binder__announcement').textContent()).trim();

for (const [name, modifier, skip] of [
  [
    'Ctrl',
    'Control',
    process.platform === 'darwin' && 'Ctrl+click opens the context menu on macOS',
  ],
  ['Cmd', 'Meta', false],
]) {
  test(`clears 3 copies chosen with ${name}+click over two spreads`, { skip }, async (t) => {
    await withBuiltApp(laptop, serveLostMillennium, async (page) => {
      await placeElevenRares(page);
      await pocketNamed(page, 1, 1, 'Card TLM-EN050').click({ modifiers: [modifier] });
      await pocketNamed(page, 1, 3, 'Card TLM-EN052').click();
      await turnToPages2And3(page);
      await pocketNamed(page, 2, 2, 'Card TLM-EN060').click();
      const count = await selectedCount(page);

      await page.keyboard.press('Delete');
      await confirmClearOfThree(page);

      const announcement = await announced(page);
      t.diagnostic(`bar before the clear: ${count}; announced: ${announcement}`);
      assert.equal(count, '3 selected');
      assert.equal(announcement, 'Cleared 3 copies.');
      expectThreeCleared(t, await binderAfterClear(page));
    });
  });
}

test('clears 3 copies chosen with the keyboard alone', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    const tabs = {};

    tabs.select = await tabTo(page, 'Select');
    await page.keyboard.press('Enter');
    tabs.slot1 = await tabTo(page, 'Page 1, slot 1: Card TLM-EN050');
    await page.keyboard.press('Space');
    tabs.slot3 = await tabTo(page, 'Page 1, slot 3: Card TLM-EN052');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.getByRole('region', { name: 'Page 3', exact: true }).waitFor();
    tabs.page2Slot2 = await tabTo(page, 'Page 2, slot 2: Card TLM-EN060');
    await page.keyboard.press('Space');
    const count = await selectedCount(page);
    await page.keyboard.press('Delete');
    await page.getByRole('dialog', { name: 'Clear 3 copies?' }).waitFor();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const confirmFocused = await focusedName(page);
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').waitFor({ state: 'detached' });

    t.diagnostic(
      `Tab presses: to Select ${tabs.select}, to page 1 slot 1 ${tabs.slot1}, ` +
        `to page 1 slot 3 ${tabs.slot3}, to page 2 slot 2 ${tabs.page2Slot2}`,
    );
    assert.deepEqual(
      tabs,
      { select: 1, slot1: 4, slot3: 2, page2Slot2: 15 },
      'Tab skips the hidden desk tools and the disabled Select page 3 while selecting, and stops on the Grandpa Shop name',
    );
    assert.equal(count, '3 selected');
    assert.equal(confirmFocused, 'Clear 3 copies', 'two Tabs reach the clear');
    expectThreeCleared(t, await binderAfterClear(page));
  });
});

test('clears 3 copies chosen by tapping on a phone, with no detail opening', async (t) => {
  await withBuiltApp(
    { width: 390, height: 844 },
    serveLostMillennium,
    async (page) => {
      await placeElevenRares(page);
      await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
      const dialogsAfterTaps = [];
      const tapAndCount = async (locator) => {
        await locator.tap();
        dialogsAfterTaps.push(await page.getByRole('dialog').count());
      };

      await tapAndCount(page.getByRole('button', { name: 'Select', exact: true }));
      await tapAndCount(pocketNamed(page, 1, 1, 'Card TLM-EN050'));
      await tapAndCount(pocketNamed(page, 1, 3, 'Card TLM-EN052'));
      await tapAndCount(page.getByRole('button', { name: 'Next spread', exact: true }));
      await page.getByRole('region', { name: 'Page 3', exact: true }).waitFor();
      await tapAndCount(pocketNamed(page, 2, 2, 'Card TLM-EN060'));
      const count = await selectedCount(page);
      await selectionBar(page).getByRole('button', { name: 'Clear selected', exact: true }).tap();
      await confirmClearOfThree(page);

      t.diagnostic(`dialogs open after each tap: ${dialogsAfterTaps.join(', ')}`);
      assert.deepEqual(dialogsAfterTaps, [0, 0, 0, 0, 0], 'no tap opens a detail');
      assert.equal(count, '3 selected');
      expectThreeCleared(t, await binderAfterClear(page));
    },
    { hasTouch: true },
  );
});

test('moves no copy when a pocket is dragged with the mouse while selecting', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    const from = await pocketNamed(page, 1, 1, 'Card TLM-EN050').boundingBox();
    const to = await pocketNamed(page, 1, 5, 'Card TLM-EN054').boundingBox();

    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
    await page.mouse.up();

    const names = await pocketNames(page, 1);
    t.diagnostic(`page 1 after the drag: ${await filledPockets(page)} copies`);
    assert.deepEqual(names, page1Full, 'every copy stays in its pocket');
  });
});

test('ends selecting on Escape with all 11 copies kept', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await pocketNamed(page, 1, 1, 'Card TLM-EN050').click({ modifiers: ['ControlOrMeta'] });
    await pocketNamed(page, 1, 2, 'Card TLM-EN051').click();

    await page.keyboard.press('Escape');

    await selectionBar(page).waitFor({ state: 'hidden' });
    const onPage1 = await filledPockets(page);
    await turnToPages2And3(page);
    const onPage2 = await filledPockets(page);
    t.diagnostic(`copies kept: page 1 ${onPage1}, page 2 ${onPage2}`);
    assert.deepEqual({ onPage1, onPage2 }, { onPage1: 9, onPage2: 2 });
  });
});

for (const [name, end] of [
  ['Done', (page) => selectionBar(page).getByRole('button', { name: 'Done', exact: true }).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`moves focus to Add cards on ${name} after clearing every copy`, async (t) => {
    await withBuiltApp(laptop, serveLostMillennium, async (page) => {
      await placeElevenRares(page);
      await selectAllEleven(page);
      await selectionBar(page).getByRole('button', { name: 'Clear selected', exact: true }).click();
      const confirmation = page.getByRole('dialog', { name: 'Clear 11 copies?' });
      await confirmation.getByRole('button', { name: 'Clear 11 copies', exact: true }).click();
      await confirmation.waitFor({ state: 'detached' });

      await end(page);

      await selectionBar(page).waitFor({ state: 'hidden' });
      const focused = await focusedName(page);
      const selectDisabled = await page
        .getByRole('button', { name: 'Select', exact: true })
        .isDisabled();
      t.diagnostic(`focus after ${name}: ${focused}; Select disabled: ${selectDisabled}`);
      assert.equal(focused, '+ Add cards', 'focus lands on an enabled tool');
    });
  });
}

/** Cmd- or Ctrl-clicks page 1 slot 1, then clicks the other 10 copies over pages 1 and 2. */
async function selectAllEleven(page) {
  await pocketNamed(page, 1, 1, 'Card TLM-EN050').click({ modifiers: ['ControlOrMeta'] });
  for (let slot = 2; slot <= 9; slot++) {
    await pocketNamed(page, 1, slot, `Card TLM-EN0${49 + slot}`).click();
  }
  await turnToPages2And3(page);
  await pocketNamed(page, 2, 1, 'Card TLM-EN059').click();
  await pocketNamed(page, 2, 2, 'Card TLM-EN060').click();
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`keeps the resting desk head as tall as tools without Select make it at ${viewport.width}×${viewport.height}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
      const resting = await headHeight(page);

      await restoreToolsWithoutSelect(page);

      const baseline = await headHeight(page);
      t.diagnostic(
        `desk head ${resting}px at rest, ${baseline}px with tools without Select, in this browser's fonts`,
      );
      assert.ok(
        Math.abs(resting - baseline) <= 0.5,
        `Select adds no row to the head: ${resting}px against ${baseline}px with tools without Select`,
      );
    });
  });
}

test('lays the resting desk head out in one row at 1920×1080', async (t) => {
  await withBuiltApp({ width: 1920, height: 1080 }, serveLostMillennium, async (page) => {
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    await nextFrames(page);

    const title = await page.locator('.desk .app-identity').boundingBox();
    const actions = await page.locator('.desk__actions').boundingBox();

    t.diagnostic(
      `title ${title.y}–${title.y + title.height}px, actions ${actions.y}–${actions.y + actions.height}px`,
    );
    assert.ok(
      actions.y < title.y + title.height && title.y < actions.y + actions.height,
      'the title and the actions share one row',
    );
  });
});

/** The desk head's height once a resize or a change has reached the layout. */
async function headHeight(page) {
  await nextFrames(page);
  return (await deskHead(page).boundingBox()).height;
}

/**
 * Lays the desk tools out with a text Back to shelf showing its chevron and label, no Select, and no selection bar, in
 * the fonts this browser has. Throws when a part it changes is missing, so a renamed class cannot leave the head as it
 * is and pass.
 */
async function restoreToolsWithoutSelect(page) {
  await page.evaluate(() => {
    const find = (selector) => {
      const found = document.querySelector(selector);
      if (!found) throw new Error(`No ${selector} to restore`);
      return found;
    };
    find('.selection-bar').remove();
    const back = find('.desk__tools [aria-label="Back to shelf"]');
    back.className = 'control control--text';
    back.innerHTML = '<span class="chevron chevron--back" aria-hidden="true"></span>Back to shelf';
    const select = [...document.querySelectorAll('.desk__tools button')].find(
      (button) => button.textContent === 'Select',
    );
    if (!select) throw new Error('No Select to remove');
    select.remove();
  });
}

test('keeps the spread and the head one size while selecting', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();

    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 1440, height: 900 },
      { width: 1280, height: 720 },
      { width: 1024, height: 768 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      const resting = await measure(page);
      await page.getByRole('button', { name: 'Select', exact: true }).click();
      const none = await measure(page);
      await pocketNamed(page, 1, 1, 'Card TLM-EN050').click();
      await pocketNamed(page, 1, 3, 'Card TLM-EN052').click();
      await pocketNamed(page, 1, 5, 'Card TLM-EN054').click();
      const three = await measure(page);
      await selectionBar(page).getByRole('button', { name: 'Done', exact: true }).click();

      const at = `${viewport.width}×${viewport.height}`;
      t.diagnostic(
        `${at}: spread ${size(resting.spread)} at rest, ${size(none.spread)} at 0 selected, ` +
          `${size(three.spread)} at 3 selected; head ${resting.head}, ${none.head}, ${three.head}px`,
      );
      for (const [label, selecting] of [
        ['0', none],
        ['3', three],
      ]) {
        assert.ok(
          Math.abs(selecting.spread.width - resting.spread.width) <= 1 &&
            Math.abs(selecting.spread.height - resting.spread.height) <= 1,
          `the spread keeps its size at ${at} with ${label} selected`,
        );
        assert.ok(
          Math.abs(selecting.head - resting.head) <= 1,
          `the head keeps its height at ${at} with ${label} selected`,
        );
      }
    }
  });
});

const deskHead = (page) => page.locator('.desk .app-head');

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

const focusedName = (page) =>
  page.evaluate(
    () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent,
  );

/** Presses Tab until the control named `name` has focus, at most 40 times, and returns how many presses it took. */
async function tabTo(page, name) {
  for (let presses = 1; presses <= 40; presses++) {
    await page.keyboard.press('Tab');
    if ((await focusedName(page)) === name) return presses;
  }
  throw new Error(`Tab never reached ${name}`);
}
