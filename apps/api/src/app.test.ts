import { describe, expect, it } from 'vitest';
import { app } from './app.ts';

describe('API', () => {
  it('answers the health check', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('returns 404 for unknown routes', async () => {
    const res = await app.request('/api/no-such-route');
    expect(res.status).toBe(404);
  });
});
