import healthzGet from './api/healthz/get';
import { factory } from './factory';
import { opds } from '../opds/app';
import type { Database } from '@fic/db';

export function createApp(db: Database) {
  return factory.createApp()
  .use('*', async (context, next) => {
    context.set('db', db);
    await next();
  })
  .get('/healthz', ...healthzGet)
  .route('/opds', opds);
}

export type AppType = ReturnType<typeof createApp>;
