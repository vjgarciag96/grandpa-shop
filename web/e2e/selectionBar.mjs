/** The bar of tools shown while selecting copies in a binder. */
export const selectionBar = (page) => page.getByRole('group', { name: 'Selecting copies' });

export const selectPageButton = (page, number) =>
  selectionBar(page).getByRole('button', { name: `Select page ${number}`, exact: true });
