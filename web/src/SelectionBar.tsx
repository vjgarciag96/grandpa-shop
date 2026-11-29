import type { Ref } from 'react';
import { text } from './strings';

type Props = {
  /** Whether the desk is not selecting: the bar then keeps its room in the head but is hidden and out of reach. */
  idle: boolean;
  /** Classes from the head that places the bar. */
  className: string;
  count: number;
  barRef: Ref<HTMLDivElement>;
  doneRef: Ref<HTMLButtonElement>;
  onClear: (opener: HTMLButtonElement) => void;
  onDone: () => void;
};

/** What the desk head shows while selecting copies: how many are selected, Clear selected, and Done. */
export function SelectionBar({ idle, className, count, barRef, doneRef, onClear, onDone }: Props) {
  const words = text.selection;

  return (
    <div
      ref={barRef}
      className={`selection-bar ${className}`}
      role="group"
      aria-label={words.bar}
      tabIndex={-1}
      inert={idle}
      aria-hidden={idle || undefined}
    >
      <span className="selection-bar__count" role="status">
        {words.selected(count)}
      </span>
      <button
        type="button"
        className="control control--tonal"
        aria-haspopup="dialog"
        disabled={count === 0}
        onClick={(event) => onClear(event.currentTarget)}
      >
        {words.clear}
      </button>
      <button ref={doneRef} type="button" className="control control--text" onClick={onDone}>
        {words.done}
      </button>
    </div>
  );
}
