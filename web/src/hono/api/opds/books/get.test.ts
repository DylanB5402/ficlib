import { books, createUser, type Database } from '@fic/db';
import { createTestDb } from '@fic/db/testing';
import { hash } from '@node-rs/argon2';
import { DOMParser } from 'linkedom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../../app';
import { createMockStorage } from '../../../../test/storage';

describe('GET /opds/books', () => {
  let db: Database;
  const authorization = `Basic ${Buffer.from('reader:correct').toString('base64')}`;

  beforeEach(async () => {
    db = await createTestDb();
    await createUser(db, 'reader', await hash('correct'));
  });
  afterEach(() => db?.$client.close());

  it('requires authentication', async () => {
    expect((await createApp(db, createMockStorage()).request('/opds/books')).status).toBe(401);
  });

  it.each(['0', '-1', 'abc', '1.5', '9007199254740992'])('rejects invalid page %s', async (page) => {
    const response = await createApp(db, createMockStorage()).request(`/opds/books?page=${page}`, { headers: { authorization } });
    expect(response.status).toBe(400);
  });

  it('paginates the complete title-sorted catalog with acquisition links', async () => {
    for (let id = 1; id <= 27; id++) {
      await db.insert(books).values({ id, title: `Story ${String(28 - id).padStart(2, '0')}`, authors: ['Author & Co'], storageKey: `books/${id}.epub` });
    }
    const app = createApp(db, createMockStorage());
    const first = await app.request('/opds/books', { headers: { authorization } });
    expect(first.status).toBe(200);
    const firstDoc = new DOMParser().parseFromString(await first.text(), 'text/xml');
    expect(firstDoc.querySelectorAll('entry')).toHaveLength(25);
    expect(firstDoc.querySelector('entry > title')?.textContent).toBe('Story 01');
    expect(firstDoc.querySelector('feed > link[rel="previous"]')).toBeNull();
    expect(firstDoc.querySelector('feed > link[rel="next"]')?.getAttribute('href')).toBe('/opds/books?page=2');
    const second = await app.request('/opds/books?page=2', { headers: { authorization } });
    const secondDoc = new DOMParser().parseFromString(await second.text(), 'text/xml');
    expect(secondDoc.querySelectorAll('entry')).toHaveLength(2);
    expect(secondDoc.querySelector('entry > title')?.textContent).toBe('Story 26');
    expect(secondDoc.querySelector('entry > link')?.getAttribute('href')).toBe('/opds/download/2');
    expect(secondDoc.querySelector('feed > link[rel="previous"]')?.getAttribute('href')).toBe('/opds/books');
    expect(secondDoc.querySelector('feed > link[rel="next"]')).toBeNull();
  });
});
