import healthzGet from './api/healthz/get';
import { factory } from './factory';
import { opds } from '../opds/app';
import type { Database } from '@fic/db';
import type { Storage } from '@fic/storage';

export function createApp(db: Database, storage: Storage) {
  return factory.createApp()
  .use('*', async (context, next) => {
    context.set('db', db);
    context.set('storage', storage);
    await next();
  })
  .get('/healthz', ...healthzGet)
  .route('/opds', opds);
}

export type AppType = ReturnType<typeof createApp>;
