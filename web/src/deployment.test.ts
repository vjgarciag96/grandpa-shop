// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { liveDeployment } from './deployment';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('asks for /version.json past the browser cache', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ commit: 'abc1234' }));
  vi.stubGlobal('fetch', fetch);

  await liveDeployment.served();

  expect(fetch).toHaveBeenCalledWith('/version.json', { cache: 'no-store', signal: undefined });
});

it('returns the served body', async () => {
  const body = { commit: 'abc1234', builtAt: '2026-11-28T10:00:00.000Z' };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body)));

  const served = await liveDeployment.served();

  expect(served).toEqual(body);
});

it('rejects when the site answers 500', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));

  const served = liveDeployment.served();

  await expect(served).rejects.toThrow('The site answered 500 for its version');
});
