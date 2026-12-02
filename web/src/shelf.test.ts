// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { changeCondition, emptyBinder, pageSlots, place, slotAt, type Binder } from './binder';
import {
  addBinder,
  closeBinder,
  duplicateBinder,
  initialShelf,
  lastOpenedBinder,
  nameForDuplicate,
  openBinder,
  replaceOpenBinder,
  type Shelf,
} from './shelf';
import { darkMagician, potOfGreed } from './test/fakeCatalogue';

/** Binder 1 then Trades, a 2×2 binder of one page, with Trades open. */
function addedShelf(): Shelf {
  const added = addBinder(initialShelf(), 'Trades', { grid: 2, pages: 1 });
  if (added.kind !== 'added') throw new Error('Expected the Trades binder to open');
  return added.shelf;
}

describe('a binder shelf', () => {
  it('shows the shelf with no binder marked as last opened on a first visit', () => {
    const shelf = initialShelf();

    expect(shelf.showing).toEqual({ kind: 'shelf', lastOpened: null });
  });

  it('opens a named empty binder after the first binder', () => {
    const shelf = initialShelf();

    const added = addBinder(shelf, '  Trades  ');

    expect(added).toMatchObject({
      kind: 'added',
      shelf: {
        showing: { kind: 'binder', index: 1 },
        binders: [{ name: 'Binder 1' }, { name: 'Trades' }],
      },
    });
    if (added.kind !== 'added') throw new Error('Expected the Trades binder to open');
    expect(pageSlots(added.shelf.binders[1].binder, 1)).toEqual(Array(9).fill(null));
  });

  it.each([
    ['   ', 'blank-name'],
    ['  Binder 1  ', 'duplicate-name'],
  ])('refuses the name %j without adding a binder', (name, kind) => {
    const shelf = initialShelf();

    const added = addBinder(shelf, name);

    expect(added).toEqual({ kind });
  });

  it('opens the binder at the chosen shelf position', () => {
    const shelf = closeBinder(addedShelf());

    const opened = openBinder(shelf, 1);

    expect(opened.showing).toEqual({ kind: 'binder', index: 1 });
  });

  it('leaves the shelf unchanged when the requested shelf position is absent', () => {
    const shelf = initialShelf();

    const opened = openBinder(shelf, 1);

    expect(opened).toBe(shelf);
  });

  it('marks a closed binder as the one opened last', () => {
    const shelf = addedShelf();

    const closed = closeBinder(shelf);

    expect(closed.showing).toEqual({ kind: 'shelf', lastOpened: 1 });
  });

  it('changes no binder while the shelf itself is shown', () => {
    const shelf = initialShelf();

    const replaced = replaceOpenBinder(shelf, emptyBinder({ grid: 2, pages: 1 }));

    expect(replaced).toBe(shelf);
  });

  it('replaces the contents of the open binder and leaves the others', () => {
    const shelf = addedShelf();
    const next = emptyBinder({ grid: 4, pages: 1 });

    const replaced = replaceOpenBinder(shelf, next);

    expect(replaced.binders.map(({ binder }) => binder)).toEqual([shelf.binders[0].binder, next]);
  });

  it('marks the binder put back as last opened while the shelf is shown', () => {
    const shelf = closeBinder(addedShelf());

    const lastOpened = lastOpenedBinder(shelf);

    expect(lastOpened).toBe(1);
  });

  it('marks no binder as last opened while a binder is open', () => {
    const shelf = addedShelf();

    const lastOpened = lastOpenedBinder(shelf);

    expect(lastOpened).toBeNull();
  });
});

/** Binder 1, a 4×4 binder of 12 pages holding Dark Magician LOB-EN005 on page 1 slots 1 and 2 (the second Damaged)
 * and Pot of Greed on page 12, slot 16. */
function binderOfThreeCopies(): Binder {
  const lob = { card: darkMagician, printing: darkMagician.printings[0] };
  const binder = emptyBinder({ grid: 4, pages: 12 });
  const withFirst = place(binder, { page: 1, position: 0 }, { ...lob, condition: 'Near Mint' });
  const withSecond = place(withFirst, { page: 1, position: 1 }, { ...lob, condition: 'Damaged' });
  return place(
    withSecond,
    { page: 12, position: 15 },
    { card: potOfGreed, printing: potOfGreed.printings[0], condition: 'Near Mint' },
  );
}

/** A shelf of the named binders, each empty unless it is Binder 1, which holds three copies. */
function shelfOf(...names: string[]): Shelf {
  return {
    binders: names.map((name) => ({
      name,
      binder: name === 'Binder 1' ? binderOfThreeCopies() : emptyBinder(),
    })),
    showing: { kind: 'binder', index: 0 },
  };
}

/** Each slot's printing and condition, or null when it is empty. */
const filing = (binder: Binder) =>
  binder.slots.map((copy) => copy && { printing: copy.printing, condition: copy.condition });

function duplicatedAsTrades(): Shelf {
  const duplicated = duplicateBinder(shelfOf('Binder 1'), 0, 'Trades');
  if (duplicated.kind !== 'added') throw new Error('Expected Trades to be added');
  return duplicated.shelf;
}

describe('duplicating a binder', () => {
  it('adds the duplicate after the last binder', () => {
    const shelf = duplicatedAsTrades();

    expect(shelf.binders.map(({ name }) => name)).toEqual(['Binder 1', 'Trades']);
  });

  it('opens the duplicate', () => {
    const shelf = duplicatedAsTrades();

    expect(shelf.showing).toEqual({ kind: 'binder', index: 1 });
  });

  it('gives the duplicate the 4 × 4 grid and 12 pages of the source', () => {
    const shelf = duplicatedAsTrades();

    expect(shelf.binders[1].binder.capacity).toEqual({ grid: 4, pages: 12 });
  });

  it('files the same printing and condition, or nothing, in each of the 192 slots', () => {
    const shelf = duplicatedAsTrades();

    const trades = filing(shelf.binders[1].binder);

    expect(trades).toHaveLength(192);
    expect(trades).toEqual(filing(binderOfThreeCopies()));
  });

  it('trims the name of the duplicate', () => {
    const duplicated = duplicateBinder(shelfOf('Binder 1'), 0, '  Trades  ');

    expect(duplicated).toMatchObject({
      kind: 'added',
      shelf: { binders: [{}, { name: 'Trades' }] },
    });
  });

  it.each([
    ['  ', 'blank-name'],
    ['Binder 1', 'duplicate-name'],
  ])('refuses the name %j without adding a binder', (name, kind) => {
    const duplicated = duplicateBinder(shelfOf('Binder 1'), 0, name);

    expect(duplicated).toEqual({ kind });
  });

  it('refuses a source off the shelf', () => {
    const shelf = shelfOf('Binder 1');

    const duplicating = () => duplicateBinder(shelf, 1, 'Trades');

    expect(duplicating).toThrow(RangeError);
  });

  it('leaves the source copy in Near Mint when the duplicate copy becomes Damaged', () => {
    const shelf = duplicatedAsTrades();
    const damaged = changeCondition(shelf.binders[1].binder, { page: 1, position: 0 }, 'Damaged');

    const changed = replaceOpenBinder(shelf, damaged);

    expect(slotAt(changed.binders[0].binder, { page: 1, position: 0 })?.condition).toBe(
      'Near Mint',
    );
  });
});

describe('the name suggested for a duplicate', () => {
  it.each([
    [['Binder 1'], 'Binder 1', 'Binder 1 (2)'],
    [['Binder 1', 'Binder 1 (2)'], 'Binder 1', 'Binder 1 (3)'],
    [['Binder 1', 'Binder 1 (2)'], 'Binder 1 (2)', 'Binder 1 (3)'],
    [['Trades (2)'], 'Trades (2)', 'Trades (3)'],
    [['Binder 1', 'Binder 1 (3)'], 'Binder 1', 'Binder 1 (2)'],
    [['Binder 1', 'Binder 1 (2)', 'Binder 1 (3)'], 'Binder 1', 'Binder 1 (4)'],
  ])('on a shelf of %j, duplicating %j suggests %j', (names, source, suggestion) => {
    const shelf = shelfOf(...names);

    const suggested = nameForDuplicate(shelf, source);

    expect(suggested).toBe(suggestion);
  });
});
