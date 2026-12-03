// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { copyCount, emptyBinder, place, slotAt, type Binder, type Copy } from './binder';
import {
  changeConditionAt,
  clearBinderAt,
  compactBinderAt,
  moveAt,
  placeAt,
  placeRunAt,
  removeAt,
  type BinderState,
} from './binderState';
import type { SetPrinting } from './catalogue';
import {
  canUndo,
  initialDesk,
  isUndoKey,
  resetWorkspace,
  undoneDesk,
  updatedDesk,
  type DeskState,
} from './desk';
import { silenced } from './announcement';
import { closeBinder, initialShelf, openBinder, openedBinder } from './shelf';
import { lostMillennium } from './test/fakeCatalogue';

const first = { page: 1, position: 0 };
const second = { page: 1, position: 1 };
const [sphinx, sentinel] = lostMillennium.map((card): SetPrinting => ({
  card,
  printing: card.printings[0],
}));
const sphinxCopy: Copy = { ...sphinx, condition: 'Near Mint' };
const sentinelCopy: Copy = { ...sentinel, condition: 'Near Mint' };

/** A desk with Binder 1, holding `binder`, open. */
const deskWith = (binder: Binder = emptyBinder()): DeskState =>
  initialDesk(openBinder(initialShelf(binder), 0));

const openBinderOf = (desk: DeskState) => openedBinder(desk.shelf)?.binder;

const placeSphinx = (state: BinderState) => placeAt(state, first, sphinx.card, sphinx.printing);

/** A desk on which `count` copies of TLM-EN001 were placed one at a time, in slot order from page 1, slot 1. */
function deskAfterPlacing(count: number): DeskState {
  const slots = Array.from({ length: count }, (_, index) => ({
    page: Math.floor(index / 9) + 1,
    position: index % 9,
  }));
  return slots.reduce(
    (desk, address) =>
      updatedDesk(desk, (state) => placeAt(state, address, sphinx.card, sphinx.printing)),
    deskWith(emptyBinder({ grid: 3, pages: 40 })),
  );
}

describe("a desk's history", () => {
  it('records no step when only the aim changes', () => {
    const desk = deskWith();

    const after = updatedDesk(desk, (state) => ({
      ...state,
      aim: { kind: 'target', address: first },
    }));

    expect(after.history).toEqual([]);
  });

  it('records no step when the catalogue is silenced', () => {
    const desk = deskWith();

    const after = updatedDesk(desk, (state) => ({
      ...state,
      announcement: silenced(state.announcement),
    }));

    expect(after.history).toEqual([]);
  });

  it('records no step when Place all is refused for too little room', () => {
    const desk = deskWith(emptyBinder({ grid: 2, pages: 1 }));

    const after = updatedDesk(desk, (state) =>
      placeRunAt(state, first, [sphinx, sentinel, sphinx, sentinel, sphinx]),
    );

    expect(after.history).toEqual([]);
  });

  it('records one step named by its announcement for a placement', () => {
    const before = emptyBinder();

    const after = updatedDesk(deskWith(before), placeSphinx);

    expect(after.history).toEqual([
      { binder: before, message: 'Placed TLM-EN001 in page 1, slot 1.' },
    ]);
  });

  it('records one step for a whole Place all run', () => {
    const after = updatedDesk(deskWith(), (state) => placeRunAt(state, first, [sphinx, sentinel]));

    expect(after.history.map((step) => step.message)).toEqual([
      'Placed 2 printings from page 1, slot 1 to page 1, slot 2.',
    ]);
  });

  it('records one step for a swap', () => {
    const filled = place(place(emptyBinder(), first, sphinxCopy), second, sentinelCopy);

    const after = updatedDesk(deskWith(filled), (state) =>
      moveAt(state, second, first, sphinxCopy),
    );

    expect(after.history.map((step) => step.message)).toEqual([
      'Swapped TLM-EN001 to page 1, slot 2 and TLM-EN002 to page 1, slot 1.',
    ]);
  });

  it('records one step for clearing the binder', () => {
    const filled = place(place(emptyBinder(), first, sphinxCopy), second, sentinelCopy);

    const after = updatedDesk(deskWith(filled), clearBinderAt);

    expect(after.history.map((step) => step.message)).toEqual([
      'Cleared 2 copies from the binder.',
    ]);
  });

  it('records one step for compacting the binder', () => {
    const gapped = place(
      place(emptyBinder(), first, sphinxCopy),
      { page: 2, position: 0 },
      sentinelCopy,
    );

    const after = updatedDesk(deskWith(gapped), compactBinderAt);

    expect(after.history.map((step) => step.message)).toEqual([
      'Moved 1 copy up to close the gaps. Copies now fill page 1, slot 1 to page 1, slot 2.',
    ]);
  });

  it('names a condition change by its announcement', () => {
    const filled = place(emptyBinder(), first, sphinxCopy);

    const after = updatedDesk(deskWith(filled), (state) =>
      changeConditionAt(state, first, 'Lightly Played'),
    );

    expect(after.history.map((step) => step.message)).toEqual([
      'Changed TLM-EN001 in page 1, slot 1 to Lightly Played.',
    ]);
  });

  it("names the detail's Remove by its announcement", () => {
    const filled = place(emptyBinder(), first, sphinxCopy);

    const after = updatedDesk(deskWith(filled), (state) => removeAt(state, first, sphinxCopy));

    expect(after.history.map((step) => step.message)).toEqual([
      'Removed TLM-EN001 from page 1, slot 1.',
    ]);
  });

  it('keeps the latest 100 steps, dropping the oldest', () => {
    const desk = deskAfterPlacing(101);

    expect([desk.history.length, copyCount(desk.history[0].binder)]).toEqual([100, 1]);
  });

  it('is emptied when the workspace resets', () => {
    const desk = updatedDesk(deskWith(), placeSphinx);

    const after = resetWorkspace(desk, closeBinder(desk.shelf));

    expect(canUndo(after)).toBe(false);
  });
});

describe('undoing on a desk', () => {
  it('returns the same desk when there is nothing to undo', () => {
    const desk = deskWith();

    const after = undoneDesk(desk);

    expect(after).toBe(desk);
  });

  it('puts back the binder from before the last change', () => {
    const before = emptyBinder();
    const desk = updatedDesk(deskWith(before), placeSphinx);

    const after = undoneDesk(desk);

    expect(openBinderOf(after)).toBe(before);
  });

  it('announces the change it took back', () => {
    const desk = updatedDesk(deskWith(), placeSphinx);

    const after = undoneDesk(desk);

    expect(after.interaction.moveAnnouncement.text).toBe(
      'Undid: Placed TLM-EN001 in page 1, slot 1.',
    );
  });

  it('takes back only the last of two changes', () => {
    const desk = updatedDesk(updatedDesk(deskWith(), placeSphinx), (state) =>
      placeAt(state, second, sentinel.card, sentinel.printing),
    );

    const after = undoneDesk(desk);

    expect([slotAt(openBinderOf(after)!, first), slotAt(openBinderOf(after)!, second)]).toEqual([
      sphinxCopy,
      null,
    ]);
  });

  it('has nothing left to undo after taking back the only change', () => {
    const desk = updatedDesk(deskWith(), placeSphinx);

    const after = undoneDesk(desk);

    expect(canUndo(after)).toBe(false);
  });

  it('puts back the exact binder with its gap after compacting', () => {
    const before = place(
      place(emptyBinder(), first, sphinxCopy),
      { page: 2, position: 0 },
      sentinelCopy,
    );
    const desk = updatedDesk(deskWith(before), compactBinderAt);

    const after = undoneDesk(desk);

    expect(openBinderOf(after)).toBe(before);
  });

  it('announces the compacting it took back', () => {
    const before = place(
      place(emptyBinder(), first, sphinxCopy),
      { page: 2, position: 0 },
      sentinelCopy,
    );
    const desk = updatedDesk(deskWith(before), compactBinderAt);

    const after = undoneDesk(desk);

    expect(after.interaction.moveAnnouncement.text).toBe(
      'Undid: Moved 1 copy up to close the gaps. Copies now fill page 1, slot 1 to page 1, slot 2.',
    );
  });

  it('records no step for the undo itself', () => {
    const desk = updatedDesk(updatedDesk(deskWith(), placeSphinx), placeSphinx);

    const after = undoneDesk(desk);

    expect(after.history.map((step) => step.message)).toEqual([
      'Placed TLM-EN001 in page 1, slot 1.',
    ]);
  });
});

describe('the undo key', () => {
  const press = { key: 'z', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };

  it('is Ctrl+Z', () => {
    expect(isUndoKey({ ...press, ctrlKey: true })).toBe(true);
  });

  it('is Cmd+Z', () => {
    expect(isUndoKey({ ...press, metaKey: true })).toBe(true);
  });

  it('is Ctrl+Z with Caps Lock on', () => {
    expect(isUndoKey({ ...press, key: 'Z', ctrlKey: true })).toBe(true);
  });

  it('is Cmd+Z with Caps Lock on', () => {
    expect(isUndoKey({ ...press, key: 'Z', metaKey: true })).toBe(true);
  });

  it('is not Ctrl+Shift+Z', () => {
    expect(isUndoKey({ ...press, key: 'Z', ctrlKey: true, shiftKey: true })).toBe(false);
  });

  it('is not Ctrl+Alt+Z', () => {
    expect(isUndoKey({ ...press, ctrlKey: true, altKey: true })).toBe(false);
  });

  it('is not a plain z', () => {
    expect(isUndoKey(press)).toBe(false);
  });
});
