import { ActionError, defineAction } from 'astro:actions';
import type { ActionAPIContext } from 'astro:actions';
import { z } from 'astro/zod';
import { createBook } from '@fic/db';
import { extractEpubMetadata } from '../../lib/server/epub';

const MAX_EPUB_SIZE = 25 * 1024 * 1024;

const uploadInput = z.object({
  epub: z.instanceof(File)
    .refine((file) => file.size > 0 && file.size <= MAX_EPUB_SIZE, 'Choose an EPUB up to 25 MB.'),
});

export async function uploadHandler({ epub }: z.infer<typeof uploadInput>, context: ActionAPIContext) {
  const userId = await context.session?.get('userId');
  if (typeof userId !== 'number') {
    throw new ActionError({ code: 'UNAUTHORIZED', message: 'Please sign in to upload a book.' });
  }

  const contents = await epub.arrayBuffer();
  let metadata;
  try {
    metadata = await extractEpubMetadata(contents, epub.name);
  } catch {
    throw new ActionError({ code: 'BAD_REQUEST', message: 'Unable to read this EPUB file.' });
  }

  const filename = (metadata.title.replace(/[^a-zA-Z0-9 -]/g, '').trim().slice(0, 100) || 'book') + '.epub';
  const storageKey = `books/${crypto.randomUUID()}/${filename}`;
  const { storage, db } = context.locals;
  await storage.upload(storageKey, new Uint8Array(contents), 'application/epub+zip');
  try {
    await createBook(db, { ...metadata, storageKey });
  } catch (error) {
    try {
      await storage.delete(storageKey);
    } catch (cleanupError) {
      console.error('Failed to clean up uploaded EPUB:', storageKey, cleanupError);
    }
    throw error;
  }

  return { success: true };
}

export const upload = defineAction({
  accept: 'form',
  input: uploadInput,
  handler: uploadHandler,
});
