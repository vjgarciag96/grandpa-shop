import type { Ref } from 'react';
import { MAX_BINDER_PAGES } from './binder';
import type { PageChoice, SpreadChoices } from './selection';
import { text } from './strings';

type Props = {
  /** Whether the desk is not selecting: the bar then keeps its room in the head but is hidden and out of reach. */
  idle: boolean;
  /** Classes from the head that places the bar. */
  className: string;
  count: number;
  /** The one or two pages of the open spread. */
  pages: SpreadChoices;
  barRef: Ref<HTMLDivElement>;
  doneRef: Ref<HTMLButtonElement>;
  /** Whether the binder holds a copy, so All has something to select. */
  hasCopies: boolean;
  onSelectAll: () => void;
  onSelectPage: (page: number) => void;
  /** Opens the sort of the selection; `opener` gets focus back when it closes. */
  onSort: (opener: HTMLButtonElement) => void;
  onClear: (opener: HTMLButtonElement) => void;
  onDone: () => void;
};

/**
 * What the desk head shows while selecting copies: how many are selected, Select all copies, Select page for each page
 * of the open spread, Sort selected copies, Clear selected, and Done.
 */
export function SelectionBar({
  idle,
  className,
  count,
  pages: [first, second],
  barRef,
  doneRef,
  hasCopies,
  onSelectAll,
  onSelectPage,
  onSort,
  onClear,
  onDone,
}: Props) {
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
        className="control control--outlined"
        aria-label={words.all}
        title={words.all}
        disabled={!hasCopies}
        onClick={onSelectAll}
      >
        {words.allShown}
      </button>
      <div className="selection-bar__pages">
        <PageButton key={first.page} choice={first} onSelectPage={onSelectPage} />
        {/* A one-page spread keeps the second button's room, so turning never resizes the bar. */}
        {second ? (
          <PageButton key={second.page} choice={second} onSelectPage={onSelectPage} />
        ) : (
          <span
            className="control control--outlined selection-bar__page selection-bar__room"
            aria-hidden="true"
          >
            <PageLabel page={MAX_BINDER_PAGES} />
          </span>
        )}
      </div>
      <button
        type="button"
        className="control control--outlined selection-bar__sort"
        aria-haspopup="dialog"
        aria-label={text.sort.action}
        title={text.sort.action}
        disabled={count < 2}
        onClick={(event) => onSort(event.currentTarget)}
      >
        {text.sort.shown}
      </button>
      <button
        type="button"
        className="control control--outlined selection-bar__clear"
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
  onSelectPage,
}: {
  choice: PageChoice;
  onSelectPage: (page: number) => void;
}) {
  return (
    <button
      type="button"
      className="control control--outlined selection-bar__page"
      aria-label={text.selection.page(page)}
      title={text.selection.page(page)}
      disabled={!hasCopies}
      onClick={() => onSelectPage(page)}
    >
      <PageLabel page={page} />
    </button>
  );
}

/** "Page 2", as wide as the widest page label any binder can show, so the bar keeps one width in every binder. */
function PageLabel({ page }: { page: number }) {
  return (
    <span className="selection-bar__page-label">
      <span>{text.selection.pageShown(page)}</span>
      <span className="selection-bar__room" aria-hidden="true">
        {text.selection.pageShown(MAX_BINDER_PAGES)}
      </span>
    </span>
  );
}
