import { useLayoutEffect, useRef, useState } from 'react';
import { BinderForm } from './BinderForm';
import { ClearConfirmation } from './ClearConfirmation';
import { Dialog } from './Dialog';
import type { BinderCapacity } from './binder';
import { text } from './strings';

type Props = {
  name: string;
  capacity: BinderCapacity;
  copies: number;
  onSave: (capacity: BinderCapacity) => string | undefined;
  onClear: () => void;
  onClose: () => void;
};

export function BinderSettingsDialog({ name, capacity, copies, onSave, onClear, onClose }: Props) {
  const words = text.binderSettings;
  const [confirming, setConfirming] = useState(false);
  const clearButton = useRef<HTMLButtonElement>(null);
  const returnToClear = useRef(false);

  useLayoutEffect(() => {
    // Clear binder stays in the inert settings until the confirmation is gone, so focus waits for that render.
    if (confirming || !returnToClear.current) return;
    clearButton.current?.focus({ preventScroll: true });
    returnToClear.current = false;
  }, [confirming]);

  const cancelClear = () => {
    returnToClear.current = true;
    setConfirming(false);
  };

  return (
    <>
      <Dialog
        title={words.title}
        subtitle={name}
        className="binder-dialog"
        inert={confirming}
        onClose={onClose}
      >
        <div className="binder-dialog__body">
          <BinderForm capacity={capacity} action={words.save} onSubmit={onSave} />
          <div className="binder-dialog__clear">
            <button
              ref={clearButton}
              type="button"
              className="control control--danger"
              aria-haspopup="dialog"
              disabled={copies === 0}
              onClick={() => setConfirming(true)}
            >
              {text.clear.binder}
            </button>
          </div>
        </div>
      </Dialog>
      {confirming && (
        <ClearConfirmation
          title={text.clear.binderTitle(name)}
          count={copies}
          onConfirm={onClear}
          onClose={cancelClear}
        />
      )}
    </>
  );
}
