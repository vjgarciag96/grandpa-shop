import { Dialog } from './Dialog';
import { text } from './strings';

type Props = {
  title: string;
  body: string;
  confirm: string;
  tone: 'danger' | 'filled';
  onConfirm: () => void;
  onClose: () => void;
};

/** Asks before a change that cannot be undone, stacked over what opened it. */
export function Confirmation({ title, body, confirm, tone, onConfirm, onClose }: Props) {
  return (
    <Dialog title={title} className="confirm-dialog" onClose={onClose}>
      <div className="confirm-dialog__body">
        <p className="confirm-dialog__text">{body}</p>
        <div className="confirm-dialog__actions">
          <button type="button" className="control control--text" onClick={onClose}>
            {text.confirmation.cancel}
          </button>
          <button type="button" className={`control control--${tone}`} onClick={onConfirm}>
            {confirm}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
