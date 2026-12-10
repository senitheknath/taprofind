import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api, setOnUnauthorized } from '../services/api';

describe('client auth API & 401 handling', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    setOnUnauthorized(null);
    globalThis.fetch = originalFetch;
  });

  it('invokes onUnauthorized on 401 from protected endpoints but not from login or /me', async () => {
    const onUnauthorized = vi.fn();
    setOnUnauthorized(onUnauthorized);

    globalThis.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ error: 'UNAUTHORIZED', message: 'Authentication required' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    ) as unknown as typeof fetch;

    await expect(api.authMe()).rejects.toBeInstanceOf(ApiError);
    await expect(api.authLogin('user', 'bad')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();

    await expect(api.listGuides()).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('captures retry_after_minutes on 429 rate limit responses', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: 'RATE_LIMITED',
          message: 'Too many attempts. Try again in 15 minutes',
          retry_after_minutes: 15,
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } },
      ),
    ) as unknown as typeof fetch;

    try {
      await api.authLogin('user', 'bad');
      expect.unreachable('Expected 429 ApiError');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(429);
      expect((err as ApiError).details).toEqual({ retry_after_minutes: 15 });
    }
  });

  it('recognizes an HTML hosting fallback as an unavailable API even when it returns 200', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('<!doctype html><title>Taprofind</title>', { status: 200 }),
    );
    await expect(api.authLogin('user', 'password')).rejects.toMatchObject({
      code: 'API_UNAVAILABLE',
    });
  });
});
