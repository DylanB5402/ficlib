import type { ActionAPIContext } from 'astro:actions';
import { createUser, type Database } from '@fic/db';
import { createTestDb } from '@fic/db/testing';
import { hash } from '@node-rs/argon2';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMockActionContext, createMockSession } from '../../test/action-context';
import type { MockSession } from '../../test/action-context';

import { loginHandler } from './login';

let db: Database;
let session: MockSession;
let context: ActionAPIContext;

beforeEach(async () => {
  db = await createTestDb();
  await createUser(db, 'reader', await hash('correct password'));
  session = createMockSession();
  context = createMockActionContext({ db, session });
});

afterEach(() => db?.$client.close());

describe('loginHandler', () => {
  it('creates an authenticated session for valid credentials', async () => {
    const result = await loginHandler({ username: 'reader', password: 'correct password' }, context);

    expect(result).toEqual({ success: true });
    expect(session.regenerate).toHaveBeenCalledOnce();
    expect(session.set).toHaveBeenCalledWith('userId', 1);
  });

  it.each([
    { username: 'reader', password: 'wrong' },
    { username: 'unknown', password: 'correct password' },
  ])('rejects invalid credentials without changing the session', async (credentials) => {
    const result = loginHandler(credentials, context);

    await expect(result).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(session.regenerate).not.toHaveBeenCalled();
    expect(session.set).not.toHaveBeenCalled();
  });
});
