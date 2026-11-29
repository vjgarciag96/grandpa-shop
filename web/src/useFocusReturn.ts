import { useCallback, useLayoutEffect, useRef } from 'react';

type FocusTarget = () => HTMLElement | null | undefined;

/**
 * Moves focus to a control after the render that puts it back in reach, once `away` is false: a control that sits in
 * an inert subtree, behind a dialog, or in a view that is not rendered yet cannot take focus before then. The returned
 * function names the control, looked up at that time, or forgets one already named when given null.
 */
export function useFocusReturn(away: boolean): (target: FocusTarget | null) => void {
  const pending = useRef<FocusTarget | null>(null);

  useLayoutEffect(() => {
    if (away || pending.current === null) return;
    const target = pending.current;
    pending.current = null;
    target()?.focus({ preventScroll: true });
  });

  return useCallback((target) => {
    pending.current = target;
  }, []);
}
