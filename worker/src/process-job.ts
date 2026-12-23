import { createBookIfMissing, getBookByStorageKey } from '@fic/db';
import type { Database } from '@fic/db';
import type { Storage } from '@fic/storage';
import type { FicDownloadJob } from '@fic/queue';
import { downloadFic } from './fichub.ts';

export async function processFicDownload(data: FicDownloadJob, db: Database, storage: Storage) {
  if (!data || typeof data.sourceUrl !== 'string' || !data.sourceUrl.trim() ||
      typeof data.requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.requestId)) {
    throw new Error('A fic URL and UUID request ID are required');
  }

  const storageKey = `books/fichub/${data.requestId.toLowerCase()}.epub`;
  const existing = await getBookByStorageKey(db, storageKey);
  if (existing) {
    return { bookId: existing.id };
  }

  const fic = await downloadFic(data.sourceUrl);
  await storage.upload(storageKey, fic.epub, 'application/epub+zip');
  const book = await createBookIfMissing(db, {
    title: fic.title?.trim() || 'Untitled',
    authors: fic.author?.trim() ? [fic.author.trim()] : [],
    description: fic.description,
    storageKey,
  });
  if (!book) {
    throw new Error('Failed to save the downloaded book');
  }
  return { bookId: book.id };
}
