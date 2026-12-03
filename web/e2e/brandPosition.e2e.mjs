import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { withBuiltApp } from './builtSite.mjs';
import { placeElevenRares, serveLostMillennium } from './lostMillennium.mjs';
import { selectionBar } from './selectionBar.mjs';
import { nextFrames } from './desk.mjs';

/*
 * The Grandpa Shop brand, measured in 16 runs: the shelf (S), Binder 1 at rest (D), with the catalogue open (DP), and
 * while selecting copies (DS), each in four windows. 1440 and 1024 put the catalogue beside the binder; 390 and 320 put
 * it in a bottom sheet.
 */
const windows = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
  { width: 320, height: 640 },
];

/** Every run's measures, in the order S, DP, D, DS for each window. */
const runs = [];

before(async () => {
  for (const viewport of windows) {
    await withBuiltApp(viewport, serveLostMillennium, async (page) => {
      const at = `${viewport.width}×${viewport.height}`;
      await page.getByRole('list', { name: 'Binder shelf' }).waitFor();
      runs.push({ id: `S ${at}`, width: viewport.width, ...(await measure(page)) });

      await placeElevenRares(page);
      runs.push({ id: `DP ${at}`, width: viewport.width, ...(await measure(page)) });

      await page.getByRole('button', { name: 'Close catalogue', exact: true }).click();
      await page.getByRole('complementary', { name: 'Catalogue' }).waitFor({ state: 'detached' });
      runs.push({ id: `D ${at}`, width: viewport.width, ...(await measure(page)) });

      await page.getByRole('button', { name: 'Select', exact: true }).click();
      await selectionBar(page).waitFor();
      runs.push({ id: `DS ${at}`, width: viewport.width, ...(await measure(page)) });
    });
  }
});

const run = (id) => runs.find((measured) => measured.id === id);

/** One line per run: the mark's and the name's boxes, to the tenth of a pixel. */
const boxes = () =>
  runs.map(({ id, mark, name }) => `${id}: mark ${format(mark)}, name ${format(name)}`).join('\n');

const format = ({ x, y, width, height }) =>
  [x, y, width, height].map((value) => Math.round(value * 10) / 10).join(',');

test('shows the whole Grandpa Shop brand, uncovered, in every scenario', (t) => {
  const hidden = runs.flatMap(({ id, mark, name, viewport }) =>
    [
      ['mark', mark],
      ['name', name],
    ]
      .filter(
        ([, part]) =>
          part.width < 1 ||
          part.height < 1 ||
          part.x < 0 ||
          part.y < 0 ||
          part.x + part.width > viewport.width ||
          part.y + part.height > viewport.height ||
          part.visibility !== 'visible' ||
          !part.hit,
      )
      .map(([which, part]) => `${id} ${which}: ${JSON.stringify(part)}`),
  );

  t.diagnostic(boxes());
  assert.deepEqual(
    hidden,
    [],
    'the mark and the name are each at least 1px, inside the window, visible, and on top at their centres',
  );
});

test("puts the mark 8–32px from the window's top and left, with the name beside it", (t) => {
  const misplaced = runs
    .filter(
      ({ mark, name }) =>
        mark.x < 8 ||
        mark.x > 32 ||
        mark.y < 8 ||
        mark.y > 32 ||
        name.x < mark.x + mark.width ||
        name.y + name.height / 2 < mark.y ||
        name.y + name.height / 2 > mark.y + mark.height,
    )
    .map(({ id }) => id);

  t.diagnostic(boxes());
  assert.deepEqual(
    misplaced,
    [],
    'the mark is 8–32px from the top-left corner and the name follows it on its row',
  );
});

test('keeps the mark and name boxes within 0.5px of the shelf at 1440×900 in all 16 runs', (t) => {
  const shelf = run('S 1440×900');
  const drifted = runs.flatMap(({ id, mark, name }) =>
    [
      ['mark', mark, shelf.mark],
      ['name', name, shelf.name],
    ].flatMap(([which, part, reference]) =>
      ['x', 'y', 'width', 'height']
        .filter((side) => Math.abs(part[side] - reference[side]) > 0.5)
        .map((side) => `${id} ${which}.${side} ${part[side]} against ${reference[side]}`),
    ),
  );

  t.diagnostic(boxes());
  assert.equal(runs.length, 16, 'all 16 runs were measured');
  assert.deepEqual(drifted, [], 'every box matches the shelf at 1440×900');
});

test('writes the name in one font on the shelf and the desk at every width', (t) => {
  const fonts = Object.fromEntries(
    windows.map(({ width, height }) => [
      width,
      {
        shelf: run(`S ${width}×${height}`).font,
        desk: run(`D ${width}×${height}`).font,
      },
    ]),
  );
  const shelfFont = run('S 1440×900').font;

  t.diagnostic(`${JSON.stringify(fonts)}\n${boxes()}`);
  assert.deepEqual(
    fonts,
    {
      1440: { shelf: shelfFont, desk: shelfFont },
      1024: { shelf: shelfFont, desk: shelfFont },
      390: { shelf: shelfFont, desk: shelfFont },
      320: { shelf: shelfFont, desk: shelfFont },
    },
    'the shelf and the desk write the name in the same family, size, weight, line height, and colour',
  );
});

test('starts the brand at most 32px from the left at 1440×900 though the shelf case starts at 180px', (t) => {
  const shelf = run('S 1440×900');
  const desk = run('D 1440×900');

  t.diagnostic(
    `shelf case from ${shelf.caseX}px; mark from ${shelf.mark.x}px on the shelf, ${desk.mark.x}px on the desk\n${boxes()}`,
  );
  assert.ok(shelf.caseX >= 180, `the shelf case starts at ${shelf.caseX}px, at least 180px`);
  assert.ok(
    shelf.mark.x <= 32 && desk.mark.x <= 32,
    'the mark starts at most 32px from the left on the shelf and the desk',
  );
});

test('keeps the brand clear of every desk-head control and the catalogue', (t) => {
  const clashes = runs
    .filter(({ id }) => id.startsWith('D'))
    .flatMap(({ id, brand, others }) =>
      brand.flatMap((part) =>
        others
          .filter(
            ({ box }) =>
              part.box.x < box.x + box.width &&
              box.x < part.box.x + part.box.width &&
              part.box.y < box.y + box.height &&
              box.y < part.box.y + part.box.height,
          )
          .map(({ name }) => `${id}: ${part.name} overlaps ${name}`),
      ),
    );

  t.diagnostic(
    `${runs
      .filter(({ id }) => id.startsWith('D'))
      .map(({ id, others }) => `${id}: ${others.length} controls`)
      .join(', ')}\n${boxes()}`,
  );
  assert.deepEqual(clashes, [], 'the brand overlaps no visible desk-head control or catalogue');
});

test('keeps the desk head one height while selecting on a 390×844 phone, and one row taller at 320×640', (t) => {
  const heights = {
    390: { rest: run('D 390×844').head, selecting: run('DS 390×844').head },
    320: { rest: run('D 320×640').head, selecting: run('DS 320×640').head },
  };

  t.diagnostic(`${JSON.stringify(heights)}\n${boxes()}`);
  assert.ok(
    Math.abs(heights[390].selecting - heights[390].rest) <= 0.5,
    `at 390×844 the head is ${heights[390].selecting}px selecting, ${heights[390].rest}px at rest`,
  );
  assert.ok(
    Math.abs(heights[320].selecting - (heights[320].rest + 56)) <= 0.5,
    `at 320×640 the head is ${heights[320].selecting}px selecting, 56px more than ${heights[320].rest}px at rest`,
  );
});

test('never scrolls the page sideways in any scenario', (t) => {
  const sideways = runs
    .filter(({ scrollWidth, viewport }) => scrollWidth > viewport.width)
    .map(({ id, scrollWidth }) => `${id}: ${scrollWidth}px wide`);

  t.diagnostic(boxes());
  assert.deepEqual(sideways, [], 'the page is never wider than the window');
});

test('keeps the desk brand the one button named Grandpa Shop inside the level-1 heading at every width', (t) => {
  const homes = Object.fromEntries(
    runs.filter(({ id }) => id.startsWith('D')).map(({ id, homes }) => [id, homes]),
  );

  t.diagnostic(`${JSON.stringify(homes)}\n${boxes()}`);
  assert.deepEqual(
    homes,
    {
      'DP 1440×900': 1,
      'D 1440×900': 1,
      'DS 1440×900': 1,
      'DP 1024×768': 1,
      'D 1024×768': 1,
      'DS 1024×768': 1,
      'DP 390×844': 1,
      'D 390×844': 1,
      'DS 390×844': 1,
      'DP 320×640': 1,
      'D 320×640': 1,
      'DS 320×640': 1,
    },
    'one level-1 heading holds one button named Grandpa Shop',
  );
});

/** Measures the brand and what is around it with the page scrolled to the top, once the layout has settled. */
async function measure(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await nextFrames(page);
  const homes = await page
    .getByRole('heading', { level: 1 })
    .getByRole('button', { name: 'Grandpa Shop', exact: true })
    .count();
  const measured = await page.evaluate(() => {
    const plain = ({ x, y, width, height }) => ({ x, y, width, height });
    const identity = document.querySelector('.app-identity');
    const home = identity.querySelector('.app-home');
    const part = (element) => {
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return {
        ...plain(box),
        visibility: getComputedStyle(element).visibility,
        hit: hit === element || identity.contains(hit),
      };
    };
    const name = home
      ? home.querySelector(':scope > span:last-child')
      : identity.querySelector('h1');
    const style = getComputedStyle(name);
    const shown = (element) => {
      const box = element.getBoundingClientRect();
      return (
        element.checkVisibility({ visibilityProperty: true }) && box.width > 1 && box.height > 1
      );
    };
    const head = document.querySelector('.desk .app-head');
    const others = [
      ...(head?.querySelectorAll('button, h2, .binder__position, .selection-bar') ?? []),
      ...document.querySelectorAll('.catalogue'),
    ]
      .filter(shown)
      .map((element) => ({
        name:
          element.getAttribute('aria-label') ?? (element.textContent.trim() || element.className),
        box: plain(element.getBoundingClientRect()),
      }));
    return {
      mark: part(identity.querySelector('.app-mark')),
      name: part(name),
      brand: [
        { name: 'the brand', box: plain(identity.getBoundingClientRect()) },
        ...(home ? [{ name: 'the home pill', box: plain(home.getBoundingClientRect()) }] : []),
      ],
      font: {
        family: style.fontFamily,
        size: style.fontSize,
        weight: style.fontWeight,
        lineHeight: style.lineHeight,
        color: style.color,
      },
      head: head?.getBoundingClientRect().height ?? null,
      others,
      caseX: document.querySelector('.shelf__case')?.getBoundingClientRect().x ?? null,
      scrollWidth: document.documentElement.scrollWidth,
      viewport: { width: window.innerWidth, height: window.innerHeight },
    };
  });
  return { ...measured, homes };
}
