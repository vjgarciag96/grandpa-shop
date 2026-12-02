import { useRef } from 'react';
import { tapped, noTaps } from './markTaps';
import { text } from './strings';

/** The app's mark and name on the shelf. A quick run of taps on the mark asks for the version dialog. */
export function ShelfBrand({ onVersion }: { onVersion: () => void }) {
  const taps = useRef(noTaps);

  const tapMark = () => {
    const { run, open } = tapped(taps.current, performance.now());
    taps.current = run;
    if (open) onVersion();
  };

  return (
    <div className="app-identity">
      <span className="app-mark" aria-hidden="true" onClick={tapMark} />
      <h1>{text.app.title}</h1>
    </div>
  );
}
