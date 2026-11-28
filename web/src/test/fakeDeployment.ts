import { vi } from 'vitest';
import type { Build, Release, ServedAnswer } from '../build';
import type { Deployment } from '../deployment';

export const RUNNING_COMMIT = '0123456789abcdef0123456789abcdef01234567';
export const NEWER_COMMIT = 'fedcba9876543210fedcba9876543210fedcba98';
export const BUILT_AT = '2026-11-28T10:00:00.000Z';

export const release: Release = { kind: 'release', commit: RUNNING_COMMIT, builtAt: BUILT_AT };
export const development: Build = { kind: 'development', builtAt: BUILT_AT };

/** How the fake site answers a request for /version.json: with a body, with no answer, or never. */
export type FakeAnswer = ServedAnswer | { readonly kind: 'never' };

/** The site serving `body` as its /version.json. */
export const serving = (body: unknown): FakeAnswer => ({ kind: 'answered', body });
export const failing: FakeAnswer = { kind: 'failed' };
export const stalling: FakeAnswer = { kind: 'never' };

/**
 * A site running `running` (a release of RUNNING_COMMIT unless given) whose /version.json gives `answer`. `asks`
 * records each request for /version.json, with the signal it was given, and `reloads` each page reload.
 */
export function fakeDeployment({
  running = release,
  answer,
}: {
  running?: Build;
  answer: FakeAnswer;
}) {
  const reloads = vi.fn();
  const asks = vi.fn<Deployment['askServed']>(() =>
    answer.kind === 'never' ? new Promise(() => {}) : Promise.resolve(answer),
  );
  const deployment: Deployment = { running, askServed: asks, reload: reloads };
  return { deployment, asks, reloads };
}
