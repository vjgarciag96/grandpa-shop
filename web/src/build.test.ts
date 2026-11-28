// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { buildOf, firstCheck, freshness, settleCheck, shortCommit } from './build';
import {
  BUILT_AT,
  development,
  NEWER_COMMIT,
  release,
  RUNNING_COMMIT,
} from './test/fakeDeployment';

describe('freshness of the running release', () => {
  it('is latest when the site serves the running commit', () => {
    const result = freshness(release, { kind: 'answered', body: { commit: RUNNING_COMMIT } });

    expect(result).toEqual({ kind: 'latest' });
  });

  it('is newer, with the served commit, when the site serves another commit', () => {
    const result = freshness(release, {
      kind: 'answered',
      body: { commit: NEWER_COMMIT, builtAt: BUILT_AT },
    });

    expect(result).toEqual({ kind: 'newer', commit: NEWER_COMMIT });
  });

  it('is unknown when the site did not answer', () => {
    const result = freshness(release, { kind: 'failed' });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served body is not an object', () => {
    const result = freshness(release, { kind: 'answered', body: RUNNING_COMMIT });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served body is null', () => {
    const result = freshness(release, { kind: 'answered', body: null });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served body has no commit', () => {
    const result = freshness(release, { kind: 'answered', body: { builtAt: BUILT_AT } });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served commit is empty', () => {
    const result = freshness(release, { kind: 'answered', body: { commit: '' } });

    expect(result).toEqual({ kind: 'unknown' });
  });

  it('is unknown when the served commit is not a string', () => {
    const result = freshness(release, { kind: 'answered', body: { commit: 42 } });

    expect(result).toEqual({ kind: 'unknown' });
  });
});

describe('the version check', () => {
  it('starts as checking for a release', () => {
    const check = firstCheck(release);

    expect(check).toEqual({ kind: 'checking' });
  });

  it('starts as no check for a development build', () => {
    const check = firstCheck(development);

    expect(check).toBeNull();
  });

  it('settles a release to its freshness from the site’s answer', async () => {
    const ask = () =>
      Promise.resolve({ kind: 'answered', body: { commit: NEWER_COMMIT } } as const);

    const settled = await settleCheck(release, ask);

    expect(settled).toEqual({ kind: 'newer', commit: NEWER_COMMIT });
  });

  it('never asks the site for a development build', () => {
    const ask = vi.fn(() => Promise.resolve({ kind: 'failed' } as const));

    settleCheck(development, ask);

    expect(ask).not.toHaveBeenCalled();
  });
});

describe('build read from the bundle record', () => {
  it('is a release when the record has a commit', () => {
    const build = buildOf({ commit: RUNNING_COMMIT, builtAt: BUILT_AT });

    expect(build).toEqual(release);
  });

  it('is development when the record has no commit', () => {
    const build = buildOf({ commit: null, builtAt: BUILT_AT });

    expect(build).toEqual(development);
  });

  it('is development when the record has an empty commit', () => {
    const build = buildOf({ commit: '', builtAt: BUILT_AT });

    expect(build).toEqual(development);
  });
});

describe('short commit', () => {
  it('keeps the first 7 characters', () => {
    const short = shortCommit(RUNNING_COMMIT);

    expect(short).toBe('0123456');
  });
});
