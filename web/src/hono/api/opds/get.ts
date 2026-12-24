import { create } from 'xmlbuilder2';
import { createRoute } from '../../factory';

const navigationType = 'application/atom+xml;profile=opds-catalog;kind=navigation';
const acquisitionType = 'application/atom+xml;profile=opds-catalog;kind=acquisition';
// Updated when the static navigation menu changes.
const navigationUpdated = '2026-12-23T00:00:00Z';

export default createRoute((context) => {
  const feed = create({ version: '1.0', encoding: 'UTF-8' })
    .ele('feed', { xmlns: 'http://www.w3.org/2005/Atom' });

  feed.ele('id').txt('urn:ficlib:opds:root');
  feed.ele('title').txt('Ficlib');
  feed.ele('updated').txt(navigationUpdated);
  feed.ele('author').ele('name').txt('Ficlib');
  feed.ele('link', { rel: 'self', href: '/opds', type: navigationType });
  feed.ele('link', { rel: 'start', href: '/opds', type: navigationType });

  for (const item of [
    { id: 'recent', title: 'Recently Added', href: '/opds/recent' },
    { id: 'books', title: 'All Books', href: '/opds/books' },
  ]) {
    const entry = feed.ele('entry');
    entry.ele('id').txt(`urn:ficlib:opds:${item.id}`);
    entry.ele('title').txt(item.title);
    entry.ele('updated').txt(navigationUpdated);
    entry.ele('link', { rel: 'subsection', href: item.href, type: acquisitionType });
  }

  return context.body(feed.end(), 200, {
    'Content-Type': 'application/atom+xml; charset=utf-8',
    'Cache-Control': 'private, no-store',
  });
});
