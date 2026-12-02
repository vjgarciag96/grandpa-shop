import { useRef } from 'react';
import { tapped, noTaps } from './markTaps';
import { text } from './strings';

/**
 * At home, a quick run of taps on the mark asks for the version dialog through `onVersion`. Away from home, the mark
 * and name are one button, and a tap on it goes home through `onHome`.
 */
type Props = { onVersion: () => void; onHome?: never } | { onHome: () => void; onVersion?: never };

/** The app's mark and name, the small brand at the start of a head. */
export function AppTitle({ onVersion, onHome }: Props) {
  const taps = useRef(noTaps);

  if (onHome) {
    return (
      <div className="app-identity">
        <h1>
          <button type="button" className="app-home" title={text.shelf.back} onClick={onHome}>
            <span className="app-mark app-mark--home" aria-hidden="true" />
            <span className="app-home__name">{text.app.title}</span>
          </button>
        </h1>
      </div>
    );
  }

  const tapMark = () => {
    const { run, open } = tapped(taps.current, performance.now());
    taps.current = run;
    if (open) onVersion?.();
  };

  return (
    <div className="app-identity">
      <span className="app-mark" aria-hidden="true" onClick={tapMark} />
      <h1>{text.app.title}</h1>
    </div>
  );
}
