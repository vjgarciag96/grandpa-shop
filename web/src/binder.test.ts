// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  changeCondition,
  clearBinder,
  clearSlots,
  compactBinder,
  copyCount,
  DEFAULT_BINDER_CAPACITY,
  duplicateBinderContents,
  emptyBinder,
  firstSpreadPage,
  isBinderCapacity,
  moveCopy,
  moveEmptyPagesBack,
  pageSlots,
  place,
  placeRun,
  remove,
  removeCopy,
  resizeBinder,
  sameSlot,
  slotAt,
  sortSlots,
  spreadCount,
  spreadPages,
  type Binder,
  type BinderCapacity,
  type Copy,
} from './binder';
import { FRAMES, frameOf } from './cardFrame';
import { darkMagician, lostMillennium, potOfGreed } from './test/fakeCatalogue';
import { framedCopy } from './test/framedCopy';

const darkMagicianCopy: Copy = {
  card: darkMagician,
  printing: darkMagician.printings[0],
  condition: 'Near Mint',
};

describe('spreadPages', () => {
  it('shows page 1 alone on the right of the first spread', () => {
    const pages = spreadPages(DEFAULT_BINDER_CAPACITY, 0);

    expect(pages).toEqual({ left: null, right: 1 });
  });

  it('puts the back of page 1 and the front of the next sheet together', () => {
    const pages = spreadPages(DEFAULT_BINDER_CAPACITY, 1);

    expect(pages).toEqual({ left: 2, right: 3 });
  });

  it('shows page 40 alone on the left of the last spread', () => {
    const pages = spreadPages(DEFAULT_BINDER_CAPACITY, 20);

    expect(pages).toEqual({ left: 40, right: null });
  });
});

describe('firstSpreadPage', () => {
  it('starts the first spread at page 1', () => {
    expect(firstSpreadPage(DEFAULT_BINDER_CAPACITY, 0)).toBe(1);
  });

  it('starts the second spread at its left page 2', () => {
    expect(firstSpreadPage(DEFAULT_BINDER_CAPACITY, 1)).toBe(2);
  });

  it('starts the last spread of a four-page binder at its lone page 4', () => {
    expect(firstSpreadPage({ grid: 3, pages: 4 }, 2)).toBe(4);
  });
});

describe('configured binder capacity', () => {
  it.each([
    [{ grid: 2, pages: 1 }, 4],
    [{ grid: 3, pages: 2 }, 9],
    [{ grid: 4, pages: 200 }, 16],
  ] as const)('opens a page of %j with %i empty pockets', (capacity, pockets) => {
    const binder = emptyBinder(capacity);

    const slots = pageSlots(binder, capacity.pages);

    expect(slots).toEqual(Array(pockets).fill(null));
  });

  it.each([
    [1, 1, { left: null, right: 1 }],
    [3, 2, { left: 2, right: 3 }],
    [4, 3, { left: 4, right: null }],
  ])('ends a binder of %i pages on the expected spread', (pages, count, sides) => {
    const capacity: BinderCapacity = { grid: 3, pages };

    const foundCount = spreadCount(capacity);

    expect(foundCount).toBe(count);
    expect(spreadPages(capacity, foundCount - 1)).toEqual(sides);
  });

  it.each([
    null,
    { grid: 5, pages: 3 },
    { grid: '4', pages: 3 },
    { grid: 4, pages: '3' },
    { grid: 4, pages: 0 },
    { grid: 4, pages: 2.5 },
    { grid: 4, pages: 201 },
  ])('rejects invalid capacity %j', (capacity) => {
    expect(isBinderCapacity(capacity)).toBe(false);
  });

  it.each([
    { grid: 2, pages: 1 },
    { grid: 3, pages: 40 },
    { grid: 4, pages: 200 },
  ])('accepts valid capacity %j', (capacity) => {
    expect(isBinderCapacity(capacity)).toBe(true);
  });

  it('cannot create a binder with no pages', () => {
    expect(() => emptyBinder({ grid: 3, pages: 0 })).toThrow(RangeError);
  });

  it.each([
    { page: 0, position: 0 },
    { page: 3, position: 0 },
    { page: 1.5, position: 0 },
    { page: 1, position: -1 },
    { page: 1, position: 4 },
    { page: 1, position: 0.5 },
  ])('refuses a slot address %j outside a two-page 2×2 binder', (address) => {
    const binder = emptyBinder({ grid: 2, pages: 2 });

    expect(() => slotAt(binder, address)).toThrow(RangeError);
  });
});

describe('resizing a binder', () => {
  it.each([2, 4] as const)('keeps the same page and numbered pocket with %i columns', (grid) => {
    const address = { page: 3, position: 2 };
    const before = place(emptyBinder(), address, darkMagicianCopy);

    const outcome = resizeBinder(before, { grid, pages: 5 });

    if (outcome.kind !== 'resized') throw new Error('Expected the binder capacity to change');
    expect(slotAt(outcome.binder, address)).toBe(darkMagicianCopy);
    expect(slotAt(outcome.binder, { page: 2, position: 2 })).toBe(null);
  });

  it.each([
    [
      { grid: 3, pages: 2 },
      { page: 3, position: 0 },
    ],
    [
      { grid: 2, pages: 4 },
      { page: 4, position: 4 },
    ],
  ] as const)('refuses %j when it would remove the occupied pocket %j', (capacity, address) => {
    const before = place(emptyBinder(), address, darkMagicianCopy);

    const outcome = resizeBinder(before, capacity);

    expect(outcome).toEqual({ kind: 'occupied', address });
    expect(slotAt(before, address)).toBe(darkMagicianCopy);
  });
});

describe('place', () => {
  it('puts the copy in the chosen slot of the chosen page', () => {
    const binder = place(emptyBinder(), { page: 3, position: 5 }, darkMagicianCopy);

    expect(pageSlots(binder, 3)[5]).toBe(darkMagicianCopy);
  });

  it('leaves the same position on other pages empty', () => {
    const binder = place(emptyBinder(), { page: 3, position: 5 }, darkMagicianCopy);

    expect(pageSlots(binder, 2)[5]).toBeNull();
  });

  it('does not change the binder it was given', () => {
    const before = emptyBinder();

    place(before, { page: 1, position: 0 }, darkMagicianCopy);

    expect(pageSlots(before, 1)[0]).toBeNull();
  });
});

describe('remove', () => {
  it('empties the slot', () => {
    const filled = place(emptyBinder(), { page: 2, position: 4 }, darkMagicianCopy);

    const binder = remove(filled, { page: 2, position: 4 });

    expect(pageSlots(binder, 2)[4]).toBeNull();
  });
});

describe('changeCondition', () => {
  it("keeps the copy's printing and changes only its condition", () => {
    const filled = place(emptyBinder(), { page: 2, position: 4 }, darkMagicianCopy);

    const binder = changeCondition(filled, { page: 2, position: 4 }, 'Heavily Played');

    expect(pageSlots(binder, 2)[4]).toEqual({
      ...darkMagicianCopy,
      condition: 'Heavily Played',
    });
  });

  it('leaves an empty slot empty', () => {
    const binder = changeCondition(emptyBinder(), { page: 2, position: 4 }, 'Damaged');

    expect(pageSlots(binder, 2)[4]).toBeNull();
  });
});

describe('sameSlot', () => {
  it('matches two addresses of the same page and position', () => {
    const same = sameSlot({ page: 2, position: 4 }, { page: 2, position: 4 });

    expect(same).toBe(true);
  });

  it('tells apart the same position on another page', () => {
    const same = sameSlot({ page: 2, position: 4 }, { page: 3, position: 4 });

    expect(same).toBe(false);
  });

  it('tells apart another position on the same page', () => {
    const same = sameSlot({ page: 2, position: 4 }, { page: 2, position: 5 });

    expect(same).toBe(false);
  });
});

describe('moveCopy', () => {
  const playedCopy: Copy = {
    card: darkMagician,
    printing: darkMagician.printings[1],
    condition: 'Lightly Played',
  };
  const potOfGreedCopy: Copy = {
    card: potOfGreed,
    printing: potOfGreed.printings[0],
    condition: 'Near Mint',
  };

  it('moves a copy with its printing and condition into an empty slot and empties its source', () => {
    const filled = place(emptyBinder(), { page: 2, position: 4 }, playedCopy);

    const move = moveCopy(filled, { page: 2, position: 4 }, { page: 3, position: 1 }, playedCopy);

    expect(move).toEqual({
      kind: 'moved',
      binder: place(emptyBinder(), { page: 3, position: 1 }, playedCopy),
    });
  });

  it('refuses a copy that is no longer in the source slot', () => {
    const filled = place(emptyBinder(), { page: 2, position: 4 }, playedCopy);

    const move = moveCopy(
      filled,
      { page: 2, position: 4 },
      { page: 3, position: 1 },
      { ...playedCopy, condition: 'Damaged' },
    );

    expect(move).toEqual({ kind: 'refused' });
  });

  it('swaps with the copy in a filled destination and names it', () => {
    const filled = place(
      place(emptyBinder(), { page: 2, position: 4 }, playedCopy),
      { page: 3, position: 1 },
      potOfGreedCopy,
    );

    const move = moveCopy(filled, { page: 2, position: 4 }, { page: 3, position: 1 }, playedCopy);

    expect(move).toEqual({
      kind: 'swapped',
      binder: place(
        place(emptyBinder(), { page: 2, position: 4 }, potOfGreedCopy),
        { page: 3, position: 1 },
        playedCopy,
      ),
      displaced: potOfGreedCopy,
    });
  });

  it("refuses a drop on the copy's own slot", () => {
    const filled = place(emptyBinder(), { page: 2, position: 4 }, playedCopy);

    const move = moveCopy(filled, { page: 2, position: 4 }, { page: 2, position: 4 }, playedCopy);

    expect(move).toEqual({ kind: 'refused' });
  });
});

describe('removeCopy', () => {
  it('empties the slot that still holds the copy', () => {
    const filled = place(emptyBinder(), { page: 2, position: 4 }, darkMagicianCopy);

    const removal = removeCopy(filled, { page: 2, position: 4 }, darkMagicianCopy);

    expect(removal).toEqual({ kind: 'removed', binder: emptyBinder() });
  });

  it('refuses a copy that is no longer in the slot', () => {
    const filled = place(emptyBinder(), { page: 2, position: 4 }, darkMagicianCopy);

    const removal = removeCopy(
      filled,
      { page: 2, position: 4 },
      {
        ...darkMagicianCopy,
        condition: 'Damaged',
      },
    );

    expect(removal).toEqual({ kind: 'refused' });
  });

  it('refuses an empty slot', () => {
    const removal = removeCopy(emptyBinder(), { page: 2, position: 4 }, darkMagicianCopy);

    expect(removal).toEqual({ kind: 'refused' });
  });
});

describe('duplicateBinderContents', () => {
  it('gives the duplicate copies that removing from the source refuses', () => {
    const source = place(emptyBinder(), { page: 2, position: 4 }, darkMagicianCopy);
    const duplicated = slotAt(duplicateBinderContents(source), { page: 2, position: 4 });
    if (!duplicated) throw new Error('Expected the duplicate to hold a copy on page 2, slot 5');

    const removal = removeCopy(source, { page: 2, position: 4 }, duplicated);

    expect(removal).toEqual({ kind: 'refused' });
  });

  it('files the same printing and condition at the same slot, in the same capacity', () => {
    const source = place(
      emptyBinder({ grid: 2, pages: 2 }),
      { page: 2, position: 1 },
      darkMagicianCopy,
    );

    const duplicate = duplicateBinderContents(source);

    expect(duplicate).toEqual(source);
  });
});

describe('placeRun', () => {
  const [sphinx, sentinel, knight, idol, guardian] = lostMillennium.map((card): Copy => ({
    card,
    printing: card.printings[0],
    condition: 'Near Mint',
  }));

  it('fills page 1 slots 1 and 2 in the given order from page 1, slot 1', () => {
    const run = placeRun(emptyBinder(), { page: 1, position: 0 }, [sentinel, idol]);

    if (run.kind !== 'placed') throw new Error('Expected both copies to be placed');
    expect(run.filled).toEqual([
      { page: 1, position: 0 },
      { page: 1, position: 1 },
    ]);
    expect(pageSlots(run.binder, 1).slice(0, 3)).toEqual([sentinel, idol, null]);
  });

  it('skips a filled slot 6 when starting from slot 5 and keeps its copy', () => {
    const before = place(emptyBinder(), { page: 1, position: 5 }, darkMagicianCopy);

    const run = placeRun(before, { page: 1, position: 4 }, [sentinel, idol]);

    if (run.kind !== 'placed') throw new Error('Expected both copies to be placed');
    expect(run.filled).toEqual([
      { page: 1, position: 4 },
      { page: 1, position: 6 },
    ]);
    expect(pageSlots(run.binder, 1).slice(4, 7)).toEqual([sentinel, darkMagicianCopy, idol]);
  });

  it('continues onto page 2 slot 1 after page 1 slot 9', () => {
    const run = placeRun(emptyBinder(), { page: 1, position: 7 }, [sentinel, knight, idol]);

    if (run.kind !== 'placed') throw new Error('Expected all three copies to be placed');
    expect(run.filled).toEqual([
      { page: 1, position: 7 },
      { page: 1, position: 8 },
      { page: 2, position: 0 },
    ]);
    expect(slotAt(run.binder, { page: 2, position: 0 })).toBe(idol);
  });

  it('never writes a slot before the start', () => {
    const run = placeRun(emptyBinder(), { page: 2, position: 3 }, [sentinel]);

    if (run.kind !== 'placed') throw new Error('Expected the copy to be placed');
    expect(run.binder.slots.slice(0, 12)).toEqual(Array(12).fill(null));
  });

  it('refuses five copies in a one-page 2×2 binder and reports its 4 empty slots', () => {
    const before = emptyBinder({ grid: 2, pages: 1 });

    const run = placeRun(before, { page: 1, position: 0 }, [
      sphinx,
      sentinel,
      knight,
      idol,
      guardian,
    ]);

    expect(run).toEqual({ kind: 'refused', emptySlots: 4 });
    expect(before.slots).toEqual([null, null, null, null]);
  });

  it('counts only the empty slots from the start when refusing', () => {
    const before = place(emptyBinder({ grid: 2, pages: 1 }), { page: 1, position: 2 }, sphinx);

    const run = placeRun(before, { page: 1, position: 1 }, [sentinel, knight, idol]);

    expect(run).toEqual({ kind: 'refused', emptySlots: 2 });
  });

  it('skips a filled start slot and never replaces its copy', () => {
    const before = place(emptyBinder(), { page: 1, position: 4 }, darkMagicianCopy);

    const run = placeRun(before, { page: 1, position: 4 }, [sentinel]);

    if (run.kind !== 'placed') throw new Error('Expected the copy to be placed');
    expect(run.filled).toEqual([{ page: 1, position: 5 }]);
    expect(slotAt(run.binder, { page: 1, position: 4 })).toBe(darkMagicianCopy);
  });
});

describe('clearBinder', () => {
  const [sphinx, sentinel, knight] = lostMillennium.map((card): Copy => ({
    card,
    printing: card.printings[0],
    condition: 'Near Mint',
  }));
  /** A 2×2 binder of three pages with copies in page 1 slots 1 and 4 and page 2 slot 2. */
  const threeCopiesOverTwoPages = () =>
    place(
      place(
        place(emptyBinder({ grid: 2, pages: 3 }), { page: 1, position: 0 }, sphinx),
        { page: 1, position: 3 },
        sentinel,
      ),
      { page: 2, position: 1 },
      knight,
    );

  it('empties every slot and keeps the 2×2, three-page capacity', () => {
    const clearing = clearBinder(threeCopiesOverTwoPages());

    if (clearing.kind !== 'cleared') throw new Error('Expected the three copies to be cleared');
    expect(clearing.binder).toEqual({
      capacity: { grid: 2, pages: 3 },
      slots: Array(12).fill(null),
    });
  });

  it('reports the three emptied slots with their copies in slot order', () => {
    const clearing = clearBinder(threeCopiesOverTwoPages());

    if (clearing.kind !== 'cleared') throw new Error('Expected the three copies to be cleared');
    expect(clearing.emptied).toEqual([
      { address: { page: 1, position: 0 }, copy: sphinx },
      { address: { page: 1, position: 3 }, copy: sentinel },
      { address: { page: 2, position: 1 }, copy: knight },
    ]);
  });

  it('has nothing to clear in an empty binder', () => {
    const clearing = clearBinder(emptyBinder({ grid: 2, pages: 1 }));

    expect(clearing).toEqual({ kind: 'nothing-to-clear' });
  });
});

describe('clearSlots', () => {
  const [sphinx, sentinel, knight] = lostMillennium.map((card): Copy => ({
    card,
    printing: card.printings[0],
    condition: 'Near Mint',
  }));
  /** A 2×2 binder of two pages with copies in page 1 slots 1 and 4 and page 2 slot 2. */
  const threeCopiesOverTwoPages = () =>
    place(
      place(
        place(emptyBinder({ grid: 2, pages: 2 }), { page: 1, position: 0 }, sphinx),
        { page: 1, position: 3 },
        sentinel,
      ),
      { page: 2, position: 1 },
      knight,
    );

  it('empties only the given filled slots and keeps the other copy', () => {
    const clearing = clearSlots(threeCopiesOverTwoPages(), [
      { page: 2, position: 1 },
      { page: 1, position: 0 },
    ]);

    if (clearing.kind !== 'cleared') throw new Error('Expected two copies to be cleared');
    expect(clearing.binder).toEqual({
      capacity: { grid: 2, pages: 2 },
      slots: [null, null, null, sentinel, null, null, null, null],
    });
  });

  it('reports the emptied slots with their copies in slot order', () => {
    const clearing = clearSlots(threeCopiesOverTwoPages(), [
      { page: 2, position: 1 },
      { page: 1, position: 0 },
    ]);

    if (clearing.kind !== 'cleared') throw new Error('Expected two copies to be cleared');
    expect(clearing.emptied).toEqual([
      { address: { page: 1, position: 0 }, copy: sphinx },
      { address: { page: 2, position: 1 }, copy: knight },
    ]);
  });

  it('ignores an empty slot and a slot given twice', () => {
    const clearing = clearSlots(threeCopiesOverTwoPages(), [
      { page: 1, position: 3 },
      { page: 1, position: 1 },
      { page: 1, position: 3 },
    ]);

    if (clearing.kind !== 'cleared') throw new Error('Expected one copy to be cleared');
    expect(clearing.emptied).toEqual([{ address: { page: 1, position: 3 }, copy: sentinel }]);
  });

  it('has nothing to clear when every given slot is empty', () => {
    const clearing = clearSlots(threeCopiesOverTwoPages(), [
      { page: 1, position: 1 },
      { page: 2, position: 0 },
    ]);

    expect(clearing).toEqual({ kind: 'nothing-to-clear' });
  });

  it('has nothing to clear when no slot is given', () => {
    const clearing = clearSlots(threeCopiesOverTwoPages(), []);

    expect(clearing).toEqual({ kind: 'nothing-to-clear' });
  });
});

describe('sortSlots', () => {
  const pot = framedCopy('Pot of Greed', 'Spell', 'Spell Card');
  const magician = framedCopy('Dark Magician', 'Monster', 'Normal Monster');
  const effectA = framedCopy('A', 'Monster', 'Effect Monster', 'Damaged');
  const trap = framedCopy('T', 'Trap', 'Trap Card');
  const normalB = framedCopy('B', 'Monster', 'Normal Monster');
  const effectC = framedCopy('C', 'Monster', 'Effect Monster');
  const byDefaultFrameOrder = (copy: Copy) => FRAMES.indexOf(frameOf(copy.card));

  /** A 3×3 binder of two pages: Pot, Dark Magician, A, T and B on page 1 slots 1–5, C on page 2 slot 1. */
  const mixedFrames = (): Binder => ({
    capacity: { grid: 3, pages: 2 },
    // prettier-ignore
    slots: [
      pot, magician, effectA, trap, normalB, null, null, null, null,
      effectC, null, null, null, null, null, null, null, null,
    ],
  });

  /** Every filled slot but Dark Magician's, out of binder order, with the empty page 2 slot 2 and page 1 slot 1 twice. */
  const addresses = [
    { page: 2, position: 0 },
    { page: 1, position: 0 },
    { page: 2, position: 1 },
    { page: 1, position: 2 },
    { page: 1, position: 3 },
    { page: 1, position: 4 },
    { page: 1, position: 0 },
  ];

  it('orders the given copies by rank in their own slots and keeps the others', () => {
    const sorted = sortSlots(mixedFrames(), addresses, byDefaultFrameOrder);

    expect(sorted.slots.slice(0, 11)).toEqual([
      normalB,
      magician,
      effectA,
      effectC,
      pot,
      null,
      null,
      null,
      null,
      trap,
      null,
    ]);
  });

  it('moves the same copy objects, with their condition', () => {
    const sorted = sortSlots(mixedFrames(), addresses, byDefaultFrameOrder);

    expect(slotAt(sorted, { page: 1, position: 2 })).toBe(effectA);
  });

  it('returns the binder itself when the copies are already in order', () => {
    const binder = sortSlots(mixedFrames(), addresses, byDefaultFrameOrder);

    expect(sortSlots(binder, addresses, byDefaultFrameOrder)).toBe(binder);
  });
});

describe('copyCount', () => {
  it('counts the three filed copies of a binder', () => {
    const binder = place(
      place(
        place(emptyBinder(), { page: 1, position: 0 }, darkMagicianCopy),
        { page: 1, position: 8 },
        darkMagicianCopy,
      ),
      { page: 40, position: 8 },
      darkMagicianCopy,
    );

    expect(copyCount(binder)).toBe(3);
  });

  it('counts no copies in an empty binder', () => {
    expect(copyCount(emptyBinder())).toBe(0);
  });
});

describe('moveEmptyPagesBack', () => {
  /** A binder whose every slot on `pages` holds its own copy of Dark Magician, so each copy can be told apart. */
  const withFilledPages = (capacity: BinderCapacity, pages: readonly number[]): Binder =>
    pages.reduce(
      (binder, page) =>
        Array.from({ length: capacity.grid * capacity.grid }).reduce<Binder>(
          (filling, _, position) => place(filling, { page, position }, { ...darkMagicianCopy }),
          binder,
        ),
      emptyBinder(capacity),
    );
  const pagesFrom = (first: number, last: number) =>
    Array.from({ length: last - first + 1 }, (_, index) => first + index);
  const fortyPages = { grid: 3, pages: 40 } as const;
  /** 40 pages of 3×3 with pages 1 and 2 empty and pages 3–40 full. */
  const firstTwoPagesCleared = () => withFilledPages(fortyPages, pagesFrom(3, 40));

  const moved = (binder: Binder) => {
    const move = moveEmptyPagesBack(binder);
    if (move.kind !== 'moved') throw new Error('Expected empty pages to move to the back');
    return move;
  };

  it('puts the copy from page 3, slot 1 on page 1, slot 1', () => {
    const before = firstTwoPagesCleared();

    const { binder } = moved(before);

    expect(slotAt(binder, { page: 1, position: 0 })).toBe(slotAt(before, { page: 3, position: 0 }));
  });

  it('puts the copy from page 40, slot 9 on page 38, slot 9', () => {
    const before = firstTwoPagesCleared();

    const { binder } = moved(before);

    expect(slotAt(binder, { page: 38, position: 8 })).toBe(
      slotAt(before, { page: 40, position: 8 }),
    );
  });

  it('leaves pages 39 and 40 empty at the back', () => {
    const { binder } = moved(firstTwoPagesCleared());

    expect([...pageSlots(binder, 39), ...pageSlots(binder, 40)]).toEqual(Array(18).fill(null));
  });

  it('keeps the 40-page 3×3 capacity and all 342 copies', () => {
    const { binder } = moved(firstTwoPagesCleared());

    expect({ capacity: binder.capacity, copies: copyCount(binder) }).toEqual({
      capacity: { grid: 3, pages: 40 },
      copies: 342,
    });
  });

  it('reports 2 empty pages moved and 38 filled pages', () => {
    const move = moved(firstTwoPagesCleared());

    expect({ moved: move.moved, filled: move.filled }).toEqual({ moved: 2, filled: 38 });
  });

  it('closes a gap at page 5 too, keeping the filled pages in order', () => {
    const before = withFilledPages({ grid: 2, pages: 8 }, [3, 4, 6, 7, 8]);
    const firstSlots = (binder: Binder, pages: readonly number[]) =>
      pages.map((page) => slotAt(binder, { page, position: 0 }));

    const { binder } = moved(before);

    const sources = firstSlots(before, [3, 4, 6, 7, 8]);
    expect(firstSlots(binder, [1, 2, 3, 4, 5]).map((copy) => sources.indexOf(copy))).toEqual([
      0, 1, 2, 3, 4,
    ]);
  });

  it('leaves the last three pages empty after closing gaps at pages 1, 2, and 5', () => {
    const before = withFilledPages({ grid: 2, pages: 8 }, [3, 4, 6, 7, 8]);

    const { binder } = moved(before);

    expect([...pageSlots(binder, 6), ...pageSlots(binder, 7), ...pageSlots(binder, 8)]).toEqual(
      Array(12).fill(null),
    );
  });

  it('keeps a lone copy of a partly filled page in its own slot', () => {
    const before = place(
      emptyBinder({ grid: 2, pages: 2 }),
      { page: 2, position: 3 },
      darkMagicianCopy,
    );

    const { binder } = moved(before);

    expect(binder.slots).toEqual([null, null, null, darkMagicianCopy, null, null, null, null]);
  });

  it('counts only the empty pages before the last filled page as moved', () => {
    const move = moved(withFilledPages(fortyPages, pagesFrom(3, 38)));

    expect({ moved: move.moved, filled: move.filled }).toEqual({ moved: 2, filled: 36 });
  });

  it('has nothing to move in an empty binder', () => {
    const move = moveEmptyPagesBack(emptyBinder(fortyPages));

    expect(move).toEqual({ kind: 'nothing-to-move' });
  });

  it('has nothing to move in a full binder', () => {
    const move = moveEmptyPagesBack(withFilledPages({ grid: 2, pages: 3 }, [1, 2, 3]));

    expect(move).toEqual({ kind: 'nothing-to-move' });
  });

  it('has nothing to move when every empty page is already at the back', () => {
    const move = moveEmptyPagesBack(withFilledPages(fortyPages, pagesFrom(1, 10)));

    expect(move).toEqual({ kind: 'nothing-to-move' });
  });
});

describe('compactBinder', () => {
  // Each copy is in its own condition, so a swap or a clone of one fails the checks below.
  const copyA: Copy = { ...darkMagicianCopy, condition: 'Near Mint' };
  const copyB: Copy = { ...darkMagicianCopy, condition: 'Lightly Played' };
  const copyC: Copy = { ...darkMagicianCopy, condition: 'Moderately Played' };
  const twoByTwo = { grid: 2, pages: 3 } as const;
  /** 2×2 grid, 3 pages: A in page 1 slot 2, B in page 1 slot 4, C in page 2 slot 3. */
  const scattered = () =>
    place(
      place(
        place(emptyBinder(twoByTwo), { page: 1, position: 1 }, copyA),
        { page: 1, position: 3 },
        copyB,
      ),
      { page: 2, position: 2 },
      copyC,
    );
  /** 2×2 grid, 3 pages: A, an empty slot, B, C on page 1. */
  const oneGapAfterA = () =>
    place(
      place(
        place(emptyBinder(twoByTwo), { page: 1, position: 0 }, copyA),
        { page: 1, position: 2 },
        copyB,
      ),
      { page: 1, position: 3 },
      copyC,
    );

  const compacted = (binder: Binder) => {
    const compaction = compactBinder(binder);
    if (compaction.kind !== 'compacted') throw new Error('Expected the binder to compact');
    return compaction;
  };

  it('fills page 1 slots 1–3 with A, B, C and leaves every other slot empty', () => {
    const { binder } = compacted(scattered());

    expect(binder.slots).toEqual([
      copyA,
      copyB,
      copyC,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it('reports 3 moved and 3 copies, the last on page 1, slot 3', () => {
    const { moved, copies, last } = compacted(scattered());

    expect({ moved, copies, last }).toEqual({
      moved: 3,
      copies: 3,
      last: { page: 1, position: 2 },
    });
  });

  it('keeps the 2×2, 3-page capacity and the very same copies in order', () => {
    const sources = [copyA, copyB, copyC];

    const { binder } = compacted(scattered());

    expect({
      capacity: binder.capacity,
      copies: copyCount(binder),
      sources: [
        slotAt(binder, { page: 1, position: 0 }),
        slotAt(binder, { page: 1, position: 1 }),
        slotAt(binder, { page: 1, position: 2 }),
      ].map((copy) => sources.findIndex((source) => source === copy)),
    }).toEqual({
      capacity: { grid: 2, pages: 3 },
      copies: 3,
      sources: [0, 1, 2],
    });
  });

  it('keeps A in page 1, slot 1 and shifts B and C back one slot', () => {
    const { binder } = compacted(oneGapAfterA());

    expect([
      slotAt(binder, { page: 1, position: 0 }),
      slotAt(binder, { page: 1, position: 1 }),
      slotAt(binder, { page: 1, position: 2 }),
      slotAt(binder, { page: 1, position: 3 }),
    ]).toEqual([copyA, copyB, copyC, null]);
  });

  it('counts only B and C as moved when A is already in place', () => {
    const { moved, copies } = compacted(oneGapAfterA());

    expect({ moved, copies }).toEqual({ moved: 2, copies: 3 });
  });

  it('keeps the very same copy objects when shifting B and C back', () => {
    const { binder } = compacted(oneGapAfterA());

    expect(slotAt(binder, { page: 1, position: 2 })).toBe(copyC);
  });

  it('keeps the capacity and copy count when shifting B and C back', () => {
    const { binder } = compacted(oneGapAfterA());

    expect({ capacity: binder.capacity, copies: copyCount(binder) }).toEqual({
      capacity: { grid: 2, pages: 3 },
      copies: 3,
    });
  });

  it('has nothing to compact in an empty binder', () => {
    const compaction = compactBinder(emptyBinder(twoByTwo));

    expect(compaction).toEqual({ kind: 'nothing-to-compact' });
  });

  it('has nothing to compact in a full binder', () => {
    const full = { ...emptyBinder({ grid: 2, pages: 1 }), slots: [copyA, copyB, copyC, copyA] };

    const compaction = compactBinder(full);

    expect(compaction).toEqual({ kind: 'nothing-to-compact' });
  });

  it('has nothing to compact when the copies already fill the first slots', () => {
    const packed = place(
      place(emptyBinder(twoByTwo), { page: 1, position: 0 }, copyA),
      { page: 1, position: 1 },
      copyB,
    );

    const compaction = compactBinder(packed);

    expect(compaction).toEqual({ kind: 'nothing-to-compact' });
  });
});
