import type { Ref } from 'react';
import { text } from './strings';

/** A page the open spread shows, and whether it holds a copy to select. */
export type PageChoice = { readonly page: number; readonly hasCopies: boolean };

type Props = {
  /** Whether the desk is not selecting: the bar then keeps its room in the head but is hidden and out of reach. */
  idle: boolean;
  /** Classes from the head that places the bar. */
  className: string;
  count: number;
  /** The one or two pages of the open spread. */
  pages: readonly PageChoice[];
  /** The binder's last page, whose label is the widest a page button can show. */
  lastPage: number;
  barRef: Ref<HTMLDivElement>;
  doneRef: Ref<HTMLButtonElement>;
  onSelectPage: (page: number) => void;
  onClear: (opener: HTMLButtonElement) => void;
  onDone: () => void;
};

/**
 * What the desk head shows while selecting copies: how many are selected, Select page for each page of the open
 * spread, Clear selected, and Done.
 */
export function SelectionBar({
  idle,
  className,
  count,
  pages,
  lastPage,
  barRef,
  doneRef,
  onSelectPage,
  onClear,
  onDone,
}: Props) {
  const words = text.selection;
  const [first, second] = pages;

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
      <PageButton choice={first} lastPage={lastPage} onSelectPage={onSelectPage} />
      {/* A one-page spread keeps the second button's room, so turning never resizes the bar. */}
      {second ? (
        <PageButton choice={second} lastPage={lastPage} onSelectPage={onSelectPage} />
      ) : (
        <span
          className="control control--tonal selection-bar__page selection-bar__room"
          aria-hidden="true"
        >
          <PageLabel page={lastPage} lastPage={lastPage} />
        </span>
      )}
      <button
        type="button"
        className="control control--tonal"
        aria-haspopup="dialog"
        aria-label={words.clear}
        title={words.clear}
        disabled={count === 0}
        onClick={(event) => onClear(event.currentTarget)}
      >
        {words.clearShown}
      </button>
      <button ref={doneRef} type="button" className="control control--text" onClick={onDone}>
        {words.done}
      </button>
    </div>
  );
}

function PageButton({
  choice: { page, hasCopies },
  lastPage,
  onSelectPage,
}: {
  choice: PageChoice;
  lastPage: number;
  onSelectPage: (page: number) => void;
}) {
  return (
    <button
      type="button"
      className="control control--tonal selection-bar__page"
      aria-label={text.selection.page(page)}
      title={text.selection.page(page)}
      disabled={!hasCopies}
      onClick={() => onSelectPage(page)}
    >
      <PageLabel page={page} lastPage={lastPage} />
    </button>
  );
}

/** "Page 2", as wide as the last page's label, so the button keeps one width on every spread. */
function PageLabel({ page, lastPage }: { page: number; lastPage: number }) {
  return (
    <span className="selection-bar__page-label">
      <span>{text.selection.pageShown(page)}</span>
      <span className="selection-bar__room" aria-hidden="true">
        {text.selection.pageShown(lastPage)}
      </span>
    </span>
  );
}
