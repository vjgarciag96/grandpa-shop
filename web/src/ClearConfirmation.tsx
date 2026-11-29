import { Confirmation } from './Confirmation';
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
    <Confirmation
      title={title}
      body={words.leave(count)}
      confirm={words.confirm(count)}
      tone="danger"
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
