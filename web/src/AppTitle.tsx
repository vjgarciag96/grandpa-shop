import { useRef, useState, type ReactNode } from 'react';
import type { Deployment } from './deployment';
import { noTaps, tapped } from './markTaps';
import { text } from './strings';
import { VersionDialog } from './VersionDialog';

type Props = { deployment: Deployment; children?: ReactNode };

/**
 * The app's mark and name at the start of a head, with what is shown under the name. A quick run of taps on the mark
 * opens the version dialog.
 */
export function AppTitle({ deployment, children }: Props) {
  const taps = useRef(noTaps);
  const [versionOpen, setVersionOpen] = useState(false);

  const tapMark = () => {
    const { run, open } = tapped(taps.current, performance.now());
    taps.current = run;
    if (open) setVersionOpen(true);
  };

  return (
    <div className="app-identity">
      <span className="app-mark" aria-hidden="true" onClick={tapMark} />
      <div>
        <h1>{text.app.title}</h1>
        {children}
      </div>
      {versionOpen && (
        <VersionDialog deployment={deployment} onClose={() => setVersionOpen(false)} />
      )}
    </div>
  );
}
