import { useRef, type ReactNode } from 'react';
import { tapped, noTaps } from './markTaps';
import { text } from './strings';

/**
 * At home, a quick run of taps on the mark asks for the version dialog through `onVersion`. Away from home, the name
 * is a button and a tap on it or on the mark goes home through `onHome`.
 */
type Props = (
  { onVersion: () => void; onHome?: never } | { onHome: () => void; onVersion?: never }
) & { children?: ReactNode };

/** The app's mark and name at the start of a head, with what is shown under the name. */
export function AppTitle({ onVersion, onHome, children }: Props) {
  const taps = useRef(noTaps);

  const tapMark = () => {
    if (onHome) return onHome();
    const { run, open } = tapped(taps.current, performance.now());
    taps.current = run;
    if (open) onVersion?.();
  };

  return (
    <div className="app-identity">
      <span
        className={onHome ? 'app-mark app-mark--home' : 'app-mark'}
        aria-hidden="true"
        onClick={tapMark}
      />
      <div>
        <h1>
          {onHome ? (
            <button type="button" className="app-home" title={text.shelf.back} onClick={onHome}>
              {text.app.title}
            </button>
          ) : (
            text.app.title
          )}
        </h1>
        {children}
      </div>
    </div>
  );
}
