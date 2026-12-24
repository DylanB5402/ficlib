import { books, createUser, type Database } from '@fic/db';
import { createTestDb } from '@fic/db/testing';
import { hash } from '@node-rs/argon2';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../app';
import { createMockStorage } from '../../../../test/storage';

describe('GET /opds/download/:id', () => {
  let db: Database;
  let storage: ReturnType<typeof createMockStorage>;
  const authorization = `Basic ${Buffer.from('reader:correct').toString('base64')}`;

  beforeEach(async () => {
    db = await createTestDb();
    storage = createMockStorage();
    await createUser(db, 'reader', await hash('correct'));
    await db.insert(books).values({ id: 1, title: 'Story', authors: [], storageKey: 'books/story.epub' });
  });
  afterEach(() => db?.$client.close());

  it('streams the stored EPUB with its content length', async () => {
    const bytes = new Uint8Array([80, 75, 3, 4]);
    let streamController!: ReadableStreamDefaultController<Uint8Array>;
    const stream = new ReadableStream<Uint8Array>({ start(controller) { streamController = controller; } });
    storage.get.mockResolvedValue({
      Body: { transformToWebStream: () => stream },
      ContentLength: bytes.length,
    } as never);

    const response = await createApp(db, storage).request('/opds/download/1', { headers: { authorization } });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/epub+zip');
    expect(response.headers.get('content-disposition')).toBe('attachment; filename="Story.epub"');
    expect(response.headers.get('content-length')).toBe('4');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(storage.get).toHaveBeenCalledWith('books/story.epub');
    streamController.enqueue(bytes);
    streamController.close();
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });

  it('encodes Unicode filenames and removes path separators', async () => {
    await db.delete(books);
    await db.insert(books).values({ id: 1, title: '星 / Story', authors: [], storageKey: 'books/story.epub' });
    storage.get.mockResolvedValue({
      Body: { transformToWebStream: () => new ReadableStream({ start(controller) { controller.close(); } }) },
    } as never);
    const response = await createApp(db, storage).request('/opds/download/1', { headers: { authorization } });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-disposition')).toContain("filename*=UTF-8''%E6%98%9F%20%20%20Story.epub");
  });

  it('requires authentication before accessing storage', async () => {
    const response = await createApp(db, storage).request('/opds/download/1');
    expect(response.status).toBe(401);
    expect(storage.get).not.toHaveBeenCalled();
  });

  it.each(['invalid', '0', '1.5', '9007199254740992'])('rejects invalid ID %s', async (id) => {
    const response = await createApp(db, storage).request(`/opds/download/${id}`, { headers: { authorization } });
    expect(response.status).toBe(400);
    expect(storage.get).not.toHaveBeenCalled();
  });

  it('returns 404 for a missing book or object', async () => {
    const app = createApp(db, storage);
    expect((await app.request('/opds/download/2', { headers: { authorization } })).status).toBe(404);
    expect(storage.get).not.toHaveBeenCalled();
    storage.get.mockRejectedValue(Object.assign(new Error('missing'), { name: 'NoSuchKey' }));
    expect((await app.request('/opds/download/1', { headers: { authorization } })).status).toBe(404);
  });

  it('returns 500 for a storage failure', async () => {
    storage.get.mockRejectedValue(new Error('unavailable'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const response = await createApp(db, storage).request('/opds/download/1', { headers: { authorization } });
      expect(response.status).toBe(500);
    } finally {
      log.mockRestore();
    }
  });
});
