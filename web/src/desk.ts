import { announcedSince } from './announcement';
import type { Binder } from './binder';
import {
  binderInteraction,
  restoredAt,
  type BinderInteraction,
  type BinderState,
} from './binderState';
import { openedBinder, replaceOpenBinder, type Shelf } from './shelf';

/** How many changes to the open binder can be taken back. */
const HISTORY_LIMIT = 100;

/** The open binder before one change, and what that change announced. */
export type BinderStep = { readonly binder: Binder; readonly message: string };

/** Everything the app shows: the shelf, the open binder's interaction and history, and its workspace's version. */
export type DeskState = {
  readonly shelf: Shelf;
  readonly interaction: BinderInteraction;
  /** The open binder's changes that can be taken back, oldest first, at most HISTORY_LIMIT. */
  readonly history: readonly BinderStep[];
  readonly workspaceVersion: number;
};

export function initialDesk(shelf: Shelf): DeskState {
  return { shelf, interaction: binderInteraction(), history: [], workspaceVersion: 0 };
}

/** Shows `shelf` on a fresh workspace: page 1, the catalogue closed, no history, and stale desk callbacks ignored. */
export function resetWorkspace(desk: DeskState, shelf: Shelf): DeskState {
  return {
    ...desk,
    shelf,
    interaction: binderInteraction(),
    history: [],
    workspaceVersion: desk.workspaceVersion + 1,
  };
}

/** Applies `op` to the open binder. A changed binder records one step, named by the announcement `op` made. */
export function updatedDesk(desk: DeskState, op: (state: BinderState) => BinderState): DeskState {
  const opened = openedBinder(desk.shelf);
  if (!opened) return desk;
  const before = { ...desk.interaction, binder: opened.binder };
  const next = op(before);
  if (next === before) return desk;
  const { binder, ...interaction } = next;
  const history =
    binder === opened.binder
      ? desk.history
      : [...desk.history, { binder: opened.binder, message: messageOf(before, next) }].slice(
          -HISTORY_LIMIT,
        );
  return { ...desk, shelf: replaceOpenBinder(desk.shelf, binder), interaction, history };
}

/** Takes back the last step. Returns `desk` itself when there is no open binder or no history. */
export function undoneDesk(desk: DeskState): DeskState {
  const opened = openedBinder(desk.shelf);
  const step = desk.history.at(-1);
  if (!opened || !step) return desk;
  const { binder, ...interaction } = restoredAt(
    { ...desk.interaction, binder: opened.binder },
    step.binder,
    step.message,
  );
  return {
    ...desk,
    shelf: replaceOpenBinder(desk.shelf, binder),
    interaction,
    history: desk.history.slice(0, -1),
  };
}

export function canUndo(desk: DeskState): boolean {
  return desk.history.length > 0;
}

type ShortcutPress = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>;

/** Ctrl+Z or Cmd+Z, without Shift or Alt. */
export function isUndoKey(event: ShortcutPress): boolean {
  return isShortcut(event, 'z');
}

/** Ctrl+A or Cmd+A, without Shift or Alt. */
export function isSelectAllKey(event: ShortcutPress): boolean {
  return isShortcut(event, 'a');
}

function isShortcut(event: ShortcutPress, letter: string): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    !event.altKey &&
    event.key.toLowerCase() === letter
  );
}

/** What a change announced: in the binder's live region, or else the catalogue's, which placing uses. */
function messageOf(before: BinderState, after: BinderState): string {
  return announcedSince(before.moveAnnouncement, after.moveAnnouncement)
    ? after.moveAnnouncement.text
    : after.announcement.text;
}
