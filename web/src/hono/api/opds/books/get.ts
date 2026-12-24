import { listBooks } from '@fic/db';
import { create } from 'xmlbuilder2';
import { createRoute } from '../../../factory';

export default createRoute(async (context) => {
  const pageParam = context.req.query('page') ?? '1';
  const page = Number(pageParam);
  const pageSize = 25;
  const offset = (page - 1) * pageSize;
  if (!/^[1-9]\d*$/.test(pageParam) || !Number.isSafeInteger(offset) || !Number.isSafeInteger(page + 1)) {
    return context.text('Invalid page', 400);
  }

  const { books, hasNextPage } = await listBooks(context.get('db'), { limit: pageSize, offset, sort: 'title' });
  const feed = create({ version: '1.0', encoding: 'UTF-8' }).ele('feed', {
    xmlns: 'http://www.w3.org/2005/Atom',
    'xmlns:dc': 'http://purl.org/dc/terms/',
  });
  const acquisitionType = 'application/atom+xml;profile=opds-catalog;kind=acquisition';
  feed.ele('id').txt('urn:ficlib:opds:books');
  feed.ele('title').txt('All Books');
  const updated = books.reduce((latest, book) => Math.max(latest, book.uploadedAt.getTime()), 0);
  feed.ele('updated').txt(updated ? new Date(updated).toISOString() : '2026-12-23T00:00:00Z');
  feed.ele('author').ele('name').txt('Ficlib');
  feed.ele('link', { rel: 'self', href: page === 1 ? '/opds/books' : `/opds/books?page=${page}`, type: acquisitionType });
  feed.ele('link', { rel: 'start', href: '/opds', type: 'application/atom+xml;profile=opds-catalog;kind=navigation' });
  if (page > 1) feed.ele('link', { rel: 'previous', href: page === 2 ? '/opds/books' : `/opds/books?page=${page - 1}`, type: acquisitionType });
  if (hasNextPage) feed.ele('link', { rel: 'next', href: `/opds/books?page=${page + 1}`, type: acquisitionType });

  for (const book of books) {
    const entry = feed.ele('entry');
    entry.ele('id').txt(`urn:ficlib:book:${book.id}`);
    entry.ele('title').txt(book.title);
    entry.ele('updated').txt(book.uploadedAt.toISOString());
    for (const author of book.authors) entry.ele('author').ele('name').txt(author);
    if (book.language) entry.ele('dc:language').txt(book.language);
    if (book.description) entry.ele('summary').txt(book.description);
    entry.ele('link', { rel: 'http://opds-spec.org/acquisition', href: `/opds/download/${book.id}`, type: 'application/epub+zip' });
  }

  return context.body(feed.end(), 200, {
    'Content-Type': 'application/atom+xml; charset=utf-8',
    'Cache-Control': 'private, no-store',
  });
});
