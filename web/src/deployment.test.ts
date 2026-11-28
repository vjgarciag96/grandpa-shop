// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { liveDeployment } from './deployment';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** A fetch that never answers, and fails once the signal it was given aborts, as a browser's does. */
const stalledFetch = () =>
  vi.fn(
    (_url: string, { signal }: RequestInit) =>
      new Promise<Response>((_resolve, reject) =>
        signal?.addEventListener('abort', () => reject(signal.reason)),
      ),
  );

it('asks for /version.json past the browser cache', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ commit: 'abc1234' }));
  vi.stubGlobal('fetch', fetch);

  await liveDeployment.askServed(new AbortController().signal);

  expect(fetch).toHaveBeenCalledWith(
    '/version.json',
    expect.objectContaining({ cache: 'no-store' }),
  );
});

it('answers with the served body', async () => {
  const body = { commit: 'abc1234', builtAt: '2026-11-28T10:00:00.000Z' };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body)));

  const answer = await liveDeployment.askServed(new AbortController().signal);

  expect(answer).toEqual({ kind: 'answered', body });
});

it('fails when the site answers 500, whatever the body', async () => {
  const body = { commit: 'abc1234' };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body, { status: 500 })));

  const answer = await liveDeployment.askServed(new AbortController().signal);

  expect(answer).toEqual({ kind: 'failed' });
});

it('fails when the network does', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

  const answer = await liveDeployment.askServed(new AbortController().signal);

  expect(answer).toEqual({ kind: 'failed' });
});

it('fails when the body is not JSON', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>')));

  const answer = await liveDeployment.askServed(new AbortController().signal);

  expect(answer).toEqual({ kind: 'failed' });
});

it('aborts the request when the caller aborts', () => {
  const fetch = stalledFetch();
  vi.stubGlobal('fetch', fetch);
  const caller = new AbortController();
  liveDeployment.askServed(caller.signal);

  caller.abort();

  expect(fetch.mock.calls[0][1].signal?.aborted).toBe(true);
});

it('fails once the caller aborts', async () => {
  vi.stubGlobal('fetch', stalledFetch());
  const caller = new AbortController();
  const answer = liveDeployment.askServed(caller.signal);

  caller.abort();

  expect(await answer).toEqual({ kind: 'failed' });
});

it('gives up after 10 s without an answer', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', stalledFetch());
  const answer = liveDeployment.askServed(new AbortController().signal);

  await vi.advanceTimersByTimeAsync(10_000);

  expect(await answer).toEqual({ kind: 'failed' });
});

it('still waits for an answer just before 10 s', async () => {
  vi.useFakeTimers();
  const fetch = stalledFetch();
  vi.stubGlobal('fetch', fetch);
  liveDeployment.askServed(new AbortController().signal);

  await vi.advanceTimersByTimeAsync(9_999);

  expect(fetch.mock.calls[0][1].signal?.aborted).toBe(false);
});
