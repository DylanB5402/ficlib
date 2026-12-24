import { createUser, type Database } from '@fic/db';
import { createTestDb } from '@fic/db/testing';
import { hash } from '@node-rs/argon2';
import { Hono } from 'hono';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Env } from '../hono/factory';
import { opdsAuth } from './auth';
import { createApp } from '../hono/app';
import { createMockStorage } from '../test/storage';

let db: Database;
let app: Hono<Env>;

beforeEach(async () => {
  db = await createTestDb();
  await createUser(db, 'reader', await hash('correct'));
  app = new Hono<Env>()
    .use('*', async (context, next) => {
      context.set('db', db);
      await next();
    })
    .use('*', opdsAuth)
    .get('/', (context) => context.text('ok'));
});

afterEach(() => db?.$client.close());

const credentials = (username: string, password: string) =>
  `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;

describe('OPDS Basic authentication', () => {
  it.each(['/opds', '/opds/catalog'])('protects the mounted OPDS path %s', async (path) => {
    const response = await createApp(db, createMockStorage()).request(path);
    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toContain('Basic realm="ficlib"');
  });

  it('challenges requests without credentials', async () => {
    const response = await app.request('/');
    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toContain('Basic realm="ficlib"');
  });

  it('rejects invalid credentials', async () => {
    const response = await app.request('/', { headers: { authorization: credentials('reader', 'wrong') } });
    expect(response.status).toBe(401);
  });

  it('allows valid credentials', async () => {
    const response = await app.request('/', { headers: { authorization: credentials('reader', 'correct') } });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('ok');
  });
});
