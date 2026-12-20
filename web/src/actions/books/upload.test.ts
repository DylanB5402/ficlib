import type { ActionAPIContext } from 'astro:actions';
import { books, createDb, type Database } from '@fic/db';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { uploadHandler } from './upload';
import { extractEpubMetadata } from '../../lib/server/epub';

vi.mock('../../lib/server/epub', () => ({ extractEpubMetadata: vi.fn() }));

let db: Database;
const storage = { upload: vi.fn(), delete: vi.fn(), get: vi.fn() };
const session = { get: vi.fn() };
let context: ActionAPIContext;
const epub = new File(['epub'], 'story.epub', { type: 'application/epub+zip' });

beforeEach(async () => {
  vi.resetAllMocks();
  db = createDb({ url: ':memory:' });
  await db.$client.execute('CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT NOT NULL, authors TEXT NOT NULL, description TEXT, language TEXT, storage_key TEXT NOT NULL UNIQUE)');
  session.get.mockResolvedValue(1);
  vi.mocked(extractEpubMetadata).mockResolvedValue({ title: 'A story', authors: ['Author'], description: null, language: 'en' });
  context = { locals: { db, storage }, session } as unknown as ActionAPIContext;
});

afterEach(() => db.$client.close());

describe('uploadHandler', () => {
  it('uploads the file and saves its metadata', async () => {
    const result = await uploadHandler({ epub }, context);
    const [book] = await db.select().from(books);

    expect(result).toEqual({ success: true });
    expect(book).toMatchObject({ title: 'A story', authors: ['Author'], language: 'en' });
    expect(book?.storageKey).toMatch(/^books\/.+\/A story\.epub$/);
    expect(storage.upload).toHaveBeenCalledWith(book?.storageKey, expect.any(Uint8Array), 'application/epub+zip');
  });

  it('rejects unauthenticated requests before processing the file', async () => {
    session.get.mockResolvedValue(undefined);
    await expect(uploadHandler({ epub }, context)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(extractEpubMetadata).not.toHaveBeenCalled();
  });

  it('rejects an unreadable EPUB without uploading', async () => {
    vi.mocked(extractEpubMetadata).mockRejectedValue(new Error('invalid'));
    await expect(uploadHandler({ epub }, context)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it('deletes the uploaded object when the database insert fails', async () => {
    await db.$client.execute('DROP TABLE books');
    await expect(uploadHandler({ epub }, context)).rejects.toThrow();
    expect(storage.delete).toHaveBeenCalledWith(storage.upload.mock.calls[0]?.[0]);
  });
});
