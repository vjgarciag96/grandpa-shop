import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openApp, openCatalogueResult } from './test/app';
import { saveBinderWith, savedPlayedSdyDarkMagician, savedPotOfGreed } from './test/binder';
import { awayFromBinder, moveTo, press, pressAt, release, releaseAt } from './test/drag';
import { stubLayout, type Layout } from './test/layout';
import { prefersReducedMotion, viewportWidth } from './test/media';
import { PAGE_FLIP_MS } from './tokens';

// The stub lays the board out at x 70–800 and y 70–588, with the left page at x 88–432 and the right one at x 438–782.
// A left page's slot 1 is at x 100–200 and slot 2 at x 210–310; a right page's slot 1 at x 450–550 and slot 3 at
// x 670–770. Rows start at y 100, 256 and 412. A copy pressed at (150, 173) is held by its centre, 50px either side of
// the pointer and 73px above and below it.

const slot = (name: string) => screen.getByRole('button', { name });

/** The label of the pocket whose name starts with `name`, filled or empty. */
const labelOf = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}[:,]`) }).getAttribute('aria-label');

const position = () => document.querySelector('.binder__position')?.textContent;

const binderAnnouncement = () =>
  document.querySelector('.binder__announcement')?.textContent?.trim();

/** The empty pockets lit as the drop target. */
const litPockets = () =>
  Array.from(document.querySelectorAll('.slot--drop')).map((pocket) =>
    pocket.getAttribute('aria-label'),
  );

const ghost = () => document.querySelector('.drag-ghost');

const catalogueAnnouncement = () =>
  document.querySelector('.catalogue__announcement')?.textContent?.trim();

/** How many pages show the cue for a turn back and a turn forward. */
const edgeCues = () => ({
  back: document.querySelectorAll('.page__turn-edge--back').length,
  forward: document.querySelectorAll('.page__turn-edge--forward').length,
});

const turn = (key: 'ArrowLeft' | 'ArrowRight') => fireEvent.keyDown(document, { key });

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

/**
 * Opens a binder holding Dark Magician SDY-006 in page 4, slot 1, plus any `alsoFiled` copies keyed by slot index from
 * 0, on pages 4–5. The flip plays unless `reducedMotion`.
 */
function openOnPages4And5(alsoFiled: Record<number, unknown> = {}, reducedMotion = true) {
  prefersReducedMotion(reducedMotion);
  saveBinderWith({ 27: savedPlayedSdyDarkMagician, ...alsoFiled });
  openApp();
  turn('ArrowRight');
  wait(PAGE_FLIP_MS);
  turn('ArrowRight');
  wait(PAGE_FLIP_MS);
}

/** Presses Dark Magician in page 4, slot 1 at (150, 173) and drags it over page 4, slot 2. */
function holdDarkMagician() {
  const source = slot('Page 4, slot 1: Dark Magician');
  pressAt(source, 150, 173);
  moveTo(260, 173);
  return source;
}

let layout: Layout;

beforeEach(() => {
  layout = stubLayout();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a held card when the spread turns', () => {
  it('stays held with nothing lit when an arrow key turns the spread', () => {
    openOnPages4And5();
    holdDarkMagician();
    const litBefore = litPockets();

    turn('ArrowLeft');

    expect([litBefore, position(), ghost() !== null, litPockets()]).toEqual([
      ['Page 4, slot 2, empty'],
      'Pages 2–3',
      true,
      [],
    ]);
  });

  it('drops nothing when released before the pointer moves after a turn', () => {
    openOnPages4And5();
    holdDarkMagician();
    turn('ArrowLeft');

    releaseAt(260, 173);

    turn('ArrowRight');
    expect([binderAnnouncement(), labelOf('Page 4, slot 1')]).toEqual([
      '',
      'Page 4, slot 1: Dark Magician',
    ]);
  });

  it('moves the copy to a pocket on the spread it turned to', () => {
    openOnPages4And5();
    holdDarkMagician();
    turn('ArrowLeft');
    moveTo(500, 173);
    const lit = litPockets();

    releaseAt(500, 173);

    turn('ArrowRight');
    expect([lit, binderAnnouncement(), labelOf('Page 4, slot 1')]).toEqual([
      ['Page 3, slot 1, empty'],
      'Moved SDY-006 to page 3, slot 1.',
      'Page 4, slot 1, empty',
    ]);
  });

  it('swaps the copy with a filed copy on the spread it turned to', () => {
    openOnPages4And5({ 26: savedPotOfGreed });
    holdDarkMagician();
    turn('ArrowLeft');
    moveTo(720, 485);

    releaseAt(720, 485);

    const announcement = binderAnnouncement();
    turn('ArrowRight');
    expect([announcement, labelOf('Page 4, slot 1')]).toEqual([
      'Swapped SDY-006 to page 3, slot 9 and LOB-EN119 to page 4, slot 1.',
      'Page 4, slot 1: Pot of Greed',
    ]);
  });

  it('removes the copy from its own pocket when released off the binder after a turn', () => {
    openOnPages4And5();
    holdDarkMagician();
    turn('ArrowLeft');
    moveTo(awayFromBinder.x, awayFromBinder.y);

    releaseAt(awayFromBinder.x, awayFromBinder.y);

    const announcement = binderAnnouncement();
    turn('ArrowRight');
    expect([announcement, labelOf('Page 4, slot 1')]).toEqual([
      'Removed SDY-006 from page 4, slot 1.',
      'Page 4, slot 1, empty',
    ]);
  });

  // React keeps the pressed button for page 2, slot 1, where Pot of Greed is filed, so the browser clicks it on release.
  it('opens no detail when released on the button the drag began on', () => {
    openOnPages4And5({ 9: savedPotOfGreed });
    const source = holdDarkMagician();
    turn('ArrowLeft');
    moveTo(500, 173);

    release(source, 500, 173);

    expect([screen.queryByRole('dialog'), binderAnnouncement()]).toEqual([
      null,
      'Moved SDY-006 to page 3, slot 1.',
    ]);
  });

  it('keeps the spread it turned to and the copy where it was when Escape is pressed', () => {
    openOnPages4And5();
    holdDarkMagician();
    turn('ArrowLeft');
    moveTo(500, 173);

    fireEvent.keyDown(document, { key: 'Escape' });
    releaseAt(500, 173);

    const shown = position();
    turn('ArrowRight');
    expect([shown, binderAnnouncement(), labelOf('Page 4, slot 1')]).toEqual([
      'Pages 2–3',
      '',
      'Page 4, slot 1: Dark Magician',
    ]);
  });

  it('shows its own pocket filled again when the spread turns back to it', () => {
    openOnPages4And5();
    holdDarkMagician();
    turn('ArrowLeft');

    turn('ArrowRight');

    expect(slot('Page 4, slot 1: Dark Magician').className).toBe('slot slot--filled');
  });

  it('shows its own pocket empty while the card is off the binder after the spread turns back to it', () => {
    openOnPages4And5();
    holdDarkMagician();
    turn('ArrowLeft');
    turn('ArrowRight');

    moveTo(awayFromBinder.x, awayFromBinder.y);

    expect(slot('Page 4, slot 1: Dark Magician').classList.contains('slot--empty')).toBe(true);
  });
});

// A press that has not moved far enough to drag is not a drag. React keeps its button for page 2, slot 1, where Pot of
// Greed is filed, so the browser clicks that button on release.
describe('a copy pressed but not dragged when the spread turns', () => {
  it('opens nothing when released after the spread cuts', () => {
    openOnPages4And5({ 9: savedPotOfGreed });
    const source = slot('Page 4, slot 1: Dark Magician');
    pressAt(source, 150, 173);
    turn('ArrowLeft');

    release(source, 150, 173);

    expect([screen.queryByRole('dialog'), binderAnnouncement(), position()]).toEqual([
      null,
      '',
      'Pages 2–3',
    ]);
  });

  it('opens nothing when released after the page flips', () => {
    openOnPages4And5({ 9: savedPotOfGreed }, false);
    const source = slot('Page 4, slot 1: Dark Magician');
    pressAt(source, 150, 173);
    turn('ArrowLeft');
    wait(PAGE_FLIP_MS);

    release(source, 150, 173);

    expect([screen.queryByRole('dialog'), binderAnnouncement(), position()]).toEqual([
      null,
      '',
      'Pages 2–3',
    ]);
  });

  it('leaves the copy in its pocket', () => {
    openOnPages4And5({ 9: savedPotOfGreed });
    const source = slot('Page 4, slot 1: Dark Magician');
    pressAt(source, 150, 173);
    turn('ArrowLeft');
    release(source, 150, 173);

    turn('ArrowRight');

    expect(labelOf('Page 4, slot 1')).toBe('Page 4, slot 1: Dark Magician');
  });
});

describe('a held card while a page is turning', () => {
  it('lights no pocket and never shows the removal cue', () => {
    openOnPages4And5({}, false);
    holdDarkMagician();
    turn('ArrowLeft');
    wait(100);

    moveTo(150, 173);
    const litOverPage = litPockets();
    moveTo(awayFromBinder.x, awayFromBinder.y);

    expect([
      litOverPage,
      litPockets(),
      ghost()?.classList.contains('drag-ghost--removing'),
    ]).toEqual([[], [], false]);
  });

  it('drops nothing, not even a removal, when released', () => {
    openOnPages4And5({}, false);
    holdDarkMagician();
    turn('ArrowLeft');
    wait(100);
    moveTo(awayFromBinder.x, awayFromBinder.y);
    wait(100);

    releaseAt(awayFromBinder.x, awayFromBinder.y);

    wait(PAGE_FLIP_MS);
    turn('ArrowRight');
    wait(PAGE_FLIP_MS);
    expect([binderAnnouncement(), labelOf('Page 4, slot 1')]).toEqual([
      '',
      'Page 4, slot 1: Dark Magician',
    ]);
  });

  it('is still held once the page has turned', () => {
    openOnPages4And5({}, false);
    holdDarkMagician();
    turn('ArrowLeft');
    wait(100);
    moveTo(awayFromBinder.x, awayFromBinder.y);
    wait(PAGE_FLIP_MS - 100);

    moveTo(500, 173);

    expect(litPockets()).toEqual(['Page 3, slot 1, empty']);
  });

  it('lights nothing when the page finishes turning under a pointer that moved while it turned', () => {
    openOnPages4And5({}, false);
    holdDarkMagician();
    turn('ArrowLeft');
    wait(100);
    moveTo(500, 173);

    wait(PAGE_FLIP_MS - 100);

    expect(litPockets()).toEqual([]);
  });
});

// The back band is x 70–118 and the forward band x 752–800, the board's full height.
describe("a held card at the binder's edge", () => {
  it('turns the spread back once the pointer waits 600 ms in the back band', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 173);
    const litOnEntering = litPockets();

    wait(599);
    const before = position();
    wait(1);

    expect([litOnEntering, before, position(), litPockets()]).toEqual([
      [],
      'Pages 4–5',
      'Pages 2–3',
      [],
    ]);
  });

  it('swaps with a filed copy on the spread the wait turned to', () => {
    openOnPages4And5({ 26: savedPotOfGreed });
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 173);
    wait(600);
    moveTo(720, 485);

    releaseAt(720, 485);

    expect(binderAnnouncement()).toBe(
      'Swapped SDY-006 to page 3, slot 9 and LOB-EN119 to page 4, slot 1.',
    );
  });

  // The card spans x 740–840, so it covers 30px of page 5, slot 3: more than a fifth of the card.
  it('lights the pocket the card covers while it waits in the forward band', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(790, 173);

    wait(300);

    expect(litPockets()).toEqual(['Page 5, slot 3, empty']);
  });

  it('drops into the lit pocket when released in the band before the wait ends', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(790, 173);
    wait(300);

    releaseAt(790, 173);

    expect([binderAnnouncement(), position()]).toEqual([
      'Moved SDY-006 to page 5, slot 3.',
      'Pages 4–5',
    ]);
  });

  it('turns the spread forward once the pointer waits 600 ms in the forward band', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(790, 173);

    wait(600);

    expect(position()).toBe('Pages 6–7');
  });

  it('keeps waiting while the pointer moves inside the band', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 173);
    wait(300);
    moveTo(100, 400);

    wait(300);

    expect(position()).toBe('Pages 2–3');
  });

  it('starts the wait again when the pointer leaves the band and comes back', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 173);
    wait(400);
    moveTo(150, 173);
    moveTo(80, 173);

    wait(599);
    const before = position();
    wait(1);

    expect([before, position()]).toEqual(['Pages 4–5', 'Pages 2–3']);
  });

  it('turns one spread per wait and stops at the first spread when the turn cuts', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 173);

    wait(600);
    const first = position();
    wait(600);
    const second = position();
    wait(1800);

    expect([first, second, position(), edgeCues()]).toEqual([
      'Pages 2–3',
      'Page 1',
      'Page 1',
      { back: 0, forward: 0 },
    ]);
  });

  it('starts the next wait when the flip ends', () => {
    openOnPages4And5({}, false);
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 173);

    wait(600);
    const flipping = [position(), document.querySelector('.page-turn') !== null];
    wait(480);
    const flipped = document.querySelector('.page-turn') !== null;
    wait(599);
    const before = position();
    wait(1);

    expect([flipping, flipped, before, position()]).toEqual([
      ['Pages 2–3', true],
      false,
      'Pages 2–3',
      'Page 1',
    ]);
  });

  it('shows the cue on the page by the edge only while the card waits there', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 173);
    wait(300);
    const waiting = edgeCues();

    moveTo(150, 173);

    expect([waiting, edgeCues()]).toEqual([
      { back: 1, forward: 0 },
      { back: 0, forward: 0 },
    ]);
  });

  it('shows the cue on the page by the forward edge', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);

    moveTo(790, 173);

    expect([
      edgeCues(),
      screen.getByRole('region', { name: 'Page 5' }).querySelector('.page__turn-edge--forward') !==
        null,
    ]).toEqual([{ back: 0, forward: 1 }, true]);
  });

  it('shows no cue while the page flips', () => {
    openOnPages4And5({}, false);
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 173);

    wait(700);

    expect(edgeCues()).toEqual({ back: 0, forward: 0 });
  });

  it('shows the cue on both stacked pages', () => {
    openOnPages4And5();
    viewportWidth(700, true);
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);

    moveTo(80, 173);

    expect(edgeCues()).toEqual({ back: 2, forward: 0 });
  });

  // Stacked, every page shows the cue for the side the card waits at, so the lone page 1 would show one for a turn back.
  it('shows no cue on the first spread, where there is no turn back', () => {
    prefersReducedMotion(true);
    saveBinderWith({ 0: savedPlayedSdyDarkMagician });
    openApp();
    viewportWidth(700, true);
    pressAt(slot('Page 1, slot 1: Dark Magician'), 150, 173);

    moveTo(80, 173);

    expect(edgeCues()).toEqual({ back: 0, forward: 0 });
  });

  // Pressed 95px into its 100px pocket, the card spans x -20–80 at the pointer (75, 173): wholly on the board, off the pages.
  it('never turns the spread while the card is off the binder', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 195, 173);
    moveTo(75, 173);
    const removing = ghost()?.classList.contains('drag-ghost--removing');
    const cues = edgeCues();

    wait(2000);
    const shown = position();
    releaseAt(75, 173);

    expect([removing, cues, shown, binderAnnouncement()]).toEqual([
      true,
      { back: 0, forward: 0 },
      'Pages 4–5',
      'Removed SDY-006 from page 4, slot 1.',
    ]);
  });

  it('never turns the spread from over the spine', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(435, 173);

    wait(2000);

    expect(position()).toBe('Pages 4–5');
  });

  it('keeps the spread the waits turned to and the copy where it was when Escape is pressed', () => {
    openOnPages4And5();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 173);
    wait(600);
    wait(600);

    fireEvent.keyDown(document, { key: 'Escape' });
    releaseAt(80, 173);

    const shown = position();
    turn('ArrowRight');
    turn('ArrowRight');
    expect([shown, binderAnnouncement(), labelOf('Page 4, slot 1')]).toEqual([
      'Page 1',
      '',
      'Page 4, slot 1: Dark Magician',
    ]);
  });
});

/** Opens the catalogue on Dark Magician beside an empty binder at 1200px with reduced motion, on pages 2–3. */
async function openDarkMagicianOnPages2And3() {
  vi.useRealTimers();
  saveBinderWith({});
  const { user } = openApp(1200);
  await openCatalogueResult(user, 'dark', /Dark Magician/);
  viewportWidth(1200, true);
  vi.useFakeTimers();
  turn('ArrowRight');
}

describe("a printing held at the binder's edge", () => {
  // The row stays where it was, so a tap on it after a turn still picks the printing up.
  it('picks the printing up when pressed but not dragged as the spread turns', async () => {
    await openDarkMagicianOnPages2And3();
    const row = screen.getByRole('button', { name: /SDY-006/ });
    press(row);
    turn('ArrowRight');

    release(row, 900, 300);

    expect([row.getAttribute('aria-pressed'), position()]).toEqual(['true', 'Pages 4–5']);
  });

  it('turns the spread and places the printing on the page it turned to, with a mouse', async () => {
    await openDarkMagicianOnPages2And3();
    const row = screen.getByRole('button', { name: /SDY-006/ });
    press(row);
    moveTo(790, 173);
    wait(600);
    const shown = position();
    moveTo(150, 173);
    const lit = litPockets();

    release(row, 150, 173);

    expect([shown, lit, catalogueAnnouncement()]).toEqual([
      'Pages 4–5',
      ['Page 4, slot 1, empty'],
      'Placed SDY-006 in page 4, slot 1.',
    ]);
  });

  it('turns the spread and places the printing on the page it turned to, by touch', async () => {
    await openDarkMagicianOnPages2And3();
    const row = screen.getByRole('button', { name: /SDY-006/ });
    press(row, 'touch');
    moveTo(790, 173);
    wait(600);
    const shown = position();
    moveTo(150, 173);
    const lit = litPockets();

    release(row, 150, 173);

    expect([shown, lit, catalogueAnnouncement()]).toEqual([
      'Pages 4–5',
      ['Page 4, slot 1, empty'],
      'Placed SDY-006 in page 4, slot 1.',
    ]);
  });
});

/**
 * Opens a binder holding Dark Magician SDY-006 in page 4, slot 1 on pages 4–5 at 959px with reduced motion, where the
 * catalogue is a bottom sheet whose top edge is at y 300.
 */
async function openOnPages4And5UnderSheet() {
  vi.useRealTimers();
  saveBinderWith({ 27: savedPlayedSdyDarkMagician });
  const { user } = openApp(959);
  await user.click(screen.getByRole('button', { name: 'Add cards' }));
  layout.place(screen.getByRole('complementary', { name: 'Catalogue' }), {
    left: 0,
    top: 300,
    width: 1024,
    height: 468,
  });
  viewportWidth(959, true);
  vi.useFakeTimers();
  turn('ArrowRight');
  turn('ArrowRight');
}

// The card spans y 277–423 at the pointer's y 350, so it still shows on page 4 above the sheet.
describe("a held card at the binder's edge with the bottom sheet open", () => {
  it('turns the spread from the part of the band above the sheet', async () => {
    await openOnPages4And5UnderSheet();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 250);

    wait(600);

    expect(position()).toBe('Pages 2–3');
  });

  it('never turns the spread from over the sheet', async () => {
    await openOnPages4And5UnderSheet();
    pressAt(slot('Page 4, slot 1: Dark Magician'), 150, 173);
    moveTo(80, 350);

    wait(2000);

    expect(position()).toBe('Pages 4–5');
  });
});
