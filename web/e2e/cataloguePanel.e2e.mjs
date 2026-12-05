import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { nextFrames, openBinder1 } from './desk.mjs';
import { selectionBar } from './selectionBar.mjs';
import {
  chooseSuperAndUltra,
  openLostMillennium,
  placeElevenRares,
  pocketNamed,
  serveLostMillennium,
} from './lostMillennium.mjs';

const laptop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };
/** A narrow phone with Verdana in place of the system font, as wide as the fonts on Linux CI or wider. */
const narrowWide = { width: 320, height: 700, font: "'Verdana', sans-serif" };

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

/** Dark Magician with twelve printings, enough to scroll its printings in the sheet. */
const darkMagician = {
  passcode: 46986414,
  name: 'Dark Magician',
  kind: 'Monster',
  type: 'Normal Monster',
  text: 'The ultimate wizard in terms of attack and defense.',
  printings: Array.from({ length: 12 }, (_, index) => ({
    setCode: `DM${String(index + 1).padStart(2, '0')}-EN001`,
    setName: `Dark Magician Deck ${index + 1}`,
    rarity: 'Ultra Rare',
  })),
};

/** The Lost Millennium, and Dark Magician for a "dark" card search. */
function serveWithDarkMagician(route, origin) {
  const url = new URL(route.request().url());
  if (url.origin === origin.origin && url.pathname === '/api/cards') {
    const query = url.searchParams.get('q')?.toLowerCase() ?? '';
    return route.fulfill({ json: { cards: query.includes('dark') ? [darkMagician] : [] } });
  }
  return serveLostMillennium(route, origin);
}

/** A copy of The Lost Millennium's printing number `number`, as the shelf saves it. */
function savedCopy(number) {
  const setCode = `TLM-EN${String(number).padStart(3, '0')}`;
  const printing = { setCode, setName: 'The Lost Millennium', rarity: 'Common' };
  return {
    card: {
      passcode: 20000000 + number,
      name: `Card ${setCode}`,
      kind: 'Monster',
      type: 'Effect Monster',
      text: 'A card from The Lost Millennium.',
      printings: [printing],
    },
    printing,
    condition: 'Near Mint',
  };
}

/** Saves Binder 1 as one page whose slots 1–5 are filled, leaving 4 empty slots, and reloads the shelf. */
async function saveBinderWithFourEmptySlots(page) {
  const slots = [1, 2, 3, 4, 5].map(savedCopy).concat(Array(4).fill(null));
  await page.evaluate(
    (shelf) => localStorage.setItem('grandpa-shop.dev-binder.v1', JSON.stringify(shelf)),
    { binders: [{ name: 'Binder 1', binder: { capacity: { grid: 3, pages: 1 }, slots } }] },
  );
  await page.reload();
}

/** Sets the viewport's font, when it names one, for the rest of the page's life. */
async function useFont(page, viewport) {
  if (viewport.font) {
    await page.addStyleTag({ content: `:root { --font-body: ${viewport.font} !important; }` });
  }
}

const box = (locator) => locator.boundingBox();

/** How many css px of `inner` show inside `outer`'s box. */
function shownHeight(inner, outer) {
  const top = Math.max(inner.y, outer.y);
  const bottom = Math.min(inner.y + inner.height, outer.y + outer.height);
  return Math.max(0, bottom - top);
}

const announcementLine = (page) => page.locator('.catalogue__announcement');

/**
 * The announcement line's height, and its scroll and client sizes: the heights differ once its text is clamped to two
 * lines, and the widths once a line of it is cut off at the side.
 */
const measureAnnouncement = (page) =>
  announcementLine(page).evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));

const printingsScroll = (panel) => panel.locator('.catalogue__scroll');

/** Scrolls the opened card or set's printings down by `by` css px and gives the scroll position reached. */
async function scrollPrintings(panel, by) {
  const scroll = printingsScroll(panel);
  await scroll.evaluate((element, distance) => element.scrollBy(0, distance), by);
  return scroll.evaluate((element) => element.scrollTop);
}

/**
 * Wheels the opened card or set's scroll area down by 600 css px. Gives the scroll area's box, how much of the list
 * shows in it before and after, and the boxes of Back to results and `head` before and after.
 */
async function wheelPrintings(page, panel, head) {
  const scroll = printingsScroll(panel);
  const list = panel.getByRole('list', { name: 'Printings' });
  const back = panel.getByRole('button', { name: 'Back to results', exact: true });
  const area = await box(scroll);
  const listBefore = shownHeight(await box(list), area);
  const before = { back: await box(back), head: await box(head) };
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2);
  await page.mouse.wheel(0, 600);
  await page.waitForFunction((element) => element.scrollTop > 0, await scroll.elementHandle());
  return {
    area,
    listBefore,
    listAfter: shownHeight(await box(list), await box(scroll)),
    before,
    back: await box(back),
    head: await box(head),
  };
}

const catalogueOf = (page) => page.getByRole('complementary', { name: 'Catalogue' });

const catalogueTitle = (page) =>
  catalogueOf(page).getByRole('heading', { level: 2 }).first().textContent();

test('opens Binder 1 at 1440×900 with the catalogue beside it, no Add cards or Close catalogue, and focus on its name', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await openBinder1(page);

    const seen = {
      catalogues: await catalogueOf(page).count(),
      addCards: await page.getByRole('button', { name: 'Add cards', exact: true }).count(),
      closeCatalogue: await page
        .getByRole('button', { name: 'Close catalogue', exact: true })
        .count(),
      focused: await page.evaluate(
        () => `${document.activeElement.tagName} ${document.activeElement.textContent}`,
      ),
    };

    t.diagnostic(JSON.stringify(seen));
    assert.deepEqual(
      seen,
      { catalogues: 1, addCards: 0, closeCatalogue: 0, focused: 'H2 Binder 1' },
      'one Catalogue, no Add cards or Close catalogue button, and the binder name heading focused',
    );
  });
});

for (const [way, drop] of [
  [
    'Stop adding',
    (page) => catalogueOf(page).getByRole('button', { name: 'Stop adding', exact: true }).click(),
  ],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`drops a target on page 1, slot 3 with ${way} at 1440×900`, async (t) => {
    await withBuiltApp(laptop, serveLostMillennium, async (page) => {
      await openBinder1(page);
      await page.getByRole('button', { name: 'Page 1, slot 3, empty', exact: true }).click();
      await catalogueOf(page)
        .getByRole('heading', { name: 'Adding to page 1, slot 3', exact: true })
        .waitFor();
      const aimed = await catalogueTitle(page);

      await drop(page);

      await catalogueOf(page).getByRole('heading', { name: 'Add cards', exact: true }).waitFor();
      const dropped = await catalogueTitle(page);
      t.diagnostic(`title "${aimed}" while aimed, "${dropped}" after ${way}`);
      assert.deepEqual(
        [aimed, dropped],
        ['Adding to page 1, slot 3', 'Add cards'],
        `the title names the target, then reads Add cards after ${way}`,
      );
    });
  });
}

test('keeps the 390×844 catalogue sheet 422px tall and lets page 1, slot 9 scroll above it', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await openBinder1(page);
    const sheet = await catalogueOf(page).boundingBox();

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await nextFrames(page);

    const slot9 = await page
      .getByRole('button', { name: 'Page 1, slot 9, empty', exact: true })
      .boundingBox();
    const sheetTop = (await catalogueOf(page).boundingBox()).y;
    t.diagnostic(
      `sheet ${sheet.height}px tall from ${sheet.y}px; scrolled to the end, slot 9 ends at ` +
        `${slot9.y + slot9.height}px and the sheet starts at ${sheetTop}px`,
    );
    assert.ok(Math.abs(sheet.height - 422) <= 1, `the sheet is ${sheet.height}px tall, 422 ±1`);
    assert.ok(
      slot9.y + slot9.height <= sheetTop,
      `slot 9 ends at ${slot9.y + slot9.height}px, above the sheet's top at ${sheetTop}px`,
    );
  });
});

/** How opaque `locator` shows on screen: its own opacity times every ancestor's. */
const shownOpacity = (locator) =>
  locator.evaluate((element) => {
    let opacity = 1;
    for (let node = element; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return opacity;
  });

const selectedCount = (page) => selectionBar(page).getByRole('status').textContent();

test('dims what the catalogue shows to half while selecting at 1440×900, and shows it whole again after Done', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    const title = catalogueOf(page).getByRole('heading', { level: 2 }).first();

    await page.getByRole('button', { name: 'Select', exact: true }).click();
    const selecting = await shownOpacity(title);
    await selectionBar(page).getByRole('button', { name: 'Done', exact: true }).click();
    const done = await shownOpacity(title);

    t.diagnostic(`catalogue title opacity ${selecting} while selecting, ${done} after Done`);
    assert.deepEqual([selecting, done], [0.5, 1], 'half opaque while selecting, whole after Done');
  });
});

test('keeps the 390×844 sheet opaque while selecting, so a tap on it over page 1, slot 8 selects nothing', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    const slot8 = await pocketNamed(page, 1, 8, 'Card TLM-EN057').boundingBox();
    const sheet = await catalogueOf(page).boundingBox();
    const x = slot8.x + slot8.width / 2;
    const y = slot8.y + slot8.height / 2;

    const hit = await page.evaluate(
      ([x, y]) =>
        document.elementFromPoint(x, y).closest('[aria-label]')?.getAttribute('aria-label'),
      [x, y],
    );
    const surface = await shownOpacity(catalogueOf(page));
    await page.mouse.click(x, y);
    await nextFrames(page);
    const count = await selectedCount(page);

    t.diagnostic(
      `tap at (${x}, ${y}) under the sheet's top at ${sheet.y}px hits "${hit}"; ` +
        `sheet opacity ${surface}; ${count} after the tap`,
    );
    assert.ok(y > sheet.y, `slot 8's centre at ${y}px lies under the sheet from ${sheet.y}px`);
    assert.deepEqual(
      { hit, surface, count },
      { hit: 'Catalogue', surface: 1, count: '0 selected' },
      'the tap lands on the opaque sheet and selects nothing',
    );
  });
});

test('scrolls page 1, slot 8 above the 390×844 sheet when Tab reaches it', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    await placeElevenRares(page);
    const slot8 = pocketNamed(page, 1, 8, 'Card TLM-EN057');
    await page.getByRole('button', { name: 'Page 1, slot 7: Card TLM-EN056', exact: true }).focus();
    await page.evaluate(() => window.scrollTo(0, 0));
    await nextFrames(page);
    const before = await slot8.boundingBox();

    await page.keyboard.press('Tab');
    await nextFrames(page);

    const focusedName = await page.evaluate(() =>
      document.activeElement.getAttribute('aria-label'),
    );
    const after = await slot8.boundingBox();
    const sheetTop = (await catalogueOf(page).boundingBox()).y;
    t.diagnostic(
      `slot 8 ends at ${before.y + before.height}px before Tab and ${after.y + after.height}px after; ` +
        `the sheet starts at ${sheetTop}px`,
    );
    assert.equal(focusedName, 'Page 1, slot 8: Card TLM-EN057', 'Tab reaches page 1, slot 8');
    assert.ok(before.y + before.height > sheetTop, 'slot 8 starts under the sheet');
    assert.ok(
      after.y + after.height <= sheetTop,
      `slot 8 ends at ${after.y + after.height}px, above the sheet's top at ${sheetTop}px`,
    );
  });
});

test('keeps the catalogue open, with no close button, after Place all 11 and a reload', async (t) => {
  await withBuiltApp(laptop, serveLostMillennium, async (page) => {
    await placeElevenRares(page);

    await page.reload();
    await openBinder1(page);

    await pocketNamed(page, 1, 9, 'Card TLM-EN058').waitFor();
    const counts = {
      catalogues: await catalogueOf(page).count(),
      close: await catalogueOf(page)
        .getByRole('button', { name: /^(Close catalogue|Stop adding|Put down)$/ })
        .count(),
    };
    t.diagnostic(JSON.stringify(counts));
    assert.deepEqual(
      counts,
      { catalogues: 1, close: 0 },
      'the Catalogue is open and offers no Close catalogue, Stop adding, or Put down',
    );
  });
});

test('scrolls Back to results and the set summary away with the printings in the 390×844 sheet', async (t) => {
  await withBuiltApp(phone, serveLostMillennium, async (page) => {
    const panel = await openLostMillennium(page);
    const summary = panel.getByRole('heading', { name: 'The Lost Millennium', exact: true });

    const { area, listBefore, listAfter, before, back, head } = await wheelPrintings(
      page,
      panel,
      summary,
    );

    t.diagnostic(
      `list area shown: ${listBefore}px before scrolling, ${listAfter}px after, ` +
        `in a ${area.height}px scroll area; Back to results ends at ${back.y + back.height}px, ` +
        `the summary at ${head.y + head.height}px, the scroll area starts at ${area.y}px`,
    );
    assert.ok(
      before.back.y >= area.y && before.head.y >= area.y,
      `Back to results (${before.back.y}px) and the summary (${before.head.y}px) start inside the scroll area`,
    );
    assert.ok(back.y + back.height <= area.y, 'Back to results has scrolled above the scroll area');
    assert.ok(head.y + head.height <= area.y, 'the set summary has scrolled above the scroll area');
    assert.equal(listAfter, area.height, 'the printings fill the whole scroll area');
  });
});

test("scrolls Back to results and the card's summary away with its printings in the 390×844 sheet", async (t) => {
  await withBuiltApp(phone, serveWithDarkMagician, async (page) => {
    await page.getByRole('button', { name: 'Binder 1', exact: true }).click();
    const panel = page.getByRole('complementary', { name: 'Catalogue' });
    await panel.getByRole('searchbox', { name: 'Search cards and sets' }).fill('dark');
    await panel.getByRole('button', { name: /^Dark Magician / }).click();
    const summary = panel.getByRole('heading', { name: 'Dark Magician', exact: true });

    const { area, listAfter, before, back, head } = await wheelPrintings(page, panel, summary);

    t.diagnostic(
      `Back to results ends at ${back.y + back.height}px, the summary at ${head.y + head.height}px, ` +
        `the scroll area starts at ${area.y}px`,
    );
    assert.ok(
      before.back.y >= area.y && before.head.y >= area.y,
      `Back to results (${before.back.y}px) and the summary (${before.head.y}px) start inside the scroll area`,
    );
    assert.ok(back.y + back.height <= area.y, 'Back to results has scrolled above the scroll area');
    assert.ok(
      head.y + head.height <= area.y,
      "the card's summary has scrolled above the scroll area",
    );
    assert.equal(listAfter, area.height, 'the printings fill the whole scroll area');
  });
});

/**
 * The focused element: its tag and text, whether its whole box is inside the viewport, and its outline style, which is
 * "none" when no focus ring shows.
 */
const focused = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    const box = element.getBoundingClientRect();
    return {
      tag: element.tagName,
      text: element.textContent,
      inView: box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth,
      outline: getComputedStyle(element).outlineStyle,
    };
  });

for (const viewport of [laptop, phone]) {
  test(`keeps a set's printings where they were scrolled when an empty pocket is aimed at, at ${viewport.width} px`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const panel = await openLostMillennium(page);
      const scrolled = await scrollPrintings(panel, 900);

      await page.getByRole('button', { name: 'Page 1, slot 1, empty', exact: true }).click();

      await panel.getByRole('heading', { name: 'Adding to page 1, slot 1', exact: true }).waitFor();
      const after = await printingsScroll(panel).evaluate((element) => element.scrollTop);
      t.diagnostic(`scrollTop ${scrolled}px before aiming, ${after}px after`);
      assert.equal(after, scrolled, 'the printings stay where they were scrolled');
      assert.deepEqual(
        { ...(await focused(page)), outline: undefined },
        { tag: 'H2', text: 'Adding to page 1, slot 1', inView: true, outline: undefined },
        'focus moves to the panel heading, in view',
      );
    });
  });

  test(`shows a focus ring on the panel heading, in view, when a pocket is aimed at with the keyboard while a set's printings are scrolled, at ${viewport.width} px`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const panel = await openLostMillennium(page);
      const scrolled = await scrollPrintings(panel, 900);
      await page.getByRole('button', { name: 'Page 1, slot 1, empty', exact: true }).focus();

      await page.keyboard.press('Enter');

      await panel.getByRole('heading', { name: 'Adding to page 1, slot 1', exact: true }).waitFor();
      const shown = await focused(page);
      const after = await printingsScroll(panel).evaluate((element) => element.scrollTop);
      t.diagnostic(
        `focused ${JSON.stringify(shown)}; scrollTop ${scrolled}px before, ${after}px after`,
      );
      assert.deepEqual(
        shown,
        { tag: 'H2', text: 'Adding to page 1, slot 1', inView: true, outline: 'solid' },
        'the heading has focus, in view, with a focus ring',
      );
      assert.equal(after, scrolled, 'the printings stay where they were scrolled');
    });
  });

  test(`keeps a set's printings where they were scrolled when Replace is chosen from a copy's detail, at ${viewport.width} px`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const panel = await openLostMillennium(page);
      await chooseSuperAndUltra(panel);
      await panel.getByRole('button', { name: 'Place all 11', exact: true }).click();
      await pocketNamed(page, 1, 9, 'Card TLM-EN058').waitFor();
      const scrolled = await scrollPrintings(panel, 300);
      await pocketNamed(page, 1, 1, 'Card TLM-EN050').click();

      await page.getByRole('dialog').getByRole('button', { name: 'Replace', exact: true }).click();

      await panel.getByRole('heading', { name: 'Replacing Card TLM-EN050', exact: true }).waitFor();
      const after = await printingsScroll(panel).evaluate((element) => element.scrollTop);
      t.diagnostic(`scrollTop ${scrolled}px before Replace, ${after}px after`);
      assert.ok(scrolled > 0, `the printings were scrolled, to ${scrolled}px`);
      assert.equal(after, scrolled, 'the printings stay where they were scrolled');
      assert.deepEqual(
        { ...(await focused(page)), outline: undefined },
        { tag: 'H2', text: 'Replacing Card TLM-EN050', inView: true, outline: undefined },
        'focus moves to the panel heading, in view',
      );
    });
  });
}

for (const viewport of [laptop, phone, narrowWide]) {
  const label = `${viewport.width} px${viewport.font ? ' with Verdana' : ''}`;

  test(`shows "Placed 11 printings…" whole without resizing the announcement line at ${label}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await useFont(page, viewport);
      const panel = await openLostMillennium(page);
      await chooseSuperAndUltra(panel);
      const before = await measureAnnouncement(page);

      await panel.getByRole('button', { name: 'Place all 11', exact: true }).click();

      await pocketNamed(page, 1, 9, 'Card TLM-EN058').waitFor();
      const after = await measureAnnouncement(page);
      t.diagnostic(
        `announcement empty ${JSON.stringify(before)}, announcing ${JSON.stringify(after)}`,
      );
      assert.equal(
        (await announcementLine(page).textContent()).trim(),
        'Placed 11 printings from page 1, slot 1 to page 2, slot 2.',
        'the full announcement stays in the live region',
      );
      assert.ok(
        after.scrollHeight <= after.clientHeight,
        `nothing is clipped below: ${after.scrollHeight}px of text in ${after.clientHeight}px`,
      );
      assert.ok(
        after.scrollWidth <= after.clientWidth,
        `nothing is clipped at the side: ${after.scrollWidth}px of text in ${after.clientWidth}px`,
      );
      assert.equal(after.height, before.height, 'the announcement line keeps its height');
    });
  });

  test(`shows the refusal to place 85 printings in 4 empty slots whole without resizing the announcement line at ${label}`, async (t) => {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      await saveBinderWithFourEmptySlots(page);
      await useFont(page, viewport);
      const panel = await openLostMillennium(page);
      const before = await measureAnnouncement(page);

      await panel.getByRole('button', { name: 'Place all 85', exact: true }).click();

      await announcementLine(page).filter({ hasText: /^Only/ }).waitFor();
      const after = await measureAnnouncement(page);
      t.diagnostic(
        `announcement empty ${JSON.stringify(before)}, announcing ${JSON.stringify(after)}`,
      );
      assert.equal(
        (await announcementLine(page).textContent()).trim(),
        'Only 4 empty slots from page 1, slot 1 to the end of the binder; 85 printings are listed.',
        'the full refusal stays in the live region',
      );
      assert.ok(
        after.scrollHeight <= after.clientHeight,
        `nothing is clipped below: ${after.scrollHeight}px of text in ${after.clientHeight}px`,
      );
      assert.ok(
        after.scrollWidth <= after.clientWidth,
        `nothing is clipped at the side: ${after.scrollWidth}px of text in ${after.clientWidth}px`,
      );
      assert.equal(after.height, before.height, 'the announcement line keeps its height');
    });
  });
}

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
