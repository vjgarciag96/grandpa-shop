import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { BinderSettingsDialog } from './BinderSettingsDialog';

const settings = (emptyPages: { moved: number; filled: number } | null) => (
  <BinderSettingsDialog
    name="Binder 1"
    capacity={{ grid: 3, pages: 40 }}
    copies={9}
    emptyPages={emptyPages}
    suggestedName="Binder 1 (2)"
    onSave={() => undefined}
    onDuplicate={() => undefined}
    onMoveEmptyPages={() => undefined}
    onClear={() => undefined}
    onClose={() => undefined}
  />
);

it('lets settings be used again when nothing is left to move under an open move confirmation', async () => {
  const user = userEvent.setup();
  const { rerender } = render(settings({ moved: 2, filled: 1 }));
  await user.click(screen.getByRole('button', { name: 'Move empty pages to the back' }));

  rerender(settings(null));

  expect(document.querySelector('[inert]')).toBeNull();
});
