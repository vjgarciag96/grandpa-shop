import type { ReactNode } from 'react';
import { Dialog } from './Dialog';
import { text } from './strings';

type Props = {
  title: string;
  body: string;
  confirm: string;
  tone: 'danger' | 'filled';
  /** A class beside `confirm-dialog`, for a confirmation that shows more than its text. */
  className?: string;
  onConfirm: () => void;
  onClose: () => void;
  /** What the confirmation shows between its text and its actions. */
  children?: ReactNode;
};

/** Asks before a change, stacked over what opened it. */
export function Confirmation({
  title,
  body,
  confirm,
  tone,
  className,
  onConfirm,
  onClose,
  children,
}: Props) {
  return (
    <Dialog
      title={title}
      className={className ? `confirm-dialog ${className}` : 'confirm-dialog'}
      onClose={onClose}
    >
      <div className="confirm-dialog__body">
        <p className="confirm-dialog__text">{body}</p>
        {children}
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
