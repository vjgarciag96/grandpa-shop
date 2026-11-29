import { Dialog } from './Dialog';
import { text } from './strings';

type Props = {
  title: string;
  count: number;
  onConfirm: () => void;
  onClose: () => void;
};

/** Asks before `count` copies leave the binder, since a clear cannot be undone. */
export function ClearConfirmation({ title, count, onConfirm, onClose }: Props) {
  const words = text.clear;

  return (
    <Dialog title={title} className="clear-dialog" onClose={onClose}>
      <div className="clear-dialog__body">
        <p className="clear-dialog__leave">{words.leave(count)}</p>
        <div className="clear-dialog__actions">
          <button type="button" className="control control--text" onClick={onClose}>
            {words.cancel}
          </button>
          <button type="button" className="control control--danger" onClick={onConfirm}>
            {words.confirm(count)}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
