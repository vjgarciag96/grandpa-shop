import { useLayoutEffect, useRef, useState } from 'react';
import { moved, type Frame, type MoveDirection } from './cardFrame';
import { announced, silence, type Announcement } from './announcement';
import { Dialog } from './Dialog';
import { LiveRegion } from './LiveRegion';
import { text } from './strings';

type Props = {
  /** How many selected copies the sort reorders. */
  count: number;
  initialOrder: readonly Frame[];
  onSort: (order: readonly Frame[]) => void;
  onClose: () => void;
};

/** Lets the collector order the frames, then sorts the selected copies by that order. */
export function SortDialog({ count, initialOrder, onSort, onClose }: Props) {
  const words = text.sort;
  const [order, setOrder] = useState(initialOrder);
  const [status, setStatus] = useState<Announcement>(silence);
  const [lastMove, setLastMove] = useState<{ frame: Frame; direction: MoveDirection } | null>(null);
  const moveButtons = useRef(new Map<string, HTMLButtonElement>());

  // A keyed reorder can take the pressed button out of the page, so focus is put back on it, or on the other button of
  // its row once it is disabled at the top or bottom.
  useLayoutEffect(() => {
    if (!lastMove) return;
    const { frame, direction } = lastMove;
    const pressed = moveButtons.current.get(buttonKey(frame, direction));
    const other = moveButtons.current.get(buttonKey(frame, direction === 'up' ? 'down' : 'up'));
    (pressed?.disabled ? other : pressed)?.focus();
  }, [order, lastMove]);

  const move = (frame: Frame, direction: MoveDirection) => {
    const next = moved(order, frame, direction);
    setOrder(next);
    setLastMove({ frame, direction });
    setStatus((current) =>
      announced(current, words.moved(frame, next.indexOf(frame) + 1, next.length)),
    );
  };

  const moveButton = (frame: Frame, direction: MoveDirection, disabled: boolean) => {
    const name = direction === 'up' ? words.moveUp(frame) : words.moveDown(frame);
    return (
      <button
        ref={(button) => {
          if (button) moveButtons.current.set(buttonKey(frame, direction), button);
          else moveButtons.current.delete(buttonKey(frame, direction));
        }}
        type="button"
        className="control control--icon"
        aria-label={name}
        title={name}
        disabled={disabled}
        onClick={() => move(frame, direction)}
      >
        <span className={`chevron chevron--${direction}`} aria-hidden="true" />
      </button>
    );
  };

  return (
    <Dialog title={words.title} className="confirm-dialog sort-dialog" onClose={onClose}>
      <div className="confirm-dialog__body">
        <p className="confirm-dialog__text">{words.hint}</p>
        <ol className="sort-dialog__order" aria-label={words.order}>
          {order.map((frame, index) => (
            <li key={frame} className="sort-dialog__frame">
              <span className="sort-dialog__name">{words.frames[frame]}</span>
              {moveButton(frame, 'up', index === 0)}
              {moveButton(frame, 'down', index === order.length - 1)}
            </li>
          ))}
        </ol>
        <LiveRegion className="sort-dialog__status" announcement={status} />
        <div className="confirm-dialog__actions">
          <button type="button" className="control control--text" onClick={onClose}>
            {text.confirmation.cancel}
          </button>
          <button type="button" className="control control--filled" onClick={() => onSort(order)}>
            {words.confirm(count)}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

function buttonKey(frame: Frame, direction: MoveDirection): string {
  return `${frame} ${direction}`;
}
