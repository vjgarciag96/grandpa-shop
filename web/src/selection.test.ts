// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { emptyBinder, place, remove, type Copy } from './binder';
import {
  countSelected,
  isSelected,
  pruned,
  selectionPress,
  toggled,
  type Selection,
} from './selection';
import { darkMagician, potOfGreed } from './test/fakeCatalogue';

const magician: Copy = {
  card: darkMagician,
  printing: darkMagician.printings[0],
  condition: 'Near Mint',
};
const pot: Copy = {
  card: potOfGreed,
  printing: potOfGreed.printings[0],
  condition: 'Lightly Played',
};

const page1Slot1 = { page: 1, position: 0 };
const page1Slot2 = { page: 1, position: 1 };
const page2Slot4 = { page: 2, position: 3 };

/** A 2×2 binder of two pages holding a copy in page 1 slot 1 and page 2 slot 4; page 1 slot 2 is empty. */
const twoCopies = () =>
  place(place(emptyBinder({ grid: 2, pages: 2 }), page1Slot1, magician), page2Slot4, pot);

describe('toggled', () => {
  it('adds a filled pocket that is not selected', () => {
    const selection = toggled([page1Slot1], twoCopies(), page2Slot4);

    expect(selection).toEqual([page1Slot1, page2Slot4]);
  });

  it('takes out a filled pocket that is selected', () => {
    const selection = toggled([page1Slot1, page2Slot4], twoCopies(), { page: 1, position: 0 });

    expect(selection).toEqual([page2Slot4]);
  });

  it('returns the same selection for an empty pocket', () => {
    const before: Selection = [page1Slot1];

    const selection = toggled(before, twoCopies(), page1Slot2);

    expect(selection).toBe(before);
  });
});

describe('isSelected', () => {
  it('finds a selected pocket by its page and slot', () => {
    expect(isSelected([page2Slot4], { page: 2, position: 3 })).toBe(true);
  });

  it('does not find a pocket on another page at the same slot', () => {
    expect(isSelected([page2Slot4], { page: 1, position: 3 })).toBe(false);
  });
});

describe('pruned', () => {
  it('drops a selected pocket that has been emptied', () => {
    const binder = remove(twoCopies(), page2Slot4);

    const selection = pruned([page1Slot1, page2Slot4], binder);

    expect(selection).toEqual([page1Slot1]);
  });

  it('returns the same selection when every selected pocket is still filled', () => {
    const before: Selection = [page1Slot1, page2Slot4];

    const selection = pruned(before, twoCopies());

    expect(selection).toBe(before);
  });
});

describe('countSelected', () => {
  it('counts the two selected filled pockets', () => {
    expect(countSelected([page1Slot1, page2Slot4], twoCopies())).toBe(2);
  });

  it('leaves out a selected pocket that has been emptied', () => {
    const binder = remove(twoCopies(), page1Slot1);

    expect(countSelected([page1Slot1, page2Slot4], binder)).toBe(1);
  });
});

describe('selectionPress', () => {
  it.each([
    { selecting: true, filled: true, modifier: false, kind: 'toggle' },
    { selecting: true, filled: true, modifier: true, kind: 'toggle' },
    { selecting: true, filled: false, modifier: false, kind: 'ignore' },
    { selecting: true, filled: false, modifier: true, kind: 'ignore' },
    { selecting: false, filled: true, modifier: true, kind: 'start' },
    { selecting: false, filled: false, modifier: true, kind: 'ignore' },
    { selecting: false, filled: true, modifier: false, kind: 'pass' },
    { selecting: false, filled: false, modifier: false, kind: 'pass' },
  ])(
    'is $kind for a press with selecting $selecting, filled $filled, modifier $modifier',
    ({ selecting, filled, modifier, kind }) => {
      expect(selectionPress(selecting, filled, modifier)).toEqual({ kind });
    },
  );
});
