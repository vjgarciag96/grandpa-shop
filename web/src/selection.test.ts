// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { emptyBinder, place, remove, type Copy } from './binder';
import {
  countSelected,
  isSelectAllKey,
  isSelected,
  clearScope,
  pruned,
  selectionPress,
  spreadChoices,
  toggled,
  withAll,
  withPage,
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

const page1Slot3 = { page: 1, position: 2 };

/**
 * A 2×2 binder of three pages: Dark Magician in page 1 slots 1 and 3, Pot of Greed in page 2 slot 4, and page 1
 * slot 2 and all of page 3 empty.
 */
const threeCopiesOverThreePages = () =>
  place(
    place(place(emptyBinder({ grid: 2, pages: 3 }), page1Slot1, magician), page1Slot3, magician),
    page2Slot4,
    pot,
  );

describe('withPage', () => {
  it("adds only the page's filled pockets, in slot order", () => {
    const selection = withPage([page2Slot4], threeCopiesOverThreePages(), 1);

    expect(selection).toEqual([page2Slot4, page1Slot1, page1Slot3]);
  });

  it('keeps a pocket of the page that is already selected, without repeating it', () => {
    const selection = withPage([page1Slot3], threeCopiesOverThreePages(), 1);

    expect(selection).toEqual([page1Slot3, page1Slot1]);
  });

  it('returns the same selection when every copy on the page is already selected', () => {
    const before: Selection = [page1Slot1, page1Slot3];

    const selection = withPage(before, threeCopiesOverThreePages(), 1);

    expect(selection).toBe(before);
  });

  it('returns the same selection for a page with no copies', () => {
    const before: Selection = [page1Slot1];

    const selection = withPage(before, threeCopiesOverThreePages(), 3);

    expect(selection).toBe(before);
  });
});

const page1Slot5 = { page: 1, position: 4 };
const page2Slot1 = { page: 2, position: 0 };
const page3Slot9 = { page: 3, position: 8 };

/** A 3×3 binder of three pages holding copies in page 1 slots 2 and 5, page 2 slot 1, and page 3 slot 9. */
const fourCopiesOverThreePages = () =>
  place(
    place(
      place(place(emptyBinder({ grid: 3, pages: 3 }), page1Slot2, magician), page1Slot5, pot),
      page2Slot1,
      magician,
    ),
    page3Slot9,
    pot,
  );

describe('withAll', () => {
  it('adds every filled pocket of the binder after those selected, in binder order', () => {
    const selection = withAll([page2Slot1], fourCopiesOverThreePages());

    expect(selection).toEqual([page2Slot1, page1Slot2, page1Slot5, page3Slot9]);
  });

  it('returns the same selection when every copy is already selected', () => {
    const before: Selection = [page3Slot9, page1Slot2, page2Slot1, page1Slot5];

    const selection = withAll(before, fourCopiesOverThreePages());

    expect(selection).toBe(before);
  });

  it('returns the same empty selection for an empty binder', () => {
    const before: Selection = [];

    const selection = withAll(before, emptyBinder({ grid: 3, pages: 3 }));

    expect(selection).toBe(before);
  });
});

describe('clearScope', () => {
  it('is the page when exactly its copies are selected', () => {
    expect(clearScope([page1Slot3, page1Slot1], threeCopiesOverThreePages())).toEqual({
      kind: 'page',
      page: 1,
    });
  });

  it('is the page when its one copy is selected', () => {
    expect(clearScope([page2Slot4], threeCopiesOverThreePages())).toEqual({
      kind: 'page',
      page: 2,
    });
  });

  it('is copies for part of a page', () => {
    expect(clearScope([page1Slot3], threeCopiesOverThreePages())).toEqual({ kind: 'copies' });
  });

  it('is copies for a whole page and a copy on another', () => {
    expect(clearScope([page1Slot1, page1Slot3, page2Slot4], threeCopiesOverThreePages())).toEqual({
      kind: 'copies',
    });
  });

  it('is copies with nothing selected', () => {
    expect(clearScope([], threeCopiesOverThreePages())).toEqual({ kind: 'copies' });
  });

  it('leaves out a selected pocket that has been emptied', () => {
    const binder = remove(threeCopiesOverThreePages(), page2Slot4);

    expect(clearScope([page1Slot1, page1Slot3, page2Slot4], binder)).toEqual({
      kind: 'page',
      page: 1,
    });
  });
});

describe('spreadChoices', () => {
  it('offers page 1 alone on the first spread', () => {
    expect(spreadChoices(threeCopiesOverThreePages(), 0)).toEqual([{ page: 1, hasCopies: true }]);
  });

  it('offers the left and right pages, marking the one without copies', () => {
    expect(spreadChoices(threeCopiesOverThreePages(), 1)).toEqual([
      { page: 2, hasCopies: true },
      { page: 3, hasCopies: false },
    ]);
  });

  it('offers the last page alone when it is a left page', () => {
    const binder = emptyBinder({ grid: 4, pages: 4 });

    expect(spreadChoices(binder, 2)).toEqual([{ page: 4, hasCopies: false }]);
  });
});

describe('the select all key', () => {
  const press = { key: 'a', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };

  it('is Ctrl+A', () => {
    expect(isSelectAllKey({ ...press, ctrlKey: true })).toBe(true);
  });

  it('is Cmd+A with Caps Lock on', () => {
    expect(isSelectAllKey({ ...press, key: 'A', metaKey: true })).toBe(true);
  });

  it('is not Ctrl+Shift+A', () => {
    expect(isSelectAllKey({ ...press, key: 'A', ctrlKey: true, shiftKey: true })).toBe(false);
  });

  it('is not Ctrl+Alt+A', () => {
    expect(isSelectAllKey({ ...press, ctrlKey: true, altKey: true })).toBe(false);
  });

  it('is not Ctrl+Z', () => {
    expect(isSelectAllKey({ ...press, key: 'z', ctrlKey: true })).toBe(false);
  });
});
