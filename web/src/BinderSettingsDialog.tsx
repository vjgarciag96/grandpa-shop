import { useRef, useState } from 'react';
import { BinderForm } from './BinderForm';
import { ClearConfirmation } from './ClearConfirmation';
import { Confirmation } from './Confirmation';
import { Dialog } from './Dialog';
import type { BinderCapacity } from './binder';
import { text } from './strings';
import { useFocusReturn } from './useFocusReturn';

type Props = {
  name: string;
  capacity: BinderCapacity;
  copies: number;
  /** What moving empty pages to the back would do; null when no empty page sits before a page with copies. */
  emptyPages: { readonly moved: number; readonly filled: number } | null;
  onSave: (capacity: BinderCapacity) => string | undefined;
  onMoveEmptyPages: () => void;
  onClear: () => void;
  onClose: () => void;
};

export function BinderSettingsDialog({
  name,
  capacity,
  copies,
  emptyPages,
  onSave,
  onMoveEmptyPages,
  onClear,
  onClose,
}: Props) {
  const words = text.binderSettings;
  const [opened, setOpened] = useState<'clear' | 'move' | null>(null);
  // A move confirmation with nothing left to move is not shown, so settings never stays inert behind no dialog.
  const confirming = opened === 'move' && emptyPages === null ? null : opened;
  const moveButton = useRef<HTMLButtonElement>(null);
  const clearButton = useRef<HTMLButtonElement>(null);
  // The opener stays in the inert settings until the confirmation is gone, so focus waits for that render.
  const returnFocus = useFocusReturn(confirming !== null);

  const cancel = () => {
    const opener = confirming === 'move' ? moveButton : clearButton;
    returnFocus(() => opener.current);
    setOpened(null);
  };

  return (
    <>
      <Dialog
        title={words.title}
        subtitle={name}
        className="binder-dialog"
        inert={confirming !== null}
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
      {confirming === 'move' && emptyPages && (
        <Confirmation
          title={text.emptyPages.title(emptyPages.moved)}
          body={text.emptyPages.body(emptyPages.filled)}
          confirm={text.emptyPages.confirm(emptyPages.moved)}
          tone="filled"
          onConfirm={onMoveEmptyPages}
          onClose={cancel}
        />
      )}
      {confirming === 'clear' && (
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
