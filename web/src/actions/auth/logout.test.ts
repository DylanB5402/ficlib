import type { Database } from '@fic/db';
import { createTestDb } from '@fic/db/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMockActionContext, createMockSession } from '../../test/action-context';
import { logoutHandler } from './logout';

let db: Database;

beforeEach(async () => {
  db = await createTestDb();
});

afterEach(() => db?.$client.close());

describe('logoutHandler', () => {
  it('destroys the session', async () => {
    const session = createMockSession();
    const context = createMockActionContext({ db, session });

    const result = await logoutHandler(undefined, context);

    expect(result).toEqual({ success: true });
    expect(session.destroy).toHaveBeenCalledOnce();
  });

  it('fails when sessions are unavailable', async () => {
    const context = createMockActionContext({ db });

    const result = logoutHandler(undefined, context);

    await expect(result).rejects.toMatchObject({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Sessions are unavailable.',
    });
  });
});
