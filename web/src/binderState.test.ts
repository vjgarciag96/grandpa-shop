// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { emptyBinder, place, slotAt, type Binder, type Copy } from './binder';
import {
  binderInteraction,
  changeConditionAt,
  clearBinderAt,
  clearSelectedAt,
  compactBinderAt,
  moveAt,
  moveEmptyPagesBackAt,
  placeAt,
  placeRunAt,
  removeAt,
  restoredAt,
  selectAll,
  selectPage,
  sortSelectedAt,
  startSelecting,
  stopSelecting,
  toggleSelected,
} from './binderState';
import { moved, FRAMES } from './cardFrame';
import type { SetPrinting } from './catalogue';
import { darkMagician, lostMillennium, potOfGreed } from './test/fakeCatalogue';
import { framedCopy } from './test/framedCopy';

const binderState = (binder: Binder) => ({ binder, ...binderInteraction() });

const first = { page: 1, position: 0 };
const second = { page: 1, position: 1 };
const magician: Copy = {
  card: darkMagician,
  printing: darkMagician.printings[1],
  condition: 'Lightly Played',
};
const pot: Copy = {
  card: potOfGreed,
  printing: potOfGreed.printings[0],
  condition: 'Near Mint',
};

it('files a Near Mint replacement and names the previous printing', () => {
  const before = binderState(place(emptyBinder(), first, magician));

  const after = placeAt(before, first, pot.card, pot.printing);

  expect(slotAt(after.binder, first)).toEqual(pot);
  expect(after.announcement.text).toBe('Placed LOB-EN119 in page 1, slot 1, replacing SDY-006.');
});

it('swaps the copies and clears a catalogue target on the source pocket', () => {
  const filled = place(place(emptyBinder(), first, magician), second, pot);
  const before = {
    ...binderState(filled),
    aim: { kind: 'target' as const, address: first },
  };

  const after = moveAt(before, second, first, magician);

  expect([slotAt(after.binder, first), slotAt(after.binder, second)]).toEqual([pot, magician]);
  expect(after.aim).toBeNull();
  expect(after.moveAnnouncement.text).toBe(
    'Swapped SDY-006 to page 1, slot 2 and LOB-EN119 to page 1, slot 1.',
  );
});

it('keeps a catalogue target when the copy is dragged out of its pocket', () => {
  const aim = { kind: 'target' as const, address: first };
  const before = { ...binderState(place(emptyBinder(), first, magician)), aim };

  const after = removeAt(before, first, magician);

  expect(slotAt(after.binder, first)).toBeNull();
  expect(after.aim).toEqual(aim);
  expect(after.moveAnnouncement.text).toBe('Removed SDY-006 from page 1, slot 1.');
});

const [sphinx, sentinel, knight, idol, guardian] = lostMillennium.map((card): SetPrinting => ({
  card,
  printing: card.printings[0],
}));

it('files a Near Mint copy of each listed printing, clears the target, and announces the run', () => {
  const before = {
    ...binderState(emptyBinder()),
    aim: { kind: 'target' as const, address: first },
  };

  const after = placeRunAt(before, first, [sentinel, idol]);

  expect([slotAt(after.binder, first), slotAt(after.binder, second)]).toEqual([
    { ...sentinel, condition: 'Near Mint' },
    { ...idol, condition: 'Near Mint' },
  ]);
  expect(after.aim).toBeNull();
  expect(after.announcement.text).toBe('Placed 2 printings from page 1, slot 1 to page 1, slot 2.');
});

it('lets go of a held printing after a run', () => {
  const before = {
    ...binderState(emptyBinder()),
    aim: { kind: 'holding' as const, ...knight },
  };

  const after = placeRunAt(before, first, [sentinel, idol]);

  expect(after.aim).toBeNull();
});

it('announces a run of one printing as a single placement', () => {
  const after = placeRunAt(binderState(emptyBinder()), first, [sentinel]);

  expect(after.announcement.text).toBe('Placed TLM-EN002 in page 1, slot 1.');
});

it('keeps the binder and the held printing when too few slots follow, and says so', () => {
  const small = emptyBinder({ grid: 2, pages: 1 });
  const aim = { kind: 'holding' as const, ...knight };
  const before = { ...binderState(small), aim };

  const after = placeRunAt(before, first, [sphinx, sentinel, knight, idol, guardian]);

  expect(after.binder).toBe(small);
  expect(after.aim).toBe(aim);
  expect(after.announcement.text).toBe(
    'Only 4 empty slots from page 1, slot 1 to the end of the binder; 5 printings are listed.',
  );
});

it('names a single empty slot when refusing a run', () => {
  const small = emptyBinder({ grid: 2, pages: 1 });
  const before = binderState(small);

  const after = placeRunAt(before, { page: 1, position: 3 }, [sentinel, idol]);

  expect(after.announcement.text).toBe(
    'Only 1 empty slot from page 1, slot 4 to the end of the binder; 2 printings are listed.',
  );
});

it('says there are no empty slots when refusing a run of one printing', () => {
  const full = place(emptyBinder({ grid: 2, pages: 1 }), { page: 1, position: 3 }, pot);

  const after = placeRunAt(binderState(full), { page: 1, position: 3 }, [sentinel]);

  expect(after.announcement.text).toBe(
    'No empty slots from page 1, slot 4 to the end of the binder; 1 printing is listed.',
  );
});

it('changes nothing for a run of no printings', () => {
  const before = binderState(emptyBinder());

  const after = placeRunAt(before, first, []);

  expect(after).toBe(before);
});

it('empties the binder and announces the two cleared copies', () => {
  const before = binderState(
    place(place(emptyBinder(), first, magician), { page: 2, position: 0 }, pot),
  );

  const after = clearBinderAt(before);

  expect(after.binder).toEqual(emptyBinder());
  expect(after.moveAnnouncement.text).toBe('Cleared 2 copies from the binder.');
});

it('names the printing when clearing a binder of one copy', () => {
  const before = binderState(place(emptyBinder(), first, magician));

  const after = clearBinderAt(before);

  expect(after.moveAnnouncement.text).toBe('Removed SDY-006 from page 1, slot 1.');
});

it('changes nothing when clearing an empty binder', () => {
  const before = binderState(emptyBinder());

  const after = clearBinderAt(before);

  expect(after).toBe(before);
});

it('keeps a catalogue target on a cleared pocket, now empty', () => {
  const aim = { kind: 'target' as const, address: first };
  const before = { ...binderState(place(emptyBinder(), first, magician)), aim };

  const after = clearBinderAt(before);

  expect(after.aim).toEqual(aim);
});

const onPage3 = { page: 3, position: 0 };
const onPage4 = { page: 4, position: 4 };
/** Pages 1 and 2 empty, Dark Magician on page 3 slot 1, Pot of Greed on page 4 slot 5. */
const afterTwoEmptyPages = () => place(place(emptyBinder(), onPage3, magician), onPage4, pot);

it('moves the filled pages up and announces the two empty pages moved back', () => {
  const before = binderState(afterTwoEmptyPages());

  const after = moveEmptyPagesBackAt(before);

  expect(after.binder).toEqual(
    place(place(emptyBinder(), first, magician), { page: 2, position: 4 }, pot),
  );
  expect(after.moveAnnouncement.text).toBe(
    'Moved 2 empty pages to the back. Pages with copies are now 1–2.',
  );
});

it('announces one empty page moved back in front of the only page with copies', () => {
  const before = binderState(place(emptyBinder(), { page: 2, position: 0 }, magician));

  const after = moveEmptyPagesBackAt(before);

  expect(after.moveAnnouncement.text).toBe(
    'Moved 1 empty page to the back. The page with copies is now page 1.',
  );
});

it('drops a catalogue target when moving empty pages back, since its pocket holds other content', () => {
  const before = {
    ...binderState(afterTwoEmptyPages()),
    aim: { kind: 'target' as const, address: first },
  };

  const after = moveEmptyPagesBackAt(before);

  expect(after.aim).toBeNull();
});

it('keeps a held printing when moving empty pages back', () => {
  const aim = { kind: 'holding' as const, card: potOfGreed, printing: potOfGreed.printings[0] };
  const before = { ...binderState(afterTwoEmptyPages()), aim };

  const after = moveEmptyPagesBackAt(before);

  expect(after.aim).toBe(aim);
});

it('changes nothing when no empty page sits before a page with copies', () => {
  const before = binderState(place(emptyBinder(), first, magician));

  const after = moveEmptyPagesBackAt(before);

  expect(after).toBe(before);
});

/** Dark Magician in page 1 slot 1, Pot of Greed in page 1 slot 3, Dark Magician in page 2 slot 2. */
const withGapAfterFirst = () =>
  place(
    place(place(emptyBinder(), first, magician), { page: 1, position: 2 }, pot),
    { page: 2, position: 1 },
    magician,
  );

it('shifts the copies after the gap back to fill page 1, slots 1–3', () => {
  const before = binderState(withGapAfterFirst());

  const after = compactBinderAt(before);

  expect(after.binder).toEqual(
    place(
      place(place(emptyBinder(), first, magician), second, pot),
      { page: 1, position: 2 },
      magician,
    ),
  );
});

it('announces the 2 copies moved up and the slots the copies now fill', () => {
  const before = binderState(withGapAfterFirst());

  const after = compactBinderAt(before);

  expect(after.moveAnnouncement.text).toBe(
    'Moved 2 copies up to close the gaps. Copies now fill page 1, slot 1 to page 1, slot 3.',
  );
});

it('announces a lone copy moved up to page 1, slot 1', () => {
  const before = binderState(place(emptyBinder(), onPage3, magician));

  const after = compactBinderAt(before);

  expect(after.moveAnnouncement.text).toBe(
    'Moved 1 copy up to close the gaps. The copy is now in page 1, slot 1.',
  );
});

it('drops a catalogue target when compacting, since its pocket holds other content', () => {
  const before = {
    ...binderState(withGapAfterFirst()),
    aim: { kind: 'target' as const, address: second },
  };

  const after = compactBinderAt(before);

  expect(after.aim).toBeNull();
});

it('keeps a held printing when compacting', () => {
  const aim = { kind: 'holding' as const, card: potOfGreed, printing: potOfGreed.printings[0] };
  const before = { ...binderState(withGapAfterFirst()), aim };

  const after = compactBinderAt(before);

  expect(after.aim).toBe(aim);
});

it('changes nothing when the copies already fill the first slots', () => {
  const before = binderState(place(place(emptyBinder(), first, magician), second, pot));

  const after = compactBinderAt(before);

  expect(after).toBe(before);
});

const third = { page: 1, position: 2 };
const onPage2 = { page: 2, position: 1 };

/** Dark Magician in page 1 slots 1 and 3, Pot of Greed in page 2 slot 2; page 1 slot 2 is empty. */
const threeCopies = () =>
  place(place(place(emptyBinder(), first, magician), third, magician), onPage2, pot);

it('starts selecting with nothing selected', () => {
  const after = startSelecting(binderState(threeCopies()));

  expect(after.selection).toEqual([]);
});

it('starts selecting with the pocket that was Ctrl- or Cmd-pressed', () => {
  const after = startSelecting(binderState(threeCopies()), third);

  expect(after.selection).toEqual([third]);
});

it('drops a held printing when selecting starts', () => {
  const before = {
    ...binderState(threeCopies()),
    aim: { kind: 'holding' as const, card: pot.card, printing: pot.printing },
  };

  const after = startSelecting(before);

  expect(after.aim).toBeNull();
});

it('silences the catalogue when selecting starts', () => {
  const before = binderState(threeCopies());
  const placed = placeAt(before, second, pot.card, pot.printing);

  const after = startSelecting(placed);

  expect(after.announcement.text).toBe('');
});

it('adds a filled pocket to the selection', () => {
  const before = { ...binderState(threeCopies()), selection: [first] };

  const after = toggleSelected(before, onPage2);

  expect(after.selection).toEqual([first, onPage2]);
});

it('changes nothing when toggling a pocket while not selecting', () => {
  const before = binderState(threeCopies());

  const after = toggleSelected(before, first);

  expect(after).toBe(before);
});

it('changes nothing when toggling an empty pocket', () => {
  const before = { ...binderState(threeCopies()), selection: [first] };

  const after = toggleSelected(before, second);

  expect(after).toBe(before);
});

it('stops selecting and forgets the selection', () => {
  const before = { ...binderState(threeCopies()), selection: [first, third] };

  const after = stopSelecting(before);

  expect(after.selection).toBeNull();
});

it('empties exactly the selected pockets', () => {
  const before = { ...binderState(threeCopies()), selection: [first, onPage2] };

  const after = clearSelectedAt(before);

  expect([
    slotAt(after.binder, first),
    slotAt(after.binder, third),
    slotAt(after.binder, onPage2),
  ]).toEqual([null, magician, null]);
});

it('announces the three cleared copies', () => {
  const before = { ...binderState(threeCopies()), selection: [onPage2, first, third] };

  const after = clearSelectedAt(before);

  expect(after.moveAnnouncement.text).toBe('Cleared 3 copies.');
});

it('names the printing when clearing one selected copy', () => {
  const before = { ...binderState(threeCopies()), selection: [onPage2] };

  const after = clearSelectedAt(before);

  expect(after.moveAnnouncement.text).toBe('Removed LOB-EN119 from page 2, slot 2.');
});

it('keeps selecting with nothing selected after a clear', () => {
  const before = { ...binderState(threeCopies()), selection: [first, onPage2] };

  const after = clearSelectedAt(before);

  expect(after.selection).toEqual([]);
});

it('changes nothing when clearing with nothing selected', () => {
  const before = { ...binderState(threeCopies()), selection: [] };

  const after = clearSelectedAt(before);

  expect(after).toBe(before);
});

it('changes nothing when clearing while not selecting', () => {
  const before = binderState(threeCopies());

  const after = clearSelectedAt(before);

  expect(after).toBe(before);
});

it('adds every copy on the page to the selection', () => {
  const before = { ...binderState(threeCopies()), selection: [onPage2] };

  const after = selectPage(before, 1);

  expect(after.selection).toEqual([onPage2, first, third]);
});

it('changes nothing when every copy on the page is already selected', () => {
  const before = { ...binderState(threeCopies()), selection: [third, first] };

  const after = selectPage(before, 1);

  expect(after).toBe(before);
});

it('changes nothing when selecting a page while not selecting', () => {
  const before = binderState(threeCopies());

  const after = selectPage(before, 1);

  expect(after).toBe(before);
});

it('adds every copy of the binder to an empty selection', () => {
  const before = { ...binderState(threeCopies()), selection: [] };

  const after = selectAll(before);

  expect(after.selection).toEqual([first, third, onPage2]);
});

it('selects all without changing the binder, the aim, or the announcements', () => {
  const before = {
    ...binderState(threeCopies()),
    aim: { kind: 'target', address: second } as const,
    moveAnnouncement: { text: 'Cleared 2 copies.', count: 3 },
    announcement: { text: 'Placed LOB-EN119 in page 1, slot 1.', count: 5 },
    selection: [],
  };

  const after = selectAll(before);

  expect({ ...after, selection: before.selection }).toEqual(before);
});

it('changes nothing when selecting all with every copy already selected', () => {
  const before = { ...binderState(threeCopies()), selection: [onPage2, first, third] };

  const after = selectAll(before);

  expect(after).toBe(before);
});

it('changes nothing when selecting all while not selecting', () => {
  const before = binderState(threeCopies());

  const after = selectAll(before);

  expect(after).toBe(before);
});

it('empties only the page whose copies were selected by page', () => {
  const before = selectPage({ ...binderState(threeCopies()), selection: [] }, 1);

  const after = clearSelectedAt(before);

  expect([
    slotAt(after.binder, first),
    slotAt(after.binder, third),
    slotAt(after.binder, onPage2),
  ]).toEqual([null, null, pot]);
});

it('announces the two cleared copies as their page', () => {
  const before = { ...binderState(threeCopies()), selection: [third, first] };

  const after = clearSelectedAt(before);

  expect(after.moveAnnouncement.text).toBe('Cleared 2 copies from page 1.');
});

it('names the printing when clearing the one copy on a page', () => {
  const before = selectPage({ ...binderState(threeCopies()), selection: [] }, 2);

  const after = clearSelectedAt(before);

  expect(after.moveAnnouncement.text).toBe('Removed LOB-EN119 from page 2, slot 2.');
});

it('announces two of the three copies on a page as copies', () => {
  const before = {
    ...binderState(place(threeCopies(), second, pot)),
    selection: [third, second],
  };

  const after = clearSelectedAt(before);

  expect(after.moveAnnouncement.text).toBe('Cleared 2 copies.');
});

it('sets the condition and announces it', () => {
  const before = binderState(place(emptyBinder(), first, pot));

  const after = changeConditionAt(before, first, 'Lightly Played');

  expect([slotAt(after.binder, first)?.condition, after.moveAnnouncement.text]).toEqual([
    'Lightly Played',
    'Changed LOB-EN119 in page 1, slot 1 to Lightly Played.',
  ]);
});

it('changes nothing when the condition is the same', () => {
  const before = binderState(place(emptyBinder(), first, pot));

  const after = changeConditionAt(before, first, 'Near Mint');

  expect(after).toBe(before);
});

it('changes nothing when changing the condition of an empty pocket', () => {
  const before = binderState(emptyBinder());

  const after = changeConditionAt(before, first, 'Lightly Played');

  expect(after).toBe(before);
});

describe('restoring an earlier binder', () => {
  const before = place(emptyBinder(), first, magician);
  const message = 'Removed SDY-006 from page 1, slot 1.';
  const nowFilled = place(place(emptyBinder(), first, magician), second, pot);

  it('puts back the earlier binder and announces what it undid', () => {
    const after = restoredAt(binderState(emptyBinder()), before, message);

    expect([after.binder, after.moveAnnouncement.text]).toEqual([
      before,
      'Undid: Removed SDY-006 from page 1, slot 1.',
    ]);
  });

  it('silences the catalogue, whose last word was about the change taken back', () => {
    const current = {
      ...binderState(nowFilled),
      announcement: { text: 'Placed SDY-006 in page 1, slot 2.', count: 3 },
    };

    const after = restoredAt(current, before, message);

    expect(after.announcement.text).toBe('');
  });

  it('keeps selecting with only the selected pockets still filled, reselecting none', () => {
    const current = { ...binderState(nowFilled), selection: [second] };

    const after = restoredAt(current, emptyBinder(), message);

    expect(after.selection).toEqual([]);
  });

  it('keeps the selected pockets that are still filled', () => {
    const current = { ...binderState(nowFilled), selection: [first, second] };

    const after = restoredAt(current, before, message);

    expect(after.selection).toEqual([first]);
  });

  it('drops a catalogue target whose pocket now holds something else', () => {
    const current = {
      ...binderState(emptyBinder()),
      aim: { kind: 'target' as const, address: first },
    };

    const after = restoredAt(current, before, message);

    expect(after.aim).toBeNull();
  });

  it('keeps a catalogue target whose pocket is unchanged', () => {
    const aim = { kind: 'target' as const, address: first };
    const current = { ...binderState(nowFilled), aim };

    const after = restoredAt(current, before, message);

    expect(after.aim).toBe(aim);
  });

  it('keeps a held printing', () => {
    const aim = { kind: 'holding' as const, ...knight };
    const current = { ...binderState(emptyBinder()), aim };

    const after = restoredAt(current, before, message);

    expect(after.aim).toBe(aim);
  });
});

describe('sorting the selection by frame', () => {
  const spell = framedCopy('Pot of Greed', 'Spell', 'Spell Card');
  const normal = framedCopy('Dark Magician', 'Monster', 'Normal Monster');
  const effectA = framedCopy('A', 'Monster', 'Effect Monster', 'Damaged');
  const trap = framedCopy('T', 'Trap', 'Trap Card');
  const normalB = framedCopy('B', 'Monster', 'Normal Monster');
  const effectC = framedCopy('C', 'Monster', 'Effect Monster');
  /** Trap first, then the rest in default order. */
  const trapFirst = ['Trap', ...FRAMES.slice(0, 9)] as const;

  /** A 3×3 binder of two pages: Spell, Normal, A, T and B on page 1 slots 1–5, C on page 2 slot 1. */
  const mixedFrames = (): Binder => ({
    capacity: { grid: 3, pages: 2 },
    // prettier-ignore
    slots: [
      spell, normal, effectA, trap, normalB, null, null, null, null,
      effectC, null, null, null, null, null, null, null, null,
    ],
  });

  /** Every copy but the Normal Dark Magician on page 1 slot 2, chosen out of binder order. */
  const fiveSelected = () => ({
    ...binderState(mixedFrames()),
    selection: [
      { page: 2, position: 0 },
      { page: 1, position: 0 },
      { page: 1, position: 2 },
      { page: 1, position: 3 },
      { page: 1, position: 4 },
    ],
  });

  it('orders the selected copies by the given frame order in their own pockets', () => {
    const after = sortSelectedAt(fiveSelected(), trapFirst);

    expect(after.binder.slots.slice(0, 10)).toEqual([
      trap,
      normal,
      normalB,
      effectA,
      effectC,
      null,
      null,
      null,
      null,
      spell,
    ]);
  });

  it('keeps the same selection', () => {
    const before = fiveSelected();

    const after = sortSelectedAt(before, trapFirst);

    expect(after.selection).toBe(before.selection);
  });

  it('announces how many copies it sorted', () => {
    const after = sortSelectedAt(fiveSelected(), trapFirst);

    expect(after.moveAnnouncement.text).toBe('Sorted 5 copies.');
  });

  it('says the copies are already in order when the sort would move none', () => {
    const sorted = sortSelectedAt(fiveSelected(), trapFirst);

    const after = sortSelectedAt(sorted, trapFirst);

    expect(after.moveAnnouncement.text).toBe('The selected copies are already in this order.');
  });

  it('keeps the same binder when the sort would move no copy', () => {
    const sorted = sortSelectedAt(fiveSelected(), trapFirst);

    const after = sortSelectedAt(sorted, trapFirst);

    expect(after.binder).toBe(sorted.binder);
  });

  it('changes nothing with one selected copy', () => {
    const before = { ...binderState(mixedFrames()), selection: [{ page: 1, position: 3 }] };

    expect(sortSelectedAt(before, trapFirst)).toBe(before);
  });

  it('changes nothing while not selecting', () => {
    const before = binderState(mixedFrames());

    expect(sortSelectedAt(before, moved(FRAMES, 'Trap', 'up'))).toBe(before);
  });
});
