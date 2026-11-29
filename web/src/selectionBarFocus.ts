/**
 * After a turn, keeps focus that was in the bar there: on the focused control if it is still an enabled button, else
 * on the first enabled Select page of the arriving spread, else on Done.
 */
export function keepFocusInBar(bar: HTMLElement, done: HTMLButtonElement): void {
  const focused = document.activeElement;
  if (focused instanceof HTMLButtonElement && bar.contains(focused) && !focused.disabled) return;
  (bar.querySelector<HTMLButtonElement>('.selection-bar__page:enabled') ?? done).focus();
}
