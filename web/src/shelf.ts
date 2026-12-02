import { emptyBinder, type Binder, type BinderCapacity } from './binder';
import { text } from './strings';

export type ShelfBinder = { readonly name: string; readonly binder: Binder };

/** What the shelf shows: itself, marking the binder opened last, or one open binder. */
export type ShelfShowing =
  | { readonly kind: 'shelf'; readonly lastOpened: number | null }
  | { readonly kind: 'binder'; readonly index: number };

export type Shelf = {
  readonly binders: readonly ShelfBinder[];
  readonly showing: ShelfShowing;
};

export type BinderAddition =
  | { readonly kind: 'added'; readonly shelf: Shelf }
  | { readonly kind: 'blank-name' | 'duplicate-name' };

/** Why a new binder's name was refused. */
export type NameProblem = Exclude<BinderAddition['kind'], 'added'>;

export function initialShelf(binder = emptyBinder()): Shelf {
  return {
    binders: [{ name: text.shelf.defaultName, binder }],
    showing: { kind: 'shelf', lastOpened: null },
  };
}

export function addBinder(shelf: Shelf, name: string, capacity?: BinderCapacity): BinderAddition {
  return appendBinder(shelf, name, emptyBinder(capacity));
}

/**
 * Adds a binder named `name` after the last one, with the capacity of the binder at `index` and a new copy, of the
 * same printing and condition, in each slot that holds one. Opens it. Refuses a blank or taken name like addBinder.
 * `index` must be on the shelf.
 */
export function duplicateBinder(shelf: Shelf, index: number, name: string): BinderAddition {
  const source = shelf.binders[index];
  if (!source) throw new RangeError(`No binder at shelf position ${index}`);
  const { capacity, slots } = source.binder;
  return appendBinder(shelf, name, {
    capacity,
    slots: slots.map((copy) => copy && { ...copy }),
  });
}

// A trailing " (n)" that text.duplicate.suggestedName adds, so a duplicate of "Binder 1 (2)" is not "Binder 1 (2) (2)".
const DUPLICATE_NUMBER = / \(\d+\)$/;

/**
 * A free name for a duplicate of the binder named `name`: `name (2)`, then (3), (4)… A trailing ` (n)` on `name` is
 * replaced rather than added to.
 */
export function nameForDuplicate(shelf: Shelf, name: string): string {
  const base = name.replace(DUPLICATE_NUMBER, '');
  for (let number = 2; ; number++) {
    const suggestion = text.duplicate.suggestedName(base, number);
    if (!isTaken(shelf, suggestion)) return suggestion;
  }
}

function appendBinder(shelf: Shelf, name: string, binder: Binder): BinderAddition {
  const trimmed = name.trim();
  if (!trimmed) return { kind: 'blank-name' };
  if (isTaken(shelf, trimmed)) return { kind: 'duplicate-name' };

  return {
    kind: 'added',
    shelf: {
      binders: [...shelf.binders, { name: trimmed, binder }],
      showing: { kind: 'binder', index: shelf.binders.length },
    },
  };
}

function isTaken(shelf: Shelf, name: string): boolean {
  return shelf.binders.some((entry) => entry.name === name);
}

export function openBinder(shelf: Shelf, index: number): Shelf {
  if (!shelf.binders[index]) return shelf;
  return { ...shelf, showing: { kind: 'binder', index } };
}

/** Puts the open binder back on the shelf and marks it as the one opened last. */
export function closeBinder(shelf: Shelf): Shelf {
  if (shelf.showing.kind !== 'binder') return shelf;
  return { ...shelf, showing: { kind: 'shelf', lastOpened: shelf.showing.index } };
}

export function openedBinder(shelf: Shelf): ShelfBinder | undefined {
  return shelf.showing.kind === 'binder' ? shelf.binders[shelf.showing.index] : undefined;
}

/** The shelf position marked as opened last, while the shelf itself is shown. */
export function lastOpenedBinder(shelf: Shelf): number | null {
  return shelf.showing.kind === 'shelf' ? shelf.showing.lastOpened : null;
}

export function replaceOpenBinder(shelf: Shelf, binder: Binder): Shelf {
  const { showing } = shelf;
  if (showing.kind !== 'binder' || shelf.binders[showing.index].binder === binder) return shelf;

  return {
    ...shelf,
    binders: shelf.binders.map((entry, index) =>
      index === showing.index ? { ...entry, binder } : entry,
    ),
  };
}
