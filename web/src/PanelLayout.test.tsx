import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';
import { fakeCatalogue } from './test/fakeCatalogue';
import { viewportWidth } from './test/media';
import { openFirstBinder } from './test/app';

/** Opens Binder 1 at `width` pixels and returns the catalogue panel that opens with it. */
function openBinderAt(width: number) {
  viewportWidth(width);
  render(<App catalogue={fakeCatalogue().catalogue} />);
  openFirstBinder();
  return screen.getByRole('complementary', { name: 'Catalogue' });
}

describe('where the catalogue panel sits', () => {
  it('sits beside the binder from 960 pixels wide', () => {
    const panel = openBinderAt(960);

    expect([
      panel.classList.contains('catalogue--beside'),
      screen.getByRole('main').classList.contains('desk--wide'),
    ]).toEqual([true, true]);
  });

  it('is a bottom sheet below 960 pixels wide', () => {
    const panel = openBinderAt(959);

    expect([
      panel.classList.contains('catalogue--sheet'),
      screen.getByRole('main').classList.contains('desk--wide'),
    ]).toEqual([true, false]);
  });
});
