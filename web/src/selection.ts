import { pageSlots, sameSlot, slotAt, spreadPages, type Binder, type SlotAddress } from './binder';
import { isShortcut, type ShortcutPress } from './shortcut';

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

/** Adds every filled pocket of the binder that is not yet selected, in binder order; never takes one out. */
export function withAll(selection: Selection, binder: Binder): Selection {
  const pages = Array.from({ length: binder.capacity.pages }, (_, index) => index + 1);
  // A set, so a binder of thousands of copies is checked in one pass rather than rescanning the selection per pocket.
  const selected = new Set(selection.map(slotKey));
  const added = pages
    .flatMap((page) => filledOn(binder, page))
    .filter((address) => !selected.has(slotKey(address)));
  return added.length === 0 ? selection : [...selection, ...added];
}

/** Ctrl+A or Cmd+A, without Shift or Alt. */
export function isSelectAllKey(event: ShortcutPress): boolean {
  return isShortcut(event, 'a');
}

/** What a clear of the selection empties: every copy on one page and no other copy, or some copies. */
export type ClearScope =
  { readonly kind: 'page'; readonly page: number } | { readonly kind: 'copies' };

/** Whether the selected filled pockets are exactly the copies on one page; an empty selection is copies. */
export function clearScope(selection: Selection, binder: Binder): ClearScope {
  const copies = { kind: 'copies' } as const;
  const selected = pruned(selection, binder);
  if (selected.length === 0) return copies;
  const { page } = selected[0];
  if (selected.some((address) => address.page !== page)) return copies;
  const onPage = filledOn(binder, page);
  return onPage.every((address) => isSelected(selected, address)) ? { kind: 'page', page } : copies;
}

/** A page the open spread shows, and whether it holds a copy to select. */
export type PageChoice = { readonly page: number; readonly hasCopies: boolean };

/** The page choices of a spread: page 1 alone on the first, and the left and right pages on the others. */
export type SpreadChoices = readonly [PageChoice] | readonly [PageChoice, PageChoice];

/** The one or two pages spread `spread` shows, in order, each with whether it holds a copy. */
export function spreadChoices(binder: Binder, spread: number): SpreadChoices {
  const { left, right } = spreadPages(binder.capacity, spread);
  const choice = (page: number): PageChoice => ({
    page,
    hasCopies: filledOn(binder, page).length > 0,
  });
  // Every spread shows at least one page, because a binder has at least one.
  if (left === null) return [choice(right as number)];
  return right === null ? [choice(left)] : [choice(left), choice(right)];
}

function filledOn(binder: Binder, page: number): SlotAddress[] {
  return pageSlots(binder, page).flatMap((copy, position) =>
    copy === null ? [] : [{ page, position }],
  );
}

function slotKey({ page, position }: SlotAddress): string {
  return `${page}:${position}`;
}
