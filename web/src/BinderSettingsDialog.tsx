import { useRef, useState, type RefObject } from 'react';
import { BinderForm } from './BinderForm';
import { ClearConfirmation } from './ClearConfirmation';
import { Confirmation } from './Confirmation';
import { Dialog } from './Dialog';
import { DuplicateBinderDialog } from './DuplicateBinderDialog';
import type { BinderCapacity, SlotAddress } from './binder';
import type { NameProblem } from './shelf';
import { text } from './strings';
import { useFocusReturn } from './useFocusReturn';

/** A dialog that stacks over the settings, named for the action that opens it. */
type Stacked = 'move' | 'compact' | 'duplicate' | 'clear';

type Props = {
  name: string;
  capacity: BinderCapacity;
  copies: number;
  /** What moving empty pages to the back would do; null when no empty page sits before a page with copies. */
  emptyPages: { readonly moved: number; readonly filled: number } | null;
  /** What compacting would do; null when no copy sits after an empty slot. */
  compaction: {
    readonly moved: number;
    readonly copies: number;
    readonly last: SlotAddress;
  } | null;
  /** The name a duplicate is offered under. */
  suggestedName: string;
  onSave: (capacity: BinderCapacity) => string | undefined;
  /** Duplicates the binder as `name`; a problem keeps the duplicate dialog open. */
  onDuplicate: (name: string) => NameProblem | undefined;
  onMoveEmptyPages: () => void;
  onCompact: () => void;
  onClear: () => void;
  onClose: () => void;
};

export function BinderSettingsDialog({
  name,
  capacity,
  copies,
  emptyPages,
  compaction,
  suggestedName,
  onSave,
  onDuplicate,
  onMoveEmptyPages,
  onCompact,
  onClear,
  onClose,
}: Props) {
  const words = text.binderSettings;
  const [opened, setOpened] = useState<Stacked | null>(null);
  // A confirmation with nothing left to do is not shown, so settings never stays inert behind no dialog.
  const stacked =
    (opened === 'move' && emptyPages === null) || (opened === 'compact' && compaction === null)
      ? null
      : opened;
  const moveButton = useRef<HTMLButtonElement>(null);
  const compactButton = useRef<HTMLButtonElement>(null);
  const duplicateButton = useRef<HTMLButtonElement>(null);
  const clearButton = useRef<HTMLButtonElement>(null);
  const openers: Record<Stacked, RefObject<HTMLButtonElement | null>> = {
    move: moveButton,
    compact: compactButton,
    duplicate: duplicateButton,
    clear: clearButton,
  };
  // The opener stays in the inert settings until the stacked dialog is gone, so focus waits for that render.
  const returnFocus = useFocusReturn(stacked !== null);

  const cancel = () => {
    if (stacked !== null) returnFocus(() => openers[stacked].current);
    setOpened(null);
  };

  return (
    <>
      <Dialog
        title={words.title}
        subtitle={name}
        className="binder-dialog"
        inert={stacked !== null}
        onClose={onClose}
      >
        <div className="binder-dialog__body">
          <BinderForm capacity={capacity} action={words.save} onSubmit={onSave} />
          <div className="binder-dialog__action">
            <button
              ref={moveButton}
              type="button"
              className="control control--text"
              aria-haspopup="dialog"
              disabled={emptyPages === null}
              onClick={() => setOpened('move')}
            >
              {text.emptyPages.action}
            </button>
          </div>
          <div className="binder-dialog__action">
            <button
              ref={compactButton}
              type="button"
              className="control control--text"
              aria-haspopup="dialog"
              disabled={compaction === null}
              onClick={() => setOpened('compact')}
            >
              {text.compact.action}
            </button>
          </div>
          <div className="binder-dialog__action">
            <button
              ref={duplicateButton}
              type="button"
              className="control control--text"
              aria-haspopup="dialog"
              onClick={() => setOpened('duplicate')}
            >
              {text.duplicate.action}
            </button>
          </div>
          <div className="binder-dialog__action">
            <button
              ref={clearButton}
              type="button"
              className="control control--danger"
              aria-haspopup="dialog"
              disabled={copies === 0}
              onClick={() => setOpened('clear')}
            >
              {text.clear.binder}
            </button>
          </div>
        </div>
      </Dialog>
      {stacked === 'move' && emptyPages && (
        <Confirmation
          title={text.emptyPages.title(emptyPages.moved)}
          body={text.emptyPages.body(emptyPages.filled)}
          confirm={text.emptyPages.confirm(emptyPages.moved)}
          tone="filled"
          onConfirm={onMoveEmptyPages}
          onClose={cancel}
        />
      )}
      {stacked === 'compact' && compaction && (
        <Confirmation
          title={text.compact.title(compaction.moved)}
          body={text.compact.body(compaction.copies, compaction.last)}
          confirm={text.compact.confirm(compaction.moved)}
          tone="filled"
          onConfirm={onCompact}
          onClose={cancel}
        />
      )}
      {stacked === 'duplicate' && (
        <DuplicateBinderDialog
          name={name}
          suggestion={suggestedName}
          onDuplicate={onDuplicate}
          onClose={cancel}
        />
      )}
      {stacked === 'clear' && (
        <ClearConfirmation
          title={text.clear.binderTitle(name)}
          count={copies}
          onConfirm={onClear}
          onClose={cancel}
        />
      )}
    </>
  );
}
