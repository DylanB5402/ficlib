import { testClient } from 'hono/testing';
import { describe, expect, it, vi } from 'vitest';
import app from '../../app';

vi.mock('../../../lib/server/db', () => ({ db: 'test-db' }));

describe('GET /healthz', () => {
  const client = testClient(app);

  it('returns ok', async () => {
    const response = await client.healthz.$get();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });
});
