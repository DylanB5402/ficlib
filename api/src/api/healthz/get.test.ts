import { testClient } from 'hono/testing';
import { describe, expect, it } from 'vitest';
import app from '../../app';

describe('GET /healthz', () => {
  
  const client = testClient(app);

  it('returns ok', async () => {
    const res = await client.healthz.$get();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});
