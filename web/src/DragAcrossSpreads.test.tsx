import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openApp } from './test/app';
import { saveBinderWith, savedPlayedSdyDarkMagician, savedPotOfGreed } from './test/binder';
import { awayFromBinder, moveTo, pressAt, release, releaseAt } from './test/drag';
import { stubLayout } from './test/layout';
import { prefersReducedMotion } from './test/media';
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

beforeEach(() => {
  stubLayout();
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
