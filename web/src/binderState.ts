import {
  changedCondition,
  clearedBinder,
  clearedCopies,
  clearedPage,
  compactedBinder,
  movedEmptyPages,
  movedPrinting,
  placedPrinting,
  placedRun,
  refusedRun,
  removedPrinting,
  alreadySorted,
  sortedCopies,
  undid,
} from './strings';
import { isTarget, type Aim } from './aim';
import {
  changeCondition,
  clearBinder,
  clearSlots,
  compactBinder,
  moveCopy,
  moveEmptyPagesBack,
  place,
  placeRun,
  removeCopy,
  slotAt,
  sortSlots,
  type Binder,
  type Clearing,
  type Condition,
  type Copy,
  type SlotAddress,
} from './binder';
import { announced, silence, silenced, type Announcement } from './announcement';
import type { Card, Printing, SetPrinting } from './catalogue';
import { frameOf, type Frame } from './cardFrame';
import {
  clearScope,
  countSelected,
  pruned,
  toggled,
  withAll,
  withPage,
  type Selection,
} from './selection';

export type BinderInteraction = {
  aim: Aim | null;
  moveAnnouncement: Announcement;
  /** What the catalogue says about placing: decided in the same update as the placement. */
  announcement: Announcement;
  /** The pockets chosen to clear together; null while not selecting. */
  selection: Selection | null;
};

export type BinderState = BinderInteraction & { binder: Binder };

export function binderInteraction(): BinderInteraction {
  return {
    aim: null,
    moveAnnouncement: silence,
    announcement: silence,
    selection: null,
  };
}

/** Files a Near Mint copy and announces any replacement. */
export function placeAt(
  current: BinderState,
  address: SlotAddress,
  card: Card,
  printing: Printing,
): BinderState {
  const replaced = slotAt(current.binder, address);
  return {
    ...current,
    binder: place(current.binder, address, {
      card,
      printing,
      condition: 'Near Mint',
    }),
    aim: null,
    announcement: announced(
      current.announcement,
      placedPrinting(printing.setCode, address, replaced?.printing.setCode),
    ),
  };
}

/** Files a Near Mint copy of each entry from `start` and announces the run; on too little room changes nothing but the announcement. */
export function placeRunAt(
  current: BinderState,
  start: SlotAddress,
  entries: readonly SetPrinting[],
): BinderState {
  if (entries.length === 0) return current;
  const run = placeRun(
    current.binder,
    start,
    entries.map(({ card, printing }) => ({ card, printing, condition: 'Near Mint' })),
  );
  if (run.kind === 'refused') {
    return {
      ...current,
      announcement: announced(
        current.announcement,
        refusedRun(run.emptySlots, start, entries.length),
      ),
    };
  }
  return {
    ...current,
    binder: run.binder,
    aim: null,
    announcement: announced(
      current.announcement,
      placedRun(entries[0].printing.setCode, run.filled),
    ),
  };
}

export function moveAt(
  current: BinderState,
  to: SlotAddress,
  from: SlotAddress,
  copy: Copy,
): BinderState {
  const move = moveCopy(current.binder, from, to, copy);
  if (move.kind === 'refused') return current;
  const swapped = move.kind === 'swapped';
  return {
    ...current,
    binder: move.binder,
    aim: isTarget(current.aim, to) || (swapped && isTarget(current.aim, from)) ? null : current.aim,
    moveAnnouncement: announced(
      current.moveAnnouncement,
      movedPrinting(
        copy.printing.setCode,
        to,
        from,
        swapped ? move.displaced.printing.setCode : undefined,
      ),
    ),
  };
}

/** Takes a dragged copy out. A catalogue target on its pocket stays, now empty. */
export function removeAt(current: BinderState, from: SlotAddress, copy: Copy): BinderState {
  const removal = removeCopy(current.binder, from, copy);
  if (removal.kind === 'refused') return current;
  return {
    ...current,
    binder: removal.binder,
    moveAnnouncement: announced(
      current.moveAnnouncement,
      removedPrinting(copy.printing.setCode, from),
    ),
  };
}

/** Sets the condition of the copy at `address` and announces it. Changes nothing for an empty pocket or the same condition. */
export function changeConditionAt(
  current: BinderState,
  address: SlotAddress,
  condition: Condition,
): BinderState {
  const copy = slotAt(current.binder, address);
  if (copy === null || copy.condition === condition) return current;
  return {
    ...current,
    binder: changeCondition(current.binder, address, condition),
    moveAnnouncement: announced(
      current.moveAnnouncement,
      changedCondition(copy.printing.setCode, address, condition),
    ),
  };
}

/**
 * Puts back `binder` and announces "Undid: <message>", silencing the catalogue. The selection keeps only pockets still
 * filled, a catalogue target whose pocket now holds something else is dropped, and a held printing stays.
 */
export function restoredAt(current: BinderState, binder: Binder, message: string): BinderState {
  const { aim, selection } = current;
  const targetChanged =
    aim?.kind === 'target' && slotAt(binder, aim.address) !== slotAt(current.binder, aim.address);
  return {
    ...current,
    binder,
    aim: targetChanged ? null : aim,
    selection: selection === null ? null : pruned(selection, binder),
    moveAnnouncement: announced(current.moveAnnouncement, undid(message)),
    announcement: silenced(current.announcement),
  };
}

/** Empties every pocket and announces it. A catalogue target on a cleared pocket stays, now empty. */
export function clearBinderAt(current: BinderState): BinderState {
  const clearing = clearBinder(current.binder);
  if (clearing.kind === 'nothing-to-clear') return current;
  return withCleared(current, clearing, clearedBinder);
}

/** Moves empty pages to the back and announces it. Drops a catalogue target, whose pocket now holds other content, and keeps a held printing. */
export function moveEmptyPagesBackAt(current: BinderState): BinderState {
  const move = moveEmptyPagesBack(current.binder);
  if (move.kind === 'nothing-to-move') return current;
  return {
    ...current,
    binder: move.binder,
    aim: current.aim?.kind === 'target' ? null : current.aim,
    moveAnnouncement: announced(current.moveAnnouncement, movedEmptyPages(move.moved, move.filled)),
  };
}

/** Compacts the binder and announces it. Drops a catalogue target, whose pocket now holds other content, and keeps a held printing. */
export function compactBinderAt(current: BinderState): BinderState {
  const compaction = compactBinder(current.binder);
  if (compaction.kind === 'nothing-to-compact') return current;
  return {
    ...current,
    binder: compaction.binder,
    aim: current.aim?.kind === 'target' ? null : current.aim,
    moveAnnouncement: announced(
      current.moveAnnouncement,
      compactedBinder(compaction.moved, compaction.copies, compaction.last),
    ),
  };
}

/**
 * Takes the cleared binder and announces the clear: one copy as its Remove would be, more as `counted` words their
 * count.
 */
function withCleared(
  current: BinderState,
  { binder, emptied }: Extract<Clearing, { kind: 'cleared' }>,
  counted: (count: number) => string,
): BinderState {
  return {
    ...current,
    binder,
    moveAnnouncement: announced(
      current.moveAnnouncement,
      emptied.length === 1
        ? removedPrinting(emptied[0].copy.printing.setCode, emptied[0].address)
        : counted(emptied.length),
    ),
  };
}

/** Starts selecting, with `first` selected when given. Selecting drops any aim and quiets the catalogue. */
export function startSelecting(current: BinderState, first?: SlotAddress): BinderState {
  return {
    ...current,
    aim: null,
    announcement: silenced(current.announcement),
    selection: first ? toggled([], current.binder, first) : [],
  };
}

/** Adds or takes out a filled pocket while selecting. */
export function toggleSelected(current: BinderState, address: SlotAddress): BinderState {
  if (current.selection === null) return current;
  const selection = toggled(current.selection, current.binder, address);
  return selection === current.selection ? current : { ...current, selection };
}

export function stopSelecting(current: BinderState): BinderState {
  return { ...current, selection: null };
}

/** Adds every copy on `page` to the selection while selecting; a second press takes none out. */
export function selectPage(current: BinderState, page: number): BinderState {
  if (current.selection === null) return current;
  const selection = withPage(current.selection, current.binder, page);
  return selection === current.selection ? current : { ...current, selection };
}

/** Adds every copy of the binder to the selection while selecting; a second press takes none out. */
export function selectAll(current: BinderState): BinderState {
  if (current.selection === null) return current;
  const selection = withAll(current.selection, current.binder);
  return selection === current.selection ? current : { ...current, selection };
}

/**
 * Clears the selected filled pockets, announces it, and keeps selecting with nothing selected. Exactly one page's copies
 * are announced as that page, other copies by their count, and a single copy, whatever the scope, as its Remove would be.
 */
export function clearSelectedAt(current: BinderState): BinderState {
  if (current.selection === null) return current;
  const clearing = clearSlots(current.binder, current.selection);
  if (clearing.kind === 'nothing-to-clear') return current;
  const scope = clearScope(current.selection, current.binder);
  // withCleared words one emptied copy as its Remove; `counted` words two or more.
  const counted =
    scope.kind === 'page' ? (count: number) => clearedPage(count, scope.page) : clearedCopies;
  return {
    ...withCleared(current, clearing, counted),
    selection: pruned(current.selection, clearing.binder),
  };
}

/**
 * Sorts the selected copies by their frame's place in `order` and announces it, keeping the selection on the same
 * pockets. When no copy would move, the binder stays the same, so there is nothing to undo, and it says so. Nothing
 * while not selecting or with fewer than two selected copies.
 */
export function sortSelectedAt(current: BinderState, order: readonly Frame[]): BinderState {
  if (current.selection === null) return current;
  const count = countSelected(current.selection, current.binder);
  if (count < 2) return current;
  const binder = sortSlots(current.binder, current.selection, (copy) =>
    order.indexOf(frameOf(copy.card)),
  );
  return {
    ...current,
    binder,
    moveAnnouncement: announced(
      current.moveAnnouncement,
      binder === current.binder ? alreadySorted : sortedCopies(count),
    ),
  };
}
