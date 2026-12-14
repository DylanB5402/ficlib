import { testClient } from 'hono/testing';
import type { Database } from '@fic/db';
import { createTestDb } from '@fic/db/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';

describe('GET /healthz', () => {
  let db: Database;

  beforeEach(async () => { db = await createTestDb(); });
  afterEach(() => db?.$client.close());

  it('returns ok', async () => {
    const client = testClient(createApp(db));
    const response = await client.healthz.$get();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });
});
