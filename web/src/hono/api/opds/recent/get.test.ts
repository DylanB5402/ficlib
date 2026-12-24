import { books, createUser, type Database } from '@fic/db';
import { createTestDb } from '@fic/db/testing';
import { hash } from '@node-rs/argon2';
import { DOMParser } from 'linkedom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../../app';
import { createMockStorage } from '../../../../test/storage';

describe('GET /opds/recent', () => {
  let db: Database;
  const authorization = `Basic ${Buffer.from('reader:correct').toString('base64')}`;

  beforeEach(async () => {
    db = await createTestDb();
    await createUser(db, 'reader', await hash('correct'));
  });
  afterEach(() => db?.$client.close());

  it('requires authentication', async () => {
    expect((await createApp(db, createMockStorage()).request('/opds/recent')).status).toBe(401);
  });

  it('returns an empty feed for an empty library', async () => {
    const response = await createApp(db, createMockStorage()).request('/opds/recent', { headers: { authorization } });
    expect(response.status).toBe(200);
    const document = new DOMParser().parseFromString(await response.text(), 'text/xml');
    expect(document.querySelectorAll('entry')).toHaveLength(0);
    expect(document.querySelector('feed > title')?.textContent).toBe('Recently Added');
  });

  it('returns the ten most recently added books with metadata and acquisition links', async () => {
    for (let id = 1; id <= 12; id++) {
      await db.insert(books).values({
        id, title: `Story & ${id}`, authors: ['A & B'], description: 'One < two', language: 'en',
        storageKey: `books/${id}.epub`, uploadedAt: new Date(Date.UTC(2025, 0, id)),
      });
    }
    const response = await createApp(db, createMockStorage()).request('/opds/recent', { headers: { authorization } });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/atom+xml');
    const document = new DOMParser().parseFromString(await response.text(), 'text/xml');
    const entries = [...document.querySelectorAll('entry')];
    expect(entries).toHaveLength(10);
    expect(entries[0]?.querySelector('title')?.textContent).toBe('Story & 12');
    expect(entries[9]?.querySelector('title')?.textContent).toBe('Story & 3');
    expect(entries[0]?.querySelector('author > name')?.textContent).toBe('A & B');
    expect(entries[0]?.querySelector('summary')?.textContent).toBe('One < two');
    expect(entries[0]?.querySelector('link')?.getAttribute('href')).toBe('/opds/download/12');
    expect(entries[0]?.querySelector('link')?.getAttribute('rel')).toBe('http://opds-spec.org/acquisition');
  });
});
