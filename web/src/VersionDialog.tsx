import { useEffect, useState } from 'react';
import { freshness, shortCommit, type Freshness } from './build';
import type { Deployment } from './deployment';
import { Dialog } from './Dialog';
import { LiveRegion } from './LiveRegion';
import { text } from './strings';

type Props = { deployment: Deployment; onClose: () => void };

/** Which build is running, and for a release, whether the site now serves a newer one. */
export function VersionDialog({ deployment, onClose }: Props) {
  const { running } = deployment;
  const [line, setLine] = useState<Freshness | 'checking'>(
    running.kind === 'release' ? 'checking' : { kind: 'not checked' },
  );
  const words = text.version;

  useEffect(() => {
    if (running.kind !== 'release') return;
    const controller = new AbortController();
    deployment
      .served(controller.signal)
      .then(
        (body) => ({ kind: 'answered', body }) as const,
        () => ({ kind: 'failed' }) as const,
      )
      .then((answer) => {
        if (!controller.signal.aborted) setLine(freshness(running, answer));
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
        {running.kind === 'release' && (
          // Mounted from the start, so the answer replacing "checking" is announced.
          <LiveRegion
            className="version-dialog__freshness"
            announcement={{ text: lineText(line), count: 0 }}
          />
        )}
        {line !== 'checking' && line.kind === 'newer' && (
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

function lineText(line: Freshness | 'checking'): string {
  const words = text.version;
  if (line === 'checking') return words.checking;
  switch (line.kind) {
    case 'latest':
      return words.latest;
    case 'newer':
      return words.newer(shortCommit(line.commit));
    case 'unknown':
      return words.unknown;
    case 'not checked':
      return '';
  }
}
