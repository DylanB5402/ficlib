import { Hono } from 'hono';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/server/auth', () => ({ verifyCredentials: vi.fn() }));
vi.mock('../lib/server/db', () => ({ db: 'test-db' }));

import { verifyCredentials } from '../lib/server/auth';
import { opdsAuth } from './auth';

const app = new Hono().use('*', opdsAuth).get('/', (context) => context.text('ok'));
const credentials = (username: string, password: string) => `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;

beforeEach(() => vi.clearAllMocks());

describe('OPDS Basic authentication', () => {
  it('challenges requests without credentials', async () => {
    const response = await app.request('/');
    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toContain('Basic realm="ficlib"');
    expect(verifyCredentials).not.toHaveBeenCalled();
  });

  it('rejects invalid credentials', async () => {
    vi.mocked(verifyCredentials).mockResolvedValue(null);
    const response = await app.request('/', { headers: { authorization: credentials('reader', 'wrong') } });
    expect(response.status).toBe(401);
    expect(verifyCredentials).toHaveBeenCalledWith('test-db', 'reader', 'wrong');
  });

  it('allows valid credentials', async () => {
    vi.mocked(verifyCredentials).mockResolvedValue({ id: 1, username: 'reader', passwordHash: 'hash' });
    const response = await app.request('/', { headers: { authorization: credentials('reader', 'correct') } });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('ok');
  });
});
