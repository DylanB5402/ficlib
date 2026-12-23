import { ActionError, defineAction } from 'astro:actions';
import type { ActionAPIContext } from 'astro:actions';
import { z } from 'astro/zod';
import { deleteBook, getBookById } from '@fic/db';

const deleteInput = z.object({
  bookId: z.coerce.number().int().positive(),
});

export async function deleteHandler({ bookId }: z.infer<typeof deleteInput>, context: ActionAPIContext) {
  const userId = await context.session?.get('userId');
  if (typeof userId !== 'number') {
    throw new ActionError({ code: 'UNAUTHORIZED', message: 'Please sign in to delete a book.' });
  }

  const { db, storage } = context.locals;
  const book = await getBookById(db, bookId);
  if (!book) {
    throw new ActionError({ code: 'NOT_FOUND', message: 'Book not found.' });
  }

  try {
    await storage.delete(book.storageKey);
  } catch (error) {
    console.error('Failed to delete book file:', error);
    throw new ActionError({ code: 'INTERNAL_SERVER_ERROR', message: 'Unable to delete the book file.' });
  }

  try {
    await deleteBook(db, bookId);
  } catch (error) {
    console.error('Failed to delete book record:', error);
    throw new ActionError({ code: 'INTERNAL_SERVER_ERROR', message: 'The file was deleted, but the library record could not be removed.' });
  }

  return { success: true };
}

export const remove = defineAction({
  accept: 'form',
  input: deleteInput,
  handler: deleteHandler,
});
