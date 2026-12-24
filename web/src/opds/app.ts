import { factory } from '../hono/factory';
import { opdsAuth } from './auth';
import get from '../hono/api/opds/get';
import downloadGet from '../hono/api/opds/download/get';

export const opds = factory.createApp()
  .use('*', opdsAuth)
  .get('/', ...get)
  .get('/download/:id', ...downloadGet);
