import { factory } from '../hono/factory';
import { opdsAuth } from './auth';
import get from '../hono/api/opds/get';

export const opds = factory.createApp()
  .use('*', opdsAuth)
  .get('/', ...get);
