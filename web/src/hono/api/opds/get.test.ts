import { createUser, type Database } from '@fic/db';
import { createTestDb } from '@fic/db/testing';
import { hash } from '@node-rs/argon2';
import { DOMParser } from 'linkedom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { createMockStorage } from '../../../test/storage';

describe('GET /opds', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDb();
    await createUser(db, 'reader', await hash('correct'));
  });
  afterEach(() => db?.$client.close());

  it('returns the navigation feed to authenticated readers', async () => {
    const response = await createApp(db, createMockStorage()).request('/opds', {
      headers: { authorization: `Basic ${Buffer.from('reader:correct').toString('base64')}` },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/atom+xml');
    const document = new DOMParser().parseFromString(await response.text(), 'text/xml');
    const entries = [...document.querySelectorAll('entry')];
    expect(entries.map((entry) => entry.querySelector('title')?.textContent))
      .toEqual(['Recently Added', 'All Books']);
    expect(entries.map((entry) => entry.querySelector('link')?.getAttribute('href')))
      .toEqual(['/opds/recent', '/opds/books']);
    expect(entries.every((entry) => entry.querySelector('link')?.getAttribute('type') ===
      'application/atom+xml;profile=opds-catalog;kind=acquisition')).toBe(true);
  });
});
