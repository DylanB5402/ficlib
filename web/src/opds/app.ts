import { factory } from '../hono/factory';
import { opdsAuth } from './auth';
import get from '../hono/api/opds/get';
import downloadGet from '../hono/api/opds/download/get';
import recentGet from '../hono/api/opds/recent/get';
import booksGet from '../hono/api/opds/books/get';

export const opds = factory.createApp()
  .use('*', opdsAuth)
  .get('/', ...get)
  .get('/recent', ...recentGet)
  .get('/books', ...booksGet)
  .get('/download/:id', ...downloadGet);
