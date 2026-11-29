// @vitest-environment node
import { expect, it } from 'vitest';
import { emptyBinder, place, slotAt, type Binder, type Copy } from './binder';
import {
  binderInteraction,
  clearBinderAt,
  clearSelectedAt,
  moveAt,
  placeAt,
  placeRunAt,
  removeAt,
  selectPage,
  startSelecting,
  stopSelecting,
  toggleSelected,
} from './binderState';
import type { SetPrinting } from './catalogue';
import { darkMagician, lostMillennium, potOfGreed } from './test/fakeCatalogue';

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
