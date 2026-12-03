import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { BinderSettingsDialog } from './BinderSettingsDialog';

type Compaction = { moved: number; copies: number; last: { page: number; position: number } };

const settings = (
  emptyPages: { moved: number; filled: number } | null,
  compaction: Compaction | null = null,
) => (
  <BinderSettingsDialog
    name="Binder 1"
    capacity={{ grid: 3, pages: 40 }}
    copies={9}
    emptyPages={emptyPages}
    compaction={compaction}
    suggestedName="Binder 1 (2)"
    onSave={() => undefined}
    onDuplicate={() => undefined}
    onMoveEmptyPages={() => undefined}
    onCompact={() => undefined}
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

it('lets settings be used again when nothing is left to compact under an open compact confirmation', async () => {
  const user = userEvent.setup();
  const { rerender } = render(
    settings(null, { moved: 2, copies: 9, last: { page: 1, position: 8 } }),
  );
  await user.click(screen.getByRole('button', { name: 'Compact binder' }));

  rerender(settings(null, null));

  expect(document.querySelector('[inert]')).toBeNull();
});
