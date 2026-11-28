import { useRef, type ReactNode } from 'react';
import { tapped, noTaps } from './markTaps';
import { text } from './strings';

type Props = { onVersion: () => void; children?: ReactNode };

/**
 * The app's mark and name at the start of a head, with what is shown under the name. A quick run of taps on the mark
 * asks for the version dialog through `onVersion`.
 */
export function AppTitle({ onVersion, children }: Props) {
  const taps = useRef(noTaps);

  const tapMark = () => {
    const { run, open } = tapped(taps.current, performance.now());
    taps.current = run;
    if (open) onVersion();
  };

  return (
    <div className="app-identity">
      <span className="app-mark" aria-hidden="true" onClick={tapMark} />
      <div>
        <h1>{text.app.title}</h1>
        {children}
      </div>
    </div>
  );
}
