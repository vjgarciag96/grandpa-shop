import { useLayoutEffect, useRef, useState } from 'react';
import { Dialog } from './Dialog';
import type { NameProblem } from './shelf';
import { text } from './strings';

type Props = {
  /** The binder being duplicated. */
  name: string;
  /** The name the field opens with, all selected so that typing replaces it. */
  suggestion: string;
  onDuplicate: (name: string) => NameProblem | undefined;
  onClose: () => void;
};

/** Asks for the name of a duplicate of the binder named `name`, stacked over the binder settings. */
export function DuplicateBinderDialog({ name, suggestion, onDuplicate, onClose }: Props) {
  const [problem, setProblem] = useState<string>();
  const field = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    field.current?.select();
  }, []);

  return (
    <Dialog title={text.duplicate.title(name)} className="binder-dialog" onClose={onClose}>
      <div className="binder-dialog__body">
        <form
          className="binder-dialog__form"
          onChange={() => setProblem(undefined)}
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            const refused = onDuplicate(String(fields.get('name') ?? ''));
            if (refused === 'blank-name') setProblem(text.shelf.blankName);
            if (refused === 'duplicate-name') setProblem(text.shelf.duplicateName);
          }}
        >
          <label>
            {text.shelf.name}
            {/* Not required: a cleared name gets the same words as a blank one, not the browser's. The field comes
                first, so the dialog opens on it rather than on Close. */}
            <input ref={field} name="name" autoFocus defaultValue={suggestion} />
          </label>
          {problem && (
            <p className="binder-dialog__error" role="alert">
              {problem}
            </p>
          )}
          <button type="submit" className="control control--filled">
            {text.duplicate.confirm}
          </button>
        </form>
      </div>
    </Dialog>
  );
}
