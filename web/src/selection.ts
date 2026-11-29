import { pageSlots, sameSlot, slotAt, type Binder, type SlotAddress } from './binder';

/** The filled pockets chosen to clear together, in the order they were chosen. Never saved. */
export type Selection = readonly SlotAddress[];

/** What a press on a pocket means for selecting; 'pass' hands it on to the catalogue aim's rules. */
export type SelectionPress =
  | { readonly kind: 'toggle' }
  | { readonly kind: 'start' }
  | { readonly kind: 'ignore' }
  | { readonly kind: 'pass' };

/**
 * While selecting, a filled pocket toggles and an empty one does nothing. Otherwise a Ctrl- or Cmd-press on a filled
 * pocket starts selecting with it, one on an empty pocket does nothing, and a plain press passes on.
 */
export function selectionPress(
  selecting: boolean,
  filled: boolean,
  modifier: boolean,
): SelectionPress {
  if (selecting) return filled ? { kind: 'toggle' } : { kind: 'ignore' };
  if (modifier) return filled ? { kind: 'start' } : { kind: 'ignore' };
  return { kind: 'pass' };
}

/** Adds or takes out the pocket at `address`. An empty pocket can't be selected, so it returns `selection`. */
export function toggled(selection: Selection, binder: Binder, address: SlotAddress): Selection {
  if (slotAt(binder, address) === null) return selection;
  return isSelected(selection, address)
    ? selection.filter((selected) => !sameSlot(selected, address))
    : [...selection, address];
}

export function isSelected(selection: Selection, address: SlotAddress): boolean {
  return selection.some((selected) => sameSlot(selected, address));
}

/** Drops the selected pockets that are no longer filled; `selection` itself when none is. */
export function pruned(selection: Selection, binder: Binder): Selection {
  const filled = selection.filter((address) => slotAt(binder, address) !== null);
  return filled.length === selection.length ? selection : filled;
}

/** How many selected pockets still hold a copy. */
export function countSelected(selection: Selection, binder: Binder): number {
  return pruned(selection, binder).length;
}

/** Adds every filled pocket of `page` that is not yet selected, in slot order; never takes one out. */
export function withPage(selection: Selection, binder: Binder, page: number): Selection {
  const added = filledOn(binder, page).filter((address) => !isSelected(selection, address));
  return added.length === 0 ? selection : [...selection, ...added];
}

/** The page whose every copy, and no other copy, is selected; null when the selection is not one whole page. */
export function pageScope(selection: Selection, binder: Binder): number | null {
  const selected = pruned(selection, binder);
  if (selected.length === 0) return null;
  const { page } = selected[0];
  if (selected.some((address) => address.page !== page)) return null;
  const onPage = filledOn(binder, page);
  return onPage.every((address) => isSelected(selected, address)) ? page : null;
}

function filledOn(binder: Binder, page: number): SlotAddress[] {
  return pageSlots(binder, page).flatMap((copy, position) =>
    copy === null ? [] : [{ page, position }],
  );
}
