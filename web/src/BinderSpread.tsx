import { pocketLabel, text } from './strings';
import { useRef, type PointerEvent } from 'react';
import { isTarget, type Aim } from './aim';
import {
  pageSlots,
  sameSlot,
  spreadPages,
  type Binder,
  type Copy,
  type SlotAddress,
  type TurnDirection,
} from './binder';
import { binderMarker, pocketMarker } from './pocketsOnPage';
import type { Catalogue } from './catalogue';
import { SWIPE_THRESHOLD_PX } from './tokens';
import type { Turn } from './useSpreadTurns';
import { isSelected, type Selection } from './selection';

/** A press on a pocket; `modifier` is whether Ctrl or Cmd was held. */
type OpenSlot = (address: SlotAddress, button: HTMLButtonElement, modifier: boolean) => void;
type PressCopy = (from: SlotAddress, copy: Copy, event: PointerEvent) => boolean;

type Props = {
  binder: Binder;
  spread: number;
  stacked: boolean;
  turn: Turn | null;
  aim: Aim | null;
  /** The slot the drag would drop into: empty or filled, never the source. */
  dropTarget: SlotAddress | null;
  movingCopy: boolean;
  /** The slot of a copy dragged off the binder: it looks empty until the copy leaves on release. */
  pocketBeingEmptied: SlotAddress | null;
  /** The edge a held card waits at to turn the spread, if any. */
  turnEdge: TurnDirection | null;
  /** The selected pockets while selecting copies; null otherwise. */
  selection: Selection | null;
  catalogue: Catalogue;
  onSlot: OpenSlot;
  onCopyPress: PressCopy;
  onSwipe: (direction: Turn['direction']) => void;
};

export function BinderSpread({
  binder,
  spread,
  stacked,
  turn,
  aim,
  dropTarget,
  movingCopy,
  pocketBeingEmptied,
  turnEdge,
  selection,
  catalogue,
  onSlot,
  onCopyPress,
  onSwipe,
}: Props) {
  const arriving = spreadPages(binder.capacity, spread);
  const leaving = turn ? spreadPages(binder.capacity, turn.from) : arriving;
  const left = turn?.direction === 'forward' ? leaving.left : arriving.left;
  const right = turn?.direction === 'back' ? leaving.right : arriving.right;
  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressPointerClick = useRef(false);
  const sides = {
    binder,
    aim,
    dropTarget,
    movingCopy,
    pocketBeingEmptied,
    selection,
    catalogue,
    onSlot,
    onCopyPress,
    inert: turn !== null,
  };
  // No edge shows while a page turns, so the turning sheet never carries one.
  const shownEdge = turn === null ? turnEdge : null;
  const edgeOn = (side: 'left' | 'right') =>
    shownEdge !== null && (stacked || side === (shownEdge === 'back' ? 'left' : 'right'))
      ? shownEdge
      : null;
  const stopTracking = (event: PointerEvent) => {
    if (swipeStart.current?.id === event.pointerId) swipeStart.current = null;
  };

  return (
    <div
      className={['spread', stacked && 'spread--stacked', selection && 'spread--selecting']
        .filter(Boolean)
        .join(' ')}
      data-testid="spread"
      onPointerDownCapture={(event) => {
        if (event.button === 0 && event.isPrimary !== false) {
          suppressPointerClick.current = false;
        }
      }}
      onPointerDown={(event) => {
        if (event.button !== 0 || event.isPrimary === false) return;
        swipeStart.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
        };
      }}
      onPointerCancel={stopTracking}
      onPointerLeave={stopTracking}
      onPointerUp={(event) => {
        const start = swipeStart.current;
        if (!start || start.id !== event.pointerId) return;
        swipeStart.current = null;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
          suppressPointerClick.current = true;
          onSwipe(dx < 0 ? 'forward' : 'back');
        }
      }}
      onClickCapture={(event) => {
        // Keyboard activation has no pointer click count.
        if (suppressPointerClick.current && event.detail > 0) {
          suppressPointerClick.current = false;
          event.stopPropagation();
        }
      }}
    >
      <PageSide page={left} side="left" turnEdge={edgeOn('left')} {...sides} />
      <div className="spine" aria-hidden="true" {...binderMarker()} />
      <PageSide page={right} side="right" turnEdge={edgeOn('right')} {...sides} />
      {turn && (
        <TurningPage
          key={`${turn.from}-${turn.direction}`}
          direction={turn.direction}
          leaving={leaving}
          arriving={arriving}
          {...sides}
        />
      )}
    </div>
  );
}

/** The sheet being turned: its front is a page of the spread being left, its back a page of the next. */
function TurningPage({
  direction,
  leaving,
  arriving,
  ...sides
}: {
  direction: Turn['direction'];
  leaving: ReturnType<typeof spreadPages>;
  arriving: ReturnType<typeof spreadPages>;
} & Omit<SideProps, 'page' | 'side' | 'turnEdge'>) {
  const [frontSide, backSide]: ['left' | 'right', 'left' | 'right'] =
    direction === 'forward' ? ['right', 'left'] : ['left', 'right'];
  return (
    <div className={`page-turn page-turn--${direction}`} aria-hidden="true" inert>
      <div className="page-turn__face">
        <PageSide page={leaving[frontSide]} side={frontSide} turnEdge={null} {...sides} />
      </div>
      <div className="page-turn__face page-turn__face--back">
        <PageSide page={arriving[backSide]} side={backSide} turnEdge={null} {...sides} />
      </div>
    </div>
  );
}

type SideProps = {
  page: number | null;
  side: 'left' | 'right';
  binder: Binder;
  aim: Aim | null;
  dropTarget: SlotAddress | null;
  movingCopy: boolean;
  pocketBeingEmptied: SlotAddress | null;
  /** The edge of this page a held card waits at to turn the spread, if it shows here. */
  turnEdge: TurnDirection | null;
  selection: Selection | null;
  catalogue: Catalogue;
  onSlot: OpenSlot;
  onCopyPress: PressCopy;
  inert: boolean;
};

function PageSide({
  page,
  side,
  binder,
  aim,
  dropTarget,
  movingCopy,
  pocketBeingEmptied,
  turnEdge,
  selection,
  catalogue,
  onSlot,
  onCopyPress,
  inert,
}: SideProps) {
  if (page === null) {
    return <div className={`page-side page-side--${side} page-side--cover`} />;
  }
  return (
    <section
      className={`page-side page-side--${side} page`}
      aria-label={text.binder.page(page)}
      inert={inert}
      {...(inert ? undefined : binderMarker())}
    >
      {turnEdge && (
        <span className={`page__turn-edge page__turn-edge--${turnEdge}`} aria-hidden="true" />
      )}
      <div className="page__grid">
        {pageSlots(binder, page).map((copy, position) => {
          const address = { page, position };
          const dropping = dropTarget !== null && sameSlot(dropTarget, address);
          const shownCopy =
            pocketBeingEmptied !== null && sameSlot(pocketBeingEmptied, address) ? null : copy;
          const aimed =
            isTarget(aim, address) ||
            ((movingCopy || aim?.kind === 'holding') && !copy) ||
            (dropping && copy !== null);
          const selected = selection !== null && copy !== null && isSelected(selection, address);
          const className = [
            shownCopy ? 'slot slot--filled' : 'slot slot--empty',
            aimed && 'slot--aimed',
            dropping && !copy && 'slot--drop',
            selected && 'slot--selected',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={position}
              type="button"
              className={className}
              {...(inert ? undefined : pocketMarker(address, copy !== null))}
              aria-label={pocketLabel(address, copy)}
              aria-pressed={selection !== null && copy !== null ? selected : undefined}
              aria-disabled={selection !== null && copy === null ? true : undefined}
              onPointerDown={(event) => {
                if (copy && !inert && onCopyPress(address, copy, event)) {
                  event.stopPropagation();
                }
              }}
              onClick={(event) =>
                onSlot(address, event.currentTarget, event.ctrlKey || event.metaKey)
              }
            >
              {shownCopy && (
                <img
                  src={catalogue.imageUrl(shownCopy.card.passcode)}
                  alt={shownCopy.card.name}
                  draggable={false}
                />
              )}
              {selected && (
                <span className="slot__check" aria-hidden="true">
                  <span className="check-icon" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
