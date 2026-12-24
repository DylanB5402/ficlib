import { listBooks } from '@fic/db';
import { create } from 'xmlbuilder2';
import { createRoute } from '../../../factory';

export default createRoute(async (context) => {
  const { books } = await listBooks(context.get('db'), { limit: 10, offset: 0 });
  const feed = create({ version: '1.0', encoding: 'UTF-8' }).ele('feed', {
    xmlns: 'http://www.w3.org/2005/Atom',
    'xmlns:dc': 'http://purl.org/dc/terms/',
  });
  feed.ele('id').txt('urn:ficlib:opds:recent');
  feed.ele('title').txt('Recently Added');
  feed.ele('updated').txt(books[0]?.uploadedAt.toISOString() ?? '2026-12-23T00:00:00Z');
  feed.ele('author').ele('name').txt('Ficlib');
  feed.ele('link', { rel: 'self', href: '/opds/recent', type: 'application/atom+xml;profile=opds-catalog;kind=acquisition' });
  feed.ele('link', { rel: 'start', href: '/opds', type: 'application/atom+xml;profile=opds-catalog;kind=navigation' });

  for (const book of books) {
    const entry = feed.ele('entry');
    entry.ele('id').txt(`urn:ficlib:book:${book.id}`);
    entry.ele('title').txt(book.title);
    entry.ele('updated').txt(book.uploadedAt.toISOString());
    for (const author of book.authors) entry.ele('author').ele('name').txt(author);
    if (book.language) entry.ele('dc:language').txt(book.language);
    if (book.description) entry.ele('summary').txt(book.description);
    entry.ele('link', {
      rel: 'http://opds-spec.org/acquisition',
      href: `/opds/download/${book.id}`,
      type: 'application/epub+zip',
    });
  }

  return context.body(feed.end(), 200, {
    'Content-Type': 'application/atom+xml; charset=utf-8',
    'Cache-Control': 'private, no-store',
  });
});
