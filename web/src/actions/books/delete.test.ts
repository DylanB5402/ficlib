import type { ActionAPIContext } from 'astro:actions';
import { books, type Database } from '@fic/db';
import { createTestDb } from '@fic/db/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteHandler } from './delete';
import { createMockStorage } from '../../test/storage';

let db: Database;
const storage = createMockStorage();
const removeFile = storage.delete;
const getSession = vi.fn();
let context: ActionAPIContext;

beforeEach(async () => {
  vi.resetAllMocks();
  db = await createTestDb();
  await db.insert(books).values({ title: 'Story', authors: [], storageKey: 'books/story.epub' });
  getSession.mockResolvedValue(1);
  context = { locals: { db, storage }, session: { get: getSession } } as unknown as ActionAPIContext;
});

afterEach(() => db.$client.close());

describe('deleteHandler', () => {
  it('deletes the file and book record', async () => {
    const result = await deleteHandler({ bookId: 1 }, context);

    expect(result).toEqual({ success: true });
    expect(removeFile).toHaveBeenCalledWith('books/story.epub');
    expect(await db.select().from(books)).toEqual([]);
  });

  it('rejects unauthenticated requests', async () => {
    getSession.mockResolvedValue(undefined);
    await expect(deleteHandler({ bookId: 1 }, context)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(removeFile).not.toHaveBeenCalled();
  });

  it('rejects unknown books', async () => {
    await expect(deleteHandler({ bookId: 999 }, context)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(removeFile).not.toHaveBeenCalled();
  });

  it('keeps the book record when file deletion fails', async () => {
    removeFile.mockRejectedValue(new Error('storage unavailable'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(deleteHandler({ bookId: 1 }, context)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(await db.select().from(books)).toHaveLength(1);
    log.mockRestore();
  });
});
