import { getBookById } from '@fic/db';
import contentDisposition from 'content-disposition';
import { createRoute } from '../../../factory';

export default createRoute(async (context) => {
  const id = context.req.param('id');
  if (!id || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return context.text('Invalid book ID', 400);
  }

  const book = await getBookById(context.get('db'), Number(id));
  if (!book) return context.text('Book not found', 404);

  try {
    const object = await context.get('storage').get(book.storageKey);
    if (!object.Body) {
      console.error('Book file response has no body:', book.id);
      return context.text('Unable to retrieve book file', 500);
    }

    const title = book.title.replace(/[\u0000-\u001f\u007f/\\]/g, ' ').trim() || 'book';
    const headers = new Headers({
      'Content-Type': 'application/epub+zip',
      'Content-Disposition': contentDisposition(`${title}.epub`),
      'Cache-Control': 'private, no-store',
    });
    if (object.ContentLength !== undefined) {
      headers.set('Content-Length', String(object.ContentLength));
    }
    return new Response(object.Body.transformToWebStream(), { headers });
  } catch (error) {
    if (error instanceof Error && (error.name === 'NoSuchKey' || error.name === 'NotFound')) {
      return context.text('Book file not found', 404);
    }
    console.error('Failed to retrieve book file:', error);
    return context.text('Unable to retrieve book file', 500);
  }
});
