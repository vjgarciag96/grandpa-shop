import { pagesLabel, slotName, text } from './strings';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react';
import { chooseSlot, choosePrinting, runStart, type Aim } from './aim';
import { BinderSpread } from './BinderSpread';
import { CataloguePanel } from './CataloguePanel';
import { ClearConfirmation } from './ClearConfirmation';
import { SortDialog } from './SortDialog';
import type { Frame } from './cardFrame';
import { loadFrameOrder, saveFrameOrder } from './savedFrameOrder';
import { CopyDetail } from './CopyDetail';
import { SelectionBar } from './SelectionBar';
import { keepFocusInBar } from './selectionBarFocus';
import {
  clearScope,
  countSelected,
  isSelectAllKey,
  selectionPress,
  spreadChoices,
} from './selection';
import { loadShelf } from './savedShelf';
import {
  addBinder,
  closeBinder,
  duplicateOpenBinder,
  lastOpenedBinder,
  nameForDuplicate,
  openBinder,
  openedBinder,
  replaceOpenBinder,
  type BinderAddition,
  type Shelf,
} from './shelf';
import { ShelfView } from './ShelfView';
import { HomeBrand } from './HomeBrand';
import { BinderSettingsDialog } from './BinderSettingsDialog';
import {
  compactBinder,
  copyCount,
  moveEmptyPagesBack,
  firstSpreadPage,
  resizeBinder,
  slotAt,
  spreadPages,
  type Binder,
  type Copy,
  type BinderCapacity,
  type SlotAddress,
} from './binder';
import type { Card, Catalogue, Printing, SetPrinting } from './catalogue';
import { liveDeployment, type Deployment } from './deployment';
import { announced, silenced } from './announcement';
import { LiveRegion } from './LiveRegion';
import { panelBesideFrom, STACK_BELOW_PX } from './tokens';
import { useMediaQuery, useMinimumViewportWidth } from './useMediaQuery';
import { boardMarker } from './pocketsOnPage';
import { useDragToPocket } from './useDragToPocket';
import { useFocusReturn } from './useFocusReturn';
import { useShelfPersistence } from './useShelfPersistence';
import { useSpreadTurns, type Turn } from './useSpreadTurns';

import {
  canUndo,
  initialDesk,
  isUndoKey,
  resetWorkspace,
  undoneDesk,
  updatedDesk,
  type DeskState,
} from './desk';
import {
  changeConditionAt,
  clearBinderAt,
  compactBinderAt,
  moveEmptyPagesBackAt,
  clearSelectedAt,
  selectAll,
  selectPage,
  sortSelectedAt,
  moveAt,
  placeAt,
  placeRunAt,
  removeAt,
  startSelecting,
  stopSelecting,
  toggleSelected,
  type BinderState,
} from './binderState';

export default function App({
  catalogue,
  deployment = liveDeployment,
}: {
  catalogue: Catalogue;
  deployment?: Deployment;
}) {
  const [desk, setState] = useState<DeskState>(() => initialDesk(loadShelf()));
  const { shelf, interaction, workspaceVersion } = desk;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [backFromBinder, setBackFromBinder] = useState(false);
  const nameHeading = useRef<HTMLHeadingElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useFocusReturn(settingsOpen);
  const opened = openedBinder(shelf);
  useShelfPersistence(shelf.binders, opened?.name ?? null);

  /** The opened binder's name, with the desk scrolled to its top: a binder opened from far down the shelf starts there. */
  const binderNameAtTop = () => {
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    return nameHeading.current;
  };

  /** Changes the desk, unless the workspace that asked has since been replaced. */
  const changeWorkspace = useCallback(
    (change: (current: DeskState) => DeskState) => {
      setState((current) =>
        current.workspaceVersion !== workspaceVersion ? current : change(current),
      );
    },
    [workspaceVersion],
  );

  const updateBinder = useCallback(
    (update: (state: BinderState) => BinderState) =>
      changeWorkspace((current) => updatedDesk(current, update)),
    [changeWorkspace],
  );

  const undoBinder = useCallback(() => changeWorkspace(undoneDesk), [changeWorkspace]);

  const openSettings = () => {
    returnFocus(() => settingsButton.current);
    setSettingsOpen(true);
  };
  const closeSettings = () => setSettingsOpen(false);

  const saveCapacity = (binder: Binder, capacity: BinderCapacity) => {
    const resized = resizeBinder(binder, capacity);
    if (resized.kind === 'occupied') {
      return text.binderSettings.blockedResize(resized.address);
    }
    if (resized.binder !== binder) {
      changeWorkspace((current) =>
        openedBinder(current.shelf)?.binder !== binder
          ? current
          : resetWorkspace(current, replaceOpenBinder(current.shelf, resized.binder)),
      );
    }
    closeSettings();
  };

  const moveOpenBinderEmptyPages = () => {
    updateBinder(moveEmptyPagesBackAt);
    closeSettings();
  };

  const compactOpenBinder = () => {
    updateBinder(compactBinderAt);
    closeSettings();
  };

  const clearOpenBinder = () => {
    updateBinder(clearBinderAt);
    closeSettings();
  };

  const chooseBinder = (index: number) => {
    returnFocus(binderNameAtTop);
    setState((current) => resetWorkspace(current, openBinder(current.shelf, index)));
  };

  /** Adds a binder with `add` and opens it, or says why its name was refused. */
  const openAddedBinder = (add: (shelf: Shelf) => BinderAddition) => {
    const addition = add(shelf);
    if (addition.kind !== 'added') return addition.kind;
    returnFocus(binderNameAtTop);
    setState((current) => {
      const added = current.shelf === shelf ? addition : add(current.shelf);
      return added.kind === 'added' ? resetWorkspace(current, added.shelf) : current;
    });
  };

  const createBinder = (name: string, capacity: BinderCapacity) =>
    openAddedBinder((current) => addBinder(current, name, capacity));

  const duplicateBinder = (name: string) => {
    const problem = openAddedBinder((current) => duplicateOpenBinder(current, name));
    // The duplicate opens, so focus goes to its name heading instead of back to Binder settings.
    if (!problem) setSettingsOpen(false);
    return problem;
  };

  const leaveBinder = () => {
    setBackFromBinder(true);
    setState((current) => resetWorkspace(current, closeBinder(current.shelf)));
  };

  if (!opened) {
    return (
      <ShelfView
        binders={shelf.binders}
        lastOpened={lastOpenedBinder(shelf)}
        focusLastOpened={backFromBinder}
        onOpen={chooseBinder}
        onCreate={createBinder}
        deployment={deployment}
      />
    );
  }

  const { name, binder } = opened;
  const emptyPagesMove = moveEmptyPagesBack(binder);
  const compaction = compactBinder(binder);
  return (
    <>
      <BinderWorkspace
        key={workspaceVersion}
        name={name}
        state={{ binder, ...interaction }}
        setBinderState={updateBinder}
        undoable={canUndo(desk)}
        onUndo={undoBinder}
        catalogue={catalogue}
        modalOpen={settingsOpen}
        nameHeading={nameHeading}
        settingsButton={settingsButton}
        onBack={leaveBinder}
        onSettings={openSettings}
      />
      {settingsOpen && (
        <BinderSettingsDialog
          name={name}
          capacity={binder.capacity}
          copies={copyCount(binder)}
          emptyPages={emptyPagesMove.kind === 'moved' ? emptyPagesMove : null}
          compaction={compaction.kind === 'compacted' ? compaction : null}
          suggestedName={nameForDuplicate(shelf, name)}
          onSave={(capacity) => saveCapacity(binder, capacity)}
          onDuplicate={duplicateBinder}
          onMoveEmptyPages={moveOpenBinderEmptyPages}
          onCompact={compactOpenBinder}
          onClear={clearOpenBinder}
          onClose={closeSettings}
        />
      )}
    </>
  );
}

/** The dialog the selection bar has open over the desk: the clear's confirmation, or the sort with its starting order. */
type BarDialog =
  { readonly kind: 'clear' } | { readonly kind: 'sort'; readonly order: readonly Frame[] };

type WorkspaceProps = {
  name: string;
  state: BinderState;
  setBinderState: (update: (state: BinderState) => BinderState) => void;
  /** Whether a change to the binder can be taken back. */
  undoable: boolean;
  onUndo: () => void;
  catalogue: Catalogue;
  modalOpen: boolean;
  nameHeading: Ref<HTMLHeadingElement>;
  settingsButton: Ref<HTMLButtonElement>;
  onBack: () => void;
  onSettings: () => void;
};

function BinderWorkspace({
  name,
  state: { binder, aim, moveAnnouncement, announcement, selection },
  setBinderState,
  undoable,
  onUndo,
  catalogue,
  modalOpen,
  nameHeading,
  settingsButton,
  onBack,
  onSettings,
}: WorkspaceProps) {
  const [detail, setDetail] = useState<SlotAddress | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelFocus, setPanelFocus] = useState(0);
  const [barDialog, setBarDialog] = useState<BarDialog | null>(null);
  const closeDetail = useCallback(() => setDetail(null), []);
  const addCards = useRef<HTMLButtonElement>(null);
  const selectButton = useRef<HTMLButtonElement>(null);
  const selectionBar = useRef<HTMLDivElement>(null);
  const doneButton = useRef<HTMLButtonElement>(null);
  const barDialogOpener = useRef<Element | null>(null);
  const selecting = selection !== null;
  const selectedCount = selection === null ? 0 : countSelected(selection, binder);

  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const stacked = useMediaQuery(`(width < ${STACK_BELOW_PX}px)`);
  const { grid } = binder.capacity;
  const beside = useMinimumViewportWidth(panelBesideFrom(grid), { excludeScrollbar: grid === 4 });
  const { spread, turn, go, canGoBack, canGoForward } = useSpreadTurns(
    binder.capacity,
    reducedMotion || stacked,
  );
  const { left, right } = spreadPages(binder.capacity, spread);
  const focusInBarBeforeTurn = useRef(false);
  /** Turns the spread; focus that was in the selection bar stays there, though the page buttons change. */
  const turnSpread = useCallback(
    (direction: Turn['direction']) => {
      focusInBarBeforeTurn.current =
        selectionBar.current?.contains(document.activeElement) ?? false;
      go(direction);
    },
    [go],
  );

  useLayoutEffect(() => {
    if (!focusInBarBeforeTurn.current) return;
    focusInBarBeforeTurn.current = false;
    if (selectionBar.current && doneButton.current) {
      keepFocusInBar(selectionBar.current, doneButton.current);
    }
  }, [spread]);

  const pageChoices = spreadChoices(binder, spread);
  const scope = selection === null ? null : clearScope(selection, binder);

  const setAim = useCallback(
    (aim: Aim | null) => setBinderState((current) => ({ ...current, aim })),
    [setBinderState],
  );

  const silenceCatalogue = useCallback(
    () =>
      setBinderState((current) => ({
        ...current,
        announcement: silenced(current.announcement),
      })),
    [setBinderState],
  );

  const workspaceInert = detail !== null || modalOpen || barDialog !== null;
  const returnFocus = useFocusReturn(workspaceInert);

  const startSelectingFromTools = () => {
    setPanelOpen(false);
    setBinderState((current) => startSelecting(current));
    returnFocus(() => selectionBar.current);
  };

  const endSelecting = useCallback(() => {
    setBinderState(stopSelecting);
    // A clear can empty the binder and disable Select; Add cards is always there to take focus.
    returnFocus(() => (selectButton.current?.disabled ? addCards.current : selectButton.current));
  }, [setBinderState, returnFocus]);

  /** Asks before clearing the selection; `opener` gets focus back if the clear is cancelled. */
  const askToClear = useCallback((opener: Element | null) => {
    barDialogOpener.current = opener;
    setBarDialog({ kind: 'clear' });
  }, []);

  /** Opens the sort on the saved frame order, read now so a change made in another tab shows. */
  const askToSort = (opener: HTMLButtonElement) => {
    barDialogOpener.current = opener;
    setBarDialog({ kind: 'sort', order: loadFrameOrder() });
  };

  /** Closes the bar's dialog and gives focus back to what opened it, or to Done once that is disabled. */
  const closeBarDialog = () => {
    setBarDialog(null);
    returnFocus(() => {
      const opener = barDialogOpener.current;
      return opener instanceof HTMLButtonElement && !opener.disabled ? opener : doneButton.current;
    });
  };

  const clearSelected = () => {
    setBinderState(clearSelectedAt);
    closeBarDialog();
  };

  /** Keeps `order` for the next sort, sorts the selection by it, and gives Sort focus back. */
  const sortSelected = (order: readonly Frame[]) => {
    saveFrameOrder(order);
    setBinderState((current) => sortSelectedAt(current, order));
    closeBarDialog();
  };

  useEffect(() => {
    if (workspaceInert) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAim(null);
        silenceCatalogue();
        if (selecting) endSelecting();
      }
      if (isTextField(event.target)) return;
      if (selectedCount > 0 && (event.key === 'Delete' || event.key === 'Backspace')) {
        event.preventDefault();
        askToClear(document.activeElement);
      }
      if (selecting && isSelectAllKey(event)) {
        event.preventDefault();
        setBinderState(selectAll);
      }
      if (event.key === 'ArrowRight') turnSpread('forward');
      if (event.key === 'ArrowLeft') turnSpread('back');
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [
    workspaceInert,
    selecting,
    selectedCount,
    turnSpread,
    setAim,
    silenceCatalogue,
    endSelecting,
    askToClear,
    setBinderState,
  ]);

  const announce = (text: string) =>
    setBinderState((current) => ({
      ...current,
      announcement: announced(current.announcement, text),
    }));

  const openPanel = (nextAim: Aim | null) => {
    setPanelOpen(true);
    setAim(nextAim);
    setPanelFocus((count) => count + 1);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setAim(null);
    silenceCatalogue();
    addCards.current?.focus();
  };

  const fileCopy = (address: SlotAddress, card: Card, printing: Printing) =>
    setBinderState((current) => placeAt(current, address, card, printing));

  const canDragPrinting = panelOpen && beside && !workspaceInert;
  const canMoveCopy = !workspaceInert && !selecting;
  const turning = turn !== null;

  const onSpread = (page: number) => page === left || page === right;

  /** Moves a held copy to a pocket on the open spread, from wherever its own pocket now is. */
  const moveHeldCopy = (to: SlotAddress, from: SlotAddress, copy: Copy) => {
    if (!canMoveCopy || !onSpread(to.page)) return;

    setBinderState((current) => moveAt(current, to, from, copy));
  };

  /** Takes a dragged copy out of the binder. A catalogue target on its pocket stays, now empty. */
  const removeHeldCopy = (from: SlotAddress, copy: Copy) => {
    if (!canMoveCopy) return;

    setBinderState((current) => removeAt(current, from, copy));
  };

  const allowedDrags = useMemo(
    () => ({
      canDragPrinting,
      canMoveCopy,
      spread,
      turning,
      canTurnBack: canGoBack,
      canTurnForward: canGoForward,
    }),
    [canDragPrinting, canMoveCopy, spread, turning, canGoBack, canGoForward],
  );
  const {
    drag,
    start: startDrag,
    pressing,
  } = useDragToPocket(
    allowedDrags,
    (drop) => {
      switch (drop.kind) {
        case 'place':
          return fileCopy(drop.to, drop.card, drop.printing);
        case 'move':
          return moveHeldCopy(drop.to, drop.from, drop.copy);
        case 'remove':
          return removeHeldCopy(drop.from, drop.copy);
      }
    },
    turnSpread,
  );
  /**
   * Takes back the last change, except while a press or drag is held or a page turns. A focused control the change back disables, such as Select
   * page for a page left empty, hands focus to Done while selecting and to Add cards otherwise.
   */
  const undo = useCallback(() => {
    if (drag !== null || turn !== null || pressing()) return;
    const focused = document.activeElement;
    onUndo();
    returnFocus(() =>
      focused?.matches(':disabled') ? (selecting ? doneButton.current : addCards.current) : null,
    );
  }, [drag, turn, pressing, onUndo, returnFocus, selecting]);

  // Ctrl+Z in a text field is the field's own undo. An open dialog, detail, or confirmation makes the workspace inert.
  useEffect(() => {
    if (workspaceInert) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTextField(event.target) || !isUndoKey(event)) return;
      event.preventDefault();
      undo();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [workspaceInert, undo]);

  const origin = drag?.origin;
  /** The pocket of a copy whose card is off the binder, which a release now would empty. */
  const pocketBeingEmptied = drag?.drop?.kind === 'remove' ? drag.drop.from : null;
  const shownAim: Aim | null =
    origin?.kind === 'printing'
      ? { kind: 'holding', card: origin.card, printing: origin.printing }
      : aim;

  const onSlot = (address: SlotAddress, button: HTMLButtonElement, modifier: boolean) => {
    const filled = slotAt(binder, address) !== null;
    switch (selectionPress(selecting, filled, modifier).kind) {
      case 'start':
        setPanelOpen(false);
        return setBinderState((current) => startSelecting(current, address));
      case 'toggle':
        return setBinderState((current) => toggleSelected(current, address));
      case 'ignore':
        return;
      case 'pass':
        break;
    }
    const choice = chooseSlot(aim, filled);
    switch (choice.kind) {
      case 'place':
        return fileCopy(address, choice.card, choice.printing);
      case 'refuse':
        return announce(text.binder.filledPocket(address));
      case 'open-detail':
        returnFocus(() => button);
        return setDetail(address);
      case 'target':
        return openPanel({ kind: 'target', address });
    }
  };

  const onPrinting = (card: Card, printing: Printing) => {
    const choice = choosePrinting(aim, card, printing);
    if (choice.kind === 'place') fileCopy(choice.address, card, printing);
    else setAim(choice.aim);
  };

  const placeListed = (entries: readonly SetPrinting[]) => {
    if (workspaceInert) return false;
    const start = runStart(aim, firstSpreadPage(binder.capacity, spread));
    const next = placeRunAt(
      { binder, aim, moveAnnouncement, announcement, selection },
      start,
      entries,
    );
    setBinderState(() => next);
    return next.binder !== binder;
  };

  const copy = detail && slotAt(binder, detail);
  const deskLayout = `${beside ? ' desk--wide' : ''}${panelOpen ? ' desk--panel-open' : ''}`;

  return (
    <>
      <HomeBrand inert={workspaceInert} onHome={onBack} />
      <main className={`desk${deskLayout}`}>
        <div className="desk__main" inert={workspaceInert}>
          <header className={`app-head desk__head${selecting ? ' desk__head--selecting' : ''}`}>
            <div className="desk__actions">
              {/* The tools and the selection bar share one cell, so swapping them never resizes the head. */}
              <div className="desk__swap">
                <div
                  className={`desk__tools desk__swap-item${selecting ? ' desk__swap-item--idle' : ''}`}
                  inert={selecting}
                  aria-hidden={selecting || undefined}
                >
                  <button
                    type="button"
                    className="control control--icon desk__back"
                    aria-label={text.shelf.back}
                    title={text.shelf.back}
                    onClick={onBack}
                  >
                    <span className="back-arrow" aria-hidden="true" />
                  </button>
                  <h2 ref={nameHeading} className="desk__binder-name" tabIndex={-1} title={name}>
                    {name}
                  </h2>
                  <button
                    ref={settingsButton}
                    type="button"
                    className="control control--icon desk__settings"
                    aria-haspopup="dialog"
                    aria-label={text.binderSettings.title}
                    title={text.binderSettings.title}
                    onClick={onSettings}
                  >
                    <GearIcon />
                  </button>
                  <div className="desk__start">
                    <button
                      ref={addCards}
                      type="button"
                      className="control control--filled"
                      onClick={() => openPanel(null)}
                    >
                      <span aria-hidden="true">+</span> {text.binder.addCards}
                    </button>
                    <button
                      ref={selectButton}
                      type="button"
                      className="control control--tonal"
                      disabled={copyCount(binder) === 0}
                      onClick={startSelectingFromTools}
                    >
                      {text.selection.start}
                    </button>
                  </div>
                </div>
                <SelectionBar
                  idle={!selecting}
                  className={`desk__bar desk__swap-item${selecting ? '' : ' desk__swap-item--idle'}`}
                  count={selectedCount}
                  pages={pageChoices}
                  barRef={selectionBar}
                  doneRef={doneButton}
                  hasCopies={copyCount(binder) > 0}
                  onSelectAll={() => setBinderState(selectAll)}
                  onSelectPage={(page) => setBinderState((current) => selectPage(current, page))}
                  onSort={askToSort}
                  onClear={askToClear}
                  onDone={endSelecting}
                />
              </div>
              <button
                type="button"
                className="control control--icon control--tonal desk__undo"
                aria-label={text.binder.undo}
                title={text.binder.undo}
                aria-keyshortcuts="Control+Z Meta+Z"
                aria-disabled={!undoable || undefined}
                onClick={undo}
              >
                <UndoIcon />
              </button>
              <nav className="binder__turns" aria-label={text.binder.turns}>
                <button
                  type="button"
                  className="control control--icon control--tonal desk__previous"
                  aria-label={text.binder.previousSpread}
                  disabled={!canGoBack}
                  onClick={() => turnSpread('back')}
                >
                  <span className="chevron chevron--previous" aria-hidden="true" />
                </button>
                <span className="binder__position" aria-live="polite">
                  {pagesLabel(left, right)}
                </span>
                <button
                  type="button"
                  className="control control--icon control--tonal desk__next"
                  aria-label={text.binder.nextSpread}
                  disabled={!canGoForward}
                  onClick={() => turnSpread('forward')}
                >
                  <span className="chevron" aria-hidden="true" />
                </button>
              </nav>
            </div>
          </header>
          <div className="desk__binder">
            <div
              className="binder"
              {...boardMarker()}
              style={{ '--pocket-columns': binder.capacity.grid } as CSSProperties}
            >
              <BinderSpread
                binder={binder}
                spread={spread}
                stacked={stacked}
                turn={turn}
                aim={shownAim}
                dropTarget={drag?.drop && drag.drop.kind !== 'remove' ? drag.drop.to : null}
                movingCopy={origin?.kind === 'copy'}
                pocketBeingEmptied={pocketBeingEmptied}
                turnEdge={drag?.edge ?? null}
                selection={selection}
                catalogue={catalogue}
                onSlot={onSlot}
                onCopyPress={(from, copy, event) => startDrag({ kind: 'copy', from, copy }, event)}
                onSwipe={turnSpread}
              />
            </div>
          </div>
        </div>
        {panelOpen && (
          <CataloguePanel
            catalogue={catalogue}
            aim={shownAim}
            replacing={aim?.kind === 'target' ? slotAt(binder, aim.address) : null}
            announcement={announcement}
            beside={beside}
            inert={workspaceInert}
            focusRequest={panelFocus}
            onPrintingPress={
              canDragPrinting
                ? (card, printing, event) => startDrag({ kind: 'printing', card, printing }, event)
                : undefined
            }
            onChoose={onPrinting}
            onPlaceAll={placeListed}
            onClose={closePanel}
          />
        )}
        <LiveRegion className="binder__announcement" announcement={moveAnnouncement} />
        {drag?.ghost && origin && (
          <img
            className={pocketBeingEmptied ? 'drag-ghost drag-ghost--removing' : 'drag-ghost'}
            src={catalogue.imageUrl(
              (origin.kind === 'printing' ? origin.card : origin.copy.card).passcode,
            )}
            alt=""
            style={{
              left: drag.ghost.left,
              top: drag.ghost.top,
              width: drag.ghost.width,
              height: drag.ghost.height,
            }}
          />
        )}
        {detail && copy && (
          <CopyDetail
            copy={copy}
            title={slotName(detail)}
            catalogue={catalogue}
            onClose={closeDetail}
            onCondition={(condition) =>
              setBinderState((current) => changeConditionAt(current, detail, condition))
            }
            onReplace={() => {
              returnFocus(null);
              setDetail(null);
              openPanel({ kind: 'target', address: detail });
            }}
            onRemove={() => {
              setBinderState((current) => removeAt(current, detail, copy));
              closeDetail();
            }}
          />
        )}
        {barDialog?.kind === 'clear' && (
          <ClearConfirmation
            title={
              scope?.kind === 'page'
                ? text.clear.pageTitle(scope.page)
                : text.clear.copiesTitle(selectedCount)
            }
            count={selectedCount}
            onConfirm={clearSelected}
            onClose={closeBarDialog}
          />
        )}
        {barDialog?.kind === 'sort' && (
          <SortDialog
            count={selectedCount}
            initialOrder={barDialog.order}
            onSort={sortSelected}
            onClose={closeBarDialog}
          />
        )}
      </main>
    </>
  );
}

/** A gear: a toothed ring around a hole, drawn in the label colour. */
function GearIcon() {
  return (
    <svg className="gear-icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" strokeWidth="3.5" strokeDasharray="3.14 3.14" />
      <circle cx="12" cy="12" r="6" strokeWidth="2" />
      <circle cx="12" cy="12" r="2.5" strokeWidth="2" />
    </svg>
  );
}

/** An arrow that turns back on itself, drawn in the label colour. */
function UndoIcon() {
  return (
    <svg className="undo-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

function isTextField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}
