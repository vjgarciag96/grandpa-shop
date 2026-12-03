import { useRef } from 'react';
import { tapped, noTaps } from './markTaps';
import { text } from './strings';

type Props = {
  /** Whether a dialog over the shelf leaves the brand out of reach, as it does the shelf. */
  inert: boolean;
  onVersion: () => void;
};

/** The app's band on the shelf: its mark and name. A quick run of taps on the mark asks for the version dialog. */
export function ShelfBrand({ inert, onVersion }: Props) {
  const taps = useRef(noTaps);

  const tapMark = () => {
    const { run, open } = tapped(taps.current, performance.now());
    taps.current = run;
    if (open) onVersion();
  };

  return (
    <header className="app-bar" inert={inert}>
      <div className="app-identity">
        <span className="app-mark" aria-hidden="true" onClick={tapMark} />
        <h1>{text.app.title}</h1>
      </div>
    </header>
  );
}
