import { useEffect, useState } from 'react';
import { firstCheck, settleCheck, shortCommit, type VersionCheck } from './build';
import type { Deployment } from './deployment';
import { silence } from './announcement';
import { Dialog } from './Dialog';
import { LiveRegion } from './LiveRegion';
import { text } from './strings';

type Props = { deployment: Deployment; onClose: () => void };

/** Which build is running, and for a release, whether the site now serves a newer one. */
export function VersionDialog({ deployment, onClose }: Props) {
  const { running } = deployment;
  const [check, setCheck] = useState(() => firstCheck(running));
  const words = text.version;

  useEffect(() => {
    const controller = new AbortController();
    settleCheck(running, () => deployment.askServed(controller.signal))?.then((settled) => {
      if (!controller.signal.aborted) setCheck(settled);
    });
    return () => controller.abort();
  }, [deployment, running]);

  return (
    <Dialog title={words.title} className="version-dialog" onClose={onClose}>
      <div className="version-dialog__body">
        <dl className="version-dialog__facts">
          <dt>{words.version}</dt>
          <dd>{running.kind === 'release' ? shortCommit(running.commit) : words.development}</dd>
          <dt>{words.built}</dt>
          <dd>
            <time dateTime={running.builtAt}>{words.builtAt(running.builtAt)}</time>
          </dd>
        </dl>
        {check && (
          // Mounted from the start, so the answer replacing "checking" is announced.
          <LiveRegion
            className="version-dialog__freshness"
            announcement={{ ...silence, text: checkText(check) }}
          />
        )}
        {check?.kind === 'newer' && (
          <button
            type="button"
            className="control control--tonal version-dialog__reload"
            onClick={() => deployment.reload()}
          >
            {words.reload}
          </button>
        )}
      </div>
    </Dialog>
  );
}

function checkText(check: VersionCheck): string {
  const words = text.version;
  switch (check.kind) {
    case 'checking':
      return words.checking;
    case 'latest':
      return words.latest;
    case 'newer':
      return words.newer(shortCommit(check.commit));
    case 'unknown':
      return words.unknown;
  }
}
