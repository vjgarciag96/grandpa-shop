import {
  clearedBinder,
  movedPrinting,
  placedPrinting,
  placedRun,
  refusedRun,
  removedPrinting,
} from './strings';
import { isTarget, type Aim } from './aim';
import {
  clearBinder,
  moveCopy,
  place,
  placeRun,
  removeCopy,
  slotAt,
  type Binder,
  type Copy,
  type SlotAddress,
} from './binder';
import { announced, silence, type Announcement } from './announcement';
import type { Card, Printing, SetPrinting } from './catalogue';

export type BinderInteraction = {
  aim: Aim | null;
  moveAnnouncement: Announcement;
  /** What the catalogue says about placing: decided in the same update as the placement. */
  announcement: Announcement;
};

export type BinderState = BinderInteraction & { binder: Binder };

export function binderInteraction(): BinderInteraction {
  return {
    aim: null,
    moveAnnouncement: silence,
    announcement: silence,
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

/** Empties every pocket and announces it. A catalogue target on a cleared pocket stays, now empty. */
export function clearBinderAt(current: BinderState): BinderState {
  const clearing = clearBinder(current.binder);
  if (clearing.kind === 'nothing-to-clear') return current;
  const [only] = clearing.emptied;
  return {
    ...current,
    binder: clearing.binder,
    moveAnnouncement: announced(
      current.moveAnnouncement,
      clearing.emptied.length === 1
        ? removedPrinting(only.copy.printing.setCode, only.address)
        : clearedBinder(clearing.emptied.length),
    ),
  };
}
