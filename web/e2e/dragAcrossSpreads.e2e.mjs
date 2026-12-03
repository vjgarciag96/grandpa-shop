import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { openBinder1, turnUntil } from './desk.mjs';
import {
  everyPage,
  filledOn,
  placeAllLostMillennium,
  pocketNamed,
  printingRows,
  serveLostMillennium,
  sum,
} from './lostMillennium.mjs';

// With all 85 printings placed, page p, slot s holds TLM-EN(9(p − 1) + s): pages 1–9 are full and page 10 holds four.

const laptop = { width: 1440, height: 900 };
/** How far in from each side of the board a turn edge reaches, as `layout.turnEdgePx` sets it. */
const turnEdgePx = 48;
const dwellMs = 600;
const flipMs = 480;

const centre = (box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

/** The x of each turn edge's middle on the real board, and whether an x lies in each edge. */
async function turnEdges(page) {
  const board = await page.locator('.binder').boundingBox();
  const right = board.x + board.width;
  return {
    back: board.x + turnEdgePx / 2,
    forward: right - turnEdgePx / 2,
    inBack: (x) => x >= board.x && x < board.x + turnEdgePx,
    inForward: (x) => x > right - turnEdgePx && x <= right,
  };
}

/** Records each pointer move and release, and each change of the spread's position, with its in-page time. */
async function watchTurns(page) {
  await page.evaluate(() => {
    const log = { moves: [], positions: [], released: null };
    window.turnLog = log;
    window.addEventListener('pointermove', (event) => {
      log.moves.push({ t: performance.now(), x: event.clientX });
    });
    window.addEventListener('pointerup', () => {
      log.released = performance.now();
    });
    const position = document.querySelector('.binder__position');
    new MutationObserver(() => {
      log.positions.push({ t: performance.now(), text: position.textContent });
    }).observe(position, { childList: true, characterData: true, subtree: true });
  });
}

const turnLog = (page) => page.evaluate(() => window.turnLog);

/** When the pointer last entered the edge `inEdge` describes, before the first turn. */
function enteredAt({ moves, positions }, inEdge) {
  const before = moves.filter(({ t }) => positions.length === 0 || t < positions[0].t);
  let entered = null;
  for (const { t, x } of before) {
    if (!inEdge(x)) entered = null;
    else entered ??= t;
  }
  return entered;
}

/** The time from the pointer entering the edge to the first turn, and between each later turn. */
function turnIntervals(log, inEdge) {
  const times = [enteredAt(log, inEdge), ...log.positions.map(({ t }) => t)];
  return times.slice(1).map((t, index) => Math.round(t - times[index]));
}

const waitForPosition = (page, text) =>
  page.waitForFunction(
    (expected) => document.querySelector('.binder__position')?.textContent === expected,
    text,
    { polling: 'raf' },
  );

const position = (page) => page.locator('.binder__position').textContent();
// A live region alternates a trailing space, so a repeated announcement is read again.
const binderAnnouncement = async (page) =>
  (await page.locator('.binder__announcement').textContent()).trim();
const catalogueAnnouncement = async (page) =>
  (await page.locator('.catalogue__announcement').textContent()).trim();

/** Presses the pocket `pocket` at its centre and drags it to `x` on its row. */
async function holdAt(page, pocket, x) {
  const from = centre(await pocket.boundingBox());
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(x, from.y, { steps: 8 });
  return from.y;
}

/** Releases the held card over the centre of `pocket`. */
async function releaseOn(page, pocket) {
  const to = centre(await pocket.boundingBox());
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
}

/** Turns forward one spread with Next spread and waits for the flip to end on `pages`. */
async function turnForwardTo(page, pages) {
  await page.getByRole('button', { name: 'Next spread', exact: true }).click();
  await waitForPosition(page, pages);
  await page.locator('.page-turn').waitFor({ state: 'detached' });
}

/** Opens Binder 1 with all 85 printings placed, on pages 4–5. */
async function placeAllAndOpenPages4And5(page) {
  await placeAllLostMillennium(page);
  await turnUntil(page, 5);
  await waitForPosition(page, 'Pages 4–5');
}

/** The copies on every page of the binder, after a reload when `reload`. */
async function copiesInBinder(page, { reload = false } = {}) {
  if (reload) {
    await page.reload();
    await openBinder1(page);
  }
  const { filled } = await everyPage(page);
  return { page4: filled[3], page10: filled[9], total: sum(filled) };
}

function assertDwell(interval, message) {
  assert.ok(
    interval >= dwellMs && interval < 900,
    `${message} after ${interval} ms, not 600–900 ms`,
  );
}

test("turns back one spread when a copy waits at the binder's left edge, and swaps there", async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeAllAndOpenPages4And5(page);
    const edges = await turnEdges(page);
    await watchTurns(page);

    await holdAt(page, pocketNamed(page, 4, 1, 'Card TLM-EN028'), edges.back);
    await page.waitForTimeout(400);
    const at400 = await position(page);
    await waitForPosition(page, 'Pages 2–3');
    const [interval] = turnIntervals(await turnLog(page), edges.inBack);
    await releaseOn(page, pocketNamed(page, 3, 9, 'Card TLM-EN027'));

    const announcement = await binderAnnouncement(page);
    const { total } = await copiesInBinder(page);
    t.diagnostic(`position 400 ms in: ${at400}; turned after ${interval} ms`);
    t.diagnostic(`announced: ${announcement}; copies: ${total}`);
    assert.equal(at400, 'Pages 4–5', 'the spread waits the full dwell before it turns');
    assertDwell(interval, 'turned back');
    assert.equal(
      announcement,
      'Swapped TLM-EN028 to page 3, slot 9 and TLM-EN027 to page 4, slot 1.',
    );
    assert.equal(total, 85, 'a swap keeps every copy');
  });
});

test("turns forward three spreads when a copy waits at the binder's right edge, and moves it there for good", async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeAllAndOpenPages4And5(page);
    const edges = await turnEdges(page);
    await watchTurns(page);

    await holdAt(page, pocketNamed(page, 4, 1, 'Card TLM-EN028'), edges.forward);
    await waitForPosition(page, 'Pages 10–11');
    await releaseOn(
      page,
      page.getByRole('button', { name: 'Page 10, slot 5, empty', exact: true }),
    );

    const log = await turnLog(page);
    const intervals = turnIntervals(log, edges.inForward);
    const announcement = await binderAnnouncement(page);
    const before = await copiesInBinder(page);
    const after = await copiesInBinder(page, { reload: true });
    t.diagnostic(`turns: ${log.positions.map(({ text }) => text).join(', ')}`);
    t.diagnostic(`intervals: ${intervals.join(', ')} ms`);
    t.diagnostic(`announced: ${announcement}`);
    t.diagnostic(`before reload: ${JSON.stringify(before)}; after: ${JSON.stringify(after)}`);
    assert.deepEqual(
      log.positions.map(({ text }) => text),
      ['Pages 6–7', 'Pages 8–9', 'Pages 10–11'],
    );
    intervals.forEach((interval, index) => assertDwell(interval, `turn ${index + 1}`));
    assert.equal(announcement, 'Moved TLM-EN028 to page 10, slot 5.');
    assert.deepEqual(before, { page4: 8, page10: 5, total: 85 });
    assert.deepEqual(after, { page4: 8, page10: 5, total: 85 });
  });
});

test("carries a printing five spreads forward from the catalogue at the binder's right edge", async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeAllLostMillennium(page);
    const panel = page.getByRole('complementary', { name: 'Catalogue' });
    const row = printingRows(panel).filter({ hasText: 'TLM-EN001' });
    const edges = await turnEdges(page);
    const rowCentre = centre(await row.boundingBox());
    const firstRow = centre(await pocketNamed(page, 1, 1, 'Card TLM-EN001').boundingBox());
    await watchTurns(page);

    await page.mouse.move(rowCentre.x, rowCentre.y);
    await page.mouse.down();
    await page.mouse.move(edges.forward, firstRow.y, { steps: 8 });
    await waitForPosition(page, 'Pages 10–11');
    await releaseOn(
      page,
      page.getByRole('button', { name: 'Page 11, slot 1, empty', exact: true }),
    );

    const log = await turnLog(page);
    const intervals = turnIntervals(log, edges.inForward);
    const announcement = await catalogueAnnouncement(page);
    const page11 = await filledOn(page, 11);
    const { total } = await copiesInBinder(page);
    t.diagnostic(`turns: ${log.positions.map(({ text }) => text).join(', ')}`);
    t.diagnostic(`intervals: ${intervals.join(', ')} ms`);
    t.diagnostic(`announced: ${announcement}; page 11 copies: ${page11}; copies: ${total}`);
    assert.equal(log.positions.length, 5, 'five turns from page 1 to pages 10–11');
    intervals.forEach((interval, index) => assertDwell(interval, `turn ${index + 1}`));
    assert.equal(announcement, 'Placed TLM-EN001 in page 11, slot 1.');
    assert.equal(page11, 1);
    assert.equal(total, 86);
  });
});

test('removes nothing when a copy is released while the page it turned is still flipping', async (t) => {
  await withBuiltApp(
    laptop,
    serveLostMillennium,
    async (page) => {
      await placeAllLostMillennium(page);
      await turnForwardTo(page, 'Pages 2–3');
      await turnForwardTo(page, 'Pages 4–5');
      const edges = await turnEdges(page);
      await watchTurns(page);

      const y = await holdAt(page, pocketNamed(page, 4, 1, 'Card TLM-EN028'), edges.back);
      await waitForPosition(page, 'Pages 2–3');
      const flipping = await page.locator('.page-turn').count();
      await page.mouse.move(edges.back + 10, y);
      await page.mouse.up();

      const log = await turnLog(page);
      const releasedAfter = Math.round(log.released - log.positions[0].t);
      const announcement = await binderAnnouncement(page);
      await page.locator('.page-turn').waitFor({ state: 'detached' });
      await turnForwardTo(page, 'Pages 4–5');
      const source = await page
        .getByRole('button', { name: /^Page 4, slot 1[:,]/ })
        .getAttribute('aria-label');
      // Counting turns through all 21 spreads; cutting them keeps the count quick.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const { total } = await copiesInBinder(page);
      t.diagnostic(`released ${releasedAfter} ms after the turn began, mid-flip: ${flipping}`);
      t.diagnostic(`page 4, slot 1: ${source}; announced: "${announcement}"; copies: ${total}`);
      assert.ok(releasedAfter < flipMs, `released ${releasedAfter} ms in, before the flip ended`);
      assert.equal(flipping, 1, 'the page was turning when the copy was released');
      assert.equal(source, 'Page 4, slot 1: Card TLM-EN028');
      assert.equal(announcement, '');
      assert.equal(total, 85);
    },
    { reducedMotion: 'no-preference' },
  );
});
